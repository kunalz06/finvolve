import { ChevronDown } from "lucide-react";
import { ASSESSMENT_WEIGHTS, CLASS_TIME, COURSE_END, COURSE_PREREQUISITES, COURSE_WEEKS, FINAL_EXAM_TIME } from "@/lib/course-plan.mjs";
import { COURSE_START } from "@/lib/course.mjs";
import { electronicsWeeks } from "@/lib/electronics-plan.mjs";
import styles from "./course.module.css";

export function CoursePrerequisites({ topics = COURSE_PREREQUISITES }) {
    return (
        <section className={styles.section} aria-labelledby="prerequisites-heading">
            <h2 id="prerequisites-heading">Before you join</h2>
            <p>Each module starts at an intermediate level and progresses to advanced applications. Review these foundations before the first class.</p>
            <ul className={styles.planList}>{topics.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
    );
}

export function CourseSchedule() {
    return (
        <section className={styles.section} aria-labelledby="course-plan-heading">
            <h2 id="course-plan-heading">Four-week course plan</h2>
            <p>{COURSE_START} to {COURSE_END}. Three 90-minute live sessions per week, {CLASS_TIME}, plus 3–5 hours of independent work each week. The final exam is two hours.</p>
            <div className={styles.faqs}>
                {COURSE_WEEKS.map(({ title, dates, classes, work }, index) => (
                    <details key={title} open={index === 0 ? true : undefined}>
                        <summary>Week {index + 1} · {title} · {dates}</summary>
                        <ul className={styles.planList}>{classes.map(([date, topic]) => <li key={date}><strong>{date}</strong> — {topic}</li>)}</ul>
                        {work.length ? <>
                            <p><strong>Assignment</strong> {work[0][1]}<br /><strong>Project checkpoint</strong> {work[1][1]}<br />
                            Both are due on {dates.split("–").at(-1)} by 11:59 PM IST.</p>
                        </> : <p>Polish and demonstrate the integrated capstone using the three assessed project checkpoints. <strong>Final exam:</strong> {FINAL_EXAM_TIME}.</p>}
                    </details>
                ))}
            </div>
        </section>
    );
}

export function CourseGrading() {
    return (
        <section className={styles.section} aria-labelledby="grading-heading">
            <h2 id="grading-heading">How you’ll be assessed</h2>
            <ul className={styles.planList}>
                <li><strong>Assignments · {ASSESSMENT_WEIGHTS.assignment}%</strong> Three assignments worth 10 marks each.</li>
                <li><strong>Project checkpoints · {ASSESSMENT_WEIGHTS.project}%</strong> Three assessed checkpoints worth 15 marks each.</li>
                <li><strong>Final exam · {ASSESSMENT_WEIGHTS.exam}%</strong> A two-hour assessment across all three modules.</li>
            </ul>
            <p>Assignments and project checkpoints earn 20% for completion, 20% for submitting on time, and 60% for work quality. Quality covers correctness, reasoning, testing, and documentation. Late work can still earn completion and quality marks until that submission is graded. Timeliness uses the timestamp of the last submitted version.</p>
        </section>
    );
}

export function ElectronicsSchedule({ startDate, schedule }) {
    return (
        <section className={styles.section} aria-labelledby="course-plan-heading">
            <h2 id="course-plan-heading">Six-week course plan</h2>
            <p>{schedule || "Weeks 1–5 pair class topics with practical assignments. Week 6 brings the three modules together in a capstone and final exam."}</p>
            <div className={styles.faqs}>
                {electronicsWeeks(startDate).map(({ number, title, dates, topics, work }) => (
                    <details key={number} open={number === 1 ? true : undefined}>
                        <summary>
                            <span>Week {number} · {title}{dates && <small className={styles.weekDates}>{dates}</small>}</span>
                            <ChevronDown size={18} aria-hidden="true" />
                        </summary>
                        <div className={styles.weekLesson}>
                            <p><strong>Class topics</strong> · {topics}</p>
                            <p><strong>{number === 6 ? "Project and exam" : "Assignment"}</strong> · {work}</p>
                        </div>
                    </details>
                ))}
            </div>
        </section>
    );
}

export function ElectronicsGrading() {
    return (
        <section className={styles.section} aria-labelledby="grading-heading">
            <h2 id="grading-heading">How you’ll be assessed</h2>
            <ul className={styles.planList}>
                <li><strong>Assignments.</strong> Submit RTL, circuit simulations, or MATLAB models with results and explanations.</li>
                <li><strong>Capstone project.</strong> Submit design files, testbenches, plots, and an engineering trade-off report.</li>
                <li><strong>Final exam.</strong> Apply concepts from digital VLSI, analog and mixed-signal design, and system simulation.</li>
            </ul>
            <p>Your overall score combines marks from assignments, projects, and the final exam. The student portal shows the instructions, submission deadlines, and maximum marks for each assessment once published.</p>
        </section>
    );
}
