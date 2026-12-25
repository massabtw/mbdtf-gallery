"use client";

import { getTrackById, type TrackId } from "@/data/manifest";

interface MinimalPortalHudProps {
  trackId: TrackId;
  muted: boolean;
  onBackToHall: () => void;
  onToggleMute: () => void;
}

export function MinimalPortalHud({
  trackId,
  muted,
  onBackToHall,
  onToggleMute,
}: MinimalPortalHudProps) {
  const track = getTrackById(trackId);

  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      {/* Subtle bottom-left legibility scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[24vh]"
        style={{
          background:
            "linear-gradient(to top, rgba(9,8,8,0.72) 0%, rgba(9,8,8,0.22) 55%, transparent 100%)",
        }}
      />

      {/* Top-left: clean Swiss return to Editorial Index (ESC) */}
      <div className="pointer-events-auto fixed top-6 left-7">
        <button
          type="button"
          onClick={onBackToHall}
          className="editorial-link font-sans text-[12px] font-medium text-[#F5F2EB]/85 hover:text-[#F5F2EB] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
        >
          ← Índice
        </button>
      </div>

      {/* Top-right: clean Som / Mudo */}
      <div className="pointer-events-auto fixed top-6 right-7">
        <button
          type="button"
          onClick={onToggleMute}
          className="editorial-link font-sans text-[12px] font-medium text-[#F5F2EB]/85 hover:text-[#F5F2EB] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
        >
          {muted ? "Mudo" : "Som"}
        </button>
      </div>

      {/* Bottom-left: clean Swiss track index, bold Archivo title, 1 crisp Inter hint */}
      <div className="fixed bottom-8 left-7 md:left-10 max-w-xl">
        <div className="flex items-baseline gap-3">
          <span className="font-sans text-[12px] font-medium tabular-nums text-[#F5F2EB]/65 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            {track.indexLabel} / 06
          </span>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-[-0.03em] text-[#F5F2EB] leading-none drop-shadow-[0_3px_18px_rgba(0,0,0,0.9)]">
            {track.title}
          </h2>
        </div>
        <p className="font-sans text-[12px] font-normal text-[#F5F2EB]/72 mt-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
          {track.interactionHint}
        </p>
      </div>
    </div>
  );
}
