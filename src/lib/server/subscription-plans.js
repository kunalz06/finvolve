export const CLOUD_MODEL_GROUPS = [
  { key: "gpt", name: "OpenAI", models: [
    { name: "GPT-6 Astra", id: "gpt-6-astra" },
    { name: "GPT-6 Sol", id: "gpt-6-sol" },
    { name: "GPT-6.2 Astra", id: "gpt-6.2-astra" },
    { name: "GPT-6.2 Sol", id: "gpt-6.2-sol" },
  ] },
  { key: "gemini", name: "Google Gemini", models: [
    { name: "Gemini 4 Hydrogen", id: "gemini-4-hydrogen" },
    { name: "Gemini 4 Neon", id: "gemini-4-neon" },
  ] },
  { key: "claude", name: "Anthropic Claude", models: [
    { name: "Claude Opus 5.5", id: "claude-opus-5-5" },
    { name: "Claude Sonnet 5.5", id: "claude-sonnet-5-5" },
  ] },
];

export const OPEN_WEIGHT_MODELS = ["Gemma 4", "DeepSeek V4 Flash", "Qwen3.8 Flash-Next"];

export const SUBSCRIPTION_TIERS = {
  base: {
    id: "base",
    name: "Starter",
    monthlyAmountINR: 3000,
    setupFeeINR: 100,
    description: "DEV Infinity Cloud — Starter Plan",
    computeHours: { total: 300, perHalf: 150, restricted: true },
    apiHours: { gpt: 100, gemini: 100, claude: 100 },
    features: ["Open-weight LLM access", "Community support", "Basic monitoring dashboard", "Email support"],
  },
  medium: {
    id: "medium",
    name: "Pro",
    monthlyAmountINR: 10000,
    setupFeeINR: 954,
    description: "DEV Infinity Cloud — Pro Plan",
    computeHours: { total: 800, restricted: false },
    apiHours: { gpt: 250, gemini: 300, claude: 250 },
    features: ["Open-weight LLM access", "Priority email & chat support", "Advanced monitoring dashboard"],
  },
  highest: {
    id: "highest",
    name: "Enterprise",
    monthlyAmountINR: 17900,
    setupFeeINR: 1200,
    description: "DEV Infinity Cloud — Enterprise Plan",
    computeHours: { total: 1000, restricted: false, dedicatedGPU: true },
    apiHours: { gpt: 400, gemini: 400, claude: 350 },
    features: ["Dedicated GPU access", "MATLAB & premium software suite", "Open-weight LLM access", "Dedicated account manager", "24/7 priority support", "Custom SLA"],
  },
};

export const VALID_TIERS = Object.keys(SUBSCRIPTION_TIERS);
export const SUBSCRIPTION_TOTAL_CYCLES = 12;
export const ANNUAL_DISCOUNT_PERCENT = 10;
export const STARTER_BILLING_OPTIONS = [
  { id: "15-days", label: "15 days", interval: 15, period: "daily", amountINR: SUBSCRIPTION_TIERS.base.monthlyAmountINR },
  { id: "monthly", label: "1 month", interval: 1, period: "monthly", amountINR: 5840 },
];
const STANDARD_BILLING_OPTIONS = [
  { id: "monthly", label: "1 month", interval: 1, period: "monthly" },
  { id: "annual", label: "1 year", interval: 1, period: "yearly" },
];
export const BILLING_OPTIONS = ["15-days", "monthly", "annual"];

export function getPlan(tier, billing) {
  if (!VALID_TIERS.includes(tier)) return null;
  const plan = SUBSCRIPTION_TIERS[tier];
  const cycles = tier === "base" ? STARTER_BILLING_OPTIONS : STANDARD_BILLING_OPTIONS;
  const cycle = cycles.find(({ id }) => id === (billing || cycles[0].id));
  if (!cycle) return null;

  const annual = cycle.id === "annual";
  const annualAmount = Math.round(plan.monthlyAmountINR * 12 * (100 - ANNUAL_DISCOUNT_PERCENT) / 100);
  const key = tier === "base" || annual ? `plan_${tier}_${cycle.id}` : `plan_${tier}`;
  const computeHours = tier === "base" && cycle.id === "monthly"
    ? { total: 650, perHalf: 325, restricted: true }
    : plan.computeHours;
  const quotaLabel = tier === "base" && cycle.id === "15-days" ? "15-day cycle" : "month";
  const computeLabel = computeHours.restricted
    ? `${computeHours.total} compute hours per ${quotaLabel} (${computeHours.perHalf} per half)`
    : `${computeHours.total.toLocaleString("en-IN")} compute hours per month`;
  const features = [
    computeLabel,
    ...CLOUD_MODEL_GROUPS.map(({ key, name }) => `${name} API · ${plan.apiHours[key]} hours per ${quotaLabel}`),
    ...plan.features,
  ];

  return {
    ...plan, computeHours, computeLabel, quotaLabel, features,
    billing: cycle.id, billingLabel: cycle.label, period: cycle.period, interval: cycle.interval, key,
    monthlyAmountINR: annual ? annualAmount : cycle.amountINR ?? plan.monthlyAmountINR,
    totalCycles: annual ? 1 : SUBSCRIPTION_TOTAL_CYCLES,
  };
}

