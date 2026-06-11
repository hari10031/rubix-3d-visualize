/**
 * Coordinate system, move tables and pruning tables for the Kociemba
 * two-phase solver.
 *
 * Phase 1 brings the cube into the subgroup G1 = <U, D, R2, L2, F2, B2>:
 *   - twist  (corner orientations, 3^7 = 2187 states)
 *   - flip   (edge orientations, 2^11 = 2048 states)
 *   - slice  (which positions hold the four E-slice edges, C(12,4) = 495)
 * Phase 2 solves the cube inside G1:
 *   - cperm  (corner permutation, 8! = 40320)
 *   - eperm  (permutation of the eight U/D edges, 8! = 40320)
 *   - sperm  (permutation of the four slice edges, 4! = 24)
 *
 * All tables are generated at runtime (≈1–2 s) and cached; in the app this
 * happens inside a Web Worker so the UI never blocks.
 */

import { ALL_MOVE_CUBES, CubieCube } from "@/lib/cube/cubie";

export const N_TWIST = 2187;
export const N_FLIP = 2048;
export const N_SLICE = 495;
export const N_PERM8 = 40320;
export const N_SPERM = 24;
export const N_MOVES = 18;

/** Slice coordinate of the solved cube (slice edges in positions 8..11). */
export const SOLVED_SLICE = 494;

/** The ten moves that keep the cube inside G1, as indices into the 18 moves. */
export const PHASE2_MOVES: readonly number[] = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
export const N_MOVES2 = PHASE2_MOVES.length;

/* ------------------------------------------------------------------ */
/* Combinatorics                                                       */
/* ------------------------------------------------------------------ */

const CNK: number[][] = [];
for (let n = 0; n < 13; n++) {
  CNK.push(new Array<number>(13).fill(0));
  CNK[n][0] = 1;
  for (let k = 1; k <= n; k++) {
    CNK[n][k] = CNK[n - 1][k - 1] + CNK[n - 1][k];
  }
}

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];

/** Lehmer rank of a permutation of {0..n-1}. */
function rankPerm(perm: readonly number[]): number {
  const n = perm.length;
  let rank = 0;
  for (let i = 0; i < n; i++) {
    let smaller = 0;
    for (let j = i + 1; j < n; j++) if (perm[j] < perm[i]) smaller++;
    rank += smaller * FACT[n - 1 - i];
  }
  return rank;
}

/** Inverse of rankPerm. */
function unrankPerm(rank: number, n: number): number[] {
  const available = Array.from({ length: n }, (_, i) => i);
  const perm: number[] = [];
  let r = rank;
  for (let i = n - 1; i >= 0; i--) {
    const digit = Math.floor(r / FACT[i]);
    r %= FACT[i];
    perm.push(available.splice(digit, 1)[0]);
  }
  return perm;
}

/* ------------------------------------------------------------------ */
/* Coordinates from a CubieCube                                        */
/* ------------------------------------------------------------------ */

export function getTwist(cube: CubieCube): number {
  let t = 0;
  for (let i = 0; i < 7; i++) t = t * 3 + cube.co[i];
  return t;
}

export function getFlip(cube: CubieCube): number {
  let f = 0;
  for (let i = 0; i < 11; i++) f = f * 2 + cube.eo[i];
  return f;
}

/**
 * Rank (combinatorial number system) of the set of positions occupied by the
 * four slice edges FR, FL, BL, BR.
 */
export function getSlice(cube: CubieCube): number {
  let rank = 0;
  let k = 0;
  for (let pos = 0; pos < 12; pos++) {
    if (cube.ep[pos] >= 8) {
      k++;
      rank += CNK[pos][k];
    }
  }
  return rank;
}

export function getCPerm(cube: CubieCube): number {
  return rankPerm(cube.cp);
}

/** Permutation of the eight U/D edges; only meaningful inside G1. */
export function getEPerm(cube: CubieCube): number {
  return rankPerm(cube.ep.slice(0, 8));
}

/** Permutation of the four slice edges; only meaningful inside G1. */
export function getSPerm(cube: CubieCube): number {
  return rankPerm(cube.ep.slice(8, 12).map((e) => e - 8));
}

/* ------------------------------------------------------------------ */
/* Table container                                                     */
/* ------------------------------------------------------------------ */

