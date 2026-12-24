"use client";

import { useEffect, useRef } from "react";
import { OFFICIAL_COVER_URL } from "@/data/exhibition";
import { audioEngine } from "@/lib/AudioReactiveEngine";

interface RunawayOutroProps {
  onRestart: () => void;
  onBackToTracks: () => void;
}

export function RunawayOutro({
  onRestart,
  onBackToTracks,
}: RunawayOutroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoWrapRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const plateRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (v) {
      v.playbackRate = 0.65;
      v.currentTime = 0;
      void v.play().catch(() => {});
    }

    const mountedAt = performance.now();
    let rafId = 0;

    const animate = (now: number) => {
      const m = audioEngine.getMetrics();
      const elapsed = Math.max(m.relativeTime, (now - mountedAt) * 0.001);

      // Slow-motion nocturnal fire dissolves gracefully over ~18s into pure #000000
      const fireFade = Math.max(0, Math.min(1, 1 - (elapsed - 6) / 12));
      const plateReveal = Math.max(0.28, Math.min(1, (elapsed - 1.5) / 10));

      if (videoWrapRef.current) {
        const op = fireFade * (0.58 + m.mid * 0.24);
        const scale = 1.04 + elapsed * 0.004 + m.bass * 0.02;
        videoWrapRef.current.style.opacity = op.toFixed(3);
        videoWrapRef.current.style.transform = `scale(${Math.min(1.18, scale).toFixed(4)})`;
      }

      if (glowRef.current) {
        const glowOp = (0.14 + m.energy * 0.42) * Math.max(0.2, fireFade);
        glowRef.current.style.opacity = glowOp.toFixed(3);
      }

      if (plateRef.current) {
        plateRef.current.style.opacity = plateReveal.toFixed(3);
        plateRef.current.style.transform = `translate3d(0, ${((1 - plateReveal) * 14).toFixed(1)}px, 0)`;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <section
      aria-label="Outro — Runaway"
      className="fixed inset-0 z-10 h-screen w-screen overflow-hidden bg-[#000000] flex items-center justify-center px-6"
    >
      {/* Slow-motion hypnotic phoenix fire bathed in crimson */}
      <div
        ref={videoWrapRef}
        className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform"
        style={{ opacity: 0.62 }}
      >
        <video
          ref={videoRef}
          src="/media/05b-phoenix-fire.mp4"
          muted
          playsInline
          loop
          preload="auto"
          className="h-full w-full object-cover"
          style={{
            filter: "contrast(1.22) saturate(1.18) brightness(0.72) hue-rotate(-10deg)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 64% at 50% 48%, rgba(143,11,16,0.22) 0%, rgba(30,2,4,0.68) 58%, #000000 100%)",
          }}
        />
      </div>

      {/* Audio-reactive vocoder warmth glow */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mix-blend-screen"
        style={{
          background:
            "radial-gradient(ellipse 48% 44% at 50% 46%, rgba(180,22,28,0.48) 0%, rgba(212,175,55,0.12) 48%, transparent 78%)",
          opacity: 0.2,
        }}
      />

      {/* Solemn Official Closing Plate */}
      <div
        ref={plateRef}
        className="relative z-20 flex flex-col items-center text-center gap-6 md:gap-7 max-w-2xl pb-16"
        style={{ opacity: 0.35 }}
      >
        <div className="w-36 md:w-44 aspect-square overflow-hidden shadow-[0_28px_80px_rgba(0,0,0,0.95),0_0_1px_rgba(244,239,230,0.18)]">
          <img
            src={OFFICIAL_COVER_URL}
            alt="My Beautiful Dark Twisted Fantasy — capa oficial"
            draggable={false}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-2.5">
          <h2 className="font-display text-xl sm:text-3xl md:text-4xl font-normal tracking-[0.2em] text-[#F4EFE6] leading-snug">
            MY BEAUTIFUL DARK
            <br />
            TWISTED FANTASY
          </h2>
          <p className="font-sans text-[10px] font-light uppercase tracking-[0.35em] text-[#EAE3D5]/50">
            Kanye West · 2010
          </p>
        </div>

        <div className="flex items-center justify-center gap-8 pt-2">
          <button
            type="button"
            onClick={onRestart}
            className="cinema-link font-sans text-[10px] font-light uppercase tracking-[0.3em] text-[#F4EFE6] hover:text-[#D4AF37]"
          >
            Recomeçar
          </button>
          <button
            type="button"
            onClick={onBackToTracks}
            className="cinema-link font-sans text-[10px] font-light uppercase tracking-[0.3em] text-[#EAE3D5]/60 hover:text-[#F4EFE6]"
          >
            Voltar às faixas
          </button>
        </div>
      </div>
    </section>
  );
}
