import crypto from "crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb } from "@/lib/firebase-admin";
import { getPlan, subscriptionPeriodEnd, subscriptionPlanMetadata, subscriptionUsage } from "@/lib/server/subscription-plans";
import { cloudReceipt, queueReceiptEmail, receiptRef } from "@/lib/server/payment-receipts";
import { isReceiptPaymentId } from "@/lib/server/receipt-links.mjs";
import { activateAnnualCheckout } from "@/lib/server/cloud-annual-payments";
import { sendSubscriptionEmailSafe, tierNames } from "@/lib/server/subscription-emails";

/**
 * Verifies the Razorpay webhook signature.
 * Uses the RAZORPAY_WEBHOOK_SECRET environment variable.
 */
function verifyWebhookSignature(body, signature, secret) {
    const expected = crypto
        .createHmac("sha256", secret)
        .update(body)
        .digest("hex");

    const providedBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (providedBuffer.length !== expectedBuffer.length) {
        return false;
    }

    return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
}

/**
 * Build the initial Firestore document for a newly activated subscription.
 * Called only after the first successful payment.
 */
function buildNewSubscriptionDoc(subscriptionId, entity, notes) {
    const planConfig = subscriptionPlanMetadata(entity, notes);
    if (!planConfig) return null;

    const start = entity?.current_start > 0 ? new Date(entity.current_start * 1000).toISOString() : new Date().toISOString();
    return {
        tier: planConfig.id,
        name: notes?.name || "",
        email: notes?.email || "",
        phone: notes?.phone || "",
        status: "active",
        razorpaySubscriptionId: subscriptionId,
        razorpayPlanId: entity?.plan_id || "",
        activatedAt: FieldValue.serverTimestamp(),
        currentPeriodStart: start,
        currentPeriodEnd: planConfig.currentPeriodEnd,
        ...subscriptionUsage(planConfig),
        monthlyAmount: planConfig.monthlyAmountINR,
        billing: planConfig.billing,
        setupFee: planConfig.setupFeeINR,
        cycleCount: 1,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
    };
}

