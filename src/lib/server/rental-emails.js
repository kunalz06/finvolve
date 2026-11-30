import { sendNewsletterMail } from "./newsletter";
import { PAYMENT_GATEWAY_NOTICE } from "../payment-guidance.mjs";
import { renderEmail } from "./email-template";
import { getBillBreakdown, RENTAL_CONFIG } from "./rental-plans";

const inr = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export function renderRentalActivatedHtml({ name, rentalId, days, expiresAt }) {
    return renderEmail({
        title: "Your Cloud rental is active",
        cloud: true,
        message: `Hi ${name || "there"}, you can use your Cloud rental now. We'll email your usage bill after the rental ends.`,
        details: [
            ["Rental ID", rentalId], ["Duration", `${days} days`],
            ["Access expires", expiresAt ? `${new Date(expiresAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST` : "Pending"],
            ["Upfront fee paid", inr(RENTAL_CONFIG.upfrontFeeINR)],
            ["Usage rate", `${inr(RENTAL_CONFIG.hourlyRateINR)} per actual compute hour`],
        ],
    });
}

export function renderRentalBillHtml({ name, rentalId, days, hoursUsed, billBreakdown, paymentUrl }) {
    const bill = billBreakdown || getBillBreakdown(hoursUsed || 0);
    return renderEmail({
        title: "Your Cloud rental bill is ready",
        cloud: true,
        message: `Hi ${name || "there"}, your ${days}-day rental has ended.`,
        details: [
            ["Rental ID", rentalId], ["Compute used", `${bill.hoursUsed} hours`],
            ["Actual usage rate", `${inr(bill.hourlyRateINR ?? RENTAL_CONFIG.hourlyRateINR)} per hour`],
            ["Total due", inr(bill.totalINR)],
        ],
        action: bill.totalINR > 0 ? { label: `Pay ${inr(bill.totalINR)} with Razorpay`, url: paymentUrl } : null,
        notice: bill.totalINR > 0 ? PAYMENT_GATEWAY_NOTICE : null,
        note: bill.totalINR > 0 ? null : "You have no additional charges.",
    });
}

export function renderRentalBillPaidHtml({ name, rentalId, hoursUsed, totalPaid }) {
    return renderEmail({
        title: "Cloud rental payment received",
        cloud: true,
        message: `Hi ${name || "there"}, we received your rental payment.`,
        details: [["Rental ID", rentalId], ["Compute used", `${hoursUsed || 0} hours`], ["Amount paid", inr(totalPaid)]],
    });
}

export async function sendRentalActivatedEmail({ to, name, rentalId, days, expiresAt }) {
    return sendNewsletterMail({
        to,
        subject: `Your Dev Software Cloud rental is now active (${days} days)`,
        text: `Hi ${name},\n\nYour ${days}-day cloud compute rental is now active (ID: ${rentalId}).\n\nAccess expires at: ${expiresAt ? new Date(expiresAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "N/A"}.\n\nUpfront fee: INR ${RENTAL_CONFIG.upfrontFeeINR}\nUsage billing: INR ${RENTAL_CONFIG.hourlyRateINR} per actual compute hour. INR ${RENTAL_CONFIG.computeRateINR} per ${RENTAL_CONFIG.computeHoursPerUnit} hours is a reference rate only; usage is not rounded up to a 20-hour block.\n\nYou will receive a detailed usage bill with a Dev Software payment portal link after your rental period ends.`,
        html: renderRentalActivatedHtml({ name, rentalId, days, expiresAt }),
    });
}

/**
 * Send the usage bill email with the Dev Software payment portal link.
 */
export async function sendRentalBillEmail({ to, name, rentalId, days, hoursUsed, billBreakdown, paymentUrl }) {
    const bd = billBreakdown || getBillBreakdown(hoursUsed || 0);
    return sendNewsletterMail({
        to,
        subject: `Your Dev Software Cloud usage bill \u2014 \u20B9${bd.totalINR.toLocaleString("en-IN")}`,
        text: `Hi ${name},\n\nYour ${days}-day cloud rental (ID: ${rentalId}) has ended.\n\nCompute hours used: ${bd.hoursUsed}\nReference rate: INR ${bd.baseRateINR ?? RENTAL_CONFIG.computeRateINR} per ${bd.baseHours ?? RENTAL_CONFIG.computeHoursPerUnit} hours (not a billing slab)\nActual usage rate: INR ${bd.hourlyRateINR ?? RENTAL_CONFIG.hourlyRateINR} per hour\nTotal due: INR ${bd.totalINR.toLocaleString("en-IN", { maximumFractionDigits: 2 })}${bd.totalINR > 0 ? `\n\n${PAYMENT_GATEWAY_NOTICE}\nPay with Razorpay: ${paymentUrl}` : "\n\nYou have no additional charges."}`,
        html: renderRentalBillHtml({ name, rentalId, days, hoursUsed, billBreakdown: bd, paymentUrl }),
    });
}

/**
 * Send the bill payment confirmation email.
 */
export async function sendRentalBillPaidEmail({ to, name, rentalId, hoursUsed, totalPaid }) {
    return sendNewsletterMail({
        to,
        subject: "Dev Software Cloud \u2014 Rental bill payment confirmed",
        text: `Hi ${name},\n\nPayment of INR ${totalPaid} received for rental ${rentalId}.\n\nCompute hours used: ${hoursUsed || 0}\nAmount paid: INR ${totalPaid}\n\nYour account is fully settled. Thank you!`,
        html: renderRentalBillPaidHtml({ name, rentalId, hoursUsed, totalPaid }),
    });
}
