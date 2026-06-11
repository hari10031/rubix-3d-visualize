"use client";

/**
 * The 3D cube itself: 27 rounded cubies with sticker tiles, plus layer-turn
 * animation. While a move animates, the affected cubies are rendered inside a
 * rotating group; when the target angle is reached the parent swaps in the
 * post-move facelet state and the group resets to zero rotation.
 */

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { Group } from "three";
import type { Facelets, Move } from "@/types/cube";
import {
  FACE_HEX,
  STICKER_PLACEMENTS,
  turnSpec,
  type Vec3,
} from "@/components/cube3d/geometry";

const SPACING = 1.03;

interface Sticker {
  color: string;
  normal: Vec3;
}

interface CubieData {
  position: Vec3;
  stickers: Sticker[];
}

/** Rotation that lays a thin z-oriented tile flat onto the given face. */
function stickerRotation(normal: Vec3): Vec3 {
  const [nx, ny] = normal;
  if (nx === 1) return [0, Math.PI / 2, 0];
  if (nx === -1) return [0, -Math.PI / 2, 0];
  if (ny === 1) return [-Math.PI / 2, 0, 0];
  if (ny === -1) return [Math.PI / 2, 0, 0];
  if (normal[2] === -1) return [0, Math.PI, 0];
  return [0, 0, 0];
}

function Cubie({ position, stickers }: CubieData) {
  return (
    <group position={[position[0] * SPACING, position[1] * SPACING, position[2] * SPACING]}>
      <RoundedBox args={[0.98, 0.98, 0.98]} radius={0.09} smoothness={4}>
        <meshStandardMaterial color="#11141d" roughness={0.4} metalness={0.25} />
      </RoundedBox>
      {stickers.map((sticker, i) => (
        <group
          key={i}
          position={[sticker.normal[0] * 0.5, sticker.normal[1] * 0.5, sticker.normal[2] * 0.5]}
          rotation={stickerRotation(sticker.normal)}
        >
          <RoundedBox args={[0.82, 0.82, 0.04]} radius={0.06} smoothness={3}>
            <meshStandardMaterial
              color={sticker.color}
              roughness={0.25}
              metalness={0}
              emissive={sticker.color}
              emissiveIntensity={0.08}
            />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
}

export interface RubiksCube3DProps {
  facelets: Facelets;
  /** Move currently animating (layer rotates), or null when idle. */
  animatingMove: Move | null;
  /** Quarter turns per second. */
  speed?: number;
  onMoveComplete?: () => void;
}

export function RubiksCube3D({
  facelets,
  animatingMove,
  speed = 2,
  onMoveComplete,
}: RubiksCube3DProps) {
  const layerRef = useRef<Group>(null);
  const progressRef = useRef(0);
  const firedRef = useRef(false);

  const cubies = useMemo<CubieData[]>(() => {
    const byKey = new Map<string, CubieData>();
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          if (x === 0 && y === 0 && z === 0) continue;
          byKey.set(`${x},${y},${z}`, { position: [x, y, z], stickers: [] });
        }
      }
    }
    for (const { index, cubie, normal } of STICKER_PLACEMENTS) {
      byKey.get(cubie.join(","))!.stickers.push({
        color: FACE_HEX[facelets[index]],
        normal,
      });
    }
    return [...byKey.values()];
  }, [facelets]);

  const spec = animatingMove ? turnSpec(animatingMove) : null;

  const { staticCubies, movingCubies } = useMemo(() => {
    if (!spec) return { staticCubies: cubies, movingCubies: [] as CubieData[] };
    return {
      staticCubies: cubies.filter((c) => c.position[spec.axis] !== spec.layer),
      movingCubies: cubies.filter((c) => c.position[spec.axis] === spec.layer),
    };
  }, [cubies, spec]);

  // Restart the animation whenever a new move begins.
  useEffect(() => {
    progressRef.current = 0;
    firedRef.current = false;
    layerRef.current?.rotation.set(0, 0, 0);
  }, [animatingMove]);

  useFrame((_, delta) => {
    if (!spec || !layerRef.current || firedRef.current) return;
    // A full quarter turn takes 1/speed seconds; half turns take twice that.
    const duration = Math.abs(spec.angle) / (Math.PI / 2) / Math.max(0.25, speed);
    progressRef.current = Math.min(1, progressRef.current + delta / duration);
    const t = progressRef.current;
    const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; // easeInOutQuad
    const rotation: Vec3 = [0, 0, 0];
    rotation[spec.axis] = spec.angle * eased;
    layerRef.current.rotation.set(...rotation);
    if (t >= 1) {
      firedRef.current = true;
      onMoveComplete?.();
    }
  });

  return (
    <group>
      {staticCubies.map((cubie) => (
        <Cubie key={cubie.position.join(",")} {...cubie} />
      ))}
      <group ref={layerRef}>
        {movingCubies.map((cubie) => (
          <Cubie key={cubie.position.join(",")} {...cubie} />
        ))}
      </group>
    </group>
  );
}
