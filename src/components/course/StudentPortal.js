"use client";

import { Fragment, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { COURSE_ENROLLMENT_TYPES, courseEnrollmentType, COURSE_TERMS_HREF, COURSE_TERMS_VERSION,  DEFAULT_SETTINGS, IDENTITY_POLICY, INTERNSHIP_DURATION, INTERNSHIP_STIPEND, INTERNSHIP_WORK, PRINT_BOOKING_NOTE, ITEM_TYPES, courseRefundPolicy, courseTerms, inr, isAssessment } from "@/lib/course.mjs";
import { courseDefinition, courseFees, courseEnrollmentTerms, ELECTRONICS_COURSE, ELECTRONICS_INTERNSHIP_WORK } from "@/lib/course-catalog.mjs";
import { electronicsPrintBookingNote } from "@/lib/electronics-plan.mjs";
import { CourseContext, AccountForm, Notice, SignOut, VerifyEmail, courseRequest, openFile, uploadCourseFile, uploadEnrollmentIdentity, useCourseAccount, useCourseActions } from "./Account";
import { CourseDocuments } from "./CourseDocuments";
import styles from "./course.module.css";

let checkoutScript;
function loadCheckout() {
    if (window.Razorpay) return Promise.resolve();
    if (!checkoutScript) {
        checkoutScript = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.onload = resolve;
            script.onerror = () => {
                checkoutScript = undefined;
                script.remove();
                reject(new Error("Razorpay Checkout did not load. Try again."));
            };
            document.head.appendChild(script);
        });
    }
    return checkoutScript;
}

export default function StudentPortal() {
    const search = useSearchParams();
    const { loading, user, verified } = useCourseAccount();
    const course = courseDefinition(search.get("course") ?? undefined);
    if (!course) return <p>Course not found. <Link href="/dev/course">Browse courses</Link></p>;
    const courseId = course.id === ELECTRONICS_COURSE ? course.id : undefined;
    return <CourseContext.Provider value={courseId}><div className={styles.course}><div className={styles.workspace}>
        <Link className={styles.secondary} href={course.path}><ArrowLeft size={17} aria-hidden="true" /> Course overview</Link>
        {courseId && <p className={styles.eyebrow}>{course.title}</p>}
        {loading && <p role="status">Loading your account…</p>}
        {!loading && !user && <AccountForm beginWithEnrollment={search.get("mode") === "enroll"} />}
        {user && !verified && <VerifyEmail user={user} />}
        {user && verified && <StudentArea key={`${course.id}:${user.uid}`} user={user} />}
    </div></div></CourseContext.Provider>;
}

function StudentArea({ user }) {
    const courseId = useContext(CourseContext);
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const refresh = useCallback(async () => {
        const next = await courseRequest(user, "student", undefined, courseId);
        setData(next);
        return next;
    }, [user, courseId]);

    useEffect(() => {
        let active = true;
        courseRequest(user, "student", undefined, courseId).then(async (next) => {
            if (!active) return;
            setData(next);
            if (next.enrollment?.orderId && next.enrollment.paymentStatus === "pending") {
                const result = await courseRequest(user, "check-payment", undefined, courseId).catch(() => null);
                if (active && result?.student.hasAccess) setData(result.student);
            }
        }).catch((err) => { if (active) setError(err.message); });
        return () => { active = false; };
    }, [user, courseId]);

    const retry = async () => {
        setError("");
        try { await refresh(); } catch (err) { setError(err.message); }
    };

    return <>
        <div className={styles.inline}><h1>{data?.hasAccess ? "Student dashboard" : "Course enrollment"}</h1><SignOut /></div>
        <Notice error={error} />
        {!data && (error ? <button className={styles.secondary} onClick={retry}>Retry</button> : <p role="status">Loading your enrollment…</p>)}
        {data && !data.hasAccess && <Enrollment user={user} data={data} update={setData} refresh={refresh} />}
        {data?.hasAccess && <Dashboard user={user} data={data} refresh={refresh} />}
    </>;
}

