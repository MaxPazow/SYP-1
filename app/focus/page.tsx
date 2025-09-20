"use client";

import { FormEvent, useMemo, useState } from "react";

import { AnchorChip } from "@/components/AnchorChip";
import { TodoItem } from "@/components/TodoItem";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { anchorSelectors, useAnchorStore } from "@/lib/store/anchors";
import { todoSelectors, useTodoStore } from "@/lib/store/todos";

export default function FocusPage() {
  const anchors = useAnchorStore(anchorSelectors.anchors);
  const highestStreak = useAnchorStore(anchorSelectors.highestStreak);
  const toggleAnchor = useAnchorStore((state) => state.toggleToday);

  const todos = useTodoStore(todoSelectors.todos);
  const addTodo = useTodoStore((state) => state.add);
  const toggleTodo = useTodoStore((state) => state.toggle);
  const clearCompleted = useTodoStore((state) => state.clearCompleted);
  const clearAll = useTodoStore((state) => state.clearAll);

  const [todoInput, setTodoInput] = useState("");

  const pendingTodos = useMemo(() => todos.filter((todo) => !todo.completed), [todos]);
  const completedTodos = useMemo(() => todos.filter((todo) => todo.completed), [todos]);
  const hasCompleted = completedTodos.length > 0;
  const completedCount = completedTodos.length;
  const encouragement = useMemo(() => {
    if (highestStreak >= 5) {
      return "Beautiful consistency—your focus is paying off.";
    }
    if (highestStreak >= 3) {
      return "Nice streak! Keep showing up for yourself.";
    }
    return null;
  }, [highestStreak]);

  const handleAddTodo = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    addTodo(todoInput);
    setTodoInput("");
  };

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Align your focus with today&apos;s anchors.</h1>
        <p className="max-w-2xl text-muted-foreground">
          Check in with your grounding rituals and jot quick tasks to stay aligned. Everything resets
          daily so you can start fresh.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="space-y-3">
            <CardTitle>Anchors</CardTitle>
            <CardDescription>Tap an anchor when you honor it today. Streaks celebrate your consistency.</CardDescription>
            {encouragement ? (
              <div className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-2 text-sm text-primary">
                {encouragement}
              </div>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-3" role="list" aria-label="Daily alignment anchors">
              {anchors.map((anchor) => (
                <AnchorChip
                  key={anchor.id}
                  label={anchor.label}
                  streak={anchor.streak}
                  doneToday={anchor.doneToday}
                  onToggle={() => toggleAnchor(anchor.id)}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Streaks reset if an anchor is missed for a day—soft reminders, never guilt.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s list</CardTitle>
            <CardDescription>Capture lightweight tasks and clear them tomorrow.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleAddTodo}>
              <label htmlFor="today-add" className="sr-only">
                Add a task for today
              </label>
              <Input
                id="today-add"
                value={todoInput}
                onChange={(event) => setTodoInput(event.target.value)}
                placeholder="Add a quick focus task"
                maxLength={80}
              />
              <Button type="submit" className="shrink-0">
                Add
              </Button>
            </form>

            {pendingTodos.length === 0 ? (
              <p className="text-sm text-muted-foreground">All clear for now. Add something that matters today.</p>
            ) : (
              <ul className="space-y-2" aria-label="Tasks for today">
                {pendingTodos.map((todo) => (
                  <li key={todo.id}>
                    <TodoItem id={todo.id} title={todo.title} completed={todo.completed} onToggle={toggleTodo} />
                  </li>
                ))}
              </ul>
            )}

            {hasCompleted ? (
              <details className="rounded-lg border border-dashed border-border/70 bg-muted/20 p-3" aria-label="Completed tasks">
                <summary className="cursor-pointer text-sm font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                  Completed today ({completedCount})
                </summary>
                <div className="mt-3 space-y-2">
                  <ul className="space-y-1" aria-label="Completed tasks list">
                    {completedTodos.map((todo) => (
                      <li key={todo.id}>
                        <TodoItem id={todo.id} title={todo.title} completed={todo.completed} onToggle={toggleTodo} />
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Button type="button" variant="outline" size="sm" onClick={clearCompleted}>
                      Clear completed
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
                      Clear all
                    </Button>
                  </div>
                </div>
              </details>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
