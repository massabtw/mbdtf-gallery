"use client";

import { useCallback, useEffect, useState } from "react";
import { BaroqueReliquaryPrologue } from "@/components/BaroqueReliquaryPrologue";
import { InteractiveTrackCanvas } from "@/components/InteractiveTrackCanvas";
import { MinimalPortalHud } from "@/components/MinimalPortalHud";
import { RunawayVocoderOutro } from "@/components/RunawayVocoderOutro";
import { TRACK_MANIFEST, type TrackId } from "@/data/manifest";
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
        <section className="flex h-full w-full items-center justify-center bg-[#8F0B14] px-8">
          <div className="space-y-4">
            {TRACK_MANIFEST.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleEnterTrack(t.id)}
                className="block cursor-pointer bg-transparent border-0 font-display text-3xl font-bold tracking-[-0.03em] text-[#F5F2EB]"
              >
                {t.indexLabel} {t.title}
              </button>
            ))}
          </div>
        </section>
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
            onRestartPrologue={handleRestartPrologue}
          />
        </>
      )}

      {phase === "outro" && (
        <RunawayVocoderOutro
          onBackToHall={handleBackToIndex}
          onRestartPrologue={handleRestartPrologue}
        />
      )}

      <div aria-hidden="true" className="film-grain-overlay" />
    </main>
  );
}
