"use client";

import { useCallback, useRef, useState } from "react";
import {
  AudioReactiveBackdrop,
  type BackdropSignals,
} from "@/components/AudioReactiveBackdrop";
import { GalleryViewport } from "@/components/GalleryViewport";
import { RunawayPrologue } from "@/components/RunawayPrologue";

export default function HomePage() {
  const [prologueOpen, setPrologueOpen] = useState(true);
  const [prologueKey, setPrologueKey] = useState(0);

  const signalsRef = useRef<BackdropSignals>({
    roomProgress: 0,
    melt: 0,
    flash: 0,
  });

  const handleEnterGallery = useCallback(() => {
    setPrologueOpen(false);
  }, []);

  const handleRestartPrologue = useCallback(() => {
    setPrologueKey((k) => k + 1);
    setPrologueOpen(true);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#050404]">
      {/* Pure Three.js audio-reactive baroque backdrop */}
      <AudioReactiveBackdrop signalsRef={signalsRef} />

      {/* Horizontal 5-room exhibition + circular MPC coda */}
      <GalleryViewport
        signalsRef={signalsRef}
        onRestartPrologue={handleRestartPrologue}
        isPrologueOpen={prologueOpen}
      />

      {/* Interactive E6 prologue ritual veil */}
      {prologueOpen && (
        <RunawayPrologue key={prologueKey} onEnter={handleEnterGallery} />
      )}

      {/* Fine 35mm organic film grain overlay */}
      <div aria-hidden="true" className="film-grain-overlay" />
    </main>
  );
}
