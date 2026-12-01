import Link from "next/link";
import CourseLanding from "@/components/course/CourseLanding";
import styles from "@/components/course/course.module.css";
import { ELECTRONICS_COURSE } from "@/lib/course-catalog.mjs";

export const metadata = {
    title: "Advanced Electronics & Chip Design | Dev Software",
    description: "Learn digital VLSI design, analog and mixed-signal circuits, and electronics modeling in MATLAB and Simulink.",
};

export default function ElectronicsCoursePage() {
    return <>
        <div className={`${styles.course} ${styles.catalogBack}`}><Link className={styles.secondary} href="/dev/course">All courses</Link></div>
        <CourseLanding courseId={ELECTRONICS_COURSE} />
    </>;
}
