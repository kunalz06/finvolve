"use client";

import { courseReceipt, receiptDate, receiptFileName, renderReceiptDocument } from "@/lib/receipt-document.mjs";
import { Notice, useCourseActions } from "./Account";
import { renderCourseCertificate } from "@/lib/certificate-document.mjs";
import { inr } from "@/lib/course.mjs";
import styles from "./course.module.css";

function DocumentActions({ title, html, fileName, isReceipt = false }) {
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
        <button type="button" className={styles.secondary} onClick={download}>Download {title.toLowerCase()}{isReceipt ? " (HTML)" : ""}</button>
    </div>;
}

export function CourseDocuments({ user, enrollment, showCertificate = false, testMode = false }) {
    const { busy, error, message, setMessage, run } = useCourseActions(user);
    if (!enrollment) return null;
    const receipt = enrollment.paymentId && enrollment.confirmedAt ? courseReceipt(enrollment, testMode) : null;
    if (!receipt && !showCertificate) return null;

    return <section className={styles.panel} aria-label="Course documents">
        {receipt && <div className={styles.receiptCard}>
            <div><h2>Payment receipt</h2><p>{receiptDate(receipt.paidAt)} · {receipt.refundNote || (testMode ? "Test payment" : "Payment received")}</p></div>
            <strong className={styles.receiptAmount}>{inr(receipt.amount)}</strong>
            <div className={styles.receiptControls}>
                <DocumentActions title="Payment receipt" fileName={receiptFileName(receipt)} html={renderReceiptDocument(receipt)} isReceipt />
                {!testMode && <button type="button" className={styles.secondary} disabled={busy} onClick={() => run(async (request) => {
                    await request("email-receipt");
                    setMessage("A fresh receipt link was sent to your enrollment email.");
                })}>Email receipt</button>}
                <Notice error={error} message={message} />
            </div>
        </div>}
        {showCertificate && <>
            <h2>Certificate of completion</h2>
            {enrollment.courseCompleted ? <DocumentActions title="Certificate of completion" fileName="dev-software-course-certificate.html"
                html={renderCourseCertificate(enrollment, testMode)} />
                : <p>Your certificate will be available after Dev Software confirms successful course completion.</p>}
        </>}
    </section>;
}
