import { courseDefinition, ELECTRONICS_COURSE, ELECTRONICS_TRAINING_PARTNER } from "./course-catalog.mjs";
import { belCertificateLogo } from "./bel-certificate-logo.mjs";
import { certificateWatermark } from "./certificate-watermark.mjs";

const dateFormatter = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });

function formatDate(value) {
    return value && dateFormatter.format(new Date(value));
}

const certificateTitle = "Certificate of completion";
const electronicsBrands = `<header class="certificate-logos">
    <div class="issuer-logo">
        <svg viewBox="0 0 64 64" width="42" height="42" focusable="false" aria-hidden="true">
            <rect width="64" height="64" rx="15" fill="#141e36"/>
            <path d="M14 17h12c10 0 16 6.4 16 15s-6 15-16 15H14V17zm7 7v16h5c5.7 0 9-3 9-8s-3.3-8-9-8h-5z" fill="#fff"/>
            <path d="M39 46h11" stroke="#ff687e" stroke-width="5" stroke-linecap="round"/>
        </svg>
        <span>Dev Software</span>
    </div>
    <img class="partner-logo" src="${belCertificateLogo}" width="410" height="171" alt="${ELECTRONICS_TRAINING_PARTNER}">
</header>`;

export function renderCourseCertificate(enrollment, testMode = false) {
    const course = courseDefinition(enrollment.courseId) ?? courseDefinition();
    const electronics = course.id === ELECTRONICS_COURSE;
    const completionDate = formatDate(enrollment.courseCompletedAt);
    const description = `Dev Software ${electronics ? "confirms" : "certifies"} that ${enrollment.name} successfully completed the ${course.title}.`;
    const rows = [
        ["Student", enrollment.name],
        ["Course", course.title],
        ["Completion confirmed", completionDate],
        ...(electronics ? [["Course certification", ELECTRONICS_TRAINING_PARTNER], ["Document issuer", "Dev Software"]] : []),
    ];
    const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
    const watermark = electronics ? certificateWatermark([enrollment.name, completionDate].filter(Boolean).map(escape).join(" · ")) : "";
    return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${certificateTitle} | Dev Software</title>
<style>
@page { margin: 18mm; }
body { color: #16203a; background: #fff; font: 16px/1.55 system-ui, sans-serif; margin: 0; }
main { border: 2px solid #ae1029; max-width: 45rem; padding: clamp(1.25rem, 5vw, 3rem); margin: 1.5rem auto; }
strong { color: #ae1029; } h1 { font-size: 2rem; margin: .5rem 0 1rem; } p { overflow-wrap: anywhere; }
dl { margin-top: 1.75rem; } dt { font-weight: 700; } dd { margin: 0 0 .7rem; overflow-wrap: anywhere; }
.certificate-logos { display: flex; align-items: center; flex-wrap: wrap; justify-content: space-between; gap: .75rem; margin-bottom: 1.25rem; padding-bottom: .85rem; border-bottom: 1px solid #e2dfe4; }
.issuer-logo { display: flex; align-items: center; gap: .5rem; font-weight: 750; }
.issuer-logo svg { flex: none; }
.partner-logo { display: block; width: clamp(6rem, 33vw, 10rem); height: auto; }
.watermarked { position: relative; isolation: isolate; overflow: hidden; background: #fffdfa; }
.certificate-watermark { position: absolute; inset: 9px; z-index: -1; border: 1px solid #ead6db; pointer-events: none; user-select: none; }
.watermark-rosette { position: absolute; width: min(70%, 430px); height: auto; top: 59%; left: 50%; transform: translate(-50%, -50%) rotate(-9deg); opacity: .32; }
.watermark-corner { position: absolute; width: clamp(28px, 9vw, 68px); height: auto; opacity: .64; }
.corner-1 { top: 0; left: 0; }
.corner-2 { top: 0; right: 0; transform: rotate(90deg); }
.corner-3 { bottom: 0; right: 0; transform: rotate(180deg); }
.corner-4 { bottom: 0; left: 0; transform: rotate(270deg); }
.watermark-microtext { position: absolute; inset-inline: clamp(36px, 11vw, 74px); overflow: hidden; white-space: nowrap; color: #a07280; font: 600 5.5px/1.3 monospace; letter-spacing: .11em; }
.microtext-top { top: 4px; }
.microtext-bottom { bottom: 4px; }
.watermark-imprint { position: absolute; top: 59%; inset-inline: 15%; transform: translateY(-50%) rotate(-19deg); text-align: center; color: #9c3550; opacity: .15; font-size: clamp(1rem, 3vw, 1.65rem); font-weight: 800; }
.watermark-imprint small { display: block; font-size: .64em; overflow-wrap: anywhere; }
@media print {
    main { margin: 0; break-inside: avoid; }
    .watermarked, .certificate-watermark { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
</style>
<main${electronics ? ' class="watermarked"' : ""}>${watermark}${electronics ? electronicsBrands : "<strong>Dev Software</strong>"}<h1>${certificateTitle}</h1>
${testMode ? "<p>Razorpay Test Mode</p>" : ""}
<p>${escape(description)}</p><dl>${rows.filter(([, value]) => Boolean(value)).map(([label, value]) =>
        `<dt>${escape(label)}</dt><dd>${escape(value)}</dd>`).join("")}</dl></main></html>`;
}
