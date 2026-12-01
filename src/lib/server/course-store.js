import { getAdminAuth, getAdminDb } from "@/lib/firebase-admin";
import {
    ITEM_TYPES, canPublish, isAssessment, summarizeProgress,
} from "@/lib/course.mjs";
import { COURSE_PLAN_ITEMS, assessmentAvailability, plannedCourseItem } from "@/lib/course-plan.mjs";
import { courseCollection, courseFilesRoot, currentCourse } from "./course-environment";
import { releaseSettings, scopedPrintBookingOpen } from "./course-release";
import { ELECTRONICS_COURSE } from "@/lib/course-catalog.mjs";
import { CourseError, courseEnrollment, enrollmentCheckout, isEnrolled } from "./course-payments";

export const courseItemsRef = (db) => db.collection(courseCollection("course_items"));

export async function courseUser(request) {
    const match = /^Bearer (\S+)$/.exec(request.headers.get("authorization") || "");
    if (!match) throw new CourseError("Sign in to continue.", 401);
    let user;
    try {
        user = await getAdminAuth().verifyIdToken(match[1], true);
    } catch (error) {
        if (["auth/id-token-revoked", "auth/id-token-expired", "auth/argument-error", "auth/invalid-id-token", "auth/user-disabled", "auth/user-not-found"].includes(error.code)) {
            throw new CourseError("Your session expired. Sign in again to continue.", 401);
        }
        throw error;
    }
    return { ...user, isAdmin: user.admin === true || user.role === "admin" };
}

export async function courseEnrollmentIdentity(user) {
    if (user.firebase.sign_in_provider !== "google.com") return { email: user.email, name: "" };
    const account = await getAdminAuth().getUser(user.uid);
    const google = account.providerData.find(({ providerId, uid }) =>
        providerId === "google.com" && user.firebase.identities["google.com"]?.includes(uid));
    if (!google?.email) throw new CourseError("Sign in again to load your Google account details.", 401);
    return { email: google.email, name: google.displayName?.trim() || "", provider: "google.com" };
}

export function configRef(db) {
    return db.collection(courseCollection("course_config")).doc(currentCourse().id === ELECTRONICS_COURSE ? "electronics" : "professional-technology-2026");
}

export async function courseSettings(db) {
    return releaseSettings((await configRef(db).get()).data());
}

export function publicCourseSettings(settings) {
    const checkout = enrollmentCheckout(settings);
    if (!settings.published || !canPublish(settings)) return { published: false, hardcopyPrice: null, ...checkout };
    return { ...settings, printBookingOpen: scopedPrintBookingOpen(settings), ...checkout };
}

export const itemRef = (db, id) => courseItemsRef(db).doc(id);
export const uploadPrefix = (uid, itemId) => `${courseFilesRoot()}/submissions/${uid}/${itemId}`;
export const identityPrefix = (uid) => `${courseFilesRoot()}/identity/${uid}`;
export const assetPrefix = (uid) => `${courseFilesRoot()}/assets/${uid}`;

export const scopedPlannedItem = (id) => currentCourse().id === ELECTRONICS_COURSE ? undefined : plannedCourseItem(id);

export function courseItem(id, stored) {
    const planned = scopedPlannedItem(id);
    if (!planned) return stored ? { ...stored, id } : undefined;
    if (planned.type === "live") return { ...planned, joinUrl: stored?.joinUrl || "", updatedAt: stored?.updatedAt };
    return { ...planned, asset: stored?.asset || null, updatedAt: stored?.updatedAt };
}

export async function courseItems(db, includeUnpublished = false) {
    const collection = courseItemsRef(db);
    const result = await collection.get();
    const stored = Object.fromEntries(result.docs.map((doc) => [doc.id, doc.data()]));
    return [...new Set([...Object.keys(stored), ...Object.keys(currentCourse().id === ELECTRONICS_COURSE ? {} : COURSE_PLAN_ITEMS)])]
        .map((id) => courseItem(id, stored[id]))
        .filter((item) => includeUnpublished || item.published)
        .sort((a, b) => currentCourse().modules.findIndex((module) => module.id === a.module) - currentCourse().modules.findIndex((module) => module.id === b.module) ||
            Date.parse(a.startsAt || a.opensAt || a.createdAt) - Date.parse(b.startsAt || b.opensAt || b.createdAt));
}

