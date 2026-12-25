"use client";

import { useEffect, useRef, useState } from "react";
import { getTrackById, type TrackId } from "@/data/manifest";

interface MinimalPortalHudProps {
  trackId: TrackId;
  muted: boolean;
  onBackToHall: () => void;
  onToggleMute: () => void;
  onRestartPrologue: () => void;
}

export function MinimalPortalHud({
  trackId,
  muted,
  onBackToHall,
  onToggleMute,
  onRestartPrologue,
}: MinimalPortalHudProps) {
  const track = getTrackById(trackId);
  const [captionVisible, setCaptionVisible] = useState(true);
  const [topVisible, setTopVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const scheduleFade = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setCaptionVisible(false);
        setTopVisible(false);
      }, 4500);
    };

    scheduleFade();

    const onMouseMove = (e: MouseEvent) => {
      const y = e.clientY;
      const h = Math.max(window.innerHeight, 1);
      const nearEdge = y < h * 0.16 || y > h * 0.78;
      if (nearEdge) {
        setCaptionVisible(true);
        setTopVisible(true);
        scheduleFade();
      }
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [trackId]);

  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      {/* Subtle bottom-left scrim only while caption is visible */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 h-[26vh] transition-opacity duration-700 ${
          captionVisible ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "linear-gradient(to top, rgba(5,4,4,0.78) 0%, rgba(5,4,4,0.22) 55%, transparent 100%)",
        }}
      />

      {/* Top-left: pure return to 3D Portal Hall (ESC) */}
      <div
        className={`fixed top-6 left-7 transition-opacity duration-500 ${
          topVisible ? "opacity-100 pointer-events-auto" : "opacity-30 pointer-events-auto hover:opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={onBackToHall}
          className="portal-link font-sans text-[10px] font-light uppercase tracking-[0.3em] text-[#F4EFE6]/85 hover:text-[#D4AF37]"
        >
          ← Salão
        </button>
      </div>

      {/* Top-right: clean borderless Som + Prólogo */}
      <div
        className={`fixed top-6 right-7 flex items-center gap-6 transition-opacity duration-500 ${
          topVisible ? "opacity-100 pointer-events-auto" : "opacity-30 pointer-events-auto hover:opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={onToggleMute}
          className="portal-link font-sans text-[10px] font-light uppercase tracking-[0.28em] text-[#F4EFE6]/78 hover:text-[#D4AF37]"
        >
          {muted ? "Mudo" : "Som"}
        </button>
        <button
          type="button"
          onClick={onRestartPrologue}
          className="portal-link hidden sm:inline-flex font-sans text-[10px] font-light uppercase tracking-[0.28em] text-[#F4EFE6]/55 hover:text-[#F4EFE6]"
        >
          Prólogo
        </button>
      </div>

      {/* Bottom-left minimal track caption (ZERO bottom tab bar, ZERO player chrome) */}
      <div
        className={`fixed bottom-8 left-7 md:left-10 max-w-xl transition-all duration-700 ${
          captionVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
        }`}
      >
        <p className="font-sans text-[10px] font-light uppercase tracking-[0.34em] text-[#D4AF37] mb-1.5">
          {track.indexLabel} / 06
        </p>
        <h2 className="font-display text-2xl sm:text-4xl font-normal tracking-[0.1em] text-[#F4EFE6] leading-none drop-shadow-[0_4px_22px_rgba(0,0,0,0.9)]">
          {track.title}
        </h2>
        <p className="font-sans text-[10px] font-light uppercase tracking-[0.22em] text-[#F4EFE6]/62 mt-2.5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          {track.interactionHint}
        </p>
      </div>
    </div>
  );
}
