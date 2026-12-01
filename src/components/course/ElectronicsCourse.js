"use client";

import Link from "next/link";
import { ArrowRight, CircuitBoard, Cpu, Activity, ArrowLeft } from "lucide-react";
import usePublicCourseSettings from "@/hooks/usePublicCourseSettings";
import { COURSE_ENROLLMENT_TYPES, DEFAULT_SETTINGS, INTERNSHIP_SELECTION, courseRefundPolicy, courseTerms, inr } from "@/lib/course.mjs";
import { courseDefinition, courseEnrollmentTerms, courseFees, ELECTRONICS_COURSE, ELECTRONICS_INTERNSHIP_WORK } from "@/lib/course-catalog.mjs";
import CourseStack from "./CourseStack";
import styles from "./course.module.css";

const course = courseDefinition(ELECTRONICS_COURSE);
const portal = "/dev/course/portal?course=electronics";
const moduleIcons = [Cpu, CircuitBoard, Activity];

function formatDate(value) {
    return new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(new Date(`${value}T00:00:00+05:30`));
}

export default function ElectronicsCourse() {
    const info = usePublicCourseSettings(ELECTRONICS_COURSE);
    const settings = info?.published ? info : { ...DEFAULT_SETTINGS, internshipDuration: "", internshipStipend: "" };
    const fees = courseFees(course, settings, COURSE_ENROLLMENT_TYPES);
    const terms = courseEnrollmentTerms(course, settings, courseTerms(settings));
    const actions = <div className={styles.actions}>
        {info?.enrollmentOpen && <Link className={styles.primary} href={`${portal}&mode=enroll`}>Enroll Now <ArrowRight size={18} aria-hidden="true" /></Link>}
        <Link className={styles.secondary} href={portal}>Student Login</Link>
    </div>;
    return <div className={styles.course}>
        <div className={styles.catalogBack}><Link className={styles.secondary} href="/dev/course"><ArrowLeft size={17} aria-hidden="true" /> All courses</Link></div>
        <CourseStack panels={[
            { id: "overview", label: "Overview", content: <section className={styles.hero}>
                <div><p className={styles.eyebrow}>Electronics training</p><h1>Advanced Electronics &amp; <span>Chip Design</span></h1>
                    <p className={styles.intro}>Design and verify digital circuits, simulate analog blocks, and model electronic systems with MATLAB and Simulink.</p></div>
                <aside className={styles.catalogCard}>
                    <CircuitBoard className={styles.tileIcon} aria-hidden="true" /><h2>Enrollment</h2>
                    {info?.enrollmentOpen ? <dl className={styles.courseFees}>
                        {Object.entries(fees).map(([key, { label, fee }]) => <div key={key}><dt>{label}</dt><dd>{inr(fee)}</dd></div>)}
                        <div><dt>Deadline (IST)</dt><dd>{formatDate(settings.registrationDate)}</dd></div>
                        <div><dt>Course starts</dt><dd>{formatDate(settings.startDate)}</dd></div>
                    </dl> : <p>{info === null ? "Checking enrollment availability…" : "Registration is closed. Final cohort details will appear when enrollment opens."}</p>}
                    {actions}
                </aside>
            </section> },
            { id: "curriculum", label: "Modules", content: <section className={styles.section}>
                <h2>Three course modules</h2>
                <div className={styles.moduleGrid}>{course.modules.map(({ id, title, description }, index) => {
                    const Icon = moduleIcons[index];
                    return <article key={id} className={styles.module}><Icon className={styles.tileIcon} aria-hidden="true" /><h3>{title}</h3><p>{description}</p></article>;
                })}</div>
            </section> },
            { id: "course-plan", label: "Course plan", content: <section className={styles.section}>
                <h2>Course plan</h2>
                <p>Start with Boolean logic, flip-flops, circuit analysis, MOSFET fundamentals, and basic programming or MATLAB. Each module moves from an intermediate design exercise to an advanced verification problem.</p>
                <ol className={styles.planList}>
                    <li><strong>Digital design.</strong> Implement a FIFO or controller, verify it in simulation, and analyze synthesis reports.</li>
                    <li><strong>Analog design.</strong> Simulate a CMOS amplifier, sweep operating corners, and explain the performance trade-offs.</li>
                    <li><strong>System simulation.</strong> Model a sampled signal chain in MATLAB and compare the model with circuit or RTL results.</li>
                    <li><strong>Capstone and final assessment.</strong> Submit a reproducible design, testbench or simulation, and a short engineering report.</li>
                </ol>
                {settings.schedule && <p>{settings.schedule}</p>}
            </section> },
            { id: "learning", label: "Learning", content: <section className={styles.section}>
                <h2>What’s included</h2>
                <ul className={styles.planList}><li>Live classes, recordings, and digital study materials</li><li>Assignments, practical projects, and a final assessment</li><li>Progress tracking, marks, and a course completion certificate</li><li>Optional printed copies when bookings open</li></ul>
            </section> },
            { id: "internship", label: "Internship", content: <section className={styles.section}>
                <div className={styles.internship}><CircuitBoard aria-hidden="true" /><div><h2>Electronics internship opportunity</h2>
                    <p>{INTERNSHIP_SELECTION}</p><p>{ELECTRONICS_INTERNSHIP_WORK}</p>
                    <p>{settings.internshipDuration && settings.internshipStipend
                        ? `${settings.internshipDuration}. ${settings.internshipStipend}`
                        : "Duration and stipend will be published before enrollment opens."}</p></div></div>
            </section> },
            { id: "faq", label: "FAQs", content: <section className={styles.section}>
                <h2>Frequently asked questions</h2>
                <div className={styles.faqs}>
                    <details><summary>Do I need a chip fabrication lab?</summary><p>The projects use software tools for design and simulation.</p></details>
                    <details><summary>How are projects assessed?</summary><p>Submit your design, test cases, and evidence from your simulations. Assessment instructions and marks appear in your student portal.</p></details>
                    <details><summary>Can graduates apply?</summary><p>Yes. The enrollment form has a separate option for graduates and upskilling learners.</p></details>
                </div>
            </section> },
            { id: "enrollment-terms", label: "Enrollment terms", content: <section className={styles.section}>
                <h2>Enrollment terms</h2>
                <p>Current students and graduates or upskilling learners have separate enrollment forms. Both require a verified account and photo identification.</p>
                <ul className={styles.planList}>{terms.map((term) => <li key={term}>{term}</li>)}</ul>
                <p>{courseRefundPolicy(settings.refundPolicy)}</p>
                <p><Link className="underline" href="/dev/privacy-policy">Privacy Policy</Link></p>
                {actions}
            </section> },
        ]} />
    </div>;
}