function Enrollment({ user, data, update, refresh }) {
    const { enrollment, identity, settings } = data;
    const courseId = useContext(CourseContext);
    const course = courseDefinition(courseId);
    const electronics = courseId === ELECTRONICS_COURSE;
    const enrollmentFees = courseFees(course, settings, COURSE_ENROLLMENT_TYPES);
    const googleName = identity?.provider === "google.com" ? identity.name : "";
    const identityUpload = useRef(null);
    const [selectedEnrollmentType, setEnrollmentType] = useState(() => courseEnrollmentType(enrollment));
    const [selectedHardcopy, setHardcopy] = useState(false);
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const { busy, error, message, setMessage, run } = useCourseActions(user);
    const locked = Boolean(enrollment?.orderId);
    const needsForm = !locked || !enrollment.termsAcceptedAt || !enrollment.hasIdentityDocument || enrollment.termsVersion !== COURSE_TERMS_VERSION;
    const applicableSettings = settings.published ? settings : DEFAULT_SETTINGS;
    const terms = courseEnrollmentTerms(course, applicableSettings, courseTerms(applicableSettings));
    const refundPolicy = courseRefundPolicy(applicableSettings.refundPolicy);
    const printedPrice = locked ? enrollment.hardcopyPrice : settings.printBookingOpen ? settings.hardcopyPrice : null;
    const hardcopy = locked ? enrollment.hardcopy : Boolean(printedPrice && selectedHardcopy);
    const enrollmentType = locked ? courseEnrollmentType(enrollment) : selectedEnrollmentType;
    const enrollmentOption = enrollmentFees[enrollmentType];
    const amount = locked ? enrollment.amount : enrollmentOption.fee + (hardcopy ? printedPrice : 0);

    async function check(request, checkout) {
        const result = await request("check-payment", { checkout });
        update(result.student);
        if (!result.student.hasAccess) {
            setMessage(result.processing ? "Razorpay is confirming your payment. Check the status again shortly." : "Payment has yet to be confirmed.");
        }
    }

    function pay(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        run(async (request) => {
            if (needsForm && !identityUpload.current) {
                identityUpload.current = await uploadEnrollmentIdentity(user, form.get("identityDocument"), courseId);
            }
            await loadCheckout();
            const details = await request("start-payment", {
                registration: needsForm ? {
                    name: googleName ? undefined : form.get("name"), phone: form.get("phone"), dateOfBirth: form.get("dateOfBirth"),
                    enrollmentType,
                    ...(enrollmentType === "student" ? {
                        fieldOfStudy: form.get("fieldOfStudy"), graduationDate: form.get("graduationDate"), cgpa: form.get("cgpa"),
                    } : {
                        qualification: form.get("qualification"), currentRole: form.get("currentRole"), learningGoal: form.get("learningGoal"),
                    }),
                    experience: form.get("experience"),
                    identityDocument: identityUpload.current, photoConfirmed: form.has("photoConfirmed"),
                    github: form.get("github"), linkedin: form.get("linkedin"),
                    address: form.get("address") || "", hardcopy,
                    termsVersion: COURSE_TERMS_VERSION, termsAccepted: form.has("termsAccepted"),
                    refundPolicy, terms,
                } : null,
                quotedAmount: amount,
            }).catch(async (err) => {
                await refresh().catch(() => {});
                throw err;
            });
            if (details.confirmed) { await refresh(); return; }
            const razorpay = new window.Razorpay({
                key: details.keyId, order_id: details.orderId, amount: details.amount, currency: details.currency,
                name: "Dev Software", description: course.title,
                prefill: details.prefill,
                theme: { color: "#ae1029" },
                handler: (checkout) => {
                    setCheckoutOpen(false);
                    run((next) => check(next, checkout));
                },
                modal: { ondismiss: () => { setCheckoutOpen(false); void refresh().catch(() => {}); } },
            });
            razorpay.open();
            setCheckoutOpen(true);
            void refresh().catch(() => {});
        });
    }

    const unavailable = enrollment?.suspended || enrollment?.paymentStatus === "refunded";
    const closedMessage = settings.preview && !settings.paymentMode
        ? "Test checkout is unavailable until Razorpay Test Mode is configured."
        : settings.published || settings.preview ? "Registration is currently closed." : "Registration will open once the course details are published.";
    return <section className={`${styles.panel} ${styles.narrow}`}>
        <h2>{course.title}</h2>
        <Notice error={error} message={message} />
        {unavailable && <p className={styles.banner}>This enrollment is unavailable. <Link href="/dev/contact">Contact Dev Software</Link> for help.</p>}
        {enrollment?.suspended && enrollment.suspensionRefund && <p>
            Suspension refund {inr(enrollment.suspensionRefund.amount)} · {enrollment.suspensionRefund.processedAt ? "Processed" : "Pending"}
        </p>}
        {!unavailable && !settings.enrollmentOpen && <p className={styles.banner}>{closedMessage}</p>}
        {!unavailable && settings.enrollmentOpen && <form className={styles.fields} onSubmit={pay}>
            {settings.paymentMode === "test" && <p className={styles.banner}>Razorpay Test Mode. No real payment will be collected.</p>}
            {!needsForm ? <p>Checkout details are saved for {enrollment.name}. {enrollmentOption.label}. Materials: {hardcopy ? "digital and printed copies" : "digital copies"}.</p> : <>
                {!locked ? <fieldset className={styles.fields}>
                    <legend>Enrollment type</legend>
                    {Object.entries(enrollmentFees).map(([type, option]) =>
                        <label key={type} className={styles.check}>
                            <input type="radio" name="enrollmentType" value={type} checked={enrollmentType === type}
                                disabled={busy || checkoutOpen} onChange={() => setEnrollmentType(type)} />
                            {option.label} · {inr(option.fee)}
                        </label>
                    )}
                </fieldset> : <p>Enrollment type · {enrollmentOption.label}</p>}
                {googleName
                    ? <label>Full name<input name="name" autoComplete="name" value={googleName} readOnly /></label>
                    : <label>Full name<input name="name" autoComplete="name" defaultValue={enrollment?.name || user.displayName || ""} required minLength={2} maxLength={120} /></label>}
                <label>Contact number<input name="phone" autoComplete="tel" type="tel" defaultValue={enrollment?.phone || ""} required minLength={7} maxLength={24} /></label>
                <label>Email address<input name="email" type="email" value={identity?.email || user.email || ""} readOnly /></label>
                <label>Date of birth<input type="date" name="dateOfBirth" required max={new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)} defaultValue={enrollment?.dateOfBirth || ""} /></label>
                {enrollmentType === "student" ? <Fragment key="student">
                    <label>Expected graduation date<input type="date" name="graduationDate" required defaultValue={enrollment?.graduationDate || ""} /></label>
                    <label>Current field of study<input name="fieldOfStudy" maxLength={160} required defaultValue={enrollment?.fieldOfStudy || ""} /></label>
                    <label>Current CGPA<input name="cgpa" inputMode="decimal" pattern="[0-9]+(\.[0-9]+)?" maxLength={12} required defaultValue={enrollment?.cgpa || ""} /></label>
                    <p>Students with backlogs can apply.</p>
                </Fragment> : <Fragment key="upskilling">
                    <label>Highest qualification or training (optional)<input name="qualification" maxLength={160} defaultValue={enrollment?.qualification || ""} /></label>
                    <label>Current role or occupation (optional)<input name="currentRole" maxLength={160} defaultValue={enrollment?.currentRole || ""} /></label>
                    <label>What would you like to learn?<textarea name="learningGoal" maxLength={1000} required defaultValue={enrollment?.learningGoal || ""} /></label>
                </Fragment>}
                <label>Previous experience (optional)<textarea name="experience" maxLength={1500} defaultValue={enrollment?.experience || ""} /></label>
                <label>GitHub profile (optional)<input type="url" name="github" maxLength={240} placeholder="https://github.com/username" defaultValue={enrollment?.github || ""} /></label>
                <label>LinkedIn profile (optional)<input type="url" name="linkedin" maxLength={240} placeholder="https://www.linkedin.com/in/your-profile" defaultValue={enrollment?.linkedin || ""} /></label>
                <fieldset className={styles.fields}>
                    <legend>Photo identification</legend>
                    <p>{IDENTITY_POLICY} You can cover ID numbers and other details that are unrelated to verification.</p>
                    <label>Identification file
                        <small>PDF, JPEG, PNG, or WebP. The file is compressed on your device to under 500 KB before upload.</small>
                        <input name="identityDocument" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" required onChange={() => { identityUpload.current = null; }} />
                    </label>
                    <label className={styles.check}><input type="checkbox" name="photoConfirmed" required /> This document shows my photo.</label>
                </fieldset>
                <fieldset className={styles.fields}>
                    <legend>Study materials</legend>
                    <label className={styles.check}><input type="radio" name="materials" disabled={locked} checked={!hardcopy} onChange={() => setHardcopy(false)} />Digital copies included</label>
                    {printedPrice ? <label className={styles.check}><input type="radio" name="materials" disabled={locked} checked={hardcopy} onChange={() => setHardcopy(true)} />Digital and printed copies · {inr(printedPrice)} extra</label> :
                        <p className={styles.offerNote}>{settings.printBookingOpen ? "You can request printed copies after enrolling." : electronics ? electronicsPrintBookingNote(settings.printBookingDate) : PRINT_BOOKING_NOTE}</p>}
                </fieldset>
                {hardcopy && <label>Delivery address<textarea name="address" autoComplete="street-address" required minLength={10} maxLength={600} defaultValue={enrollment?.address || ""} /></label>}
            </>}
            <p aria-live="polite"><strong>Total {inr(amount)}</strong></p>
            {needsForm && <fieldset className={styles.fields}>
                <legend>Enrollment terms</legend>
                <p>Please read the <Link href={electronics ? "/dev/course/electronics#enrollment-terms" : COURSE_TERMS_HREF} target="_blank" rel="noopener noreferrer">course enrollment terms</Link> before continuing.</p>
                <label className={styles.check}>
                    <input key={JSON.stringify([terms, refundPolicy, enrollmentType, amount])} type="checkbox" name="termsAccepted" required />
                    I have read and agree to the course enrollment terms.
                </label>
            </fieldset>}
            <div><button type="submit" className={styles.primary} disabled={busy || checkoutOpen}>{busy || checkoutOpen ? "Please wait…" : `Pay ${inr(amount)} securely`}</button></div>
        </form>}
        {unavailable && <CourseDocuments user={user} enrollment={enrollment} testMode={settings.preview} />}
        {locked && !unavailable && <button type="button" className={styles.secondary} disabled={busy || checkoutOpen} onClick={() => run((request) => check(request))}>Check payment status</button>}
    </section>;
}

