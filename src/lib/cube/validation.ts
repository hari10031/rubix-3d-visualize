/**
 * Cube state validation.
 *
 * Checks, in order of increasing depth:
 *  1. every color appears exactly 9 times,
 *  2. centers form the fixed reference scheme,
 *  3. every corner/edge sticker combination is a real piece (no duplicates),
 *  4. the configuration is reachable: corner twist sum ≡ 0 (mod 3),
 *     edge flip sum ≡ 0 (mod 2), and corner/edge permutation parities match.
 *
 * Only 1 in 12 random sticker arrangements is actually solvable, so these
 * checks are essential before handing a cube to the solver.
 */

import type { Face, Facelets, ValidationIssue, ValidationResult } from "@/types/cube";
import { FACES } from "@/types/cube";
import { CubieCube, faceletsToCubie } from "@/lib/cube/cubie";

const FACE_LABEL: Record<Face, string> = {
  U: "White (Up)",
  R: "Red (Right)",
  F: "Green (Front)",
  D: "Yellow (Down)",
  L: "Orange (Left)",
  B: "Blue (Back)",
};

function permutationParity(perm: readonly number[]): number {
  let inversions = 0;
  for (let i = 0; i < perm.length; i++) {
    for (let j = i + 1; j < perm.length; j++) {
      if (perm[i] > perm[j]) inversions++;
    }
  }
  return inversions % 2;
}

export function validateFacelets(facelets: Facelets): ValidationResult {
  const issues: ValidationIssue[] = [];

  if (facelets.length !== 54 || facelets.some((f) => !FACES.includes(f))) {
    return {
      valid: false,
      issues: [{
        code: "INCOMPLETE",
        message: "The cube is not fully defined yet.",
        suggestion: "Assign a color to all 54 stickers before solving.",
      }],
    };
  }

  // 1. Color counts.
  const counts = new Map<Face, number>();
  for (const f of facelets) counts.set(f, (counts.get(f) ?? 0) + 1);
  for (const face of FACES) {
    const n = counts.get(face) ?? 0;
    if (n !== 9) {
      issues.push({
        code: "COLOR_COUNT",
        message: `${FACE_LABEL[face]} appears ${n} time${n === 1 ? "" : "s"} instead of 9.`,
        suggestion: n > 9
          ? `Re-check the faces — ${FACE_LABEL[face].toLowerCase()} stickers were detected too often.`
          : `Some ${FACE_LABEL[face].toLowerCase()} stickers are missing or misread.`,
      });
    }
  }
  if (issues.length > 0) return { valid: false, issues };

  // 2. Centers must match the reference scheme (they are fixed on a real cube).
  for (let f = 0; f < 6; f++) {
    if (facelets[f * 9 + 4] !== FACES[f]) {
      issues.push({
        code: "CENTER_CONFLICT",
        message: `The center of the ${FACE_LABEL[FACES[f]]} face is wrong.`,
        suggestion: "Centers never move on a real cube — hold the cube in the standard orientation (white up, green front) and rescan.",
      });
    }
  }
  if (issues.length > 0) return { valid: false, issues };

  // 3. Piece-level structure.
  const converted = faceletsToCubie(facelets);
  if (!converted.ok) {
    issues.push(
      converted.reason === "INVALID_PIECE"
        ? {
            code: "INVALID_PIECE",
            message: "Some piece has an impossible color combination (for example two stickers of the same color, or colors from opposite faces).",
            suggestion: "Find the highlighted face with misread stickers and correct them — adjacent stickers of one piece can never share a color.",
          }
        : {
            code: "INVALID_PIECE",
            message: "The same piece appears more than once on the cube.",
            suggestion: "Two stickers were probably swapped during scanning. Re-check faces with similar colors (red vs. orange is the usual culprit).",
          },
    );
    return { valid: false, issues };
  }

  // 4. Solvability laws.
  const cube: CubieCube = converted.cube;
  const twist = cube.co.reduce((a, b) => a + b, 0) % 3;
  if (twist !== 0) {
    issues.push({
      code: "CORNER_TWIST",
      message: "Corner twist error: the corners are rotated in a way that cannot be reached by legal moves.",
      suggestion: "One corner is misread (or physically twisted). Rotate one corner's colors in the editor and validate again.",
    });
  }
  const flip = cube.eo.reduce((a, b) => a + b, 0) % 2;
  if (flip !== 0) {
    issues.push({
      code: "EDGE_FLIP",
      message: "Edge flip error: an odd number of edges are flipped, which is impossible on a real cube.",
      suggestion: "One edge piece has its two colors swapped. Swap the two stickers of a suspect edge and validate again.",
    });
  }
  if (permutationParity(cube.cp) !== permutationParity(cube.ep)) {
    issues.push({
      code: "PERMUTATION_PARITY",
      message: "Permutation parity error: two pieces are swapped, which cannot happen through legal moves.",
      suggestion: "Two similar-looking pieces were probably mixed up during input. Double-check pieces that share colors.",
    });
  }

  return { valid: issues.length === 0, issues };
}
