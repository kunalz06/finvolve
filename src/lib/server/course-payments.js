import { randomUUID } from "node:crypto";
import Razorpay from "razorpay";
import { getAdminDb } from "@/lib/firebase-admin";
import { COURSE_ENROLLMENT_TYPES, COURSE_TERMS_VERSION, courseEnrollmentType, DEFAULT_SETTINGS, canPublish, courseRefundPolicy, courseCheckoutMode, courseCheckoutOpen, courseTerms } from "@/lib/course.mjs";
import { releaseSettings, scopedPrintBookingOpen } from "./course-release";
import { courseFees, courseEnrollmentTerms, electronicsEnrollmentOpen, ELECTRONICS_COURSE } from "@/lib/course-catalog.mjs";
import { courseCollection, currentCourse, withCourse } from "./course-environment";
import { courseReceipt } from "../receipt-document.mjs";
import { isReceiptPaymentId } from "./receipt-links.mjs";
import { queueReceiptEmail, receiptRef } from "./payment-receipts";
import { verifyRazorpaySignature } from "./payments";

const SOURCE = "professional_technology_course";
const LEASE_MS = 60_000;

export class CourseError extends Error {
    constructor(message, status = 400) {
        super(message);
        this.status = status;
    }
}

export function courseEnrollment(db, uid) {
    return db.collection(courseCollection("course_enrollments")).doc(uid);
}

export const isEnrolled = (record) => record?.paymentStatus === "confirmed" && !record.suspended;

const environment = process.env.VERCEL_ENV || process.env.NODE_ENV;

function paymentConfig() {
    // Use the existing Razorpay credentials for production orders.
    const keyId = ((environment === "preview" ? process.env.COURSE_RAZORPAY_KEY_ID : "") || process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "").trim();
    const keySecret = (environment === "preview" && process.env.COURSE_RAZORPAY_KEY_ID ? process.env.COURSE_RAZORPAY_KEY_SECRET : process.env.RAZORPAY_KEY_SECRET)?.trim();
    return { keyId, keySecret, mode: courseCheckoutMode(environment, keyId, keySecret) };
}

export function enrollmentCheckout(settings) {
    const { mode } = paymentConfig();
    return {
        enrollmentOpen: currentCourse().id === ELECTRONICS_COURSE
            ? Boolean(mode && electronicsEnrollmentOpen(settings))
            : courseCheckoutOpen(settings, environment, mode),
        preview: environment === "preview",
        paymentMode: mode,
    };
}

function paymentClient() {
    const { keyId, keySecret, mode } = paymentConfig();
    if (!mode) {
        throw new CourseError(environment === "preview"
            ? "This preview needs Razorpay Test Mode credentials."
            : "Course checkout is temporarily unavailable.", 503);
    }
    return { keyId, keySecret, razorpay: new Razorpay({ key_id: keyId, key_secret: keySecret }) };
}

function paymentDetails(record, keyId) {
    return {
        orderId: record.orderId, amount: record.amount, currency: "INR", keyId,
        prefill: { name: record.name, email: record.email, contact: record.phone },
    };
}