function PrintBooking({ user, enrollment, settings, refresh }) {
    const electronics = useContext(CourseContext) === ELECTRONICS_COURSE;
    const { busy, error, message, run, setMessage } = useCourseActions(user);
    if (enrollment.hardcopy) return null;
    function book(event) {
        event.preventDefault();
        const address = new FormData(event.currentTarget).get("address");
        run(async (request) => {
            await request("book-printed-materials", { address });
            await refresh();
            setMessage("Printed-copy booking saved.");
        });
    }
    return <section className={styles.panel}>
        <h2>Printed study materials</h2>
        {enrollment.printBooking && <p>Your booking request is saved. Dev Software will follow up with pricing and delivery details.</p>}
        {!settings.printBookingOpen ? <p>{electronics ? electronicsPrintBookingNote(settings.printBookingDate) : PRINT_BOOKING_NOTE}</p> : <form className={styles.fields} onSubmit={book}>
            {!enrollment.printBooking && <p>Request an optional printed copy. Dev Software will confirm pricing and delivery before collecting payment.</p>}
            <label>Delivery address<textarea name="address" required minLength={10} maxLength={600} defaultValue={enrollment.printBooking?.address || ""} /></label>
            <div><button type="submit" className={styles.secondary} disabled={busy}>{enrollment.printBooking ? "Update booking address" : "Book printed copies"}</button></div>
        </form>}
        <Notice error={error} message={message} />
    </section>;
}

