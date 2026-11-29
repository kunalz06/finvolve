"use client";

import usePublicCourseSettings from "@/hooks/usePublicCourseSettings";
import { courseRefundPolicy, courseTerms, DEFAULT_SETTINGS } from "@/lib/course.mjs";

export default function EnrollmentTerms() {
    const settings = usePublicCourseSettings();
    const terms = settings?.published ? settings : DEFAULT_SETTINGS;

    return (
        <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-5 sm:p-6">
            <ul className="list-disc space-y-2 pl-5 leading-7 marker:text-primary">
                {courseTerms(terms).map((term) => <li key={term} className="whitespace-pre-line">{term}</li>)}
            </ul>
            <div>
                <h3 className="font-bold text-[var(--heading)]">Refund policy</h3>
                <p className="mt-2 whitespace-pre-line leading-7">{courseRefundPolicy(terms.refundPolicy)}</p>
                <p className="mt-2 leading-7">Refunds are returned through Razorpay to the original payment method.</p>
            </div>
        </div>
    );
}
