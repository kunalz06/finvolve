import { getAdminDb } from "@/lib/firebase-admin";
import { corsJson, corsPreflight } from "@/lib/server/cors";
import { z } from "zod";
import { getRazorpayServerCredentials } from "@/lib/server/payments";
import { BILLING_OPTIONS, VALID_TIERS, getPlan } from "@/lib/server/subscription-plans";
import { ensureSubscriptionPlan } from "@/lib/server/subscription-razorpay";
import { sendSubscriptionEmailSafe, tierNames } from "@/lib/server/subscription-emails";
import { checkRateLimit, getRequestIp } from "@/lib/server/rate-limit";

const changeTierSchema = z.object({
    email: z.string().trim().email().max(255),
    currentSubscriptionId: z.string().min(1),
    newTier: z.enum(VALID_TIERS),
    newBilling: z.enum(BILLING_OPTIONS).optional(),
    quotedAmount: z.number().int().positive().optional(),
});

export function OPTIONS(request) {
    return corsPreflight(request);
}

export async function POST(request) {
    const ip = getRequestIp(request);
    const limit = checkRateLimit(`sub-tier:${ip}`, { windowMs: 60_000, maxRequests: 5 });
    if (!limit.allowed) {
        return corsJson(request, { error: "Too many requests. Please retry shortly." }, { status: 429 });
    }

    try {
        const json = await request.json();
        const parsed = changeTierSchema.safeParse(json);
        if (!parsed.success) {
            return corsJson(request, { error: "Invalid payload.", details: parsed.error.flatten() }, { status: 400 });
        }

        const { email, currentSubscriptionId, newTier, newBilling, quotedAmount } = parsed.data;
        const newPlan = getPlan(newTier, newBilling);
        if (!newPlan || (!newBilling || quotedAmount !== newPlan.monthlyAmountINR)) {
            return corsJson(request, { error: "Review the billing period and price, then try again." }, { status: 400 });
        }
        const db = getAdminDb();

        // Verify the subscription belongs to this email
        const subDoc = await db.collection("subscriptions").doc(currentSubscriptionId).get();
        if (!subDoc.exists) {
            return corsJson(request, { error: "Subscription not found." }, { status: 404 });
        }
        const subData = subDoc.data();
        if (subData.email !== email) {
            return corsJson(request, { error: "Email does not match this subscription." }, { status: 403 });
        }
        if (subData.status !== "active") {
            return corsJson(request, { error: "Only active subscriptions can change plans." }, { status: 400 });
        }
        if (subData.billing === "annual" || newPlan.billing === "annual") {
            return corsJson(request, { error: "Choose an annual term from Cloud checkout after the current subscription ends." }, { status: 409 });
        }
        if (subData.tier === newTier) {
            return corsJson(request, { error: "You are already on this plan." }, { status: 400 });
        }

        const oldTier = subData.tier;
        const razorpaySubId = subData.razorpaySubscriptionId;

        let planId = null;
        if (razorpaySubId) {
            try {
                const { keyId, keySecret } = getRazorpayServerCredentials();
                const Razorpay = (await import("razorpay")).default;
                const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

                planId = await ensureSubscriptionPlan(razorpay, db, newPlan);
                await razorpay.subscriptions.update(razorpaySubId, {
                    plan_id: planId, schedule_change_at: "cycle_end",
                });
            } catch (rpErr) {
                console.error("Razorpay tier change failed:", rpErr.message);
                return corsJson(request, { error: `Failed to update plan on payment provider. ${rpErr.message}` }, { status: 502 });
            }
        }

        // Update Firestore - store pending tier change, actual tier update happens next cycle
        const { FieldValue } = await import("firebase-admin/firestore");
        await db.collection("subscriptions").doc(currentSubscriptionId).update({
            pendingTierChange: {
                from: oldTier,
                to: newTier,
                billing: newPlan.billing,
                monthlyAmount: newPlan.monthlyAmountINR,
                razorpayPlanId: planId,
                requestedAt: FieldValue.serverTimestamp(),
            },
            updatedAt: FieldValue.serverTimestamp(),
        });

        // Send tier change email
        sendSubscriptionEmailSafe({
            to: email,
            name: subData.name,
            action: "tier_change",
            planName: tierNames[oldTier] || oldTier,
            newPlanName: tierNames[newTier] || newTier,
            subscriptionId: currentSubscriptionId,
        });

        return corsJson(request, {
            success: true,
            message: `Plan change scheduled. Your subscription will move from ${tierNames[oldTier] || oldTier} to ${tierNames[newTier] || newTier} at the next billing cycle.`,
            from: oldTier,
            to: newTier,
        });
    } catch (error) {
        console.error("Tier change failed:", error.message);
        return corsJson(request, { error: "Unable to change subscription tier." }, { status: 500 });
    }
}
