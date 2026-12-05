"use client";

import Image from "next/image";
import Link from "next/link";
import { Activity, ArrowRight, Award, BookOpen, BriefcaseBusiness, CalendarDays, ChevronDown, CircuitBoard, Cpu, ClipboardCheck, Layers3, Laptop, Play, Shield, Video } from "lucide-react";
import usePublicCourseSettings from "@/hooks/usePublicCourseSettings";
import { COURSE_ENROLLMENT_TYPES, COURSE_START, COURSE_START_DATE, COURSE_TERMS_HREF, IDENTITY_POLICY, INTERNSHIP_DURATION, INTERNSHIP_SELECTION, INTERNSHIP_STIPEND, INTERNSHIP_WORK, PRINT_BOOKING_NOTE, REGISTRATION_DATE, REGISTRATION_DEADLINE, SUSPENSION_POLICY, courseRefundPolicy, courseTerms, inr } from "@/lib/course.mjs";
import { courseDefinition, courseEnrollmentTerms, courseFees, ELECTRONICS_CERTIFICATION, ELECTRONICS_COHORT, ELECTRONICS_COURSE, ELECTRONICS_ENGINEER_TRAINING, ELECTRONICS_INTERNSHIP_WORK, ELECTRONICS_TRAINING_PARTNER } from "@/lib/course-catalog.mjs";
import { electronicsPrintBookingNote } from "@/lib/electronics-plan.mjs";
import { CourseGrading, CoursePrerequisites, CourseSchedule, ElectronicsGrading, ElectronicsSchedule } from "./CoursePlan";
import CourseStack from "./CourseStack";
import styles from "./course.module.css";

const moduleIcons = [Laptop, Shield, Layers3];
const formats = [[Video, "Live classes"], [Play, "Recorded lectures"], [ClipboardCheck, "Assignments"], [Layers3, "Practical projects"], [BookOpen, "Digital study materials"]];
const electronicsIcons = [Cpu, CircuitBoard, Activity];
const formatDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
const electronicsPrerequisites = [
    "Digital logic: Boolean algebra, combinational logic, flip-flops, and binary arithmetic.",
    "Circuit analysis: Kirchhoff’s laws, DC bias, RC circuits, and reading a schematic.",
    "Semiconductor basics: MOSFET operating regions and how to read a current–voltage plot.",
    "Basic programming: variables, arrays, functions, and plotting data in MATLAB or a similar environment.",
];