export async function startCoursePayment(student, identity, registration, settingsRef, quotedAmount) {
    const { razorpay, keyId } = paymentClient();
    const db = getAdminDb();
    const ref = courseEnrollment(db, student.uid);
    const lease = randomUUID();

    const reserved = await db.runTransaction(async (tx) => {
        const [snapshot, config] = await Promise.all([tx.get(ref), tx.get(settingsRef)]);
        const current = snapshot.data();
        if (current?.paymentStatus === "confirmed") return { confirmed: true };
        if (current?.paymentStatus === "refunded" || current?.suspended) {
            throw new CourseError("Contact course support about your enrollment.", 409);
        }
        const settings = releaseSettings(config.data());
        const publicSettings = settings.published && canPublish(settings) ? settings : DEFAULT_SETTINGS;
        const refundPolicy = courseRefundPolicy(publicSettings.refundPolicy);
        const terms = courseEnrollmentTerms(currentCourse(), publicSettings, courseTerms(publicSettings));
        if (registration && (registration.refundPolicy !== refundPolicy || JSON.stringify(registration.terms) !== JSON.stringify(terms))) {
            throw new CourseError("The enrollment terms changed. Review the updated terms before continuing.", 409);
        }
        const name = identity?.name || registration?.name;
        if (registration && !identity.name && (!name || name.length < 2)) throw new CourseError("Enter your full name.");
        const accepting = registration && {
            name,
            phone: registration.phone,
            dateOfBirth: registration.dateOfBirth,
            courseId: currentCourse().id,
            enrollmentType: registration.enrollmentType,
            fieldOfStudy: registration.fieldOfStudy ?? null,
            graduationDate: registration.graduationDate ?? null,
            cgpa: registration.cgpa ?? null,
            qualification: registration.qualification ?? null,
            currentRole: registration.currentRole ?? null,
            learningGoal: registration.learningGoal ?? null,
            experience: registration.experience,
            identityDocument: registration.identityDocument,
            photoConfirmed: true,
            github: registration.github,
            linkedin: registration.linkedin,
            hardcopy: registration.hardcopy,
            address: registration.hardcopy ? registration.address : "",
            email: identity.email,
            termsAcceptedAt: new Date().toISOString(),
            termsVersion: COURSE_TERMS_VERSION,
            acceptedTerms: terms,
            refundPolicyAccepted: refundPolicy,
        };
        if (current?.orderId) {
            if (current.amount !== quotedAmount || (registration && (current.hardcopy !== registration.hardcopy || courseEnrollmentType(current) !== registration.enrollmentType))) {
                throw new CourseError("An earlier checkout is saved. Reload the enrollment to review it.", 409);
            }
            if (!current.termsAcceptedAt || !current.identityDocument || current.termsVersion !== COURSE_TERMS_VERSION) {
                if (!accepting) throw new CourseError("Complete the enrollment form and accept the terms first.");
                if (!enrollmentCheckout(settings).enrollmentOpen) throw new CourseError("Registration is currently closed.", 409);
                tx.update(ref, accepting);
                return { ...current, ...accepting, existing: true };
            }
            return { existing: true, ...current };
        }
        if (!accepting) throw new CourseError("Complete the enrollment form and accept the terms first.");
        if (!enrollmentCheckout(settings).enrollmentOpen) throw new CourseError("Registration is currently closed.", 409);
        if (current?.leaseExpires > Date.now()) {
            throw new CourseError("Checkout is being prepared. Please try again shortly.", 409);
        }
        if (registration.hardcopy && (!scopedPrintBookingOpen(settings) || !settings.published || !canPublish(settings) || !Number.isSafeInteger(settings.hardcopyPrice) || settings.hardcopyPrice <= 0)) {
            throw new CourseError("Printed copies are currently unavailable.", 409);
        }

        const hardcopyPrice = registration.hardcopy ? settings.hardcopyPrice : 0;
        const amount = courseFees(currentCourse(), settings, COURSE_ENROLLMENT_TYPES)[registration.enrollmentType].fee + hardcopyPrice;
        if (amount !== quotedAmount) throw new CourseError("The price changed. Reload the enrollment to review it.", 409);
        const details = {
            ...accepting,
            amount,
            hardcopyPrice,
            paymentStatus: "pending",
            createdAt: current?.createdAt || new Date().toISOString(),
            lease,
            leaseExpires: Date.now() + LEASE_MS,
        };
        tx.set(ref, details, { merge: true });
        return details;
    });

    if (reserved.confirmed) return reserved;
    if (reserved.existing) {
        const settled = await reconcileCoursePayment(ref, reserved);
        if (settled.confirmed) return settled;
        const published = releaseSettings((await settingsRef.get()).data());
        if (settled.processing || settled.refunded || !enrollmentCheckout(published).enrollmentOpen) {
            throw new CourseError(settled.processing ? "Payment is being confirmed. Check its status shortly." : "Registration is currently closed for this order.", 409);
        }
        return paymentDetails(reserved, keyId);
    }

    try {
        const order = await razorpay.orders.create({
            amount: reserved.amount,
            currency: "INR",
            receipt: `course_${lease.replaceAll("-", "")}`.slice(0, 40),
            notes: { source: SOURCE, course: currentCourse().id },
        });
        const orderRef = db.collection(courseCollection("course_orders")).doc(order.id);
        await db.runTransaction(async (tx) => {
            const record = (await tx.get(ref)).data();
            if (record?.lease !== lease) throw new CourseError("Checkout timed out. Please try again.", 409);
            tx.update(ref, { orderId: order.id, lease: null, leaseExpires: 0 });
            tx.create(orderRef, { uid: student.uid, courseId: currentCourse().id });
        });
        return paymentDetails({ ...reserved, orderId: order.id }, keyId);
    } catch (error) {
        await db.runTransaction(async (tx) => {
            const record = (await tx.get(ref)).data();
            if (record?.lease === lease) tx.update(ref, { lease: null, leaseExpires: 0 });
        });
        throw error;
    }
}

export async function reconcileCoursePayment(ref, record, checkout) {
    if (!record?.orderId) return {};
    if (record.paymentStatus === "refunded") return { refunded: true };

    const { razorpay, keySecret } = paymentClient();
    if (checkout && (checkout.razorpay_order_id !== record.orderId || !verifyRazorpaySignature({
        orderId: record.orderId,
        paymentId: checkout.razorpay_payment_id,
        signature: checkout.razorpay_signature,
        keySecret,
    }))) {
        throw new CourseError("Payment verification failed.");
    }

    const payments = checkout
        ? [await razorpay.payments.fetch(checkout.razorpay_payment_id)]
        : (await razorpay.orders.fetchPayments(record.orderId)).items;
    const matches = payments.filter((payment) => payment.order_id === record.orderId &&
        Number(payment.amount) === record.amount && payment.currency === "INR");
    const captured = matches.find((payment) => payment.status === "captured" && payment.captured === true &&
        Number(payment.amount_refunded || 0) < record.amount);
    if (captured) return settleCoursePayment(ref, captured);
    const refunded = matches.find((payment) => payment.status === "refunded" || Number(payment.amount_refunded || 0) >= record.amount);
    if (refunded) return settleCoursePayment(ref, refunded);

    const processing = matches.some((payment) => payment.status === "authorized" || payment.status === "created");
    return { confirmed: false, processing };
}

