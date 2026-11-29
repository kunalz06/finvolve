import test from "node:test";
import assert from "node:assert/strict";
import {
    annualUsageWindow, billingLabel, getCheckoutPlan, getPlan, subscriptionPeriodEnd, subscriptionPlanMetadata, subscriptionUsage,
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
    assert.equal(getCheckoutPlan("medium", "monthly", 1_390_000), null);
    assert.equal(getCheckoutPlan("medium", "monthly", 1_095_400).firstChargeAmount, 1_095_400);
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


test("monthly Starter and both higher tiers use the selected compute and API quota", () => {
    const starter = getPlan("base", "monthly");
    assert.deepEqual(starter.computeHours, { total: 650, perHalf: 325, restricted: true });
    assert.equal(getPlan("base", "15-days").computeHours.total, 300);
    assert.equal(getPlan("medium").computeHours.total, 800);
    assert.deepEqual(starter.apiHours, { gpt: 100, gemini: 100, claude: 100 });
    assert.deepEqual(getPlan("medium").apiHours, { gpt: 250, gemini: 300, claude: 250 });
    assert.deepEqual(getPlan("highest").apiHours, { gpt: 400, gemini: 400, claude: 350 });
    const usage = subscriptionUsage(starter, { computeUsage: { usedThisPeriod: 30 }, apiUsage: { claude: { used: 25 } } });
    assert.equal(usage.computeUsage.usedThisPeriod, 30);
    assert.equal(usage.computeUsage.perHalf, 325);
    assert.deepEqual(usage.apiUsage.claude, { allowed: 100, used: 25 });
});

test("annual plans apply the 10% discount to plan fees and reset monthly within their prepaid term", () => {
    assert.equal(getPlan("base", "annual"), null);
    assert.equal(getCheckoutPlan("medium", "annual", 1_095_400), null);
    assert.equal(getCheckoutPlan("medium", "annual", 10_895_400).firstChargeAmount, 10_895_400);
    const enterprise = getCheckoutPlan("highest", "annual", 19_452_000);
    assert.equal(enterprise.monthlyAmountINR, 193320);
    assert.equal(enterprise.period, "yearly");
    assert.equal(enterprise.totalCycles, 1);
    assert.equal(enterprise.computeHours.total, 1000);
    const start = "2027-01-31T12:00:00.000Z";
    const end = "2028-01-31T12:00:00.000Z";
    assert.equal(subscriptionPeriodEnd({}, enterprise, new Date(start)), end);
    assert.deepEqual(annualUsageWindow(start, end, Date.parse("2027-02-28T12:00:00.000Z")), {
        startsAt: "2027-02-28T12:00:00.000Z", endsAt: "2027-03-31T12:00:00.000Z",
    });
    assert.equal(annualUsageWindow(start, end, Date.parse(end)), null);
});

test("new and pending legacy Pro subscriptions keep the originally agreed fees", () => {
    const previous = subscriptionPlanMetadata({}, { tier: "medium", recurringAmountINR: "12900", billing: "monthly" });
    assert.equal(previous.monthlyAmountINR, 12900);
    assert.equal(previous.setupFeeINR, 1000);
    const updated = subscriptionPlanMetadata({}, { tier: "medium", recurringAmountINR: "10000", setupFeeINR: "954", billing: "monthly" });
    assert.equal(updated.monthlyAmountINR, 10000);
    assert.equal(updated.setupFeeINR, 954);
});
