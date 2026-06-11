"use client";

/**
 * React hook that owns the solver Web Worker lifecycle.
 *
 * The worker is created lazily on mount and warms up its lookup tables in the
 * background; `solve()` resolves with the move sequence or rejects with a
 * human-readable error.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { Facelets, SolveResult, SolverResponse } from "@/types/cube";

interface PendingSolve {
  resolve: (result: SolveResult) => void;
  reject: (error: Error) => void;
}

export function useSolver() {
  const workerRef = useRef<Worker | null>(null);
  const pendingRef = useRef<PendingSolve | null>(null);
  const [ready, setReady] = useState(false);
  const [stage, setStage] = useState<string>("Starting solver engine…");

  useEffect(() => {
    const worker = new Worker(
      new URL("../lib/solver/solver.worker.ts", import.meta.url),
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<SolverResponse>) => {
      const message = event.data;
      switch (message.type) {
        case "progress":
          setStage(message.stage);
          break;
        case "ready":
          setReady(true);
          setStage("Solver ready");
          break;
        case "solved":
          setReady(true);
          pendingRef.current?.resolve(message.result);
          pendingRef.current = null;
          break;
        case "error":
          pendingRef.current?.reject(new Error(message.message));
          pendingRef.current = null;
          break;
      }
    };
    worker.onerror = () => {
      pendingRef.current?.reject(new Error("The solver worker crashed."));
      pendingRef.current = null;
    };

    // Warm up the tables immediately so solving feels instant later.
    worker.postMessage({ type: "init" });

    return () => {
      worker.terminate();
      workerRef.current = null;
      pendingRef.current?.reject(new Error("Solver was shut down."));
      pendingRef.current = null;
    };
  }, []);

  const solve = useCallback((facelets: Facelets): Promise<SolveResult> => {
    return new Promise((resolve, reject) => {
      const worker = workerRef.current;
      if (!worker) {
        reject(new Error("Solver is not available."));
        return;
      }
      if (pendingRef.current) {
        reject(new Error("A solve is already in progress."));
        return;
      }
      pendingRef.current = { resolve, reject };
      worker.postMessage({ type: "solve", facelets });
    });
  }, []);

  return { solve, ready, stage };
}