export interface SolverTables {
  twistMove: Int16Array;
  flipMove: Int16Array;
  sliceMove: Int16Array;
  cpermMove: Int32Array;
  epermMove: Int32Array;
  spermMove: Int8Array;
  prunTwistSlice: Uint8Array;
  prunFlipSlice: Uint8Array;
  prunCPerm: Uint8Array;
  prunEPerm: Uint8Array;
}

let cached: SolverTables | null = null;

/* ------------------------------------------------------------------ */
/* Move table generation                                               */
/* ------------------------------------------------------------------ */

function buildTwistMove(): Int16Array {
  const table = new Int16Array(N_TWIST * N_MOVES);
  const co = new Array<number>(8);
  for (let t = 0; t < N_TWIST; t++) {
    // Decode twist -> corner orientations (last one is determined).
    let rem = t;
    let sum = 0;
    for (let i = 6; i >= 0; i--) {
      co[i] = rem % 3;
      sum += co[i];
      rem = Math.floor(rem / 3);
    }
    co[7] = (3 - (sum % 3)) % 3;
    for (let m = 0; m < N_MOVES; m++) {
      const mv = ALL_MOVE_CUBES[m];
      let result = 0;
      for (let i = 0; i < 7; i++) {
        result = result * 3 + ((co[mv.cp[i]] + mv.co[i]) % 3);
      }
      table[t * N_MOVES + m] = result;
    }
  }
  return table;
}

function buildFlipMove(): Int16Array {
  const table = new Int16Array(N_FLIP * N_MOVES);
  const eo = new Array<number>(12);
  for (let f = 0; f < N_FLIP; f++) {
    let rem = f;
    let sum = 0;
    for (let i = 10; i >= 0; i--) {
      eo[i] = rem % 2;
      sum += eo[i];
      rem = Math.floor(rem / 2);
    }
    eo[11] = sum % 2;
    for (let m = 0; m < N_MOVES; m++) {
      const mv = ALL_MOVE_CUBES[m];
      let result = 0;
      for (let i = 0; i < 11; i++) {
        result = result * 2 + ((eo[mv.ep[i]] + mv.eo[i]) % 2);
      }
      table[f * N_MOVES + m] = result;
    }
  }
  return table;
}

function buildSliceMove(): Int16Array {
  const table = new Int16Array(N_SLICE * N_MOVES);
  for (let s = 0; s < N_SLICE; s++) {
    // Decode the rank back into the 4 occupied positions (greedy).
    const positions: number[] = [];
    let rem = s;
    for (let k = 4; k >= 1; k--) {
      let pos = k - 1;
      while (pos + 1 < 12 && CNK[pos + 1][k] <= rem) pos++;
      rem -= CNK[pos][k];
      positions.push(pos);
    }
    const ep = new Array<number>(12);
    let filler = 0;
    for (let i = 0; i < 12; i++) {
      ep[i] = positions.includes(i) ? 8 : filler++;
    }
    for (let m = 0; m < N_MOVES; m++) {
      const mv = ALL_MOVE_CUBES[m];
      let rank = 0;
      let k = 0;
      for (let i = 0; i < 12; i++) {
        if (ep[mv.ep[i]] >= 8) {
          k++;
          rank += CNK[i][k];
        }
      }
      table[s * N_MOVES + m] = rank;
    }
  }
  return table;
}

function buildCPermMove(): Int32Array {
  const table = new Int32Array(N_PERM8 * N_MOVES2);
  for (let idx = 0; idx < N_PERM8; idx++) {
    const cp = unrankPerm(idx, 8);
    for (let mi = 0; mi < N_MOVES2; mi++) {
      const mv = ALL_MOVE_CUBES[PHASE2_MOVES[mi]];
      const next = new Array<number>(8);
      for (let i = 0; i < 8; i++) next[i] = cp[mv.cp[i]];
      table[idx * N_MOVES2 + mi] = rankPerm(next);
    }
  }
  return table;
}

