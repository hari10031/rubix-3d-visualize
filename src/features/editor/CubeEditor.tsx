"use client";

/**
 * Manual cube input: an unfolded-cross editor where stickers are painted
 * with a selected palette color. Validation runs live and the user can only
 * proceed to the solver with a legal cube.
 */

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  AlertTriangle, Check, Eraser, Paintbrush, Play, Shuffle,
} from "lucide-react";
import type { Face } from "@/types/cube";
import { useCubeStore } from "@/store/cubeStore";
import { validateFacelets } from "@/lib/cube/validation";
import { FACE_HEX } from "@/components/cube3d/geometry";
import { FaceGrid } from "@/components/cube2d/FaceGrid";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const FACE_OFFSET: Record<Face, number> = { U: 0, R: 9, F: 18, D: 27, L: 36, B: 45 };
const PALETTE: { face: Face; name: string }[] = [
  { face: "U", name: "White" },
  { face: "R", name: "Red" },
  { face: "F", name: "Green" },
  { face: "D", name: "Yellow" },
  { face: "L", name: "Orange" },
  { face: "B", name: "Blue" },
];

export function CubeEditor() {
  const router = useRouter();
  const facelets = useCubeStore((s) => s.facelets);
  const setSticker = useCubeStore((s) => s.setSticker);
  const resetCube = useCubeStore((s) => s.resetCube);
  const scrambleCube = useCubeStore((s) => s.scrambleCube);
  const [brush, setBrush] = useState<Face>("U");

  const validation = useMemo(() => validateFacelets(facelets), [facelets]);
  const counts = useMemo(() => {
    const map = new Map<Face, number>();
    for (const f of facelets) map.set(f, (map.get(f) ?? 0) + 1);
    return map;
  }, [facelets]);

  const faceStickers = (face: Face) =>
    facelets.slice(FACE_OFFSET[face], FACE_OFFSET[face] + 9);

  const paint = (face: Face) => (cell: number) =>
    setSticker(FACE_OFFSET[face] + cell, brush);

  const handleSolve = () => {
    if (!validation.valid) {
      toast.error("This cube can't be solved yet", {
        description: validation.issues[0]?.message,
      });
      return;
    }
    router.push("/solve");
  };

  const handleScramble = () => {
    scrambleCube();
    toast.success("Cube scrambled", { description: "A random valid scramble was applied." });
  };

  const grid = (face: Face, label: string) => (
    <FaceGrid
      stickers={faceStickers(face)}
      onStickerClick={paint(face)}
      lockCenter
      label={`${label} face`}
    />
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      {/* Unfolded cube */}
      <Card className="overflow-x-auto">
        <CardTitle className="mb-1">Paint the cube</CardTitle>
        <p className="mb-5 text-sm text-muted">
          Pick a color, then click stickers. Centers are fixed — hold your cube
          white-up, green-front and copy what you see.
        </p>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-grid grid-cols-4 gap-3"
        >
          <div />
          {grid("U", "Up (white)")}
          <div />
          <div />
          {grid("L", "Left (orange)")}
          {grid("F", "Front (green)")}
          {grid("R", "Right (red)")}
          {grid("B", "Back (blue)")}
          <div />
          {grid("D", "Down (yellow)")}
          <div />
          <div />
        </motion.div>
      </Card>

      <div className="flex flex-col gap-6">
        {/* Palette */}
        <Card>
          <CardTitle className="mb-3 flex items-center gap-2">
            <Paintbrush className="size-4 text-accent" /> Color palette
          </CardTitle>
          <div className="grid grid-cols-3 gap-2">
            {PALETTE.map(({ face, name }) => {
              const count = counts.get(face) ?? 0;
              return (
                <button
                  key={face}
                  type="button"
                  onClick={() => setBrush(face)}
                  aria-pressed={brush === face}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl border p-2 transition-all",
                    brush === face
                      ? "border-accent bg-accent-soft shadow-[0_0_16px_rgba(163,255,79,0.25)]"
                      : "border-border-soft hover:bg-white/5",
                  )}
                >
                  <span
                    className="size-7 rounded-md border border-black/40"
                    style={{ backgroundColor: FACE_HEX[face] }}
                  />
                  <span className="text-[10px] text-muted">
                    {name} <span className={count > 9 ? "text-sticker-red" : ""}>{count}/9</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Validation status */}
        <Card aria-live="polite">
          <CardTitle className="mb-3">Validation</CardTitle>
          {validation.valid ? (
            <Badge variant="success">
              <Check /> Valid, solvable cube
            </Badge>
          ) : (
            <div className="flex flex-col gap-3">
              <Badge variant="error">
                <AlertTriangle /> {validation.issues.length} issue{validation.issues.length > 1 ? "s" : ""} found
              </Badge>
              <ul className="flex flex-col gap-2 text-xs leading-relaxed text-muted">
                {validation.issues.map((issue, i) => (
                  <li key={i} className="rounded-lg bg-white/4 p-2.5">
                    <span className="text-foreground">{issue.message}</span>
                    {issue.suggestion && <p className="mt-1">{issue.suggestion}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleSolve} disabled={!validation.valid} className="flex-1">
            <Play /> Solve
          </Button>
          <Button variant="secondary" onClick={handleScramble}>
            <Shuffle /> Scramble
          </Button>
          <Button variant="ghost" onClick={resetCube} aria-label="Reset to solved">
            <Eraser /> Reset
          </Button>
        </div>
      </div>
    </div>
  );
}
