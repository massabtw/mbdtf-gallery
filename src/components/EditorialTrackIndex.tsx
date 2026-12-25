"use client";

import { useEffect, useRef, useState } from "react";
import {
  ALBUM_DOSSIER,
  OFFICIAL_COVER_ART,
  OUTRO_CREDITS,
  TRACK_MANIFEST,
  type TrackCredits,
  type TrackId,
} from "@/data/manifest";
import { audioEngine } from "@/lib/AudioReactiveEngine";

interface IndexRow {
  key: TrackId | "outro";
  indexLabel: string;
  title: string;
  featuring?: string;
  previewVideo: string;
  credits: TrackCredits;
}

const INDEX_ROWS: readonly IndexRow[] = [
  ...TRACK_MANIFEST.map((t) => ({
    key: t.id,
    indexLabel: t.indexLabel,
    title: t.title,
    featuring: t.featuring,
    previewVideo: t.videos[0],
    credits: t.credits,
  })),
  {
    key: "outro",
    indexLabel: "07",
    title: "OUTRO",
    featuring: "Runaway Vocoder",
    previewVideo: "/media/06b-phoenix-fire.mp4",
    credits: OUTRO_CREDITS,
  },
];

const METER_BAR_COUNT = 24;

interface EditorialTrackIndexProps {
  muted: boolean;
  onSelectTrack: (trackId: TrackId) => void;
  onSelectOutro: () => void;
  onToggleMute: () => void;
  onRestartPrologue: () => void;
}

