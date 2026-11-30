import { sendNewsletterMail } from "./newsletter";
import { renderEmail } from "./email-template";
import { getCanonicalSiteUrl } from "./site-url";
import { billingLabel, getPlan, SUBSCRIPTION_TIERS } from "./subscription-plans";

export const tierNames = {
    base: "Starter Plan",
    medium: "Pro Plan",
    highest: "Enterprise Plan",
};

const messages = {
    activated: ["Your Cloud subscription is active", "You can review your plan and usage in the Cloud Dashboard."],
    charged: ["Cloud payment received", "We received your payment."],
    cancelled: ["Cloud subscription cancelled", "You can use your subscription until the end of the current paid period."],
    paused: ["Cloud subscription paused", "Billing and usage are on hold while your subscription is paused."],
    resumed: ["Cloud subscription resumed", "Your compute and AI model access is restored."],
    tier_change: ["Cloud plan change scheduled", "Your new plan takes effect at the next renewal."],
};

export async function sendSubscriptionEmail({ to, name, action, planName, billing, subscriptionId, amount, newPlanName }) {
    const [title, summary] = messages[action] || ["Cloud subscription update", "Your subscription has been updated."];
    const tier = Object.keys(SUBSCRIPTION_TIERS).find((key) => [key, tierNames[key], SUBSCRIPTION_TIERS[key].name].includes(planName));
    const plan = getPlan(tier, billing);
    const siteUrl = getCanonicalSiteUrl() || "https://devsoftwareai.live";
    const dashboardUrl = `${siteUrl.replace(/\/$/, "")}/dev/cloud/dashboard`;
    const message = `Hi ${name || "there"}, ${summary.charAt(0).toLowerCase()}${summary.slice(1)}`;
    const details = [
        ["Plan", planName || "Cloud"], ["Reference", subscriptionId || "Pending"],
        ...(billing && plan ? [["Billing period", billingLabel(tier, billing)]] : []),
        ...(amount != null ? [["Amount paid", `₹${(Number(amount) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`]] : []),
        ...(newPlanName ? [["New plan", newPlanName]] : []),
    ];

    return sendNewsletterMail({
        to,
        subject: `${title} | Dev Software`,
        text: `${message}\n\n${details.map(([label, value]) => `${label}: ${value}`).join("\n")}\n\nCloud Dashboard: ${dashboardUrl}`,
        html: renderEmail({ title, message, details, cloud: true, action: { label: "Open Cloud Dashboard", url: dashboardUrl } }),
    });
}

export function sendSubscriptionEmailSafe(options) {
    sendSubscriptionEmail(options).catch((error) => {
        console.warn(`[subscription-email] ${options.action} could not be sent:`, error.message);
    });
}