export default function CourseLanding({ allowDraft, courseId }) {
    const course = courseDefinition(courseId);
    const electronics = course.id === ELECTRONICS_COURSE;
    const settings = usePublicCourseSettings(courseId);
    const publicSettings = settings?.published ? settings : electronics ? ELECTRONICS_COHORT : null;
    const portal = electronics ? "/dev/course/portal?course=electronics" : "/dev/course/portal";
    const termsHref = electronics ? "#enrollment-terms" : COURSE_TERMS_HREF;

    if (!electronics && !allowDraft && !settings?.published) {
        return <div className={styles.course}><section className={styles.workspace}>
            <h1>{course.title}</h1>
            <p>{settings === null ? "Loading course details…" : "Course details will be available when enrollment information is published."}</p>
            <Link className={styles.secondary} href={portal}>Student Login</Link>
        </section></div>;
    }

    const fees = courseFees(course, publicSettings, COURSE_ENROLLMENT_TYPES);
    const feeList = <dl className={styles.courseFees}>
        {fees.student.fee > 0 && <div><dt>Current students</dt><dd>{inr(fees.student.fee)}</dd></div>}
        {fees.upskilling.fee > 0 && <div><dt>Graduates and upskilling learners</dt><dd>{inr(fees.upskilling.fee)}</dd></div>}
    </dl>;
    const dates = electronics
        ? [[publicSettings.registrationDate, "Registration deadline (IST)"], [publicSettings.startDate, "Course starts"]]
            .filter(([date]) => date)
            .map(([date, label]) => [date, label, formatDate.format(new Date(`${date}T00:00:00+05:30`))])
        : [[REGISTRATION_DATE, "Registration deadline", REGISTRATION_DEADLINE], [COURSE_START_DATE, "Course starts", COURSE_START]];
    const canEnroll = electronics ? settings?.enrollmentOpen : !settings?.published || settings.enrollmentOpen;
    const enrollmentNotice = electronics && settings === null
        ? "Checking enrollment availability…"
        : !canEnroll ? "Registration is currently closed." : "";
    const materials = electronics ? electronicsPrintBookingNote(publicSettings.printBookingDate) : PRINT_BOOKING_NOTE;
    const duration = electronics ? publicSettings.internshipDuration : INTERNSHIP_DURATION;
    const stipend = electronics ? publicSettings.internshipStipend : INTERNSHIP_STIPEND;
    const internshipWork = electronics ? ELECTRONICS_INTERNSHIP_WORK : INTERNSHIP_WORK;
    const refundPolicy = courseRefundPolicy(settings?.refundPolicy);
    const faqs = [
        ["How do I enroll?", "Create an account or sign in, choose your enrollment type, enter your details, upload a photo ID, accept the terms, and complete checkout. Your dashboard unlocks after payment is confirmed."],
        ["Which photo ID can I use?", IDENTITY_POLICY],
        ["What study materials are included?", materials],
        ["When are live classes?", settings?.schedule || (electronics
            ? "The weekly plan shows the topics. Class times and joining links will appear in the student portal when posted."
            : "See the weekly plan for class dates and times in IST. Enrolled students can get joining links in the portal when they are posted.")],
        ["Will I receive a certificate?", electronics ? ELECTRONICS_CERTIFICATION : "Every student who successfully completes the course receives a certificate of completion."],
        ["How is the internship awarded?", [INTERNSHIP_SELECTION, duration && `${duration}.`, stipend].filter(Boolean).join(" ")],
        ["When can a student be suspended?", SUSPENSION_POLICY],
        ["What is the refund policy?", refundPolicy],
        ...(electronics ? [
            ["Do I need a chip fabrication lab?", "The projects use software tools for design and simulation."],
            ["Can graduates apply?", "Yes. Choose the graduate or upskilling option when you apply."],
        ] : []),
    ];

    return (
        <div className={styles.course}>
            <CourseStack panels={[
                { id: "overview", label: "Overview", content: (
                    <section className={styles.hero} aria-labelledby="course-title">
                        <div>
                            <p className={styles.eyebrow}>Company Academy</p>
                            <h1 id="course-title" aria-label={course.title}>{electronics
                                ? <>Advanced<br />Electronics &amp;<br /><span>Chip Design</span></>
                                : <>Professional<br />Technology<br /><span>Training Program</span></>}</h1>
                            <p className={styles.intro}>{electronics
                                ? "Design and verify digital circuits, simulate analog blocks, and model electronic systems with MATLAB and Simulink over six weeks."
                                : "Build practical technology skills through live classes, recorded lectures, assignments, and hands-on projects."}</p>
                            <dl className={styles.dates}>
                                {dates.map(([date, label, value]) => <div key={label}>
                                    <CalendarDays aria-hidden="true" /><div><dt>{label}</dt><dd><time dateTime={date}>{value}</time></dd></div>
                                </div>)}
                            </dl>
                            {(!electronics || settings?.published) && <div className={styles.mobileFee}>{feeList}</div>}
                            <CourseActions canEnroll={canEnroll} portal={portal} />
                            {enrollmentNotice && <p className={styles.mobileClosed}>{enrollmentNotice}</p>}
                        </div>
                        <aside className={styles.offer} aria-label="Course enrollment">
                            <Image className={styles.art} src="/course/red-gears.webp" alt="" width={1000} height={500} priority />
                            <div className={styles.offerBody}>
                                <p className={styles.eyebrow}>Course enrollment</p>
                                {(!electronics || settings?.published) && feeList}
                                <CourseActions canEnroll={canEnroll} portal={portal} vertical />
                                {enrollmentNotice && <p className={styles.offerNote}>{enrollmentNotice}</p>}
                            </div>
                        </aside>
                    </section>
                ) },
                { id: "curriculum", label: "Modules", content: (
                    <section className={styles.section} aria-labelledby="modules-heading">
                        <p className={styles.eyebrow}>Curriculum</p>
                        <h2 id="modules-heading">Course Modules</h2>
                        <div className={styles.moduleGrid}>
                            {course.modules.map((module, index) => {
                                const Icon = (electronics ? electronicsIcons : moduleIcons)[index];
                                return <article key={module.id} className={styles.module}><Icon className={styles.tileIcon} aria-hidden="true" /><h3>{module.title}</h3><p>{module.description}</p></article>;
                            })}
                        </div>
                    </section>
                ) },
                { id: "prerequisites", label: "Prerequisites", content: <CoursePrerequisites topics={electronics ? electronicsPrerequisites : undefined} /> },
                { id: "course-plan", label: "Schedule", content: electronics ? <ElectronicsSchedule startDate={publicSettings.startDate} schedule={publicSettings.schedule} /> : <CourseSchedule /> },
                { id: "grading", label: "Assessment", content: electronics ? <ElectronicsGrading /> : <CourseGrading /> },
                { id: electronics ? "learning" : "experience", label: "Learning", content: (
                    <section className={styles.section} aria-labelledby="experience-heading">
                        <p className={styles.eyebrow}>Learning experience</p>
                        <h2 id="experience-heading">What’s Included</h2>
                        <ul className={styles.formats}>
                            {formats.map(([Icon, label]) => <li key={label}><Icon className={styles.tileIcon} aria-hidden="true" /><span>{label}</span></li>)}
                        </ul>
                        <div className={styles.materialNote}><BookOpen aria-hidden="true" /><p>{materials}</p></div>
                    </section>
                ) },
                ...(electronics ? [{ id: "training-partner", label: "Training & certificate", content: (
                    <section className={styles.section} aria-labelledby="training-partner-heading">
                        <div className={styles.internship}>
                            <Award aria-hidden="true" />
                            <div>
                                <h2 id="training-partner-heading">Training and certification</h2>
                                <dl className={styles.terms}>
                                    <div><dt>Live instruction</dt><dd>{ELECTRONICS_ENGINEER_TRAINING}</dd></div>
                                    <div><dt>Course completion certificate</dt><dd>{ELECTRONICS_CERTIFICATION}</dd></div>
                                </dl>
                                <p><a href="https://bel-india.in/" className="font-bold underline underline-offset-4">{ELECTRONICS_TRAINING_PARTNER} website</a></p>
                            </div>
                        </div>
                    </section>
                ) }] : []),
                { id: "internship", label: "Internship", content: (
                    <section className={styles.section} aria-labelledby="internship-heading">
                        <div className={styles.internship}>
                            <BriefcaseBusiness aria-hidden="true" />
                            <div>
                                <h2 id="internship-heading">Paid Internship Opportunity</h2>
                                <p>{electronics ? INTERNSHIP_SELECTION : `All students who successfully complete the course receive a certificate. ${INTERNSHIP_SELECTION}`}</p>
                                <dl className={styles.terms}>
                                    {settings?.completionCriteria && <div><dt>Course completion</dt><dd>{settings.completionCriteria}</dd></div>}
                                    {duration && <div><dt>Duration and format</dt><dd>{duration}</dd></div>}
                                    {stipend && <div><dt>Training and pay</dt><dd>{stipend}</dd></div>}
                                    <div><dt>Work and timings</dt><dd>{internshipWork}</dd></div>
                                    {settings?.internshipOnboarding && <div><dt>Onboarding</dt><dd>{settings.internshipOnboarding}</dd></div>}
                                    {settings?.internshipTerms && <div><dt>Other terms</dt><dd>{settings.internshipTerms}</dd></div>}
                                </dl>
                            </div>
                        </div>
                    </section>
                ) },
                { id: "faq", label: "FAQs", content: (
                    <section className={styles.section} aria-labelledby="faq-heading">
                        <h2 id="faq-heading">Frequently Asked Questions</h2>
                        <div className={styles.faqs}>
                            {faqs.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown aria-hidden="true" /></summary><p>{answer}</p></details>)}
                        </div>
                    </section>
                ) },
                ...(electronics ? [{ id: "enrollment-terms", label: "Terms", content: (
                    <section className={styles.section} aria-labelledby="terms-heading">
                        <h2 id="terms-heading">Enrollment terms</h2>
                        <p>Current students and graduates or upskilling learners have separate enrollment forms. Both require a verified account and photo identification.</p>
                        <ul className={styles.planList}>{courseEnrollmentTerms(course, publicSettings, courseTerms(publicSettings)).map((term) => <li key={term}>{term}</li>)}</ul>
                        <p>{refundPolicy}</p>
                        <p><Link className="underline" href="/dev/privacy-policy">Privacy Policy</Link></p>
                    </section>
                ) }] : []),
                { id: "enrollment", label: "Enrollment", content: (
                    <section className={styles.bottom} aria-label="Enroll in the course">
                        <h2>Ready to get started?</h2>
                        <p>Read the <Link href={termsHref} className="font-bold underline underline-offset-4">course enrollment terms</Link> before you apply.</p>
                        <CourseActions canEnroll={canEnroll} portal={portal} />
                    </section>
                ) },
            ]} />
        </div>
    );
}

function CourseActions({ canEnroll, portal, vertical = false }) {
    const enroll = `${portal}${portal.includes("?") ? "&" : "?"}mode=enroll`;
    return <div className={vertical ? styles.verticalActions : styles.actions}>
        {canEnroll && <Link className={styles.primary} href={enroll}>Enroll Now <ArrowRight size={19} aria-hidden="true" /></Link>}
        <Link className={styles.secondary} href={portal}>Student Login</Link>
    </div>;
}
