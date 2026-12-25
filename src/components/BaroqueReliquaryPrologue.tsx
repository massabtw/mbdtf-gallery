"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { OFFICIAL_COVER_ART } from "@/data/manifest";
import { audioEngine } from "@/lib/AudioReactiveEngine";

interface BaroqueReliquaryPrologueProps {
  onEnterHall: () => void;
}

const TOTAL_STRIKES = 4;
const STRIKE_LABELS = ["01", "02", "03", "04"] as const;

export function BaroqueReliquaryPrologue({
  onEnterHall,
}: BaroqueReliquaryPrologueProps) {
  const [strikes, setStrikes] = useState(0);
  const [recoiling, setRecoiling] = useState(false);
  const [tensionKey, setTensionKey] = useState(0);
  const [noteFlash, setNoteFlash] = useState(false);
  const [gatefoldOpen, setGatefoldOpen] = useState(false);

  const strikesRef = useRef(0);
  const gatefoldRef = useRef(false);
  const onEnterHallRef = useRef(onEnterHall);
  const coverTiltRef = useRef<HTMLDivElement | null>(null);
  const scopeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const tiltTargetRef = useRef({ rx: 0, ry: 0 });
  const tiltSmoothRef = useRef({ rx: 0, ry: 0 });

  useEffect(() => {
    onEnterHallRef.current = onEnterHall;
  }, [onEnterHall]);

  useEffect(() => {
    void audioEngine.preloadE6Sample();
  }, []);

  // Smooth 60fps physical vinyl tilt (±4.5deg) + real E6 Web Audio oscilloscope
  useEffect(() => {
    const waveBuf = new Uint8Array(new ArrayBuffer(256));
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(window.innerWidth, 1) - 0.5; // -0.5..0.5
      const ny = e.clientY / Math.max(window.innerHeight, 1) - 0.5;
      tiltTargetRef.current.ry = Math.max(-4.5, Math.min(4.5, nx * 9.0));
      tiltTargetRef.current.rx = Math.max(-4.5, Math.min(4.5, -ny * 9.0));
    };

    const onPointerLeave = () => {
      tiltTargetRef.current.rx = 0;
      tiltTargetRef.current.ry = 0;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);

    const drawLoop = () => {
      // 1. Update vinyl jacket physical 3D tilt
      const smooth = tiltSmoothRef.current;
      const target = tiltTargetRef.current;
      smooth.rx += (target.rx - smooth.rx) * 0.1;
      smooth.ry += (target.ry - smooth.ry) * 0.1;

      if (coverTiltRef.current) {
        const sx = (-smooth.ry * 3.2).toFixed(1);
        const sy = (28 + smooth.rx * 2.4).toFixed(1);
        coverTiltRef.current.style.transform = `perspective(1100px) rotateX(${smooth.rx.toFixed(2)}deg) rotateY(${smooth.ry.toFixed(2)}deg)`;
        coverTiltRef.current.style.boxShadow = `${sx}px ${sy}px 68px rgba(0,0,0,0.52), 0 4px 18px rgba(0,0,0,0.34)`;
      }

      // 2. Draw real-time E6 oscilloscope waveform
      const canvas = scopeCanvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cw = 224;
        const ch = 40;
        if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
          canvas.width = Math.round(cw * dpr);
          canvas.height = Math.round(ch * dpr);
        }
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, cw, ch);

          const hasData = audioEngine.getTimeDomainData(waveBuf);

          // Subtle baseline reference hairline
          ctx.strokeStyle = "rgba(245, 242, 235, 0.14)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, ch * 0.5);
          ctx.lineTo(cw, ch * 0.5);
          ctx.stroke();

          // Live waveform stroke (1.25px ivory)
          let peakDev = 0;
          if (hasData) {
            for (let i = 0; i < waveBuf.length; i++) {
              const dev = Math.abs((waveBuf[i] - 128) / 128);
              if (dev > peakDev) peakDev = dev;
            }
          }

          ctx.strokeStyle =
            peakDev > 0.015 ? "rgba(245, 242, 235, 0.96)" : "rgba(245, 242, 235, 0.42)";
          ctx.lineWidth = 1.25;
          ctx.lineJoin = "round";
          ctx.beginPath();

          const step = cw / (waveBuf.length - 1);
          for (let i = 0; i < waveBuf.length; i++) {
            const x = i * step;
            // Taper edges smoothly into the baseline
            const edgeFade = Math.sin((i / (waveBuf.length - 1)) * Math.PI);
            const raw = hasData ? (waveBuf[i] - 128) / 128 : 0;
            const amp = Math.max(-1, Math.min(1, raw * 3.4)) * edgeFade;
            const y = ch * 0.5 + amp * (ch * 0.42);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(drawLoop);
    };

    rafId = requestAnimationFrame(drawLoop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  const triggerStrike = useCallback(() => {
    if (gatefoldRef.current) return;
    void audioEngine.playRealE6Note();

    const next = Math.min(TOTAL_STRIKES, strikesRef.current + 1);
    strikesRef.current = next;
    setStrikes(next);
    setRecoiling(true);
    setNoteFlash(true);
    setTensionKey((k) => k + 1);

    window.setTimeout(() => setRecoiling(false), 170);
    window.setTimeout(() => setNoteFlash(false), 380);

    if (next >= TOTAL_STRIKES) {
      gatefoldRef.current = true;
      window.setTimeout(() => {
        setGatefoldOpen(true);
        onEnterHallRef.current();
      }, 550);
    }
  }, []);

  const handleSkip = useCallback(() => {
    if (gatefoldRef.current) return;
    gatefoldRef.current = true;
    setGatefoldOpen(true);
    onEnterHallRef.current();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Space" || e.key.toLowerCase() === "e") {
        e.preventDefault();
        triggerStrike();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerStrike]);

  return (
    <section
      aria-label="Prólogo — My Beautiful Dark Twisted Fantasy"
      className="fixed inset-0 z-30 flex h-screen w-screen flex-col justify-between overflow-hidden bg-[#8F0B14] text-[#F5F2EB] select-none"
    >
      {/* Subtle matte vinyl vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 84% 80% at 50% 48%, transparent 32%, rgba(9, 8, 8, 0.36) 100%)",
        }}
      />

      {/* Monumental debossed background poster typography */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <span className="font-display text-[24vw] font-extrabold leading-none tracking-[-0.06em] text-[#770810] whitespace-nowrap">
          FANTASY
        </span>
      </div>

      {/* Top architectural strip (limited by 1px hairline) */}
      <header
        className={`hairline-b relative z-20 flex h-12 shrink-0 items-center justify-between px-6 sm:px-8 font-sans text-[11px] font-medium tracking-[0.04em] transition-transform duration-500 ease-out ${
          gatefoldOpen ? "-translate-y-full opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <span className="text-[#F5F2EB]/65">ROC-A-FELLA / DEF JAM</span>
        <span className="hidden sm:inline text-[#F5F2EB]/55">
          HONOLULU SESSIONS · 2010
        </span>
        <span
          className={`tabular-nums transition-colors duration-200 ${
            noteFlash ? "text-[#F5F2EB]" : "text-[#F5F2EB]/60"
          }`}
        >
          NOTA E6 · 1318.51 HZ
        </span>
      </header>

      {/* Tactile vinyl centerpiece */}
      <div
        className={`relative z-20 flex flex-1 items-center justify-center px-6 transition-all duration-500 ease-out ${
          gatefoldOpen ? "-translate-y-6 scale-[0.98] opacity-0" : "translate-y-0 scale-100 opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={triggerStrike}
          aria-label="Tocar nota E6 de Runaway"
          className="group relative cursor-pointer focus:outline-none"
        >
          <div
            ref={coverTiltRef}
            className="will-change-transform"
            style={{
              boxShadow: "0 28px 68px rgba(0,0,0,0.52), 0 4px 18px rgba(0,0,0,0.34)",
            }}
          >
            <div
              className={`relative aspect-square w-[210px] sm:w-[260px] md:w-[300px] lg:w-[320px] max-h-[48vh] max-w-[48vh] overflow-hidden border border-[#F5F2EB]/14 transition-transform duration-150 ease-out ${
                recoiling ? "scale-[0.972]" : "scale-100 group-hover:scale-[1.01]"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={OFFICIAL_COVER_ART}
                alt="My Beautiful Dark Twisted Fantasy — Capa Oficial"
                draggable={false}
                className="h-full w-full object-cover"
              />

              {/* Subtle physical vinyl sleeve specular sheen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-black/25"
              />

              {/* Tension hairline sweeping across the jacket on each E6 strike */}
              {tensionKey > 0 && (
                <div
                  key={tensionKey}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/2 h-[1px] -translate-y-1/2 bg-[#F5F2EB]/80 animate-[tensionSweep_420ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
                />
              )}
            </div>
          </div>
        </button>
      </div>

      {/* Bottom Swiss typographic block + real E6 oscilloscope */}
      <footer
        className={`hairline-t relative z-20 shrink-0 px-6 py-4 sm:px-8 sm:py-5 transition-transform duration-500 ease-out ${
          gatefoldOpen ? "translate-y-full opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-12">
          {/* Left: Monumental title + album subtitle */}
          <div className="md:col-span-5">
            <h1 className="font-display text-lg sm:text-2xl lg:text-[1.72rem] font-bold leading-[1.02] tracking-[-0.03em] text-[#F5F2EB]">
              MY BEAUTIFUL DARK TWISTED FANTASY
            </h1>
            <p className="mt-1 font-sans text-[12px] font-normal text-[#F5F2EB]/68">
              Kanye West · Fifth Studio Album
            </p>
          </div>

          {/* Center: Minimalist live E6 waveform oscilloscope */}
          <div className="hidden md:flex md:col-span-3 flex-col items-center justify-end">
            <canvas
              ref={scopeCanvasRef}
              aria-hidden="true"
              className="h-10 w-56"
            />
          </div>

          {/* Right: 4 tabular strike markers + instruction + Pular */}
          <div className="flex flex-col items-start md:items-end justify-end gap-2 md:col-span-4">
            <div
              className="flex items-center gap-4"
              aria-label={`Nota tocada ${strikes} de ${TOTAL_STRIKES} vezes`}
            >
              {STRIKE_LABELS.map((label, idx) => {
                const active = idx < strikes;
                return (
                  <span
                    key={label}
                    className={`font-sans text-[12px] font-semibold tabular-nums transition-opacity duration-200 pb-0.5 ${
                      active
                        ? "opacity-100 border-b border-[#F5F2EB]"
                        : "opacity-25 border-b border-transparent"
                    }`}
                  >
                    {label}
                  </span>
                );
              })}
            </div>

            <div className="flex items-center gap-4 font-sans text-[12px]">
              <button
                type="button"
                onClick={triggerStrike}
                className="cursor-pointer text-[#F5F2EB]/78 transition-colors hover:text-[#F5F2EB]"
              >
                Toque 4× ou Espaço
              </button>
              <span aria-hidden="true" className="text-[#F5F2EB]/25">
                ·
              </span>
              <button
                type="button"
                onClick={handleSkip}
                className="editorial-link text-[12px] font-medium text-[#F5F2EB]/60 hover:text-[#F5F2EB]"
              >
                Pular
              </button>
            </div>
          </div>
        </div>
      </footer>
    </section>
  );
}
