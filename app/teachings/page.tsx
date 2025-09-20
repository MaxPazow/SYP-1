import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { teachings } from "@/lib/teachings";

function buildPresetHref(patternId: string, word?: string) {
  const query: Record<string, string> = { pattern: patternId };
  if (word) {
    query.word = word;
  }

  return {
    pathname: "/breathe" as const,
    query,
  };
}

export default function TeachingsPage() {
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Micro-teachings to reset fast.</h1>
        <p className="max-w-2xl text-muted-foreground">
          Explore short lessons you can absorb in under two minutes. Pair them with a breathing preset to shift
          your state on demand.
        </p>
      </section>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {teachings.map((teaching) => (
          <Card key={teaching.id} className="flex h-full flex-col border-border/70">
            <CardHeader>
              <CardTitle>{teaching.title}</CardTitle>
              {teaching.preset?.word ? (
                <CardDescription>
                  Suggested focus word: <span className="font-medium text-foreground">{teaching.preset.word}</span>
                </CardDescription>
              ) : teaching.preset ? (
                <CardDescription>Breathe preset ready to launch.</CardDescription>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              {teaching.body.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </CardContent>
            {teaching.preset ? (
              <CardFooter className="mt-auto pt-4">
                <Button asChild variant="secondary">
                  <Link
                    href={buildPresetHref(teaching.preset.patternId, teaching.preset.word)}
                    aria-label={`Try ${teaching.title} now in breathe`}
                  >
                    Try now
                  </Link>
                </Button>
              </CardFooter>
            ) : null}
          </Card>
        ))}
      </div>
    </div>
  );
}
