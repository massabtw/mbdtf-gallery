"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  DEVIL_GUITAR_SOLO_SEC,
  EXHIBITION_ROOMS,
  MUSEUM_ARTWORKS,
  type MuseumArtwork,
} from "@/data/exhibition";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import { MosaicCanvas } from "../MosaicCanvas";
import { SmartVideo } from "../SmartVideo";

interface RoomDevilBanquetProps {
  isActive: boolean;
  isNearby: boolean;
}

export function RoomDevilBanquet({ isActive, isNearby }: RoomDevilBanquetProps) {
  const room = EXHIBITION_ROOMS[3];
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [modalReveal, setModalReveal] = useState(0);
  const [soloActive, setSoloActive] = useState(false);

  const goldAuraRef = useRef<HTMLDivElement | null>(null);

  const selectedArtwork: MuseumArtwork | null =
    isActive && selectedIndex !== null ? MUSEUM_ARTWORKS[selectedIndex] : null;

  // Animate WebGL mosaic reveal whenever an artwork is opened (via async RAF so no sync setState in effect)
  useEffect(() => {
    if (!isActive || selectedIndex === null) return;
    const raf1 = requestAnimationFrame(() => setModalReveal(0.05));
    const t = setTimeout(() => setModalReveal(1), 65);
    return () => {
      cancelAnimationFrame(raf1);
      clearTimeout(t);
    };
  }, [isActive, selectedIndex]);

  // Keyboard navigation inside spotlight modal
  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedIndex(null);
      } else if (e.key === "ArrowRight") {
        e.stopPropagation();
        setSelectedIndex((prev) => (prev === null ? 0 : (prev + 1) % MUSEUM_ARTWORKS.length));
      } else if (e.key === "ArrowLeft") {
        e.stopPropagation();
        setSelectedIndex((prev) =>
          prev === null ? 0 : (prev - 1 + MUSEUM_ARTWORKS.length) % MUSEUM_ARTWORKS.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [selectedIndex]);

  // Audio-reactive golden candle pulse + Mike Dean guitar solo detector (173s)
  useEffect(() => {
    if (!isActive) return;
    let rafId = 0;
    let lastSoloState = false;

    const animate = () => {
      const m = audioEngine.getMetrics();
      const inSolo = m.activeMode === 3 && m.currentTime >= DEVIL_GUITAR_SOLO_SEC;
      if (inSolo !== lastSoloState) {
        lastSoloState = inSolo;
        setSoloActive(inSolo);
      }

      if (goldAuraRef.current) {
        const intensity = (inSolo ? 0.36 : 0.14) + m.bass * 0.24 + m.mid * 0.18;
        goldAuraRef.current.style.opacity = intensity.toFixed(3);
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [isActive]);

  return (
    <div className="relative h-full w-full overflow-hidden flex flex-col items-center justify-center px-6 md:px-14 pt-16 pb-20">
      {/* Low-light cinema depth layer (04a banquet, 04b fireworks, 04c candlelit portrait) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 opacity-32">
          <SmartVideo
            src="/media/04a-banquet-night.mp4"
            isActive={isActive}
            isNearby={isNearby}
            className="w-full h-full object-cover scale-[1.04] filter brightness-[0.68] saturate-[0.95]"
          />
        </div>

        {/* Left distant fireworks layer (04b) */}
        <div className="hidden lg:block absolute left-[-2%] top-[12%] w-[26%] aspect-[16/10] opacity-28 overflow-hidden mix-blend-lighten">
          <SmartVideo
            src="/media/04b-fireworks-sky.mp4"
            isActive={isActive}
            isNearby={isNearby}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#050404]/40 to-[#050404]" />
        </div>

        {/* Right candlelit phoenix portrait layer (04c) */}
        <div className="hidden lg:block absolute right-[-2%] top-[12%] w-[26%] aspect-[16/10] opacity-38 overflow-hidden">
          <SmartVideo
            src="/media/04c-lights-portrait.mp4"
            isActive={isActive}
            isNearby={isNearby}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-transparent via-[#050404]/45 to-[#050404]" />
        </div>

        {/* Velvet darkness + warm golden solo aura */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 76% 68% at 50% 52%, rgba(28,12,8,0.28) 0%, rgba(16,5,6,0.78) 58%, rgba(5,4,4,0.96) 100%)",
          }}
        />
        <div
          ref={goldAuraRef}
          className="absolute inset-0 mix-blend-screen transition-opacity duration-500"
          style={{
            background:
              "radial-gradient(ellipse 56% 42% at 50% 48%, rgba(212,175,55,0.52) 0%, rgba(122,11,17,0.18) 55%, transparent 80%)",
            opacity: 0.16,
          }}
        />
      </div>

      {/* Main Content: Header + 5-Painting Museum Wall */}
      <div className="relative z-10 w-full max-w-[1320px] flex flex-col items-center justify-center gap-4 md:gap-6 lg:gap-8">
        <header className="text-center space-y-1.5 md:space-y-2 max-w-3xl">
          <p className="font-meta text-[10px] font-light uppercase tracking-[0.42em] text-[#D4AF37]/80">
            Ato {room.numeral} · {room.subtitle}
            {soloActive ? " · Solo de Guitarra" : ""}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-[3.1rem] tracking-[0.2em] text-[#F2ECE1] leading-tight drop-shadow-[0_8px_28px_rgba(0,0,0,0.92)]">
            {room.numeral} · {room.title}
          </h2>
          <p className="font-serif-editorial italic text-base sm:text-lg lg:text-xl text-[#D4AF37]/92">
            &ldquo;{room.quote}&rdquo;
          </p>
        </header>

        {/* Interactive Wall of 5 Framed Artworks (single horizontal elevation on md+) */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 md:gap-4 lg:gap-6 items-end px-1">
          {MUSEUM_ARTWORKS.map((art, idx) => {
            const isPortrait = art.aspect === "portrait";
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className="group cursor-pointer text-left bg-transparent border-0 p-0 focus:outline-none transition-transform duration-500 ease-out hover:-translate-y-2"
              >
                <div
                  className={`gilded-frame transition-all duration-500 group-hover:shadow-[0_26px_70px_rgba(0,0,0,0.9),0_0_40px_rgba(212,175,55,0.34)] ${
                    isPortrait ? "aspect-[4/5]" : "aspect-square"
                  }`}
                >
                  <div className="gilded-frame-inner w-full h-full relative">
                    <img
                      src={art.src}
                      alt={art.title}
                      className="w-full h-full object-cover transition-all duration-700 filter brightness-[0.68] saturate-[0.78] group-hover:brightness-105 group-hover:saturate-115 group-hover:scale-[1.04]"
                    />
                    {/* Subtle censored penumbra veil lifted on hover */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 transition-opacity duration-500 opacity-55 group-hover:opacity-0"
                      style={{
                        backgroundImage:
                          "linear-gradient(to right, rgba(212,175,55,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,175,55,0.12) 1px, transparent 1px)",
                        backgroundSize: "18px 18px",
                        backgroundColor: "rgba(10,4,4,0.28)",
                      }}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050404]/70 via-transparent to-transparent opacity-80 group-hover:opacity-30 transition-opacity duration-500" />
                  </div>
                </div>

                {/* Museum brass label */}
                <div className="mt-3 space-y-0.5 text-center">
                  <p className="font-meta text-[9px] font-light uppercase tracking-[0.3em] text-[#D4AF37]/65 group-hover:text-[#F2DC8A] transition-colors">
                    {art.plateNumber}
                  </p>
                  <p className="font-serif-editorial italic text-xs sm:text-[0.82rem] text-[#F2ECE1]/68 group-hover:text-[#F2ECE1] line-clamp-1 transition-colors">
                    {art.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <p className="font-meta text-[9px] font-light uppercase tracking-[0.32em] text-[#F2ECE1]/45 text-center">
          Clique em uma moldura dourada para despixelar a obra sob luz de museu
        </p>
      </div>

      {/* Museum Spotlight Overlay via Portal (renders cleanly above viewport transform & chrome) */}
      {selectedArtwork &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            data-modal-open="true"
            data-no-drag="true"
            role="dialog"
            aria-modal="true"
            aria-label={selectedArtwork.title}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedIndex(null);
            }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-6 md:p-12 bg-[#050404]/92 backdrop-blur-sm"
            style={{
              background:
                "radial-gradient(ellipse 68% 66% at 38% 50%, rgba(122,11,17,0.22) 0%, rgba(5,4,4,0.94) 68%)",
            }}
          >
            <div className="relative w-full max-w-5xl grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 md:gap-12 items-center">
              {/* Gilded WebGL Canvas with crisp fallback underlay */}
              <div className="mx-auto w-full max-w-[400px] lg:max-w-[440px] gilded-frame-heavy">
                <div
                  className={`relative w-full overflow-hidden border border-[#D4AF37]/35 bg-[#080203] ${
                    selectedArtwork.aspect === "portrait" ? "aspect-[4/5]" : "aspect-square"
                  }`}
                >
                  <img
                    src={selectedArtwork.src}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="relative z-10 w-full h-full">
                    <MosaicCanvas
                      key={selectedArtwork.id}
                      imageSrc={selectedArtwork.src}
                      reveal={modalReveal}
                      goldGlow={soloActive ? 0.95 : 0.42}
                    />
                  </div>
                </div>
              </div>

              {/* Museum Curatorial Placard */}
              <div className="space-y-5 text-left max-w-md mx-auto md:mx-0">
                <div className="space-y-1.5">
                  <p className="font-meta text-[10px] font-light uppercase tracking-[0.38em] text-[#D4AF37]/80">
                    {selectedArtwork.plateNumber} · {selectedArtwork.year}
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl tracking-[0.16em] text-[#F2ECE1] leading-snug">
                    {selectedArtwork.title}
                  </h3>
                  <p className="font-serif-editorial italic text-sm text-[#D4AF37]/82">
                    {selectedArtwork.medium}
                  </p>
                </div>

                <div className="h-px w-14 bg-[#D4AF37]/45" />

                <p className="font-serif-editorial text-base sm:text-lg text-[#F2ECE1]/82 leading-relaxed">
                  {selectedArtwork.curatorialNote}
                </p>

                <div className="flex flex-wrap items-center gap-6 pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex((prev) =>
                        prev === null ? 0 : (prev - 1 + MUSEUM_ARTWORKS.length) % MUSEUM_ARTWORKS.length
                      )
                    }
                    className="museum-link font-meta text-[10px] font-light uppercase tracking-[0.28em] text-[#F2ECE1]/65 hover:text-[#D4AF37]"
                  >
                    ← Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex((prev) => (prev === null ? 0 : (prev + 1) % MUSEUM_ARTWORKS.length))
                    }
                    className="museum-link font-meta text-[10px] font-light uppercase tracking-[0.28em] text-[#F2ECE1]/65 hover:text-[#D4AF37]"
                  >
                    Próxima →
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(null)}
                    className="museum-link font-meta text-[10px] font-light uppercase tracking-[0.28em] text-[#D4AF37] hover:text-[#F2DC8A] ml-auto"
                  >
                    Fechar obra
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
