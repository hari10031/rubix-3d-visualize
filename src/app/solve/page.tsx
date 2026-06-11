import type { Metadata } from "next";
import { SolveView } from "@/features/solution/SolveView";

export const metadata: Metadata = {
  title: "Solution",
  description: "Watch the step-by-step solution for your Rubik's Cube in 3D.",
};

export default function SolvePage() {
  return (
    <div className="py-8">
      <h1 className="font-display mb-1 text-2xl font-bold tracking-tight sm:text-3xl">
        Solution
      </h1>
      <p className="mb-8 max-w-xl text-sm text-muted">
        Follow the moves on the 3D cube and on your real one. White faces up,
        green faces you.
      </p>
      <SolveView />
    </div>
  );
}
