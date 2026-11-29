import { FieldValue } from "firebase-admin/firestore";

export async function ensureSubscriptionPlan(razorpay, db, plan) {
    const ref = db.collection("config").doc(plan.key);
    const cached = (await ref.get()).data();
    if (cached?.razorpayPlanId && cached.monthlyAmount === plan.monthlyAmountINR &&
        cached.period === plan.period && cached.interval === plan.interval) {
        return cached.razorpayPlanId;
    }

    const created = await razorpay.plans.create({
        period: plan.period,
        interval: plan.interval,
        item: {
            name: `${plan.name} · ${plan.billingLabel}`,
            amount: plan.monthlyAmountINR * 100,
            currency: "INR",
            description: plan.description,
        },
        notes: { tier: plan.id, billing: plan.billing, source: "dev_infinity_cloud" },
    });

    return db.runTransaction(async (tx) => {
        const current = (await tx.get(ref)).data();
        if (current?.razorpayPlanId && current.monthlyAmount === plan.monthlyAmountINR &&
            current.period === plan.period && current.interval === plan.interval) return current.razorpayPlanId;
        tx.set(ref, {
            razorpayPlanId: created.id,
            tier: plan.id,
            billing: plan.billing,
            monthlyAmount: plan.monthlyAmountINR,
            setupFee: plan.setupFeeINR,
            period: plan.period,
            interval: plan.interval,
            createdAt: FieldValue.serverTimestamp(),
        });
        return created.id;
    });
}
