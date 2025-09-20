import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { createPersistMigrate, getStateStorage, storageKey } from "@/lib/storage";

export interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
}

interface TodoPersistedState {
  todos: TodoItem[];
  lastClearedAt: string | null;
}

interface TodoState extends TodoPersistedState {
  add: (title: string) => void;
  toggle: (id: string) => void;
  remove: (id: string) => void;
  clearCompleted: () => void;
  clearAll: () => void;
  refreshDaily: () => void;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const INITIAL_STATE: TodoPersistedState = {
  todos: [],
  lastClearedAt: null,
};

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return Math.random().toString(36).slice(2, 10);
}

function trimTitle(title: string) {
  return title.trim().replace(/\s+/g, " ");
}

function filterFreshTodos(todos: TodoItem[], now = Date.now()) {
  return todos.filter((todo) => now - todo.createdAt < DAY_MS);
}

const migrate = createPersistMigrate<TodoPersistedState>(INITIAL_STATE, {
  2: (state) => {
    const raw = (state as { todos?: unknown }).todos;
    const now = Date.now();

    const todos = Array.isArray(raw)
      ? raw.map((item) => {
          const todo = item as Partial<TodoItem> & Record<string, unknown>;
          return {
            id: String(todo.id ?? createId()),
            title: String(todo.title ?? ""),
            completed: Boolean(todo.completed),
            createdAt: Number(todo.createdAt ?? now),
          } satisfies TodoItem;
        })
      : [];

    return {
      todos: filterFreshTodos(todos, now),
      lastClearedAt: (state as { lastClearedAt?: unknown }).lastClearedAt
        ? String((state as { lastClearedAt?: unknown }).lastClearedAt)
        : null,
    } satisfies TodoPersistedState;
  },
});

export const useTodoStore = create<TodoState>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,
      refreshDaily: () => {
        const prev = get();
        const now = Date.now();
        const fresh = filterFreshTodos(prev.todos, now);

        if (fresh.length === prev.todos.length) {
          return;
        }

        set({
          todos: fresh,
          lastClearedAt: new Date(now).toISOString(),
        });
      },
      add: (title) => {
        const clean = trimTitle(title);
        if (!clean) return;

        get().refreshDaily();
        set((prev) => ({
          todos: [
            ...prev.todos,
            {
              id: createId(),
              title: clean,
              completed: false,
              createdAt: Date.now(),
            },
          ],
          lastClearedAt: new Date().toISOString(),
        }));
      },
      toggle: (id) => {
        get().refreshDaily();
        set((prev) => ({
          todos: prev.todos.map((todo) =>
            todo.id === id ? { ...todo, completed: !todo.completed } : todo,
          ),
        }));
      },
      remove: (id) => {
        get().refreshDaily();
        set((prev) => ({
          todos: prev.todos.filter((todo) => todo.id !== id),
        }));
      },
      clearCompleted: () => {
        get().refreshDaily();
        set((prev) => ({
          todos: prev.todos.filter((todo) => !todo.completed),
          lastClearedAt: new Date().toISOString(),
        }));
      },
      clearAll: () =>
        set({
          todos: [],
          lastClearedAt: new Date().toISOString(),
        }),
    }),
    {
      name: storageKey("todos"),
      version: 2,
      storage: createJSONStorage(getStateStorage),
      partialize: (state) => ({ todos: state.todos, lastClearedAt: state.lastClearedAt }),
      migrate,
    },
  ),
);

function runTodoDailyRefresh() {
  const { refreshDaily } = useTodoStore.getState();
  refreshDaily();
}

if (typeof window !== "undefined") {
  const persistApi = useTodoStore.persist;
  if (persistApi?.hasHydrated?.()) {
    runTodoDailyRefresh();
  } else {
    persistApi?.onFinishHydration?.(() => {
      runTodoDailyRefresh();
    });
  }
}

export const todoSelectors = {
  todos: (state: TodoState) => state.todos,
  completed: (state: TodoState) => state.todos.filter((todo) => todo.completed),
  pending: (state: TodoState) => state.todos.filter((todo) => !todo.completed),
  hasCompleted: (state: TodoState) => state.todos.some((todo) => todo.completed),
};
