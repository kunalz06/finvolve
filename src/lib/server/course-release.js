import { courseSettingsForRelease, printBookingOpen } from "@/lib/course.mjs";
import { ELECTRONICS_COHORT, ELECTRONICS_COURSE } from "@/lib/course-catalog.mjs";
import { currentCourse } from "./course-environment";

export function releaseSettings(saved) {
    return currentCourse().id === ELECTRONICS_COURSE
        ? { ...ELECTRONICS_COHORT, ...saved }
        : courseSettingsForRelease(saved);
}

export function scopedPrintBookingOpen(settings, now = Date.now()) {
    return currentCourse().id === ELECTRONICS_COURSE
        ? Boolean(settings.printBookingDate && now >= Date.parse(`${settings.printBookingDate}T00:00:00+05:30`))
        : printBookingOpen(now);
}