function Dashboard({ user, data, refresh }) {
    const course = courseDefinition(useContext(CourseContext));
    const electronics = course.id === ELECTRONICS_COURSE;
    const modules = course.modules;
    const [active, setActive] = useState(modules[0].id);
    const { summary, enrollment, items } = data;
    const displayScore = summary.score === null ? "Awaiting marks" : new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2, roundingMode: "trunc" }).format(summary.score) + "%";

    return <>
        <p className={styles.banner} role="status"><strong>Enrollment confirmed.</strong> Reference {enrollment.orderId}</p>
        <PrintBooking user={user} enrollment={enrollment} settings={data.settings} refresh={refresh} />
        <CourseDocuments user={user} enrollment={enrollment} showCertificate testMode={data.settings.preview} />
        <div className={styles.split}>
            <section className={styles.panel}>
                <h2>Your progress</h2>
                <p>{summary.finished} of {summary.total} learning activities completed</p>
                <progress className={styles.progress} aria-label="Course activities completed" max={summary.total || 1} value={summary.finished} />
                {!electronics && <p>Assignments 30% · Project checkpoints 45% · Final exam 25%</p>}
                <p>Course score <strong>{displayScore}</strong> · {summary.graded} of {summary.assessments} assessments graded</p>
            </section>
            <section className={styles.panel}>
                <h2>Internship eligibility</h2>
                <p><strong>{summary.eligible ? "Eligible for internship selection" : enrollment.courseCompleted && summary.assessments > 0 && summary.graded === summary.assessments ? "Internship score requirement unmet" : "Eligibility pending"}</strong></p>
                <p>Selection takes place after the course ends and requires successful completion and a score above 80% overall.</p>
                <p>{electronics ? [data.settings.internshipDuration, data.settings.internshipStipend, ELECTRONICS_INTERNSHIP_WORK].filter(Boolean).join(" · ") : `${INTERNSHIP_DURATION}. ${INTERNSHIP_STIPEND} ${INTERNSHIP_WORK}`}</p>
                {data.settings.completionCriteria && <p className={styles.preline}>{data.settings.completionCriteria}</p>}
            </section>
        </div>
        <nav className={styles.tabs} aria-label="Course modules">
            {modules.map((module) => <button key={module.id} type="button" className={styles.secondary} aria-pressed={active === module.id} onClick={() => setActive(module.id)}>{module.title}</button>)}
        </nav>
        <section className={styles.stack} aria-label={modules.find((module) => module.id === active).title}>
            {items.filter((item) => item.module === active).map((item) => <LearningItem key={item.id} item={item} user={user} data={data} refresh={refresh} />)}
            {items.every((item) => item.module !== active) && <p className={styles.panel}>Course activities for this module will appear here when they’re available.</p>}
        </section>
    </>;
}

