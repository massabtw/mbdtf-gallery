"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { OFFICIAL_COVER_ART } from "@/data/manifest";
import { audioEngine } from "@/lib/AudioReactiveEngine";

interface BaroqueReliquaryPrologueProps {
  onEnterHall: () => void;
}

export function BaroqueReliquaryPrologue({
  onEnterHall,
}: BaroqueReliquaryPrologueProps) {
  const [strikes, setStrikes] = useState(0);
  const [pulsing, setPulsing] = useState(false);
  const [exiting, setExiting] = useState(false);

  const strikesRef = useRef(0);
  const exitingRef = useRef(false);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => {
    void audioEngine.preloadE6Sample();
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  const finishAndEnter = useCallback(
    (delayMs: number) => {
      if (exitingRef.current) return;
      exitingRef.current = true;

      const t1 = setTimeout(() => {
        setExiting(true);
        const t2 = setTimeout(() => {
          onEnterHall();
        }, 520);
        timersRef.current.push(t2);
      }, delayMs);
      timersRef.current.push(t1);
    },
    [onEnterHall]
  );

  const handleStrike = useCallback(() => {
    if (exitingRef.current) return;
    const next = Math.min(4, strikesRef.current + 1);
    strikesRef.current = next;
    setStrikes(next);
    setPulsing(true);

    void audioEngine.playRealE6Note();

    const tPulse = setTimeout(() => setPulsing(false), 180);
    timersRef.current.push(tPulse);

    if (next >= 4) {
      finishAndEnter(550);
    }
  }, [finishAndEnter]);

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

  return (
    <section
      aria-label="My Beautiful Dark Twisted Fantasy — Abertura"
      className={`fixed inset-0 z-30 flex h-screen w-screen flex-col items-center justify-between bg-[#8F0B14] px-6 py-8 md:py-11 transition-opacity duration-500 ease-out ${
        exiting ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Subtle matte print edge vignette (zero neon, zero sparkles) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 72% 72% at 50% 48%, transparent 45%, rgba(64, 4, 9, 0.48) 100%)",
        }}
      />

      {/* Minimal top alignment spacer */}
      <div className="relative z-10 h-4" />

      {/* Center Swiss Editorial Stack */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-7 text-center my-auto">
        <button
          type="button"
          onClick={handleStrike}
          aria-label="Tocar a nota E6 de Runaway"
          className="cursor-pointer bg-transparent border-0 p-0 focus:outline-none select-none"
        >
          <div
            className="w-[220px] sm:w-[260px] md:w-[300px] aspect-square overflow-hidden shadow-[0_28px_72px_rgba(0,0,0,0.52)] transition-transform duration-200 ease-out"
            style={{
              transform: pulsing ? "scale(1.025)" : "scale(1)",
            }}
          >
            <img
              src={OFFICIAL_COVER_ART}
              alt="My Beautiful Dark Twisted Fantasy — capa oficial"
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>
        </button>

        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl md:text-[2.45rem] font-bold tracking-[-0.03em] text-[#F5F2EB] leading-[1.04]">
            MY BEAUTIFUL DARK TWISTED FANTASY
          </h1>
          <p className="font-sans text-[12px] font-medium text-[#F5F2EB]/70">
            Kanye West — 2010
          </p>
        </div>

        {/* 4 Clean White Hairline Strike Bars */}
        <div className="flex flex-col items-center gap-3 pt-1">
          <div
            className="flex items-center gap-3"
            aria-label={`${strikes} de 4 toques`}
          >
            {[0, 1, 2, 3].map((idx) => {
              const lit = idx < strikes;
              return (
                <span
                  key={idx}
                  className="block h-[2px] w-7 transition-colors duration-200"
                  style={{
                    backgroundColor: lit ? "#F5F2EB" : "rgba(245, 242, 235, 0.25)",
                  }}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleStrike}
            className="cursor-pointer bg-transparent border-0 p-0 font-sans text-[13px] font-normal text-[#F5F2EB]/80 hover:text-[#F5F2EB] transition-colors"
          >
            {strikes < 4 ? "Toque quatro vezes para entrar" : "Entrando..."}
          </button>
        </div>
      </div>

      {/* Discreet skip link */}
      <footer className="relative z-10 text-center">
        <button
          type="button"
          onClick={() => finishAndEnter(0)}
          className="editorial-link font-sans text-[12px] font-medium text-[#F5F2EB]/65 hover:text-[#F5F2EB]"
        >
          Pular
        </button>
      </footer>
    </section>
  );
}
