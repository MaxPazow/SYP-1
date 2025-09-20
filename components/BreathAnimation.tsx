"use client";

import { motion, useReducedMotion } from "framer-motion";

import type { BreathPatternCue } from "@/lib/patterns";
import type { BreathPhase } from "@/lib/store/breath";
import { preferenceSelectors, usePreferencesStore } from "@/lib/store/preferences";

const phaseVisuals: Record<BreathPhase, { scale: number; blur: number; opacity: number }> = {
  idle: { scale: 0.9, blur: 12, opacity: 0.45 },
  inhale: { scale: 1.1, blur: 24, opacity: 0.75 },
  hold1: { scale: 1.05, blur: 28, opacity: 0.7 },
  exhale: { scale: 0.85, blur: 32, opacity: 0.55 },
  hold2: { scale: 0.95, blur: 26, opacity: 0.65 },
};

interface BreathAnimationProps {
  phase: BreathPhase;
  phaseProgress: number;
  overallProgress: number;
  cycle: number;
  cue?: BreathPatternCue;
}

export function BreathAnimation({ phase, phaseProgress, overallProgress, cycle, cue }: BreathAnimationProps) {
  const systemPrefersReducedMotion = useReducedMotion();
  const motionReducedSetting = usePreferencesStore(preferenceSelectors.motionReduced);
  const shouldReduceMotion = systemPrefersReducedMotion || motionReducedSetting;
  const visuals = phaseVisuals[phase] ?? phaseVisuals.idle;
  const currentCycle = Math.max(1, cycle);
  const isAlternateCue = cue === "alternate-nostril";

  const isLeftActive = isAlternateCue
    ? currentCycle % 2 === 1
      ? phase === "inhale"
      : phase === "exhale"
    : false;
  const isRightActive = isAlternateCue
    ? currentCycle % 2 === 1
      ? phase === "exhale"
      : phase === "inhale"
    : false;

  const restingOpacity = 0.08;
  const activeOpacity = 0.4;

  if (shouldReduceMotion) {
    const opacity = 0.4 + overallProgress * 0.4;
    return (
      <div className="relative mx-auto h-52 w-52" aria-hidden>
        {isAlternateCue && (
          <div className="absolute inset-2 overflow-hidden rounded-full">
            <div
              className="absolute inset-y-0 left-0 w-1/2 bg-primary/30 mix-blend-screen"
              style={{ opacity: isLeftActive ? activeOpacity : restingOpacity }}
            />
            <div
              className="absolute inset-y-0 right-0 w-1/2 bg-secondary/30 mix-blend-screen"
              style={{ opacity: isRightActive ? activeOpacity : restingOpacity }}
            />
          </div>
        )}
        <div
          className="h-full w-full rounded-full bg-gradient-to-br from-primary/70 to-secondary/60"
          style={{ opacity }}
        />
      </div>
    );
  }

  return (
    <motion.div
      className="relative mx-auto flex h-56 w-56 items-center justify-center"
      aria-hidden
      initial={false}
      animate={{
        scale: visuals.scale,
      }}
      transition={{ duration: 0.8, ease: "easeInOut" }}
    >
      <motion.div
        className="absolute inset-0 rounded-full bg-gradient-to-br from-primary via-secondary to-white/60"
        style={{ filter: `blur(${visuals.blur}px)` }}
        initial={false}
        animate={{ opacity: visuals.opacity + phaseProgress * 0.2 }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
      />
      <div className="absolute inset-6 overflow-hidden rounded-full">
        {isAlternateCue && (
          <>
            <motion.div
              className="absolute inset-y-0 left-0 w-1/2 bg-primary/30 mix-blend-screen"
              initial={false}
              animate={{ opacity: isLeftActive ? activeOpacity : restingOpacity }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
            />
            <motion.div
              className="absolute inset-y-0 right-0 w-1/2 bg-secondary/35 mix-blend-screen"
              initial={false}
              animate={{ opacity: isRightActive ? activeOpacity : restingOpacity }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
            />
          </>
        )}
        <motion.div
          className="absolute inset-0 rounded-full bg-background/40 shadow-inner"
          initial={false}
          animate={{
            opacity: 0.4 + phaseProgress * 0.3,
            scale: 0.95 + phaseProgress * 0.05,
          }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
        />
      </div>
    </motion.div>
  );
}
