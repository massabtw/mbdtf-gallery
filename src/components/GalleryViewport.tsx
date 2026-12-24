"use client";

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import { EXHIBITION_ROOMS } from "@/data/exhibition";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import type { BackdropSignals } from "./AudioReactiveBackdrop";
import { RoomRunaway } from "./rooms/RoomRunaway";
import { RoomDarkFantasy } from "./rooms/RoomDarkFantasy";
import { RoomPower } from "./rooms/RoomPower";
import { RoomDevilBanquet } from "./rooms/RoomDevilBanquet";
import { RoomLostWorld } from "./rooms/RoomLostWorld";

interface GalleryViewportProps {
  signalsRef: MutableRefObject<BackdropSignals>;
  onRestartPrologue: () => void;
  isPrologueOpen: boolean;
}

const TOTAL_ROOMS = EXHIBITION_ROOMS.length; // 6 (5 rooms + coda)

export function GalleryViewport({
  signalsRef,
  onRestartPrologue,
  isPrologueOpen,
}: GalleryViewportProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const targetIndexRef = useRef(0);
  const smoothXRef = useRef(0);
  const wheelAccumRef = useRef(0);
  const wheelLockUntilRef = useRef(0);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const barRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const interactionLockRef = useRef(false);

  const setInteractionLock = useCallback((locked: boolean) => {
    interactionLockRef.current = locked;
  }, []);

  const triggerFlash = useCallback(
    (intensity = 0.85) => {
      signalsRef.current.flash = Math.max(signalsRef.current.flash, intensity);
    },
    [signalsRef]
  );

  const setMelt = useCallback(
    (amount: number) => {
      signalsRef.current.melt = amount;
      audioEngine.setMeltAmount(amount);
    },
    [signalsRef]
  );

  const navigateTo = useCallback((nextIdx: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_ROOMS - 1, nextIdx));
    targetIndexRef.current = clamped;
    setActiveIndex(clamped);
  }, []);

  // Synchronize audio track crossfade whenever active room changes
  useEffect(() => {
    if (isPrologueOpen) return;
    const mode = activeIndex === 5 ? "coda" : (activeIndex as 0 | 1 | 2 | 3 | 4);
    audioEngine.transitionTo(mode);
    // Reset any residual Room I melt when switching rooms
    if (activeIndex !== 0) {
      setMelt(0);
    }
  }, [activeIndex, isPrologueOpen, setMelt]);

  // Smooth inertial horizontal spring + live audio bars update at 60fps
  useEffect(() => {
    let rafId = 0;
    const animate = () => {
      const target = targetIndexRef.current;
      const current = smoothXRef.current;
      const next = current + (target - current) * 0.088;
      smoothXRef.current = Math.abs(target - next) < 0.0008 ? target : next;

      signalsRef.current.roomProgress = smoothXRef.current;

      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(-${smoothXRef.current * 100}vw, 0, 0)`;
      }

      // Drive tiny top-right hairline audio bars with zero React re-renders
      const m = audioEngine.getMetrics();
      const levels = [
        Math.max(0.18, m.bass),
        Math.max(0.18, m.mid),
        Math.max(0.18, m.treble),
      ];
      for (let i = 0; i < 3; i++) {
        const bar = barRefs.current[i];
        if (bar) {
          bar.style.transform = `scaleY(${m.isMuted ? 0.16 : levels[i].toFixed(3)})`;
        }
      }

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [signalsRef]);

  // Wheel & keyboard horizontal navigation
  useEffect(() => {
    if (isPrologueOpen) return;

    const onWheel = (e: WheelEvent) => {
      // Allow modal or inner scrollers marked with data-allow-scroll to handle their own wheel
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest("[data-modal-open='true']")) return;

      const now = performance.now();
      if (now < wheelLockUntilRef.current) return;

      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      wheelAccumRef.current += delta;

      if (Math.abs(wheelAccumRef.current) > 48) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        wheelLockUntilRef.current = now + 520;
        navigateTo(targetIndexRef.current + dir);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        navigateTo(targetIndexRef.current + 1);
      } else if (e.key === "ArrowLeft") {
        navigateTo(targetIndexRef.current - 1);
      } else if (e.key >= "1" && e.key <= "6") {
        navigateTo(Number(e.key) - 1);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isPrologueOpen, navigateTo]);

  // Horizontal drag swipe navigation
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPrologueOpen || interactionLockRef.current) return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest("button, a, [data-no-drag='true']")) return;
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null || dragStartYRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    const dy = e.clientY - dragStartYRef.current;
    dragStartXRef.current = null;
    dragStartYRef.current = null;

    if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      navigateTo(targetIndexRef.current + (dx < 0 ? 1 : -1));
    }
  };

  const handleToggleMute = () => {
    if (!audioEngine.isUnlocked()) {
      audioEngine.unlockAndStart(activeIndex === 5 ? "coda" : (activeIndex as 0 | 1 | 2 | 3 | 4));
      setMuted(false);
      return;
    }
    const nextMuted = audioEngine.toggleMute();
    setMuted(nextMuted);
  };

  const currentRoom = EXHIBITION_ROOMS[activeIndex];
  const isRoomBW = activeIndex === 4;
  const accentColor = isRoomBW ? "#F5F5F5" : "#D4AF37";
  const subtleColor = isRoomBW ? "rgba(245,245,245,0.58)" : "rgba(242,236,225,0.58)";

  return (
    <div
      className="relative z-10 h-screen w-screen overflow-hidden"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        dragStartXRef.current = null;
        dragStartYRef.current = null;
      }}
    >
      {/* Top minimal museum header (borderless, zero boxes) */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-6 md:px-10 py-5 pointer-events-none transition-opacity duration-700 ${
          isPrologueOpen ? "opacity-0" : "opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={onRestartPrologue}
          className="pointer-events-auto cursor-pointer font-meta text-[10px] font-light uppercase tracking-[0.38em] transition-colors duration-500 hover:opacity-100 opacity-75"
          style={{ color: accentColor }}
          title="Recomeçar pelo prólogo"
        >
          MBDTF · MMX
        </button>

        <div className="pointer-events-auto flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2.5">
            <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  ref={(el) => {
                    barRefs.current[i] = el;
                  }}
                  className="block w-[1.5px] h-full origin-bottom transition-colors duration-500"
                  style={{
                    backgroundColor: accentColor,
                    transform: "scaleY(0.25)",
                  }}
                />
              ))}
            </span>
            <span
              className="font-meta text-[10px] font-light uppercase tracking-[0.26em] transition-colors duration-500"
              style={{ color: subtleColor }}
            >
              {currentRoom.trackLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? "Ativar som" : "Silenciar som"}
            className="cursor-pointer inline-flex items-center gap-1.5 bg-transparent border-0 p-1 transition-opacity duration-300 hover:opacity-100 opacity-75"
            style={{ color: accentColor }}
          >
            {muted ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
            <span className="font-meta text-[10px] font-light uppercase tracking-[0.24em]">
              Som
            </span>
          </button>
        </div>
      </header>

      {/* Hairline directional arrows */}
      {!isPrologueOpen && activeIndex > 0 && (
        <button
          type="button"
          onClick={() => navigateTo(activeIndex - 1)}
          aria-label="Sala anterior"
          className="fixed left-3 md:left-6 top-1/2 -translate-y-1/2 z-30 cursor-pointer bg-transparent border-0 p-3 opacity-35 hover:opacity-95 transition-all duration-300 hover:-translate-x-0.5"
          style={{ color: accentColor }}
        >
          <svg width="20" height="36" viewBox="0 0 20 36" fill="none" stroke="currentColor" strokeWidth="1.1">
            <polyline points="15,4 4,18 15,32" />
          </svg>
        </button>
      )}
      {!isPrologueOpen && activeIndex < TOTAL_ROOMS - 1 && (
        <button
          type="button"
          onClick={() => navigateTo(activeIndex + 1)}
          aria-label="Próxima sala"
          className="fixed right-3 md:right-6 top-1/2 -translate-y-1/2 z-30 cursor-pointer bg-transparent border-0 p-3 opacity-35 hover:opacity-95 transition-all duration-300 hover:translate-x-0.5"
          style={{ color: accentColor }}
        >
          <svg width="20" height="36" viewBox="0 0 20 36" fill="none" stroke="currentColor" strokeWidth="1.1">
            <polyline points="5,4 16,18 5,32" />
          </svg>
        </button>
      )}

      {/* Horizontal 6-room exhibition track */}
      <div
        ref={trackRef}
        className="flex h-screen will-change-transform"
        style={{ width: `${TOTAL_ROOMS * 100}vw` }}
      >
        {EXHIBITION_ROOMS.map((room, idx) => {
          const isActive = !isPrologueOpen && activeIndex === idx;
          const isNearby = Math.abs(activeIndex - idx) <= 1;

          return (
            <section
              key={room.id}
              data-room={room.id}
              data-active={isActive ? "true" : "false"}
              data-nearby={isNearby ? "true" : "false"}
              className="relative h-screen w-screen shrink-0 overflow-hidden flex items-center justify-center"
            >
              {idx === 0 ? (
                <RoomRunaway
                  isActive={isActive}
                  isNearby={isNearby}
                  onMeltChange={setMelt}
                  onLockDrag={setInteractionLock}
                />
              ) : idx === 1 ? (
                <RoomDarkFantasy isActive={isActive} isNearby={isNearby} />
              ) : idx === 2 ? (
                <RoomPower
                  isActive={isActive}
                  isNearby={isNearby}
                  onFlash={triggerFlash}
                />
              ) : idx === 3 ? (
                <RoomDevilBanquet isActive={isActive} isNearby={isNearby} />
              ) : idx === 4 ? (
                <RoomLostWorld
                  isActive={isActive}
                  isNearby={isNearby}
                  onEnterCoda={() => navigateTo(5)}
                />
              ) : (
                <div className="text-center px-8 space-y-3">
                  <p className="font-meta text-[10px] font-light uppercase tracking-[0.38em] text-[#D4AF37]/65">
                    {room.subtitle}
                  </p>
                  <h2 className="font-display text-3xl md:text-5xl tracking-[0.26em] text-[#F2ECE1]">
                    {room.numeral} · {room.title}
                  </h2>
                  <p className="font-serif-editorial italic text-lg text-[#F2ECE1]/70">
                    &ldquo;{room.quote}&rdquo;
                  </p>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Bottom museum catalog bar */}
      <nav
        aria-label="Catálogo das salas"
        className={`fixed bottom-0 left-0 right-0 z-40 flex items-center justify-center px-4 py-5 pointer-events-none transition-opacity duration-700 ${
          isPrologueOpen ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="pointer-events-auto flex items-center gap-3 sm:gap-5 md:gap-7 overflow-x-auto max-w-full">
          {EXHIBITION_ROOMS.map((room, idx) => {
            const selected = activeIndex === idx;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => navigateTo(idx)}
                data-active={selected ? "true" : "false"}
                className="museum-link shrink-0 font-meta text-[9px] sm:text-[10px] font-light uppercase tracking-[0.25em] whitespace-nowrap transition-colors duration-500"
                style={{
                  color: selected ? accentColor : subtleColor,
                  opacity: selected ? 1 : 0.62,
                }}
              >
                {room.shortLabel}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Room slots 0..5 will be progressively replaced in stages 8-12 */}
      {void setInteractionLock}
      {void triggerFlash}
    </div>
  );
}
