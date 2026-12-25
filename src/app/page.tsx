"use client";

import { useCallback, useEffect, useState } from "react";
import { BaroqueReliquaryPrologue } from "@/components/BaroqueReliquaryPrologue";
import { EditorialTrackIndex } from "@/components/EditorialTrackIndex";
import { InteractiveTrackCanvas } from "@/components/InteractiveTrackCanvas";
import { MinimalPortalHud } from "@/components/MinimalPortalHud";
import { RunawayVocoderOutro } from "@/components/RunawayVocoderOutro";
import { type TrackId } from "@/data/manifest";
import { audioEngine } from "@/lib/AudioReactiveEngine";

type AppPhase = "prologue" | "index" | "track" | "outro";

export default function HomePage() {
  const [phase, setPhase] = useState<AppPhase>("prologue");
  const [prologueKey, setPrologueKey] = useState(0);
  const [activeTrackId, setActiveTrackId] = useState<TrackId>("runaway");
  const [muted, setMuted] = useState(false);

  const handleEnterIndex = useCallback(() => {
    setPhase("index");
  }, []);

  const handleEnterTrack = useCallback((trackId: TrackId) => {
    setActiveTrackId(trackId);
    audioEngine.enterTrack(trackId);
    setPhase("track");
  }, []);

  const handleBackToIndex = useCallback(() => {
    audioEngine.silenceAll();
    setPhase("index");
  }, []);

  const handleEnterOutro = useCallback(() => {
    audioEngine.enterOutro();
    setPhase("outro");
  }, []);

  const handleRestartPrologue = useCallback(() => {
    audioEngine.silenceAll();
    setPrologueKey((k) => k + 1);
    setPhase("prologue");
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted(audioEngine.toggleMute());
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (phase === "track" || phase === "outro")) {
        e.preventDefault();
        handleBackToIndex();
      } else if (e.key.toLowerCase() === "m" && phase !== "prologue") {
        handleToggleMute();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, handleBackToIndex, handleToggleMute]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#8F0B14]">
      {phase === "prologue" && (
        <BaroqueReliquaryPrologue
          key={prologueKey}
          onEnterHall={handleEnterIndex}
        />
      )}

      {phase === "index" && (
        <EditorialTrackIndex
          muted={muted}
          onSelectTrack={handleEnterTrack}
          onSelectOutro={handleEnterOutro}
          onToggleMute={handleToggleMute}
          onRestartPrologue={handleRestartPrologue}
        />
      )}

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
            onBackToHall={handleBackToIndex}
            onToggleMute={handleToggleMute}
          />
        </>
      )}

      {phase === "outro" && (
        <RunawayVocoderOutro
          muted={muted}
          onToggleMute={handleToggleMute}
          onBackToIndex={handleBackToIndex}
          onRestartPrologue={handleRestartPrologue}
        />
      )}

      <div aria-hidden="true" className="film-grain-overlay" />
    </main>
  );
}
