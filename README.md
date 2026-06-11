# CubeLab — Rubik's Cube Solver

A production-ready Rubik's Cube solver web app: scan your cube with the camera (or enter it manually), get a near-optimal solution from a full TypeScript implementation of the **Kociemba two-phase algorithm**, and follow it move-by-move on an interactive 3D cube.

Everything runs **100% in the browser** — no server, no uploads.

## Tech stack

- **Next.js 16** (App Router) + **TypeScript** (strict)
- **Tailwind CSS v4** + shadcn-style UI components (cva + tailwind-merge)
- **React Three Fiber / drei / three.js** — 3D cube rendering & layer animation
- **Framer Motion** — UI animation
- **Zustand** — global cube state
- **OpenCV.js** (lazy-loaded, optional) + Canvas API — camera color detection
- **Web Worker** — solver runs off the main thread
- **sonner** — toast notifications

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

```bash
npm run build      # production build
npm start          # serve the production build
npm run lint       # ESLint (zero errors)
npx tsc --noEmit   # strict type-check
npx tsx scripts/test-solver.ts   # solver correctness smoke test
```

No environment variables are required. See `.env.example` for the optional OpenCV URL override.

## Features

| Feature | Where | Notes |
| --- | --- | --- |
| Camera scanner | `/scan` | 3×3 overlay, real-time HSV color classification, stability-based auto-capture, manual capture/retake, per-face progress |
| Manual editor | `/manual` | Unfolded-cross editor, color palette with live counts, instant validation with fix suggestions |
| Solver | worker | Kociemba two-phase, ~20-move solutions, <2 s search after one-time table generation (~4 s, cached) |
| 3D playback | `/solve` | Orbitable cube, animated layer turns, play/pause/step/reset, 0.5–4× speed |
| Tutorial mode | `/solve` | Plain-language explanation per move, progress bar, remaining-move counter, clickable move timeline |
| Validation | everywhere | Color counts, center scheme, impossible pieces, corner twist, edge flip, permutation parity |

## How the solver works

The implementation lives in `src/lib/` and is framework-free:

1. **Facelet model** (`lib/cube/moves.ts`) — the cube as 54 stickers; each move is a precomputed facelet permutation derived from the cubie model.
2. **Cubie model** (`lib/cube/cubie.ts`) — corner/edge permutations and orientations; converts facelets ⇄ cubies and detects impossible pieces.
3. **Validation** (`lib/cube/validation.ts`) — twist sum ≡ 0 (mod 3), flip sum ≡ 0 (mod 2), corner parity = edge parity. Only 1 in 12 sticker arrangements is solvable.
4. **Coordinates & tables** (`lib/solver/tables.ts`) —
   - *Phase 1* coordinates: twist (2187), flip (2048), E-slice position (495); pruning tables twist×slice and flip×slice.
   - *Phase 2* coordinates: corner permutation (40320), U/D-edge permutation (40320), slice permutation (24); pruning tables cperm×sperm and eperm×sperm.
   - All tables (~5 MB) are generated at runtime via BFS and cached.
5. **Search** (`lib/solver/search.ts`) — IDA* into the G1 subgroup, then IDA* inside G1; keeps deepening/lowering the bound until the time budget ends. Verified by `scripts/test-solver.ts`: 20/20 random scrambles solved, avg 20.9 moves, max 22.
6. **Worker** (`lib/solver/solver.worker.ts`) — table generation and search run off-thread with progress messages.

## Camera scanning

Faces are scanned F → R → B → L → U → D with holding instructions chosen so the camera image maps row-major onto the Kociemba facelet layout — no reorientation math. Each frame is drawn to a canvas, optionally smoothed with OpenCV.js (lazy-loaded from CDN; silently skipped offline), then each grid cell's average color is classified in HSV space. A face auto-captures after ~6 stable readings with the expected center color.

## Project structure

```
src/
  app/            # routes: / (home), /scan, /manual, /solve
  components/
    ui/           # button, card, badge, progress (shadcn-style)
    cube2d/       # flat 3×3 face grid
    cube3d/       # R3F cube, geometry mapping, canvas wrapper
    layout/       # site header
  features/       # page-level feature modules (scanner, editor, solution, home)
  hooks/          # useSolver (worker lifecycle)
  lib/
    cube/         # cubie model, facelet moves, validation
    solver/       # Kociemba tables + search + worker
    scanner/      # HSV color detection
    opencv/       # lazy OpenCV.js loader
  store/          # Zustand cube store
  types/          # shared domain types
scripts/          # solver smoke test
docs/PROMPT.md    # original project brief
```

## Production deployment

**Vercel (recommended)**

1. Push the repo to GitHub.
2. Import it at vercel.com — framework auto-detected, no configuration needed.
3. Deploy. (No env vars, no databases.)

**Any Node host**

```bash
npm ci
npm run build
npm start          # serves on PORT (default 3000)
```

**Notes**

- Camera access requires **HTTPS** (or localhost) — `getUserMedia` is blocked on insecure origins.
- The app is fully static-friendly: all computation is client-side, so a CDN in front of the Node server is safe.
- OpenCV.js loads from `docs.opencv.org` by default; for air-gapped deployments self-host it and set `NEXT_PUBLIC_OPENCV_URL`.

## Accessibility & UX

- Keyboard-focusable controls with visible focus rings, `aria-label`s on all icon buttons and stickers, `aria-live` regions for validation/solver status.
- Loading, error, and empty states on every page; toast notifications for captures, errors, and results.
- Mobile-first responsive layouts; honors `prefers-reduced-motion`.
