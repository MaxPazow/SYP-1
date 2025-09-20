"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";

import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const navItems: { href: Route; label: string }[] = [
  { href: "/", label: "Home" },
  { href: "/breathe", label: "Breathe" },
  { href: "/focus", label: "Focus" },
  { href: "/teachings", label: "Teachings" },
  { href: "/settings", label: "Settings" },
];

export function Header() {
  const pathname = usePathname();
  const activePath = pathname || "/";

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 shadow-sm backdrop-blur motion-base-transition">
      <div className="container flex flex-wrap items-center justify-between gap-4 py-4 sm:h-16">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-base font-semibold tracking-tight">
            Shield Your Peace
          </Link>
          <nav aria-label="Primary" className="max-sm:-ml-2">
            <ul className="flex flex-wrap items-center gap-2 rounded-full bg-muted/50 p-1 text-sm font-medium">
              {navItems.map(({ href, label }) => {
                const isActive = href === "/" ? activePath === "/" : activePath.startsWith(href);

                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "inline-flex items-center rounded-full px-3 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                        "motion-base-transition",
                        isActive
                          ? "bg-primary/20 text-foreground shadow-sm ring-1 ring-inset ring-primary/30"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}
