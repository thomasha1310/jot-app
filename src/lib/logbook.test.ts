import { describe, expect, it } from "vitest";
import type { CourseItem } from "../types";
import { logbookMonths } from "./logbook";

let n = 0;
const item = (name: string, date: string, status: CourseItem["status"] = "complete", courseId = "math"): CourseItem => ({
    id: `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`,
    updatedAt: 0,
    type: "assignment",
    courseId,
    name,
    date,
    status: status as "complete",
});

describe("logbookMonths", () => {
    it("groups completed work by month, newest first", () => {
        const months = logbookMonths([
            item("hw 1", "2026-10-03"),
            item("hw 3", "2026-11-20"),
            item("hw 2", "2026-11-02"),
        ]);
        expect(months.map((m) => [m.key, m.label, m.items.map((i) => i.name)])).toEqual([
            ["2026-11", "november 2026", ["hw 3", "hw 2"]],
            ["2026-10", "october 2026", ["hw 1"]],
        ]);
    });

    it("leaves out anything not done", () => {
        const months = logbookMonths([
            item("started", "2026-11-01", "in_progress"),
            item("not yet", "2026-11-01", "not_started"),
        ]);
        expect(months).toEqual([]);
    });

    it("filters to one course", () => {
        const months = logbookMonths(
            [item("essay", "2026-11-01", "complete", "english"), item("hw", "2026-11-02")],
            "english",
        );
        expect(months.flatMap((m) => m.items.map((i) => i.name))).toEqual(["essay"]);
    });

    it("sorts same-day items by name so the order is stable", () => {
        const months = logbookMonths([item("b", "2026-11-01"), item("a", "2026-11-01")]);
        expect(months[0].items.map((i) => i.name)).toEqual(["a", "b"]);
    });
});
