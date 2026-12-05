import assert from "node:assert/strict";
import test from "node:test";
import { courseDefinition, courseEnrollmentTerms, courseFees, electronicsEnrollmentOpen, ELECTRONICS_COHORT, ELECTRONICS_COURSE } from "../src/lib/course-catalog.mjs";
import { electronicsPrintBookingNote, electronicsWeeks } from "../src/lib/electronics-plan.mjs";
import { COURSE_ENROLLMENT_TYPES, courseTerms, DEFAULT_SETTINGS, summarizeProgress } from "../src/lib/course.mjs";
import { courseCollection, courseFilesRoot, withCourse } from "../src/lib/server/course-environment.js";
import { courseReceipt } from "../src/lib/receipt-document.mjs";
import { renderCourseCertificate } from "../src/lib/certificate-document.mjs";

test("electronics data is isolated even when requests overlap, with a shared payment index", async () => {
    const base = courseCollection("course_enrollments");
    const orders = courseCollection("course_orders");
    const legacy = courseFilesRoot();
    await Promise.all([
        withCourse(ELECTRONICS_COURSE, async () => {
            await Promise.resolve();
            assert.equal(courseCollection("course_enrollments"), base + "_electronics");
            assert.equal(courseCollection("course_orders"), orders);
            assert.equal(courseFilesRoot(), legacy + "-electronics");
        }),
        withCourse(undefined, async () => {
            await Promise.resolve();
            assert.equal(courseCollection("course_enrollments"), base);
            assert.equal(courseFilesRoot(), legacy);
        }),
    ]);
});

test("electronics checkout requires published cohort terms and observes midnight IST", () => {
    const start = {
        published: true, enrollmentEnabled: true, studentFee: 100, upskillingFee: 200,
        completionCriteria: "Complete the graded work", startDate: "2027-01-05", registrationDate: "2027-01-01",
        internshipDuration: "Cohort duration", internshipStipend: "Cohort stipend",
    };
    const cutoff = Date.parse("2027-01-02T00:00:00+05:30");
    assert.equal(electronicsEnrollmentOpen(start, cutoff - 1), true);
    assert.equal(electronicsEnrollmentOpen(start, cutoff), false);
    assert.equal(electronicsEnrollmentOpen({ ...start, internshipStipend: "" }, cutoff - 1), false);
    assert.equal(electronicsEnrollmentOpen({ ...start, upskillingFee: null }, cutoff - 1), false);
    const terms = courseEnrollmentTerms(courseDefinition(ELECTRONICS_COURSE), start, courseTerms(DEFAULT_SETTINGS)).join(" ");
    assert.match(terms, /Cohort stipend/);
    assert.match(terms, /software-aided chip design/);
    assert.doesNotMatch(terms, /₹8,000/);
    assert.equal(courseReceipt({ courseId: ELECTRONICS_COURSE }).title, courseDefinition(ELECTRONICS_COURSE).title);
});

test("electronics eligibility includes assignments, projects and a timed exam", () => {
    const items = [
        { id: "assignment", type: "assignment", maxMarks: 30 },
        { id: "project", type: "project", maxMarks: 45 },
        { id: "exam", type: "exam", maxMarks: 25, opensAt: "2027-01-01" },
    ];
    const partial = { exam: { marks: 25 } };
    assert.equal(summarizeProgress(items, {}, partial, true, true).eligible, false);
    assert.equal(summarizeProgress(items, {}, { ...partial, project: { marks: 35 }, assignment: { marks: 20 } }, true, true).eligible, false);
    assert.equal(summarizeProgress(items, {}, { ...partial, project: { marks: 36 }, assignment: { marks: 20 } }, true, true).eligible, true);
});

test("electronics defaults to a six-week December cohort with its own enrollment prices", () => {
    const course = courseDefinition(ELECTRONICS_COURSE);
    const fees = courseFees(course, ELECTRONICS_COHORT, COURSE_ENROLLMENT_TYPES);
    assert.equal(fees.student.fee, 1_680_000);
    assert.equal(fees.upskilling.fee, 1_880_000);
    assert.equal(electronicsEnrollmentOpen(ELECTRONICS_COHORT, Date.parse("2026-12-07T23:59:59+05:30")), true);
    assert.equal(electronicsEnrollmentOpen(ELECTRONICS_COHORT, Date.parse("2026-12-08T00:00:00+05:30")), false);
    assert.match(electronicsPrintBookingNote(ELECTRONICS_COHORT.printBookingDate), /5 December 2026/);
    const weeks = electronicsWeeks(ELECTRONICS_COHORT.startDate);
    assert.equal(weeks.length, 6);
    assert.match(weeks[0].dates, /14.*20.*December 2026/);
    assert.match(weeks[5].dates, /18.*24.*January 2027/);
    assert.match(weeks[5].work, /final exam/);
    assert.equal(electronicsWeeks("")[0].dates, null);
    assert.match(courseEnrollmentTerms(course, ELECTRONICS_COHORT, courseTerms(DEFAULT_SETTINGS)).join(" "), /Four months, online.*₹8,000.*₹12,000.*₹1,500.*Timings will be discussed/);
});

test("the Electronics certificate embeds both logos above the title and repeats an escaped recipient watermark", () => {
    const sample = {
        courseId: ELECTRONICS_COURSE,
        name: 'Preview <img src=x onerror="alert(1)">',
        courseCompletedAt: "2027-01-24T17:00:00+05:30",
    };
    const html = renderCourseCertificate(sample, true);
    assert.equal((html.match(/class="watermark-corner corner-\d"/g) || []).length, 4);
    assert.equal((html.match(/class="watermark-microtext /g) || []).length, 2);
    assert.equal((html.match(/href="#certificate-rosette-curve"/g) || []).length, 12);
    assert.equal((html.match(/Preview &lt;img src=x onerror=&quot;alert\(1\)&quot;&gt; · 24 January 2027/g) || []).length, 9);
    assert.doesNotMatch(html, /<img src=x|https?:\/\//);
    assert.match(html, /<header class="certificate-logos">[\s\S]*?<div class="issuer-logo">[\s\S]*?<svg/);
    assert.match(html, /<img class="partner-logo" src="data:image\/jpeg;base64,[^"]+"[^>]+alt="Bharat Electronics Limited \(BEL\)">/);
    assert.ok(html.indexOf('class="partner-logo"') < html.indexOf("<h1>"));
    assert.match(html, /Dev Software · BEL/);
    assert.match(html, /Course certification<\/dt><dd>Bharat Electronics Limited \(BEL\)/);
    assert.match(html, /Razorpay Test Mode/);
    assert.doesNotMatch(renderCourseCertificate({ ...sample, courseId: undefined }), /class="certificate-watermark"|class="partner-logo"|Bharat Electronics Limited/);
});
