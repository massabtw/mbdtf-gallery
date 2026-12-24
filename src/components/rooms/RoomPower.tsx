"use client";

import { useEffect, useRef, useState } from "react";
import { EXHIBITION_ROOMS } from "@/data/exhibition";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import { SmartVideo } from "../SmartVideo";

interface RoomPowerProps {
  isActive: boolean;
  isNearby: boolean;
  onFlash: (intensity: number) => void;
}

export function RoomPower({ isActive, isNearby, onFlash }: RoomPowerProps) {
  const room = EXHIBITION_ROOMS[2];
  const [scrubMode, setScrubMode] = useState(false);

  const frescoVideoRef = useRef<HTMLVideoElement | null>(null);
  const frescoStageRef = useRef<HTMLDivElement | null>(null);
  const detailRef = useRef<HTMLDivElement | null>(null);
  const lightningRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);

  const mouseNormRef = useRef({ x: 0.5, y: 0.5, sx: 0.5, sy: 0.5 });
  const scrubTimeRef = useRef(0);
  const lastFlashAtRef = useRef(0);

  useEffect(() => {
    if (!isActive) return;
    let rafId = 0;

    const animate = (now: number) => {
      const m = mouseNormRef.current;
      m.sx += (m.x - m.sx) * 0.08;
      m.sy += (m.y - m.sy) * 0.08;

      const audio = audioEngine.getMetrics();
      const bass = audio.bass;

      // Restrained golden lightning flash on strong POWER bass peaks
      if (bass > 0.72 && now - lastFlashAtRef.current > 1100) {
        lastFlashAtRef.current = now;
        onFlash(0.55);
        if (lightningRef.current) {
          lightningRef.current.style.opacity = "0.28";
        }
      } else if (lightningRef.current) {
        const cur = parseFloat(lightningRef.current.style.opacity || "0");
        lightningRef.current.style.opacity = (cur * 0.88).toFixed(3);
      }

      // 3D baroque fresco tilt responding to cursor
      const rotY = (m.sx - 0.5) * 9.5;
      const rotX = (0.5 - m.sy) * 5.2;
      if (frescoStageRef.current) {
        frescoStageRef.current.style.transform = `perspective(1200px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) scale(${(1 + bass * 0.015).toFixed(4)})`;
        frescoStageRef.current.style.boxShadow = `0 38px 100px rgba(0,0,0,0.92), 0 0 ${(26 + bass * 68).toFixed(1)}px rgba(212,175,55,${(0.14 + bass * 0.34).toFixed(3)})`;
      }

      if (detailRef.current) {
        detailRef.current.style.transform = `translate3d(${((0.5 - m.sx) * 26).toFixed(2)}px, ${((0.5 - m.sy) * 14).toFixed(2)}px, 0)`;
      }

      // Scrub video timeline smoothly when Controlar Quadro is enabled
      const video = frescoVideoRef.current;
      if (video && Number.isFinite(video.duration) && video.duration > 0) {
        if (scrubMode) {
          const targetT = Math.max(0.05, Math.min(video.duration - 0.08, m.sx * video.duration));
          scrubTimeRef.current += (targetT - scrubTimeRef.current) * 0.14;
          if (Math.abs(video.currentTime - scrubTimeRef.current) > 0.04) {
            try {
              video.currentTime = scrubTimeRef.current;
            } catch {
              // ignore seek while decoding
            }
          }
        } else {
          scrubTimeRef.current = video.currentTime;
          // Gentle cadence modulation on live time
          const rate = 0.85 + Math.abs(m.sx - 0.5) * 0.55;
          if (Math.abs(video.playbackRate - rate) > 0.04) {
            video.playbackRate = rate;
          }
        }

        if (progressBarRef.current) {
          const pct = Math.max(0, Math.min(1, video.currentTime / video.duration));
          progressBarRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [isActive, scrubMode, onFlash]);

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    mouseNormRef.current.x = Math.max(0, Math.min(1, e.clientX / Math.max(window.innerWidth, 1)));
    mouseNormRef.current.y = Math.max(0, Math.min(1, e.clientY / Math.max(window.innerHeight, 1)));
  };

  return (
    <div
      onMouseMove={onMouseMove}
      className="relative h-full w-full flex flex-col items-center justify-center px-6 md:px-14 pt-16 pb-20 overflow-hidden"
    >
      {/* Golden bass lightning veil */}
      <div
        ref={lightningRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 opacity-0 mix-blend-screen"
        style={{
          background:
            "linear-gradient(125deg, transparent 22%, rgba(242,212,118,0.65) 49%, rgba(255,244,200,0.45) 51%, transparent 72%)",
        }}
      />

      <div className="relative z-10 w-full max-w-[1360px] flex flex-col items-center justify-center gap-5">
        {/* Title header */}
        <header className="text-center space-y-1.5">
          <p className="font-meta text-[10px] font-light uppercase tracking-[0.42em] text-[#D4AF37]/78">
            Ato {room.numeral} · {room.subtitle}
          </p>
          <h2 className="font-display text-4xl sm:text-5xl md:text-6xl tracking-[0.26em] text-[#F2ECE1] leading-none drop-shadow-[0_6px_26px_rgba(0,0,0,0.92)]">
            {room.numeral} · {room.title}
          </h2>
        </header>

        {/* Monumental Fresco + Vertical Detail Plate */}
        <div className="relative w-full flex items-center justify-center">
          <div
            ref={frescoStageRef}
            className="gilded-frame-heavy w-full max-w-[820px] aspect-[16/9] will-change-transform"
          >
            <div className="relative w-full h-full overflow-hidden border border-[#D4AF37]/40 bg-[#050404]">
              <SmartVideo
                src="/media/03a-power-fresco.mp4"
                isActive={isActive}
                isNearby={isNearby}
                manualControl={scrubMode}
                externalRef={frescoVideoRef}
                className="w-full h-full object-cover"
              />
              {/* Subtle hairline fresco scrub indicator */}
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-[#050404]/70">
                <span
                  ref={progressBarRef}
                  className="block h-full w-full origin-left bg-[#D4AF37]/85"
                  style={{ transform: "scaleX(0)" }}
                />
              </div>
            </div>
          </div>

          {/* Vertical Baroque Detail Companion (03b) */}
          <div
            ref={detailRef}
            className="hidden xl:block absolute right-[1%] bottom-[-6%] w-[185px] aspect-[3/4] gilded-frame will-change-transform"
          >
            <div className="gilded-frame-inner w-full h-full">
              <SmartVideo
                src="/media/03b-power-detail.mp4"
                isActive={isActive}
                isNearby={isNearby}
                className="w-full h-full object-cover"
              />
            </div>
            <p className="font-meta text-[9px] font-light uppercase tracking-[0.26em] text-[#D4AF37]/65 mt-2 text-right">
              Detalhe · Corrente & Mármore
            </p>
          </div>
        </div>

        {/* Quote + Borderless Mode Toggle */}
        <div className="flex flex-col items-center gap-3 text-center max-w-xl">
          <p className="font-serif-editorial italic text-lg sm:text-xl text-[#D4AF37]/92">
            &ldquo;{room.quote}&rdquo;
          </p>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setScrubMode(false)}
              data-active={!scrubMode ? "true" : "false"}
              className="museum-link font-meta text-[10px] font-light uppercase tracking-[0.3em]"
              style={{
                color: !scrubMode ? "#D4AF37" : "rgba(242,236,225,0.48)",
              }}
            >
              Tempo Vivo
            </button>
            <button
              type="button"
              onClick={() => setScrubMode(true)}
              data-active={scrubMode ? "true" : "false"}
              className="museum-link font-meta text-[10px] font-light uppercase tracking-[0.3em]"
              style={{
                color: scrubMode ? "#D4AF37" : "rgba(242,236,225,0.48)",
              }}
            >
              Controlar Quadro
            </button>
          </div>

          <p className="font-meta text-[9px] font-light uppercase tracking-[0.28em] text-[#F2ECE1]/42">
            {scrubMode
              ? "Mova o cursor horizontalmente para percorrer o afresco quadro a quadro"
              : "Mova o cursor para inclinar a perspectiva barroca e modular a cadência"}
          </p>
        </div>
      </div>
    </div>
  );
}
