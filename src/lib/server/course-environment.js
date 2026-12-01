import { AsyncLocalStorage } from "node:async_hooks";
import { courseDefinition, TECHNOLOGY_COURSE } from "../course-catalog.mjs";

const preview = process.env.VERCEL_ENV === "preview";
// Each API request and payment webhook has its own course scope across asynchronous work.
const courseScope = new AsyncLocalStorage();

export function withCourse(id, work) {
    return courseScope.run(id, work);
}

export function currentCourse() {
    return courseDefinition(courseScope.getStore() ?? TECHNOLOGY_COURSE);
}

export function courseCollection(name) {
    const prefix = preview ? "preview_" : "";
    if (name === "course_orders" || name === "payment_receipts" || currentCourse().id === TECHNOLOGY_COURSE) return prefix + name;
    return `${prefix}${name}_${currentCourse().id}`;
}

export function courseFilesRoot() {
    const root = preview ? "course-preview" : "course";
    return currentCourse().id === TECHNOLOGY_COURSE ? root : `${root}-${currentCourse().id}`;
}
