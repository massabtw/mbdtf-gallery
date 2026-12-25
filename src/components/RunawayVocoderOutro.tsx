"use client";

import { useEffect, useRef, useState } from "react";
import { OFFICIAL_COVER_ART } from "@/data/manifest";
import { audioEngine } from "@/lib/AudioReactiveEngine";

interface RunawayVocoderOutroProps {
  muted: boolean;
  onToggleMute: () => void;
  onBackToIndex: () => void;
  onRestartPrologue: () => void;
}

export function RunawayVocoderOutro({
  muted,
  onToggleMute,
  onBackToIndex,
  onRestartPrologue,
}: RunawayVocoderOutroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fireWrapRef = useRef<HTMLDivElement | null>(null);
  const [phaseTwo, setPhaseTwo] = useState(false);
  const phaseTwoRef = useRef(false);

  useEffect(() => {
    // Ensure dedicated Runaway vocoder outro is playing (07-runaway-outro.mp3 from 0.0s)
    if (audioEngine.getFrameMetrics().mode !== "outro") {
      audioEngine.enterOutro();
    }

    const v = videoRef.current;
    if (v) {
      v.playbackRate = 0.65;
      v.currentTime = 0;
      void v.play().catch(() => {});
    }

    const startPerf = performance.now();
    let rafId = 0;

    const animate = (now: number) => {
      const m = audioEngine.getFrameMetrics();
      const elapsed = (now - startPerf) * 0.001;

      if (!phaseTwoRef.current && elapsed >= 16) {
        phaseTwoRef.current = true;
        setPhaseTwo(true);
      }

      if (fireWrapRef.current && !phaseTwoRef.current) {
        const scale = 1.03 + elapsed * 0.004 + m.bass * 0.018 + m.energy * 0.01;
        const brightness = 0.62 + m.mid * 0.18 + m.energy * 0.06;
        fireWrapRef.current.style.transform = `scale(${Math.min(1.15, scale).toFixed(4)})`;
        fireWrapRef.current.style.filter = `contrast(1.18) saturate(1.14) brightness(${brightness.toFixed(3)})`;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const skipToClosingPlate = () => {
    phaseTwoRef.current = true;
    setPhaseTwo(true);
  };

  return (
    <section
      aria-label="Outro — Runaway"
      className="fixed inset-0 z-20 h-screen w-screen overflow-hidden bg-[#090808] text-[#F5F2EB]"
    >
      {/* Top minimal controls */}
      <header className="fixed top-6 left-7 right-7 z-40 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToIndex}
          className="editorial-link font-sans text-[12px] font-medium text-[#F5F2EB]/75 hover:text-[#F5F2EB]"
        >
          ← Índice
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          className="editorial-link font-sans text-[12px] font-medium text-[#F5F2EB]/75 hover:text-[#F5F2EB]"
        >
          {muted ? "Mudo" : "Som"}
        </button>
      </header>

      {/* Phase 1 (0s..15s): Slow-motion nocturnal phoenix fire bathed in dark crimson/amber */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-[2500ms] ease-out ${
          phaseTwo ? "opacity-0" : "opacity-100"
        }`}
      >
        <div
          ref={fireWrapRef}
          className="h-full w-full will-change-transform"
          style={{ filter: "contrast(1.18) saturate(1.14) brightness(0.66)" }}
        >
          <video
            ref={videoRef}
            src="/media/06b-phoenix-fire.mp4"
            muted
            playsInline
            loop
            preload="auto"
            className="h-full w-full object-cover"
          />
        </div>
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 72% 72% at 50% 48%, rgba(122,8,17,0.18) 0%, rgba(9,8,8,0.58) 68%, #090808 100%)",
          }}
        />
      </div>

      {/* Phase 1 discreet bottom-left caption + bottom-right Pular link */}
      {!phaseTwo && (
        <>
          <div className="pointer-events-none fixed bottom-8 left-7 z-30">
            <p className="font-sans text-[11px] font-medium text-[#F5F2EB]/60">
              07 / OUTRO
            </p>
            <p className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-[#F5F2EB] mt-0.5">
              RUNAWAY (VOCODER OUTRO)
            </p>
          </div>
          <button
            type="button"
            onClick={skipToClosingPlate}
            className="fixed bottom-8 right-7 z-30 editorial-link font-sans text-[12px] font-medium text-[#F5F2EB]/75 hover:text-[#F5F2EB]"
          >
            Pular
          </button>
        </>
      )}

      {/* Phase 2 (after 15s or Pular): Solemn Closing Plate on absolute #090808 */}
      <div
        className={`relative z-30 flex h-full w-full flex-col items-center justify-center px-6 text-center transition-opacity duration-[2500ms] ease-out ${
          phaseTwo ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex flex-col items-center gap-6 max-w-xl">
          <div className="w-40 md:w-48 aspect-square overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.9)]">
            <img
              src={OFFICIAL_COVER_ART}
              alt="My Beautiful Dark Twisted Fantasy — capa oficial"
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-[-0.03em] text-[#F5F2EB] leading-[1.06]">
              MY BEAUTIFUL DARK TWISTED FANTASY
            </h2>
            <p className="font-sans text-[12px] font-medium text-[#F5F2EB]/65">
              Kanye West — 2010
            </p>
          </div>

          <div className="flex items-center justify-center gap-8 pt-2">
            <button
              type="button"
              onClick={onBackToIndex}
              className="editorial-link font-sans text-[13px] font-medium text-[#F5F2EB] hover:text-[#F5F2EB]/75"
            >
              Índice
            </button>
            <button
              type="button"
              onClick={onRestartPrologue}
              className="editorial-link font-sans text-[13px] font-medium text-[#F5F2EB]/65 hover:text-[#F5F2EB]"
            >
              Recomeçar
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
