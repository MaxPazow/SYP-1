"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

interface BreathControlsProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  disabled?: boolean;
}

export function BreathControls({ isPlaying, onTogglePlay, onReset, disabled }: BreathControlsProps) {
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isTypingTarget = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;
      if (isTypingTarget) return;

      if (event.code === "Space" || event.key === " ") {
        event.preventDefault();
        onTogglePlay();
      }
    }

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onTogglePlay]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" onClick={onTogglePlay} disabled={disabled} size="lg">
        {isPlaying ? "Pause" : "Start"} (Space)
      </Button>
      <Button type="button" onClick={onReset} variant="outline" disabled={disabled && !isPlaying} size="lg">
        Reset
      </Button>
    </div>
  );
}