export async function POST(request) {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
        console.error("RAZORPAY_WEBHOOK_SECRET is not configured.");
        return new Response("Webhook not configured", { status: 500 });
    }

    const signature = request.headers.get("x-razorpay-signature");
    if (!signature) {
        return new Response("Missing signature", { status: 400 });
    }

    const rawBody = await request.text();

    if (!verifyWebhookSignature(rawBody, signature, webhookSecret)) {
        return new Response("Invalid signature", { status: 400 });
    }

    let event;
    try {
        event = JSON.parse(rawBody);
    } catch {
        return new Response("Invalid JSON", { status: 400 });
    }

    const { event: eventType, payload } = event;
    if (eventType === "payment.captured") {
        try {
            await activateAnnualCheckout(getAdminDb(), payload?.payment?.entity);
            return new Response("OK", { status: 200 });
        } catch (error) {
            console.error("Annual Cloud payment webhook failed", error.code || error.name);
            return new Response("Payment processing failed", { status: 500 });
        }
    }
    const entity = payload?.subscription?.entity;
    const subscriptionId = entity?.id;

    if (!subscriptionId) {
        return new Response("OK", { status: 200 });
    }

    const db = getAdminDb();
    const subRef = db.collection("subscriptions").doc(subscriptionId);

    try {
        switch (eventType) {
            case "subscription.activated": {
                // First successful payment — create the Firestore record now.
                const subSnap = await subRef.get();
                if (!subSnap.exists) {
                    const notes = entity?.notes || {};
                    const doc = buildNewSubscriptionDoc(subscriptionId, entity, notes);
                    if (doc) {
                        await subRef.set(doc);
                        console.log(`Webhook: created subscription ${subscriptionId} (${notes.tier}) after activation.`);
                        // Send activation email
                        sendSubscriptionEmailSafe({
                            to: notes.email,
                            name: notes.name,
                            action: "activated",
                            planName: tierNames[doc.tier] || doc.tier,
                            billing: doc.billing,
                            subscriptionId,
                        });
                    }
                } else {
                    const { tier, billing, status } = subSnap.data();
                    if (status === "active") break;
                    await subRef.update({
                        status: "active",
                        activatedAt: FieldValue.serverTimestamp(),
                        currentPeriodStart: FieldValue.serverTimestamp(),
                        currentPeriodEnd: subscriptionPeriodEnd(entity, getPlan(tier, billing)),
                        cycleCount: FieldValue.increment(1),
                        updatedAt: FieldValue.serverTimestamp(),
                        ...(getPlan(tier, billing) ? subscriptionUsage(getPlan(tier, billing)) : {}),
                    });
                }
                break;
            }

            case "subscription.charged": {
                const charge = payload.payment?.entity;
                if (charge?.status !== "captured" || charge.currency !== "INR" || !isReceiptPaymentId(charge.id) ||
                    !Number.isSafeInteger(charge.amount) || charge.amount <= 0) break;
                const stored = await db.runTransaction(async (tx) => {
                    const receipt = receiptRef(db, charge.id);
                    const [snapshot, priorReceipt] = await Promise.all([tx.get(subRef), tx.get(receipt)]);
                    if (priorReceipt.exists) return true;
                    const saved = snapshot.data();
                    const record = saved || buildNewSubscriptionDoc(subscriptionId, entity, entity.notes);
                    if (!record) return null;

                    const pending = record.pendingTierChange;
                    const applied = pending?.razorpayPlanId && pending.razorpayPlanId === entity.plan_id;
                    const tier = applied ? pending.to : record.tier;
                    const billing = applied ? pending.billing : record.billing;
                    const plan = getPlan(tier, billing);
                    const periodEnd = subscriptionPeriodEnd(entity, plan);
                    const newCycle = Date.parse(periodEnd) > Date.parse(record.currentPeriodEnd);
                    const cycleAmount = Math.round(Number(applied ? pending.monthlyAmount : record.monthlyAmount) * 100);
                    const setupAmount = Math.round(Number(record.setupFee) * 100);
                    tx.create(receipt, cloudReceipt({
                        payment: charge, record, reference: subscriptionId, tier, billing,
                        setupAmount: entity.paid_count === 1 && charge.amount === cycleAmount + setupAmount ? setupAmount : 0,
                    }));
                    if (saved?.lastPaymentId === charge.id || (!newCycle && saved?.cycleCount > entity.paid_count)) return true;
                    const payment = {
                        cycleCount: Math.max(record.cycleCount || 1, entity.paid_count || (newCycle ? (record.cycleCount || 0) + 1 : 1)),
                        lastPaymentId: charge.id,
                        lastChargedAt: FieldValue.serverTimestamp(),
                        lastChargeAmount: charge.amount,
                        updatedAt: FieldValue.serverTimestamp(),
                    };
                    if (!saved) {
                        tx.create(subRef, { ...record, ...payment });

                    } else if (newCycle || applied) {
                        tx.update(subRef, {
                            ...payment,
                            currentPeriodStart: entity.current_start > 0 ? new Date(entity.current_start * 1000).toISOString() : new Date().toISOString(),
                            currentPeriodEnd: periodEnd,
                            ...(applied && {
                                tier, billing, monthlyAmount: pending.monthlyAmount,
                                razorpayPlanId: entity.plan_id, pendingTierChange: FieldValue.delete(),
                            }),
                            ...(plan && subscriptionUsage(plan)),
                        });
                    } else {
                        tx.update(subRef, payment);
                    }
                    return true;
                });
                if (stored) queueReceiptEmail(db, charge.id);
                break;
            }

            case "subscription.completed": {
                if (!(await subRef.get()).exists) break;
                await subRef.update({
                    status: "completed",
                    completedAt: FieldValue.serverTimestamp(),
                    updatedAt: FieldValue.serverTimestamp(),
                });
                break;
            }

            case "subscription.paused": {
                const subSnap = await subRef.get();
                await subRef.update({
                    status: "paused",
                    pausedAt: FieldValue.serverTimestamp(),
                    updatedAt: FieldValue.serverTimestamp(),
                });
                if (subSnap.exists) {
                    const d = subSnap.data();
                    sendSubscriptionEmailSafe({
                        to: d.email,
                        name: d.name,
                        action: "paused",
                        planName: tierNames[d.tier] || d.tier,
                        subscriptionId,
                    });
                }
                break;
            }

            case "subscription.resumed": {
                const subSnap = await subRef.get();
                await subRef.update({
                    status: "active",
                    resumedAt: FieldValue.serverTimestamp(),
                    updatedAt: FieldValue.serverTimestamp(),
                });
                if (subSnap.exists) {
                    const d = subSnap.data();
                    sendSubscriptionEmailSafe({
                        to: d.email,
                        name: d.name,
                        action: "resumed",
                        planName: tierNames[d.tier] || d.tier,
                        subscriptionId,
                    });
                }
                break;
            }

            case "subscription.cancelled": {
                const subSnap = await subRef.get();
                await subRef.update({
                    status: "cancelled",
                    cancelledAt: FieldValue.serverTimestamp(),
                    cancelReason: entity?.ended_at ? "end_of_term" : "user_requested",
                    updatedAt: FieldValue.serverTimestamp(),
                });
                // Send cancellation email
                if (subSnap.exists) {
                    const d = subSnap.data();
                    sendSubscriptionEmailSafe({
                        to: d.email,
                        name: d.name,
                        action: "cancelled",
                        planName: tierNames[d.tier] || d.tier,
                        subscriptionId,
                    });
                }
                break;
            }

            case "subscription.halted": {
                await subRef.update({
                    status: "halted",
                    haltedAt: FieldValue.serverTimestamp(),
                    updatedAt: FieldValue.serverTimestamp(),
                });
                break;
            }

            default:
                break;
        }
    } catch (error) {
        console.error(`Webhook processing error for ${eventType}:`, error.message);
    }

    return new Response("OK", { status: 200 });
}
