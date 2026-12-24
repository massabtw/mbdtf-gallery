"use client";

import { useEffect, useRef } from "react";
import { EXHIBITION_ROOMS } from "@/data/exhibition";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import { SmartVideo } from "../SmartVideo";

interface RoomLostWorldProps {
  isActive: boolean;
  isNearby: boolean;
  onEnterCoda: () => void;
}

export function RoomLostWorld({
  isActive,
  isNearby,
  onEnterCoda,
}: RoomLostWorldProps) {
  const room = EXHIBITION_ROOMS[4];
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const fireFrameRef = useRef<HTMLDivElement | null>(null);
  const bwBackdropRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isActive) return;
    let rafId = 0;

    const animate = () => {
      const m = audioEngine.getMetrics();
      const kick = m.bass;

      if (titleRef.current) {
        const scale = 1 + kick * 0.036;
        const tracking = 0.2 + kick * 0.065;
        titleRef.current.style.transform = `scale(${scale.toFixed(4)})`;
        titleRef.current.style.letterSpacing = `${tracking.toFixed(3)}em`;
      }

      if (bwBackdropRef.current) {
        bwBackdropRef.current.style.transform = `scale(${(1.02 + kick * 0.022).toFixed(4)})`;
      }

      if (fireFrameRef.current) {
        fireFrameRef.current.style.boxShadow = `0 30px 90px rgba(0,0,0,0.92), 0 0 ${(24 + kick * 64).toFixed(1)}px rgba(240,108,28,${(0.22 + kick * 0.42).toFixed(3)})`;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [isActive]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#040404] flex items-center justify-center px-6 md:px-14 pt-16 pb-20">
      {/* Pure B&W architectural video backdrop (05a) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-52">
        <div ref={bwBackdropRef} className="w-full h-full will-change-transform scale-[1.02]">
          <SmartVideo
            src="/media/05a-litw-bw.mp4"
            isActive={isActive}
            isNearby={isNearby}
            className="w-full h-full object-cover filter grayscale contrast-[1.32] brightness-[0.82]"
          />
        </div>
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 72% 72% at 50% 50%, rgba(4,4,4,0.22) 0%, rgba(4,4,4,0.68) 60%, #040404 100%)",
          }}
        />
      </div>

      {/* Main composition: stark B&W architecture ruptured by phoenix fire */}
      <div className="relative z-10 w-full max-w-[1320px] grid grid-cols-1 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-6 md:gap-10 lg:gap-12 items-center">
        {/* Left: Monumental kick-reactive typography + monochrome finale echo */}
        <div className="space-y-4 md:space-y-5 text-center md:text-left">
          <div className="space-y-2">
            <p className="font-meta text-[10px] font-light uppercase tracking-[0.44em] text-[#F5F5F5]/62">
              Ato {room.numeral} · {room.subtitle}
            </p>
            <h2
              ref={titleRef}
              className="font-display text-3xl sm:text-4xl lg:text-5xl xl:text-[3.7rem] text-[#F5F5F5] leading-[1.08] origin-center md:origin-left will-change-transform drop-shadow-[0_10px_32px_rgba(0,0,0,0.95)]"
              style={{ letterSpacing: "0.18em" }}
            >
              {room.numeral} · {room.title}
            </h2>
          </div>

          <p className="font-serif-editorial italic text-lg sm:text-xl md:text-2xl text-[#F5F5F5]/86">
            &ldquo;{room.quote}&rdquo;
          </p>

          <p className="font-serif-editorial text-sm sm:text-base text-[#F5F5F5]/64 leading-relaxed max-w-lg mx-auto md:mx-0">
            {room.curatorialNote}
          </p>

          <div className="pt-1 flex items-center justify-center md:justify-start">
            <button
              type="button"
              onClick={onEnterCoda}
              className="museum-link font-meta text-[10px] font-light uppercase tracking-[0.36em] text-[#F5F5F5] hover:text-[#F5A855]"
            >
              Entrar na Coda →
            </button>
          </div>

          {/* Monochrome finale echo (05c) */}
          <div className="hidden sm:block pt-1">
            <div className="inline-block w-[220px] lg:w-[260px] aspect-[16/9] border border-[#F5F5F5]/22 p-1 bg-[#040404]/75">
              <div className="w-full h-full overflow-hidden">
                <SmartVideo
                  src="/media/05c-runaway-finale.mp4"
                  isActive={isActive}
                  isNearby={isNearby}
                  className="w-full h-full object-cover filter grayscale contrast-[1.35] brightness-[0.9]"
                />
              </div>
            </div>
            <p className="font-meta text-[9px] font-light uppercase tracking-[0.28em] text-[#F5F5F5]/42 mt-1.5">
              Eco Final · Prata & Silêncio
            </p>
          </div>
        </div>

        {/* Right: Color-isolated Phoenix Fire Rupture (05b) */}
        <div className="flex flex-col items-center md:items-end justify-center">
          <div
            ref={fireFrameRef}
            className="w-full max-w-[540px] aspect-[16/10] p-1.5 border border-[#F5F5F5]/28 bg-[#060606] transition-shadow duration-200"
          >
            <div className="relative w-full h-full overflow-hidden">
              <SmartVideo
                src="/media/05b-phoenix-fire.mp4"
                isActive={isActive}
                isNearby={isNearby}
                className="w-full h-full object-cover filter saturate-[1.38] contrast-[1.14]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to top, rgba(4,4,4,0.48) 0%, transparent 45%)",
                }}
              />
            </div>
          </div>
          <p className="font-meta text-[9px] font-light uppercase tracking-[0.32em] text-[#F0883C]/85 mt-3 text-center lg:text-right">
            Ruptura em Chamas · A Fênix Sobe ao Céu
          </p>
        </div>
      </div>
    </div>
  );
}
