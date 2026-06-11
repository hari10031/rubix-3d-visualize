/**
 * Kociemba two-phase search.
 *
 * Phase 1: IDA* drives the cube into G1 = <U, D, R2, L2, F2, B2> using the
 * twist/flip/slice coordinates. For every phase-1 solution found, phase 2
 * solves the remaining permutation using only G1 moves. The search keeps
 * deepening phase 1 and lowering the allowed total length until the time
 * budget runs out, returning the best solution found (typically ≤ 23 moves).
 */

import type { Facelets, Move, SolveResult } from "@/types/cube";
import { ALL_MOVE_CUBES, CubieCube, faceletsToCubie } from "@/lib/cube/cubie";
import { MOVE_NAMES } from "@/lib/cube/moves";
import {
  getCPerm, getEPerm, getFlip, getSlice, getSPerm, getTables, getTwist,
  N_MOVES, N_MOVES2, N_SLICE, N_SPERM, PHASE2_MOVES, SOLVED_SLICE,
  type SolverTables,
} from "@/lib/solver/tables";

const MAX_PHASE1 = 12; // every cube reaches G1 within 12 moves
const MAX_PHASE2 = 18; // every G1 cube is solvable within 18 G1 moves

export interface SolveOptions {
  /** Stop improving once a solution of at most this length is found. */
  goodEnough?: number;
  /** Time budget for improving on the first solution found. */
  timeBudgetMs?: number;
  onProgress?: (stage: string) => void;
}

class TwoPhaseSearch {
  private readonly tables: SolverTables;
  private readonly start: CubieCube;
  private readonly deadline: number;
  private readonly goodEnough: number;
  private best: number[] | null = null;
  private done = false;
  private phase1Path: number[] = [];
  private phase2Path: number[] = [];

  constructor(start: CubieCube, tables: SolverTables, options: Required<Pick<SolveOptions, "goodEnough" | "timeBudgetMs">>) {
    this.start = start;
    this.tables = tables;
    this.goodEnough = options.goodEnough;
    this.deadline = Date.now() + options.timeBudgetMs;
  }

  solve(): Move[] {
    if (this.start.isSolved()) return [];
    const twist = getTwist(this.start);
    const flip = getFlip(this.start);
    const slice = getSlice(this.start);

    for (let depth1 = 0; depth1 <= MAX_PHASE1 && !this.done; depth1++) {
      if (this.best && depth1 >= this.best.length) break;
      this.phase1Path = [];
      this.searchPhase1(twist, flip, slice, depth1, -1);
    }
    if (!this.best) {
      // Cannot happen for a validated cube; guard for safety.
      throw new Error("No solution found — the cube state appears to be unsolvable.");
    }
    return this.best.map((m) => MOVE_NAMES[m]);
  }

  private timeUp(): boolean {
    // Only give up once we already hold a solution to return.
    return this.best !== null && Date.now() > this.deadline;
  }

  private searchPhase1(twist: number, flip: number, slice: number, remaining: number, lastFace: number): void {
    if (this.done) return;
    if (remaining === 0) {
      if (twist === 0 && flip === 0 && slice === SOLVED_SLICE) {
        // If the last phase-1 move is also a G1 move, the same total solution
        // was already examined with a shorter phase 1 — skip the duplicate.
        const last = this.phase1Path[this.phase1Path.length - 1];
        if (this.phase1Path.length > 0 && PHASE2_MOVES.includes(last)) return;
        this.startPhase2(lastFace);
      }
      return;
    }
    const t = this.tables;
    if (
      t.prunTwistSlice[twist * N_SLICE + slice] > remaining ||
      t.prunFlipSlice[flip * N_SLICE + slice] > remaining
    ) {
      return;
    }
    for (let m = 0; m < N_MOVES; m++) {
      const face = Math.floor(m / 3);
      if (face === lastFace) continue;
      // Opposite faces commute; only expand them in one canonical order.
      if (lastFace !== -1 && face % 3 === lastFace % 3 && face < lastFace) continue;
      this.phase1Path.push(m);
      this.searchPhase1(
        t.twistMove[twist * N_MOVES + m],
        t.flipMove[flip * N_MOVES + m],
        t.sliceMove[slice * N_MOVES + m],
        remaining - 1,
        face,
      );
      this.phase1Path.pop();
      if (this.done) return;
    }
  }

  private startPhase2(lastFace: number): void {
    if (this.timeUp()) { this.done = true; return; }
    const depth1 = this.phase1Path.length;
    const maxTotal = this.best ? this.best.length - 1 : depth1 + MAX_PHASE2;
    const maxDepth2 = Math.min(MAX_PHASE2, maxTotal - depth1);
    if (maxDepth2 < 0) return;

    // Apply the phase-1 moves to get the G1 state.
    const cube = this.start.clone();
    for (const m of this.phase1Path) cube.multiply(ALL_MOVE_CUBES[m]);
    const cperm = getCPerm(cube);
    const eperm = getEPerm(cube);
    const sperm = getSPerm(cube);

    for (let depth2 = 0; depth2 <= maxDepth2; depth2++) {
      this.phase2Path = [];
      if (this.searchPhase2(cperm, eperm, sperm, depth2, lastFace)) {
        this.best = [...this.phase1Path, ...this.phase2Path];
        if (this.best.length <= this.goodEnough) this.done = true;
        return;
      }
    }
  }

  private searchPhase2(cperm: number, eperm: number, sperm: number, remaining: number, lastFace: number): boolean {
    if (remaining === 0) return cperm === 0 && eperm === 0 && sperm === 0;
    const t = this.tables;
    if (
      t.prunCPerm[cperm * N_SPERM + sperm] > remaining ||
      t.prunEPerm[eperm * N_SPERM + sperm] > remaining
    ) {
      return false;
    }
    for (let mi = 0; mi < N_MOVES2; mi++) {
      const m = PHASE2_MOVES[mi];
      const face = Math.floor(m / 3);
      if (face === lastFace) continue;
      if (lastFace !== -1 && face % 3 === lastFace % 3 && face < lastFace) continue;
      this.phase2Path.push(m);
      const found = this.searchPhase2(
        t.cpermMove[cperm * N_MOVES2 + mi],
        t.epermMove[eperm * N_MOVES2 + mi],
        t.spermMove[sperm * N_MOVES2 + mi],
        remaining - 1,
        face,
      );
      if (found) return true;
      this.phase2Path.pop();
    }
    return false;
  }
}

/**
 * Solve a (pre-validated) facelet state. Throws when the facelets do not form
 * a solvable cube.
 */
export function solveCube(facelets: Facelets, options: SolveOptions = {}): SolveResult {
  const tables = getTables(options.onProgress);
  const converted = faceletsToCubie(facelets);
  if (!converted.ok) {
    throw new Error("Invalid cube state — run validation before solving.");
  }
  options.onProgress?.("Searching for the shortest solution…");
  const started = Date.now();
  const search = new TwoPhaseSearch(converted.cube, tables, {
    goodEnough: options.goodEnough ?? 21,
    timeBudgetMs: options.timeBudgetMs ?? 1500,
  });
  const moves = search.solve();
  return { moves, searchMs: Date.now() - started };
}
