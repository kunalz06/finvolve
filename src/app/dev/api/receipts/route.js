import { getAdminDb } from "@/lib/firebase-admin";
import { receiptFileName, renderReceiptDocument } from "@/lib/receipt-document.mjs";
import { receiptRef, receiptSecret } from "@/lib/server/payment-receipts";
import { verifyReceiptToken } from "@/lib/server/receipt-links.mjs";

export const dynamic = "force-dynamic";

const headers = {
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
};

function unavailable() {
    return new Response("This receipt link is invalid or expired. Request a new copy from your dashboard or contact Dev Software.", { status: 404, headers });
}

export async function GET(request) {
    const query = new URL(request.url).searchParams;
    const paymentId = query.get("payment");
    if (!verifyReceiptToken(paymentId, query.get("token"), receiptSecret())) return unavailable();
    try {
        const receipt = (await receiptRef(getAdminDb(), paymentId).get()).data();
        if (!receipt || receipt.testMode) return unavailable();
        return new Response(renderReceiptDocument(receipt), { headers: {
            ...headers,
            "Content-Type": "text/html; charset=utf-8",
            "Content-Disposition": `attachment; filename="${receiptFileName(receipt)}"`,
            "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; sandbox",
        } });
    } catch (error) {
        console.error("Receipt download failed", error.code || error.name);
        return new Response("The receipt is temporarily unavailable. Try again shortly.", { status: 503, headers });
    }
}
