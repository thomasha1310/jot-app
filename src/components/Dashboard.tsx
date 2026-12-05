import { useState } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";
import { addDays, toISODate, todayISO } from "../lib/dates";
import { useAppStore } from "../store";
import { CalendarGrid } from "./calendar/CalendarGrid";
import { CourseStrip } from "./courses/CourseStrip";
import { Logbook } from "./logbook/Logbook";

const dayPeriod = () => {
    const hour = new Date().getHours();
    if (hour < 5) return "still up?";
    if (hour < 12) return "good morning.";
    if (hour < 17) return "good afternoon.";
    return "good evening.";
};

export function Dashboard() {
    const showGreeting = useAppStore((s) => s.settings.showGreeting);
    const courseItems = useAppStore((s) => s.courseItems);
    const [view, setView] = useState<"calendar" | "logbook">("calendar");

    const today = todayISO();
    const weekOut = toISODate(addDays(new Date(), 7));
    const dueSoon = courseItems.filter(
        (i) => i.status !== "complete" && i.date >= today && i.date < weekOut,
    ).length;
    const overdue = courseItems.filter((i) => i.status !== "complete" && i.date < today).length;

    const dateString = new Date()
        .toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })
        .toLowerCase();

    return (
        <main className="flex min-h-0 min-w-0 flex-col gap-8">
            <header className="flex items-start justify-between gap-6">
                <div>
                    {showGreeting && <p className="text-pencil">{dayPeriod()}</p>}
                    <h2 className="text-4xl font-semibold tracking-tight">{dateString}</h2>
                    <p className="mt-1 text-pencil">
                        {dueSoon === 0 ? "nothing due in the next 7 days" : `${dueSoon} due in the next 7 days`}
                        {overdue > 0 && <span className="text-paper">, {overdue} overdue</span>}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setView((v) => (v === "calendar" ? "logbook" : "calendar"))}
                    className="flex shrink-0 items-center gap-1.5 rounded text-sm text-pencil hover:text-paper"
                >
                    {view === "calendar" ? (
                        <>
                            <BookOpen className="size-4" aria-hidden /> logbook
                        </>
                    ) : (
                        <>
                            <ArrowLeft className="size-4" aria-hidden /> calendar
                        </>
                    )}
                </button>
            </header>
            <CourseStrip />
            {view === "calendar" ? <CalendarGrid /> : <Logbook />}
        </main>
    );
}
