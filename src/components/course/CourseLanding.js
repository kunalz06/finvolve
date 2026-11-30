"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, BriefcaseBusiness, CalendarDays, ChevronDown, ClipboardCheck, Layers3, Laptop, Play, Shield, Video } from "lucide-react";
import usePublicCourseSettings from "@/hooks/usePublicCourseSettings";
import { COURSE_ENROLLMENT_TYPES, COURSE_START, COURSE_START_DATE, COURSE_TERMS_HREF, COURSE_TITLE, IDENTITY_POLICY, INTERNSHIP_DURATION, INTERNSHIP_SELECTION, INTERNSHIP_STIPEND, INTERNSHIP_WORK, MODULES, PRINT_BOOKING_NOTE, REGISTRATION_DATE, REGISTRATION_DEADLINE, SUSPENSION_POLICY, courseRefundPolicy, inr } from "@/lib/course.mjs";
import { CourseGrading, CoursePrerequisites, CourseSchedule } from "./CoursePlan";
import CourseStack from "./CourseStack";
import styles from "./course.module.css";

const moduleIcons = [Laptop, Shield, Layers3];
const formats = [[Video, "Live classes"], [Play, "Recorded lectures"], [ClipboardCheck, "Assignments"], [Layers3, "Practical projects"], [BookOpen, "Digital study materials"]];