function LearningItem({ item, data, user, refresh }) {
    const courseId = useContext(CourseContext);
    const { busy, error, run } = useCourseActions(user);
    const [media, setMedia] = useState("");
    const submission = data.submissions[item.id];
    const assessment = isAssessment(item);
    const completed = Boolean(data.progress[item.id]);
    const editable = item.availability === "open" && !data.enrollment.courseCompleted && !Number.isFinite(submission?.marks);
    const formatDate = (date) => new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(date));

    function submit(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const file = form.get("file");
        run(async (request) => {
            const attachment = file?.size ? await uploadCourseFile(user, "prepare-submission", file, { itemId: item.id }, courseId) : null;
            await request("submit", { itemId: item.id, response: form.get("response"), file: attachment, keepFile: !attachment && form.get("keepFile") === "on" });
            await refresh();
        });
    }

    return <article className={styles.panel}>
        <p className={styles.eyebrow}>{ITEM_TYPES[item.type]}</p>
        <h3>{item.title}</h3>
        {item.description && <p className={styles.preline}>{item.description}</p>}
        <Notice error={error} />
        {item.type === "live" && <p><time dateTime={item.startsAt}>{new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(item.startsAt))} IST</time></p>}
        {media && <video className={styles.recording} src={media} controls preload="metadata" aria-label={item.title} />}
        <div className={styles.actions}>
            {item.type === "live" && !item.joinUrl && <p>Joining link will appear here when posted.</p>}
            {item.joinUrl && <a className={styles.primary} href={item.joinUrl} target="_blank" rel="noopener noreferrer">Join live class</a>}
            {item.assetName && <button className={styles.secondary} disabled={busy} onClick={() => run(async (request) => {
                const { url } = await request("get-asset", { itemId: item.id });
                if (item.type === "recording") setMedia(url);
                else openFile(url);
            })}>{item.type === "recording" ? "Load recording" : `Download ${item.assetName}`}</button>}
            {!assessment && <button className={styles.secondary} disabled={busy} aria-pressed={completed} onClick={() => run(async (request) => {
                await request("progress", { itemId: item.id, completed: !completed });
                await refresh();
            })}>{completed ? "Completed" : "Mark complete"}</button>}
        </div>
        {assessment && <>
            {item.opensAt && <p>Opens {formatDate(item.opensAt)} IST.<br />{item.type === "exam" ? "Closes" : "Due"} {formatDate(item.dueAt)} IST.</p>}
            {item.availability === "upcoming" && <p>Submissions open at the scheduled time. Refresh the portal at that time.</p>}
            {item.availability === "awaiting-paper" && <p>The exam paper is awaiting upload.</p>}
            {item.availability === "closed" && <p>The exam submission window has closed.</p>}
            {item.rubric && <p>Completion {item.rubric.completion} · Timeliness {item.rubric.timeliness} · Quality {item.rubric.quality}</p>}
            {submission?.rubric && <p>Marks awarded: completion {submission.rubric.completion}, timeliness {submission.rubric.timeliness}, quality {submission.rubric.quality}.</p>}
            <p>Maximum marks {item.maxMarks}. {submission ? Number.isFinite(submission.marks) ? `Received ${submission.marks}/${item.maxMarks}.` : "Submitted. Awaiting review." : "Awaiting submission."}</p>
            {submission?.feedback && <p className={styles.preline}><strong>Feedback</strong> {submission.feedback}</p>}
            {submission?.fileName && <button type="button" className={styles.secondary} disabled={busy} onClick={() => run(async (request) => {
                openFile((await request("get-submission", { itemId: item.id })).url);
            })}>Download your submission</button>}
            {!editable && submission?.response && <p className={styles.preline}>{submission.response}</p>}
            {editable && <form key={submission?.revision || 0} className={styles.fields} onSubmit={submit}>
                <label>Written response<textarea name="response" maxLength={6000} defaultValue={submission?.response || ""} /></label>
                <label>Attachment <small>PDF, ZIP, or TXT up to 10 MB</small><input name="file" type="file" accept=".pdf,.zip,.txt" /></label>
                {submission?.fileName && <label className={styles.check}><input type="checkbox" name="keepFile" defaultChecked /> Keep existing attachment if no new file is selected</label>}
                <div><button className={styles.primary} disabled={busy}>{busy ? "Saving…" : submission ? "Update submission" : "Submit work"}</button></div>
            </form>}
        </>}
    </article>;
}
