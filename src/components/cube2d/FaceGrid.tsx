"use client";

/**
 * A flat 3×3 face used by the manual editor and the scanner review UI.
 */

import type { Face } from "@/types/cube";
import { FACE_HEX } from "@/components/cube3d/geometry";
import { cn } from "@/lib/utils";

const FACE_NAME: Record<Face, string> = {
  U: "white", R: "red", F: "green", D: "yellow", L: "orange", B: "blue",
};

export interface FaceGridProps {
  /** 9 stickers, row-major. */
  stickers: readonly Face[];
  /** Called with the cell index (0–8) when a sticker is clicked. */
  onStickerClick?: (cell: number) => void;
  size?: "xs" | "md" | "lg";
  /** Visually mark the center as fixed. */
  lockCenter?: boolean;
  className?: string;
  label?: string;
}

const CELL_SIZE = {
  xs: "size-4 rounded-[3px]",
  md: "size-9 rounded-md sm:size-11",
  lg: "size-12 rounded-lg sm:size-14",
} as const;

export function FaceGrid({
  stickers,
  onStickerClick,
  size = "md",
  lockCenter = false,
  className,
  label,
}: FaceGridProps) {
  return (
    <div
      className={cn("grid grid-cols-3 gap-1 rounded-lg", className)}
      role={onStickerClick ? "group" : undefined}
      aria-label={label}
    >
      {stickers.map((face, i) => {
        const isCenter = i === 4;
        const interactive = Boolean(onStickerClick) && !(lockCenter && isCenter);
        const cellClass = cn(
          CELL_SIZE[size],
          "border border-black/40 transition-transform",
          interactive && "cursor-pointer hover:scale-110 hover:ring-2 hover:ring-white/60",
          lockCenter && isCenter && "opacity-90 ring-1 ring-inset ring-black/30",
        );
        const cellStyle = { backgroundColor: FACE_HEX[face] };
        const cellLabel = `Sticker ${i + 1}: ${FACE_NAME[face]}${isCenter ? " (center, fixed)" : ""}`;
        // Plain spans when the grid is read-only — these grids are sometimes
        // rendered inside other buttons, and <button> cannot nest <button>.
        if (!onStickerClick) {
          return (
            <span key={i} role="img" aria-label={cellLabel} className={cellClass} style={cellStyle} />
          );
        }
        return (
          <button
            key={i}
            type="button"
            disabled={!interactive}
            onClick={() => onStickerClick(i)}
            aria-label={cellLabel}
            className={cellClass}
            style={cellStyle}
          />
        );
      })}
    </div>
  );
}
