import type { Metadata } from "next";
import { CameraScanner } from "@/features/scanner/CameraScanner";

export const metadata: Metadata = {
  title: "Scan your cube",
  description: "Scan all six faces of your Rubik's Cube with the camera.",
};

export default function ScanPage() {
  return (
    <div className="py-8">
      <h1 className="font-display mb-1 text-2xl font-bold tracking-tight sm:text-3xl">
        Scan your cube
      </h1>
      <p className="mb-8 max-w-xl text-sm text-muted">
        Hold the cube inside the grid in good light. Each face is captured
        automatically once the reading is stable — or press capture yourself.
      </p>
      <CameraScanner />
    </div>
  );
}
