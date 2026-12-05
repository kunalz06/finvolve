import { COURSE_START_DATE, COURSE_TITLE, DEFAULT_SETTINGS, MODULES, PRINT_BOOKING_DATE, REGISTRATION_DATE } from "./course.mjs";

export const ELECTRONICS_COURSE = "electronics";
export const TECHNOLOGY_COURSE = "technology";

export const ELECTRONICS_COHORT = {
    ...DEFAULT_SETTINGS,
    studentFee: 1_680_000,
    upskillingFee: 1_880_000,
    registrationDate: REGISTRATION_DATE,
    startDate: COURSE_START_DATE,
    printBookingDate: PRINT_BOOKING_DATE,
};

export const COURSES = {
    [TECHNOLOGY_COURSE]: { id: TECHNOLOGY_COURSE, title: COURSE_TITLE, path: "/dev/course/technology", modules: MODULES },
    [ELECTRONICS_COURSE]: {
        id: ELECTRONICS_COURSE,
        title: "Advanced Electronics & Chip Design",
        path: "/dev/course/electronics",
        modules: [
            { id: "vlsi", title: "Digital VLSI & Chip Design", description: "Build synthesizable RTL in Verilog or SystemVerilog, write testbenches, and interpret timing, area, and power reports." },
            { id: "analog", title: "Analog & Mixed-Signal Design", description: "Model CMOS building blocks, evaluate gain, bandwidth, noise, and stability, and compare SPICE results across operating corners." },
            { id: "simulation", title: "MATLAB & System Simulation", description: "Model electronic systems in MATLAB and Simulink, analyze sampling and filters, and compare system-level predictions with circuit and RTL simulations." },
        ],
    },
};

export function courseDefinition(id = TECHNOLOGY_COURSE) {
    return Object.hasOwn(COURSES, id) ? COURSES[id] : null;
}

export const ELECTRONICS_INTERNSHIP_WORK = "Internship work focuses on software-aided chip design, RTL and circuit simulations, and MATLAB or Simulink modeling. Projects can include testbenches, simulation reports, and design trade-off analysis. Timings will be discussed with selected students.";
export const ELECTRONICS_TRAINING_PARTNER = "Bharat Electronics Limited (BEL)";
export const ELECTRONICS_ENGINEER_TRAINING = `Course classes include training led by engineers from ${ELECTRONICS_TRAINING_PARTNER}.`;
export const ELECTRONICS_CERTIFICATION = `Learners who successfully complete the course receive a certificate of completion with certification by ${ELECTRONICS_TRAINING_PARTNER}.`;

export function electronicsReady(settings) {
    return Boolean(settings.completionCriteria?.trim() && settings.studentFee > 0 && settings.upskillingFee > 0 &&
        settings.registrationDate && settings.startDate > settings.registrationDate &&
        settings.internshipDuration?.trim() && settings.internshipStipend?.trim());
}

export function electronicsEnrollmentOpen(settings, now = Date.now()) {
    return Boolean(settings.published && settings.enrollmentEnabled && electronicsReady(settings) &&
        now < Date.parse(`${settings.registrationDate}T00:00:00+05:30`) + 86400000);
}

export function courseFees(course, settings, baseFees) {
    if (course.id !== ELECTRONICS_COURSE) return baseFees;
    return {
        student: { ...baseFees.student, fee: settings.studentFee || 0 },
        upskilling: { ...baseFees.upskilling, fee: settings.upskillingFee || 0 },
    };
}

export function courseEnrollmentTerms(course, settings, baseTerms) {
    if (course.id !== ELECTRONICS_COURSE) return baseTerms;
    return [...baseTerms.slice(0, 6),
        settings.internshipDuration && settings.internshipStipend
            ? `${settings.internshipDuration}. ${settings.internshipStipend}`
            : "Internship duration and stipend will be published before enrollment opens.",
        ELECTRONICS_INTERNSHIP_WORK, settings.internshipOnboarding, settings.internshipTerms,
    ].filter(Boolean);
}
