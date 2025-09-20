export interface TeachingPreset {
  patternId: string;
  word?: string;
}

export interface Teaching {
  id: string;
  title: string;
  body: string[];
  preset?: TeachingPreset;
}

export const teachings: Teaching[] = [
  {
    id: "light-bubble",
    title: "Light Bubble",
    body: [
      "Imagine a soft sphere around you, glowing with the gradient you choose. Inhale to brighten it, exhale to widen the buffer between you and the noise.",
      "This micro-practice reinforces your permission to stay in calm territory even when the day squeezes tight."
    ],
    preset: { patternId: "coherent", word: "Light" },
  },
  {
    id: "observer-interrupt",
    title: "Observer Interrupt",
    body: [
      "When a thought spiral begins, name it like a narrator: \"Ah, the story of rushing again.\" The slight distance breaks the autopilot.",
      "Pair it with a slow exhale before you re-enter the moment. Micro-pauses like this keep your agency intact."
    ],
    preset: { patternId: "triangle", word: "Soft" },
  },
  {
    id: "two-minute-reset",
    title: "Two-Minute Reset",
    body: [
      "Set a 120-second container. One minute to notice everything in your body, one minute to choose a single next move.",
      "Short resets keep momentum without letting stress be the planner."
    ],
    preset: { patternId: "box", word: "Calm" },
  },
  {
    id: "truth-over-narrative",
    title: "Truth > Narrative",
    body: [
      "Write the fact on one line, the story you're telling on the next. The visual separation helps you release the exaggeration.",
      "Keep the truth, release the narrative, return to what you can influence today."
    ],
    preset: { patternId: "478", word: "Clear" },
  },
  {
    id: "the-hum-cue",
    title: "The Hum Cue",
    body: [
      "Humming activates the parasympathetic system. Use a gentle hum on exhales to dissolve anxiety in seconds.",
      "Let your focus word ride the vibration so your mind and body sync on the same note."
    ],
    preset: { patternId: "alternate-nostril", word: "Hum" },
  },
];
