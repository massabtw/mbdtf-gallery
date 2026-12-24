"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import {
  play808Thump,
  playChoirSwell,
  playRunawayE6,
  playVocoderEcho,
} from "@/lib/pianoSynth";

interface MpcPadConfig {
  id: "e6" | "choir" | "808" | "vocoder";
  keyLabel: string;
  keyCode: string;
  title: string;
  subtitle: string;
}

const MPC_PADS: readonly MpcPadConfig[] = [
  { id: "e6", keyLabel: "A", keyCode: "KeyA", title: "E6 PIANO", subtitle: "Nota de abertura" },
  { id: "choir", keyLabel: "S", keyCode: "KeyS", title: "CHOIR SWELL", subtitle: "Coro barroco" },
  { id: "808", keyLabel: "D", keyCode: "KeyD", title: "808 THUMP", subtitle: "Grave sub-harmônico" },
  { id: "vocoder", keyLabel: "F", keyCode: "KeyF", title: "VOCODER ECHO", subtitle: "Eco distorcido" },
];

interface MpcCodaProps {
  isActive: boolean;
  onPulseFlash: (intensity: number) => void;
  onReturnToRoom1: () => void;
  onRestartPrologue: () => void;
}

export function MpcCoda({
  isActive,
  onPulseFlash,
  onReturnToRoom1,
  onRestartPrologue,
}: MpcCodaProps) {
  const [litPads, setLitPads] = useState<Record<string, boolean>>({});
  const [lastTriggered, setLastTriggered] = useState<string | null>(null);
  const waveLineRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const triggerPad = useCallback(
    (pad: MpcPadConfig) => {
      if (pad.id === "e6") {
        playRunawayE6(1.0);
        onPulseFlash(0.28);
      } else if (pad.id === "choir") {
        playChoirSwell();
        onPulseFlash(0.36);
      } else if (pad.id === "808") {
        play808Thump();
        onPulseFlash(0.95);
      } else if (pad.id === "vocoder") {
        playVocoderEcho();
        onPulseFlash(0.45);
      }

      setLastTriggered(pad.title);
      setLitPads((prev) => ({ ...prev, [pad.id]: true }));
      if (timersRef.current[pad.id]) clearTimeout(timersRef.current[pad.id]);
      timersRef.current[pad.id] = setTimeout(() => {
        setLitPads((prev) => ({ ...prev, [pad.id]: false }));
      }, 280);
    },
    [onPulseFlash]
  );

  // Keyboard shortcuts A, S, D, F while Coda is active
  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const found = MPC_PADS.find((p) => p.keyCode === e.code);
      if (found) {
        e.preventDefault();
        triggerPad(found);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isActive, triggerPad]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
  }, []);

  // Subtle hairline energy horizon line driven by live audio
  useEffect(() => {
    if (!isActive) return;
    let rafId = 0;
    const animate = () => {
      const m = audioEngine.getMetrics();
      if (waveLineRef.current) {
        const scaleX = 0.25 + m.energy * 0.75;
        const opacity = 0.22 + m.bass * 0.65;
        waveLineRef.current.style.transform = `scaleX(${scaleX.toFixed(3)})`;
        waveLineRef.current.style.opacity = opacity.toFixed(3);
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [isActive]);

  return (
    <div className="relative h-full w-full bg-[#000000]/94 flex flex-col items-center justify-center px-6 md:px-14 pt-16 pb-20 overflow-hidden">
      {/* Subtle circular gold horizon aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 52% 38% at 50% 52%, rgba(212,175,55,0.08) 0%, transparent 72%)",
        }}
      />

      <div className="relative z-10 w-full max-w-3xl flex flex-col items-center text-center gap-7 md:gap-9">
        <header className="space-y-3">
          <p className="font-meta text-[10px] font-light uppercase tracking-[0.44em] text-[#D4AF37]/70">
            Coda Circular · Vocoder Outro
          </p>
          <h2 className="font-display text-2xl sm:text-4xl md:text-[2.6rem] tracking-[0.22em] text-[#F2ECE1] leading-snug">
            My Beautiful Dark Twisted Fantasy
          </h2>
          <p className="font-serif-editorial italic text-lg sm:text-xl text-[#D4AF37]/82">
            2010 — O círculo se fecha na nota onde começou.
          </p>
        </header>

        {/* Reactive gold hairline pulse */}
        <div className="w-full max-w-md h-px bg-[#D4AF37]/15 relative overflow-hidden">
          <div
            ref={waveLineRef}
            className="h-full w-full origin-center bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent"
            style={{ transform: "scaleX(0.3)", opacity: 0.3 }}
          />
        </div>

        {/* Minimalist 4-Pad Matte-Black Hardware MPC */}
        <div
          data-no-drag="true"
          className="relative w-full max-w-[600px] p-5 sm:p-7 bg-[#090808] border border-[#D4AF37]/24 shadow-[0_32px_90px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(255,235,175,0.08)]"
        >
          <div className="flex items-center justify-between mb-5 px-1">
            <span className="font-meta text-[9px] font-light uppercase tracking-[0.34em] text-[#F2ECE1]/42">
              Sampler · IV Pads
            </span>
            <span className="font-meta text-[9px] font-light uppercase tracking-[0.3em] text-[#D4AF37]/70">
              {lastTriggered ?? "A · S · D · F"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
            {MPC_PADS.map((pad) => {
              const lit = Boolean(litPads[pad.id]);
              return (
                <button
                  key={pad.id}
                  type="button"
                  data-pad={pad.id}
                  onClick={() => triggerPad(pad)}
                  className={`group relative aspect-square cursor-pointer flex flex-col items-center justify-center p-3 transition-all duration-150 focus:outline-none ${
                    lit
                      ? "scale-[0.96] bg-[#1a1308] shadow-[0_0_34px_rgba(212,175,55,0.44),inset_0_0_18px_rgba(212,175,55,0.22)]"
                      : "bg-[#111010] hover:bg-[#171310] shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]"
                  }`}
                  style={{
                    border: `1px solid ${lit ? "rgba(242,220,138,0.85)" : "rgba(212,175,55,0.28)"}`,
                  }}
                >
                  {/* Top gold LED indicator */}
                  <span
                    aria-hidden="true"
                    className="absolute top-3 h-[2px] w-7 transition-all duration-150"
                    style={{
                      backgroundColor: lit ? "#F5DC86" : "#D4AF37",
                      opacity: lit ? 1 : 0.25,
                      boxShadow: lit ? "0 0 12px rgba(212,175,55,0.95)" : "none",
                    }}
                  />

                  <span className="font-meta text-[10px] font-light uppercase tracking-[0.26em] text-[#D4AF37]/65 mb-1">
                    [{pad.keyLabel}]
                  </span>
                  <span className="font-display text-[11px] sm:text-xs tracking-[0.16em] text-[#F2ECE1] group-hover:text-[#F2DC8A] transition-colors leading-tight">
                    {pad.title}
                  </span>
                  <span className="font-serif-editorial italic text-[11px] text-[#F2ECE1]/45 mt-1">
                    {pad.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pure borderless circular navigation links */}
        <div className="flex flex-wrap items-center justify-center gap-8 pt-1">
          <button
            type="button"
            onClick={onReturnToRoom1}
            className="museum-link font-meta text-[10px] font-light uppercase tracking-[0.34em] text-[#D4AF37] hover:text-[#F2DC8A]"
          >
            Voltar à Sala I
          </button>
          <button
            type="button"
            onClick={onRestartPrologue}
            className="museum-link font-meta text-[10px] font-light uppercase tracking-[0.34em] text-[#F2ECE1]/58 hover:text-[#D4AF37]"
          >
            Recomeçar Prólogo
          </button>
        </div>
      </div>
    </div>
  );
}
