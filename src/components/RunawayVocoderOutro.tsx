"use client";

import { useEffect, useRef, useState } from "react";
import { OFFICIAL_COVER_ART } from "@/data/manifest";
import { audioEngine } from "@/lib/AudioReactiveEngine";

interface RunawayVocoderOutroProps {
  onBackToHall: () => void;
  onRestartPrologue: () => void;
}

export function RunawayVocoderOutro({
  onBackToHall,
  onRestartPrologue,
}: RunawayVocoderOutroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fireWrapRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const [dissolved, setDissolved] = useState(false);
  const dissolvedRef = useRef(false);

  useEffect(() => {
    audioEngine.enterOutro();

    const v = videoRef.current;
    if (v) {
      v.playbackRate = 0.6;
      v.currentTime = 0;
      void v.play().catch(() => {});
    }

    const startPerf = performance.now();
    let rafId = 0;

    const animate = (now: number) => {
      const m = audioEngine.getFrameMetrics();
      const elapsed = (now - startPerf) * 0.001;

      if (!dissolvedRef.current && elapsed >= 16) {
        dissolvedRef.current = true;
        setDissolved(true);
      }

      // Smooth fade of slow-motion phoenix fire into pure #000000
      const fireFade = dissolvedRef.current
        ? 0
        : Math.max(0, Math.min(1, 1 - (elapsed - 6) / 10));

      if (fireWrapRef.current) {
        const op = fireFade * (0.48 + m.mid * 0.22);
        const scale = 1.04 + elapsed * 0.004 + m.bass * 0.018;
        fireWrapRef.current.style.opacity = op.toFixed(3);
        fireWrapRef.current.style.transform = `scale(${Math.min(1.18, scale).toFixed(4)})`;
      }

      if (glowRef.current) {
        glowRef.current.style.opacity = ((0.12 + m.energy * 0.34) * Math.max(0.18, fireFade)).toFixed(3);
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleFastDissolve = (e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement | null)?.closest("button, a")) return;
    if (!dissolvedRef.current) {
      dissolvedRef.current = true;
      setDissolved(true);
    }
  };

  return (
    <section
      aria-label="Outro — Runaway"
      onClick={handleFastDissolve}
      className="fixed inset-0 z-20 h-screen w-screen overflow-hidden bg-[#000000] flex items-center justify-center px-6"
    >
      {/* Slow-motion hypnotic nocturnal phoenix fire */}
      <div
        ref={fireWrapRef}
        className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform transition-opacity duration-1000"
        style={{ opacity: dissolved ? 0 : 0.5 }}
      >
        <video
          ref={videoRef}
          src="/media/06b-phoenix-fire.mp4"
          muted
          playsInline
          loop
          preload="auto"
          className="h-full w-full object-cover"
          style={{
            filter: "contrast(1.22) saturate(1.15) brightness(0.62) hue-rotate(-8deg)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 66% at 50% 48%, rgba(120,10,14,0.22) 0%, rgba(18,2,4,0.78) 54%, #000000 100%)",
          }}
        />
      </div>

      {/* Subtle vocoder warmth pulse */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mix-blend-screen"
        style={{
          background:
            "radial-gradient(ellipse 46% 40% at 50% 46%, rgba(168,20,26,0.45) 0%, rgba(212,175,55,0.1) 46%, transparent 76%)",
          opacity: 0.16,
        }}
      />

      {/* Seamless fullscreen radial dark backing for 100% legible typography (zero rectangular edge) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            "radial-gradient(ellipse 46% 52% at 50% 50%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.68) 54%, transparent 100%)",
        }}
      />

      <div className="relative z-20 flex flex-col items-center text-center gap-6 md:gap-7 px-8 py-10 max-w-2xl">
        <div className="w-40 md:w-48 aspect-square overflow-hidden shadow-[0_28px_90px_rgba(0,0,0,0.98),0_0_1px_rgba(244,239,230,0.22)]">
          <img
            src={OFFICIAL_COVER_ART}
            alt="My Beautiful Dark Twisted Fantasy — capa oficial"
            draggable={false}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="space-y-2.5">
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-normal tracking-[0.2em] text-[#F4EFE6] leading-snug drop-shadow-[0_2px_18px_rgba(0,0,0,0.95)]">
            MY BEAUTIFUL DARK
            <br />
            TWISTED FANTASY
          </h2>
          <p className="font-sans text-[10px] font-light uppercase tracking-[0.36em] text-[#EAE3D5]/65">
            Kanye West · 2010
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-8 pt-2">
          <button
            type="button"
            onClick={onBackToHall}
            className="portal-link font-sans text-[10px] font-light uppercase tracking-[0.32em] text-[#F4EFE6] hover:text-[#D4AF37]"
          >
            Voltar ao Salão
          </button>
          <button
            type="button"
            onClick={onRestartPrologue}
            className="portal-link font-sans text-[10px] font-light uppercase tracking-[0.32em] text-[#EAE3D5]/65 hover:text-[#F4EFE6]"
          >
            Recomeçar Prólogo
          </button>
        </div>
      </div>
    </section>
  );
}
