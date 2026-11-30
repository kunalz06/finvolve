import crypto from "crypto";
import nodemailer from "nodemailer";
import { getCanonicalApiUrl, getCanonicalSiteUrl } from "@/lib/server/site-url";
import { SUPPORT_EMAIL } from "@/lib/site-contact";

import { PAYMENT_GATEWAY_NOTICE } from "../payment-guidance.mjs";
import { ensureEmailBrandLogo, renderEmail } from "./email-template";

export const NEWSLETTER_COLLECTION = "newsletter_subscribers";

export function normalizeNewsletterEmail(email) {
    return String(email || "").trim().toLowerCase();
}

export function createUnsubscribeToken() {
    return crypto.randomBytes(32).toString("hex");
}

export function getNewsletterSiteUrl(request) {
    return getCanonicalSiteUrl(request);
}

export function getNewsletterApiUrl(request) {
    return getCanonicalApiUrl(request);
}

export function getUnsubscribeUrl({ request, token }) {
    return `${getNewsletterApiUrl(request)}/dev/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
}

function getBooleanEnv(value, fallback = false) {
    if (value === undefined || value === null || value === "") return fallback;
    return ["1", "true", "yes"].includes(String(value).toLowerCase());
}

function getTransportConfig() {
    const host = process.env.NEWSLETTER_SMTP_HOST;
    const port = Number(process.env.NEWSLETTER_SMTP_PORT || 465);
    const user = process.env.NEWSLETTER_SMTP_USER;
    const pass = process.env.NEWSLETTER_SMTP_PASS;

    if (!host || !user || !pass) {
        throw new Error("Newsletter SMTP is not configured.");
    }

    return {
        host,
        port,
        secure: getBooleanEnv(process.env.NEWSLETTER_SMTP_SECURE, port === 465),
        auth: { user, pass },
    };
}

function getFromAddress() {
    const address = process.env.NEWSLETTER_FROM_EMAIL || process.env.NEWSLETTER_SMTP_USER;
    if (!address) throw new Error("Newsletter from email is not configured.");
    return { name: "Dev Software", address };
}

export function renderNewsletterHtml({ title, body, unsubscribeUrl }) {
    return renderEmail({ title, message: body, unsubscribeUrl });
}

export async function sendNewsletterMail({ to, subject, text, html, unsubscribeUrl }) {
    const transporter = nodemailer.createTransport(getTransportConfig());
    const from = getFromAddress();
    const textBody = unsubscribeUrl ? `${text}\n\nUnsubscribe: ${unsubscribeUrl}` : text;

    return transporter.sendMail({
        from,
        to,
        replyTo: process.env.NEWSLETTER_REPLY_TO || SUPPORT_EMAIL,
        subject,
        text: textBody,
        html: ensureEmailBrandLogo(html),
    });
}

export function renderProjectRequestAcknowledgementHtml({ name, projectType, timeline, description }) {
    return renderEmail({
        title: "We received your project request",
        message: `Hi ${name || "there"}, we'll review your request and follow up by email.`,
        details: [
            ["Project type", projectType || "To be discussed"],
            ["Timeline", typeof timeline === "number" ? `${timeline} weeks` : timeline || "To be discussed"],
        ],
        note: description,
    });
}

export function renderPaymentLinkHtml({ clientName, amount, currency = "INR", paymentUrl, expiresAt, notes }) {
    return renderEmail({
        title: "Your payment link is ready",
        message: `Hi ${clientName || "there"}, you can pay securely using the link below.`,
        details: [
            ["Amount", `${currency} ${Number(amount || 0).toLocaleString("en-IN")}`],
            ["Link expires", expiresAt ? `${new Date(expiresAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST` : "Soon"],
        ],
        action: { label: "Pay with Razorpay", url: paymentUrl },
        notice: PAYMENT_GATEWAY_NOTICE,
        note: notes,
    });
}
