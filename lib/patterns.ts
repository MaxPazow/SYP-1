export type BreathPhaseKey = "inhale" | "hold1" | "exhale" | "hold2";

export interface BreathPatternPhases {
  inhale: number;
  hold1?: number;
  exhale: number;
  hold2?: number;
}

export type BreathPatternCue = "alternate-nostril";

export interface BreathPattern {
  id: string;
  name: string;
  description?: string;
  phases: BreathPatternPhases;
  cue?: BreathPatternCue;
}

export const BREATH_PATTERNS: BreathPattern[] = [
  {
    id: "box",
    name: "Box Breath",
    description: "Four balanced phases calm the nervous system.",
    phases: {
      inhale: 4,
      hold1: 4,
      exhale: 4,
      hold2: 4,
    },
  },
  {
    id: "coherent",
    name: "Coherent Breath",
    description: "Smooth 5-second inhale/exhale for heart-brain coherence.",
    phases: {
      inhale: 5,
      exhale: 5,
    },
  },
  {
    id: "triangle",
    name: "Triangle Breath",
    description: "Equal inhale/hold with elongated exhale to ground your focus.",
    phases: {
      inhale: 4,
      hold1: 4,
      exhale: 6,
    },
  },
  {
    id: "478",
    name: "4-7-8 Breath",
    description: "Inhale, hold, and exhale cadence popularized for deep relaxation.",
    phases: {
      inhale: 4,
      hold1: 7,
      exhale: 8,
    },
  },
  {
    id: "alternate-nostril",
    name: "Alternate Nostril",
    description: "Gentle left/right alternation to balance energy flow.",
    phases: {
      inhale: 4,
      exhale: 4,
    },
    cue: "alternate-nostril",
  },
];

export function getBreathPattern(id: string): BreathPattern {
  return BREATH_PATTERNS.find((pattern) => pattern.id === id) ?? BREATH_PATTERNS[0];
}

export function listBreathPatterns(): BreathPattern[] {
  return BREATH_PATTERNS;
}
