import Link from "next/link";
import styles from "@/components/course/course.module.css";
import CourseLanding from "@/components/course/CourseLanding";

export const metadata = {
    title: "Professional Technology Training Program | Dev Software",
    description: "Learn Machine Learning, Cybersecurity, and Software Stack through live classes, recordings, assignments, and practical projects.",
};

export default function CoursePage() {
    const allowDraft = process.env.NODE_ENV === "development" || process.env.VERCEL_ENV === "preview";
    return <><div className={`${styles.course} ${styles.catalogBack}`}><Link className={styles.secondary} href="/dev/course">All courses</Link></div><CourseLanding allowDraft={allowDraft} /></>;
}
