/**
 * Cubie-level cube model (Kociemba's CubieCube).
 *
 * The cube is described by the permutation and orientation of its 8 corners
 * and 12 edges. This representation is the foundation of both validation and
 * the two-phase solver: facelets are converted to cubies, and all solver
 * coordinates are derived from this class.
 */

import type { Face, Facelets } from "@/types/cube";

/** Corner positions/pieces. */
export enum Corner {
  URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB,
}

/** Edge positions/pieces. FR..BR are the four E-slice edges. */
export enum Edge {
  UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR,
}

const U = 0, R = 9, F = 18, D = 27, L = 36, B = 45;

/** Facelet indices of the three stickers of each corner position. */
export const CORNER_FACELETS: readonly (readonly [number, number, number])[] = [
  [U + 8, R + 0, F + 2], // URF
  [U + 6, F + 0, L + 2], // UFL
  [U + 0, L + 0, B + 2], // ULB
  [U + 2, B + 0, R + 2], // UBR
  [D + 2, F + 8, R + 6], // DFR
  [D + 0, L + 8, F + 6], // DLF
  [D + 6, B + 8, L + 6], // DBL
  [D + 8, R + 8, B + 6], // DRB
];

/** Face of each sticker of each corner piece (reference orientation). */
export const CORNER_COLORS: readonly (readonly [Face, Face, Face])[] = [
  ["U", "R", "F"], ["U", "F", "L"], ["U", "L", "B"], ["U", "B", "R"],
  ["D", "F", "R"], ["D", "L", "F"], ["D", "B", "L"], ["D", "R", "B"],
];

/** Facelet indices of the two stickers of each edge position. */
export const EDGE_FACELETS: readonly (readonly [number, number])[] = [
  [U + 5, R + 1], // UR
  [U + 7, F + 1], // UF
  [U + 3, L + 1], // UL
  [U + 1, B + 1], // UB
  [D + 5, R + 7], // DR
  [D + 1, F + 7], // DF
  [D + 3, L + 7], // DL
  [D + 7, B + 7], // DB
  [F + 5, R + 3], // FR
  [F + 3, L + 5], // FL
  [B + 5, L + 3], // BL
  [B + 3, R + 5], // BR
];

/** Face of each sticker of each edge piece (reference orientation). */
export const EDGE_COLORS: readonly (readonly [Face, Face])[] = [
  ["U", "R"], ["U", "F"], ["U", "L"], ["U", "B"],
  ["D", "R"], ["D", "F"], ["D", "L"], ["D", "B"],
  ["F", "R"], ["F", "L"], ["B", "L"], ["B", "R"],
];

export class CubieCube {
  /** cp[i] = which corner piece sits in position i. */
  cp: number[];
  /** co[i] = clockwise twist (0..2) of the corner in position i. */
  co: number[];
  /** ep[i] = which edge piece sits in position i. */
  ep: number[];
  /** eo[i] = flip (0/1) of the edge in position i. */
  eo: number[];

  constructor(cp?: number[], co?: number[], ep?: number[], eo?: number[]) {
    this.cp = cp ? [...cp] : [0, 1, 2, 3, 4, 5, 6, 7];
    this.co = co ? [...co] : [0, 0, 0, 0, 0, 0, 0, 0];
    this.ep = ep ? [...ep] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    this.eo = eo ? [...eo] : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }

  clone(): CubieCube {
    return new CubieCube(this.cp, this.co, this.ep, this.eo);
  }

  /** this = this * other (apply `other` as a move to this state). */
  multiply(other: CubieCube): void {
    const cp = new Array<number>(8);
    const co = new Array<number>(8);
    for (let i = 0; i < 8; i++) {
      cp[i] = this.cp[other.cp[i]];
      co[i] = (this.co[other.cp[i]] + other.co[i]) % 3;
    }
    const ep = new Array<number>(12);
    const eo = new Array<number>(12);
    for (let i = 0; i < 12; i++) {
      ep[i] = this.ep[other.ep[i]];
      eo[i] = (this.eo[other.ep[i]] + other.eo[i]) % 2;
    }
    this.cp = cp; this.co = co; this.ep = ep; this.eo = eo;
  }

  isSolved(): boolean {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }
}

