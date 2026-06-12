/**
 * Singleton solver worker client.
 *
 * The Web Worker is created lazily on the first `subscribe()` or `solve()`
 * call and is **never terminated**. This means the expensive pruning-table
 * generation (~1–2 s) only happens once per browser session, and React
 * component re-mounts (including Strict Mode double-mounts) can never kill
 * a solve that is already in flight.
 */

import type { Facelets, SolveResult, SolverResponse } from "@/types/cube";

type StatusListener = (status: { ready: boolean; stage: string }) => void;

let worker: Worker | null = null;
let isReady = false;
let currentStage = "Starting solver engine…";

let pendingSolve: {
  resolve: (result: SolveResult) => void;
  reject: (error: Error) => void;
} | null = null;

const listeners = new Set<StatusListener>();

/** Push current status to every subscribed hook instance. */
function notify() {
  for (const fn of listeners) fn({ ready: isReady, stage: currentStage });
}

/** Create the worker (once) and wire up its message handler. */
function ensureWorker(): Worker {
  if (worker) return worker;

  const w = new Worker(
    new URL("./solver.worker.ts", import.meta.url),
  );

  w.onmessage = (event: MessageEvent<SolverResponse>) => {
    const msg = event.data;
    switch (msg.type) {
      case "progress":
        currentStage = msg.stage;
        notify();
        break;
      case "ready":
        isReady = true;
        currentStage = "Solver ready";
        notify();
        break;
      case "solved":
        isReady = true;
        pendingSolve?.resolve(msg.result);
        pendingSolve = null;
        break;
      case "error":
        pendingSolve?.reject(new Error(msg.message));
        pendingSolve = null;
        break;
    }
  };

  w.onerror = () => {
    pendingSolve?.reject(new Error("The solver worker crashed."));
    pendingSolve = null;
    // Allow the next call to recreate the worker.
    worker = null;
    isReady = false;
    currentStage = "Starting solver engine…";
  };

  // Kick off table generation immediately.
  w.postMessage({ type: "init" });
  worker = w;
  return w;
}

/**
 * Subscribe to solver status updates (ready flag + stage label).
 * Also starts the worker if it hasn't been started yet.
 * Returns an unsubscribe function.
 */
export function subscribe(fn: StatusListener): () => void {
  listeners.add(fn);
  // Deliver current state synchronously so the component hydrates correctly.
  fn({ ready: isReady, stage: currentStage });
  // Ensure the worker is running (no-op if already alive).
  ensureWorker();
  return () => {
    listeners.delete(fn);
  };
}

/**
 * Submit a facelet state for solving.
 * Rejects if another solve is already in progress.
 */
export function solve(facelets: Facelets): Promise<SolveResult> {
  return new Promise((resolve, reject) => {
    const w = ensureWorker();
    if (pendingSolve) {
      reject(new Error("A solve is already in progress."));
      return;
    }
    pendingSolve = { resolve, reject };
    w.postMessage({ type: "solve", facelets });
  });
}
