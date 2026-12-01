import { courseDefinition } from "./course-catalog.mjs";
import { COURSE_ENROLLMENT_TYPES, COURSE_TITLE, inr } from "./course.mjs";

const shortDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

export function receiptDate(value) {
    return value && Number.isFinite(Date.parse(value)) ? shortDate.format(new Date(value)) : "";
}

export function courseReceipt(record, testMode = false) {
    const materials = record.hardcopyPrice || 0;
    return {
        kind: "course", recipient: record.name || "", email: record.email || "",
        reference: record.orderId, paymentId: record.paymentId, paidAt: record.confirmedAt,
        amount: record.amount, title: courseDefinition(record.courseId)?.title || COURSE_TITLE, testMode,
        items: [
            [record.enrollmentType === "upskilling" ? `Course enrollment · ${COURSE_ENROLLMENT_TYPES.upskilling.label}` : "Course enrollment", record.amount - materials],
            ...(materials ? [["Printed study materials", materials]] : []),
        ],
        ...(record.paymentStatus === "refunded" && { refundNote: "This payment was refunded." }),
        ...(record.paymentStatus !== "refunded" && record.suspensionRefund?.processedAt && {
            refundNote: `A partial refund of ${inr(record.suspensionRefund.amount)} has been processed.`,
        }),
    };
}

export function receiptFileName(receipt) {
    const reference = String(receipt.paymentId || "payment").replace(/[^a-zA-Z0-9_-]/g, "");
    return `dev-software-${receipt.kind}-receipt-${reference}.html`;
}

export function renderReceiptDocument(receipt) {
    const { recipient, email, reference, paymentId, paidAt, title, billingPeriod, amount, items, testMode, refundNote } = receipt;
    const meta = [["Paid on (IST)", receiptDate(paidAt)], ["Billing period", billingPeriod], ["Payment ID", paymentId], ["Order or subscription ID", reference]];
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><title>Payment receipt | Dev Software</title>
<style>
:root { color-scheme:light dark; --canvas:#f3f5f9; --paper:#fff; --ink:#141e36; --muted:#46546c; --line:#dce2ec; --tint:#fcf1f3; --accent:#a3122c; --paid:#165d43; }
@media (prefers-color-scheme:dark) { :root{ --canvas:#101522; --paper:#1a2334; --ink:#f3f5fa; --muted:#c2ccdd; --line:#394459; --tint:#361e2d; --accent:#ff9bab; --paid:#a3e4bf; } }
*{box-sizing:border-box} body{margin:0;padding:clamp(12px,4vw,44px);background:var(--canvas);color:var(--ink);font:16px/1.48 system-ui,sans-serif}
main{margin:auto;max-width:720px;padding:clamp(20px,5vw,42px);background:var(--paper);border:1px solid var(--line);border-top:4px solid var(--accent);border-radius:19px;overflow-wrap:anywhere}
header,.brand,.total{display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap}.brand svg{flex:none}.brand{font-weight:750}.paid{color:var(--paid);font-size:.85rem;font-weight:750}.paid:before{content:"✓ ";}.test{color:var(--accent);font-weight:800}
h1{font-size:clamp(30px,6vw,48px);letter-spacing:-.04em;line-height:1.07;margin:25px 0 8px}p{margin:0 0 16px}.muted,dt{color:var(--muted)}h2{font-size:1rem;margin:23px 0 5px}
dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:22px 0}dt,.label{font-size:.82rem;font-weight:700}dd{margin:2px 0 0}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums} th,td{text-align:left;padding:10px 0;border-bottom:1px solid var(--line)}th:last-child,td:last-child{text-align:right;padding-left:12px;white-space:nowrap}
.total{background:var(--tint);color:var(--ink);padding:12px 14px;margin-top:16px;border-radius:9px;font-weight:750}.total strong{font-size:clamp(21px,5vw,30px)}footer{border-top:1px solid var(--line);margin-top:24px;padding-top:12px;color:var(--muted);font-size:.86rem}
@media(max-width:340px){dl{grid-template-columns:1fr}}
@page { margin:15mm; }
@media print{ :root{ color-scheme:light; --paper:#fff; --ink:#141e36; --muted:#46546c; --line:#dce2ec; --tint:#fff; --accent:#a3122c; --paid:#165d43; } body{padding:0;background:#fff}main{margin:0;max-width:none;border-radius:0;padding:20px}header,dl,table,.total{break-inside:avoid} }
</style></head>
<body><main aria-labelledby="receipt-title">
<header><div class="brand"><svg aria-hidden="true" width="42" height="42" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#141e36"/><path d="M14 17h12c10 0 16 6.4 16 15s-6 15-16 15H14V17zm7 7v16h5c5.7 0 9-3 9-8s-3.3-8-9-8h-5z" fill="#fff"/><path d="M39 46h11" stroke="#ff687e" stroke-width="5" stroke-linecap="round"/></svg>Dev Software</div>
<span class="${testMode ? "test" : "paid"}">${testMode ? "Razorpay test payment" : "Payment received"}</span></header>
<h1 id="receipt-title">Payment receipt</h1><p class="muted">${escape(title)}</p>
<h2>Paid by</h2><p>${escape(recipient)}${email ? `<br><span class="muted">${escape(email)}</span>` : ""}</p>
<dl>${meta.filter(([,value]) => value).map(([label,value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join("")}</dl>
<table><thead><tr><th scope="col">Description</th><th scope="col">Amount</th></tr></thead><tbody>
${items.map(([label,value]) => `<tr><td>${escape(label)}</td><td>${escape(inr(value))}</td></tr>`).join("")}
</tbody></table>
<p class="total"><span>Total paid</span><strong>${escape(inr(amount))}</strong></p>
${refundNote ? `<p>${escape(refundNote)}</p>` : ""}
<footer>Payment processed through Razorpay.</footer>
</main></body></html>`;
}
