import { SUPPORT_EMAIL } from "../site-contact.js";

export const EMAIL_LOGO_URL = "https://devsoftwareai.live/dev-software-email-logo.png";

export function escapeEmailHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function emailLink(value) {
    try {
        const url = new URL(value);
        return ["https:", "http:"].includes(url.protocol) ? escapeEmailHtml(url.href) : "";
    } catch {
        return "";
    }
}

export function emailParagraph(text) {
    return `<p style="margin:0 0 16px;overflow-wrap:anywhere;">${escapeEmailHtml(text).replace(/\r?\n/g, "<br>")}</p>`;
}

function renderEmailDetails(details) {
    if (!details.length) return "";
    return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px;border-top:1px solid #e1e5eb;font-size:15px;line-height:1.45;">
        ${details.map(([label, value]) => `<tr>
            <td valign="top" style="width:43%;padding:10px 8px 10px 0;border-bottom:1px solid #e1e5eb;color:#475569;">${escapeEmailHtml(label)}</td>
            <td valign="top" align="right" style="padding:10px 0;border-bottom:1px solid #e1e5eb;color:#141e36;font-weight:bold;overflow-wrap:anywhere;word-break:break-word;">${escapeEmailHtml(value).replace(/\r?\n/g, "<br>")}</td>
        </tr>`).join("")}
    </table>`;
}

export function renderEmail({ title, message, details = [], note, action, unsubscribeUrl, cloud = false }) {
    const actionHref = emailLink(action?.url);
    const unsubscribeHref = emailLink(unsubscribeUrl);
    const safeTitle = escapeEmailHtml(title);

    return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safeTitle}</title></head>
<body style="margin:0;background:#f2f4f7;color:#24324a;font-family:Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f2f4f7">
    <tr><td align="center" style="padding:22px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:600px;border:1px solid #e1e5eb;border-top:4px solid #ae1029;border-radius:12px;">
        <tr><td style="padding:24px 24px 18px;">
          <table role="presentation" cellpadding="0" cellspacing="0">
            <tr><td width="56" valign="middle"><img src="${EMAIL_LOGO_URL}" width="56" height="56" alt="" style="display:block;border:0;"></td>
            <td valign="middle" style="padding-left:12px;color:#141e36;font-size:22px;line-height:1.15;font-weight:bold;">Dev Software${cloud ? '<br><span style="font-size:14px;color:#475569;">Cloud</span>' : ""}</td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:4px 24px 24px;font-size:16px;line-height:1.55;">
          <h1 style="margin:0 0 14px;color:#141e36;font-size:26px;line-height:1.2;">${safeTitle}</h1>
          ${message ? emailParagraph(message) : ""}
          ${renderEmailDetails(details)}
          ${actionHref ? `<p style="margin:0 0 16px;"><a href="${actionHref}" style="display:inline-block;padding:12px 18px;background:#ae1029;color:#ffffff;text-decoration:none;border-radius:7px;font-weight:bold;">${escapeEmailHtml(action.label)}</a></p>` : ""}
          ${note ? emailParagraph(note) : ""}
        </td></tr>
        <tr><td style="padding:16px 24px;border-top:1px solid #e1e5eb;font-size:13px;line-height:1.5;color:#475569;">
          <a href="mailto:${SUPPORT_EMAIL}" style="color:#941129;text-decoration:underline;">${SUPPORT_EMAIL}</a>
          ${unsubscribeHref ? `<br><a href="${unsubscribeHref}" style="color:#941129;text-decoration:underline;">Unsubscribe from updates</a>` : ""}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function ensureEmailBrandLogo(html) {
    if (!html || String(html).includes(EMAIL_LOGO_URL)) return html;
    const brand = `<div style="padding:16px 24px;color:#141e36;font:700 20px Arial,sans-serif;"><img src="${EMAIL_LOGO_URL}" width="40" height="40" alt="" style="vertical-align:middle;margin-right:12px;">Dev Software</div>`;
    const source = String(html);
    const body = /<body\b[^>]*>/i;
    return body.test(source) ? source.replace(body, (opening) => opening + brand) : brand + source;
}
