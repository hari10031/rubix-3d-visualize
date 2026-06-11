/**
 * Mapping between the 54 facelet indices and 3D space.
 *
 * Axes: x grows L→R, y grows D→U, z grows B→F. Cubies live on the integer
 * lattice {-1,0,1}³. Each facelet is described by the cubie it belongs to and
 * the outward normal of the face it sits on. Derived from the Kociemba
 * facelet layout (row-major per face, U1 at the ULB corner, etc.).
 */

import type { Face, Move } from "@/types/cube";

export type Vec3 = [number, number, number];

export interface StickerPlacement {
  /** Facelet index 0..53. */
  index: number;
  /** Cubie lattice position. */
  cubie: Vec3;
  /** Outward face normal. */
  normal: Vec3;
}

/** Hex colors used by the 3D materials and the 2D editors. */
export const FACE_HEX: Record<Face, string> = {
  U: "#f4f6fb", // white
  R: "#ff3b47", // red
  F: "#25d366", // green
  D: "#ffd72e", // yellow
  L: "#ff8a1f", // orange
  B: "#2f6bff", // blue
};

export const STICKER_PLACEMENTS: readonly StickerPlacement[] = (() => {
  const placements: StickerPlacement[] = [];
  for (let index = 0; index < 54; index++) {
    const face = Math.floor(index / 9);
    const row = Math.floor((index % 9) / 3);
    const col = index % 3;
    let cubie: Vec3;
    let normal: Vec3;
    switch (face) {
      case 0: cubie = [col - 1, 1, row - 1]; normal = [0, 1, 0]; break; // U
      case 1: cubie = [1, 1 - row, 1 - col]; normal = [1, 0, 0]; break; // R
      case 2: cubie = [col - 1, 1 - row, 1]; normal = [0, 0, 1]; break; // F
      case 3: cubie = [col - 1, -1, 1 - row]; normal = [0, -1, 0]; break; // D
      case 4: cubie = [-1, 1 - row, col - 1]; normal = [-1, 0, 0]; break; // L
      default: cubie = [1 - col, 1 - row, -1]; normal = [0, 0, -1]; break; // B
    }
    placements.push({ index, cubie, normal });
  }
  return placements;
})();

export interface TurnSpec {
  /** Rotation axis: 0 = x, 1 = y, 2 = z. */
  axis: 0 | 1 | 2;
  /** Which lattice layer turns (-1 or 1 for face moves). */
  layer: -1 | 1;
  /** Signed target angle in radians (clockwise face turn as seen from outside). */
  angle: number;
}

/** Geometric description of a move for layer animation. */
export function turnSpec(move: Move): TurnSpec {
  const face = move[0] as "U" | "R" | "F" | "D" | "L" | "B";
  const base: Record<typeof face, { axis: 0 | 1 | 2; layer: -1 | 1; sign: number }> = {
    U: { axis: 1, layer: 1, sign: -1 },
    D: { axis: 1, layer: -1, sign: 1 },
    R: { axis: 0, layer: 1, sign: -1 },
    L: { axis: 0, layer: -1, sign: 1 },
    F: { axis: 2, layer: 1, sign: -1 },
    B: { axis: 2, layer: -1, sign: 1 },
  };
  const { axis, layer, sign } = base[face];
  const quarter = Math.PI / 2;
  let angle = sign * quarter;
  if (move.endsWith("2")) angle = sign * Math.PI;
  if (move.endsWith("'")) angle = -sign * quarter;
  return { axis, layer, angle };
}
