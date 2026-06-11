"use client";

/**
 * Camera cube scanner.
 *
 * Streams the device camera, samples a centered 3×3 grid a few times per
 * second and classifies each cell into a cube color. When the reading is
 * stable (and the detected center matches the face being scanned) the face is
 * captured automatically; a manual capture button is always available.
 *
 * Faces are scanned in the order F, R, B, L, U, D with explicit holding
 * instructions chosen so the camera image maps row-major onto the Kociemba
 * facelet layout with no reorientation math.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  Camera, CameraOff, Check, Pencil, Play, RefreshCw, ScanLine,
} from "lucide-react";
import type { Face } from "@/types/cube";
import { useCubeStore } from "@/store/cubeStore";
import { validateFacelets } from "@/lib/cube/validation";
import { sameSample, sampleGrid } from "@/lib/scanner/colorDetection";
import { loadOpenCV, smoothCanvas } from "@/lib/opencv/loader";
import { FACE_HEX } from "@/components/cube3d/geometry";
import { FaceGrid } from "@/components/cube2d/FaceGrid";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface ScanStep {
  face: Face;
  color: string;
  instruction: string;
}

const SCAN_STEPS: ScanStep[] = [
  { face: "F", color: "green", instruction: "Point the GREEN center at the camera, WHITE center on top." },
  { face: "R", color: "red", instruction: "Turn the cube left so the RED center faces the camera. Keep WHITE on top." },
  { face: "B", color: "blue", instruction: "Keep turning: BLUE center toward the camera, WHITE still on top." },
  { face: "L", color: "orange", instruction: "One more turn: ORANGE center toward the camera, WHITE on top." },
  { face: "U", color: "white", instruction: "Tilt the cube down: WHITE center toward the camera, GREEN center at the bottom." },
  { face: "D", color: "yellow", instruction: "Tilt the cube up: YELLOW center toward the camera, GREEN center at the top." },
];

const STABLE_FRAMES = 6;
const SAMPLE_INTERVAL_MS = 140;

type CameraState = "starting" | "active" | "denied" | "unavailable";

export function CameraScanner() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cvRef = useRef<unknown>(null);
  const lastSampleRef = useRef<Face[] | null>(null);
  const stableCountRef = useRef(0);
  const capturedRef = useRef(false);

  const [cameraState, setCameraState] = useState<CameraState>("starting");
  const [stepIndex, setStepIndex] = useState(0);
  const [liveColors, setLiveColors] = useState<Face[] | null>(null);
  const [stability, setStability] = useState(0);

  const scannedFaces = useCubeStore((s) => s.scannedFaces);
  const setScannedFace = useCubeStore((s) => s.setScannedFace);
  const clearScan = useCubeStore((s) => s.clearScan);
  const commitScan = useCubeStore((s) => s.commitScan);

  const step = SCAN_STEPS[Math.min(stepIndex, SCAN_STEPS.length - 1)];
  const allCaptured = SCAN_STEPS.every(({ face }) => scannedFaces[face]);
  const centerMatches = liveColors?.[4] === step.face;

  /* ---------------------------------------------------------------- */
  /* Camera lifecycle                                                  */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState("unavailable");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraState("active");
      } catch {
        if (!cancelled) setCameraState("denied");
      }
    }

    start();
    // OpenCV is a progressive enhancement; ignore load failures.
    loadOpenCV().then((cv) => { cvRef.current = cv; });

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  /* ---------------------------------------------------------------- */
  /* Capture                                                           */
  /* ---------------------------------------------------------------- */

  const capture = useCallback(
    (colors: Face[], auto: boolean) => {
      if (capturedRef.current) return;
      capturedRef.current = true;
      setScannedFace(step.face, colors);
      if (navigator.vibrate) navigator.vibrate(40);
      toast.success(`${step.color.toUpperCase()} face captured${auto ? "" : " (manual)"}`);
      setStepIndex((i) => Math.min(i + 1, SCAN_STEPS.length));
      // Allow the next face to be captured after a short cool-down so the
      // same frame is not reused while the user rotates the cube.
      setTimeout(() => {
        capturedRef.current = false;
        stableCountRef.current = 0;
        lastSampleRef.current = null;
        setStability(0);
      }, 900);
    },
    [setScannedFace, step.color, step.face],
  );

  /* ---------------------------------------------------------------- */
  /* Sampling loop                                                     */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (cameraState !== "active" || allCaptured) return;

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;

      if (!canvasRef.current) canvasRef.current = document.createElement("canvas");
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0);
      smoothCanvas(cvRef.current, canvas);

      const size = Math.min(canvas.width, canvas.height) * 0.55;
      const region = {
        x: (canvas.width - size) / 2,
        y: (canvas.height - size) / 2,
        size,
      };
      const { colors } = sampleGrid(ctx, region);
      setLiveColors(colors);

      if (lastSampleRef.current && sameSample(lastSampleRef.current, colors)) {
        stableCountRef.current++;
      } else {
        stableCountRef.current = 0;
      }
      lastSampleRef.current = colors;
      setStability(Math.min(1, stableCountRef.current / STABLE_FRAMES));

      // Auto-capture when the reading is steady and the center is right.
      if (stableCountRef.current >= STABLE_FRAMES && colors[4] === SCAN_STEPS[stepIndex]?.face) {
        capture(colors, true);
      }
    }, SAMPLE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [cameraState, allCaptured, stepIndex, capture]);

  /* ---------------------------------------------------------------- */
  /* Actions                                                           */
  /* ---------------------------------------------------------------- */

  /** Drop a captured face and jump the scanner back to it. */
  const clearFace = (face: Face) => {
    const index = SCAN_STEPS.findIndex((s) => s.face === face);
    useCubeStore.setState((state) => {
      const next = { ...state.scannedFaces };
      delete next[face];
      return { scannedFaces: next };
    });
    setStepIndex(index);
    stableCountRef.current = 0;
    lastSampleRef.current = null;
  };

  const restart = () => {
    clearScan();
    setStepIndex(0);
    stableCountRef.current = 0;
    lastSampleRef.current = null;
    setStability(0);
  };

  const finish = (destination: "/solve" | "/manual") => {
    if (!commitScan()) {
      toast.error("Some faces are missing — finish scanning first.");
      return;
    }
    if (destination === "/solve") {
      const validation = validateFacelets(useCubeStore.getState().facelets);
      if (!validation.valid) {
        toast.error("Scan needs corrections", {
          description: `${validation.issues[0]?.message} Fix it in the editor.`,
        });
        router.push("/manual");
        return;
      }
    }
    router.push(destination);
  };

  /* ---------------------------------------------------------------- */
  /* Render                                                            */
  /* ---------------------------------------------------------------- */

  if (cameraState === "denied" || cameraState === "unavailable") {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CameraOff className="mx-auto mb-3 size-8 text-sticker-red" />
        <CardTitle className="mb-2">
          {cameraState === "denied" ? "Camera access denied" : "No camera available"}
        </CardTitle>
        <p className="mb-5 text-sm text-muted">
          {cameraState === "denied"
            ? "Allow camera access in your browser settings and reload, or enter your cube manually."
            : "This device has no usable camera. You can still enter your cube manually."}
        </p>
        <div className="flex justify-center gap-2">
          <Button variant="secondary" onClick={() => window.location.reload()}>
            <RefreshCw /> Retry
          </Button>
          <Button onClick={() => router.push("/manual")}>
            <Pencil /> Manual input
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      {/* Camera feed + overlay */}
      <Card className="relative overflow-hidden p-0">
        <video
          ref={videoRef}
          playsInline
          muted
          className="aspect-[4/3] w-full bg-black object-cover"
        />
        {cameraState === "starting" && (
          <div className="absolute inset-0 grid place-items-center bg-black/60 text-sm text-muted">
            <span className="flex items-center gap-2">
              <Camera className="size-4 animate-pulse" /> Starting camera…
            </span>
          </div>
        )}
        {/* 3×3 overlay grid with live detection swatches */}
        {cameraState === "active" && !allCaptured && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div
              className={cn(
                "relative grid aspect-square w-[55%] grid-cols-3 gap-1 rounded-xl border-2 p-1 transition-colors",
                centerMatches ? "border-accent" : "border-white/50",
              )}
            >
              {Array.from({ length: 9 }, (_, i) => (
                <div key={i} className="relative rounded-md border border-white/30">
                  {liveColors && (
                    <span
                      className="absolute bottom-1 right-1 size-3 rounded-full border border-black/50"
                      style={{ backgroundColor: FACE_HEX[liveColors[i]] }}
                    />
                  )}
                </div>
              ))}
              {/* stability ring */}
              <div className="absolute -bottom-8 left-0 right-0">
                <Progress value={stability * 100} />
              </div>
            </div>
          </div>
        )}
        {allCaptured && (
          <div className="absolute inset-0 grid place-items-center bg-black/70">
            <div className="text-center">
              <Check className="mx-auto mb-2 size-10 text-accent" />
              <p className="font-display text-lg font-semibold">All six faces captured</p>
            </div>
          </div>
        )}
      </Card>

      <div className="flex flex-col gap-6">
        {/* Instructions */}
        <Card aria-live="polite">
          <CardTitle className="mb-2 flex items-center gap-2">
            <ScanLine className="size-4 text-accent" />
            {allCaptured ? "Scan complete" : `Scan face ${stepIndex + 1} of 6`}
          </CardTitle>
          {!allCaptured && (
            <motion.div key={stepIndex} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <p className="text-sm leading-relaxed text-muted">{step.instruction}</p>
              <div className="mt-3 flex items-center gap-2">
                <span
                  className="size-4 rounded border border-black/40"
                  style={{ backgroundColor: FACE_HEX[step.face] }}
                />
                <Badge variant={centerMatches ? "success" : "warning"}>
                  {centerMatches
                    ? "Center detected — hold steady"
                    : `Looking for the ${step.color} center…`}
                </Badge>
              </div>
            </motion.div>
          )}
          {allCaptured && (
            <p className="text-sm text-muted">
              Review the captured faces below. Tap a face to rescan it, fix details in the
              editor, or go straight to the solution.
            </p>
          )}
        </Card>

        {/* Face progress */}
        <Card>
          <CardTitle className="mb-3">Captured faces</CardTitle>
          <div className="grid grid-cols-6 gap-2">
            {SCAN_STEPS.map(({ face, color }, i) => {
              const captured = scannedFaces[face];
              return (
                <button
                  key={face}
                  type="button"
                  onClick={() => captured && clearFace(face)}
                  title={captured ? `Retake ${color} face` : `${color} face — not scanned yet`}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg p-1.5 transition-colors",
                    i === stepIndex && !allCaptured && "bg-accent-soft",
                    captured && "hover:bg-white/10",
                  )}
                >
                  {captured && captured.length === 9 ? (
                    <FaceGrid stickers={captured} size="xs" />
                  ) : (
                    <span
                      className="grid size-[3.25rem] place-items-center rounded-md border border-dashed border-white/20 text-[9px] uppercase text-muted"
                    >
                      {color.slice(0, 3)}
                    </span>
                  )}
                  {captured ? (
                    <Check className="size-3 text-accent" />
                  ) : (
                    <span className="size-3" />
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          {!allCaptured ? (
            <>
              <Button
                onClick={() => liveColors && capture(liveColors, false)}
                disabled={!liveColors || cameraState !== "active"}
                className="flex-1"
              >
                <Camera /> Capture face
              </Button>
              <Button
                variant="secondary"
                onClick={() => clearFace(SCAN_STEPS[stepIndex - 1].face)}
                disabled={stepIndex === 0}
              >
                <RefreshCw /> Retake last
              </Button>
              <Button variant="ghost" onClick={restart} disabled={stepIndex === 0}>
                Restart
              </Button>
            </>
          ) : (
            <>
              <Button onClick={() => finish("/solve")} className="flex-1">
                <Play /> Solve it
              </Button>
              <Button variant="secondary" onClick={() => finish("/manual")}>
                <Pencil /> Review in editor
              </Button>
              <Button variant="ghost" onClick={restart}>
                <RefreshCw /> Retake all
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
