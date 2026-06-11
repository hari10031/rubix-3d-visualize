"use client";

/**
 * Canvas wrapper for the 3D cube: camera, lights, orbit controls.
 * Import this component with `next/dynamic` (ssr: false) — three.js cannot
 * render on the server.
 */

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { Facelets, Move } from "@/types/cube";
import { RubiksCube3D } from "@/components/cube3d/RubiksCube3D";

export interface CubeViewerProps {
  facelets: Facelets;
  animatingMove?: Move | null;
  speed?: number;
  onMoveComplete?: () => void;
  /** Disable user orbiting (used for the decorative hero cube). */
  autoRotate?: boolean;
  className?: string;
}

export default function CubeViewer({
  facelets,
  animatingMove = null,
  speed = 2,
  onMoveComplete,
  autoRotate = false,
  className,
}: CubeViewerProps) {
  return (
    <div className={className} aria-label="Interactive 3D Rubik's cube">
      <Canvas camera={{ position: [4.4, 3.8, 5.4], fov: 38 }} dpr={[1, 2]}>
        <ambientLight intensity={0.85} />
        <directionalLight position={[6, 9, 6]} intensity={1.4} />
        <directionalLight position={[-6, -4, -6]} intensity={0.5} color="#7aa2ff" />
        <pointLight position={[0, 5, -8]} intensity={0.6} color="#a3ff4f" />
        <RubiksCube3D
          facelets={facelets}
          animatingMove={animatingMove}
          speed={speed}
          onMoveComplete={onMoveComplete}
        />
        <OrbitControls
          enablePan={false}
          minDistance={5.5}
          maxDistance={14}
          autoRotate={autoRotate}
          autoRotateSpeed={1.2}
          makeDefault
        />
      </Canvas>
    </div>
  );
}
