"use client";

/**
 * Lazy loader for OpenCV.js.
 *
 * OpenCV.js is ~8 MB of WASM, so it is never part of the bundle: it is
 * injected as a script tag on demand and used as a progressive enhancement
 * (Gaussian smoothing of the sampled frame before color classification).
 * When it is unavailable — offline, slow networks, blocked CDN — the scanner
 * silently falls back to plain canvas sampling, which works well in practice.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

const OPENCV_URL =
  process.env.NEXT_PUBLIC_OPENCV_URL ?? "https://docs.opencv.org/4.10.0/opencv.js";

declare global {
  interface Window {
    cv?: any;
  }
}

let loadPromise: Promise<any | null> | null = null;

/** Resolves with the `cv` namespace, or null when OpenCV cannot be loaded. */
export function loadOpenCV(timeoutMs = 20000): Promise<any | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.cv?.Mat) return Promise.resolve(window.cv);
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(null), timeoutMs);
    const finish = (value: any | null) => {
      window.clearTimeout(timer);
      resolve(value);
    };

    const script = document.createElement("script");
    script.src = OPENCV_URL;
    script.async = true;
    script.onload = () => {
      const cv = window.cv;
      if (!cv) return finish(null);
      if (cv.Mat) return finish(cv);
      // Emscripten runtime needs a moment after script load.
      cv.onRuntimeInitialized = () => finish(window.cv ?? null);
    };
    script.onerror = () => finish(null);
    document.head.appendChild(script);
  });
  return loadPromise;
}

/**
 * Blur the canvas in place with OpenCV (noise reduction before sampling).
 * No-op when `cv` is null.
 */
export function smoothCanvas(cv: any | null, canvas: HTMLCanvasElement): void {
  if (!cv) return;
  let src: any = null;
  try {
    src = cv.imread(canvas);
    cv.GaussianBlur(src, src, new cv.Size(7, 7), 0, 0, cv.BORDER_DEFAULT);
    cv.imshow(canvas, src);
  } catch {
    // Enhancement only — sampling proceeds on the raw frame.
  } finally {
    src?.delete?.();
  }
}