export default function CourseLanding({ allowDraft }) {
    const settings = usePublicCourseSettings();

    if (!allowDraft && !settings?.published) {
        return <div className={styles.course}><section className={styles.workspace}>
            <h1>{COURSE_TITLE}</h1>
            <p>{settings === null ? "Loading course details…" : "Course details will be available when enrollment information is published."}</p>
            <Link className={styles.secondary} href="/dev/course/portal">Student Login</Link>
        </section></div>;
    }

    const fees = <dl className={styles.courseFees}>
        <div><dt>Current students</dt><dd>{inr(COURSE_ENROLLMENT_TYPES.student.fee)}</dd></div>
        <div><dt>Graduates and upskilling learners</dt><dd>{inr(COURSE_ENROLLMENT_TYPES.upskilling.fee)}</dd></div>
    </dl>;
    const closed = settings?.published && !settings.enrollmentOpen;
    const faqs = [
        ["How do I enroll?", "Create an account or sign in, choose your enrollment type, enter your details, upload a photo ID, accept the terms, and complete checkout. Your dashboard unlocks after payment is confirmed."],
        ["Which photo ID can I use?", IDENTITY_POLICY],
        ["What study materials are included?", PRINT_BOOKING_NOTE],
        ["When are live classes?", settings?.schedule || "See the weekly plan for class dates and times in IST. Enrolled students can get joining links in the portal when they are posted."],
        ["Will I receive a certificate?", "Every student who successfully completes the course receives a certificate of completion."],
        ["How is the internship awarded?", `${INTERNSHIP_SELECTION} ${INTERNSHIP_DURATION}. ${INTERNSHIP_STIPEND}`],
        ["When can a student be suspended?", SUSPENSION_POLICY],
        ["What is the refund policy?", courseRefundPolicy(settings?.refundPolicy)],
    ];

    return (
        <div className={styles.course}>
            <CourseStack panels={[
                { id: "overview", label: "Overview", content: (
                    <section className={styles.hero} aria-labelledby="course-title">
                        <div>
                            <p className={styles.eyebrow}>Company Academy</p>
                            <h1 id="course-title" aria-label={COURSE_TITLE}>Professional<br />Technology<br /><span>Training Program</span></h1>
                            <p className={styles.intro}>Build practical technology skills through live classes, recorded lectures, assignments, and hands-on projects.</p>
                            <dl className={styles.dates}>
                                <div><CalendarDays aria-hidden="true" /><div><dt>Registration deadline</dt><dd><time dateTime={REGISTRATION_DATE}>{REGISTRATION_DEADLINE}</time></dd></div></div>
                                <div><CalendarDays aria-hidden="true" /><div><dt>Course starts</dt><dd><time dateTime={COURSE_START_DATE}>{COURSE_START}</time></dd></div></div>
                            </dl>
                            <div className={styles.mobileFee}>{fees}</div>
                            <CourseActions closed={closed} />
                            {closed && <p className={styles.mobileClosed}>Registration is currently closed.</p>}
                        </div>
                        <aside className={styles.offer} aria-label="Course enrollment">
                            <Image className={styles.art} src="/course/red-gears.webp" alt="" width={1000} height={500} priority />
                            <div className={styles.offerBody}>
                                <p className={styles.eyebrow}>Course enrollment</p>
                                {fees}
                                <CourseActions closed={closed} vertical />
                                {settings?.published && !settings.enrollmentOpen && <p className={styles.offerNote}>Registration is currently closed.</p>}
                            </div>
                        </aside>
                    </section>
                ) },
                { id: "curriculum", label: "Modules", content: (
                    <section className={styles.section} aria-labelledby="modules-heading">
                        <p className={styles.eyebrow}>Curriculum</p>
                        <h2 id="modules-heading">Course Modules</h2>
                        <div className={styles.moduleGrid}>
                            {MODULES.map((module, index) => {
                                const Icon = moduleIcons[index];
                                return <article key={module.id} className={styles.module}><Icon className={styles.tileIcon} aria-hidden="true" /><h3>{module.title}</h3><p>{module.description}</p></article>;
                            })}
                        </div>
                    </section>
                ) },
                { id: "prerequisites", label: "Prerequisites", content: <CoursePrerequisites /> },
                { id: "course-plan", label: "Schedule", content: <CourseSchedule /> },
                { id: "grading", label: "Assessment", content: <CourseGrading /> },
                { id: "experience", label: "Learning", content: (
                    <section className={styles.section} aria-labelledby="experience-heading">
                        <p className={styles.eyebrow}>Learning experience</p>
                        <h2 id="experience-heading">What’s Included</h2>
                        <ul className={styles.formats}>
                            {formats.map(([Icon, label]) => <li key={label}><Icon className={styles.tileIcon} aria-hidden="true" /><span>{label}</span></li>)}
                        </ul>
                        <div className={styles.materialNote}><BookOpen aria-hidden="true" /><p>{PRINT_BOOKING_NOTE}</p></div>
                    </section>
                ) },
                { id: "internship", label: "Internship", content: (
                    <section className={styles.section} aria-labelledby="internship-heading">
                        <div className={styles.internship}>
                            <BriefcaseBusiness aria-hidden="true" />
                            <div>
                                <h2 id="internship-heading">Paid Internship Opportunity</h2>
                                <p>All students who successfully complete the course receive a certificate. {INTERNSHIP_SELECTION}</p>
                                <dl className={styles.terms}>
                                    {settings?.completionCriteria && <div><dt>Course completion</dt><dd>{settings.completionCriteria}</dd></div>}
                                    <div><dt>Duration and format</dt><dd>{INTERNSHIP_DURATION}</dd></div>
                                    <div><dt>Training and pay</dt><dd>{INTERNSHIP_STIPEND}</dd></div>
                                    <div><dt>Work and timings</dt><dd>{INTERNSHIP_WORK}</dd></div>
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
                { id: "enrollment", label: "Enrollment", content: (
                    <section className={styles.bottom} aria-label="Enroll in the course">
                        <h2>Ready to get started?</h2>
                        <p>Read the <Link href={COURSE_TERMS_HREF} className="font-bold underline underline-offset-4">course enrollment terms</Link> before you apply.</p>
                        <CourseActions closed={closed} />
                    </section>
                ) },
            ]} />
        </div>
    );
}

function CourseActions({ closed, vertical = false }) {
    return <div className={vertical ? styles.verticalActions : styles.actions}>
        {!closed && <Link className={styles.primary} href="/dev/course/portal?mode=enroll">Enroll Now <ArrowRight size={19} aria-hidden="true" /></Link>}
        <Link className={styles.secondary} href="/dev/course/portal">Student Login</Link>
    </div>;
}