export async function requireItem(db, id, { admin = false, assessment = false } = {}) {
    const item = courseItem(id, (await itemRef(db, id).get()).data());
    if (!item || (!admin && !item.published) || (assessment && !isAssessment(item))) {
        throw new CourseError("This course item is unavailable.", 404);
    }
    return item;
}

async function studentWork(ref) {
    const [progress, submissions] = await Promise.all([ref.collection("progress").get(), ref.collection("submissions").get()]);
    return {
        progress: Object.fromEntries(progress.docs.map((doc) => [doc.id, doc.data().completed])),
        submissions: Object.fromEntries(submissions.docs.map((doc) => [doc.id, doc.data()])),
    };
}

export function enrollmentView(record) {
    if (!record) return null;
    const view = { ...record, hasIdentityDocument: Boolean(record.identityDocument) };
    delete view.lease;
    delete view.leaseExpires;
    delete view.identityDocument;
    return view;
}

export async function loadStudent(user) {
    const db = getAdminDb();
    const ref = courseEnrollment(db, user.uid);
    const [snapshot, settings] = await Promise.all([ref.get(), courseSettings(db)]);
    const record = snapshot.data();
    const result = { settings: publicCourseSettings(settings), enrollment: enrollmentView(record), hasAccess: isEnrolled(record) };
    if (!result.hasAccess) return { ...result, identity: await courseEnrollmentIdentity(user) };

    const [items, { progress, submissions }] = await Promise.all([courseItems(db), studentWork(ref)]);
    const visibleSubmissions = Object.fromEntries(items.filter(isAssessment).filter(({ id }) => submissions[id]).map(({ id }) => {
        const { file, ...submission } = submissions[id];
        return [id, { ...submission, fileName: file?.name || null }];
    }));
    return {
        ...result,
        items: items.map(({ asset, ...item }) => {
            const availability = assessmentAvailability({ ...item, asset });
            return { ...item, availability, assetName: item.type === "exam" && availability !== "open" ? null : asset?.name || null };
        }),
        progress,
        submissions: visibleSubmissions,
        summary: summarizeProgress(items, progress, visibleSubmissions, record.courseCompleted, currentCourse().id === ELECTRONICS_COURSE),
    };
}

export async function loadAdminStudent(db, uid) {
    const ref = courseEnrollment(db, uid);
    const [snapshot, items, work] = await Promise.all([ref.get(), courseItems(db, true), studentWork(ref)]);
    if (!snapshot.exists) throw new CourseError("Student not found.", 404);
    const record = snapshot.data();
    return {
        enrollment: enrollmentView(record),
        ...work,
        summary: summarizeProgress(items.filter((item) => item.published), work.progress, work.submissions, record.courseCompleted, currentCourse().id === ELECTRONICS_COURSE),
    };
}

export function validAssetMimes(type) {
    if (type === "recording") return ["video/mp4", "video/webm"];
    return ["application/pdf", "application/zip", "text/plain"];
}

export function validateItemFields(item, asset) {
    if (item.type === "live" && (!item.startsAt || !item.joinUrl)) throw new CourseError("Enter a class date, time, and joining link.");
    if (item.type === "live" && !Number.isFinite(Date.parse(item.startsAt))) throw new CourseError("Enter a valid class date and time.");
    if (isAssessment(item) && (!item.maxMarks || !item.description)) throw new CourseError(`Enter instructions and maximum marks for the ${ITEM_TYPES[item.type].toLowerCase()}.`);
    if (["material", "recording"].includes(item.type) && !asset) throw new CourseError("Attach a file before saving.");
}
