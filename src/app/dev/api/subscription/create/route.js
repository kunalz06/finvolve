import Razorpay from "razorpay";
import { z } from "zod";
import { getAdminDb } from "@/lib/firebase-admin";
import { corsJson, corsPreflight } from "@/lib/server/cors";
import {
    getRazorpayServerCredentials,
} from "@/lib/server/payments";
import { BILLING_OPTIONS, getCheckoutPlan, VALID_TIERS } from "@/lib/server/subscription-plans";
import { AnnualPaymentError, createAnnualCheckout } from "@/lib/server/cloud-annual-payments";
import { ensureSubscriptionPlan } from "@/lib/server/subscription-razorpay";
import { checkRateLimit, getRequestIp } from "@/lib/server/rate-limit";

const payloadSchema = z.object({
    tier: z.enum(VALID_TIERS),
    billing: z.enum(BILLING_OPTIONS).optional(),
    quotedFirstCharge: z.number().int().positive().optional(),
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(255),
    phone: z.string().trim().min(7).max(32),
});

export function OPTIONS(request) {
    return corsPreflight(request);
}

export async function POST(request) {
    const ip = getRequestIp(request);
    const limit = checkRateLimit(`sub-create:${ip}`, {
        windowMs: 60_000,
        maxRequests: 8,
    });

    if (!limit.allowed) {
        return corsJson(
            request,
            { error: "Too many requests. Please retry shortly." },
            { status: 429 },
        );
    }

    try {
        const json = await request.json();
        const parsed = payloadSchema.safeParse(json);
        if (!parsed.success) {
            return corsJson(
                request,
                { error: "Invalid payload.", details: parsed.error.flatten() },
                { status: 400 },
            );
        }

        const { tier, billing, quotedFirstCharge, name, email, phone } = parsed.data;
        const planConfig = getCheckoutPlan(tier, billing, quotedFirstCharge);
        if (!planConfig) {
            return corsJson(request, { error: "Review the billing period and current price, then try again." }, { status: 400 });
        }

        const { keyId, keySecret } = getRazorpayServerCredentials();
        const razorpay = new Razorpay({
            key_id: keyId,
            key_secret: keySecret,
        });
        const db = getAdminDb();

        // Check for existing active subscription for this email + tier.
        let existingSub = null;
        try {
            const existingSubs = await db
                .collection("subscriptions")
                .where("email", "==", email)
                .where("tier", "==", tier)
                .limit(10)
                .get();

            for (const doc of existingSubs.docs) {
                const data = doc.data();
                if (["active", "paused"].includes(data.status) && (data.billing !== "annual" || Date.parse(data.currentPeriodEnd) > Date.now())) {
                    existingSub = { id: doc.id, ...data };
                    break;
                }
            }
        } catch (firestoreError) {
            console.warn("Subscription duplicate-check query failed, skipping:", firestoreError.message);
        }

        if (existingSub) {
            return corsJson(
                request,
                {
                    error: `You already have an active ${planConfig.name} subscription. Please check your dashboard or contact support.`,
                    existingSubscriptionId: existingSub.id,
                },
                { status: 409 },
            );
        }

        const details = {
            checkoutKey: keyId,
            tier,
            planName: planConfig.name,
            billing: planConfig.billing,
            billingLabel: planConfig.billingLabel,
            monthlyAmount: planConfig.monthlyAmountINR,
            setupFee: planConfig.setupFeeINR,
            firstChargeAmount: planConfig.firstChargeAmount,
            currency: "INR",
        };

        if (planConfig.billing === "annual") {
            const orderId = await createAnnualCheckout(db, razorpay, planConfig, { name, email, phone });
            return corsJson(request, { ...details, orderId });
        }

        // Ensure the Razorpay plan exists
        const planId = await ensureSubscriptionPlan(razorpay, db, planConfig);

        // Build addons for the one-time setup fee
        const setupFeePaise = planConfig.setupFeeINR * 100;
        const addons = setupFeePaise > 0
            ? [{
                  item: {
                      name: `${planConfig.name} — One-time Setup Fee`,
                      amount: setupFeePaise,
                      currency: "INR",
                  },
              }]
            : [];

        // Create the Razorpay subscription only.
        // Firestore record is created by the webhook AFTER successful payment.
        const subscription = await razorpay.subscriptions.create({
            plan_id: planId,
            total_count: planConfig.totalCycles,
            customer_notify: 1,
            addons,
            notes: {
                tier,
                billing: planConfig.billing,
                recurringAmountINR: String(planConfig.monthlyAmountINR),
                setupFeeINR: String(planConfig.setupFeeINR),
                email,
                name,
                phone,
                source: "dev_infinity_cloud",
            },
        });

        return corsJson(request, { ...details, subscriptionId: subscription.id });
    } catch (error) {
        if (error instanceof AnnualPaymentError) return corsJson(request, { error: error.message }, { status: 409 });
        console.error("Failed to create subscription:", error.message);
        console.error("Stack:", error.stack);
        return corsJson(
            request,
            { error: "Unable to create subscription right now. Please try again.", debug: error.message },
            { status: 500 },
        );
    }
}
