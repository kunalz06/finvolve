// Trace a closed, lobed curve once, then offset and scale copies to form the rosette.
const rosettePath = Array.from({ length: 144 }, (_, step) => {
    const angle = step * 2 * Math.PI / 144;
    const radius = 137 + 24 * Math.cos(12 * angle);
    return `${step === 0 ? "M" : "L"}${(radius * Math.cos(angle)).toFixed(1)} ${(radius * Math.sin(angle)).toFixed(1)}`;
}).join(" ") + " Z";

const rosette = `<svg class="watermark-rosette" viewBox="-210 -210 420 420" focusable="false">
    <defs><path id="certificate-rosette-curve" d="${rosettePath}"/></defs>
    <g fill="none" stroke="#a12b42" stroke-width=".62">
        <circle r="195"/><circle r="189"/><circle r="181" stroke-dasharray="1 3.5"/>
        <path d="M0-204 204 0 0 204-204 0Z M0-168 168 0 0 168-168 0Z"/>
        ${Array.from({ length: 12 }, (_, layer) =>
            `<use href="#certificate-rosette-curve" transform="rotate(${layer * 4}) scale(${(1.08 - layer * .036).toFixed(3)})"/>`
        ).join("")}
    </g>
    <g fill="none" stroke="#304970" stroke-width=".6">
        ${Array.from({ length: 12 }, (_, petal) =>
            `<ellipse rx="63" ry="133" transform="rotate(${petal * 15})"/>`
        ).join("")}
        <circle r="48"/><circle r="43"/>
    </g>
    <path d="M0-17 17 0 0 17-17 0Z M0-9 9 0 0 9-9 0Z" fill="none" stroke="#a12b42"/>
</svg>`;

const corners = Array.from({ length: 4 }, (_, index) =>
    `<svg class="watermark-corner corner-${index + 1}" viewBox="0 0 80 80" fill="none" focusable="false">
        <path d="M1 78V1h77 M6 66V6h60 M12 52V12h40 M18 39V18h21" stroke="#a12b42" stroke-width="1.2"/>
        <path d="M1 58Q8 8 58 1 M6 70Q14 14 70 6 M9 57Q16 16 57 9 M21 31 31 21 41 31 31 41Z M28 31 31 28 34 31 31 34Z" stroke="#304970" stroke-width=".8"/>
    </svg>`
).join("");

// The caller escapes the personalized text before it enters the document.
export function certificateWatermark(recipient) {
    const microtext = Array.from({ length: 4 }, () => `DEV SOFTWARE · BEL · ${recipient}`).join("  ◇  ");
    return `<div class="certificate-watermark" aria-hidden="true">
        ${corners}${rosette}
        <div class="watermark-microtext microtext-top">${microtext}</div>
        <div class="watermark-microtext microtext-bottom">${microtext}</div>
        <div class="watermark-imprint"><span>Dev Software · BEL</span><small>${recipient}</small></div>
    </div>`;
}
