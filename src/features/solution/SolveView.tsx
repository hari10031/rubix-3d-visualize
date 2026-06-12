"use client";

/**
 * Solve page orchestration: validates the cube from the store, runs the
 * solver worker, then hands over to the playback UI.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { AlertTriangle, Camera, Loader2, Pencil, Shuffle } from "lucide-react";
import { useCubeStore } from "@/store/cubeStore";
import { useSolver } from "@/hooks/useSolver";
import { solvedFacelets } from "@/lib/cube/moves";
import { validateFacelets } from "@/lib/cube/validation";
import { SolutionPlayer } from "@/features/solution/SolutionPlayer";
import { Card, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SolveView() {
  const facelets = useCubeStore((s) => s.facelets);
  const solution = useCubeStore((s) => s.solution);
  const searchMs = useCubeStore((s) => s.searchMs);
  const setSolution = useCubeStore((s) => s.setSolution);
  const scrambleCube = useCubeStore((s) => s.scrambleCube);
  const { solve, stage } = useSolver();
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const solvingRef = useRef(false);

  const validation = useMemo(() => validateFacelets(facelets), [facelets]);
  const isPristine = useMemo(
    () => facelets.every((f, i) => f === solvedFacelets()[i]),
    [facelets],
  );

  useEffect(() => {
    if (solution || !validation.valid || isPristine || solvingRef.current) return;
    solvingRef.current = true;
    setError(null);
    solve(facelets)
      .then((result) => {
        setSolution(result.moves, result.searchMs);
        toast.success(`Solution found: ${result.moves.length} moves`);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => {
        solvingRef.current = false;
      });
  }, [facelets, solution, validation.valid, isPristine, solve, setSolution, retryCount]);

  /* Empty state: user landed here without a scramble. */
  if (isPristine) {
    return (
      <Card className="mx-auto max-w-lg py-10 text-center">
        <CardTitle className="mb-2">Nothing to solve yet</CardTitle>
        <p className="mx-auto mb-6 max-w-sm text-sm text-muted">
          The cube is currently in its solved state. Scan your real cube, enter
          it manually, or try a random scramble.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/scan" className={cn(buttonVariants({}))}>
            <Camera className="size-4" /> Scan cube
          </Link>
          <Link href="/manual" className={cn(buttonVariants({ variant: "secondary" }))}>
            <Pencil className="size-4" /> Manual input
          </Link>
          <Button variant="ghost" onClick={() => scrambleCube()}>
            <Shuffle /> Random scramble
          </Button>
        </div>
      </Card>
    );
  }

  /* Invalid cube: explain and route to the editor. */
  if (!validation.valid) {
    return (
      <Card className="mx-auto max-w-lg py-8 text-center">
        <AlertTriangle className="mx-auto mb-3 size-8 text-sticker-yellow" />
        <CardTitle className="mb-3">This cube can&apos;t be solved</CardTitle>
        <ul className="mx-auto mb-6 flex max-w-sm flex-col gap-2 text-left text-xs text-muted">
          {validation.issues.map((issue, i) => (
            <li key={i} className="rounded-lg bg-white/4 p-2.5">
              <span className="text-foreground">{issue.message}</span>
              {issue.suggestion && <p className="mt-1">{issue.suggestion}</p>}
            </li>
          ))}
        </ul>
        <Link href="/manual" className={cn(buttonVariants({}))}>
          <Pencil className="size-4" /> Fix in editor
        </Link>
      </Card>
    );
  }

  /* Solver error. */
  if (error) {
    return (
      <Card className="mx-auto max-w-lg py-8 text-center">
        <AlertTriangle className="mx-auto mb-3 size-8 text-sticker-red" />
        <CardTitle className="mb-2">Solver error</CardTitle>
        <p className="mb-6 text-sm text-muted">{error}</p>
        <Button onClick={() => { setError(null); setRetryCount((c) => c + 1); }}>Try again</Button>
      </Card>
    );
  }

  /* Loading: table generation + search. */
  if (!solution) {
    return (
      <Card className="mx-auto max-w-lg py-12 text-center" aria-busy="true">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
          className="mx-auto mb-4 w-fit"
        >
          <Loader2 className="size-8 text-accent" />
        </motion.div>
        <CardTitle className="mb-2">Solving your cube…</CardTitle>
        <p className="text-sm text-muted" aria-live="polite">{stage}</p>
        <p className="mt-3 text-xs text-muted/70">
          First solve generates ~5&nbsp;MB of lookup tables; later solves are near-instant.
        </p>
      </Card>
    );
  }

  return <SolutionPlayer startFacelets={facelets} moves={solution} searchMs={searchMs} />;
}
