export type Task = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
};

export type TaskFilter = "all" | "active" | "completed";

export const STORAGE_KEY = "tikhiy-plan.tasks.v1";

export const INITIAL_TASKS: Task[] = [
  {
    id: "task-plan-week",
    text: "Запланировать дела на неделю",
    completed: false,
    createdAt: 1735689600000,
  },
  {
    id: "task-buy-groceries",
    text: "Купить продукты на ужин",
    completed: false,
    createdAt: 1735776000000,
  },
  {
    id: "task-read-book",
    text: "Прочитать несколько глав книги",
    completed: false,
    createdAt: 1735862400000,
  },
  {
    id: "task-answer-email",
    text: "Ответить на важное письмо",
    completed: true,
    createdAt: 1735948800000,
  },
  {
    id: "task-water-plants",
    text: "Полить комнатные растения",
    completed: true,
    createdAt: 1736035200000,
  },
];

function isValidTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const task = value as Partial<Task>;
  return (
    typeof task.id === "string" &&
    task.id.length > 0 &&
    typeof task.text === "string" &&
    task.text.trim().length > 0 &&
    task.text.length <= 500 &&
    typeof task.completed === "boolean" &&
    typeof task.createdAt === "number" &&
    Number.isFinite(task.createdAt)
  );
}

function assertValidTasks(value: unknown): asserts value is Task[] {
  if (!Array.isArray(value) || !value.every(isValidTask)) {
    throw new Error("Invalid task data");
  }

  const ids = new Set(value.map(task => task.id));
  if (ids.size !== value.length) {
    throw new Error("Task IDs must be unique");
  }
}

export function parseTasks(raw: string | null): Task[] {
  if (raw === null) {
    return INITIAL_TASKS.map(task => ({ ...task }));
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Invalid task data");
  }

  assertValidTasks(parsed);
  return parsed.map(task => ({ ...task }));
}

export function addTask(tasks: Task[], text: string): Task[] {
  const trimmed = text.trim();
  if (trimmed.length === 0 || trimmed.length > 500) {
    return tasks;
  }

  const task: Task = {
    id: crypto.randomUUID(),
    text: trimmed,
    completed: false,
    createdAt: Date.now(),
  };
  return [task, ...tasks];
}

export function toggleTask(tasks: Task[], id: string): Task[] {
  return tasks.map(task =>
    task.id === id ? { ...task, completed: !task.completed } : { ...task }
  );
}

export function deleteTask(tasks: Task[], id: string): Task[] {
  return tasks.filter(task => task.id !== id);
}

export function filterTasks(tasks: Task[], filter: TaskFilter): Task[] {
  if (filter === "active") {
    return tasks.filter(task => !task.completed);
  }
  if (filter === "completed") {
    return tasks.filter(task => task.completed);
  }
  return tasks.filter(() => true);
}

export function getTaskStats(tasks: Task[]): {
  total: number;
  active: number;
  completed: number;
  percent: number;
} {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const active = total - completed;
  return {
    total,
    active,
    completed,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}
