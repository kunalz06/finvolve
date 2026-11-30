import { after } from "next/server";
import { z } from "zod";
import { createHash } from "node:crypto";
import { getAdminDb } from "@/lib/firebase-admin";
import { corsJson, corsPreflight } from "@/lib/server/cors";
import { checkRateLimit, getRequestIp } from "@/lib/server/rate-limit";
import { cloudReceipt, receiptRef, resendReceiptEmail } from "@/lib/server/payment-receipts";
import { isReceiptPaymentId } from "@/lib/server/receipt-links.mjs";

const input = z.object({
    subscriptionId: z.string().regex(/^(?:sub|order)_[a-zA-Z0-9]{1,100}$/),
    email: z.email().max(255),
});

export function OPTIONS(request) {
    return corsPreflight(request);
}

export async function POST(request) {
    const ipLimit = checkRateLimit(`cloud-receipt-ip:${getRequestIp(request)}`, { windowMs: 60 * 60_000, maxRequests: 12 });
    if (!ipLimit.allowed) return corsJson(request, { error: "Please wait before requesting another receipt." }, { status: 429 });
    const parsed = input.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return corsJson(request, { error: "Invalid subscription details." }, { status: 400 });
    if (process.env.VERCEL_ENV === "preview") return corsJson(request, { error: "Receipt emails are disabled in preview." }, { status: 403 });
    const { subscriptionId, email } = parsed.data;
    const hash = createHash("sha256").update(email.toLowerCase()).digest("hex");
    const emailLimit = checkRateLimit(`cloud-receipt-email:${hash}`, { windowMs: 60 * 60_000, maxRequests: 3 });
    if (!emailLimit.allowed) return corsJson(request, { error: "Please wait before requesting another receipt." }, { status: 429 });

    after(async () => {
        try {
            const db = getAdminDb();
            const record = (await db.collection("subscriptions").doc(subscriptionId).get()).data();
            if (record?.email?.toLowerCase() !== email.toLowerCase() || !isReceiptPaymentId(record.lastPaymentId)) return;
            const paymentId = record.lastPaymentId;
            const destination = receiptRef(db, paymentId);
            const receipt = await db.runTransaction(async (tx) => {
                const current = (await tx.get(destination)).data();
                if (current) return current.kind === "cloud" && current.reference === subscriptionId ? current : null;
                // Older payments may have a recorded captured amount but no receipt snapshot yet.
                const chargeDate = record.lastChargedAt || record.activatedAt;
                const created = chargeDate?.toMillis?.() ?? Date.parse(chargeDate);
                if (!Number.isSafeInteger(record.lastChargeAmount) || record.lastChargeAmount <= 0 || !Number.isFinite(created)) return null;
                const data = cloudReceipt({
                    payment: { id: paymentId, amount: record.lastChargeAmount, created_at: created / 1000 },
                    record, reference: subscriptionId, tier: record.tier, billing: record.billing,
                    setupAmount: record.billing === "annual" ? record.setupFee * 100 : 0,
                });
                tx.create(destination, data);
                return data;
            });
            if (receipt && !receipt.testMode && receipt.email?.toLowerCase() === record.email.toLowerCase()) await resendReceiptEmail(db, paymentId);
        } catch (error) {
            console.error("Cloud receipt resend failed", error.code || error.name);
        }
    });

    return corsJson(request, { ok: true }, { status: 202 });
}
