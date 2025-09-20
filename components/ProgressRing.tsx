interface ProgressRingProps {
  progress: number; // 0-1 range
}

export function ProgressRing({ progress }: ProgressRingProps) {
  const clamped = Math.min(Math.max(progress, 0), 1);
  const circumference = 2 * Math.PI * 45;
  const offset = circumference - clamped * circumference;

  return (
    <svg width="100" height="100" viewBox="0 0 100 100">
      <circle
        cx="50"
        cy="50"
        r="45"
        stroke="var(--ink)"
        strokeWidth="10"
        fill="transparent"
        opacity={0.15}
      />
      <circle
        cx="50"
        cy="50"
        r="45"
        stroke="url(#progressGradient)"
        strokeWidth="10"
        fill="transparent"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="progressGradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0fb5ba" />
          <stop offset="100%" stopColor="#a0c4ff" />
        </linearGradient>
      </defs>
    </svg>
  );
}
