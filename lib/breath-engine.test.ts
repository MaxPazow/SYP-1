import { describe, expect, it } from "vitest";

import {
  SUPPORTED_SESSION_LENGTHS,
  createBreathTimeline,
  getCycleDurationMs,
  getElapsedRatio,
  getProgressThroughSegment,
  getSegmentAtElapsed,
} from "@/lib/breath-engine";
import { getBreathPattern } from "@/lib/patterns";

describe("breath engine", () => {
  it("computes cycle duration for known patterns", () => {
    const box = getBreathPattern("box");
    const coherent = getBreathPattern("coherent");
    const triangle = getBreathPattern("triangle");
    const fourSevenEight = getBreathPattern("478");
    const alternate = getBreathPattern("alternate-nostril");

    expect(getCycleDurationMs(box)).toBe(16_000);
    expect(getCycleDurationMs(coherent)).toBe(10_000);
    expect(getCycleDurationMs(triangle)).toBe(14_000);
    expect(getCycleDurationMs(fourSevenEight)).toBe(19_000);
    expect(getCycleDurationMs(alternate)).toBe(8_000);
  });

  it("builds timeline segments that cover requested duration", () => {
    const { timeline } = createBreathTimeline("box", 3);
    expect(timeline.totalDurationMs).toBe(3 * 60 * 1000);
    const last = timeline.segments.at(-1);
    expect(last?.endMs).toBe(timeline.totalDurationMs);
  });

  it("caps final segment when duration does not align to full cycle", () => {
    const { timeline } = createBreathTimeline("box", 1);
    const totalFromSegments = timeline.segments.reduce((sum, segment) => sum + (segment.endMs - segment.startMs), 0);
    expect(Math.round(totalFromSegments)).toBeCloseTo(timeline.totalDurationMs, 0);
  });

  it("returns the correct segment and progress for arbitrary elapsed time", () => {
    const { timeline } = createBreathTimeline("coherent", 1);
    const sampleElapsed = 23_450; // ~halfway through third inhale
    const segment = getSegmentAtElapsed(timeline.segments, sampleElapsed);
    const progress = getProgressThroughSegment(segment, sampleElapsed);

    expect(segment?.phase).toBe("inhale");
    expect(progress).toBeGreaterThan(0.4);
    expect(progress).toBeLessThan(0.8);
  });

  it("normalizes elapsed ratio between 0 and 1", () => {
    const { timeline } = createBreathTimeline("box", 5);
    expect(getElapsedRatio(timeline, 0)).toBe(0);
    expect(getElapsedRatio(timeline, timeline.totalDurationMs / 2)).toBeCloseTo(0.5, 2);
    expect(getElapsedRatio(timeline, timeline.totalDurationMs * 2)).toBe(1);
  });

  it("supports all defined session lengths", () => {
    for (const length of SUPPORTED_SESSION_LENGTHS) {
      const { timeline } = createBreathTimeline("coherent", length);
      expect(timeline.totalDurationMs).toBe(length * 60 * 1000);
      expect(timeline.segments.length).toBeGreaterThan(0);
    }
  });
});
