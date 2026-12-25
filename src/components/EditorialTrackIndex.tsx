"use client";

import { useEffect, useRef, useState } from "react";
import {
  OFFICIAL_COVER_ART,
  TRACK_MANIFEST,
  type TrackId,
} from "@/data/manifest";
import { audioEngine } from "@/lib/AudioReactiveEngine";

interface IndexRow {
  key: TrackId | "outro";
  indexLabel: string;
  title: string;
  featuring?: string;
  previewVideo: string;
  hint: string;
}

const INDEX_ROWS: readonly IndexRow[] = [
  ...TRACK_MANIFEST.map((t) => ({
    key: t.id,
    indexLabel: t.indexLabel,
    title: t.title,
    featuring: t.featuring,
    previewVideo: t.videos[0],
    hint: t.interactionHint,
  })),
  {
    key: "outro",
    indexLabel: "07",
    title: "OUTRO",
    featuring: "Runaway Vocoder",
    previewVideo: "/media/06b-phoenix-fire.mp4",
    hint: "Fênix em câmera lenta · vocoder final de Runaway",
  },
];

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

  const handleRowEnter = (row: IndexRow) => {
    setHoveredKey(row.key);
    setActiveVideoSrc(row.previewVideo);
    if (row.key === "outro") {
      audioEngine.enterHallPreview("runaway");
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

  const isPreviewVisible = hoveredKey !== null && activeVideoSrc !== null;

  return (
    <section
      aria-label="Índice Editorial — My Beautiful Dark Twisted Fantasy"
      className="fixed inset-0 z-20 h-screen w-screen overflow-hidden bg-[#8F0B14] text-[#F5F2EB]"
    >
      {/* Smooth live hover video backdrop (ZERO black hole, ZERO flicker) */}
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
          className="h-full w-full object-cover opacity-42"
          style={{ filter: "contrast(1.12) saturate(0.95)" }}
        />
        <div className="absolute inset-0 bg-[#090808]/55" />
      </div>

      {/* Subtle matte crimson vignette at rest */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 75% at 50% 50%, transparent 45%, rgba(62, 4, 9, 0.45) 100%)",
        }}
      />

      {/* Top minimal utility controls */}
      <header className="relative z-20 flex items-center justify-between px-6 sm:px-10 md:px-14 pt-6 md:pt-8">
        <span className="font-sans text-[11px] font-medium text-[#F5F2EB]/65">
          MBDTF — 2010
        </span>
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={onToggleMute}
            className="editorial-link font-sans text-[12px] font-medium text-[#F5F2EB]/75 hover:text-[#F5F2EB]"
          >
            {muted ? "Mudo" : "Som"}
          </button>
          <button
            type="button"
            onClick={onRestartPrologue}
            className="editorial-link font-sans text-[12px] font-medium text-[#F5F2EB]/65 hover:text-[#F5F2EB]"
          >
            Abertura
          </button>
        </div>
      </header>

      {/* Asymmetric Magazine Grid: Official Cover Left + Giant Swiss Tracklist Right */}
      <div className="relative z-20 mx-auto flex h-[calc(100vh-64px)] w-full max-w-[1440px] flex-col md:grid md:grid-cols-[minmax(240px,0.38fr)_minmax(0,0.62fr)] items-start md:items-center gap-6 md:gap-12 lg:gap-16 px-6 sm:px-10 md:px-14 pb-8 pt-2 md:pt-0 overflow-y-auto md:overflow-hidden">
        {/* Left Column: Official Single Cover + Album Metadata */}
        <aside className="flex flex-row md:flex-col items-center md:items-start gap-5 md:gap-6 shrink-0">
          <div className="w-24 sm:w-32 md:w-48 lg:w-56 aspect-square overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.48)] shrink-0">
            <img
              src={OFFICIAL_COVER_ART}
              alt="My Beautiful Dark Twisted Fantasy — capa oficial"
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-lg sm:text-xl md:text-2xl font-bold tracking-[-0.02em] text-[#F5F2EB] leading-[1.08] max-w-[260px]">
              MY BEAUTIFUL DARK TWISTED FANTASY
            </h1>
            <p className="font-sans text-[11px] font-medium text-[#F5F2EB]/65">
              2010 · 6 EXPERIÊNCIAS + OUTRO
            </p>
          </div>
        </aside>

        {/* Right Column: Hero Vertical Swiss Tracklist */}
        <nav
          aria-label="Lista de faixas"
          onMouseLeave={handleListLeave}
          className="w-full flex flex-col justify-center gap-1 sm:gap-1.5 md:gap-2"
        >
          {INDEX_ROWS.map((row) => {
            const isHovered = hoveredKey === row.key;
            const dimmed = hoveredKey !== null && !isHovered;

            return (
              <button
                key={row.key}
                type="button"
                onMouseEnter={() => handleRowEnter(row)}
                onFocus={() => handleRowEnter(row)}
                onClick={() => handleRowClick(row)}
                className={`group w-full cursor-pointer bg-transparent border-0 p-0 py-1 text-left transition-all duration-300 ease-out focus:outline-none ${
                  isHovered
                    ? "opacity-100 translate-x-3"
                    : dimmed
                      ? "opacity-35 translate-x-0"
                      : "opacity-92 translate-x-0"
                }`}
              >
                <div className="flex flex-wrap items-baseline gap-x-3.5 sm:gap-x-5 gap-y-1">
                  <span className="font-sans text-[12px] sm:text-[13px] font-medium tabular-nums text-[#F5F2EB]/60 w-6 shrink-0">
                    {row.indexLabel}
                  </span>
                  <span className="font-display text-2xl sm:text-4xl lg:text-[2.95rem] xl:text-5xl font-bold tracking-[-0.03em] leading-[1.1] text-[#F5F2EB]">
                    {row.title}
                  </span>
                  {row.featuring && (
                    <span className="font-sans text-[12px] sm:text-[13px] font-normal text-[#F5F2EB]/65">
                      {row.featuring}
                    </span>
                  )}
                </div>

                {/* Hairline micro-summary revealed cleanly on hover */}
                <div
                  className={`mt-1.5 ml-9 sm:ml-11 flex items-center gap-3 overflow-hidden transition-all duration-300 ${
                    isHovered ? "max-h-8 opacity-100" : "max-h-0 opacity-0"
                  }`}
                >
                  <span className="block h-px w-8 bg-[#F5F2EB]/60 shrink-0" />
                  <span className="font-sans text-[11px] font-normal text-[#F5F2EB]/80 truncate">
                    {row.hint}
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
