import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { createPersistMigrate, getStateStorage, storageKey } from "@/lib/storage";

export interface Anchor {
  id: string;
  label: string;
  doneToday: boolean;
  streak: number;
  lastCompletedAt: string | null;
}

interface AnchorPersistedState {
  anchors: Anchor[];
  lastResetAt: string | null;
}

interface AnchorState extends AnchorPersistedState {
  toggleToday: (id: string) => void;
  refreshDailyState: () => void;
  addAnchor: (label: string) => void;
  removeAnchor: (id: string) => void;
}

interface AnchorTemplate {
  id: string;
  label: string;
}

const DEFAULT_ANCHORS: AnchorTemplate[] = [
  { id: "eat-clean", label: "Eat clean" },
  { id: "move-body", label: "Move body" },
  { id: "meditate", label: "Meditate" },
  { id: "breathe", label: "Breathe" },
  { id: "light-bubble", label: "Light bubble" },
  { id: "hum", label: "Hum" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return Math.random().toString(36).slice(2, 10);
}

function createAnchor(template: AnchorTemplate | { id: string; label: string }): Anchor {
  return {
    id: template.id,
    label: template.label,
    doneToday: false,
    streak: 0,
    lastCompletedAt: null,
  };
}

function isSameDay(a: Date | null, b: Date) {
  if (!a) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function daysBetween(from: Date, to: Date): number {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end.getTime() - start.getTime()) / DAY_MS);
}

function ensureDefaultAnchors(current: Anchor[]): Anchor[] {
  const map = new Map(current.map((anchor) => [anchor.id, anchor] as const));

  const ordered: Anchor[] = [];
  for (const template of DEFAULT_ANCHORS) {
    const existing = map.get(template.id);
    if (existing) {
      ordered.push({ ...existing, label: template.label });
      map.delete(template.id);
    } else {
      ordered.push(createAnchor(template));
    }
  }

  for (const anchor of map.values()) {
    ordered.push(anchor);
  }

  return ordered;
}

const INITIAL_STATE: AnchorPersistedState = {
  anchors: DEFAULT_ANCHORS.map(createAnchor),
  lastResetAt: null,
};

const migrate = createPersistMigrate<AnchorPersistedState>(INITIAL_STATE, {
  2: (state) => {
    const rawAnchors = Array.isArray((state as { anchors?: unknown }).anchors)
      ? ((state as { anchors?: unknown }).anchors as Array<Record<string, unknown>>)
      : [];

    const converted = rawAnchors.map((anchor) => {
      if ("doneToday" in anchor) {
        return {
          id: String(anchor.id ?? createId()),
          label: String(anchor.label ?? ""),
          doneToday: Boolean(anchor.doneToday),
          streak: Number(anchor.streak ?? 0),
          lastCompletedAt: anchor.lastCompletedAt ? String(anchor.lastCompletedAt) : null,
        } satisfies Anchor;
      }

      return {
        id: String(anchor.id ?? createId()),
        label: String(anchor.label ?? ""),
        doneToday: Boolean(anchor.active),
        streak: 0,
        lastCompletedAt: null,
      } satisfies Anchor;
    });

    return {
      anchors: ensureDefaultAnchors(converted),
      lastResetAt: (state as { lastResetAt?: unknown }).lastResetAt ? String((state as { lastResetAt?: unknown }).lastResetAt) : null,
    } satisfies AnchorPersistedState;
  },
});

export const useAnchorStore = create<AnchorState>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,
      toggleToday: (id) =>
        set((prev) => {
          const now = new Date();

          const anchors = ensureDefaultAnchors(prev.anchors).map((anchor) => {
            if (anchor.id !== id) {
              return anchor;
            }

            if (anchor.doneToday) {
              return {
                ...anchor,
                doneToday: false,
                streak: Math.max(0, anchor.streak - 1),
                lastCompletedAt: null,
              };
            }

            const lastCompleted = anchor.lastCompletedAt ? new Date(anchor.lastCompletedAt) : null;
            let nextStreak = anchor.streak;

            if (!lastCompleted) {
              nextStreak = 1;
            } else if (isSameDay(lastCompleted, now)) {
              nextStreak = anchor.streak;
            } else if (daysBetween(lastCompleted, now) === 1) {
              nextStreak = anchor.streak + 1;
            } else {
              nextStreak = 1;
            }

            return {
              ...anchor,
              doneToday: true,
              streak: nextStreak,
              lastCompletedAt: now.toISOString(),
            };
          });

          return {
            anchors,
            lastResetAt: now.toISOString(),
          } satisfies Partial<AnchorState>;
        }),
      refreshDailyState: () => {
        const prev = get();
        const now = new Date();
        const lastReset = prev.lastResetAt ? new Date(prev.lastResetAt) : null;
        const sameDay = isSameDay(lastReset, now);

        let changed = false;

        const anchors = ensureDefaultAnchors(prev.anchors).map((anchor) => {
          const next = { ...anchor };

          if (!anchor.lastCompletedAt) {
            next.doneToday = false;
          } else {
            const lastCompleted = new Date(anchor.lastCompletedAt);

            if (isSameDay(lastCompleted, now)) {
              next.doneToday = true;
            } else {
              const diff = daysBetween(lastCompleted, now);
              next.doneToday = false;
              next.streak = diff === 1 ? anchor.streak : 0;
            }
          }

          if (next.doneToday !== anchor.doneToday || next.streak !== anchor.streak) {
            changed = true;
          }

          return next;
        });

        if (!changed && sameDay) {
          return;
        }

        set({
          anchors,
          lastResetAt: sameDay ? prev.lastResetAt : now.toISOString(),
        });
      },
      addAnchor: (label) =>
        set((prev) => ({
          anchors: [...ensureDefaultAnchors(prev.anchors), createAnchor({ id: createId(), label })],
          lastResetAt: prev.lastResetAt,
        })),
      removeAnchor: (id) =>
        set((prev) => ({
          anchors: ensureDefaultAnchors(prev.anchors).filter((anchor) => anchor.id !== id),
          lastResetAt: prev.lastResetAt,
        })),
    }),
    {
      name: storageKey("anchors"),
      version: 2,
      storage: createJSONStorage(getStateStorage),
      partialize: (state) => ({ anchors: state.anchors, lastResetAt: state.lastResetAt }),
      migrate,
    },
  ),
);

function runAnchorDailyRefresh() {
  const { refreshDailyState } = useAnchorStore.getState();
  refreshDailyState();
}

if (typeof window !== "undefined") {
  const persistApi = useAnchorStore.persist;
  if (persistApi?.hasHydrated?.()) {
    runAnchorDailyRefresh();
  } else {
    persistApi?.onFinishHydration?.(() => {
      runAnchorDailyRefresh();
    });
  }
}

export const anchorSelectors = {
  anchors: (state: AnchorState) => state.anchors,
  completedToday: (state: AnchorState) => state.anchors.filter((anchor) => anchor.doneToday),
  remainingToday: (state: AnchorState) => state.anchors.filter((anchor) => !anchor.doneToday),
  highestStreak: (state: AnchorState) => state.anchors.reduce((max, anchor) => Math.max(max, anchor.streak), 0),
};
