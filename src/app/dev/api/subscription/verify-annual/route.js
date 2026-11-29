import Razorpay from "razorpay";
import { z } from "zod";
import { getAdminDb } from "@/lib/firebase-admin";
import { activateAnnualCheckout } from "@/lib/server/cloud-annual-payments";
import { corsJson, corsPreflight } from "@/lib/server/cors";
import { getRazorpayServerCredentials, verifyRazorpaySignature } from "@/lib/server/payments";
import { checkRateLimit, getRequestIp } from "@/lib/server/rate-limit";

const callbackSchema = z.object({
    razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]+$/),
    razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/),
    razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/),
});

export function OPTIONS(request) {
    return corsPreflight(request);
}

export async function POST(request) {
    const limit = checkRateLimit(`cloud-annual-verify:${getRequestIp(request)}`, { windowMs: 60_000, maxRequests: 12 });
    if (!limit.allowed) return corsJson(request, { error: "Too many requests. Try again shortly." }, { status: 429 });

    const callback = callbackSchema.safeParse(await request.json().catch(() => null));
    if (!callback.success) return corsJson(request, { error: "Invalid payment details." }, { status: 400 });

    try {
        const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = callback.data;
        const { keyId, keySecret } = getRazorpayServerCredentials();
        if (!verifyRazorpaySignature({ orderId, paymentId, signature, keySecret })) {
            return corsJson(request, { error: "Payment signature could not be verified." }, { status: 400 });
        }
        const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
        const payment = await razorpay.payments.fetch(paymentId);
        if (payment.order_id === orderId && await activateAnnualCheckout(getAdminDb(), payment)) {
            return corsJson(request, { active: true });
        }
        return corsJson(request, { active: false }, { status: 202 });
    } catch (error) {
        console.error("Annual Cloud payment verification failed", error.code || error.name);
        return corsJson(request, { error: "Unable to verify the annual payment right now." }, { status: 503 });
    }
}
