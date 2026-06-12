"use client";

/**
 * React hook that exposes the solver worker's status and a `solve()` function.
 *
 * Under the hood the worker is a **module-level singleton** managed by
 * `solver-client.ts`, so it survives component re-mounts (including React
 * Strict Mode double-mounts in development). The hook merely subscribes to
 * status updates and delegates solving to the singleton.
 */

import { useCallback, useEffect, useState } from "react";
import type { Facelets, SolveResult } from "@/types/cube";
import {
  subscribe as subscribeSolver,
  solve as solveSolver,
} from "@/lib/solver/solver-client";

export function useSolver() {
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState("Starting solver engine…");

  useEffect(() => {
    return subscribeSolver(({ ready, stage }) => {
      setReady(ready);
      setStage(stage);
    });
  }, []);

  const solve = useCallback(
    (facelets: Facelets): Promise<SolveResult> => solveSolver(facelets),
    [],
  );

  return { solve, ready, stage };
}
