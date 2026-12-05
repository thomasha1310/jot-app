import { beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeState, pickData, useAppStore } from "./store";
import { mergeStates } from "./sync/merge";

const reset = () =>
    useAppStore.setState({ courses: [], courseItems: [], todos: [], deletions: {}, settingsUpdatedAt: 0 });

describe("deleteAllData", () => {
    beforeEach(reset);

    it("empties everything and resets settings", () => {
        const s = useAppStore.getState();
        s.addCourse({ id: crypto.randomUUID(), name: "MATH 0350", color: "#ef7fa8", icon: "" });
        s.addTodo({ id: crypto.randomUUID(), name: "math hw", isCompleted: false });
        s.updateSettings({ quoteSource: "online", customQuotes: [{ text: "x", author: "y" }] });

        useAppStore.getState().deleteAllData();

        const after = useAppStore.getState();
        expect(after.courses).toEqual([]);
        expect(after.courseItems).toEqual([]);
        expect(after.todos).toEqual([]);
        expect(after.settings.quoteSource).toBe("local");
        expect(after.settings.customQuotes).toEqual([]);
    });

    it("stays deleted when an older synced copy is merged back in", () => {
        const s = useAppStore.getState();
        s.addCourse({ id: crypto.randomUUID(), name: "MATH 0350", color: "#ef7fa8", icon: "" });
        s.addTodo({ id: crypto.randomUUID(), name: "math hw", isCompleted: false });
        s.updateSettings({ quoteSource: "online" });
        const otherMachine = pickData(useAppStore.getState());

        useAppStore.getState().deleteAllData();
        const merged = mergeStates(pickData(useAppStore.getState()), otherMachine);

        expect(merged.courses).toEqual([]);
        expect(merged.todos).toEqual([]);
        expect(merged.settings.quoteSource).toBe("local");
    });
});

describe("importData", () => {
    beforeEach(reset);

    const backup = () => {
        const courseId = crypto.randomUUID();
        return normalizeState({
            courses: [{ id: courseId, name: "MATH 0350", color: "#ef7fa8", icon: "", updatedAt: 0 }],
            courseItems: [
                { id: crypto.randomUUID(), courseId, name: "HW 9", date: "2026-11-16", type: "assignment", status: "complete", updatedAt: 0 },
            ],
            todos: [],
        });
    };

    it("restores records after delete-all when the same backup is imported again", () => {
        const file = backup();
        useAppStore.getState().importData(file);
        useAppStore.getState().deleteAllData();
        expect(useAppStore.getState().courseItems).toEqual([]);

        useAppStore.getState().importData(file);

        const after = useAppStore.getState();
        expect(after.courses.map((c) => c.name)).toEqual(["MATH 0350"]);
        expect(after.courseItems.map((i) => i.name)).toEqual(["HW 9"]);
        expect(after.deletions).toEqual({});
    });

    it("restored records stay restored when the other machine's older deletion syncs in", () => {
        const file = backup();
        useAppStore.getState().importData(file);
        useAppStore.getState().deleteAllData();
        const otherMachine = pickData(useAppStore.getState()); // still has the deletion markers
        useAppStore.getState().importData(file);

        const merged = mergeStates(pickData(useAppStore.getState()), otherMachine);
        expect(merged.courseItems.map((i) => i.name)).toEqual(["HW 9"]);
    });

    it("doesn't overwrite edits made after importing when re-importing", () => {
        const file = backup();
        useAppStore.getState().importData(file);
        const id = file.courseItems[0].id;
        useAppStore.getState().updateTask(id, { name: "HW 9 (resubmitted)" });

        useAppStore.getState().importData(file);

        expect(useAppStore.getState().courseItems.map((i) => i.name)).toEqual(["HW 9 (resubmitted)"]);
    });
});

describe("moveTodo", () => {
    beforeEach(reset);

    const names = () => useAppStore.getState().todos.map((t) => t.name);
    const add = (...todoNames: string[]) =>
        todoNames.map((name) => {
            const id = crypto.randomUUID();
            useAppStore.getState().addTodo({ id, name, isCompleted: false });
            return id;
        });

    it("moves a todo up, down, to the top and to the bottom", () => {
        const [a, , , d] = add("a", "b", "c", "d");
        useAppStore.getState().moveTodo(d, 1);
        expect(names()).toEqual(["a", "d", "b", "c"]);
        useAppStore.getState().moveTodo(a, 2);
        expect(names()).toEqual(["d", "b", "a", "c"]);
        useAppStore.getState().moveTodo(a, 0);
        expect(names()).toEqual(["a", "d", "b", "c"]);
        useAppStore.getState().moveTodo(a, 3);
        expect(names()).toEqual(["d", "b", "c", "a"]);
    });

    it("only rewrites the moved todo", () => {
        const [a, b, c] = add("a", "b", "c");
        const before = useAppStore.getState().todos;
        useAppStore.getState().moveTodo(c, 0);
        const after = useAppStore.getState().todos;
        expect(after.find((t) => t.id === a)).toBe(before.find((t) => t.id === a));
        expect(after.find((t) => t.id === b)).toBe(before.find((t) => t.id === b));
    });

    it("renumbers once repeated moves into one gap run out of precision", () => {
        const [, b, c] = add("a", "b", "c");
        // Keep dropping into the gap after "a", alternating b and c.
        for (let i = 0; i < 80; i++) useAppStore.getState().moveTodo(i % 2 ? b : c, 1);
        expect(names()).toEqual(["a", "b", "c"]);
        const orders = useAppStore.getState().todos.map((t) => t.order!);
        expect(new Set(orders).size).toBe(3);
        expect([...orders].sort((x, y) => x - y)).toEqual(orders);
    });

    it("adds new todos after the last one", () => {
        const [a] = add("a", "b");
        useAppStore.getState().moveTodo(a, 1);
        add("c");
        expect(names()).toEqual(["b", "a", "c"]);
    });

    it("keeps a reorder made on the other machine when syncing", () => {
        vi.useFakeTimers({ now: 1_000 });
        add("a", "b", "c");
        const here = pickData(useAppStore.getState());
        vi.setSystemTime(2_000);
        useAppStore.getState().moveTodo(here.todos[2].id, 0);
        const otherMachine = pickData(useAppStore.getState());
        vi.useRealTimers();

        expect(mergeStates(here, otherMachine).todos.map((t) => t.name)).toEqual(["c", "a", "b"]);
    });

    it("orders todos from before v1.1 by their position in the file", () => {
        const todo = (name: string) => ({ id: crypto.randomUUID(), name, isCompleted: false, updatedAt: 1 });
        const state = normalizeState({ todos: [todo("x"), todo("y")] });
        expect(state.todos.map((t) => [t.name, t.order])).toEqual([["x", 0], ["y", 1]]);
    });
});
