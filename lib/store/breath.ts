import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { createPersistMigrate, getStateStorage, storageKey } from "@/lib/storage";
import { getBreathPattern, type BreathPhaseKey } from "@/lib/patterns";
import type { SessionLength } from "@/lib/breath-engine";

export type BreathPhase = BreathPhaseKey | "idle";

interface BreathPersistedState {
  patternId: string;
  durationMinutes: SessionLength;
  word: string;
  proUnlocked: boolean;
  totalMsToday: number;
  lastTotalResetAt: string | null;
}

interface BreathSessionState {
  phase: BreathPhase;
  cycle: number;
  elapsedMs: number;
  isPlaying: boolean;
  lastSyncedElapsedMs: number;
}

interface BreathActions {
  setPattern: (patternId: string) => void;
  setDuration: (minutes: SessionLength) => void;
  setWord: (word: string) => void;
  unlockPro: () => void;
  start: () => void;
  pause: () => void;
  resetSession: () => void;
  refreshDailyTotals: () => void;
  syncFromEngine: (data: { phase: BreathPhase; cycle: number; elapsedMs: number }) => void;
}

export type BreathState = BreathPersistedState & BreathSessionState & BreathActions;

const INITIAL_PERSISTED_STATE: BreathPersistedState = {
  patternId: "box",
  durationMinutes: 3,
  word: "Calm",
  proUnlocked: false,
  totalMsToday: 0,
  lastTotalResetAt: null,
};

const INITIAL_SESSION_STATE: BreathSessionState = {
  phase: "idle",
  cycle: 0,
  elapsedMs: 0,
  isPlaying: false,
  lastSyncedElapsedMs: 0,
};

const migrations = createPersistMigrate<BreathPersistedState>(INITIAL_PERSISTED_STATE, {
  1: (state) => ({
    patternId: state.patternId ?? INITIAL_PERSISTED_STATE.patternId,
    durationMinutes: (state.durationMinutes as SessionLength) ?? INITIAL_PERSISTED_STATE.durationMinutes,
    word: state.word ? state.word.slice(0, 12) : INITIAL_PERSISTED_STATE.word,
    proUnlocked: Boolean(state.proUnlocked),
    totalMsToday: 0,
    lastTotalResetAt: null,
  }),
  2: (state) => ({
    patternId: state.patternId ?? INITIAL_PERSISTED_STATE.patternId,
    durationMinutes: (state.durationMinutes as SessionLength) ?? INITIAL_PERSISTED_STATE.durationMinutes,
    word: state.word ? state.word.slice(0, 12) : INITIAL_PERSISTED_STATE.word,
    proUnlocked: Boolean(state.proUnlocked),
    totalMsToday: typeof state.totalMsToday === "number" ? state.totalMsToday : 0,
    lastTotalResetAt: state.lastTotalResetAt ?? null,
  }),
});

function clampWord(value: string): string {
  return value.slice(0, 12) || INITIAL_PERSISTED_STATE.word;
}

function isSameDay(target: Date | null, reference: Date): boolean {
  if (!target) return false;
  return (
    target.getFullYear() === reference.getFullYear() &&
    target.getMonth() === reference.getMonth() &&
    target.getDate() === reference.getDate()
  );
}

export const useBreathStore = create<BreathState>()(
  persist(
    (set, get) => ({
      ...INITIAL_PERSISTED_STATE,
      ...INITIAL_SESSION_STATE,
      setPattern: (patternId) => {
        const pattern = getBreathPattern(patternId);
        set({ patternId: pattern.id });
      },
      setDuration: (minutes) => {
        const { proUnlocked } = get();
        if (minutes > 3 && !proUnlocked) return;
        set({ durationMinutes: minutes });
      },
      setWord: (word) => set({ word: clampWord(word.trim()) }),
      unlockPro: () => set({ proUnlocked: true }),
      start: () => set({ isPlaying: true }),
      pause: () => set({ isPlaying: false }),
      resetSession: () =>
        set(({ patternId, durationMinutes, proUnlocked, totalMsToday, lastTotalResetAt, word }) => ({
          ...INITIAL_SESSION_STATE,
          patternId,
          durationMinutes,
          proUnlocked,
          totalMsToday,
          lastTotalResetAt,
          word,
        })),
      refreshDailyTotals: () => {
        const prev = get();
        const now = new Date();
        const lastReset = prev.lastTotalResetAt ? new Date(prev.lastTotalResetAt) : null;

        if (isSameDay(lastReset, now)) {
          return;
        }
        set({
          totalMsToday: 0,
          lastTotalResetAt: now.toISOString(),
          lastSyncedElapsedMs: prev.isPlaying ? prev.elapsedMs : 0,
        });
      },
      syncFromEngine: ({ phase, cycle, elapsedMs }) =>
        set((prev) => {
          const now = new Date();
          const lastReset = prev.lastTotalResetAt ? new Date(prev.lastTotalResetAt) : null;
          const sameDay = isSameDay(lastReset, now);

          let totalMsToday = sameDay ? prev.totalMsToday : 0;
          let lastSyncedElapsedMs = sameDay ? prev.lastSyncedElapsedMs : 0;

          let delta = elapsedMs - lastSyncedElapsedMs;
          if (delta < 0 || !Number.isFinite(delta)) {
            delta = Math.max(0, elapsedMs);
          }

          totalMsToday += delta;

          return {
            phase,
            cycle,
            elapsedMs,
            totalMsToday,
            lastSyncedElapsedMs: elapsedMs,
            lastTotalResetAt: now.toISOString(),
          } satisfies Partial<BreathState>;
        }),
    }),
    {
      name: storageKey("breath"),
      version: 2,
      storage: createJSONStorage(getStateStorage),
      partialize: ({ patternId, durationMinutes, word, proUnlocked, totalMsToday, lastTotalResetAt }) => ({
        patternId,
        durationMinutes,
        word,
        proUnlocked,
        totalMsToday,
        lastTotalResetAt,
      }),
      migrate: migrations,
    },
  ),
);

function runBreathDailyRefresh() {
  const { refreshDailyTotals } = useBreathStore.getState();
  refreshDailyTotals();
}

if (typeof window !== "undefined") {
  const persistApi = useBreathStore.persist;
  if (persistApi?.hasHydrated?.()) {
    runBreathDailyRefresh();
  } else {
    persistApi?.onFinishHydration?.(() => {
      runBreathDailyRefresh();
    });
  }
}

export const breathSelectors = {
  phase: (state: BreathState) => state.phase,
  cycle: (state: BreathState) => state.cycle,
  elapsedMs: (state: BreathState) => state.elapsedMs,
  isPlaying: (state: BreathState) => state.isPlaying,
  word: (state: BreathState) => state.word,
  patternId: (state: BreathState) => state.patternId,
  durationMinutes: (state: BreathState) => state.durationMinutes,
  proUnlocked: (state: BreathState) => state.proUnlocked,
  totalMsToday: (state: BreathState) => state.totalMsToday,
};
