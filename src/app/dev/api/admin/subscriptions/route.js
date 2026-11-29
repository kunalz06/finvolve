import { getAdminDb, verifyAdminFromRequest } from "@/lib/firebase-admin";
import { corsJson, corsPreflight } from "@/lib/server/cors";
import { z } from "zod";
import { checkRateLimit, getRequestIp } from "@/lib/server/rate-limit";
import { getRazorpayServerCredentials } from "@/lib/server/payments";
import { BILLING_OPTIONS, getPlan } from "@/lib/server/subscription-plans";
import { ensureSubscriptionPlan } from "@/lib/server/subscription-razorpay";
import { sendSubscriptionEmailSafe, tierNames } from "@/lib/server/subscription-emails";

const adminActionSchema = z.object({
    subscriptionId: z.string().min(1),
    action: z.enum(["cancel", "pause", "resume", "change_tier"]),
    newTier: z.string().optional(),
    newBilling: z.enum(BILLING_OPTIONS).optional(),
});

export function OPTIONS(request) {
    return corsPreflight(request);
}

// GET: List all subscriptions (admin only)
export async function GET(request) {
    const admin = await verifyAdminFromRequest(request);
    if (!admin.ok) {
        return corsJson(request, { error: admin.error }, { status: admin.status });
    }

    try {
        const db = getAdminDb();
        const snapshot = await db
            .collection("subscriptions")
            .orderBy("createdAt", "desc")
            .limit(200)
            .get();

        const subscriptions = snapshot.docs.map((doc) => {
            const d = doc.data();
            return {
                id: doc.id,
                tier: d.tier,
                name: d.name || "",
                email: d.email || "",
                phone: d.phone || "",
                status: d.status,
                monthlyAmount: d.monthlyAmount,
                billing: d.billing || null,
                setupFee: d.setupFee,
                cycleCount: d.cycleCount || 0,
                currentPeriodEnd: d.currentPeriodEnd || null,
                createdAt: d.createdAt?.toDate?.()?.toISOString?.() || null,
                activatedAt: d.activatedAt?.toDate?.()?.toISOString?.() || null,
                cancelledAt: d.cancelledAt?.toDate?.()?.toISOString?.() || null,
                pausedAt: d.pausedAt?.toDate?.()?.toISOString?.() || null,
                pendingTierChange: d.pendingTierChange || null,
            };
        });

        return corsJson(request, { subscriptions });
    } catch (error) {
        console.error("Admin subscription list failed:", error.message);
        return corsJson(request, { error: "Unable to fetch subscriptions." }, { status: 500 });
    }
}

// PATCH: Admin manage subscription (cancel, pause, resume, change tier)
export async function PATCH(request) {
    const ip = getRequestIp(request);
    const limit = checkRateLimit(`admin-sub:${ip}`, { windowMs: 60_000, maxRequests: 30 });
    if (!limit.allowed) {
        return corsJson(request, { error: "Too many requests." }, { status: 429 });
    }

    const admin = await verifyAdminFromRequest(request);
    if (!admin.ok) {
        return corsJson(request, { error: admin.error }, { status: admin.status });
    }

    try {
        const json = await request.json();
        const parsed = adminActionSchema.safeParse(json);
        if (!parsed.success) {
            return corsJson(request, { error: "Invalid payload.", details: parsed.error.flatten() }, { status: 400 });
        }

        const { subscriptionId, action, newTier, newBilling } = parsed.data;
        const db = getAdminDb();
        const subRef = db.collection("subscriptions").doc(subscriptionId);
        const subSnap = await subRef.get();

        if (!subSnap.exists) {
            return corsJson(request, { error: "Subscription not found." }, { status: 404 });
        }

        const subData = subSnap.data();
        const razorpaySubId = subData.razorpaySubscriptionId;
        const { FieldValue } = await import("firebase-admin/firestore");

        if (action === "change_tier") {
            const newPlan = getPlan(newTier, newBilling);
            if (!newPlan) {
                return corsJson(request, { error: "Invalid target tier." }, { status: 400 });
            }
            if (subData.billing === "annual" || newPlan.billing === "annual") {
                return corsJson(request, { error: "Annual terms are purchased in checkout after the current subscription ends." }, { status: 409 });
            }
            if (subData.tier === newTier) {
                return corsJson(request, { error: "Already on this tier." }, { status: 400 });
            }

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
                    console.error("Admin Razorpay tier change failed:", rpErr.message);
                    return corsJson(request, { error: `Razorpay error: ${rpErr.message}` }, { status: 502 });
                }
            }

            const oldTier = subData.tier;
            await subRef.update({
                pendingTierChange: {
                    from: oldTier, to: newTier, billing: newPlan.billing, monthlyAmount: newPlan.monthlyAmountINR,
                    razorpayPlanId: planId, requestedAt: FieldValue.serverTimestamp(),
                },
                updatedAt: FieldValue.serverTimestamp(),
            });

            sendSubscriptionEmailSafe({
                to: subData.email, name: subData.name, action: "tier_change",
                planName: tierNames[oldTier] || oldTier, newPlanName: tierNames[newTier] || newTier,
                subscriptionId,
            });

            return corsJson(request, { success: true, action: "change_tier", from: oldTier, to: newTier });
        }

        if (subData.billing === "annual") {
            return corsJson(request, { error: "Manage prepaid annual terms through support." }, { status: 409 });
        }

        // Cancel, Pause, Resume via Razorpay
        if (razorpaySubId) {
            try {
                const { keyId, keySecret } = getRazorpayServerCredentials();
                const Razorpay = (await import("razorpay")).default;
                const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

                if (action === "cancel") await razorpay.subscriptions.cancel(razorpaySubId);
                else if (action === "pause") await razorpay.subscriptions.pause(razorpaySubId, { pause_at: "now" });
                else if (action === "resume") await razorpay.subscriptions.resume(razorpaySubId, { resume_at: "now" });
            } catch (rpErr) {
                console.error(`Admin Razorpay ${action} failed:`, rpErr.message);
                return corsJson(request, { error: `Razorpay error: ${rpErr.message}` }, { status: 502 });
            }
        }

        const updateData = { updatedAt: FieldValue.serverTimestamp() };
        if (action === "cancel") {
            updateData.status = "cancelled";
            updateData.cancelledAt = FieldValue.serverTimestamp();
            updateData.cancelReason = "admin_action";
        } else if (action === "pause") {
            updateData.status = "paused";
            updateData.pausedAt = FieldValue.serverTimestamp();
        } else if (action === "resume") {
            updateData.status = "active";
            updateData.resumedAt = FieldValue.serverTimestamp();
        }

        await subRef.update(updateData);

        sendSubscriptionEmailSafe({
            to: subData.email, name: subData.name, action,
            planName: tierNames[subData.tier] || subData.tier, subscriptionId,
        });

        return corsJson(request, { success: true, action, subscriptionId, status: updateData.status });
    } catch (error) {
        console.error("Admin subscription manage failed:", error.message);
        return corsJson(request, { error: "Unable to manage subscription." }, { status: 500 });
    }
}
