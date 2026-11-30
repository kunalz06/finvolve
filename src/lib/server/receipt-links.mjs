import { createHmac, timingSafeEqual } from "node:crypto";

export const RECEIPT_LINK_DAYS = 30;
const lifetime = 60 * 60 * 24 * RECEIPT_LINK_DAYS;
const paymentIdPattern = /^pay_[a-zA-Z0-9]{1,100}$/;

export function isReceiptPaymentId(value) {
    return typeof value === "string" && paymentIdPattern.test(value);
}

function signature(key, paymentId, expires) {
    return createHmac("sha256", key).update(`receipt:v1:${paymentId}:${expires}`).digest("base64url");
}

export function createReceiptToken(paymentId, key, now = Date.now()) {
    if (!key || !isReceiptPaymentId(paymentId)) return null;
    const expires = Math.floor(now / 1000) + lifetime;
    return `${expires}.${signature(key, paymentId, expires)}`;
}

export function verifyReceiptToken(paymentId, token, key, now = Date.now()) {
    if (!key || !isReceiptPaymentId(paymentId)) return false;
    const match = /^(\d{10})\.([a-zA-Z0-9_-]{43})$/.exec(token || "");
    if (!match) return false;
    const [, expires, signed] = match;
    if (Number(expires) <= Math.floor(now / 1000)) return false;
    return timingSafeEqual(Buffer.from(signed), Buffer.from(signature(key, paymentId, expires)));
}
