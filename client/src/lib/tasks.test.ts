import { describe, expect, it, vi } from "vitest";
import {
  INITIAL_TASKS,
  addTask,
  deleteTask,
  filterTasks,
  getTaskStats,
  parseTasks,
  toggleTask,
} from "./tasks";
import type { Task } from "./tasks";

describe("task utilities", () => {
  it("adds trimmed tasks and ignores blank or oversized text", () => {
    const tasks: Task[] = [];
    const now = 1736208000000;
    vi.spyOn(Date, "now").mockReturnValue(now);

    expect(addTask(tasks, "   ")).toBe(tasks);
    expect(addTask(tasks, "x".repeat(501))).toBe(tasks);

    const result = addTask(tasks, "  Позвонить врачу  ");
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      text: "Позвонить врачу",
      completed: false,
      createdAt: now,
    });
    expect(result[0].id).toEqual(expect.any(String));
    expect(tasks).toEqual([]);
    vi.restoreAllMocks();
  });

  it("allows duplicate text while creating distinct tasks", () => {
    const first = addTask([], "Одинаковый план");
    const second = addTask(first, "Одинаковый план");

    expect(second).toHaveLength(2);
    expect(second[0].text).toBe(second[1].text);
    expect(second[0].id).not.toBe(second[1].id);
  });

  it("toggles and undoes completion without mutating the source", () => {
    const source = [{ ...INITIAL_TASKS[0] }];
    const toggled = toggleTask(source, source[0].id);
    const undone = toggleTask(toggled, source[0].id);

    expect(source[0].completed).toBe(false);
    expect(toggled[0].completed).toBe(true);
    expect(undone[0].completed).toBe(false);
    expect(toggled).not.toBe(source);
    expect(undone).not.toBe(toggled);
  });

  it("deletes only the requested task and does not mutate the source", () => {
    const source = INITIAL_TASKS.map(task => ({ ...task }));
    const result = deleteTask(source, source[1].id);

    expect(result).toHaveLength(source.length - 1);
    expect(result.some(task => task.id === source[1].id)).toBe(false);
    expect(source).toHaveLength(INITIAL_TASKS.length);
  });

  it("filters tasks and reports integer completion statistics", () => {
    expect(filterTasks(INITIAL_TASKS, "all")).toHaveLength(5);
    expect(filterTasks(INITIAL_TASKS, "active")).toHaveLength(3);
    expect(filterTasks(INITIAL_TASKS, "completed")).toHaveLength(2);
    expect(getTaskStats(INITIAL_TASKS)).toEqual({
      total: 5,
      active: 3,
      completed: 2,
      percent: 40,
    });
    expect(getTaskStats([])).toEqual({
      total: 0,
      active: 0,
      completed: 0,
      percent: 0,
    });
  });

  it("round-trips serialized edited tasks and preserves deleted-all state", () => {
    const edited = toggleTask(
      deleteTask(INITIAL_TASKS, INITIAL_TASKS[0].id),
      INITIAL_TASKS[1].id
    );
    const restored = parseTasks(JSON.stringify(edited));

    expect(restored).toEqual(edited);
    expect(restored).not.toBe(edited);
    expect(parseTasks(JSON.stringify([]))).toEqual([]);
  });

  it("rejects corrupted JSON and invalid task shapes", () => {
    expect(() => parseTasks("not json")).toThrow(Error);
    expect(() => parseTasks(JSON.stringify({ tasks: [] }))).toThrow(Error);
    expect(() =>
      parseTasks(JSON.stringify([{ ...INITIAL_TASKS[0], id: "" }]))
    ).toThrow(Error);
    expect(() =>
      parseTasks(JSON.stringify([{ ...INITIAL_TASKS[0], text: "   " }]))
    ).toThrow(Error);
    expect(() =>
      parseTasks(
        JSON.stringify([{ ...INITIAL_TASKS[0], text: "x".repeat(501) }])
      )
    ).toThrow(Error);
    expect(() =>
      parseTasks(JSON.stringify([{ ...INITIAL_TASKS[0], completed: "no" }]))
    ).toThrow(Error);
    expect(() =>
      parseTasks(
        JSON.stringify([{ ...INITIAL_TASKS[0], createdAt: Number.NaN }])
      )
    ).toThrow(Error);
    expect(() =>
      parseTasks(JSON.stringify([INITIAL_TASKS[0], INITIAL_TASKS[0]]))
    ).toThrow(Error);
  });

  it("returns a clone of the defaults for null storage", () => {
    const defaults = parseTasks(null);

    expect(defaults).toEqual(INITIAL_TASKS);
    expect(defaults).not.toBe(INITIAL_TASKS);
    defaults[0].text = "Изменено";
    expect(INITIAL_TASKS[0].text).not.toBe("Изменено");
  });
});