export function planOptions(tier) {
  const cycles = tier === "base" ? STARTER_BILLING_OPTIONS : STANDARD_BILLING_OPTIONS;
  return cycles.map(({ id }) => getPlan(tier, id)).filter(Boolean);
}

export function getCheckoutPlan(tier, billing, quotedFirstCharge) {
  const plan = getPlan(tier, billing);
  if (!plan || !billing || quotedFirstCharge === undefined) return null;
  const firstChargeAmount = (plan.monthlyAmountINR + plan.setupFeeINR) * 100;
  return quotedFirstCharge === firstChargeAmount ? { ...plan, firstChargeAmount } : null;
}

export function billingLabel(tier, billing) {
  return getPlan(tier, billing)?.billingLabel ?? "billing cycle";
}

function addMonths(date, months) {
  const end = new Date(date);
  const day = end.getUTCDate();
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  end.setUTCDate(Math.min(day, lastDay));
  return end;
}

export function subscriptionPeriodEnd(entity, plan, now = new Date()) {
  if (Number.isFinite(entity?.current_end) && entity.current_end > 0) {
    return new Date(entity.current_end * 1000).toISOString();
  }
  if (plan?.period === "monthly" || plan?.period === "yearly") {
    return addMonths(now, plan.period === "yearly" ? 12 : 1).toISOString();
  }
  const end = new Date(now);
  end.setUTCDate(end.getUTCDate() + (plan?.interval || 30));
  return end.toISOString();
}

export function annualUsageWindow(start, end, now = Date.now()) {
  const first = new Date(start);
  const expires = Date.parse(end);
  if (!Number.isFinite(first.getTime()) || !Number.isFinite(expires) || now < first || now >= expires) return null;
  for (let i = 1; i <= 12; i++) {
    const boundary = Math.min(addMonths(first, i).getTime(), expires);
    if (now < boundary) return { startsAt: addMonths(first, i - 1).toISOString(), endsAt: new Date(boundary).toISOString() };
  }
  return null;
}

export function subscriptionUsage(plan, prior = {}) {
  return {
    computeUsage: {
      usedThisPeriod: prior.computeUsage?.usedThisPeriod ?? 0,
      firstHalfUsed: prior.computeUsage?.firstHalfUsed ?? 0,
      secondHalfUsed: prior.computeUsage?.secondHalfUsed ?? 0,
      totalAllowed: plan.computeHours.total,
      ...(plan.computeHours.restricted && { perHalf: plan.computeHours.perHalf }),
    },
    apiUsage: Object.fromEntries(CLOUD_MODEL_GROUPS.map(({ key }) => [
      key, { allowed: plan.apiHours[key], used: prior.apiUsage?.[key]?.used ?? 0 },
    ])),
  };
}

export function subscriptionPlanMetadata(entity, notes) {
  const plan = getPlan(notes?.tier || "base", notes?.billing);
  if (!plan) return null;
  const agreedAmount = Number(notes?.recurringAmountINR);
  const agreedSetup = Number(notes?.setupFeeINR);
  const priorAmount = plan.id === "base" && !notes?.billing ? 200 : plan.id === "medium" && !notes?.setupFeeINR ? 12900 : plan.monthlyAmountINR;
  return {
    ...plan,
    monthlyAmountINR: Number.isSafeInteger(agreedAmount) && agreedAmount > 0 ? agreedAmount : priorAmount,
    setupFeeINR: Number.isSafeInteger(agreedSetup) && agreedSetup >= 0 ? agreedSetup : plan.id === "medium" ? 1000 : plan.setupFeeINR,
    currentPeriodEnd: subscriptionPeriodEnd(entity, plan),
  };
}
