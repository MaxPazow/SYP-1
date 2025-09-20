import { getBreathPattern, type BreathPattern, type BreathPhaseKey } from "@/lib/patterns";

export const SUPPORTED_SESSION_LENGTHS = [1, 3, 5, 10] as const;
export type SessionLength = (typeof SUPPORTED_SESSION_LENGTHS)[number];

export interface BreathTimelineSegment {
  phase: BreathPhaseKey;
  durationMs: number;
  startMs: number;
  endMs: number;
  cycle: number; // 1-based
}

export interface BreathTimeline {
  pattern: BreathPattern;
  totalDurationMs: number;
  segments: BreathTimelineSegment[];
}

export interface TimelineSummary {
  cycles: number;
  timeline: BreathTimeline;
}

const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;

function normalizePhases(pattern: BreathPattern): Array<{
  phase: BreathPhaseKey;
  seconds: number;
}> {
  const { inhale, hold1, exhale, hold2 } = pattern.phases;
  const entries: Array<{ phase: BreathPhaseKey; seconds: number }> = [
    { phase: "inhale", seconds: inhale },
    { phase: "exhale", seconds: exhale },
  ];

  if (typeof hold1 === "number" && hold1 > 0) {
    entries.splice(1, 0, { phase: "hold1", seconds: hold1 });
  }

  if (typeof hold2 === "number" && hold2 > 0) {
    entries.push({ phase: "hold2", seconds: hold2 });
  }

  return entries.filter((entry) => entry.seconds > 0);
}

export function getCycleDurationMs(pattern: BreathPattern): number {
  return normalizePhases(pattern).reduce((total, entry) => total + entry.seconds * MS_PER_SECOND, 0);
}

export function createBreathTimeline(patternId: string, minutes: SessionLength): TimelineSummary {
  const pattern = getBreathPattern(patternId);
  const totalDurationMs = minutes * SECONDS_PER_MINUTE * MS_PER_SECOND;
  const phases = normalizePhases(pattern);
  const cycleDuration = getCycleDurationMs(pattern);

  if (cycleDuration === 0) {
    return {
      cycles: 0,
      timeline: {
        pattern,
        totalDurationMs,
        segments: [],
      },
    };
  }

  const segments: BreathTimelineSegment[] = [];
  let elapsed = 0;
  let cycle = 1;

  while (elapsed < totalDurationMs - 1) {
    for (const entry of phases) {
      const startMs = elapsed;
      const phaseDurationMs = entry.seconds * MS_PER_SECOND;
      const endMs = Math.min(startMs + phaseDurationMs, totalDurationMs);

      segments.push({
        phase: entry.phase,
        durationMs: phaseDurationMs,
        startMs,
        endMs,
        cycle,
      });

      elapsed = endMs;
      if (elapsed >= totalDurationMs - 1) {
        break;
      }
    }
    cycle += 1;
  }

  const cycles = Math.max(segments.at(-1)?.cycle ?? 0, Math.ceil(totalDurationMs / cycleDuration));

  return {
    cycles,
    timeline: {
      pattern,
      totalDurationMs,
      segments,
    },
  };
}

export function getSegmentAtElapsed(segments: BreathTimelineSegment[], elapsedMs: number): BreathTimelineSegment | null {
  if (segments.length === 0) return null;
  const clamped = Math.max(0, Math.min(elapsedMs, segments[segments.length - 1].endMs));
  return segments.find((segment) => clamped >= segment.startMs && clamped <= segment.endMs) ?? segments[segments.length - 1];
}

export function getProgressThroughSegment(segment: BreathTimelineSegment | null, elapsedMs: number): number {
  if (!segment) return 0;
  const clamped = Math.max(segment.startMs, Math.min(elapsedMs, segment.endMs));
  const span = segment.endMs - segment.startMs || segment.durationMs;
  if (span <= 0) return 0;
  return (clamped - segment.startMs) / span;
}

export function getElapsedRatio(timeline: BreathTimeline, elapsedMs: number): number {
  if (timeline.totalDurationMs <= 0) return 0;
  const clamped = Math.max(0, Math.min(elapsedMs, timeline.totalDurationMs));
  return clamped / timeline.totalDurationMs;
}
