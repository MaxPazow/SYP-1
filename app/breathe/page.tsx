"use client";

import { useEffect, useMemo, useRef } from "react";

import { BreathAnimation } from "@/components/BreathAnimation";
import { BreathControls } from "@/components/BreathControls";
import { WordFocus } from "@/components/WordFocus";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  SUPPORTED_SESSION_LENGTHS,
  createBreathTimeline,
  getElapsedRatio,
  getProgressThroughSegment,
  getSegmentAtElapsed,
} from "@/lib/breath-engine";
import type { SessionLength } from "@/lib/breath-engine";
import { listBreathPatterns } from "@/lib/patterns";
import {
  breathSelectors,
  useBreathStore,
} from "@/lib/store/breath";
import { preferenceSelectors, usePreferencesStore } from "@/lib/store/preferences";

const WORD_PRESETS = ["Calm", "Soft", "Light", "Peace", "Clear"] as const;

export default function BreathePage() {
  const patternId = useBreathStore(breathSelectors.patternId);
  const durationMinutes = useBreathStore(breathSelectors.durationMinutes);
  const word = useBreathStore(breathSelectors.word);
  const phase = useBreathStore(breathSelectors.phase);
  const isPlaying = useBreathStore(breathSelectors.isPlaying);
  const elapsedMs = useBreathStore(breathSelectors.elapsedMs);
  const cycle = useBreathStore(breathSelectors.cycle);
  const proUnlocked = useBreathStore(breathSelectors.proUnlocked);

  const setPattern = useBreathStore((state) => state.setPattern);
  const setDuration = useBreathStore((state) => state.setDuration);
  const setWord = useBreathStore((state) => state.setWord);
  const unlockPro = useBreathStore((state) => state.unlockPro);
  const start = useBreathStore((state) => state.start);
  const pause = useBreathStore((state) => state.pause);
  const resetSession = useBreathStore((state) => state.resetSession);
  const syncFromEngine = useBreathStore((state) => state.syncFromEngine);
  const hapticsEnabled = usePreferencesStore(preferenceSelectors.hapticsEnabled);

  const patternOptions = useMemo(() => listBreathPatterns(), []);
  const selectedPattern = patternOptions.find((item) => item.id === patternId) ?? patternOptions[0];

  const { timeline } = useMemo(() => createBreathTimeline(selectedPattern.id, durationMinutes), [selectedPattern.id, durationMinutes]);
  const currentSegment = useMemo(() => getSegmentAtElapsed(timeline.segments, elapsedMs), [timeline, elapsedMs]);
  const phaseProgress = getProgressThroughSegment(currentSegment, elapsedMs);
  const overallProgress = getElapsedRatio(timeline, elapsedMs);

  const phaseLabel = phase === "idle" ? "Ready" : phase.startsWith("hold") ? "Hold" : phase;
  const phaseSummary = useMemo(() => {
    if (!selectedPattern) return "";
    const parts = [`Inhale ${selectedPattern.phases.inhale}s`];
    if (selectedPattern.phases.hold1) {
      parts.push(`Hold ${selectedPattern.phases.hold1}s`);
    }
    parts.push(`Exhale ${selectedPattern.phases.exhale}s`);
    if (selectedPattern.phases.hold2) {
      parts.push(`Hold ${selectedPattern.phases.hold2}s`);
    }
    return parts.join(" • ");
  }, [selectedPattern]);

  const appliedPresetRef = useRef<string | null>(null);

  useEffect(() => {
    if (appliedPresetRef.current) return;
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const patternParam = params.get("pattern");
    const wordParam = params.get("word");
    const durationParam = params.get("duration");
    const autoplayParam = params.get("autoplay");

    if (!patternParam && !wordParam && !durationParam && !autoplayParam) {
      appliedPresetRef.current = "";
      return;
    }

    let didUpdate = false;

    if (patternParam && patternParam !== patternId) {
      setPattern(patternParam);
      didUpdate = true;
    }

    if (wordParam && wordParam !== word) {
      setWord(wordParam);
      didUpdate = true;
    }

    if (durationParam) {
      const parsed = Number.parseInt(durationParam, 10);
      if (!Number.isNaN(parsed) && SUPPORTED_SESSION_LENGTHS.includes(parsed as SessionLength) && parsed !== durationMinutes) {
        setDuration(parsed as SessionLength);
        didUpdate = true;
      }
    }

    if (didUpdate) {
      resetSession();
      syncFromEngine({ phase: "idle", cycle: 0, elapsedMs: 0 });
    }

    const shouldAutoplay = autoplayParam === "1" || autoplayParam === "true";
    if (shouldAutoplay) {
      start();
    }

    appliedPresetRef.current = `${patternParam ?? ""}|${wordParam ?? ""}|${durationParam ?? ""}|${autoplayParam ?? ""}`;
  }, [patternId, word, durationMinutes, setPattern, setWord, setDuration, resetSession, syncFromEngine, start]);

  useEffect(() => {
    if (!isPlaying) return;
    if (typeof window === "undefined") return;

    let animationFrame = 0;
    const startTime = performance.now() - elapsedMs;

    const step = (now: number) => {
      const elapsed = Math.min(now - startTime, timeline.totalDurationMs);
      const segment = getSegmentAtElapsed(timeline.segments, elapsed);
      const nextPhase = (segment?.phase ?? "idle") as typeof phase;
      const nextCycle = segment?.cycle ?? 0;

      syncFromEngine({ phase: nextPhase, cycle: nextCycle, elapsedMs: elapsed });

      if (elapsed >= timeline.totalDurationMs) {
        pause();
        return;
      }

      animationFrame = window.requestAnimationFrame(step);
    };

    animationFrame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animationFrame);
  }, [isPlaying, timeline, syncFromEngine, pause, elapsedMs]);

  useEffect(() => {
    if (!hapticsEnabled) return;
    if (typeof window === "undefined") return;
    if (!("vibrate" in navigator)) return;
    if (!isPlaying) return;

    const intensity = phase === "inhale" ? 25 : phase === "exhale" ? 15 : 5;
    navigator.vibrate?.(intensity);
  }, [phase, isPlaying, hapticsEnabled]);

  const handleToggle = () => {
    if (isPlaying) {
      pause();
    } else {
      if (elapsedMs >= timeline.totalDurationMs) {
        resetSession();
      }
      const fallbackCycle = cycle || 1;
      syncFromEngine({ phase: currentSegment?.phase ?? "inhale", cycle: currentSegment?.cycle ?? fallbackCycle, elapsedMs });
      start();
    }
  };

  const handleReset = () => {
    resetSession();
    syncFromEngine({ phase: "idle", cycle: 0, elapsedMs: 0 });
  };

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Steady breathing, anchored by a single word.</h1>
        <p className="max-w-2xl text-muted-foreground">
          Choose a focus word, pick your rhythm, and let the animation guide each inhale, hold, and
          exhale. Spacebar toggles play/pause so you can stay present.
        </p>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)]">
        <Card className="relative overflow-hidden">
          <CardHeader className="flex flex-col gap-4 pb-0">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <div>Pattern: {selectedPattern?.name}</div>
              <div>{(elapsedMs / 1000).toFixed(1)}s elapsed</div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 lg:grid-cols-2 lg:items-center">
            <div className="flex flex-col items-center gap-6">
              <BreathAnimation
                phase={phase}
                phaseProgress={phaseProgress}
                overallProgress={overallProgress}
                cycle={cycle || 1}
                cue={selectedPattern?.cue}
              />
              <WordFocus
                word={word}
                phase={phase}
                phaseProgress={phaseProgress}
                overallProgress={overallProgress}
              />
              <BreathControls isPlaying={isPlaying} onTogglePlay={handleToggle} onReset={handleReset} />
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="focus-word">
                  Focus word
                </label>
                <Input
                  id="focus-word"
                  value={word}
                  maxLength={12}
                  onChange={(event) => setWord(event.target.value)}
                  aria-describedby="word-helper"
                />
                <p id="word-helper" className="text-xs text-muted-foreground">
                  Up to 12 characters. Presets:
                </p>
                <div className="flex flex-wrap gap-2">
                  {WORD_PRESETS.map((preset) => (
                    <Button
                      key={preset}
                      type="button"
                      variant={preset === word ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => setWord(preset)}
                    >
                      {preset}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium">Duration</p>
                <div className="flex flex-wrap gap-2">
                  {SUPPORTED_SESSION_LENGTHS.map((minutes) => {
                    const isSelected = minutes === durationMinutes;
                    const isLocked = !proUnlocked && minutes > 3;

                    return (
                      <Button
                        key={minutes}
                        type="button"
                        variant={isSelected ? "secondary" : "outline"}
                        size="sm"
                        onClick={() => {
                          if (isLocked) return;
                          setDuration(minutes);
                          resetSession();
                          syncFromEngine({ phase: "idle", cycle: 0, elapsedMs: 0 });
                        }}
                        disabled={isLocked}
                      >
                        {minutes} min {isLocked ? "(Pro)" : ""}
                      </Button>
                    );
                  })}
                </div>
                {!proUnlocked && (
                  <Button type="button" variant="link" className="px-0" onClick={unlockPro}>
                    Unlock Pro durations (dev toggle)
                  </Button>
                )}
              </div>

              <div className="space-y-2 text-sm text-muted-foreground">
                <p>Cycle #{cycle || 1}</p>
                <p>Phase: {phaseLabel}</p>
                <p>Progress: {(overallProgress * 100).toFixed(0)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Choose your rhythm</CardTitle>
            <CardDescription>Pick the cadence that meets your moment; alternate nostril adds gentle cues.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="pattern-select" className="text-sm font-medium">
                Pattern
              </label>
              <select
                id="pattern-select"
                value={selectedPattern?.id}
                onChange={(event) => {
                  setPattern(event.target.value);
                  resetSession();
                  syncFromEngine({ phase: "idle", cycle: 0, elapsedMs: 0 });
                }}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {patternOptions.map((pattern) => (
                  <option key={pattern.id} value={pattern.id}>
                    {pattern.name}
                  </option>
                ))}
              </select>
            </div>
            {selectedPattern?.description ? (
              <p className="text-sm text-muted-foreground">{selectedPattern.description}</p>
            ) : null}
            <div className="rounded-lg border border-dashed border-border/60 bg-muted/20 p-3 text-xs text-muted-foreground">
              <p>{phaseSummary}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
