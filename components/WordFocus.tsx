"use client";

import { motion, useReducedMotion } from "framer-motion";

import type { BreathPhase } from "@/lib/store/breath";
import { ProgressRing } from "@/components/ProgressRing";
import { preferenceSelectors, usePreferencesStore } from "@/lib/store/preferences";

const phaseCopy: Record<BreathPhase, string> = {
  idle: "Get Ready",
  inhale: "Inhale",
  hold1: "Hold",
  exhale: "Exhale",
  hold2: "Hold",
};

const phaseVariants: Record<BreathPhase, { scale: number; shadow: string }> = {
  idle: { scale: 1, shadow: "0 0 0 rgba(15, 181, 186, 0.0)" },
  inhale: { scale: 1.12, shadow: "0 0 60px rgba(15, 181, 186, 0.35)" },
  hold1: { scale: 1.06, shadow: "0 0 50px rgba(160, 196, 255, 0.28)" },
  exhale: { scale: 0.94, shadow: "0 0 40px rgba(12, 23, 38, 0.35)" },
  hold2: { scale: 1.02, shadow: "0 0 45px rgba(195, 181, 255, 0.32)" },
};

interface WordFocusProps {
  word: string;
  phase: BreathPhase;
  phaseProgress: number;
  overallProgress: number;
}

export function WordFocus({ word, phase, phaseProgress, overallProgress }: WordFocusProps) {
  const systemPrefersReducedMotion = useReducedMotion();
  const motionReducedSetting = usePreferencesStore(preferenceSelectors.motionReduced);
  const shouldReduceMotion = systemPrefersReducedMotion || motionReducedSetting;
  const safeWord = word || "Calm";

  if (shouldReduceMotion) {
    return (
      <div className="relative flex flex-col items-center gap-6 text-center">
        <div className="relative h-32 w-32">
          <ProgressRing progress={overallProgress} />
          <div className="absolute inset-0 flex items-center justify-center text-3xl font-semibold">
            {safeWord}
          </div>
        </div>
        <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground" aria-live="polite">
          {phaseCopy[phase] ?? "Focus"}
        </p>
      </div>
    );
  }

  const { scale, shadow } = phaseVariants[phase] ?? phaseVariants.idle;

  return (
    <div className="relative flex flex-col items-center gap-6 text-center">
      <motion.div
        key={phase}
        initial={false}
        animate={{
          scale,
          textShadow: shadow,
          filter: `drop-shadow(0 25px 35px rgba(12, 23, 38, ${0.18 + phaseProgress * 0.2}))`,
        }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
        className="text-6xl font-semibold sm:text-7xl"
      >
        {safeWord}
      </motion.div>

      <motion.div
        className="h-2 w-40 overflow-hidden rounded-full bg-muted"
        initial={{ opacity: 0.6 }}
        animate={{ opacity: 0.9 }}
      >
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-primary to-secondary"
          initial={{ width: "0%" }}
          animate={{ width: `${Math.min(100, Math.max(0, phaseProgress * 100))}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </motion.div>

      <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground" aria-live="polite">
        {phaseCopy[phase] ?? "Focus"}
      </p>
    </div>
  );
}
