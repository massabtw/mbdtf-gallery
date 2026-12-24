"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import { playRunawayE6 } from "@/lib/pianoSynth";
import { MosaicCanvas } from "./MosaicCanvas";

const REVEAL_STEPS = [0.0, 0.25, 0.55, 0.82, 1.0] as const;

interface Ripple {
  id: number;
}

interface RunawayPrologueProps {
  onEnter: () => void;
}

export function RunawayPrologue({ onEnter }: RunawayPrologueProps) {
  const [strikes, setStrikes] = useState(0);
  const [pressed, setPressed] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const strikesRef = useRef(0);
  const exitingRef = useRef(false);
  const rippleIdRef = useRef(0);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const revealTarget = REVEAL_STEPS[Math.min(strikes, 4)];
  const goldGlow = strikes * 0.22;

  const completeAndEnter = useCallback(
    (skipDelay = false) => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      audioEngine.unlockAndStart(0);

      const startExit = () => {
        setExiting(true);
        finishTimerRef.current = setTimeout(() => {
          onEnter();
        }, 900);
      };

      if (skipDelay) {
        startExit();
      } else {
        exitTimerRef.current = setTimeout(startExit, 700);
      }
    },
    [onEnter]
  );

  const handleStrike = useCallback(() => {
    if (exitingRef.current) return;
    if (strikesRef.current >= 4) return;

    const next = strikesRef.current + 1;
    strikesRef.current = next;
    setStrikes(next);
    setPressed(true);
    setTimeout(() => setPressed(false), 180);

    playRunawayE6(0.95 + next * 0.05);

    const id = ++rippleIdRef.current;
    setRipples((prev) => [...prev.slice(-4), { id }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 1200);

    if (next >= 4) {
      completeAndEnter(false);
    }
  }, [completeAndEnter]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Space" || e.code === "KeyE") {
        e.preventDefault();
        handleStrike();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    };
  }, [handleStrike]);

  return (
    <section
      aria-label="Prólogo — A Nota Única E6"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between px-6 py-8 md:py-11 transition-all duration-1000 ease-out ${
        exiting ? "opacity-0 scale-[1.03] pointer-events-none" : "opacity-100 scale-100"
      }`}
      style={{
        background:
          "radial-gradient(ellipse 68% 62% at 50% 46%, rgba(122, 11, 17, 0.34) 0%, rgba(42, 4, 8, 0.88) 44%, #080203 100%)",
      }}
    >
      {/* Ambient crimson pulse behind the gilded frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-700"
        style={{
          background:
            "radial-gradient(circle at 50% 46%, rgba(212, 175, 55, 0.16) 0%, transparent 48%)",
          opacity: 0.25 + revealTarget * 0.75,
        }}
      />

      {/* Monumental Title */}
      <header className="relative z-10 text-center space-y-2.5 max-w-4xl">
        <p className="font-meta text-[10px] font-light uppercase tracking-[0.42em] text-[#F2ECE1]/55">
          Exposição Barroca · Ato 0 · A Nota Única
        </p>
        <h1 className="font-display text-lg sm:text-2xl md:text-[1.75rem] lg:text-[2.1rem] tracking-[0.28em] md:tracking-[0.32em] text-[#D4AF37] leading-snug drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
          MY BEAUTIFUL DARK TWISTED FANTASY
        </h1>
      </header>

      {/* Centerpiece: Gilded Baroque Frame with GLSL Censored Mosaic Reveal */}
      <div className="relative z-10 flex items-center justify-center my-auto">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-10 rounded-full blur-3xl transition-opacity duration-700"
          style={{
            background: "rgba(212, 175, 55, 0.18)",
            opacity: 0.12 + revealTarget * 0.38,
          }}
        />
        <div
          className="gilded-frame-heavy relative transition-transform duration-700 ease-out"
          style={{
            transform: `scale(${pressed ? 1.018 : 1 + revealTarget * 0.015})`,
          }}
        >
          <div className="relative w-[min(42vh,340px)] sm:w-[min(44vh,370px)] aspect-square overflow-hidden bg-[#080203] border border-[#D4AF37]/30">
            <MosaicCanvas
              imageSrc="/artwork/01-cover-official.jpg"
              reveal={revealTarget}
              goldGlow={goldGlow}
            />
          </div>
        </div>
      </div>

      {/* Interactive Single Piano Key / MPC Pad: E6 */}
      <div className="relative z-10 flex flex-col items-center gap-4">
        <div className="relative flex items-center justify-center">
          {/* Expanding golden strike ripples */}
          {ripples.map((r) => (
            <span
              key={r.id}
              aria-hidden="true"
              className="pointer-events-none absolute h-20 w-20 rounded-sm border border-[#D4AF37]/75 animate-gold-ripple"
            />
          ))}

          <button
            type="button"
            onClick={handleStrike}
            aria-label="Tocar a nota E6 de Runaway"
            className={`group relative flex h-16 w-28 sm:h-[4.5rem] sm:w-32 flex-col items-center justify-center cursor-pointer transition-all duration-150 focus:outline-none ${
              pressed
                ? "scale-[0.96] bg-[#1b0908] shadow-[0_0_38px_rgba(212,175,55,0.48),inset_0_0_18px_rgba(212,175,55,0.28)]"
                : "bg-[#0d0707]/90 hover:bg-[#160909] shadow-[0_14px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(122,11,17,0.24)] hover:shadow-[0_14px_44px_rgba(0,0,0,0.9),0_0_32px_rgba(212,175,55,0.24)]"
            }`}
            style={{
              border: "1px solid rgba(212, 175, 55, 0.45)",
            }}
          >
            {/* Subtle top LED hairline */}
            <span
              aria-hidden="true"
              className="absolute top-2 h-[2px] w-7 transition-all duration-300"
              style={{
                backgroundColor: pressed || strikes >= 4 ? "#F5DC86" : "#D4AF37",
                opacity: pressed ? 1 : 0.35 + strikes * 0.16,
                boxShadow: pressed || strikes > 0 ? "0 0 10px rgba(212,175,55,0.85)" : "none",
              }}
            />
            <span className="font-display mt-1 text-lg tracking-[0.26em] text-[#D4AF37] group-hover:text-[#F2DC8A] transition-colors">
              E6
            </span>
          </button>
        </div>

        {/* 4 tactile strike pips */}
        <div className="flex items-center gap-3" aria-label={`${strikes} de 4 toques`}>
          {[0, 1, 2, 3].map((i) => {
            const lit = i < strikes;
            return (
              <span
                key={i}
                className="h-1.5 w-1.5 rotate-45 transition-all duration-500"
                style={{
                  backgroundColor: lit ? "#D4AF37" : "transparent",
                  border: `1px solid ${lit ? "#F2DC8A" : "rgba(212, 175, 55, 0.35)"}`,
                  boxShadow: lit ? "0 0 10px rgba(212, 175, 55, 0.85)" : "none",
                  transform: `rotate(45deg) scale(${lit ? 1.15 : 0.9})`,
                }}
              />
            );
          })}
        </div>

        <p className="font-serif-editorial italic text-sm sm:text-base md:text-[1.05rem] text-[#F2ECE1]/78 text-center tracking-wide max-w-md">
          {strikes < 4
            ? "Toque a nota quatro vezes para abrir a exposição (clique ou Espaço)"
            : "Abrindo as portas da galeria..."}
        </p>

        <button
          type="button"
          onClick={() => completeAndEnter(true)}
          className="museum-link font-meta text-[10px] font-light uppercase tracking-[0.34em] text-[#F2ECE1]/45 hover:text-[#D4AF37] mt-1"
        >
          Entrar direto
        </button>
      </div>
    </section>
  );
}
