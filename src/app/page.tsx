import {
  Box, Camera, Cpu, Gauge, Pencil, ScanLine, ShieldCheck, Smartphone, Wand2,
} from "lucide-react";
import { HomeHero } from "@/features/home/HomeHero";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Camera,
    title: "Camera scanning",
    description:
      "Point your camera at each face — stickers are detected in real time with HSV color classification and OpenCV-assisted smoothing.",
  },
  {
    icon: Cpu,
    title: "Kociemba two-phase solver",
    description:
      "A full TypeScript implementation with coordinate move tables and pruning tables, returning ~20-move solutions in under two seconds.",
  },
  {
    icon: Box,
    title: "Interactive 3D playback",
    description:
      "Watch every turn animate on a 3D cube. Orbit it freely, step forward and back, and tune the playback speed.",
  },
  {
    icon: ShieldCheck,
    title: "Deep validation",
    description:
      "Color counts, impossible pieces, corner twist, edge flip and permutation parity are all checked — with concrete fix suggestions.",
  },
  {
    icon: Wand2,
    title: "Tutorial mode",
    description:
      "Every move is spelled out in plain language with a progress indicator, so you can follow along on your real cube.",
  },
  {
    icon: Smartphone,
    title: "Built for your pocket",
    description:
      "Mobile-first layouts, touch-friendly controls and a solver that runs entirely on-device — no server, no uploads.",
  },
];

const STEPS = [
  {
    icon: ScanLine,
    title: "1 · Capture",
    description:
      "Scan all six faces with the camera, or paint the stickers in the manual editor.",
  },
  {
    icon: Cpu,
    title: "2 · Compute",
    description:
      "The two-phase algorithm searches billions of positions through pruned coordinate spaces — in your browser.",
  },
  {
    icon: Gauge,
    title: "3 · Follow along",
    description:
      "Play the solution in 3D at your own pace until the very last turn clicks into place.",
  },
];

export default function HomePage() {
  return (
    <>
      <HomeHero />

      {/* Features */}
      <section className="py-12" aria-labelledby="features-heading">
        <h2
          id="features-heading"
          className="font-display mb-8 text-center text-2xl font-bold tracking-tight sm:text-3xl"
        >
          Everything a cube needs
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="transition-transform hover:-translate-y-1">
              <span className="mb-3 grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
                <Icon className="size-5" />
              </span>
              <CardTitle className="mb-1.5">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="py-12" aria-labelledby="how-heading">
        <h2
          id="how-heading"
          className="font-display mb-8 text-center text-2xl font-bold tracking-tight sm:text-3xl"
        >
          How it works
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="text-center">
              <span className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-white/5 text-cyan">
                <Icon className="size-6" />
              </span>
              <CardTitle className="mb-1.5">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </Card>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-12">
        <Card className="glass-strong flex flex-col items-center gap-4 py-10 text-center">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">
            Grab your cube. <span className="text-accent">Let&apos;s go.</span>
          </h2>
          <p className="max-w-md text-sm text-muted">
            From hopeless scramble to solved in about twenty turns — guided the whole way.
          </p>
          <div className="flex gap-3">
            <a
              href="/scan"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-7 font-medium text-[#0b1402] shadow-[0_0_24px_rgba(163,255,79,0.35)] transition-all hover:shadow-[0_0_36px_rgba(163,255,79,0.55)]"
            >
              <Camera className="size-5" /> Start solving
            </a>
            <a
              href="/manual"
              className="glass inline-flex h-12 items-center gap-2 rounded-full px-7 font-medium transition-colors hover:bg-white/10"
            >
              <Pencil className="size-5" /> Manual input
            </a>
          </div>
        </Card>
      </section>
    </>
  );
}
