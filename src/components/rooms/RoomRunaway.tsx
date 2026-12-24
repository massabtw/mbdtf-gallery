"use client";

import { useEffect, useRef, useState } from "react";
import { EXHIBITION_ROOMS } from "@/data/exhibition";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import { SmartVideo } from "../SmartVideo";

interface RoomRunawayProps {
  isActive: boolean;
  isNearby: boolean;
  onMeltChange: (amount: number) => void;
  onLockDrag: (locked: boolean) => void;
}

export function RoomRunaway({
  isActive,
  isNearby,
  onMeltChange,
  onLockDrag,
}: RoomRunawayProps) {
  const room = EXHIBITION_ROOMS[0];
  const [holding, setHolding] = useState(false);

  const heroFrameRef = useRef<HTMLDivElement | null>(null);
  const leftFrameRef = useRef<HTMLDivElement | null>(null);
  const rightFrameRef = useRef<HTMLDivElement | null>(null);
  const meltOverlayRef = useRef<HTMLDivElement | null>(null);

  const holdingRef = useRef(false);
  const meltRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  useEffect(() => {
    if (!isActive && holdingRef.current) {
      holdingRef.current = false;
      setHolding(false);
      onLockDrag(false);
    }
  }, [isActive, onLockDrag]);

  useEffect(() => {
    if (!isActive) return;

    let rafId = 0;
    const animate = () => {
      const audio = audioEngine.getMetrics();
      const targetMelt = holdingRef.current ? 1 : 0;
      const nextMelt = meltRef.current + (targetMelt - meltRef.current) * (holdingRef.current ? 0.065 : 0.08);
      meltRef.current = Math.abs(targetMelt - nextMelt) < 0.002 ? targetMelt : nextMelt;

      onMeltChange(meltRef.current);

      // Smooth subtle mouse parallax
      const m = mouseRef.current;
      m.x += (m.tx - m.x) * 0.06;
      m.y += (m.ty - m.y) * 0.06;

      const meltVal = meltRef.current;
      const bassGlow = audio.bass;

      if (heroFrameRef.current) {
        const scale = 1 + bassGlow * 0.014 + meltVal * 0.025;
        heroFrameRef.current.style.transform = `translate3d(${(m.x * 10).toFixed(2)}px, ${(m.y * 8).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        heroFrameRef.current.style.borderColor = `rgba(212, 175, 55, ${(0.35 + bassGlow * 0.42 + meltVal * 0.23).toFixed(3)})`;
        heroFrameRef.current.style.boxShadow = `0 30px 90px rgba(0,0,0,0.88), 0 0 ${(28 + bassGlow * 48 + meltVal * 70).toFixed(1)}px rgba(212,175,55,${(0.08 + bassGlow * 0.2 + meltVal * 0.26).toFixed(3)})`;
        heroFrameRef.current.style.filter =
          meltVal > 0.01
            ? `blur(${(meltVal * 2.2).toFixed(2)}px) saturate(${(1 + meltVal * 0.72).toFixed(2)}) contrast(${(1 + meltVal * 0.16).toFixed(2)})`
            : "none";
      }

      if (leftFrameRef.current) {
        leftFrameRef.current.style.transform = `translate3d(${(m.x * -18).toFixed(2)}px, ${(m.y * -12).toFixed(2)}px, 0) scale(${(1 + meltVal * 0.04).toFixed(4)})`;
        leftFrameRef.current.style.filter =
          meltVal > 0.01
            ? `blur(${(meltVal * 3.0).toFixed(2)}px) saturate(${(1 + meltVal * 0.85).toFixed(2)})`
            : "none";
      }

      if (rightFrameRef.current) {
        rightFrameRef.current.style.transform = `translate3d(${(m.x * 20).toFixed(2)}px, ${(m.y * -10).toFixed(2)}px, 0) scale(${(1 + meltVal * 0.035).toFixed(4)})`;
        rightFrameRef.current.style.filter =
          meltVal > 0.01
            ? `blur(${(meltVal * 2.6).toFixed(2)}px) saturate(${(1 + meltVal * 0.8).toFixed(2)})`
            : "none";
      }

      if (meltOverlayRef.current) {
        meltOverlayRef.current.style.opacity = (meltVal * 0.52).toFixed(3);
      }

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(rafId);
  }, [isActive, onMeltChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isActive) return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest("button, a")) return;
    holdingRef.current = true;
    setHolding(true);
    onLockDrag(true);
  };

  const handlePointerRelease = () => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    onLockDrag(false);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    mouseRef.current.tx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    mouseRef.current.ty = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
  };

  return (
    <div
      data-no-drag="true"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerRelease}
      onPointerLeave={handlePointerRelease}
      onPointerCancel={handlePointerRelease}
      onMouseMove={handleMouseMove}
      className="relative h-full w-full flex items-center justify-center px-6 md:px-14 lg:px-20 pt-16 pb-20 overflow-hidden cursor-pointer select-none"
    >
      {/* Golden vocoder-melt veil */}
      <div
        ref={meltOverlayRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 opacity-0 mix-blend-screen"
        style={{
          background:
            "radial-gradient(ellipse at 54% 48%, rgba(212,175,55,0.48) 0%, rgba(122,11,17,0.32) 48%, transparent 82%)",
        }}
      />

      {/* Asymmetric Baroque Triptych Composition */}
      <div className="relative z-10 w-full max-w-[1380px] h-full max-h-[760px] flex flex-col justify-center gap-4 md:gap-5 py-2">
        {/* Flank Left: Vertical Red Suit MPC (01b) */}
        <div
          ref={leftFrameRef}
          className="hidden md:block absolute left-[1%] lg:left-[2%] top-[6%] w-[19%] max-w-[245px] aspect-[3/4] gilded-frame will-change-transform z-10"
        >
          <div className="gilded-frame-inner w-full h-full">
            <SmartVideo
              src="/media/01b-runaway-mpc.mp4"
              isActive={isActive}
              isNearby={isNearby}
              className="w-full h-full object-cover object-[52%_20%]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050404]/55 via-transparent to-transparent" />
          </div>
          <p className="font-meta text-[9px] font-light uppercase tracking-[0.28em] text-[#D4AF37]/65 mt-2 text-left">
            Estudo II · O MPC no Palco
          </p>
        </div>

        {/* Dominant Center-Right Canvas: Ballerinas & White Piano (01a) */}
        <div
          ref={heroFrameRef}
          className="relative mx-auto md:ml-[23%] md:mr-auto w-full md:w-[54%] max-w-[740px] max-h-[44vh] aspect-[16/9] p-1.5 will-change-transform transition-colors duration-300"
          style={{
            border: "1px solid rgba(212, 175, 55, 0.35)",
            background: "rgba(18, 8, 6, 0.72)",
            boxShadow: "0 30px 90px rgba(0,0,0,0.88)",
          }}
        >
          <div className="relative w-full h-full overflow-hidden border border-[#D4AF37]/25">
            <SmartVideo
              src="/media/01a-runaway-ballerinas.mp4"
              isActive={isActive}
              isNearby={isNearby}
              className="w-full h-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050404]/50 via-transparent to-[#050404]/15" />
          </div>
        </div>

        {/* Lower-Right Companion Frame: Banquet Toast (01c) */}
        <div
          ref={rightFrameRef}
          className="hidden md:block absolute right-[1%] lg:right-[2%] bottom-[5%] w-[23%] max-w-[290px] aspect-[16/10] gilded-frame will-change-transform z-20"
        >
          <div className="gilded-frame-inner w-full h-full">
            <SmartVideo
              src="/media/01c-runaway-toast.mp4"
              isActive={isActive}
              isNearby={isNearby}
              className="w-full h-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050404]/45 via-transparent to-transparent" />
          </div>
          <p className="font-meta text-[9px] font-light uppercase tracking-[0.28em] text-[#D4AF37]/65 mt-2 text-right">
            Estudo III · O Brinde
          </p>
        </div>

        {/* Monumental Room Typography (cleanly beneath hero frame with zero overlap) */}
        <div className="relative md:ml-[23%] z-30 mt-2 md:mt-0 pb-1 max-w-[50%] lg:max-w-lg pointer-events-none">
          <p className="font-meta text-[10px] font-light uppercase tracking-[0.38em] text-[#D4AF37]/75 mb-1">
            Ato {room.numeral} · {room.subtitle}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[3.3rem] tracking-[0.22em] text-[#F2ECE1] leading-none drop-shadow-[0_6px_26px_rgba(0,0,0,0.92)]">
            {room.numeral} · {room.title}
          </h2>
          <p className="font-serif-editorial italic text-base sm:text-lg lg:text-xl text-[#D4AF37]/92 mt-2 drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)]">
            &ldquo;{room.quote}&rdquo;
          </p>
          <p className="font-serif-editorial text-xs sm:text-sm text-[#F2ECE1]/68 mt-1.5 leading-relaxed max-w-md hidden lg:block">
            {room.curatorialNote}
          </p>
          <p
            className="font-meta text-[9px] font-light uppercase tracking-[0.28em] mt-2.5 transition-colors duration-300"
            style={{ color: holding ? "#F2DC8A" : "rgba(242,236,225,0.46)" }}
          >
            {holding ? "Derretendo o vocoder · filtro analógico ativo" : "Segure o clique para derreter o vocoder"}
          </p>
        </div>
      </div>
    </div>
  );
}
