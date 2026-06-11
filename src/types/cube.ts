/**
 * Core cube domain types.
 *
 * Facelet model: the cube is a flat array of 54 stickers, indexed face by
 * face in the order U, R, F, D, L, B (9 stickers each, row-major within a
 * face). This matches the classic Kociemba facelet convention:
 *
 *              |  U1 U2 U3  |
 *              |  U4 U5 U6  |
 *              |  U7 U8 U9  |
 *  L1 L2 L3 |  F1 F2 F3  |  R1 R2 R3  |  B1 B2 B3
 *  ...      |  ...       |  ...       |  ...
 *              |  D1 D2 D3  |
 *              |  ...       |
 */

/** The six faces of the cube, in Kociemba facelet order. */
export const FACES = ["U", "R", "F", "D", "L", "B"] as const;
export type Face = (typeof FACES)[number];

/** Sticker colors of a standard (BOY) color-scheme cube. */
export const CUBE_COLORS = [
  "white",
  "red",
  "green",
  "yellow",
  "orange",
  "blue",
] as const;
export type CubeColor = (typeof CUBE_COLORS)[number];

/** 54 stickers, faces in U R F D L B order, row-major per face. */
export type Facelets = Face[];

/** Quarter/half turn of one of the six faces in standard notation. */
export type Move =
  | "U" | "U2" | "U'"
  | "R" | "R2" | "R'"
  | "F" | "F2" | "F'"
  | "D" | "D2" | "D'"
  | "L" | "L2" | "L'"
  | "B" | "B2" | "B'";

export interface ValidationIssue {
  /** Machine-readable code for the failure class. */
  code:
    | "COLOR_COUNT"
    | "CENTER_CONFLICT"
    | "INVALID_PIECE"
    | "CORNER_TWIST"
    | "EDGE_FLIP"
    | "PERMUTATION_PARITY"
    | "INCOMPLETE";
  /** Human-readable description shown in the UI. */
  message: string;
  /** Optional hint on how to fix the problem. */
  suggestion?: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

export interface SolveResult {
  moves: Move[];
  /** Milliseconds the search took (excludes one-time table generation). */
  searchMs: number;
}

/** Messages exchanged with the solver Web Worker. */
export type SolverRequest =
  | { type: "init" }
  | { type: "solve"; facelets: Facelets; maxLength?: number; timeBudgetMs?: number };

export type SolverResponse =
  | { type: "ready" }
  | { type: "progress"; stage: string }
  | { type: "solved"; result: SolveResult }
  | { type: "error"; message: string };
