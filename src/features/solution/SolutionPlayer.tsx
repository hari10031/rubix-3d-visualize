"use client";

/**
 * Solution playback: 3D animation of the move sequence with play/pause,
 * stepping, speed control, a clickable move timeline and a tutorial panel
 * explaining the current move.
 */

import { useCallback, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import {
  ChevronLeft, ChevronRight, Clock, Gauge, ListOrdered, Pause, Play, RotateCcw,
} from "lucide-react";
import type { Facelets, Move } from "@/types/cube";
import { applyMove } from "@/lib/cube/moves";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const CubeViewer = dynamic(() => import("@/components/cube3d/CubeViewer"), {
  ssr: false,
  loading: () => (
    <div className="grid aspect-square w-full place-items-center text-sm text-muted">
      Loading 3D viewer…
    </div>
  ),
});

const FACE_WORD: Record<string, string> = {
  U: "Up (top)", D: "Down (bottom)", R: "Right", L: "Left", F: "Front", B: "Back",
};

/** Human explanation of a move for tutorial mode. */
export function explainMove(move: Move): string {
  const face = FACE_WORD[move[0]];
  if (move.endsWith("2")) return `Turn the ${face} face 180°.`;
  if (move.endsWith("'")) return `Turn the ${face} face counter-clockwise 90°.`;
  return `Turn the ${face} face clockwise 90°.`;
}

export interface SolutionPlayerProps {
  /** The scrambled start state. */
  startFacelets: Facelets;
  moves: Move[];
  /** Solver search time, for the stats panel. */
  searchMs?: number;
}

export function SolutionPlayer({ startFacelets, moves, searchMs }: SolutionPlayerProps) {
  // states[k] = cube after the first k moves.
  const states = useMemo(() => {
    const list: Facelets[] = [startFacelets];
    for (const move of moves) list.push(applyMove(list[list.length - 1], move));
    return list;
  }, [startFacelets, moves]);

  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [speed, setSpeed] = useState(2);
  const singleStepRef = useRef(false);

  // Reset playback when a new solution arrives (adjust-state-during-render).
  const [prevStates, setPrevStates] = useState(states);
  if (prevStates !== states) {
    setPrevStates(states);
    setStep(0);
    setPlaying(false);
    setAnimating(false);
  }

  const atEnd = step >= moves.length;
  const animatingMove = animating && !atEnd ? moves[step] : null;

  const handleMoveComplete = useCallback(() => {
    setStep((s) => {
      const next = Math.min(s + 1, moves.length);
      if (next >= moves.length || singleStepRef.current) {
        setPlaying(false);
        setAnimating(false);
        singleStepRef.current = false;
      }
      return next;
    });
  }, [moves.length]);

  const play = () => {
    if (atEnd) setStep(0);
    singleStepRef.current = false;
    setPlaying(true);
    setAnimating(true);
  };
  const pause = () => {
    // Let the in-flight turn finish as a single step.
    singleStepRef.current = true;
    setPlaying(false);
  };
  const stepForward = () => {
    if (atEnd || animating) return;
    singleStepRef.current = true;
    setAnimating(true);
  };
  const stepBack = () => {
    if (animating) return;
    setStep((s) => Math.max(0, s - 1));
  };
  const reset = () => {
    setPlaying(false);
    setAnimating(false);
    singleStepRef.current = false;
    setStep(0);
  };
  const jumpTo = (index: number) => {
    if (animating) return;
    setStep(index);
  };

  const progressPct = moves.length === 0 ? 100 : (step / moves.length) * 100;
  const estimatedSeconds = Math.ceil(moves.length / speed);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      {/* 3D viewer */}
      <Card className="relative overflow-hidden p-0">
        <CubeViewer
          facelets={states[step]}
          animatingMove={animatingMove}
          speed={speed}
          onMoveComplete={handleMoveComplete}
          className="aspect-square w-full"
        />
        <div className="pointer-events-none absolute left-4 top-4 flex gap-2">
          <Badge variant="accent">
            <ListOrdered /> {step}/{moves.length}
          </Badge>
          {atEnd && moves.length > 0 && <Badge variant="success">Solved 🎉</Badge>}
        </div>
      </Card>

      <div className="flex flex-col gap-6">
        {/* Tutorial panel */}
        <Card aria-live="polite">
          <CardTitle className="mb-3">
            {atEnd ? "Done!" : `Step ${step + 1} of ${moves.length}`}
          </CardTitle>
          {atEnd ? (
            <p className="text-sm text-muted">
              {moves.length === 0
                ? "This cube is already solved."
                : "All moves executed — your cube should now be solved."}
            </p>
          ) : (
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-4"
            >
              <span className="font-mono text-4xl font-bold text-accent text-glow">
                {moves[step]}
              </span>
              <p className="text-sm leading-relaxed text-muted">{explainMove(moves[step])}</p>
            </motion.div>
          )}
          <div className="mt-4 flex items-center gap-3">
            <Progress value={progressPct} className="flex-1" />
            <span className="text-xs text-muted">{moves.length - step} left</span>
          </div>
        </Card>

        {/* Controls */}
        <Card>
          <div className="flex items-center justify-center gap-2">
            <Button variant="secondary" size="icon" onClick={reset} aria-label="Reset animation">
              <RotateCcw />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={stepBack}
              disabled={step === 0 || animating}
              aria-label="Previous step"
            >
              <ChevronLeft />
            </Button>
            <Button
              size="lg"
              onClick={playing ? pause : play}
              disabled={moves.length === 0}
              aria-label={playing ? "Pause" : "Play"}
              className="min-w-28"
            >
              {playing ? <Pause /> : <Play />}
              {playing ? "Pause" : atEnd ? "Replay" : "Play"}
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={stepForward}
              disabled={atEnd || animating}
              aria-label="Next step"
            >
              <ChevronRight />
            </Button>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Gauge className="size-4 text-muted" />
            <input
              type="range"
              className="slider flex-1"
              min={0.5}
              max={4}
              step={0.5}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              aria-label="Animation speed"
            />
            <span className="w-10 text-right font-mono text-xs text-muted">{speed}×</span>
          </div>
        </Card>

        {/* Move timeline + stats */}
        <Card>
          <CardTitle className="mb-3">Solution</CardTitle>
          <div className="thin-scroll flex max-h-36 flex-wrap gap-1.5 overflow-y-auto font-mono text-sm">
            {moves.map((move, i) => (
              <button
                key={i}
                type="button"
                onClick={() => jumpTo(i)}
                aria-label={`Jump to move ${i + 1}: ${move}`}
                className={cn(
                  "min-w-9 rounded-md border px-1.5 py-1 transition-colors",
                  i === step && !atEnd
                    ? "border-accent bg-accent-soft text-accent"
                    : i < step
                      ? "border-transparent bg-white/4 text-muted line-through"
                      : "border-border-soft hover:bg-white/10",
                )}
              >
                {move}
              </button>
            ))}
            {moves.length === 0 && (
              <span className="text-xs text-muted">Already solved — no moves needed.</span>
            )}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/4 p-3">
              <p className="font-display text-xl font-bold text-accent">{moves.length}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted">moves</p>
            </div>
            <div className="rounded-xl bg-white/4 p-3">
              <p className="font-display text-xl font-bold">{estimatedSeconds}s</p>
              <p className="text-[10px] uppercase tracking-wider text-muted">
                <Clock className="mr-0.5 inline size-3" />
                est. playback
              </p>
            </div>
            <div className="rounded-xl bg-white/4 p-3">
              <p className="font-display text-xl font-bold">{searchMs ?? 0}ms</p>
              <p className="text-[10px] uppercase tracking-wider text-muted">search time</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
