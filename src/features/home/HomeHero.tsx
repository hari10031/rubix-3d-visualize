"use client";

/**
 * Landing hero: headline + CTAs next to a slowly orbiting scrambled cube.
 */

import { useMemo } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Camera, Pencil, Sparkles } from "lucide-react";
import { applyMoves, parseMoves, solvedFacelets } from "@/lib/cube/moves";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const CubeViewer = dynamic(() => import("@/components/cube3d/CubeViewer"), {
  ssr: false,
  loading: () => <div className="aspect-square w-full" />,
});

// A fixed, nice-looking scramble so the hero renders identically every visit.
const HERO_SCRAMBLE = "R U R' F2 D' L B2 U2 F D R2 B L2 D2 F'";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
};
const item = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" as const } },
};

export function HomeHero() {
  const heroFacelets = useMemo(
    () => applyMoves(solvedFacelets(), parseMoves(HERO_SCRAMBLE)),
    [],
  );

  return (
    <section className="grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
      <motion.div variants={container} initial="hidden" animate="show">
        <motion.div variants={item}>
          <Badge variant="accent" className="mb-5">
            <Sparkles /> Kociemba two-phase · runs 100% in your browser
          </Badge>
        </motion.div>
        <motion.h1
          variants={item}
          className="font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
        >
          Any cube.
          <br />
          <span className="text-accent text-glow">Solved</span> in
          <br />
          ~20 moves.
        </motion.h1>
        <motion.p variants={item} className="mt-5 max-w-md text-base leading-relaxed text-muted">
          Scan your scrambled Rubik&apos;s Cube with the camera — or paint it in by
          hand — and follow a near-optimal solution on an interactive 3D cube,
          move by move.
        </motion.p>
        <motion.div variants={item} className="mt-8 flex flex-wrap gap-3">
          <Link href="/scan" className={cn(buttonVariants({ size: "lg" }))}>
            <Camera /> Start solving
          </Link>
          <Link
            href="/manual"
            className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}
          >
            <Pencil /> Manual input
          </Link>
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="animate-float-slow"
      >
        <CubeViewer facelets={heroFacelets} autoRotate className="mx-auto aspect-square w-full max-w-md" />
        <p className="text-center text-xs text-muted">drag to rotate</p>
      </motion.div>
    </section>
  );
}
