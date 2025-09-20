"use client";

import { cn } from "@/lib/utils";

interface TodoItemProps {
  id: string;
  title: string;
  completed?: boolean;
  onToggle?: (id: string) => void;
}

export function TodoItem({ id, title, completed = false, onToggle }: TodoItemProps) {
  return (
    <label
      className={cn(
        "group flex w-full items-center gap-3 rounded-lg border border-transparent px-3 py-2 text-sm transition",
        completed ? "opacity-70" : "hover:border-border hover:bg-muted/60",
      )}
    >
      <input
        type="checkbox"
        checked={completed}
        onChange={() => onToggle?.(id)}
        className="h-4 w-4 rounded border-border accent-primary"
        aria-checked={completed}
      />
      <span className={cn("flex-1", completed && "line-through")}>{title}</span>
    </label>
  );
}
