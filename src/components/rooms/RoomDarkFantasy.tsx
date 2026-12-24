"use client";

import { useEffect, useRef } from "react";
import { EXHIBITION_ROOMS } from "@/data/exhibition";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import { SmartVideo } from "../SmartVideo";

interface RoomDarkFantasyProps {
  isActive: boolean;
  isNearby: boolean;
}

export function RoomDarkFantasy({ isActive, isNearby }: RoomDarkFantasyProps) {
  const room = EXHIBITION_ROOMS[1];
  const heroRef = useRef<HTMLDivElement | null>(null);
  const meteorRef = useRef<HTMLDivElement | null>(null);
  const paradeRef = useRef<HTMLDivElement | null>(null);
  const mouseRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  useEffect(() => {
    if (!isActive) return;
    let rafId = 0;

    const animate = () => {
      const m = mouseRef.current;
      m.x += (m.tx - m.x) * 0.055;
      m.y += (m.ty - m.y) * 0.055;
      const bass = audioEngine.getMetrics().bass;

      if (heroRef.current) {
        heroRef.current.style.transform = `translate3d(${(m.x * -10).toFixed(2)}px, ${(m.y * -6).toFixed(2)}px, 0) scale(${(1.03 + bass * 0.014).toFixed(4)})`;
      }
      if (meteorRef.current) {
        meteorRef.current.style.transform = `translate3d(${(m.x * 26).toFixed(2)}px, ${(m.y * 18).toFixed(2)}px, 0)`;
        meteorRef.current.style.boxShadow = `0 24px 70px rgba(0,0,0,0.88), 0 0 ${(22 + bass * 40).toFixed(1)}px rgba(122,11,17,${(0.28 + bass * 0.25).toFixed(3)})`;
      }
      if (paradeRef.current) {
        paradeRef.current.style.transform = `translate3d(${(m.x * -22).toFixed(2)}px, ${(m.y * 16).toFixed(2)}px, 0)`;
        paradeRef.current.style.boxShadow = `0 24px 70px rgba(0,0,0,0.88), 0 0 ${(18 + bass * 36).toFixed(1)}px rgba(212,175,55,${(0.12 + bass * 0.22).toFixed(3)})`;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [isActive]);

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    mouseRef.current.tx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    mouseRef.current.ty = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
  };

  return (
    <div
      onMouseMove={onMouseMove}
      className="relative h-full w-full overflow-hidden flex items-center justify-center px-6 md:px-14 pt-16 pb-20"
    >
      {/* Expansive background forest canvas (02a) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-72">
        <div ref={heroRef} className="w-full h-full will-change-transform scale-[1.03]">
          <SmartVideo
            src="/media/02a-forest-run.mp4"
            isActive={isActive}
            isNearby={isNearby}
            className="w-full h-full object-cover"
          />
        </div>
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 75% 75% at 48% 48%, rgba(5,4,4,0.18) 0%, rgba(42,6,10,0.52) 56%, rgba(5,4,4,0.92) 100%)",
          }}
        />
      </div>

      {/* Floating Parallax Plates + Curatorial Centerpiece */}
      <div className="relative z-10 w-full max-w-[1360px] h-full max-h-[760px] flex items-center justify-center">
        {/* Upper-right parallax plate: Meteor / Phoenix crash (02b) */}
        <div
          ref={meteorRef}
          className="hidden md:block absolute right-[2%] top-[7%] w-[28%] max-w-[350px] aspect-[16/10] gilded-frame will-change-transform"
        >
          <div className="gilded-frame-inner w-full h-full">
            <SmartVideo
              src="/media/02b-meteor-phoenix.mp4"
              isActive={isActive}
              isNearby={isNearby}
              className="w-full h-full object-cover"
            />
          </div>
          <p className="font-meta text-[9px] font-light uppercase tracking-[0.28em] text-[#D4AF37]/70 mt-2 text-right">
            A Queda do Meteoro · Estrada
          </p>
        </div>

        {/* Lower-left parallax plate: Crimson Smoke Procession (02c) */}
        <div
          ref={paradeRef}
          className="hidden md:block absolute left-[2%] bottom-[8%] w-[26%] max-w-[330px] aspect-[16/10] gilded-frame will-change-transform"
        >
          <div className="gilded-frame-inner w-full h-full">
            <SmartVideo
              src="/media/02c-parade-flags.mp4"
              isActive={isActive}
              isNearby={isNearby}
              className="w-full h-full object-cover"
            />
          </div>
          <p className="font-meta text-[9px] font-light uppercase tracking-[0.28em] text-[#D4AF37]/70 mt-2">
            Cortejo Rubro · Crepúsculo
          </p>
        </div>

        {/* Breathing monumental typography */}
        <div className="relative z-20 max-w-2xl text-center space-y-4 px-4">
          <p className="font-meta text-[10px] font-light uppercase tracking-[0.42em] text-[#D4AF37]/80">
            Ato {room.numeral} · {room.subtitle}
          </p>
          <h2 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-[4.2rem] tracking-[0.24em] text-[#F2ECE1] leading-[1.08] drop-shadow-[0_10px_38px_rgba(0,0,0,0.95)]">
            {room.numeral} · {room.title}
          </h2>
          <p className="font-serif-editorial italic text-xl sm:text-2xl md:text-[1.75rem] text-[#D4AF37] drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)]">
            &ldquo;{room.quote}&rdquo;
          </p>
          <div className="mx-auto h-px w-16 bg-[#D4AF37]/45 my-4" />
          <p className="font-serif-editorial text-sm sm:text-base md:text-[1.02rem] text-[#F2ECE1]/78 leading-relaxed max-w-lg mx-auto drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)]">
            {room.curatorialNote}
          </p>
        </div>
      </div>
    </div>
  );
}
