"use client";

import { courseReceipt, receiptDate, receiptFileName, renderReceiptDocument } from "@/lib/receipt-document.mjs";
import { Notice, useCourseActions } from "./Account";
import { courseDefinition, ELECTRONICS_COURSE, ELECTRONICS_TRAINING_PARTNER } from "@/lib/course-catalog.mjs";
import { inr } from "@/lib/course.mjs";
import styles from "./course.module.css";

const dateFormatter = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });

function formatDate(value) {
    return value && dateFormatter.format(new Date(value));
}

function printableDocument(title, description, rows, testMode) {
    const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
    return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} | Dev Software</title>
<style>
@page { margin: 18mm; }
body { color: #16203a; background: #fff; font: 16px/1.55 system-ui, sans-serif; margin: 0; }
main { border: 2px solid #ae1029; max-width: 45rem; padding: clamp(1.25rem, 5vw, 3rem); margin: 1.5rem auto; }
strong { color: #ae1029; } h1 { font-size: 2rem; margin: .5rem 0 1rem; } p { overflow-wrap: anywhere; }
dl { margin-top: 1.75rem; } dt { font-weight: 700; } dd { margin: 0 0 .7rem; overflow-wrap: anywhere; }
@media print { main { margin: 0; break-inside: avoid; } }
</style>
<main><strong>Dev Software</strong><h1>${escape(title)}</h1>
${testMode ? "<p>Razorpay Test Mode</p>" : ""}
<p>${escape(description)}</p><dl>${rows.filter(([, value]) => Boolean(value)).map(([label, value]) =>
        `<dt>${escape(label)}</dt><dd>${escape(value)}</dd>`).join("")}</dl></main></html>`;
}

function DocumentActions({ title, description, rows, testMode, fileName, receipt }) {
    const html = receipt ? renderReceiptDocument(receipt) : printableDocument(title, description, rows, testMode);

    function print() {
        const frame = document.createElement("iframe");
        frame.title = title;
        frame.setAttribute("aria-hidden", "true");
        frame.style.cssText = "position: fixed; width: 0; height: 0; border: 0;";
        frame.onload = () => {
            const target = frame.contentWindow;
            target.addEventListener("afterprint", () => frame.remove(), { once: true });
            target.print();
        };
        frame.srcdoc = html;
        document.body.appendChild(frame);
    }

    function download() {
        const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = fileName;
        anchor.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    }

    return <div className={styles.actions}>
        <button type="button" className={styles.secondary} onClick={print}>Print {title.toLowerCase()} / save as PDF</button>
        <button type="button" className={styles.secondary} onClick={download}>Download {title.toLowerCase()}{receipt ? " (HTML)" : ""}</button>
    </div>;
}

export function CourseDocuments({ user, enrollment, showCertificate = false, testMode = false }) {
    const { busy, error, message, setMessage, run } = useCourseActions(user);
    if (!enrollment) return null;
    const course = courseDefinition(enrollment.courseId) ?? courseDefinition();
    const electronics = course.id === ELECTRONICS_COURSE;
    const receipt = enrollment.paymentId && enrollment.confirmedAt ? courseReceipt(enrollment, testMode) : null;
    if (!receipt && !showCertificate) return null;

    return <section className={styles.panel} aria-label="Course documents">
        {receipt && <div className={styles.receiptCard}>
            <div><h2>Payment receipt</h2><p>{receiptDate(receipt.paidAt)} · {receipt.refundNote || (testMode ? "Test payment" : "Payment received")}</p></div>
            <strong className={styles.receiptAmount}>{inr(receipt.amount)}</strong>
            <div className={styles.receiptControls}>
                <DocumentActions title="Payment receipt" fileName={receiptFileName(receipt)} receipt={receipt} />
                {!testMode && <button type="button" className={styles.secondary} disabled={busy} onClick={() => run(async (request) => {
                    await request("email-receipt");
                    setMessage("A fresh receipt link was sent to your enrollment email.");
                })}>Email receipt</button>}
                <Notice error={error} message={message} />
            </div>
        </div>}
        {showCertificate && <>
            <h2>Certificate of completion</h2>
            {enrollment.courseCompleted ? <DocumentActions title="Certificate of completion" fileName="dev-software-course-certificate.html" testMode={testMode}
                description={`Dev Software ${electronics ? "confirms" : "certifies"} that ${enrollment.name} successfully completed the ${course.title}.`}
                rows={[
                    ["Student", enrollment.name],
                    ["Course", course.title],
                    ["Completion confirmed", formatDate(enrollment.courseCompletedAt)],
                    ...(electronics ? [["Course certification", ELECTRONICS_TRAINING_PARTNER], ["Document issuer", "Dev Software"]] : []),
                ]} />
                : <p>Your certificate will be available after Dev Software confirms successful course completion.</p>}
        </>}
    </section>;
}
