"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Camera, Grid3x3, Play } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/scan", label: "Scan", icon: Camera },
  { href: "/manual", label: "Manual", icon: Grid3x3 },
  { href: "/solve", label: "Solve", icon: Play },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border-soft/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-accent-soft text-accent transition-transform group-hover:rotate-12">
            <Box className="size-4" />
          </span>
          <span className="font-display text-sm font-bold tracking-wide">
            CUBE<span className="text-accent">LAB</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1" aria-label="Main navigation">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors",
                pathname === href
                  ? "bg-accent-soft text-accent"
                  : "text-muted hover:bg-white/5 hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" />
              <span className="hidden sm:inline">{label}</span>
              <span className="sr-only sm:hidden">{label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
