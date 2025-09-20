"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { breathSelectors, useBreathStore } from "@/lib/store/breath";
import { anchorSelectors, useAnchorStore } from "@/lib/store/anchors";
import { todoSelectors, useTodoStore } from "@/lib/store/todos";

export default function HomePage() {
  const router = useRouter();

  const totalMsToday = useBreathStore(breathSelectors.totalMsToday);
  const lastWord = useBreathStore(breathSelectors.word);

  const anchors = useAnchorStore(anchorSelectors.anchors);

  const todos = useTodoStore(todoSelectors.todos);

  const minutesBreathed = useMemo(() => Number((totalMsToday / 60000).toFixed(1)), [totalMsToday]);
  const anchorsHit = useMemo(() => anchors.filter((anchor) => anchor.doneToday).length, [anchors]);
  const todosCleared = useMemo(() => todos.filter((todo) => todo.completed).length, [todos]);

  const handleEmergencyCalm = () => {
    const params = new URLSearchParams({ pattern: "coherent", duration: "1", autoplay: "1" });
    if (lastWord) {
      params.set("word", lastWord);
    }
    router.push(`/breathe?${params.toString()}`);
  };

  return (
    <div className="space-y-10 motion-base-transition motion-safe:animate-fade-up">
      <section className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight">Guard your calm.</h1>
        <p className="max-w-xl text-muted-foreground">
          Shield Your Peace brings mindful breathwork, focus rituals, and teachings together so you can
          reset quickly whenever life gets loud.
        </p>
        <Button size="lg" onClick={handleEmergencyCalm} className="shadow-card">
          Emergency Calm (60s)
        </Button>
      </section>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Today at a glance</CardTitle>
            <CardDescription>Your progress updates live as you breathe, anchor, and focus.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatBlock label="Minutes breathed" value={`${minutesBreathed}`} helper="Rolling 24h" />
              <StatBlock label="Anchors hit" value={`${anchorsHit}`} helper="Completed today" />
              <StatBlock label="Today tasks" value={`${todosCleared}`} helper="Completed items" />
            </div>
            <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 p-4 text-sm text-muted-foreground">
              Keep the streaks gentle: breathe when you can, check anchors that felt true, and jot only
              the tasks that matter now.
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick links</CardTitle>
            <CardDescription>Jump right where you need support.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button asChild variant="outline">
              <Link href="/breathe">Open Breathe</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/focus">Open Focus</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/teachings">Open Teachings</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

interface StatBlockProps {
  label: string;
  value: string;
  helper?: string;
}

function StatBlock({ label, value, helper }: StatBlockProps) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/40 p-4 shadow-sm">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground">{value}</p>
      {helper ? <p className="mt-1 text-xs text-muted-foreground">{helper}</p> : null}
    </div>
  );
}
