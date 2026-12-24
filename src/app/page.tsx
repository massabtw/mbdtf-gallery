"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AudioReactiveBackdrop,
  type BackdropSignals,
} from "@/components/AudioReactiveBackdrop";
import { CinematicTrackStage } from "@/components/CinematicTrackStage";
import { CinemaHud } from "@/components/CinemaHud";
import { RunawayOutro } from "@/components/RunawayOutro";
import { RunawayPrologue } from "@/components/RunawayPrologue";
import { ALBUM_ACTS } from "@/data/exhibition";
import { audioEngine } from "@/lib/AudioReactiveEngine";

const AUTO_HIDE_MS = 2800;

export default function HomePage() {
  const [prologueOpen, setPrologueOpen] = useState(true);
  const [prologueKey, setPrologueKey] = useState(0);
  const [activeAct, setActiveAct] = useState(0);
  const [filmMode, setFilmMode] = useState(true);
  const [muted, setMuted] = useState(false);
  const [hudVisible, setHudVisible] = useState(true);

  const signalsRef = useRef<BackdropSignals>({
    roomProgress: 0,
    melt: 0,
    flash: 0,
  });

  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelLockUntilRef = useRef(0);
  const wheelAccumRef = useRef(0);
  const activeActRef = useRef(0);

  const wakeHud = useCallback(() => {
    setHudVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setHudVisible(false);
    }, AUTO_HIDE_MS);
  }, []);

  const triggerFlash = useCallback((intensity = 0.6) => {
    signalsRef.current.flash = Math.max(signalsRef.current.flash, intensity);
  }, []);

  const selectAct = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(ALBUM_ACTS.length - 1, nextIndex));
      activeActRef.current = clamped;
      setActiveAct(clamped);
      signalsRef.current.roomProgress = clamped;
      audioEngine.playAct(clamped);
      wakeHud();
    },
    [wakeHud]
  );

  const handleEnterFromPrologue = useCallback(() => {
    setPrologueOpen(false);
    selectAct(0);
  }, [selectAct]);

  const handleRestartPrologue = useCallback(() => {
    audioEngine.stopAll();
    setPrologueKey((k) => k + 1);
    setPrologueOpen(true);
    setHudVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = audioEngine.toggleMute();
    setMuted(next);
    wakeHud();
  }, [wakeHud]);

  const handleToggleFilmMode = useCallback(() => {
    setFilmMode((prev) => !prev);
    wakeHud();
  }, [wakeHud]);

  // Wake HUD initially when entering film, clean timers on unmount
  useEffect(() => {
    if (prologueOpen) return;
    const t = setTimeout(() => wakeHud(), 0);
    return () => {
      clearTimeout(t);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [prologueOpen, wakeHud]);

  // Continuous Film Mode auto-advance (~38-44s per act -> seamless ~3 min album film)
  useEffect(() => {
    if (prologueOpen || !filmMode || activeAct >= ALBUM_ACTS.length - 1) return;
    const act = ALBUM_ACTS[activeAct];
    const timer = setTimeout(() => {
      selectAct(activeAct + 1);
    }, act.filmDurationSeconds * 1000);
    return () => clearTimeout(timer);
  }, [prologueOpen, filmMode, activeAct, selectAct]);

  // Global keyboard, wheel & pointer auto-hide listeners
  useEffect(() => {
    if (prologueOpen) return;

    const onMouseMove = () => wakeHud();
    const onTouchStart = () => wakeHud();

    const onWheel = (e: WheelEvent) => {
      wakeHud();
      const now = performance.now();
      if (now < wheelLockUntilRef.current) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      wheelAccumRef.current += delta;
      if (Math.abs(wheelAccumRef.current) > 48) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        wheelLockUntilRef.current = now + 520;
        selectAct(activeActRef.current + dir);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      wakeHud();
      if (e.key === "ArrowRight") {
        selectAct(activeActRef.current + 1);
      } else if (e.key === "ArrowLeft") {
        selectAct(activeActRef.current - 1);
      } else if (e.key >= "1" && e.key <= "6") {
        selectAct(Number(e.key) - 1);
      } else if (e.key.toLowerCase() === "m") {
        handleToggleMute();
      }
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [prologueOpen, wakeHud, selectAct, handleToggleMute]);

  return (
    <main
      className={`relative h-screen w-screen overflow-hidden bg-[#050404] ${
        !prologueOpen && !hudVisible ? "cursor-none" : ""
      }`}
    >
      {/* Subtle Three.js ambient velvet/ember backdrop behind/between transitions */}
      <AudioReactiveBackdrop signalsRef={signalsRef} />

      {/* Active Visual Album Stage */}
      {!prologueOpen && activeAct < 5 && (
        <CinematicTrackStage
          key={activeAct}
          actIndex={activeAct}
          onFlash={triggerFlash}
        />
      )}

      {/* Runaway Vocoder Cinema Outro (replaces legacy MPC) */}
      {!prologueOpen && activeAct === 5 && (
        <RunawayOutro
          onRestart={handleRestartPrologue}
          onBackToTracks={() => selectAct(0)}
        />
      )}

      {/* Collision-Free Cinema HUD with Auto-Hide & Safe Zones */}
      {!prologueOpen && (
        <CinemaHud
          activeAct={activeAct}
          visible={hudVisible}
          filmMode={filmMode}
          muted={muted}
          onSelectAct={selectAct}
          onToggleFilmMode={handleToggleFilmMode}
          onToggleMute={handleToggleMute}
          onOpenPrologue={handleRestartPrologue}
        />
      )}

      {/* Sharp Official Album Cover Opening Prologue */}
      {prologueOpen && (
        <RunawayPrologue key={prologueKey} onEnter={handleEnterFromPrologue} />
      )}

      {/* Fine 35mm organic film grain overlay */}
      <div aria-hidden="true" className="film-grain-overlay" />
    </main>
  );
}
