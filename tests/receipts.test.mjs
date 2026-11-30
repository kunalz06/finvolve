import test from "node:test";
import assert from "node:assert/strict";
import { createReceiptToken, verifyReceiptToken, RECEIPT_LINK_DAYS } from "../src/lib/server/receipt-links.mjs";
import { COURSE_ENROLLMENT_TYPES, courseEnrollmentType } from "../src/lib/course.mjs";
import { courseReceipt, receiptFileName, renderReceiptDocument } from "../src/lib/receipt-document.mjs";
import { renderEmail } from "../src/lib/server/email-template.js";
import { PAYMENT_GATEWAY_NOTICE } from "../src/lib/payment-guidance.mjs";

test("receipt download tokens are tied to one payment and expire", () => {
    const start = Date.parse("2026-11-30T09:00:00Z");
    const expires = start + RECEIPT_LINK_DAYS * 86_400_000;
    const token = createReceiptToken("pay_ABC123", "test-key", start);
    assert.ok(verifyReceiptToken("pay_ABC123", token, "test-key", expires - 1));
    assert.equal(verifyReceiptToken("pay_ABC123", token, "test-key", expires), false);
    assert.equal(verifyReceiptToken("pay_OTHER", token, "test-key", start), false);
    assert.equal(verifyReceiptToken("pay_ABC123", token, "wrong-key", start), false);
    assert.equal(verifyReceiptToken("pay_ABC123", token + "x", "test-key", start), false);
});

test("course receipts preserve the paid amount, itemization and refund status", () => {
    const receipt = courseReceipt({
        name: "Student <script>", email: "student@example.com", paymentId: "pay_ABC123", orderId: "order_QA",
        confirmedAt: "2026-11-30T20:00:00Z", amount: 1_750_000, hardcopyPrice: 120_000,
        paymentStatus: "confirmed", suspensionRefund: { amount: 815_000, processedAt: "2026-12-02" },
    });
    assert.equal(receiptFileName(receipt), "dev-software-course-receipt-pay_ABC123.html");
    assert.deepEqual(receipt.items, [["Course enrollment", 1_630_000], ["Printed study materials", 120_000]]);
    const html = renderReceiptDocument(receipt);
    assert.match(html, /Student &lt;script&gt;/);
    assert.doesNotMatch(html, /<script>/);
    assert.match(html, /1 December 2026/);
    assert.match(html, /₹17,500/);
    assert.match(html, /partial refund of ₹8,150/);
});

test("receipt email uses a prominent total and a download button, payment requests show provider guidance", () => {
    const receipt = renderEmail({
        title: "Cloud payment receipt", receiptTotal: "₹10,954",
        action: { label: "Download receipt", url: "https://devsoftwareai.live/dev/api/receipts?token=synthetic" },
    });
    assert.match(receipt, /Total paid/);
    assert.match(receipt, /Download receipt/);
    assert.match(receipt, /prefers-color-scheme:dark/);
    assert.doesNotMatch(receipt, /Cashfree/);
    const request = renderEmail({
        title: "Payment request", notice: PAYMENT_GATEWAY_NOTICE,
        action: { label: "Pay with Razorpay", url: "https://devsoftwareai.live/dev/payments" },
    });
    assert.match(request, /Cashfree is temporarily unavailable/);
    assert.ok(request.indexOf(PAYMENT_GATEWAY_NOTICE) < request.indexOf("Pay with Razorpay"));
});

test("enrollment prices distinguish current students and upskilling learners", () => {
    const { student, upskilling } = COURSE_ENROLLMENT_TYPES;
    assert.equal(student.fee, 1_630_000);
    assert.equal(upskilling.fee - student.fee, 200_000);
    assert.equal(courseEnrollmentType({ amount: student.fee }), "student");

    const receipt = courseReceipt({ enrollmentType: "upskilling", amount: upskilling.fee + 120_000, hardcopyPrice: 120_000 });
    assert.deepEqual(receipt.items, [[`Course enrollment · ${upskilling.label}`, 1_830_000], ["Printed study materials", 120_000]]);
});
