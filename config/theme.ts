export const themeConfig = {
  tokens: {
    colors: {
      bg: { light: "#F7F8FB", dark: "#0B1020" },
      card: { light: "#FFFFFF", dark: "#111627" },
      ink: { light: "#0E1726", dark: "#E6ECFF" },
      accent: {
        gradient: {
          start: "#0FB5BA",
          end: "#A0C4FF",
        },
        highlight: "#C3B5FF",
        surface: "#F4EDE2",
      },
    },
    radii: {
      md: "16px",
      lg: "24px",
    },
    motion: {
      quick: "300ms",
      base: "450ms",
      slow: "600ms",
    },
  },
} as const;