function buildEPermMove(): Int32Array {
  const table = new Int32Array(N_PERM8 * N_MOVES2);
  for (let idx = 0; idx < N_PERM8; idx++) {
    const ep8 = unrankPerm(idx, 8);
    for (let mi = 0; mi < N_MOVES2; mi++) {
      const mv = ALL_MOVE_CUBES[PHASE2_MOVES[mi]];
      // Phase-2 moves never mix slice and non-slice edges, so positions 0..7
      // always map among themselves.
      const next = new Array<number>(8);
      for (let i = 0; i < 8; i++) next[i] = ep8[mv.ep[i]];
      table[idx * N_MOVES2 + mi] = rankPerm(next);
    }
  }
  return table;
}

function buildSPermMove(): Int8Array {
  const table = new Int8Array(N_SPERM * N_MOVES2);
  for (let idx = 0; idx < N_SPERM; idx++) {
    const sp = unrankPerm(idx, 4);
    for (let mi = 0; mi < N_MOVES2; mi++) {
      const mv = ALL_MOVE_CUBES[PHASE2_MOVES[mi]];
      const next = new Array<number>(4);
      for (let i = 0; i < 4; i++) next[i] = sp[mv.ep[8 + i] - 8];
      table[idx * N_MOVES2 + mi] = rankPerm(next);
    }
  }
  return table;
}

/* ------------------------------------------------------------------ */
/* Pruning table generation (BFS from the solved state)                */
/* ------------------------------------------------------------------ */

function buildPruning(
  size: number,
  start: number,
  nMoves: number,
  neighbor: (state: number, move: number) => number,
): Uint8Array {
  const table = new Uint8Array(size).fill(255);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  table[start] = 0;
  queue[tail++] = start;
  while (head < tail) {
    const state = queue[head++];
    const depth = table[state];
    for (let m = 0; m < nMoves; m++) {
      const next = neighbor(state, m);
      if (table[next] === 255) {
        table[next] = depth + 1;
        queue[tail++] = next;
      }
    }
  }
  return table;
}

/* ------------------------------------------------------------------ */
/* Public entry                                                        */
/* ------------------------------------------------------------------ */

/**
 * Generate (or return cached) solver tables. `onProgress` reports a coarse
 * stage label for UI loading states.
 */
export function getTables(onProgress?: (stage: string) => void): SolverTables {
  if (cached) return cached;

  onProgress?.("Building move tables…");
  const twistMove = buildTwistMove();
  const flipMove = buildFlipMove();
  const sliceMove = buildSliceMove();
  const cpermMove = buildCPermMove();
  const epermMove = buildEPermMove();
  const spermMove = buildSPermMove();

  onProgress?.("Building phase 1 pruning tables…");
  const prunTwistSlice = buildPruning(
    N_TWIST * N_SLICE,
    0 * N_SLICE + SOLVED_SLICE,
    N_MOVES,
    (state, m) => {
      const twist = Math.floor(state / N_SLICE);
      const slice = state % N_SLICE;
      return twistMove[twist * N_MOVES + m] * N_SLICE + sliceMove[slice * N_MOVES + m];
    },
  );
  const prunFlipSlice = buildPruning(
    N_FLIP * N_SLICE,
    0 * N_SLICE + SOLVED_SLICE,
    N_MOVES,
    (state, m) => {
      const flip = Math.floor(state / N_SLICE);
      const slice = state % N_SLICE;
      return flipMove[flip * N_MOVES + m] * N_SLICE + sliceMove[slice * N_MOVES + m];
    },
  );

  onProgress?.("Building phase 2 pruning tables…");
  const prunCPerm = buildPruning(
    N_PERM8 * N_SPERM,
    0,
    N_MOVES2,
    (state, m) => {
      const cp = Math.floor(state / N_SPERM);
      const sp = state % N_SPERM;
      return cpermMove[cp * N_MOVES2 + m] * N_SPERM + spermMove[sp * N_MOVES2 + m];
    },
  );
  const prunEPerm = buildPruning(
    N_PERM8 * N_SPERM,
    0,
    N_MOVES2,
    (state, m) => {
      const ep = Math.floor(state / N_SPERM);
      const sp = state % N_SPERM;
      return epermMove[ep * N_MOVES2 + m] * N_SPERM + spermMove[sp * N_MOVES2 + m];
    },
  );

  cached = {
    twistMove, flipMove, sliceMove,
    cpermMove, epermMove, spermMove,
    prunTwistSlice, prunFlipSlice, prunCPerm, prunEPerm,
  };
  return cached;
}
