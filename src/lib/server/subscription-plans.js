/**
 * Subscription plan definitions for DEV Infinity Cloud.
 * Each tier defines recurring price, one-time setup fee,
 * compute hours, and AI model API access.
 */

export const SUBSCRIPTION_TIERS = {
  base: {
    id: "base",
    name: "Starter",
    monthlyAmountINR: 3000,
    setupFeeINR: 100,
    description: "DEV Infinity Cloud — Starter Plan",
    computeHours: {
      total: 300,
      perHalf: 150,
      restricted: true, // 150 for first half, 150 for second half
    },
    apiAccess: {
      freeLLMs: true,
      gpt: false,
      gptHours: 0,
      gemini: false,
      geminiHours: 0,
      claude: false,
      claudeHours: 0,
    },
    features: [
      "300 compute hours per billing cycle (150 per half)",
      "Free LLM API access",
      "Community support",
      "Basic monitoring dashboard",
      "Email support",
    ],
    highlight: false,
    color: "var(--primary)",
  },
  medium: {
    id: "medium",
    name: "Pro",
    monthlyAmountINR: 12900,
    setupFeeINR: 1000,
    description: "DEV Infinity Cloud — Pro Plan",
    computeHours: {
      total: 600,
      perHalf: 600,
      restricted: false,
    },
    apiAccess: {
      freeLLMs: true,
      gpt: true,
      gptHours: 250,
      gemini: true,
      geminiHours: 450,
      claude: false,
      claudeHours: 0,
    },
    features: [
      "600 hours compute engine (unrestricted)",
      "ChatGPT API — 250 hours",
      "Google Gemini API — 450 hours",
      "Free LLM API access",
      "Priority email & chat support",
      "Advanced monitoring dashboard",
    ],
    highlight: true,
    color: "var(--accent)",
  },
  highest: {
    id: "highest",
    name: "Enterprise",
    monthlyAmountINR: 17900,
    setupFeeINR: 1200,
    description: "DEV Infinity Cloud — Enterprise Plan",
    computeHours: {
      total: 1000,
      perHalf: 1000,
      restricted: false,
      dedicatedGPU: true,
    },
    apiAccess: {
      freeLLMs: true,
      gpt: true,
      gptHours: 250,
      gemini: true,
      geminiHours: 450,
      claude: true,
      claudeHours: 0, // unlimited in enterprise
    },
    features: [
      "1000 hours dedicated compute engine",
      "Dedicated GPU access",
      "MATLAB & premium software suite",
      "ChatGPT API — 250 hours",
      "Google Gemini API — 450 hours",
      "Claude Models API access",
      "Free LLM API access",
      "Dedicated account manager",
      "24/7 priority support",
      "Custom SLA",
    ],
    highlight: false,
    color: "var(--accent-cool)",
  },
};

export const VALID_TIERS = Object.keys(SUBSCRIPTION_TIERS);

export const SUBSCRIPTION_TOTAL_CYCLES = 12;

export const STARTER_BILLING_OPTIONS = [
  { id: "15-days", label: "15 days", interval: 15, period: "daily", amountINR: SUBSCRIPTION_TIERS.base.monthlyAmountINR },
  { id: "monthly", label: "1 month", interval: 1, period: "monthly", amountINR: 5840 },
];
export const BILLING_OPTIONS = STARTER_BILLING_OPTIONS.map(({ id }) => id);

export function getPlan(tier, billing) {
  if (!VALID_TIERS.includes(tier)) return null;
  const plan = SUBSCRIPTION_TIERS[tier];
  const cycle = tier === "base"
    ? STARTER_BILLING_OPTIONS.find(({ id }) => id === (billing || STARTER_BILLING_OPTIONS[0].id))
    : (!billing || billing === "monthly") && { id: "monthly", label: "1 month", period: "monthly", interval: 1 };
  if (!cycle) return null;
  const key = tier === "base" ? `plan_${tier}_${cycle.id}` : `plan_${tier}`;
  return { ...plan, billing: cycle.id, billingLabel: cycle.label, period: cycle.period, interval: cycle.interval, key, monthlyAmountINR: cycle.amountINR ?? plan.monthlyAmountINR };
}

export function getCheckoutPlan(tier, billing, quotedFirstCharge) {
  const plan = getPlan(tier, billing);
  if (!plan || (tier === "base" && (!billing || quotedFirstCharge === undefined))) return null;
  const firstChargeAmount = (plan.monthlyAmountINR + plan.setupFeeINR) * 100;
  if (quotedFirstCharge !== undefined && quotedFirstCharge !== firstChargeAmount) return null;
  return { ...plan, firstChargeAmount };
}

export function billingLabel(tier, billing) {
  // Existing Starter records used the 15-day cycle before billing was stored.
  return getPlan(tier, billing)?.billingLabel ?? "billing cycle";
}

export function subscriptionPeriodEnd(entity, plan, now = new Date()) {
  if (Number.isFinite(entity?.current_end) && entity.current_end > 0) {
    return new Date(entity.current_end * 1000).toISOString();
  }
  const end = new Date(now);
  if (plan?.period === "daily") {
    end.setUTCDate(end.getUTCDate() + plan.interval);
  } else {
    const day = end.getUTCDate();
    end.setUTCDate(1);
    end.setUTCMonth(end.getUTCMonth() + 1);
    const lastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
    end.setUTCDate(Math.min(day, lastDay));
  }
  return end.toISOString();
}

export function subscriptionPlanMetadata(entity, notes) {
  const plan = getPlan(notes?.tier || "base", notes?.billing);
  if (!plan) return null;
  const agreedAmount = Number(notes?.recurringAmountINR);
  return {
    ...plan,
    monthlyAmountINR: Number.isSafeInteger(agreedAmount) && agreedAmount > 0
      ? agreedAmount : plan.id === "base" && !notes?.billing ? 200 : plan.monthlyAmountINR,
    currentPeriodEnd: subscriptionPeriodEnd(entity, plan),
  };
}
