import assert from "node:assert/strict";
import test from "node:test";
import { ensureEmailBrandLogo, renderEmail } from "../src/lib/server/email-template.js";

test("email has one logo and a visible wordmark even when images are blocked", () => {
    const html = renderEmail({
        title: "Rental bill",
        message: "Hi <Student>",
        details: [["Amount", "₹125"]],
        action: { label: "Pay ₹125", url: "https://devsoftwareai.live/dev/payments?token=test&invoice=4" },
        unsubscribeUrl: "https://devsoftwareai.live/unsubscribe",
    });
    assert.equal(ensureEmailBrandLogo(html), html);
    assert.equal((html.match(/dev-software-email-logo\.png/g) || []).length, 1);
    assert.match(html, />Dev Software<\/td>/);
    assert.match(html, /Hi &lt;Student&gt;/);
    assert.match(html, /token=test&amp;invoice=4/);
    assert.match(html, /Unsubscribe from updates/);
    assert.doesNotMatch(renderEmail({ title: "Payment", action: { label: "Pay", url: "javascript:alert(1)" } }), /javascript:/);
});
