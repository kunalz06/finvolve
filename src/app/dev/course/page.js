import { ArrowRight, CircuitBoard, Laptop } from "lucide-react";
import Link from "next/link";
import { COURSES, ELECTRONICS_COURSE } from "@/lib/course-catalog.mjs";
import styles from "@/components/course/course.module.css";

export const metadata = {
    title: "Courses | Dev Software",
    description: "Explore professional technology training and advanced electronics and chip design.",
};

export default function CoursePage() {
    return <div className={styles.course}><div className={styles.workspace}>
        <header>
            <p className={styles.eyebrow}>Dev Software Academy</p>
            <h1>Courses</h1>
            <p>Explore two hands-on programs with live classes, practical projects, and an internship pathway.</p>
        </header>
        <div className={styles.catalogGrid}>
            {Object.values(COURSES).map((course) => {
                const Icon = course.id === ELECTRONICS_COURSE ? CircuitBoard : Laptop;
                return <article className={styles.catalogCard} key={course.id}>
                    <Icon className={styles.tileIcon} aria-hidden="true" />
                    <h2>{course.title}</h2>
                    <ul className={styles.planList}>{course.modules.map(({ id, title }) => <li key={id}>{title}</li>)}</ul>
                    <Link className={styles.primary} href={course.path}>Explore course <ArrowRight size={18} aria-hidden="true" /><span className={styles.srOnly}>: {course.title}</span></Link>
                </article>;
            })}
        </div>
    </div></div>;
}
