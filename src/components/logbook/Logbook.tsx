import { useMemo, useState } from "react";
import { fromISODate } from "../../lib/dates";
import { inkColor } from "../../lib/ink";
import { logbookMonths } from "../../lib/logbook";
import { useAppStore } from "../../store";
import type { CourseItem } from "../../types";
import { TaskEditorModal } from "../calendar/TaskEditorModal";

const dayLabel = (iso: string) =>
    fromISODate(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric" }).toLowerCase();

/** Everything you've finished, in one place. */
export function Logbook() {
    const courseItems = useAppStore((s) => s.courseItems);
    const courses = useAppStore((s) => s.courses);
    const [courseId, setCourseId] = useState<string | undefined>();
    const [editing, setEditing] = useState<CourseItem | null>(null);

    const months = useMemo(() => logbookMonths(courseItems, courseId), [courseItems, courseId]);
    const total = months.reduce((sum, m) => sum + m.items.length, 0);
    // Only courses with something finished are worth filtering by (archived ones included).
    const filterable = courses.filter((c) =>
        courseItems.some((i) => i.courseId === c.id && i.status === "complete"),
    );
    const courseOf = (id: string) => courses.find((c) => c.id === id);

    return (
        <section aria-labelledby="logbook-heading" className="flex min-h-0 flex-1 flex-col">
            <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-2">
                <h2 id="logbook-heading" className="text-lg font-semibold">
                    logbook
                </h2>
                <p className="text-sm text-pencil">{total === 1 ? "1 thing done" : `${total} things done`}</p>

                {filterable.length > 1 && (
                    <div role="radiogroup" aria-label="Course" className="ml-auto flex flex-wrap gap-x-3 gap-y-1 text-sm">
                        <button
                            type="button"
                            role="radio"
                            aria-checked={!courseId}
                            onClick={() => setCourseId(undefined)}
                            className={!courseId ? "text-paper underline decoration-2 underline-offset-4" : "text-pencil hover:text-paper"}
                        >
                            all
                        </button>
                        {filterable.map((c) => (
                            <button
                                key={c.id}
                                type="button"
                                role="radio"
                                aria-checked={courseId === c.id}
                                onClick={() => setCourseId(c.id)}
                                className={`whitespace-nowrap ${courseId === c.id ? "text-paper" : "text-pencil hover:text-paper"}`}
                            >
                                <span className={courseId === c.id ? "ink ink-doing" : ""} style={inkColor(c.color)}>
                                    {c.name}
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {months.length === 0 ? (
                <p className="text-pencil">
                    nothing logged yet. finished assignments and exams are kept here.
                </p>
            ) : (
                <div className="min-h-0 flex-1 space-y-7 overflow-y-auto pr-2">
                    {months.map((month) => (
                        <section key={month.key} aria-label={month.label}>
                            <h3 className="mb-1 flex items-baseline gap-3 border-b border-line pb-1.5">
                                <span className="font-semibold">{month.label}</span>
                                <span className="text-sm text-pencil">{month.items.length}</span>
                            </h3>
                            <ul>
                                {month.items.map((item) => {
                                    const course = courseOf(item.courseId);
                                    const isExam = item.type === "exam";
                                    return (
                                        <li key={item.id}>
                                            <button
                                                type="button"
                                                onClick={() => setEditing(item)}
                                                aria-label={`${item.name}, ${course?.name ?? "no course"}, ${isExam ? "exam" : "assignment"}, due ${dayLabel(item.date)}. Edit.`}
                                                className="grid w-full grid-cols-[3.5rem_minmax(0,1fr)_auto] items-baseline gap-x-4 rounded px-1 py-1.5 text-left hover:bg-blotter"
                                            >
                                                <span className="text-sm tabular-nums text-pencil">{dayLabel(item.date)}</span>
                                                <span className={isExam ? "italic" : "font-semibold"}>
                                                    <span className="ink ink-done" style={inkColor(course?.color)}>
                                                        {item.name}
                                                    </span>
                                                </span>
                                                <span className="text-sm whitespace-nowrap text-pencil">
                                                    {course?.name ?? "no course"}
                                                    {isExam && ", exam"}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    ))}
                </div>
            )}

            {editing && (
                <TaskEditorModal key={editing.id} task={editing} onClose={() => setEditing(null)} />
            )}
        </section>
    );
}
