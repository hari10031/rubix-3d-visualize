/**
 * Web Worker wrapper around the two-phase solver.
 *
 * Table generation takes a few seconds on first use, so both initialization
 * and the search itself run off the main thread.
 */

import type { SolverRequest, SolverResponse } from "@/types/cube";
import { validateFacelets } from "@/lib/cube/validation";
import { solveCube } from "@/lib/solver/search";
import { getTables } from "@/lib/solver/tables";

const post = (message: SolverResponse) => self.postMessage(message);

self.onmessage = (event: MessageEvent<SolverRequest>) => {
  const request = event.data;
  try {
    if (request.type === "init") {
      getTables((stage) => post({ type: "progress", stage }));
      post({ type: "ready" });
      return;
    }
    if (request.type === "solve") {
      const validation = validateFacelets(request.facelets);
      if (!validation.valid) {
        post({ type: "error", message: validation.issues[0]?.message ?? "Invalid cube state." });
        return;
      }
      const result = solveCube(request.facelets, {
        goodEnough: request.maxLength,
        timeBudgetMs: request.timeBudgetMs,
        onProgress: (stage) => post({ type: "progress", stage }),
      });
      post({ type: "solved", result });
    }
  } catch (error) {
    post({
      type: "error",
      message: error instanceof Error ? error.message : "The solver failed unexpectedly.",
    });
  }
};