export async function settleCoursePayment(ref, payment) {
    if (!isReceiptPaymentId(payment?.id)) return {};
    const db = getAdminDb();
    const result = await db.runTransaction(async (tx) => {
        const record = (await tx.get(ref)).data();
        if (!record || record.orderId !== payment.order_id || record.amount !== Number(payment.amount) || payment.currency !== "INR") return {};
        if (record.paymentId && record.paymentId !== payment.id) return {};
        if (record.paymentStatus === "refunded") return { refunded: true };
        if (payment.status === "refunded" || Number(payment.amount_refunded || 0) >= record.amount) {
            tx.update(ref, { paymentStatus: "refunded", paymentId: payment.id, refundedAt: new Date().toISOString() });
            if (record.confirmedAt) {
                tx.set(receiptRef(db, payment.id), courseReceipt({ ...record, paymentId: payment.id, paymentStatus: "refunded" },
                    enrollmentCheckout(DEFAULT_SETTINGS).paymentMode === "test"), { merge: true });
            }
            return { refunded: true };
        }
        if (payment.status !== "captured" || payment.captured !== true) return {};
        const confirmedAt = record.confirmedAt || new Date().toISOString();
        const receipt = receiptRef(db, payment.id);
        const exists = (await tx.get(receipt)).exists;
        if (!exists) {
            tx.create(receipt, courseReceipt({ ...record, confirmedAt, paymentId: payment.id, paymentStatus: "confirmed" },
                enrollmentCheckout(DEFAULT_SETTINGS).paymentMode === "test"));
        }
        if (record.paymentStatus !== "confirmed") {
            tx.update(ref, {
                paymentStatus: "confirmed", paymentId: payment.id, confirmedAt,
                ...(record.suspended && record.suspensionReason && !record.suspensionRefund && {
                    suspensionRefund: { amount: suspensionRefundAmount(record), processedAt: null },
                }),
            });
        }
        return { confirmed: true };
    });
    if (result.confirmed) queueReceiptEmail(db, payment.id);
    return result;
}

export function suspensionRefundAmount(record) {
    return Math.max(0, Math.floor((record.amount - (record.hardcopyPrice || 0)) / 2));
}

export async function confirmSuspensionRefund(db, ref, refundId) {
    const record = (await ref.get()).data();
    if (!record?.suspended || !record.paymentId || !record.suspensionRefund?.amount) {
        throw new CourseError("This enrollment has no suspension refund to verify.", 409);
    }
    const { razorpay } = paymentClient();
    const refund = await razorpay.refunds.fetch(refundId).catch(() => null);
    if (!refund || refund.status !== "processed" || refund.payment_id !== record.paymentId ||
        Number(refund.amount) !== record.suspensionRefund.amount) {
        throw new CourseError("Provide a processed Razorpay refund ID for this payment and the exact amount due.");
    }
    await db.runTransaction(async (tx) => {
        const current = (await tx.get(ref)).data();
        if (!current?.suspended || current.paymentId !== record.paymentId || current.suspensionRefund?.amount !== record.suspensionRefund.amount) {
            throw new CourseError("Enrollment changed. Reload the record and try again.", 409);
        }
        if (current.suspensionRefund.processedAt) {
            if (current.suspensionRefund.refundId !== refundId) throw new CourseError("A refund is already recorded.", 409);
            return;
        }
        const suspensionRefund = { ...current.suspensionRefund, refundId, processedAt: new Date().toISOString() };
        tx.update(ref, { suspensionRefund });
        if (current.confirmedAt && isReceiptPaymentId(current.paymentId)) {
            tx.set(receiptRef(db, current.paymentId), courseReceipt({ ...current, suspensionRefund },
                enrollmentCheckout(DEFAULT_SETTINGS).paymentMode === "test"), { merge: true });
        }
    });
    return { ok: true };
}

export async function reconcileCourseWebhook(orderId, paymentId) {
    const db = getAdminDb();
    const order = (await db.collection(courseCollection("course_orders")).doc(orderId).get()).data();
    if (!order) return;
    const { razorpay } = paymentClient();
    const payment = await razorpay.payments.fetch(paymentId);
    if (payment.order_id === orderId) await withCourse(order.courseId, () => settleCoursePayment(courseEnrollment(db, order.uid), payment));
}

export async function reconcileCourseRefund(paymentId) {
    const { razorpay } = paymentClient();
    const payment = await razorpay.payments.fetch(paymentId);
    if (!payment.order_id) return;
    const db = getAdminDb();
    const order = (await db.collection(courseCollection("course_orders")).doc(payment.order_id).get()).data();
    if (order) await withCourse(order.courseId, () => settleCoursePayment(courseEnrollment(db, order.uid), payment));
}
