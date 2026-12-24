"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ALBUM_ACTS, OFFICIAL_COVER_URL, type AlbumAct } from "@/data/exhibition";
import { audioEngine } from "@/lib/AudioReactiveEngine";

interface CinematicTrackStageProps {
  actIndex: number; // 0..4
  onFlash?: (intensity: number) => void;
}

function getSceneIndexAtTime(act: AlbumAct, montageTime: number): number {
  const scenes = act.scenes;
  if (scenes.length <= 1) return 0;
  const totalCycle = scenes.reduce((sum, s) => sum + s.durationSec, 0);
  if (totalCycle <= 0) return 0;
  let t = ((montageTime % totalCycle) + totalCycle) % totalCycle;
  for (let i = 0; i < scenes.length; i++) {
    if (t < scenes[i].durationSec) return i;
    t -= scenes[i].durationSec;
  }
  return scenes.length - 1;
}

export function CinematicTrackStage({
  actIndex,
  onFlash,
}: CinematicTrackStageProps) {
  const act = useMemo(() => ALBUM_ACTS[Math.max(0, Math.min(4, actIndex))], [actIndex]);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [slotSrcs, setSlotSrcs] = useState<[string, string]>([
    act.scenes[0]?.src ?? "",
    act.scenes[1]?.src ?? act.scenes[0]?.src ?? "",
  ]);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [inPrelude, setInPrelude] = useState(Boolean(act.preludeDurationSeconds));
  const [inIntroOverlay, setInIntroOverlay] = useState(Boolean(act.introHoldSeconds));
  const [holding, setHolding] = useState(false);

  const slotRefs = useRef<[HTMLVideoElement | null, HTMLVideoElement | null]>([null, null]);
  const stageTransformRef = useRef<HTMLDivElement | null>(null);
  const preludeTextRef = useRef<HTMLParagraphElement | null>(null);
  const goldFlashRef = useRef<HTMLDivElement | null>(null);
  const muffleVeilRef = useRef<HTMLDivElement | null>(null);

  const activeSlotRef = useRef<0 | 1>(0);
  const sceneIdxRef = useRef(0);
  const slotSrcsRef = useRef<[string, string]>([
    act.scenes[0]?.src ?? "",
    act.scenes[1]?.src ?? act.scenes[0]?.src ?? "",
  ]);
  const mouseRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const holdingRef = useRef(false);
  const muffleValRef = useRef(0);
  const lastFlashAtRef = useRef(0);
  const sceneStartedPerfRef = useRef(0);
  const actMountedPerfRef = useRef(0);

  // Reset stage cleanly whenever actIndex changes
  useEffect(() => {
    const first = act.scenes[0]?.src ?? "";
    const second = act.scenes[1]?.src ?? first;
    const nextPair: [string, string] = [first, second];
    activeSlotRef.current = 0;
    sceneIdxRef.current = 0;
    slotSrcsRef.current = nextPair;
    sceneStartedPerfRef.current = performance.now();
    actMountedPerfRef.current = performance.now();
    holdingRef.current = false;
    muffleValRef.current = 0;
    audioEngine.setHoldMuffle(0);

    const raf = requestAnimationFrame(() => {
      setActiveSlot(0);
      setSceneIdx(0);
      setSlotSrcs(nextPair);
      setInPrelude(Boolean(act.preludeDurationSeconds));
      setInIntroOverlay(Boolean(act.introHoldSeconds));
      setHolding(false);
    });

    // Ensure slot 0 plays and slot 1 preloads right away
    const v0 = slotRefs.current[0];
    const v1 = slotRefs.current[1];
    if (v0) {
      v0.src = first;
      v0.currentTime = 0;
      v0.playbackRate = 1;
      void v0.play().catch(() => {});
    }
    if (v1 && second !== first) {
      v1.src = second;
      v1.preload = "auto";
      v1.pause();
    }

    return () => {
      cancelAnimationFrame(raf);
      audioEngine.setHoldMuffle(0);
    };
  }, [act]);

  // Ensure incoming active slot starts playing seamlessly when swapped
  useEffect(() => {
    const incoming = slotRefs.current[activeSlot];
    if (incoming && incoming.paused) {
      void incoming.play().catch(() => {});
    }
  }, [activeSlot, slotSrcs]);

  // Main 60fps synchronization loop: prelude gating, double-buffered cuts, Ken Burns, parallax, audio reactivity
  useEffect(() => {
    let rafId = 0;
    let prevInPrelude = Boolean(act.preludeDurationSeconds);
    let prevInIntro = Boolean(act.introHoldSeconds);

    const animate = (now: number) => {
      const m = audioEngine.getMetrics();
      const rel = m.relativeTime;
      const elapsedWall = (now - actMountedPerfRef.current) * 0.001;
      const effectiveRel = Math.max(rel, elapsedWall * 0.0); // Audio clock authoritative when playing

      // Prelude gating (Act 02 Nicki Minaj narration & Act 05 Bon Iver acapella)
      const preludeDur = act.preludeDurationSeconds ?? 0;
      const isCurrentlyPrelude = preludeDur > 0 && effectiveRel < preludeDur;
      if (isCurrentlyPrelude !== prevInPrelude) {
        prevInPrelude = isCurrentlyPrelude;
        setInPrelude(isCurrentlyPrelude);
        if (!isCurrentlyPrelude) {
          // Restart montage timer right on the beat drop!
          sceneStartedPerfRef.current = now;
          const v = slotRefs.current[activeSlotRef.current];
          if (v) {
            v.currentTime = 0;
            void v.play().catch(() => {});
          }
          onFlash?.(act.index === 4 ? 0.85 : 0.65);
        }
      }

      // Brief intro card / official cover watermark fade (Acts 01 & 04)
      const introDur = act.introHoldSeconds ?? 0;
      const isCurrentlyIntro = introDur > 0 && elapsedWall < introDur;
      if (isCurrentlyIntro !== prevInIntro) {
        prevInIntro = isCurrentlyIntro;
        setInIntroOverlay(isCurrentlyIntro);
      }

      // Advance double-buffered montage cuts once outside prelude
      if (!isCurrentlyPrelude && act.scenes.length > 1) {
        const montageClock = Math.max(0, rel - preludeDur);
        const targetScene = getSceneIndexAtTime(act, montageClock);
        if (targetScene !== sceneIdxRef.current) {
          sceneIdxRef.current = targetScene;
          sceneStartedPerfRef.current = now;

          const nextSlot: 0 | 1 = activeSlotRef.current === 0 ? 1 : 0;
          const desiredSrc = act.scenes[targetScene].src;
          const upcomingScene = (targetScene + 1) % act.scenes.length;
          const upcomingSrc = act.scenes[upcomingScene].src;

          const incomingEl = slotRefs.current[nextSlot];
          if (incomingEl) {
            if (slotSrcsRef.current[nextSlot] !== desiredSrc) {
              incomingEl.src = desiredSrc;
              slotSrcsRef.current[nextSlot] = desiredSrc;
            }
            try {
              incomingEl.currentTime = 0;
            } catch {
              // ignore
            }
            incomingEl.playbackRate = holdingRef.current && act.index === 0 ? 0.52 : 1.0;
            void incomingEl.play().catch(() => {});
          }

          // After crossfade settles, pause old slot & preload upcoming clip into it
          const prevSlot = activeSlotRef.current;
          activeSlotRef.current = nextSlot;
          setActiveSlot(nextSlot);
          setSceneIdx(targetScene);
          setSlotSrcs([slotSrcsRef.current[0], slotSrcsRef.current[1]]);

          const fadeMs = act.scenes[targetScene].transitionMs ?? 500;
          window.setTimeout(() => {
            if (activeSlotRef.current === prevSlot) return;
            const standbyEl = slotRefs.current[prevSlot];
            if (standbyEl && upcomingSrc !== desiredSrc) {
              standbyEl.pause();
              if (slotSrcsRef.current[prevSlot] !== upcomingSrc) {
                standbyEl.src = upcomingSrc;
                standbyEl.preload = "auto";
                slotSrcsRef.current[prevSlot] = upcomingSrc;
                setSlotSrcs([slotSrcsRef.current[0], slotSrcsRef.current[1]]);
              }
            }
          }, fadeMs + 80);
        }
      }

      // Act 01 Runaway hold-to-muffle slow motion
      if (act.index === 0) {
        const targetMuffle = holdingRef.current ? 1 : 0;
        muffleValRef.current += (targetMuffle - muffleValRef.current) * 0.12;
        if (Math.abs(muffleValRef.current - targetMuffle) < 0.004) {
          muffleValRef.current = targetMuffle;
        }
        audioEngine.setHoldMuffle(muffleValRef.current);

        const activeVid = slotRefs.current[activeSlotRef.current];
        if (activeVid) {
          const targetRate = holdingRef.current ? 0.52 : 1.0;
          if (Math.abs(activeVid.playbackRate - targetRate) > 0.03) {
            activeVid.playbackRate = targetRate;
          }
        }
        if (muffleVeilRef.current) {
          muffleVeilRef.current.style.opacity = (muffleValRef.current * 0.55).toFixed(3);
        }
      }

      // Smooth cursor parallax + Ken Burns + audio bass breath
      const mr = mouseRef.current;
      mr.x += (mr.tx - mr.x) * 0.055;
      mr.y += (mr.ty - mr.y) * 0.055;

      if (stageTransformRef.current) {
        const activeScene = act.scenes[sceneIdxRef.current] ?? act.scenes[0];
        const sceneProgress = Math.min(
          1,
          (now - sceneStartedPerfRef.current) * 0.001 / Math.max(activeScene.durationSec, 1)
        );
        const kbScale =
          activeScene.zoom === "out"
            ? 1.08 - sceneProgress * 0.045
            : 1.035 + sceneProgress * 0.045;
        const bassScale = m.bass * (act.index === 2 || act.index === 4 ? 0.026 : 0.015);
        const parallaxFactor = act.index === 2 ? 26 : 12; // Stronger fresco camera glide on POWER
        const tx = mr.x * -parallaxFactor;
        const ty = mr.y * -(parallaxFactor * 0.65);

        stageTransformRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${(kbScale + bassScale).toFixed(4)})`;
      }

      // Golden bass pulse flash on POWER (Act 03)
      if (act.index === 2 && goldFlashRef.current) {
        if (m.bass > 0.72 && now - lastFlashAtRef.current > 950) {
          lastFlashAtRef.current = now;
          goldFlashRef.current.style.opacity = "0.26";
          onFlash?.(0.5);
        } else {
          const cur = parseFloat(goldFlashRef.current.style.opacity || "0");
          goldFlashRef.current.style.opacity = (cur * 0.88).toFixed(3);
        }
      }

      // Subtle breathing quote during dark preludes (Acts 02 & 05)
      if (isCurrentlyPrelude && preludeTextRef.current) {
        const pulse = 1 + m.energy * 0.04;
        const op = 0.74 + m.mid * 0.26;
        preludeTextRef.current.style.transform = `scale(${pulse.toFixed(4)})`;
        preludeTextRef.current.style.opacity = op.toFixed(3);
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [act, onFlash]);

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    mouseRef.current.tx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    mouseRef.current.ty = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
  };

  const handleHoldStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (act.index !== 0) return;
    if ((e.target as HTMLElement | null)?.closest("button, a")) return;
    holdingRef.current = true;
    setHolding(true);
  };

  const handleHoldEnd = () => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
  };

  const currentScene = act.scenes[sceneIdx] ?? act.scenes[0];
  const transitionMs = currentScene.transitionMs ?? 500;

  return (
    <div
      onMouseMove={onMouseMove}
      onPointerDown={handleHoldStart}
      onPointerUp={handleHoldEnd}
      onPointerLeave={handleHoldEnd}
      onPointerCancel={handleHoldEnd}
      className="fixed inset-0 z-10 h-screen w-screen overflow-hidden bg-[#050404]"
    >
      {/* Fullscreen Double-Buffered Montage Stage */}
      <div
        ref={stageTransformRef}
        className="relative h-full w-full will-change-transform origin-center"
      >
        {([0, 1] as const).map((slot) => {
          const isVisible = activeSlot === slot;
          return (
            <video
              key={slot}
              ref={(el) => {
                slotRefs.current[slot] = el;
              }}
              src={slotSrcs[slot]}
              muted
              playsInline
              loop
              preload="auto"
              className="absolute inset-0 h-full w-full object-cover"
              style={{
                opacity: isVisible && !inPrelude ? 1 : 0,
                filter: currentScene.filter ?? "none",
                objectPosition: currentScene.objectPosition ?? "center center",
                transition: `opacity ${transitionMs}ms ease-out`,
              }}
            />
          );
        })}
      </div>

      {/* Subtle ambient color grading veil per act */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            act.mode === "bw-fire"
              ? "radial-gradient(ellipse 78% 72% at 50% 48%, transparent 32%, rgba(0,0,0,0.62) 100%)"
              : act.mode === "gold"
                ? "radial-gradient(ellipse 74% 68% at 50% 46%, rgba(212,175,55,0.06) 0%, rgba(16,8,4,0.28) 65%, rgba(5,4,4,0.72) 100%)"
                : "radial-gradient(ellipse 74% 68% at 50% 46%, rgba(143,11,16,0.08) 0%, rgba(28,4,6,0.24) 62%, rgba(5,4,4,0.72) 100%)",
        }}
      />

      {/* Act 01 Runaway emotional hold-to-muffle crimson veil */}
      {act.index === 0 && (
        <div
          ref={muffleVeilRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(143,11,16,0.34) 0%, rgba(5,4,4,0.75) 100%)",
          }}
        />
      )}

      {/* Act 03 POWER golden bass flash */}
      {act.index === 2 && (
        <div
          ref={goldFlashRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 mix-blend-screen"
          style={{
            background:
              "linear-gradient(125deg, transparent 20%, rgba(235,202,98,0.58) 50%, transparent 80%)",
          }}
        />
      )}

      {/* Dark dramatic preludes (Act 02 Nicki narration & Act 05 Bon Iver acapella) */}
      {act.preludeDurationSeconds && (
        <div
          aria-hidden={!inPrelude}
          className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-8 transition-opacity ${
            inPrelude ? "opacity-100 duration-300" : "opacity-0 duration-300"
          }`}
          style={{
            background:
              act.preludeMode === "black-acapella"
                ? "#000000"
                : "radial-gradient(ellipse 68% 60% at 50% 50%, rgba(122,11,17,0.34) 0%, rgba(14,3,4,0.92) 55%, #050404 100%)",
          }}
        >
          <p
            ref={preludeTextRef}
            className="font-display italic text-2xl sm:text-4xl md:text-5xl text-[#F4EFE6] text-center leading-relaxed max-w-3xl tracking-[0.04em] will-change-transform"
          >
            &ldquo;{act.preludeQuote}&rdquo;
          </p>
        </div>
      )}

      {/* Brief 1.2s minimalist opening flash (Act 01 title / Act 04 cover light watermark) */}
      {act.introHoldSeconds && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center transition-opacity duration-700 ${
            inIntroOverlay ? "opacity-100" : "opacity-0"
          }`}
          style={{
            background: act.introWatermarkCover ? "rgba(5,4,4,0.68)" : "rgba(5,4,4,0.78)",
          }}
        >
          {act.introWatermarkCover ? (
            <img
              src={OFFICIAL_COVER_URL}
              alt=""
              className="w-40 md:w-52 aspect-square object-cover opacity-55 shadow-[0_24px_80px_rgba(0,0,0,0.9)]"
            />
          ) : (
            <div className="text-center space-y-2">
              <p className="font-sans text-[10px] font-light uppercase tracking-[0.38em] text-[#D4AF37]">
                {act.code}
              </p>
              <p className="font-display text-4xl sm:text-6xl tracking-[0.2em] text-[#F4EFE6]">
                {act.title}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Subtle Runaway slow-motion cue only while holding */}
      {act.index === 0 && holding && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-30">
          <p className="font-sans text-[10px] font-light uppercase tracking-[0.34em] text-[#D4AF37]/85">
            Câmera Lenta · Áudio Filtrado
          </p>
        </div>
      )}
    </div>
  );
}