/** The six elementary clockwise face turns as cubie permutations. */
export const MOVE_CUBES: readonly CubieCube[] = [
  // U
  new CubieCube(
    [Corner.UBR, Corner.URF, Corner.UFL, Corner.ULB, Corner.DFR, Corner.DLF, Corner.DBL, Corner.DRB],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [Edge.UB, Edge.UR, Edge.UF, Edge.UL, Edge.DR, Edge.DF, Edge.DL, Edge.DB, Edge.FR, Edge.FL, Edge.BL, Edge.BR],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ),
  // R
  new CubieCube(
    [Corner.DFR, Corner.UFL, Corner.ULB, Corner.URF, Corner.DRB, Corner.DLF, Corner.DBL, Corner.UBR],
    [2, 0, 0, 1, 1, 0, 0, 2],
    [Edge.FR, Edge.UF, Edge.UL, Edge.UB, Edge.BR, Edge.DF, Edge.DL, Edge.DB, Edge.DR, Edge.FL, Edge.BL, Edge.UR],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ),
  // F
  new CubieCube(
    [Corner.UFL, Corner.DLF, Corner.ULB, Corner.UBR, Corner.URF, Corner.DFR, Corner.DBL, Corner.DRB],
    [1, 2, 0, 0, 2, 1, 0, 0],
    [Edge.UR, Edge.FL, Edge.UL, Edge.UB, Edge.DR, Edge.FR, Edge.DL, Edge.DB, Edge.UF, Edge.DF, Edge.BL, Edge.BR],
    [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
  ),
  // D
  new CubieCube(
    [Corner.URF, Corner.UFL, Corner.ULB, Corner.UBR, Corner.DLF, Corner.DBL, Corner.DRB, Corner.DFR],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [Edge.UR, Edge.UF, Edge.UL, Edge.UB, Edge.DF, Edge.DL, Edge.DB, Edge.DR, Edge.FR, Edge.FL, Edge.BL, Edge.BR],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ),
  // L
  new CubieCube(
    [Corner.URF, Corner.ULB, Corner.DBL, Corner.UBR, Corner.DFR, Corner.UFL, Corner.DLF, Corner.DRB],
    [0, 1, 2, 0, 0, 2, 1, 0],
    [Edge.UR, Edge.UF, Edge.BL, Edge.UB, Edge.DR, Edge.DF, Edge.FL, Edge.DB, Edge.FR, Edge.UL, Edge.DL, Edge.BR],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ),
  // B
  new CubieCube(
    [Corner.URF, Corner.UFL, Corner.UBR, Corner.DRB, Corner.DFR, Corner.DLF, Corner.ULB, Corner.DBL],
    [0, 0, 1, 2, 0, 0, 2, 1],
    [Edge.UR, Edge.UF, Edge.UL, Edge.BR, Edge.DR, Edge.DF, Edge.DL, Edge.BL, Edge.FR, Edge.FL, Edge.UB, Edge.DB],
    [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
  ),
];

/**
 * All 18 face moves as cubie cubes, indexed `face * 3 + (turns - 1)` with
 * faces in U R F D L B order (e.g. index 4 = R2, index 11 = D').
 */
export const ALL_MOVE_CUBES: readonly CubieCube[] = (() => {
  const out: CubieCube[] = [];
  for (let face = 0; face < 6; face++) {
    const cube = new CubieCube();
    for (let power = 0; power < 3; power++) {
      cube.multiply(MOVE_CUBES[face]);
      out.push(cube.clone());
    }
  }
  return out;
})();

export type FaceletConversionError =
  | { ok: false; reason: "INVALID_PIECE" }
  | { ok: false; reason: "DUPLICATE_PIECE" };

/**
 * Convert a facelet array to a CubieCube. Returns an error object when some
 * sticker combination does not correspond to a real corner/edge piece, or
 * when the same piece appears twice.
 */
export function faceletsToCubie(
  facelets: Facelets,
): { ok: true; cube: CubieCube } | FaceletConversionError {
  const cube = new CubieCube();
  cube.cp.fill(-1);
  cube.ep.fill(-1);

  for (let i = 0; i < 8; i++) {
    const [f0, f1, f2] = CORNER_FACELETS[i];
    const stickers: [Face, Face, Face] = [facelets[f0], facelets[f1], facelets[f2]];
    // Find the orientation: the U/D sticker identifies the twist.
    let ori = 0;
    for (; ori < 3; ori++) {
      if (stickers[ori] === "U" || stickers[ori] === "D") break;
    }
    if (ori === 3) return { ok: false, reason: "INVALID_PIECE" };
    const a = stickers[(ori + 1) % 3];
    const b = stickers[(ori + 2) % 3];
    const piece = CORNER_COLORS.findIndex(
      (c) => c[0] === stickers[ori] && c[1] === a && c[2] === b,
    );
    if (piece < 0) return { ok: false, reason: "INVALID_PIECE" };
    if (cube.cp.includes(piece)) return { ok: false, reason: "DUPLICATE_PIECE" };
    cube.cp[i] = piece;
    cube.co[i] = ori;
  }

  for (let i = 0; i < 12; i++) {
    const [f0, f1] = EDGE_FACELETS[i];
    const s0 = facelets[f0];
    const s1 = facelets[f1];
    let piece = EDGE_COLORS.findIndex((c) => c[0] === s0 && c[1] === s1);
    let flip = 0;
    if (piece < 0) {
      piece = EDGE_COLORS.findIndex((c) => c[0] === s1 && c[1] === s0);
      flip = 1;
    }
    if (piece < 0) return { ok: false, reason: "INVALID_PIECE" };
    if (cube.ep.includes(piece)) return { ok: false, reason: "DUPLICATE_PIECE" };
    cube.ep[i] = piece;
    cube.eo[i] = flip;
  }

  return { ok: true, cube };
}

/** Convert a CubieCube back to facelets (centers included). */
export function cubieToFacelets(cube: CubieCube): Facelets {
  const facelets = new Array<Face>(54);
  const faces: Face[] = ["U", "R", "F", "D", "L", "B"];
  for (let f = 0; f < 6; f++) facelets[f * 9 + 4] = faces[f];
  for (let i = 0; i < 8; i++) {
    const piece = cube.cp[i];
    const ori = cube.co[i];
    for (let n = 0; n < 3; n++) {
      facelets[CORNER_FACELETS[i][(n + ori) % 3]] = CORNER_COLORS[piece][n];
    }
  }
  for (let i = 0; i < 12; i++) {
    const piece = cube.ep[i];
    const flip = cube.eo[i];
    for (let n = 0; n < 2; n++) {
      facelets[EDGE_FACELETS[i][(n + flip) % 2]] = EDGE_COLORS[piece][n];
    }
  }
  return facelets;
}
