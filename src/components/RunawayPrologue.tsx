"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { OFFICIAL_COVER_URL } from "@/data/exhibition";
import { audioEngine } from "@/lib/AudioReactiveEngine";

interface RunawayPrologueProps {
  onEnter: () => void;
}

export function RunawayPrologue({ onEnter }: RunawayPrologueProps) {
  const [strikes, setStrikes] = useState(0);
  const [pulsing, setPulsing] = useState(false);
  const [exiting, setExiting] = useState(false);

  const strikesRef = useRef(0);
  const exitingRef = useRef(false);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  // Pre-warm real E6 piano sample on mount for zero-latency first strike
  useEffect(() => {
    void audioEngine.preloadE6Sample();
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  const enterFilm = useCallback(
    (delayMs: number) => {
      if (exitingRef.current) return;
      exitingRef.current = true;

      const t1 = setTimeout(() => {
        setExiting(true);
        const t2 = setTimeout(() => {
          onEnter();
        }, 900);
        timersRef.current.push(t2);
      }, delayMs);
      timersRef.current.push(t1);
    },
    [onEnter]
  );

  const handleStrike = useCallback(() => {
    if (exitingRef.current) return;
    const next = Math.min(4, strikesRef.current + 1);
    strikesRef.current = next;
    setStrikes(next);
    setPulsing(true);

    void audioEngine.playRealE6Note();

    const tPulse = setTimeout(() => setPulsing(false), 260);
    timersRef.current.push(tPulse);

    if (next >= 4) {
      // Let the 4th real E6 piano note ring briefly, then dissolve into Act 01
      enterFilm(420);
    }
  }, [enterFilm]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Space" || e.code === "KeyE") {
        e.preventDefault();
        handleStrike();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleStrike]);

  const crimsonOpacity = 0.22 + strikes * 0.14 + (pulsing ? 0.14 : 0);
  const coverScale = 1 + strikes * 0.009 + (pulsing ? 0.022 : 0);

  return (
    <section
      aria-label="My Beautiful Dark Twisted Fantasy — Prólogo"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#050404] px-6 py-8 md:py-11 transition-all duration-[900ms] ease-out ${
        exiting ? "opacity-0 scale-[1.02] pointer-events-none" : "opacity-100 scale-100"
      }`}
    >
      {/* Subtle crimson velvet bloom behind the sharp cover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500 ease-out"
        style={{
          background:
            "radial-gradient(ellipse 56% 52% at 50% 42%, rgba(143, 11, 16, 0.42) 0%, rgba(56, 4, 8, 0.24) 48%, transparent 78%)",
          opacity: crimsonOpacity,
        }}
      />

      {/* Top minimal eyebrow */}
      <header className="relative z-10 text-center">
        <p className="font-sans text-[10px] font-light uppercase tracking-[0.38em] text-[#EAE3D5]/55">
          Kanye West · 2010
        </p>
      </header>

      {/* Centerpiece: 100% sharp original album cover + editorial title */}
      <div className="relative z-10 flex flex-col items-center gap-7 md:gap-8 my-auto max-w-4xl w-full">
        <button
          type="button"
          onClick={handleStrike}
          aria-label="Tocar a nota E6 de Runaway"
          className="group relative cursor-pointer bg-transparent border-0 p-0 focus:outline-none"
        >
          {/* Ambient crimson reflection glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-8 rounded-full blur-3xl transition-opacity duration-500"
            style={{
              background: "rgba(143, 11, 16, 0.55)",
              opacity: pulsing ? 0.6 : 0.16 + strikes * 0.08,
            }}
          />

          <div
            className="relative w-[220px] sm:w-[270px] md:w-[310px] aspect-square overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.92),0_0_1px_rgba(244,239,230,0.2)] transition-transform duration-300 ease-out"
            style={{
              transform: `scale(${coverScale.toFixed(4)})`,
            }}
          >
            <img
              src={OFFICIAL_COVER_URL}
              alt="My Beautiful Dark Twisted Fantasy — capa oficial"
              draggable={false}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Subtle warm floor reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none mx-auto mt-1 h-6 w-[84%] rounded-full blur-xl transition-opacity duration-500"
            style={{
              background: "rgba(182, 24, 34, 0.4)",
              opacity: 0.25 + strikes * 0.1,
            }}
          />
        </button>

        {/* Official Album Title in Bodoni Moda */}
        <h1 className="font-display text-2xl sm:text-4xl md:text-[2.85rem] font-normal tracking-[0.14em] text-[#F4EFE6] text-center leading-[1.16] max-w-3xl drop-shadow-[0_6px_28px_rgba(0,0,0,0.8)]">
          MY BEAUTIFUL DARK
          <br className="hidden sm:block" /> TWISTED FANTASY
        </h1>

        {/* Clean 4-dash gold strike trigger (zero boxed button) */}
        <div className="flex flex-col items-center gap-3.5">
          <div
            className="flex items-center gap-4"
            aria-label={`${strikes} de 4 toques`}
          >
            {[0, 1, 2, 3].map((idx) => {
              const lit = idx < strikes;
              return (
                <span
                  key={idx}
                  className="block h-[2px] w-7 transition-all duration-300 ease-out"
                  style={{
                    backgroundColor: lit ? "#D4AF37" : "rgba(234, 227, 213, 0.22)",
                    boxShadow: lit ? "0 0 12px rgba(212, 175, 55, 0.65)" : "none",
                    transform: lit ? "scaleX(1.08)" : "scaleX(1)",
                  }}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleStrike}
            className="cursor-pointer bg-transparent border-0 p-0 font-display italic text-sm md:text-base text-[#EAE3D5]/75 hover:text-[#F4EFE6] transition-colors tracking-[0.02em]"
          >
            {strikes < 4
              ? "Toque a nota quatro vezes (clique ou Espaço)"
              : "Abrindo o filme..."}
          </button>
        </div>
      </div>

      {/* Discreet footer skip link */}
      <footer className="relative z-10 text-center">
        <button
          type="button"
          onClick={() => enterFilm(0)}
          className="cinema-link font-sans text-[10px] font-light uppercase tracking-[0.34em] text-[#EAE3D5]/45 hover:text-[#D4AF37]"
        >
          Entrar direto
        </button>
      </footer>
    </section>
  );
}
