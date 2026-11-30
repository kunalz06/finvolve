import { createHash, randomUUID } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { getPlan, subscriptionPeriodEnd, subscriptionUsage } from "./subscription-plans";
import { cloudReceipt, queueReceiptEmail, receiptRef } from "./payment-receipts";

export const ANNUAL_PAYMENT_SOURCE = "cloud_annual";
const checkouts = "cloud_annual_checkouts";
const orders = "cloud_annual_orders";

export class AnnualPaymentError extends Error {}

export async function createAnnualCheckout(db, razorpay, plan, contact) {
    const key = createHash("sha256").update(`${plan.id}:${contact.email.toLowerCase()}`).digest("hex");
    const checkout = db.collection(checkouts).doc(key);
    const lease = randomUUID();
    const reserved = await db.runTransaction(async (tx) => {
        const current = (await tx.get(checkout)).data();
        const now = Date.now();
        if (Date.parse(current?.activeUntil) > now) throw new AnnualPaymentError("This annual plan is already active.");
        if (current?.orderId && !current.activeUntil) {
            if (current.amount === plan.firstChargeAmount) return current.orderId;
            throw new AnnualPaymentError("An earlier checkout has a different price. Contact support before paying.");
        }
        if (current?.leaseExpires > now) throw new AnnualPaymentError("Checkout is being prepared. Try again shortly.");
        tx.set(checkout, { lease, leaseExpires: now + 30_000, amount: plan.firstChargeAmount });
        return null;
    });

    if (reserved) return reserved;

    try {
        const order = await razorpay.orders.create({
            amount: plan.firstChargeAmount,
            currency: "INR",
            receipt: `annual_${lease.replaceAll("-", "")}`.slice(0, 40),
            notes: { source: ANNUAL_PAYMENT_SOURCE, tier: plan.id },
        });
        await db.runTransaction(async (tx) => {
            const current = (await tx.get(checkout)).data();
            if (current?.lease !== lease) throw new AnnualPaymentError("Checkout timed out. Please try again.");
            tx.create(db.collection(orders).doc(order.id), {
                ...contact, tier: plan.id, checkoutKey: key,
                amount: plan.firstChargeAmount, planFee: plan.monthlyAmountINR, setupFee: plan.setupFeeINR,
            });
            tx.update(checkout, { orderId: order.id, lease: null, leaseExpires: 0 });
        });
        return order.id;
    } catch (error) {
        await db.runTransaction(async (tx) => {
            if ((await tx.get(checkout)).data()?.lease === lease) tx.delete(checkout);
        });
        throw error;
    }
}

export async function activateAnnualCheckout(db, payment) {
    if (!/^order_[A-Za-z0-9]+$/.test(payment?.order_id || "") || !/^pay_[A-Za-z0-9]+$/.test(payment.id || "") || payment.status !== "captured" ||
        payment.captured !== true || payment.currency !== "INR") return false;
    const orderId = payment.order_id;
    const orderRef = db.collection(orders).doc(orderId);
    const result = await db.runTransaction(async (tx) => {
        const order = (await tx.get(orderRef)).data();
        const plan = getPlan(order?.tier, "annual");
        if (!order || !plan || payment.amount !== order.amount) return null;
        if (order.paymentId) return order.paymentId === payment.id ? { active: true } : null;

        const checkout = db.collection(checkouts).doc(order.checkoutKey);
        const state = (await tx.get(checkout)).data();
        const start = new Date().toISOString();
        const end = subscriptionPeriodEnd(null, plan, new Date(start));
        tx.create(db.collection("subscriptions").doc(orderId), {
            name: order.name, email: order.email, phone: order.phone, tier: order.tier,
            billing: "annual", monthlyAmount: order.planFee, setupFee: order.setupFee, status: "active",
            razorpayOrderId: orderId, lastPaymentId: payment.id, lastChargeAmount: payment.amount,
            currentPeriodStart: start, currentPeriodEnd: end, usagePeriodStart: start, cycleCount: 1,
            ...subscriptionUsage(plan),
            activatedAt: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
        });
        tx.create(receiptRef(db, payment.id), cloudReceipt({
            payment, record: order, reference: orderId, tier: order.tier, billing: "annual", setupAmount: order.setupFee * 100,
        }));
        tx.update(orderRef, { paymentId: payment.id });
        tx.set(checkout, { activeUntil: Date.parse(state?.activeUntil) > Date.parse(end) ? state.activeUntil : end }, { merge: true });
        return { active: true };
    });
    if (result?.active) queueReceiptEmail(db, payment.id);
    return Boolean(result?.active);
}
