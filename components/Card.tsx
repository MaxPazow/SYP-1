import type { ReactNode } from "react";

interface CardProps {
  title?: string;
  children: ReactNode;
}

export function Card({ title, children }: CardProps) {
  return (
    <section className="rounded-2xl bg-card p-6 shadow-sm">
      {title ? <h3 className="mb-4 text-lg font-medium">{title}</h3> : null}
      {children}
    </section>
  );
}
