import { after } from "next/server";
import { courseCollection } from "./course-environment";
import { getCanonicalApiUrl, getCanonicalSiteUrl } from "./site-url";
import { renderEmail } from "./email-template";
import { sendNewsletterMail } from "./newsletter";
import { createReceiptToken, RECEIPT_LINK_DAYS } from "./receipt-links.mjs";
import { receiptDate } from "../receipt-document.mjs";
import { inr } from "../course.mjs";
import { billingLabel, getPlan } from "./subscription-plans";

export const receiptRef = (db, paymentId) => db.collection(courseCollection("payment_receipts")).doc(paymentId);
export const receiptSecret = () => process.env.RECEIPT_LINK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;

export function cloudReceipt({ payment, record, reference, tier, billing, setupAmount = 0 }) {
    const plan = getPlan(tier, billing);
    const name = plan?.name || "Subscription";
    return {
        kind: "cloud", recipient: record.name || "", email: record.email || "", paymentId: payment.id, reference,
        paidAt: Number.isFinite(payment.created_at) && payment.created_at > 0 ? new Date(payment.created_at * 1000).toISOString() : new Date().toISOString(),
        amount: payment.amount, title: `Dev Software Cloud · ${name}`, billingPeriod: billingLabel(tier, billing),
        items: setupAmount > 0 && setupAmount < payment.amount
            ? [[`${name} plan`, payment.amount - setupAmount], ["One-time setup fee", setupAmount]]
            : [[`${name} subscription payment`, payment.amount]],
        testMode: (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "").startsWith("rzp_test_"),
    };
}

function receiptUrl(paymentId) {
    const token = createReceiptToken(paymentId, receiptSecret());
    if (!token) throw new Error("Receipt link configuration is unavailable.");
    const base = getCanonicalApiUrl() || getCanonicalSiteUrl() || "https://devsoftwareai.live";
    const url = new URL("/dev/api/receipts", base);
    url.searchParams.set("payment", paymentId);
    url.searchParams.set("token", token);
    return url.href;
}

export async function sendReceiptEmail(receipt) {
    const download = receiptUrl(receipt.paymentId);
    const title = receipt.kind === "course" ? "Your course payment receipt" : "Your Cloud payment receipt";
    const amount = inr(receipt.amount);
    const date = receiptDate(receipt.paidAt);
    const note = `This link expires in ${RECEIPT_LINK_DAYS} days. Open the saved receipt to print or save it as a PDF.`;
    const details = [["Paid on (IST)", date], ["Payment ID", receipt.paymentId]];
    return sendNewsletterMail({
        to: receipt.email,
        subject: `${title} | Dev Software`,
        text: `${title}\n\n${receipt.title}\nTotal paid: ${amount}\nPaid on (IST): ${date}\nPayment ID: ${receipt.paymentId}\n\nDownload receipt: ${download}\n${note}`,
        html: renderEmail({
            title, message: receipt.title, details, receiptTotal: amount, cloud: receipt.kind === "cloud",
            action: { label: "Download receipt", url: download }, note,
        }),
    });
}

export function resendReceiptEmail(db, paymentId) {
    return deliverReceiptEmail(db, paymentId, true);
}

async function deliverReceiptEmail(db, paymentId, resend = false) {
    const ref = receiptRef(db, paymentId);
    const receipt = await db.runTransaction(async (tx) => {
        const data = (await tx.get(ref)).data();
        const recent = Date.parse(data?.emailSentAt) > Date.now() - 120_000;
        if (!data?.email || data.testMode || data.emailLeaseUntil > Date.now() ||
            (resend ? recent : data.emailSentAt)) return null;
        tx.update(ref, { emailLeaseUntil: Date.now() + 120_000 });
        return data;
    });
    if (!receipt) return false;
    try {
        await sendReceiptEmail(receipt);
        await ref.update({ emailLeaseUntil: 0, emailSentAt: new Date().toISOString() });
        return true;
    } catch (error) {
        await ref.update({ emailLeaseUntil: 0 });
        throw error;
    }
}

export function queueReceiptEmail(db, paymentId) {
    if (process.env.VERCEL_ENV === "preview") return;
    after(async () => {
        try {
            await deliverReceiptEmail(db, paymentId);
        } catch (error) {
            console.error("Receipt email delivery failed", error.code || error.name);
        }
    });
}
