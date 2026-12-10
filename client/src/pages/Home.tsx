import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronRight,
  Circle,
  Coffee,
  CornerDownLeft,
  Leaf,
  ListTodo,
  LockKeyhole,
  Plus,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  addTask,
  deleteTask,
  filterTasks,
  getTaskStats,
  parseTasks,
  STORAGE_KEY,
  toggleTask,
  type Task,
  type TaskFilter,
} from "@/lib/tasks";

const filters: { value: TaskFilter; label: string }[] = [
  { value: "all", label: "Все задачи" },
  { value: "active", label: "Активные" },
  { value: "completed", label: "Выполненные" },
];

function readSavedTasks() {
  try {
    return {
      tasks: parseTasks(localStorage.getItem(STORAGE_KEY)),
      error: "",
      invalid: false,
    };
  } catch {
    return {
      tasks: [] as Task[],
      error:
        "Не удалось прочитать сохранённые задачи. Новые задачи пока доступны в этой вкладке.",
      invalid: true,
    };
  }
}

export default function Home() {
  const [initial] = useState(readSavedTasks);
  const [tasks, setTasks] = useState<Task[]>(initial.tasks);
  const [storageError, setStorageError] = useState(initial.error);
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [text, setText] = useState("");
  const [inputError, setInputError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const stats = getTaskStats(tasks);
  const visibleTasks = filterTasks(tasks, filter);
  const counts = {
    all: stats.total,
    active: stats.active,
    completed: stats.completed,
  };
  const date = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
  }).format(new Date());

  useEffect(() => {
    // Leave unreadable data untouched until the user makes a change.
    if (initial.invalid && tasks === initial.tasks) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      setStorageError("");
    } catch {
      setStorageError(
        "Браузер не разрешает сохранение. Задачи работают в этой вкладке, но могут пропасть после обновления страницы."
      );
    }
  }, [tasks, initial]);

  useEffect(() => {
    const synchronize = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || event.storageArea !== localStorage)
        return;
      try {
        setTasks(event.newValue === null ? [] : parseTasks(event.newValue));
        setStorageError("");
      } catch {
        setStorageError(
          "Не удалось обновить задачи из другой вкладки. Текущий список сохранён на экране."
        );
      }
    };
    window.addEventListener("storage", synchronize);
    return () => window.removeEventListener("storage", synchronize);
  }, []);

  function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim()) {
      setInputError("Сначала напишите, что хотите сделать.");
      inputRef.current?.focus();
      return;
    }
    setTasks(current => addTask(current, text));
    setText("");
    setInputError("");
    if (filter === "completed") setFilter("all");
    inputRef.current?.focus();
    toast.success("Задача добавлена");
  }

  function removeTask(task: Task) {
    const index = tasks.findIndex(item => item.id === task.id);
    setTasks(current => deleteTask(current, task.id));
    toast("Задача удалена", {
      action: {
        label: "Отменить",
        onClick: () =>
          setTasks(current => {
            if (current.some(item => item.id === task.id)) return current;
            const restored = [...current];
            restored.splice(Math.min(index, restored.length), 0, task);
            return restored;
          }),
      },
    });
  }

  function clearCompleted() {
    const completedTasks = tasks.filter(task => task.completed);
    if (!completedTasks.length) return;
    setTasks(current => current.filter(task => !task.completed));
    toast("Выполненные задачи удалены", {
      action: {
        label: "Отменить",
        onClick: () =>
          setTasks(current => [
            ...current,
            ...completedTasks.filter(
              task => !current.some(item => item.id === task.id)
            ),
          ]),
      },
    });
  }

  const emptyHeading =
    filter === "completed"
      ? "Всё ещё впереди"
      : filter === "active" && stats.total
        ? "Все задачи выполнены!"
        : "Место для ваших планов";
  const emptyDescription =
    filter === "completed"
      ? "Отметьте задачу галочкой — и она появится здесь."
      : filter === "active" && stats.total
        ? "Можно выдохнуть. Или записать что-то новое."
        : "Добавьте первую задачу. Даже небольшой шаг имеет значение.";

  return (
    <div className="planner-app">
      <aside className="sidebar" aria-label="Навигация">
        <a href="/" className="brand" aria-label="Тихий план — главная">
          <span className="brand-mark">
            <Check size={23} strokeWidth={2.8} />
            <span />
          </span>
          <span className="brand-name">
            тихий план<span>пространство для ваших дел</span>
          </span>
        </a>
        <div className="sidebar-label">МОЁ ПРОСТРАНСТВО</div>
        <nav className="sidebar-nav">
          {filters.map(({ value, label }) => {
            const Icon =
              value === "all"
                ? ListTodo
                : value === "active"
                  ? Circle
                  : CheckCheck;
            return (
              <button
                key={value}
                className={`nav-item ${filter === value ? "selected" : ""}`}
                onClick={() => setFilter(value)}
                aria-current={filter === value ? "page" : undefined}
              >
                <Icon size={19} strokeWidth={1.7} />
                <span>{label}</span>
                <span className="nav-count">{counts[value]}</span>
              </button>
            );
          })}
        </nav>
        <div className="sidebar-note">
          <span className="note-icon">
            <Leaf size={20} strokeWidth={1.6} />
          </span>
          <p>
            Не нужно успевать всё.
            <br />
            Достаточно начать с малого.
          </p>
          <span className="note-line" />
        </div>
        <div className={`sidebar-storage ${storageError ? "has-error" : ""}`}>
          <ShieldCheck size={17} />
          <div>
            <strong>
              {storageError ? "Сохранение недоступно" : "Всё под рукой"}
            </strong>
            <span>
              {storageError
                ? "Проверьте настройки браузера"
                : "Задачи хранятся в браузере"}
            </span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <span>
            Личное пространство <ChevronRight size={14} />{" "}
            <strong>Мои задачи</strong>
          </span>
          <span className="topbar-private">
            <LockKeyhole size={13} /> Только для вас
          </span>
        </header>
        <div className="workspace">
          <section className="page-heading">
            <div>
              <div className="eyebrow">
                <span /> ОДИН ШАГ ЗА ДРУГИМ
              </div>
              <h1>
                Мои задачи<span>.</span>
              </h1>
              <p>Освободите голову. Запишите важное. Начните с одного дела.</p>
            </div>
            <div className="date-pill">
              <Sun size={19} strokeWidth={1.6} />
              <span>Сегодня, {date}</span>
            </div>
          </section>

          <div className="workspace-columns">
            <section className="task-section" aria-label="Список задач">
              <form className="add-task-form" onSubmit={submitTask}>
                <div
                  className={`task-input-wrap ${inputError ? "invalid" : ""}`}
                >
                  <Plus size={21} strokeWidth={1.6} />
                  <input
                    ref={inputRef}
                    id="new-task"
                    value={text}
                    onChange={event => {
                      setText(event.target.value);
                      setInputError("");
                    }}
                    maxLength={500}
                    placeholder="Что хотите сделать?"
                    aria-label="Новая задача"
                    aria-invalid={!!inputError}
                    aria-describedby={inputError ? "input-error" : undefined}
                    autoComplete="off"
                  />
                </div>
                <button className="add-button" type="submit">
                  <Plus size={18} /> Добавить
                </button>
              </form>
              {inputError && (
                <p className="input-error" id="input-error" role="alert">
                  {inputError}
                </p>
              )}
              {storageError && (
                <p className="storage-warning" role="alert">
                  {storageError}
                </p>
              )}
              <div className="list-toolbar">
                <div
                  className="filter-tabs"
                  role="group"
                  aria-label="Фильтр задач"
                >
                  {filters.map(({ value, label }) => (
                    <button
                      key={value}
                      aria-pressed={filter === value}
                      className={filter === value ? "active" : ""}
                      onClick={() => setFilter(value)}
                    >
                      {value === "all" ? "Все" : label}
                      <span>{counts[value]}</span>
                    </button>
                  ))}
                </div>
                <span className="list-caption">В вашем темпе</span>
              </div>
              <div className="task-list-card">
                {visibleTasks.length ? (
                  <ul className="task-list">
                    {visibleTasks.map(task => (
                      <li
                        className={`task-row ${task.completed ? "is-completed" : ""}`}
                        key={task.id}
                      >
                        <label className="task-check">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() =>
                              setTasks(current => toggleTask(current, task.id))
                            }
                            aria-label={`${task.completed ? "Вернуть в активные" : "Выполнить"}: ${task.text}`}
                          />
                          <span className="checkbox-visual">
                            {task.completed && (
                              <Check size={14} strokeWidth={2.8} />
                            )}
                          </span>
                        </label>
                        <button
                          className="task-text"
                          onClick={() =>
                            setTasks(current => toggleTask(current, task.id))
                          }
                          title={
                            task.completed
                              ? "Вернуть в активные"
                              : "Отметить выполненной"
                          }
                        >
                          {task.text}
                        </button>
                        {task.completed && (
                          <span className="done-tag">Готово</span>
                        )}
                        <button
                          className="delete-button"
                          onClick={() => removeTask(task)}
                          aria-label={`Удалить: ${task.text}`}
                          title="Удалить задачу"
                        >
                          <Trash2 size={17} strokeWidth={1.6} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="empty-state">
                    <span className="empty-icon">
                      {filter === "active" && stats.total ? (
                        <CheckCheck size={31} strokeWidth={1.4} />
                      ) : (
                        <ListTodo size={31} strokeWidth={1.4} />
                      )}
                    </span>
                    <h2>{emptyHeading}</h2>
                    <p>{emptyDescription}</p>
                    {filter !== "completed" && (
                      <button
                        className="empty-add"
                        onClick={() => inputRef.current?.focus()}
                      >
                        Добавить задачу <ArrowUpRight size={15} />
                      </button>
                    )}
                  </div>
                )}
                <div className="list-footer">
                  <span>
                    <span className="small-dot" />{" "}
                    <strong>{stats.active}</strong>{" "}
                    {stats.active === 1
                      ? "задача"
                      : stats.active > 1 && stats.active < 5
                        ? "задачи"
                        : "задач"}{" "}
                    осталось
                  </span>
                  <button onClick={clearCompleted} disabled={!stats.completed}>
                    <Trash2 size={13} /> Удалить выполненные
                  </button>
                </div>
              </div>
              <p className="keyboard-hint">
                <CornerDownLeft size={14} />{" "}
                <span>
                  Нажмите <kbd>Enter</kbd>, чтобы быстро добавить задачу
                </span>
              </p>
            </section>

            <aside className="insights" aria-label="Ваш прогресс">
              <section className="progress-card">
                <div className="card-heading">
                  <h2>Ваш прогресс</h2>
                  <Sparkles size={17} strokeWidth={1.5} />
                </div>
                <div
                  className="progress-ring"
                  role="progressbar"
                  aria-label="Выполненные задачи"
                  aria-valuenow={stats.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <svg viewBox="0 0 180 180" aria-hidden="true">
                    <circle className="ring-track" cx="90" cy="90" r="73" />
                    <circle
                      className="ring-value"
                      cx="90"
                      cy="90"
                      r="73"
                      pathLength="100"
                      strokeDasharray={`${stats.percent} 100`}
                    />
                  </svg>
                  <div className="ring-label">
                    <strong>
                      {stats.percent}
                      <span>%</span>
                    </strong>
                    <span>выполнено</span>
                  </div>
                </div>
                <p className="progress-message">
                  {stats.total > 0 && stats.active === 0
                    ? "Отличная работа. Всё получилось!"
                    : stats.completed > 0
                      ? "Хорошее начало. Так держать!"
                      : "Каждый шаг — уже прогресс."}
                </p>
                <div className="progress-stats">
                  <div>
                    <span className="stat-dot done" />
                    <span>Выполнено</span>
                    <strong>{stats.completed}</strong>
                  </div>
                  <div>
                    <span className="stat-dot" />
                    <span>Осталось</span>
                    <strong>{stats.active}</strong>
                  </div>
                </div>
              </section>
              <section className="slow-card">
                <div className="slow-card-top">
                  <Coffee size={23} strokeWidth={1.35} />
                  <span>НАПОМИНАНИЕ</span>
                </div>
                <h2>
                  Дела подождут.
                  <br />
                  <em>Вы — нет.</em>
                </h2>
                <p>
                  Между задачами найдите минуту для себя. Иногда пауза — лучший
                  следующий шаг.
                </p>
                <div className="slow-card-bottom">
                  <span>Без спешки, без давления</span>
                  <ArrowDownLeft size={19} strokeWidth={1.4} />
                </div>
              </section>
            </aside>
          </div>
          <footer className="workspace-footer">
            <span>Маленькие шаги складываются в большие перемены.</span>
            <span>
              <LockKeyhole size={12} /> Сохраняется на этом устройстве
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}
