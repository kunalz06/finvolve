export const COURSE_TITLE = "Professional Technology Training Program";
export const COURSE_FEE = 1_630_000;
export const COURSE_ENROLLMENT_TYPES = {
    student: { label: "Current college or university student", fee: COURSE_FEE },
    upskilling: { label: "Graduate or upskilling learner", fee: COURSE_FEE + 200_000 },
};

export function courseEnrollmentType(record) {
    return record?.enrollmentType === "upskilling" ? "upskilling" : "student";
}
export const REGISTRATION_DATE = "2026-12-07";
export const REGISTRATION_DEADLINE = "7 December 2026";
export const REGISTRATION_CLOSE = Date.parse("2026-12-08T00:00:00+05:30");
export const COURSE_START_DATE = "2026-12-14";
export const COURSE_START = "14 December 2026";
export const INTERNSHIP_THRESHOLD = 80;
export const COURSE_TERMS_VERSION = "2026-11-29";
export const COURSE_TERMS_HREF = "/dev/terms#course";
export const PRINT_BOOKING_DATE = "2026-12-05";
export const PRINT_BOOKING_LABEL = "5 December 2026";
export const PRINT_BOOKING_OPEN = Date.parse(`${PRINT_BOOKING_DATE}T00:00:00+05:30`);
export const IDENTITY_FILE_LIMIT = 500_000;
export const IDENTITY_FILE_TYPES = ["application/pdf", "image/jpeg"];
export const INTERNSHIP_DURATION = "Four months, online";
export const INTERNSHIP_SELECTION = "After the course ends, selected students who successfully complete the course and score above 80% overall will be offered an internship.";
export const INTERNSHIP_STIPEND = "Months 1 and 2 are unpaid training. Month 3 pays ₹8,000 and month 4 pays ₹12,000. Active participation may earn a bonus of up to ₹1,500.";
export const INTERNSHIP_WORK = "Hands-on work includes large language models (LLMs), cloud infrastructure, and enterprise software. Timings will be discussed with selected students.";
export const SUSPENSION_POLICY = "Dev Software may suspend course access if it finds a discrepancy in the information provided at enrollment.";
export const SUSPENSION_REFUND = "A student suspended for a discrepancy in their enrollment details will receive 50% of the course enrollment fee. The separately priced printed materials are excluded from this calculation.";
export const IDENTITY_POLICY = "Upload one government-issued or college-issued identification document that shows your photo. The file is used to verify your enrollment details and is accessible to authorized course administrators.";
export const PRINT_BOOKING_NOTE = "Digital study materials are included. Booking for optional printed copies opens on 5 December 2026.";
export const printBookingOpen = (now = Date.now()) => now >= PRINT_BOOKING_OPEN;
export const MODULES = [
    { id: "machine-learning", title: "Machine Learning", description: "Explore how models learn from data, and put machine learning fundamentals into practice." },
    { id: "cybersecurity", title: "Cybersecurity", description: "Learn how to recognize common threats, protect systems, and apply core defensive security practices." },
    { id: "software-stack", title: "Software Stack", description: "Understand how the pieces of a modern software stack fit together to build and deploy applications." },
];

export const ITEM_TYPES = {
    live: "Live class",
    recording: "Recording",
    material: "Study material",
    assignment: "Assignment",
    project: "Project",
    exam: "Final exam",
};

export const DEFAULT_SETTINGS = {
    published: true,
    enrollmentEnabled: true,
    hardcopyPrice: null,
    schedule: "",
    refundPolicy: "",
    internshipDuration: INTERNSHIP_DURATION,
    internshipStipend: INTERNSHIP_STIPEND,
    internshipOnboarding: "",
    internshipTerms: "",
    completionCriteria: "Dev Software confirms successful course completion.",
};

export function courseTerms(settings) {
    return [
        "Students with backlogs may apply.",
        "Enrollment is confirmed after Razorpay confirms the payment. Digital study materials are included. Printed copies are optional when available.",
        "Students who successfully complete the course receive a certificate of completion.",
        IDENTITY_POLICY,
        SUSPENSION_POLICY,
        INTERNSHIP_SELECTION,
        INTERNSHIP_DURATION + ". " + INTERNSHIP_STIPEND,
        INTERNSHIP_WORK,
        settings.internshipOnboarding,
        settings.internshipTerms,
    ].filter(Boolean);
}

export function courseRefundPolicy(additionalPolicy) {
    return [SUSPENSION_REFUND, additionalPolicy?.trim()].filter(Boolean).join("\n\n");
}

export function courseSettingsForRelease(saved = {}) {
    return { ...DEFAULT_SETTINGS, ...saved, internshipDuration: INTERNSHIP_DURATION, internshipStipend: INTERNSHIP_STIPEND };
}

export function courseProfileUrl(value, network) {
    try {
        const url = new URL(value);
        const hosts = network === "github" ? ["github.com", "www.github.com"] : ["linkedin.com", "www.linkedin.com"];
        const path = network === "github" ? /^\/[a-z0-9][a-z0-9-]{0,38}\/?$/i : /^\/in\/[a-z0-9][a-z0-9%-]*\/?$/i;
        return url.protocol === "https:" && hosts.includes(url.host) && !url.username && !url.password && path.test(url.pathname)
            ? url.origin + url.pathname : null;
    } catch {
        return null;
    }
}

export function canPublish(settings) {
    return Boolean(settings.completionCriteria?.trim());
}

export function registrationOpen(settings, now = Date.now()) {
    return Boolean(settings.published && settings.enrollmentEnabled && canPublish(settings) && now < REGISTRATION_CLOSE);
}

export function courseCheckoutMode(environment, keyId, keySecret) {
    if (!keySecret || !/^rzp_(test|live)_[a-zA-Z0-9]+$/.test(keyId || "")) return null;
    const mode = keyId.startsWith("rzp_test_") ? "test" : "live";
    if (environment === "preview" && mode !== "test") return null;
    if (environment === "production" && mode !== "live") return null;
    return mode;
}

export function courseCheckoutOpen(settings, environment, mode, now = Date.now()) {
    if (!mode) return false;
    if (environment === "preview") return mode === "test" && now < REGISTRATION_CLOSE;
    if (environment === "production" && mode !== "live") return false;
    return registrationOpen(settings, now);
}

export function isAssessment(item) {
    return ["assignment", "project", "exam"].includes(item.type);
}

export function summarizeProgress(items, progress = {}, submissions = {}, completed = false, includeAllAssessments = false) {
    const assessments = items.filter(isAssessment);
    const planned = includeAllAssessments ? assessments : assessments.filter((item) => item.opensAt);
    const work = planned.length ? planned : assessments;
    const graded = work.filter(({ id, maxMarks }) => Number.isFinite(submissions[id]?.marks) &&
        submissions[id].marks >= 0 && submissions[id].marks <= maxMarks);
    const possible = (planned.length ? work : graded).reduce((sum, item) => sum + item.maxMarks, 0);
    const earned = graded.reduce((sum, { id }) => sum + submissions[id].marks, 0);
    const score = graded.length && possible > 0 ? earned / possible * 100 : null;
    const finished = items.filter((item) => isAssessment(item) ? Boolean(submissions[item.id] && !submissions[item.id].missing) : progress[item.id] === true).length;
    return {
        finished,
        total: items.length,
        graded: graded.length,
        assessments: work.length,
        score,
        eligible: completed && work.length > 0 && graded.length === work.length && earned * 100 > possible * INTERNSHIP_THRESHOLD,
    };
}

export function inr(paise) {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);
}