export function EditorialTrackIndex({
  muted,
  onSelectTrack,
  onSelectOutro,
  onToggleMute,
  onRestartPrologue,
}: EditorialTrackIndexProps) {
  const [hoveredKey, setHoveredKey] = useState<TrackId | "outro" | null>(null);
  const [activeVideoSrc, setActiveVideoSrc] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const hoveredKeyRef = useRef<TrackId | "outro" | null>(null);

  useEffect(() => {
    hoveredKeyRef.current = hoveredKey;
  }, [hoveredKey]);

  // Manage background hover video cleanly
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (hoveredKey && activeVideoSrc) {
      if (v.getAttribute("src") !== activeVideoSrc) {
        v.src = activeVideoSrc;
      }
      v.currentTime = 0;
      void v.play().catch(() => {});
    } else if (!hoveredKey && !v.paused) {
      v.pause();
    }
  }, [hoveredKey, activeVideoSrc]);

  // Live 24-bar minimalist FFT spectrum meter reacting to low-pass hover preview
  useEffect(() => {
    const fftBuf = new Uint8Array(new ArrayBuffer(128));
    const smoothLevels = new Float32Array(METER_BAR_COUNT);
    let rafId = 0;

    const tick = () => {
      const hasPreview = hoveredKeyRef.current !== null;
      const m = audioEngine.getFrameMetrics();
      const gotFft = hasPreview && m.isPlaying && !m.isMuted && audioEngine.getFrequencyData(fftBuf);

      for (let i = 0; i < METER_BAR_COUNT; i++) {
        let target = 0.08;
        if (gotFft) {
          // Focus on the low-mid bins (~0..48) where the 580Hz low-pass preview carries energy
          const binIdx = Math.min(fftBuf.length - 1, Math.floor((i / METER_BAR_COUNT) * 44));
          const v = fftBuf[binIdx] / 255;
          target = Math.max(0.1, Math.min(1, v * 1.45));
        }
        smoothLevels[i] += (target - smoothLevels[i]) * (gotFft ? 0.24 : 0.14);

        const el = barRefs.current[i];
        if (el) {
          el.style.transform = `scaleY(${smoothLevels[i].toFixed(3)})`;
          el.style.opacity = gotFft
            ? (0.35 + smoothLevels[i] * 0.65).toFixed(2)
            : "0.22";
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleRowEnter = (row: IndexRow) => {
    setHoveredKey(row.key);
    setActiveVideoSrc(row.previewVideo);
    if (row.key === "outro") {
      audioEngine.enterOutroPreview();
    } else {
      audioEngine.enterHallPreview(row.key);
    }
  };

  const handleListLeave = () => {
    setHoveredKey(null);
    audioEngine.silenceAll();
  };

  const handleRowClick = (row: IndexRow) => {
    if (row.key === "outro") {
      onSelectOutro();
    } else {
      onSelectTrack(row.key);
    }
  };

  const activeRow = hoveredKey
    ? INDEX_ROWS.find((r) => r.key === hoveredKey) ?? null
    : null;
  const isPreviewVisible = activeRow !== null && activeVideoSrc !== null;

  return (
    <section
      aria-label="Índice Editorial — My Beautiful Dark Twisted Fantasy"
      className="fixed inset-0 z-20 flex h-screen w-screen flex-col overflow-hidden bg-[#8F0B14] text-[#F5F2EB]"
    >
      {/* Rich crimson/cinema fullscreen hover video backdrop */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ease-out ${
          isPreviewVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <video
          ref={videoRef}
          muted
          playsInline
          loop
          preload="none"
          className="h-full w-full object-cover opacity-50"
          style={{ filter: "contrast(1.16) saturate(0.92)" }}
        />
        {/* Deep editorial scrim + edge vignette preserving 100% typography contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 85% 85% at 55% 50%, rgba(122,8,17,0.34) 0%, rgba(9,8,8,0.68) 65%, rgba(9,8,8,0.88) 100%)",
          }}
        />
      </div>

      {/* Subtle matte vignette at rest */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          isPreviewVisible ? "opacity-0" : "opacity-100"
        }`}
        style={{
          background:
            "radial-gradient(ellipse 86% 84% at 45% 50%, transparent 32%, rgba(9, 8, 8, 0.34) 100%)",
        }}
      />

      {/* Slim editorial top header (h-12, 1px hairline) */}
      <header className="hairline-b relative z-20 flex h-12 shrink-0 items-center justify-between px-6 sm:px-8">
        <span className="font-display text-xs font-bold tracking-[-0.01em] text-[#F5F2EB]">
          MY BEAUTIFUL DARK TWISTED FANTASY
        </span>

        <span className="hidden md:inline font-sans text-[11px] font-medium tracking-[0.04em] text-[#F5F2EB]/65">
          EXPOSIÇÃO INTERATIVA · 01 — 07
        </span>

        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={onToggleMute}
            className="editorial-link font-sans text-[12px] font-medium text-[#F5F2EB]/80 hover:text-[#F5F2EB]"
          >
            {muted ? "Mudo" : "Som"}
          </button>
          <button
            type="button"
            onClick={onRestartPrologue}
            className="editorial-link font-sans text-[12px] font-medium text-[#F5F2EB]/80 hover:text-[#F5F2EB]"
          >
            Prólogo
          </button>
        </div>
      </header>

      {/* Main 12-col Swiss spread (Left 38% Living Dossier | Right 62% Monumental Tracklist) */}
      <div className="relative z-10 grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[38%_62%]">
        {/* Left Column — Living Album Dossier */}
        <aside className="flex min-h-0 flex-col justify-between px-6 py-5 sm:px-8 lg:border-r lg:border-[#F5F2EB]/14 lg:py-7">
          {/* Official censored cover jacket */}
          <div className="flex items-start gap-5 lg:flex-col lg:gap-6">
            <div className="aspect-square w-24 sm:w-32 lg:w-44 xl:w-52 shrink-0 overflow-hidden border border-[#F5F2EB]/15 shadow-[0_24px_56px_rgba(0,0,0,0.48)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={OFFICIAL_COVER_ART}
                alt="My Beautiful Dark Twisted Fantasy — Capa Oficial"
                draggable={false}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Dynamic Liner Notes Dossier (switches smoothly on hover) */}
            <div className="min-w-0 flex-1 lg:w-full">
              {activeRow ? (
                <div className="space-y-2.5 lg:space-y-3 transition-opacity duration-200">
                  <p className="font-sans text-[11px] font-semibold tracking-[0.04em] text-[#F5F2EB] tabular-nums">
                    FAIXA {activeRow.indexLabel} · {activeRow.credits.duration}
                  </p>

                  <dl className="grid grid-cols-1 gap-2 lg:gap-2.5 font-sans text-[12px] leading-snug">
                    <div>
                      <dt className="text-[10px] font-medium tracking-[0.06em] text-[#F5F2EB]/50">
                        PRODUÇÃO
                      </dt>
                      <dd className="mt-0.5 text-[#F5F2EB]/90">
                        {activeRow.credits.producers}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-medium tracking-[0.06em] text-[#F5F2EB]/50">
                        SAMPLE / REFERÊNCIA
                      </dt>
                      <dd className="mt-0.5 text-[#F5F2EB]/85">
                        {activeRow.credits.sample}
                      </dd>
                    </div>
                    <div className="hidden sm:block">
                      <dt className="text-[10px] font-medium tracking-[0.06em] text-[#F5F2EB]/50">
                        EXPERIÊNCIA
                      </dt>
                      <dd className="mt-0.5 text-[#F5F2EB]/85">
                        {activeRow.credits.visualNote}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <div className="space-y-2.5 lg:space-y-3 transition-opacity duration-200">
                  <p className="font-sans text-[11px] font-semibold tracking-[0.04em] text-[#F5F2EB]">
                    DOSSIÊ DO ÁLBUM · 2010
                  </p>

                  <dl className="grid grid-cols-1 gap-2 lg:gap-2.5 font-sans text-[12px] leading-snug">
                    <div>
                      <dt className="text-[10px] font-medium tracking-[0.06em] text-[#F5F2EB]/50">
                        LANÇAMENTO
                      </dt>
                      <dd className="mt-0.5 text-[#F5F2EB]/90">
                        {ALBUM_DOSSIER.release}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-medium tracking-[0.06em] text-[#F5F2EB]/50">
                        ESTÚDIO
                      </dt>
                      <dd className="mt-0.5 text-[#F5F2EB]/85">
                        {ALBUM_DOSSIER.studio}
                      </dd>
                    </div>
                    <div className="hidden sm:block">
                      <dt className="text-[10px] font-medium tracking-[0.06em] text-[#F5F2EB]/50">
                        ARTE
                      </dt>
                      <dd className="mt-0.5 text-[#F5F2EB]/85">
                        {ALBUM_DOSSIER.artwork}
                      </dd>
                    </div>
                  </dl>

                  <p className="hidden lg:block pt-1 font-sans text-[11px] text-[#F5F2EB]/55">
                    {ALBUM_DOSSIER.prompt}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Live 24-bar minimalist FFT audio meter */}
          <div className="hairline-t hidden lg:flex items-end justify-between gap-4 pt-4">
            <span className="font-sans text-[10px] font-medium tracking-[0.06em] text-[#F5F2EB]/55">
              {activeRow
                ? muted
                  ? "PRÉVIA SILENCIADA"
                  : `PRÉVIA LOW-PASS · ${activeRow.indexLabel}`
                : "SINAL EM ESPERA"}
            </span>

            <div
              aria-hidden="true"
              className="flex h-6 items-end gap-[3px]"
            >
              {Array.from({ length: METER_BAR_COUNT }).map((_, i) => (
                <span
                  key={i}
                  ref={(el) => {
                    barRefs.current[i] = el;
                  }}
                  className="block h-full w-[1.5px] origin-bottom bg-[#F5F2EB] will-change-transform"
                  style={{ transform: "scaleY(0.08)", opacity: 0.22 }}
                />
              ))}
            </div>
          </div>
        </aside>

        {/* Right Column — Monumental Tracklist with 1px horizontal hairlines */}
        <nav
          aria-label="Lista de faixas"
          onMouseLeave={handleListLeave}
          className="flex min-h-0 flex-1 flex-col border-t border-[#F5F2EB]/14 lg:border-t-0"
        >
          {INDEX_ROWS.map((row) => {
            const isHovered = hoveredKey === row.key;
            const isDimmed = hoveredKey !== null && !isHovered;

            return (
              <button
                key={row.key}
                type="button"
                onMouseEnter={() => handleRowEnter(row)}
                onFocus={() => handleRowEnter(row)}
                onClick={() => handleRowClick(row)}
                className={`group relative flex min-h-0 flex-1 w-full cursor-pointer items-center justify-between gap-4 border-b border-[#F5F2EB]/14 last:border-b-0 px-6 sm:px-8 lg:px-10 text-left transition-all duration-300 ease-out focus:outline-none ${
                  isHovered
                    ? "bg-[#F5F2EB]/[0.06] opacity-100"
                    : isDimmed
                      ? "bg-transparent opacity-35"
                      : "bg-transparent opacity-95 hover:opacity-100"
                }`}
              >
                <div className="flex min-w-0 items-baseline gap-4 sm:gap-6">
                  <span className="w-6 shrink-0 font-sans text-[12px] font-medium tabular-nums text-[#F5F2EB]/60">
                    {row.indexLabel}
                  </span>

                  <div
                    className={`flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5 transition-transform duration-300 ease-out ${
                      isHovered ? "translate-x-2" : "translate-x-0"
                    }`}
                  >
                    <span className="font-display text-xl sm:text-3xl lg:text-[2.15rem] xl:text-[2.85rem] font-bold leading-none tracking-[-0.035em] text-[#F5F2EB]">
                      {row.title}
                    </span>

                    {row.featuring && (
                      <span className="font-sans text-[12px] font-normal text-[#F5F2EB]/65">
                        {row.featuring}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <span className="font-sans text-[12px] font-medium tabular-nums text-[#F5F2EB]/60">
                    {row.credits.duration}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`font-sans text-[14px] text-[#F5F2EB] transition-transform duration-300 ease-out ${
                      isHovered
                        ? "translate-x-0.5 -translate-y-0.5 opacity-100"
                        : "opacity-45"
                    }`}
                  >
                    ↗
                  </span>
                </div>
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
