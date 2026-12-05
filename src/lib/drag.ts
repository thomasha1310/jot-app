/** Drag types, so each drop target only reacts to what it can take. */
export const DRAG = {
    /** An assignment/exam card: dropped on a day or the to-do list. */
    courseItem: "course-item",
    /** A to-do being reordered within its list. */
    todo: "todo",
} as const;
