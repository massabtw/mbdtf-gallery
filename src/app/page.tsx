"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BaroqueReliquaryPrologue } from "@/components/BaroqueReliquaryPrologue";
import { EditorialShutter, type ShutterPhase } from "@/components/EditorialShutter";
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
  const [shutterPhase, setShutterPhase] = useState<ShutterPhase>("ready");
  const [shutterTone, setShutterTone] = useState<"crimson" | "cinema">("crimson");
  const shutterTimersRef = useRef<number[]>([]);

  const clearShutterTimers = useCallback(() => {
    for (const id of shutterTimersRef.current) {
      window.clearTimeout(id);
    }
    shutterTimersRef.current = [];
  }, []);

  const runShutterTransition = useCallback(
    (tone: "crimson" | "cinema", swapView: () => void) => {
      clearShutterTimers();
      setShutterTone(tone);
      setShutterPhase("ready");

      const t0 = window.setTimeout(() => {
        setShutterPhase("closing");
      }, 16);

      const t1 = window.setTimeout(() => {
        swapView();
        setShutterPhase("opening");
      }, 260);

      const t2 = window.setTimeout(() => {
        setShutterPhase("ready");
      }, 660);

      shutterTimersRef.current = [t0, t1, t2];
    },
    [clearShutterTimers]
  );

  useEffect(() => clearShutterTimers, [clearShutterTimers]);

  const handleEnterIndex = useCallback(() => {
    runShutterTransition("crimson", () => {
      setPhase("index");
    });
  }, [runShutterTransition]);

  const handleEnterTrack = useCallback(
    (trackId: TrackId) => {
      audioEngine.enterTrack(trackId);
      runShutterTransition("cinema", () => {
        setActiveTrackId(trackId);
        setPhase("track");
      });
    },
    [runShutterTransition]
  );

  const handleBackToIndex = useCallback(() => {
    audioEngine.silenceAll();
    runShutterTransition("crimson", () => {
      setPhase("index");
    });
  }, [runShutterTransition]);

  const handleEnterOutro = useCallback(() => {
    audioEngine.enterOutro();
    runShutterTransition("cinema", () => {
      setPhase("outro");
    });
  }, [runShutterTransition]);

  const handleRestartPrologue = useCallback(() => {
    audioEngine.silenceAll();
    runShutterTransition("crimson", () => {
      setPrologueKey((k) => k + 1);
      setPhase("prologue");
    });
  }, [runShutterTransition]);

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

      <EditorialShutter phase={shutterPhase} tone={shutterTone} />
      <div aria-hidden="true" className="film-grain-overlay" />
    </main>
  );
}
