import type { Metadata } from "next";
import { CubeEditor } from "@/features/editor/CubeEditor";

export const metadata: Metadata = {
  title: "Manual input",
  description: "Enter your Rubik's Cube sticker by sticker with the interactive editor.",
};

export default function ManualPage() {
  return (
    <div className="py-8">
      <h1 className="font-display mb-1 text-2xl font-bold tracking-tight sm:text-3xl">
        Manual input
      </h1>
      <p className="mb-8 max-w-xl text-sm text-muted">
        Recreate your cube on the unfolded layout below. The validator tells
        you instantly whether the configuration is possible.
      </p>
      <CubeEditor />
    </div>
  );
}
