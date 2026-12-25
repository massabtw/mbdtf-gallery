"use client";

import { useCallback, useEffect, useState } from "react";
import { BaroqueReliquaryPrologue } from "@/components/BaroqueReliquaryPrologue";
import { CustomReactiveCursor } from "@/components/CustomReactiveCursor";
import { InteractiveTrackCanvas } from "@/components/InteractiveTrackCanvas";
import { MinimalPortalHud } from "@/components/MinimalPortalHud";
import { PortalHall3D } from "@/components/PortalHall3D";
import { RunawayVocoderOutro } from "@/components/RunawayVocoderOutro";
import { getTrackById, type TrackId } from "@/data/manifest";
import { audioEngine } from "@/lib/AudioReactiveEngine";

type AppPhase = "prologue" | "hall" | "track" | "outro";

export default function HomePage() {
  const [phase, setPhase] = useState<AppPhase>("prologue");
  const [prologueKey, setPrologueKey] = useState(0);
  const [activeTrackId, setActiveTrackId] = useState<TrackId>("runaway");
  const [muted, setMuted] = useState(false);
  const [hallHint, setHallHint] = useState<string | null>(null);
  const [burnTransitionKey, setBurnTransitionKey] = useState(0);
  const [showBurn, setShowBurn] = useState(false);

  const flashBurn = useCallback(() => {
    setBurnTransitionKey((k) => k + 1);
    setShowBurn(true);
    window.setTimeout(() => setShowBurn(false), 820);
  }, []);

  const handleEnterHall = useCallback(() => {
    flashBurn();
    setPhase("hall");
  }, [flashBurn]);

  const handleEnterTrack = useCallback(
    (trackId: TrackId) => {
      setActiveTrackId(trackId);
      audioEngine.enterTrack(trackId);
      flashBurn();
      setPhase("track");
    },
    [flashBurn]
  );

  const handleBackToHall = useCallback(() => {
    flashBurn();
    setPhase("hall");
    audioEngine.enterHallPreview(activeTrackId);
  }, [activeTrackId, flashBurn]);

  const handleEnterOutro = useCallback(() => {
    flashBurn();
    setPhase("outro");
  }, [flashBurn]);

  const handleRestartPrologue = useCallback(() => {
    audioEngine.silenceAll();
    flashBurn();
    setPrologueKey((k) => k + 1);
    setPhase("prologue");
  }, [flashBurn]);

  const handleToggleMute = useCallback(() => {
    setMuted(audioEngine.toggleMute());
  }, []);

  // ESC always pulls the camera gracefully back to the 3D Portal Hall
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (phase === "track" || phase === "outro")) {
        e.preventDefault();
        handleBackToHall();
      } else if (e.key.toLowerCase() === "m" && phase !== "prologue") {
        handleToggleMute();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, handleBackToHall, handleToggleMute]);

  const activeTrack = getTrackById(activeTrackId);
  const cursorLabel =
    phase === "track"
      ? activeTrack.cursorHint
      : phase === "hall"
        ? hallHint
        : null;
  const cursorAccent = phase === "track" ? activeTrack.accentColor : "#D4AF37";

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#050404]">
      {/* Phase 1: 3D Baroque Reliquary Prologue */}
      {phase === "prologue" && (
        <BaroqueReliquaryPrologue
          key={prologueKey}
          onEnterHall={handleEnterHall}
        />
      )}

      {/* Phase 2: 3D Arc Portal Hall */}
      {phase === "hall" && (
        <PortalHall3D
          initialTrackId={activeTrackId}
          onEnterTrack={handleEnterTrack}
          onEnterOutro={handleEnterOutro}
          onRestartPrologue={handleRestartPrologue}
          onHoverHintChange={setHallHint}
        />
      )}

      {/* Phase 3: Fullscreen Interactive GPU Track Experience */}
      {phase === "track" && (
        <>
          <InteractiveTrackCanvas
            key={activeTrackId}
            trackId={activeTrackId}
            onGoToOutro={handleEnterOutro}
          />
          <MinimalPortalHud
            trackId={activeTrackId}
            muted={muted}
            onBackToHall={handleBackToHall}
            onToggleMute={handleToggleMute}
            onRestartPrologue={handleRestartPrologue}
          />
        </>
      )}

      {/* Phase 4: Runaway Vocoder Cinema Outro */}
      {phase === "outro" && (
        <RunawayVocoderOutro
          onBackToHall={handleBackToHall}
          onRestartPrologue={handleRestartPrologue}
        />
      )}

      {/* Film-burn phase transition veil */}
      {showBurn && (
        <div
          key={burnTransitionKey}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[70] animate-film-burn"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(255,212,118,0.82) 0%, rgba(162,18,24,0.85) 48%, #050404 100%)",
          }}
        />
      )}

      {/* Global editorial reactive cursor */}
      <CustomReactiveCursor label={cursorLabel} accentColor={cursorAccent} />

      {/* Subtle 35mm organic film grain overlay */}
      <div aria-hidden="true" className="film-grain-overlay" />
    </main>
  );
}
