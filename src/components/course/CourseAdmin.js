"use client";

import { useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { COURSE_ENROLLMENT_TYPES, courseEnrollmentType, ITEM_TYPES, REGISTRATION_DEADLINE, inr, isAssessment } from "@/lib/course.mjs";
import { COURSES, courseDefinition, ELECTRONICS_COURSE } from "@/lib/course-catalog.mjs";
import { CourseContext, AccountForm, Notice, SignOut, courseRequest, openFile, uploadCourseFile, useCourseAccount, useCourseActions } from "./Account";
import { plannedCourseItem, rubricMarks } from "@/lib/course-plan.mjs";
import styles from "./course.module.css";

const settingsFields = {
    schedule: "Course schedule",
    refundPolicy: "Additional refund terms",
    completionCriteria: "Successful course completion criteria",
    internshipOnboarding: "Internship onboarding requirements",
    internshipTerms: "Other internship terms",
};

export default function CourseAdmin() {
    const [courseId, setCourseId] = useState("technology");
    const { loading, user } = useCourseAccount();
    return <div className={styles.course}><div className={styles.workspace}>
        <Link className={styles.secondary} href="/dev/course">Course overview</Link>
        {loading && <p role="status">Loading your account…</p>}
        {!loading && !user && <AccountForm admin />}
        {user && <>
            <nav className={styles.tabs} aria-label="Select course">
                {Object.values(COURSES).map((course) => <button key={course.id} type="button" className={styles.secondary}
                    aria-pressed={courseId === course.id} onClick={() => setCourseId(course.id)}>{course.title}</button>)}
            </nav>
            <CourseContext.Provider value={courseId}><AdminArea key={`${courseId}:${user.uid}`} user={user} /></CourseContext.Provider>
        </>}
    </div></div>;
}

function AdminArea({ user }) {
    const courseId = useContext(CourseContext);
    const modules = courseDefinition(courseId).modules;
    const [tab, setTab] = useState("Students");
    const [data, setData] = useState(null);
    const [cursor, setCursor] = useState(undefined);
    const [pages, setPages] = useState([]);
    const [selected, setSelected] = useState("");
    const [item, setItem] = useState(null);
    const { busy, error, run } = useCourseActions(user);

    const refresh = useCallback(async () => {
        setData(await courseRequest(user, "admin-overview", { cursor }, courseId));
    }, [user, cursor, courseId]);

    useEffect(() => {
        let active = true;
        courseRequest(user, "admin-overview", { cursor }, courseId).then((next) => { if (active) setData(next); }).catch((err) => {
            if (active) setData({ error: err.message });
        });
        return () => { active = false; };
    }, [user, cursor, courseId]);

    function move(next) {
        setData(null);
        setSelected("");
        if (next) {
            setPages([...pages, cursor]);
            setCursor(next);
        } else {
            setCursor(pages.at(-1));
            setPages(pages.slice(0, -1));
        }
    }

    return <>
        <div className={styles.inline}><h1>Course administration</h1><SignOut /></div>
        <Notice error={error || data?.error} />
        {data?.error && <button className={styles.secondary} disabled={busy} onClick={() => run(refresh)}>Retry</button>}
        {!data && <p role="status">Loading course administration…</p>}
        {data && !data.error && <>
            <nav className={styles.tabs} aria-label="Course administration">
                {["Students", "Course content", "Publication settings"].map((label) => <button key={label} type="button" className={styles.secondary} aria-pressed={tab === label} onClick={() => setTab(label)}>{label}</button>)}
            </nav>
            {tab === "Students" && <>
                <section className={styles.panel}>
                    <h2>Students and payments</h2>
                    {data.students.length === 0 && <p>Enrollment records appear here when students begin checkout.</p>}
                    <ul className={styles.adminList}>
                        {data.students.map((student) => <li key={student.uid}>
                            <div><strong>{student.name}</strong><br /><span>{student.email} · {student.paymentStatus} · {inr(student.amount)}</span></div>
                            <button className={styles.secondary} type="button" aria-pressed={selected === student.uid} onClick={() => setSelected(student.uid)}>View record<span className={styles.srOnly}> for {student.name}</span></button>
                        </li>)}
                    </ul>
                    <div className={styles.actions}>
                        {pages.length > 0 && <button className={styles.secondary} onClick={() => move()}>Previous page</button>}
                        {data.nextCursor && <button className={styles.secondary} onClick={() => move(data.nextCursor)}>Next page</button>}
                    </div>
                </section>
                {selected && <StudentRecord user={user} uid={selected} items={data.items} refreshList={refresh} key={selected} />}
            </>}
            {tab === "Course content" && <>
                <section className={styles.panel}>
                    <div className={styles.inline}><h2>Course content</h2><button type="button" className={styles.primary} onClick={() => setItem({})}>Add course item</button></div>
                    {data.items.length === 0 && <p>Add live classes, recordings, materials, assignments, or projects.</p>}
                    <ul className={styles.adminList}>
                        {data.items.map((current) => <li key={current.id}>
                            <div><strong>{current.title}</strong><br /><span>{modules.find(({ id }) => id === current.module)?.title} · {ITEM_TYPES[current.type]} · {current.published ? "Published" : "Draft"}</span></div>
                            <button type="button" className={styles.secondary} onClick={() => setItem(current)}>Edit<span className={styles.srOnly}> {current.title}</span></button>
                        </li>)}
                    </ul>
                </section>
                {item && <ItemEditor key={item.id || "new"} item={item} user={user} done={async () => { await refresh(); setItem(null); }} cancel={() => setItem(null)} />}
            </>}
            {tab === "Publication settings" && <SettingsForm user={user} settings={data.settings} refresh={refresh} />}
        </>}
    </>;
}

function SettingsForm({ user, settings, refresh }) {
    const electronics = useContext(CourseContext) === ELECTRONICS_COURSE;
    const { busy, error, message, setMessage, run } = useCourseActions(user);

    function save(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const price = form.get("hardcopyPrice");
        run(async (request) => {
            await request("admin-settings", { settings: {
                ...Object.fromEntries(Object.keys(settingsFields).map((key) => [key, form.get(key)])),
                hardcopyPrice: price === "" ? null : Math.round(Number(price) * 100),
                published: form.has("published"),
                enrollmentEnabled: form.has("enrollmentEnabled"),
                ...(electronics && {
                    ...Object.fromEntries(["registrationDate", "startDate", "printBookingDate", "internshipDuration", "internshipStipend"].map((key) => [key, form.get(key)])),
                    ...Object.fromEntries(["studentFee", "upskillingFee"].map((key) => [key, form.get(key) ? Math.round(Number(form.get(key)) * 100) : null])),
                }),
            } });
            await refresh();
            setMessage("Publication settings saved.");
        });
    }

    return <section className={styles.panel}>
        <h2>Publication settings</h2>
        <p>Update the course and internship details here. Update the schedule, any additional refund terms, and the optional printed-copy price.</p>
        <Notice error={error} message={message} />
        <form className={styles.fields} onSubmit={save}>
            {electronics && <>
                <div className={styles.split}>
                    <label>Current student fee (₹)<input type="number" name="studentFee" min=".01" max="1000000" step=".01" defaultValue={settings.studentFee ? settings.studentFee / 100 : ""} /></label>
                    <label>Graduate and upskilling fee (₹)<input type="number" name="upskillingFee" min=".01" max="1000000" step=".01" defaultValue={settings.upskillingFee ? settings.upskillingFee / 100 : ""} /></label>
                </div>
                <div className={styles.split}>
                    <label>Registration deadline (IST)<input type="date" name="registrationDate" defaultValue={settings.registrationDate} /></label>
                    <label>Course start (IST)<input type="date" name="startDate" defaultValue={settings.startDate} /></label>
                </div>
                <label>Printed-copy booking opens (IST)<input type="date" name="printBookingDate" defaultValue={settings.printBookingDate} /></label>
                <label>Internship duration and format<input name="internshipDuration" maxLength={300} defaultValue={settings.internshipDuration} /></label>
                <label>Internship stipend and payment terms<textarea name="internshipStipend" maxLength={1200} defaultValue={settings.internshipStipend} /></label>
            </>}
            <label>Printed-copy price in rupees<input type="number" name="hardcopyPrice" step=".01" min=".01" max="1000000" defaultValue={settings.hardcopyPrice === null ? "" : settings.hardcopyPrice / 100} /></label>
            {Object.entries(settingsFields).map(([key, label]) => <label key={key}>{label}<textarea name={key} maxLength={4000} defaultValue={settings[key]} /></label>)}
            <label className={styles.check}><input type="checkbox" name="published" defaultChecked={settings.published} /> Publish course details</label>
            <label className={styles.check}><input type="checkbox" name="enrollmentEnabled" defaultChecked={settings.enrollmentEnabled} /> {electronics ? "Open checkout through the configured deadline" : `Enable checkout through ${REGISTRATION_DEADLINE} (IST)`}</label>
            <div><button className={styles.primary} disabled={busy}>{busy ? "Saving…" : "Save settings"}</button></div>
        </form>
    </section>;
}

function indiaDateTime(value) {
    return value ? new Date(Date.parse(value) + 330 * 60_000).toISOString().slice(0, 16) : "";
}

function ItemEditor({ user, item, done, cancel }) {
    const courseId = useContext(CourseContext);
    const electronics = courseId === ELECTRONICS_COURSE;
    const modules = courseDefinition(courseId).modules;
    const [type, setType] = useState(item.type || "live");
    const { busy, error, run } = useCourseActions(user);
    const assessment = isAssessment({ type });
    const planned = electronics ? undefined : plannedCourseItem(item.id);
    const usesAsset = type !== "live";
    const recording = type === "recording";

    function save(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const selectedFile = form.get("asset");
        run(async (request) => {
            const asset = selectedFile?.size ? await uploadCourseFile(user, "admin-prepare-asset", selectedFile, undefined, courseId) : null;
            await request("admin-save-item", { item: {
                id: item.id,
                module: item.id ? item.module : form.get("module"),
                type,
                title: form.get("title"),
                description: planned ? item.description : form.get("description"),
                published: planned ? true : form.has("published"),
                startsAt: planned ? item.startsAt || "" : type === "live" ? `${form.get("startsAt")}:00+05:30` : "",
                ...(!planned && electronics && assessment && {
                    ...(form.get("opensAt") && { opensAt: `${form.get("opensAt")}:00+05:30` }),
                    ...(form.get("dueAt") && { dueAt: `${form.get("dueAt")}:00+05:30` }),
                }),
                joinUrl: type === "live" ? form.get("joinUrl") : "",
                maxMarks: assessment ? (item.id ? item.maxMarks : Number(form.get("maxMarks"))) : null,
                asset,
            } });
            await done();
        });
    }

    return <section className={styles.panel}>
        <h2>{item.id ? "Edit course item" : "Add course item"}</h2>
        <Notice error={error} />
        <form className={styles.fields} onSubmit={save}>
            <div className={styles.split}>
                <label>Module<select name="module" defaultValue={item.module || modules[0].id} disabled={Boolean(item.id)}>{modules.map(({ id, title }) => <option value={id} key={id}>{title}</option>)}</select></label>
                <label>Item type<select value={type} disabled={Boolean(item.id)} onChange={(event) => setType(event.target.value)}>{Object.entries(ITEM_TYPES).filter(([key]) => electronics || key !== "exam" || type === "exam").map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
            </div>
            <label>Title<input name="title" readOnly={Boolean(planned)} required minLength={2} maxLength={140} defaultValue={item.title || ""} /></label>
            <label>{assessment ? "Instructions" : recording ? "Description and transcript" : "Description"}<textarea name="description" readOnly={Boolean(planned)} required={assessment} maxLength={8000} defaultValue={item.description || ""} /></label>
            {type === "live" && <div className={styles.split}>
                <label>Class date and time (IST)<input name="startsAt" type="datetime-local" readOnly={Boolean(planned)} required defaultValue={indiaDateTime(item.startsAt)} /></label>
                <label>Joining link<input name="joinUrl" type="url" placeholder="https://" required defaultValue={item.joinUrl || ""} /></label>
            </div>}
            {electronics && assessment && <div className={styles.split}>
                <label>Opens (IST)<input type="datetime-local" name="opensAt" required={type === "exam"} defaultValue={indiaDateTime(item.opensAt)} /></label>
                <label>Due (IST)<input type="datetime-local" name="dueAt" required={type === "exam"} defaultValue={indiaDateTime(item.dueAt)} /></label>
            </div>}
            {assessment && <label>Maximum marks<input type="number" name="maxMarks" required min="1" max="1000" disabled={Boolean(item.id)} defaultValue={item.maxMarks || ""} /></label>}
            {usesAsset && <label>{type === "exam" ? "Exam paper" : "File"} {recording ? "(MP4 or WebM, up to 100 MB)" : "(PDF, ZIP, or TXT, up to 10 MB)"}
                <input key={type} name="asset" type="file" accept={recording ? ".mp4,.webm" : ".pdf,.zip,.txt"} required={(!assessment || type === "exam") && !item.asset} />
                {item.asset && <small>Current file {item.asset.name}</small>}
            </label>}
            <label className={styles.check}><input type="checkbox" name="published" disabled={Boolean(planned)} defaultChecked={item.published} /> Show to enrolled students</label>
            <div className={styles.actions}>
                <button className={styles.primary} disabled={busy}>{busy ? "Saving…" : "Save course item"}</button>
                <button className={styles.secondary} type="button" disabled={busy} onClick={cancel}>Cancel</button>
                {item.asset && <button className={styles.secondary} type="button" disabled={busy} onClick={() => run(async (request) => {
                    openFile((await request("admin-get-asset", { itemId: item.id })).url);
                })}>Open current file</button>}
            </div>
        </form>
    </section>;
}

function StudentRecord({ user, uid, items, refreshList }) {
    const courseId = useContext(CourseContext);
    const [data, setData] = useState(null);
    const { busy, error, message, setMessage, run } = useCourseActions(user);

    useEffect(() => {
        let active = true;
        courseRequest(user, "admin-student", { uid }, courseId).then((next) => { if (active) setData(next); }).catch((err) => {
            if (active) setData({ error: err.message });
        });
        return () => { active = false; };
    }, [user, uid, courseId]);

    async function refresh(request) {
        setData(await request("admin-student", { uid }));
    }

    function saveStatus(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        run(async (request) => {
            await request("admin-status", { uid, courseCompleted: form.has("courseCompleted"), suspended: form.has("suspended"), suspensionReason: form.get("suspensionReason") });
            await Promise.all([refresh(request), refreshList()]);
            setMessage("Student status saved.");
        });
    }

    if (!data) return <p role="status">Loading student record…</p>;
    if (data.error) return <Notice error={data.error} />;
    const { enrollment, summary, submissions } = data;

    return <section className={styles.panel}>
        <h2>{enrollment.name}</h2>
        <dl className={styles.terms}>
            <div><dt>Contact</dt><dd>{enrollment.email} · {enrollment.phone}</dd></div>
            {enrollment.dateOfBirth && <div><dt>Date of birth</dt><dd>{enrollment.dateOfBirth}</dd></div>}
            <div><dt>Enrollment type</dt><dd>{COURSE_ENROLLMENT_TYPES[courseEnrollmentType(enrollment)].label}</dd></div>
            {enrollment.qualification && <div><dt>Qualification or training</dt><dd>{enrollment.qualification}</dd></div>}
            {enrollment.currentRole && <div><dt>Role or occupation</dt><dd>{enrollment.currentRole}</dd></div>}
            {enrollment.learningGoal && <div><dt>Learning goal</dt><dd>{enrollment.learningGoal}</dd></div>}
            {enrollment.fieldOfStudy && <div><dt>Academic details</dt><dd>{enrollment.fieldOfStudy} · Expected graduation {enrollment.graduationDate} · Current CGPA {enrollment.cgpa}</dd></div>}
            {enrollment.github && <div><dt>GitHub</dt><dd><a href={enrollment.github} target="_blank" rel="noreferrer">Open GitHub profile</a></dd></div>}
            {enrollment.linkedin && <div><dt>LinkedIn</dt><dd><a href={enrollment.linkedin} target="_blank" rel="noreferrer">Open LinkedIn profile</a></dd></div>}
            <div><dt>Photo identification</dt><dd>{enrollment.hasIdentityDocument ? "Submitted for review" : "No file on record"}</dd></div>
            {enrollment.experience && <div><dt>Previous experience</dt><dd>{enrollment.experience}</dd></div>}
            {enrollment.termsAcceptedAt && <div><dt>Enrollment terms accepted</dt><dd>{new Date(enrollment.termsAcceptedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST · Version {enrollment.termsVersion}</dd></div>}
            <div><dt>Payment</dt><dd>{enrollment.paymentStatus} · {inr(enrollment.amount)}{enrollment.orderId ? ` · ${enrollment.orderId}` : ""}{enrollment.paymentId ? ` · ${enrollment.paymentId}` : ""}</dd></div>
            <div><dt>Study materials</dt><dd>{enrollment.hardcopy ? `Digital and printed copies · ${inr(enrollment.hardcopyPrice)} add-on` : "Digital copies"}</dd></div>
            {enrollment.printBooking && <div><dt>Printed-copy booking request</dt><dd>{enrollment.printBooking.address}</dd></div>}
            {enrollment.address && <div><dt>Delivery address</dt><dd>{enrollment.address}</dd></div>}
            <div><dt>Performance</dt><dd>{summary.finished}/{summary.total} activities, {summary.graded}/{summary.assessments} graded, {summary.score === null ? "awaiting marks" : `${Math.floor(summary.score * 100) / 100}%`}</dd></div>
            <div><dt>Internship</dt><dd>{enrollment.paymentStatus !== "confirmed" || enrollment.suspended ? "Access inactive" : summary.eligible ? "Eligible" : "Eligibility criteria outstanding"}</dd></div>
        </dl>
        <Notice error={error} message={message} />
        {enrollment.orderId && enrollment.paymentStatus !== "refunded" && <button type="button" className={styles.secondary} disabled={busy} onClick={() => run(async (request) => {
            const result = await request("admin-reconcile", { uid });
            await Promise.all([refresh(request), refreshList()]);
            setMessage(result.confirmed ? "Payment confirmed." : result.refunded ? "Payment refunded." : "Payment has yet to be confirmed.");
        })}>Check with Razorpay</button>}
        {enrollment.hasIdentityDocument && <button type="button" className={styles.secondary} disabled={busy} onClick={() => run(async (request) => {
            openFile((await request("admin-identity-file", { uid })).url);
        })}>Download photo identification</button>}
        {enrollment.suspensionRefund && <div className={styles.stack}>
            <p>Suspension refund {inr(enrollment.suspensionRefund.amount)} · {enrollment.suspensionRefund.processedAt ? "Processed" : "Due"}</p>
            {!enrollment.suspensionRefund.processedAt && <form className={styles.fields} onSubmit={(event) => {
                event.preventDefault();
                const refundId = new FormData(event.currentTarget).get("refundId");
                run(async (request) => {
                    await request("admin-suspension-refund", { uid, refundId });
                    await refresh(request);
                    setMessage("Razorpay refund verified.");
                });
            }}>
                <p>Issue the exact partial refund to the original payment in Razorpay, then enter its processed refund ID here.</p>
                <label>Razorpay refund ID<input name="refundId" required placeholder="rfnd_…" /></label>
                <div><button type="submit" className={styles.secondary} disabled={busy}>Verify processed refund</button></div>
            </form>}
        </div>}
        <form className={styles.fields} onSubmit={saveStatus}>
            <label className={styles.check}><input type="checkbox" name="courseCompleted" defaultChecked={enrollment.courseCompleted} /> Successful course completion confirmed (issues the certificate)</label>
            <label className={styles.check}><input type="checkbox" name="suspended" defaultChecked={enrollment.suspended} /> Suspend paid course access</label>
            <label>Enrollment discrepancy<textarea name="suspensionReason" maxLength={1000} defaultValue={enrollment.suspensionReason || ""} /></label>
            <div><button type="submit" className={styles.primary} disabled={busy}>Save student status</button></div>
        </form>
        <h3>Submissions and marks</h3>
        {Object.keys(submissions).length === 0 && <p>No work has been submitted.</p>}
        {items.filter(({ id, dueAt }) => submissions[id] || (dueAt && Date.now() > Date.parse(dueAt))).map((item) => <GradeForm key={`${item.id}-${submissions[item.id]?.revision || 0}`} item={item} submission={submissions[item.id] || { revision: 0, missing: true }} user={user} uid={uid} refresh={refresh} />)}
    </section>;
}

function GradeForm({ item, submission, user, uid, refresh }) {
    const { busy, error, message, setMessage, run } = useCourseActions(user);

    function grade(event) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        run(async (request) => {
            const grading = submission.missing ? {} : item.rubric
                ? { completion: Number(form.get("completion")), quality: Number(form.get("quality")) }
                : { marks: Number(form.get("marks")) };
            await request("admin-grade", { uid, itemId: item.id, ...grading, feedback: form.get("feedback"), revision: submission.revision });
            await refresh(request);
            setMessage("Marks saved.");
        });
    }

    return <form className={`${styles.panel} ${styles.fields}`} onSubmit={grade}>
        <h3>{item.title}{item.published ? "" : " (draft)"}</h3>
        {submission.response && <p className={styles.preline}>{submission.response}</p>}
        {submission.file && <div><button type="button" className={styles.secondary} disabled={busy} onClick={() => run(async (request) => {
            openFile((await request("admin-submission-file", { uid, itemId: item.id })).url);
        })}>Download {submission.file.name}</button></div>}
        <div className={styles.split}>
            {submission.missing ? <p>No submission. Record zero marks.</p> : item.rubric ? <>
                <label>Completion out of {item.rubric.completion}<input name="completion" type="number" min="0" max={item.rubric.completion} required defaultValue={submission.rubric?.completion} /></label>
                <label>Quality out of {item.rubric.quality}<input name="quality" type="number" min="0" max={item.rubric.quality} required defaultValue={submission.rubric?.quality} /></label>
                <p>Timeliness {rubricMarks(item, submission, 0, 0).timeliness}/{item.rubric.timeliness} from the submission timestamp.</p>
            </> : <label>Marks out of {item.maxMarks}<input name="marks" type="number" min="0" max={item.maxMarks} required defaultValue={submission.marks ?? ""} /></label>}
            <label>Feedback<textarea name="feedback" maxLength={6000} defaultValue={submission.feedback || ""} /></label>
        </div>
        <Notice error={error} message={message} />
        <div><button type="submit" className={styles.primary} disabled={busy}>{busy ? "Saving…" : "Save marks"}</button></div>
    </form>;
}
