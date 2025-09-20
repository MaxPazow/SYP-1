import { Check } from "lucide-react";

interface AnchorChipProps {
  label: string;
  doneToday: boolean;
  streak: number;
  onToggle?: () => void;
}

export function AnchorChip({ label, doneToday, streak, onToggle }: AnchorChipProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={doneToday}
      aria-label={`${label} anchor ${doneToday ? "completed" : "pending"} today`}
      className={`group relative flex min-w-[140px] cursor-pointer items-center justify-between rounded-full border px-4 py-2 text-left text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
        doneToday
          ? "border-primary/60 bg-primary/15 text-foreground"
          : "border-border bg-background text-muted-foreground hover:text-foreground"
      }`}
    >
      <span className="flex items-center gap-2">
        <span
          aria-hidden
          className={`flex h-5 w-5 items-center justify-center rounded-full border transition ${
            doneToday ? "border-transparent bg-primary text-primary-foreground" : "border-muted"
          }`}
        >
          {doneToday ? <Check className="h-3.5 w-3.5" /> : null}
        </span>
        {label}
      </span>
      <span className="text-xs font-semibold text-muted-foreground group-hover:text-foreground">
        {streak}d
      </span>
    </button>
  );
}
