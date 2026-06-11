"use client";

/**
 * Global cube state (Zustand).
 *
 * Holds the facelet state being edited/scanned, the computed solution, and
 * scan progress. The solution page reads `facelets` + `solution`; the scanner
 * and the manual editor both write `facelets`.
 */

import { create } from "zustand";
import type { Face, Facelets, Move } from "@/types/cube";
import { applyMoves, randomScramble, solvedFacelets } from "@/lib/cube/moves";
import { validateFacelets } from "@/lib/cube/validation";
import type { ValidationResult } from "@/types/cube";

interface CubeStore {
  /** Current 54-sticker state being edited / scanned / solved. */
  facelets: Facelets;
  /** Solution for `facelets`, when computed. */
  solution: Move[] | null;
  /** Wall-clock the solver spent searching, in ms. */
  searchMs: number;
  /** Which faces have been captured by the scanner (face -> 9 stickers). */
  scannedFaces: Partial<Record<Face, Face[]>>;

  setFacelets: (facelets: Facelets) => void;
  setSticker: (index: number, face: Face) => void;
  resetCube: () => void;
  scrambleCube: () => Move[];
  setSolution: (moves: Move[], searchMs: number) => void;
  clearSolution: () => void;
  setScannedFace: (face: Face, stickers: Face[]) => void;
  clearScan: () => void;
  /** Assemble scanned faces into `facelets`; returns false if faces missing. */
  commitScan: () => boolean;
  validate: () => ValidationResult;
}

const FACE_OFFSET: Record<Face, number> = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 };

export const useCubeStore = create<CubeStore>()((set, get) => ({
  facelets: solvedFacelets(),
  solution: null,
  searchMs: 0,
  scannedFaces: {},

  setFacelets: (facelets) => set({ facelets: [...facelets], solution: null }),

  setSticker: (index, face) =>
    set((state) => {
      if (index % 9 === 4) return state; // centers are fixed
      const facelets = [...state.facelets];
      facelets[index] = face;
      return { facelets, solution: null };
    }),

  resetCube: () => set({ facelets: solvedFacelets(), solution: null }),

  scrambleCube: () => {
    const scramble = randomScramble();
    set({ facelets: applyMoves(solvedFacelets(), scramble), solution: null });
    return scramble;
  },

  setSolution: (moves, searchMs) => set({ solution: [...moves], searchMs }),
  clearSolution: () => set({ solution: null, searchMs: 0 }),

  setScannedFace: (face, stickers) =>
    set((state) => ({ scannedFaces: { ...state.scannedFaces, [face]: [...stickers] } })),

  clearScan: () => set({ scannedFaces: {} }),

  commitScan: () => {
    const { scannedFaces } = get();
    const faces: Face[] = ["U", "R", "F", "D", "L", "B"];
    if (faces.some((f) => !scannedFaces[f])) return false;
    const facelets = new Array<Face>(54);
    for (const face of faces) {
      const stickers = scannedFaces[face]!;
      for (let i = 0; i < 9; i++) facelets[FACE_OFFSET[face] + i] = stickers[i];
    }
    set({ facelets, solution: null });
    return true;
  },

  validate: () => validateFacelets(get().facelets),
}));
