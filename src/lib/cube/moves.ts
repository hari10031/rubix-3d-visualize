/**
 * Facelet-level move engine.
 *
 * Each of the 18 face moves is a fixed permutation of the 54 facelets. The
 * permutations are derived once from the cubie-level move definitions, so
 * there is a single source of truth for cube mechanics.
 */

import type { Facelets, Move } from "@/types/cube";
import {
  ALL_MOVE_CUBES,
  CORNER_FACELETS,
  CubieCube,
  EDGE_FACELETS,
} from "@/lib/cube/cubie";

export const MOVE_NAMES: readonly Move[] = [
  "U", "U2", "U'",
  "R", "R2", "R'",
  "F", "F2", "F'",
  "D", "D2", "D'",
  "L", "L2", "L'",
  "B", "B2", "B'",
];

/** moveIndex(move) -> 0..17, consistent with ALL_MOVE_CUBES indexing. */
export function moveIndex(move: Move): number {
  return MOVE_NAMES.indexOf(move);
}

/**
 * faceletPerm[m][target] = source facelet index: applying move m maps the
 * sticker at `source` onto `target`.
 */
const FACELET_PERMS: readonly number[][] = ALL_MOVE_CUBES.map((cube: CubieCube) => {
  const perm = Array.from({ length: 54 }, (_, i) => i);
  for (let i = 0; i < 8; i++) {
    const piece = cube.cp[i];
    const ori = cube.co[i];
    for (let n = 0; n < 3; n++) {
      perm[CORNER_FACELETS[i][(n + ori) % 3]] = CORNER_FACELETS[piece][n];
    }
  }
  for (let i = 0; i < 12; i++) {
    const piece = cube.ep[i];
    const flip = cube.eo[i];
    for (let n = 0; n < 2; n++) {
      perm[EDGE_FACELETS[i][(n + flip) % 2]] = EDGE_FACELETS[piece][n];
    }
  }
  return perm;
});

/** Return a new facelet array with `move` applied. */
export function applyMove(facelets: Facelets, move: Move): Facelets {
  const perm = FACELET_PERMS[moveIndex(move)];
  return perm.map((source) => facelets[source]);
}

/** Apply a whole move sequence. */
export function applyMoves(facelets: Facelets, moves: readonly Move[]): Facelets {
  return moves.reduce((state, move) => applyMove(state, move), facelets);
}

/** The solved cube in facelet form. */
export function solvedFacelets(): Facelets {
  return (["U", "R", "F", "D", "L", "B"] as const).flatMap((face) =>
    Array.from({ length: 9 }, () => face),
  );
}

/** Inverse of a single move (U -> U', U2 -> U2, ...). */
export function invertMove(move: Move): Move {
  if (move.endsWith("2")) return move;
  if (move.endsWith("'")) return move[0] as Move;
  return `${move}'` as Move;
}

/** Parse a space-separated move sequence; throws on unknown tokens. */
export function parseMoves(sequence: string): Move[] {
  return sequence
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => {
      if (!MOVE_NAMES.includes(token as Move)) {
        throw new Error(`Unknown move: "${token}"`);
      }
      return token as Move;
    });
}

/** Generate a random scramble that avoids redundant consecutive turns. */
export function randomScramble(length = 22): Move[] {
  const moves: Move[] = [];
  let lastFace = -1;
  let beforeLastFace = -1;
  while (moves.length < length) {
    const face = Math.floor(Math.random() * 6);
    // No same face twice; no A B A where A and B are opposite faces.
    if (face === lastFace) continue;
    if (face === beforeLastFace && (face % 3) === (lastFace % 3)) continue;
    const power = Math.floor(Math.random() * 3);
    moves.push(MOVE_NAMES[face * 3 + power]);
    beforeLastFace = lastFace;
    lastFace = face;
  }
  return moves;
}
