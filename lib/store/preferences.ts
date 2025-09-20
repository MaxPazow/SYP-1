import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { getStateStorage, storageKey } from "@/lib/storage";

interface PreferencesState {
  motionReduced: boolean;
  hapticsEnabled: boolean;
  soundsEnabled: boolean;
  setMotionReduced: (value: boolean) => void;
  setHapticsEnabled: (value: boolean) => void;
  setSoundsEnabled: (value: boolean) => void;
  toggleMotionReduced: () => void;
  toggleHaptics: () => void;
  toggleSounds: () => void;
}

const INITIAL_STATE: PreferencesState = {
  motionReduced: false,
  hapticsEnabled: false,
  soundsEnabled: false,
  setMotionReduced: () => undefined,
  setHapticsEnabled: () => undefined,
  setSoundsEnabled: () => undefined,
  toggleMotionReduced: () => undefined,
  toggleHaptics: () => undefined,
  toggleSounds: () => undefined,
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,
      setMotionReduced: (value) => set({ motionReduced: value }),
      setHapticsEnabled: (value) => set({ hapticsEnabled: value }),
      setSoundsEnabled: (value) => set({ soundsEnabled: value }),
      toggleMotionReduced: () => set((state) => ({ motionReduced: !state.motionReduced })),
      toggleHaptics: () => set((state) => ({ hapticsEnabled: !state.hapticsEnabled })),
      toggleSounds: () => set((state) => ({ soundsEnabled: !state.soundsEnabled })),
    }),
    {
      name: storageKey("preferences"),
      version: 1,
      storage: createJSONStorage(getStateStorage),
      partialize: ({ motionReduced, hapticsEnabled, soundsEnabled }) => ({
        motionReduced,
        hapticsEnabled,
        soundsEnabled,
      }),
    },
  ),
);

export const preferenceSelectors = {
  motionReduced: (state: PreferencesState) => state.motionReduced,
  hapticsEnabled: (state: PreferencesState) => state.hapticsEnabled,
  soundsEnabled: (state: PreferencesState) => state.soundsEnabled,
};
