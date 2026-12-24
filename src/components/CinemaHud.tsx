"use client";

import { useEffect, useRef } from "react";
import { ALBUM_ACTS } from "@/data/exhibition";
import { audioEngine } from "@/lib/AudioReactiveEngine";

interface CinemaHudProps {
  activeAct: number; // 0..5
  visible: boolean;
  filmMode: boolean;
  muted: boolean;
  onSelectAct: (index: number) => void;
  onToggleFilmMode: () => void;
  onToggleMute: () => void;
  onOpenPrologue: () => void;
}

export function CinemaHud({
  activeAct,
  visible,
  filmMode,
  muted,
  onSelectAct,
  onToggleFilmMode,
  onToggleMute,
  onOpenPrologue,
}: CinemaHudProps) {
  const act = ALBUM_ACTS[activeAct] ?? ALBUM_ACTS[0];
  const progressFillRef = useRef<HTMLDivElement | null>(null);

  // Drive 1px hairline progress bar at 60fps with zero React re-renders
  useEffect(() => {
    let rafId = 0;
    const animate = () => {
      if (progressFillRef.current) {
        const m = audioEngine.getMetrics();
        const total = filmMode
          ? Math.max(act.filmDurationSeconds, 1)
          : Math.max(m.duration - act.cueStartSeconds, 1);
        const pct = Math.max(0, Math.min(1, m.relativeTime / total));
        progressFillRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [act, filmMode]);

  const isOutro = activeAct === 5;
  const chromeVisibilityClass = visible
    ? "opacity-100 pointer-events-auto"
    : "opacity-0 pointer-events-none";

  return (
    <div
      data-cinema-hud="true"
      data-visible={visible ? "true" : "false"}
      className="pointer-events-none fixed inset-0 z-40"
    >
      {/* Bottom cinematic scrim guaranteeing contrast over any video frame */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 h-[28vh] bg-gradient-to-t from-black/85 via-black/35 to-transparent transition-opacity duration-500 ${
          visible && !isOutro ? "opacity-100" : isOutro ? "opacity-0" : "opacity-35"
        }`}
      />

      {/* Top-Left Brand Mark */}
      <div
        className={`fixed top-6 left-7 transition-opacity duration-500 ${chromeVisibilityClass}`}
      >
        <button
          type="button"
          onClick={onOpenPrologue}
          className="cursor-pointer bg-transparent border-0 p-0 font-sans text-[10px] font-light uppercase tracking-[0.3em] text-[#F4EFE6]/45 hover:text-[#F4EFE6]/85 transition-colors"
        >
          MBDTF · 2010
        </button>
      </div>

      {/* Top-Right Pure Text Controls (zero boxes) */}
      <div
        className={`fixed top-6 right-7 flex items-center gap-5 sm:gap-6 transition-opacity duration-500 ${chromeVisibilityClass}`}
      >
        <button
          type="button"
          onClick={onToggleFilmMode}
          className="cinema-link font-sans text-[10px] font-light uppercase tracking-[0.26em] text-[#F4EFE6]/72 hover:text-[#D4AF37]"
        >
          <span>Modo Filme:</span>
          <span style={{ color: filmMode ? "#D4AF37" : "rgba(244,239,230,0.42)" }}>
            {filmMode ? "ON" : "OFF"}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "Ativar som" : "Silenciar som"}
          className="cinema-link font-sans text-[10px] font-light uppercase tracking-[0.26em] text-[#F4EFE6]/72 hover:text-[#D4AF37]"
        >
          {muted ? "Mudo" : "Som"}
        </button>

        <button
          type="button"
          onClick={onOpenPrologue}
          className="cinema-link hidden sm:inline-flex font-sans text-[10px] font-light uppercase tracking-[0.26em] text-[#F4EFE6]/55 hover:text-[#F4EFE6]"
        >
          Prólogo
        </button>
      </div>

      {/* Track Title Block with Safe Zone (>= 80px above bottom navigation) */}
      {!isOutro && (
        <div
          className={`pointer-events-none fixed bottom-24 left-7 md:left-12 right-7 max-w-3xl transition-all duration-700 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          <p className="font-sans text-[10px] font-light uppercase tracking-[0.32em] text-[#D4AF37] mb-2">
            {act.code}
          </p>
          <h2 className="font-display text-3xl sm:text-5xl md:text-6xl font-normal text-[#F4EFE6] leading-none tracking-[0.06em] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
            {act.title}
          </h2>
          {act.featuring && (
            <p className="font-display italic text-sm sm:text-base text-[#F4EFE6]/60 mt-2 tracking-[0.02em]">
              {act.featuring}
            </p>
          )}
        </div>
      )}

      {/* Bottom Hairline Progress + Chapter Navigation */}
      <nav
        aria-label="Capítulos do álbum"
        className={`fixed bottom-5 left-7 right-7 transition-opacity duration-500 ${chromeVisibilityClass}`}
      >
        {/* 1px hairline progress bar */}
        <div className="w-full h-[1px] bg-white/15 mb-3.5 overflow-hidden">
          <div
            ref={progressFillRef}
            className="h-full w-full origin-left bg-[#D4AF37]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>

        {/* 6 Chapters (horizontal clean scroll on narrow screens) */}
        <div className="flex items-center justify-between gap-5 overflow-x-auto no-scrollbar pb-0.5">
          {ALBUM_ACTS.map((item, idx) => {
            const selected = idx === activeAct;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectAct(idx)}
                data-active={selected ? "true" : "false"}
                className={`cinema-link shrink-0 font-sans text-[10px] font-light uppercase tracking-[0.22em] whitespace-nowrap ${
                  selected
                    ? "text-[#D4AF37]"
                    : "text-[#F4EFE6]/52 hover:text-[#F4EFE6]/90"
                }`}
              >
                {item.chapterLabel}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
