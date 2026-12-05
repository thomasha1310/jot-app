import type { CourseItem } from "../types";
import { fromISODate } from "./dates";

export interface LogbookMonth {
    /** "2026-11" */
    key: string;
    /** "november 2026" */
    label: string;
    items: CourseItem[];
}

/**
 * Completed assignments and exams, newest first, grouped by the month they were
 * due. Pass a course id to show only that course.
 */
export function logbookMonths(items: CourseItem[], courseId?: string): LogbookMonth[] {
    const done = items
        .filter((i) => i.status === "complete" && (!courseId || i.courseId === courseId))
        .sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));

    const months: LogbookMonth[] = [];
    for (const item of done) {
        const key = item.date.slice(0, 7);
        let month = months.at(-1);
        if (month?.key !== key) {
            const label = fromISODate(`${key}-01`)
                .toLocaleDateString("en-GB", { month: "long", year: "numeric" })
                .toLowerCase();
            month = { key, label, items: [] };
            months.push(month);
        }
        month.items.push(item);
    }
    return months;
}
