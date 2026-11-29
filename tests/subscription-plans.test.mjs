import test from "node:test";
import assert from "node:assert/strict";
import {
    billingLabel, getCheckoutPlan, getPlan, subscriptionPeriodEnd, subscriptionPlanMetadata,
} from "../src/lib/server/subscription-plans.js";

test("Starter checkout locks both the quoted amount and chosen billing period", () => {
    const short = getCheckoutPlan("base", "15-days", 310_000);
    const monthly = getCheckoutPlan("base", "monthly", 594_000);
    assert.deepEqual([short.period, short.interval, short.monthlyAmountINR], ["daily", 15, 3000]);
    assert.deepEqual([monthly.period, monthly.interval, monthly.monthlyAmountINR], ["monthly", 1, 5840]);
    assert.notEqual(short.key, monthly.key);
    assert.equal(getCheckoutPlan("base", "monthly", 310_000), null);
    assert.equal(getCheckoutPlan("base", "15-days", 30_000), null);
    assert.equal(getCheckoutPlan("base"), null);
    assert.equal(getCheckoutPlan("medium", "15-days", 310_000), null);
    assert.equal(getCheckoutPlan("medium").firstChargeAmount, 1_390_000);
    assert.equal(getPlan("highest").monthlyAmountINR, 17900);
});

test("billing metadata preserves existing subscriptions and the authorized Starter amount", () => {
    assert.equal(billingLabel("base"), "15 days");
    assert.equal(subscriptionPlanMetadata({}, { tier: "base" }).monthlyAmountINR, 200);
    const periodEnd = "2027-02-28T12:00:00.000Z";
    const entity = { current_end: Date.parse(periodEnd) / 1000 };
    const starter = subscriptionPlanMetadata(entity, { tier: "base", billing: "monthly", recurringAmountINR: "5840" });
    assert.equal(starter.monthlyAmountINR, 5840);
    assert.equal(starter.billing, "monthly");
    assert.equal(starter.currentPeriodEnd, periodEnd);
    const start = new Date("2027-01-31T12:00:00.000Z");
    assert.equal(subscriptionPeriodEnd({}, starter, start), periodEnd);
    assert.equal(subscriptionPeriodEnd({}, getPlan("base", "15-days"), start), "2027-02-15T12:00:00.000Z");
});
