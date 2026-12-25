"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { getTrackById, type TrackId } from "@/data/manifest";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import { allOfTheLightsPrismFragmentShader } from "@/shaders/allOfTheLightsPrism";
import { COMMON_VERTEX_SHADER } from "@/shaders/common";
import { darkFantasyAscentFragmentShader } from "@/shaders/darkFantasyAscent";
import { devilOilFluidFragmentShader } from "@/shaders/devilOilFluid";
import { lostInTheWorldBurnFragmentShader } from "@/shaders/lostInTheWorldBurn";
import { powerBaroqueFrescoFragmentShader } from "@/shaders/powerBaroqueFresco";
import { runawayDoubleExposureFragmentShader } from "@/shaders/runawayDoubleExposure";

const AOTL_PHRASES = [
  "ALL OF THE LIGHTS",
  "FAST CARS",
  "SHOOTING STARS",
  "COP LIGHTS",
  "FLASH LIGHTS",
] as const;

interface InteractiveTrackCanvasProps {
  trackId: TrackId;
  onGoToOutro?: () => void;
}

const TRAIL_W = 512;
const TRAIL_H = 288;

function createKnockoutTextCanvas(text: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 1600;
  c.height = 900;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '800 148px "Archivo", ui-sans-serif, system-ui, sans-serif';

  const lines = text.split("\n");
  const lineHeight = 148;
  const startY = c.height * 0.5 - ((lines.length - 1) * lineHeight) * 0.5;
  lines.forEach((ln, i) => {
    ctx.fillText(ln, c.width * 0.5, startY + i * lineHeight);
  });
  return c;
}

export function InteractiveTrackCanvas({
  trackId,
  onGoToOutro,
}: InteractiveTrackCanvasProps) {
  const track = useMemo(() => getTrackById(trackId), [trackId]);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [burnRatio, setBurnRatio] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [kineticPhrase, setKineticPhrase] = useState<string | null>(null);
  const [phrasePos, setPhrasePos] = useState({ x: 50, y: 50 });
  const phraseIdxRef = useRef(0);
  const lastPhraseAtRef = useRef(0);
  const hasPhraseRef = useRef(false);
  const paletteRef = useRef(0);
  const burnedCellsRef = useRef(new Set<number>());

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(window.innerWidth, 1);
    const height = Math.max(window.innerHeight, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    // Allocate strictly 1-2 video elements for the active track only (16GB RAM safe)
    const createVideo = (src: string) => {
      const v = document.createElement("video");
      v.src = src;
      v.crossOrigin = "anonymous";
      v.muted = true;
      v.playsInline = true;
      v.loop = true;
      v.preload = "auto";
      void v.play().catch(() => {});
      return v;
    };

    const videoA = createVideo(track.videos[0]);
    const texA = new THREE.VideoTexture(videoA);
    texA.minFilter = THREE.LinearFilter;
    texA.magFilter = THREE.LinearFilter;
    texA.colorSpace = THREE.SRGBColorSpace;

    const videoB = track.videos[1] ? createVideo(track.videos[1]) : null;
    const texB = videoB ? new THREE.VideoTexture(videoB) : texA;
    if (videoB) {
      texB.minFilter = THREE.LinearFilter;
      texB.magFilter = THREE.LinearFilter;
      texB.colorSpace = THREE.SRGBColorSpace;
    }

    // Persistent offscreen brush canvas (trail / smudge / burn depending on track)
    const trailCanvas = document.createElement("canvas");
    trailCanvas.width = TRAIL_W;
    trailCanvas.height = TRAIL_H;
    const trailCtx = trailCanvas.getContext("2d");
    if (trailCtx) {
      trailCtx.fillStyle = "rgb(128,128,0)";
      trailCtx.fillRect(0, 0, TRAIL_W, TRAIL_H);
    }
    const trailTex = new THREE.CanvasTexture(trailCanvas);
    trailTex.minFilter = THREE.LinearFilter;
    trailTex.magFilter = THREE.LinearFilter;

    // Offscreen Bodoni Moda knockout text mask (used on Dark Fantasy dropSec)
    const textMaskCanvas = createKnockoutTextCanvas("CAN WE GET\nMUCH HIGHER?");
    const textMaskTex = new THREE.CanvasTexture(textMaskCanvas);
    textMaskTex.minFilter = THREE.LinearFilter;
    textMaskTex.magFilter = THREE.LinearFilter;

    // Official cover fallback texture (for shaders referencing uArtwork)
    const loader = new THREE.TextureLoader();
    let artTex: THREE.Texture | null = null;
    loader.load("/artwork/00-cover-official.jpg", (t) => {
      if (disposed) {
        t.dispose();
        return;
      }
      t.colorSpace = THREE.SRGBColorSpace;
      artTex = t;
      uniforms.uArtwork.value = t;
    });

    const uniforms = {
      uVideoA: { value: texA },
      uVideoB: { value: texB },
      uTrailTex: { value: trailTex },
      uTextMask: { value: textMaskTex },
      uArtwork: { value: null as THREE.Texture | null },
      uResolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uVelocity: { value: 0 },
      uTime: { value: 0 },
      uBass: { value: 0 },
      uMid: { value: 0 },
      uTreble: { value: 0 },
      uHold: { value: 0 },
      uAscent: { value: 0.25 },
      uDropPulse: { value: 0 },
      uKnockoutAlpha: { value: 0 },
      uHasDropped: { value: 0 },
      uShockOrigin: { value: new THREE.Vector2(0.5, 0.5) },
      uShockTime: { value: 10 },
      uPaletteIndex: { value: 0 },
      uMediaAspectA: { value: 16 / 9 },
      uMediaAspectB: { value: 16 / 9 },
    };

    const pickFragmentShader = (id: TrackId): string => {
      if (id === "dark-fantasy") return darkFantasyAscentFragmentShader;
      if (id === "power") return powerBaroqueFrescoFragmentShader;
      if (id === "all-of-the-lights") return allOfTheLightsPrismFragmentShader;
      if (id === "devil-in-a-new-dress") return devilOilFluidFragmentShader;
      if (id === "lost-in-the-world") return lostInTheWorldBurnFragmentShader;
      return runawayDoubleExposureFragmentShader;
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: COMMON_VERTEX_SHADER,
      fragmentShader: pickFragmentShader(track.id),
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(geometry, material));

    // Input state
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, px: 0.5, py: 0.5, vel: 0 };
    let isHolding = false;
    let holdRamp = 0;
    let ascentTarget = 0.22;
    let ascentSmooth = 0.22;
    let dropPulse = 0;
    let lastDroppedFlag = false;
    let dropTriggerPerf = 0;
    let clickKnockoutPerf = -10000;
    let shockPerf = -10000;
    let disposed = false;

    // Reset cumulative burn coverage tracker per mount
    const burnedCells = burnedCellsRef.current;
    burnedCells.clear();
    let lastBurnReportAt = 0;

    const paintTrail = (nx: number, ny: number, dx: number, dy: number, force = false) => {
      if (!trailCtx) return;
      const cx = nx * TRAIL_W;
      const cy = (1 - ny) * TRAIL_H;
      const speed = Math.hypot(dx, dy);
      if (!force && speed < 0.001) return;

      const isBurn = track.id === "lost-in-the-world";
      const isOil = track.id === "devil-in-a-new-dress";
      const radius = isBurn
        ? force ? 82 : 62
        : isOil
          ? Math.min(82, 34 + speed * 480)
          : force ? 56 : Math.min(72, 26 + speed * 420);

      const rVal = Math.max(0, Math.min(255, Math.round(128 + dx * (isOil ? 2400 : 1800))));
      const gVal = Math.max(0, Math.min(255, Math.round(128 + dy * (isOil ? 2400 : 1800))));

      const grad = trailCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, `rgba(${rVal}, ${gVal}, 255, ${isBurn ? 0.92 : isOil ? 0.85 : 0.72})`);
      grad.addColorStop(0.55, `rgba(${rVal}, ${gVal}, 240, ${isBurn ? 0.62 : 0.38})`);
      grad.addColorStop(1, "rgba(128, 128, 0, 0.0)");
      trailCtx.fillStyle = grad;
      trailCtx.beginPath();
      trailCtx.arc(cx, cy, radius, 0, Math.PI * 2);
      trailCtx.fill();

      // Coarse 20x12 coverage grid for Track 06 cumulative burn tracking (>65% invites Outro)
      if (isBurn) {
        const cols = 20;
        const rows = 12;
        const gx0 = Math.max(0, Math.floor((nx - 0.1) * cols));
        const gx1 = Math.min(cols - 1, Math.floor((nx + 0.1) * cols));
        const gy0 = Math.max(0, Math.floor((ny - 0.12) * rows));
        const gy1 = Math.min(rows - 1, Math.floor((ny + 0.12) * rows));
        for (let gy = gy0; gy <= gy1; gy++) {
          for (let gx = gx0; gx <= gx1; gx++) {
            burnedCells.add(gy * cols + gx);
          }
        }
        const now = performance.now();
        if (now - lastBurnReportAt > 180) {
          lastBurnReportAt = now;
          setBurnRatio(burnedCells.size / (cols * rows));
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = Math.max(0, Math.min(1, e.clientX / Math.max(window.innerWidth, 1)));
      const ny = Math.max(0, Math.min(1, 1 - e.clientY / Math.max(window.innerHeight, 1)));
      const dx = nx - mouse.tx;
      const dy = ny - mouse.ty;
      mouse.tx = nx;
      mouse.ty = ny;
      paintTrail(nx, ny, dx, dy, isHolding);

      if (track.id === "dark-fantasy" && isHolding) {
        ascentTarget = Math.max(0, Math.min(1, ascentTarget + dy * 1.45));
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) return;
      if ((e.target as HTMLElement | null)?.closest("button, a")) return;
      isHolding = true;
      setIsDragging(true);
      const nx = Math.max(0, Math.min(1, e.clientX / Math.max(window.innerWidth, 1)));
      const ny = Math.max(0, Math.min(1, 1 - e.clientY / Math.max(window.innerHeight, 1)));
      uniforms.uShockOrigin.value.set(nx, ny);
      shockPerf = performance.now();
      paintTrail(nx, ny, 0, 0, true);

      if (track.id === "dark-fantasy") {
        clickKnockoutPerf = performance.now();
      }
      if (track.id === "all-of-the-lights") {
        paletteRef.current = (paletteRef.current + 1) % 3;
        uniforms.uPaletteIndex.value = paletteRef.current;
      }
    };

    const onPointerUp = () => {
      isHolding = false;
      setIsDragging(false);
    };

    const onWheel = (e: WheelEvent) => {
      if (track.id === "dark-fantasy") {
        ascentTarget = Math.max(0, Math.min(1, ascentTarget - e.deltaY * 0.00095));
      }
    };

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w * nextDpr, h * nextDpr);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const t0 = performance.now();

    const animate = (now: number) => {
      if (disposed) return;
      const t = (now - t0) * 0.001;
      const audio = audioEngine.getFrameMetrics();

      // Update video aspect ratios once decoded
      if (videoA.videoWidth > 0 && videoA.videoHeight > 0) {
        uniforms.uMediaAspectA.value = videoA.videoWidth / videoA.videoHeight;
      }
      if (videoB && videoB.videoWidth > 0 && videoB.videoHeight > 0) {
        uniforms.uMediaAspectB.value = videoB.videoWidth / videoB.videoHeight;
      }

      // Smooth mouse + velocity
      mouse.px = mouse.x;
      mouse.py = mouse.y;
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
      const instVel = Math.hypot(mouse.x - mouse.px, mouse.y - mouse.py) * 18;
      mouse.vel = mouse.vel * 0.85 + Math.min(1.5, instVel) * 0.15;

      // Smooth hold melt & Runaway low-pass muffle
      const targetHold = isHolding ? 1 : 0;
      holdRamp += (targetHold - holdRamp) * (isHolding ? 0.08 : 0.1);
      if (track.id === "runaway") {
        audioEngine.setHoldMuffle(holdRamp);
      }

      // Smooth ascent (Dark Fantasy)
      ascentSmooth += (ascentTarget - ascentSmooth) * 0.08;

      // POWER responsive 2.5D time sculpture: left = 0.2x slow-mo, center = 1.0x, right = 2.2x
      if (track.id === "power") {
        const targetRate =
          mouse.x < 0.5
            ? 0.2 + (mouse.x / 0.5) * 0.8
            : 1.0 + ((mouse.x - 0.5) / 0.5) * 1.2;
        const clampedRate = Math.max(0.2, Math.min(2.2, targetRate));
        if (Math.abs(videoA.playbackRate - clampedRate) > 0.02) {
          videoA.playbackRate = clampedRate;
        }
      }

      // Trigger drop explosion exactly once when crossing dropSec
      if (audio.hasDropped && !lastDroppedFlag && audio.mode === "activeTrack") {
        lastDroppedFlag = true;
        dropTriggerPerf = now;
        dropPulse = 1.0;
      }
      dropPulse *= 0.92;

      // All of the Lights kinetic phrases triggered gently by mouse velocity after 6.2s Interlude
      if (track.id === "all-of-the-lights" && audio.hasDropped) {
        if (mouse.vel > 0.36 && now - lastPhraseAtRef.current > 950) {
          lastPhraseAtRef.current = now;
          const nextPhrase = AOTL_PHRASES[phraseIdxRef.current % AOTL_PHRASES.length];
          phraseIdxRef.current++;
          hasPhraseRef.current = true;
          setKineticPhrase(nextPhrase);
          setPhrasePos({
            x: Math.max(18, Math.min(82, mouse.x * 100)),
            y: Math.max(22, Math.min(72, (1 - mouse.y) * 100)),
          });
        } else if (now - lastPhraseAtRef.current > 1100 && hasPhraseRef.current) {
          hasPhraseRef.current = false;
          setKineticPhrase(null);
        }
      }

      // Dark Fantasy knockout typography window ("CAN WE GET MUCH HIGHER?") at dropSec or brief click flash
      let knockoutAlpha = 0;
      if (track.id === "dark-fantasy") {
        if (dropTriggerPerf > 0) {
          const dt = (now - dropTriggerPerf) * 0.001;
          if (dt >= 0 && dt < 2.8) {
            knockoutAlpha = Math.max(knockoutAlpha, Math.min(1, dt / 0.2) * Math.min(1, (2.8 - dt) / 0.6));
          }
        }
        if (clickKnockoutPerf > 0) {
          const ct = (now - clickKnockoutPerf) * 0.001;
          if (ct >= 0 && ct < 1.5) {
            knockoutAlpha = Math.max(knockoutAlpha, Math.min(1, ct / 0.14) * Math.min(1, (1.5 - ct) / 0.45));
          }
        }
      }

      // Fade trail canvas: cumulative on LITW burn, slow wet smear on Devil oil, gentle fade on Runaway
      if (trailCtx) {
        if (track.id !== "lost-in-the-world") {
          trailCtx.globalCompositeOperation = "source-over";
          const fadeAlpha = track.id === "devil-in-a-new-dress" ? 0.025 : 0.036;
          trailCtx.fillStyle = `rgba(128, 128, 0, ${fadeAlpha})`;
          trailCtx.fillRect(0, 0, TRAIL_W, TRAIL_H);
        }
        trailTex.needsUpdate = true;
      }

      uniforms.uTime.value = t;
      uniforms.uMouse.value.set(mouse.x, mouse.y);
      uniforms.uVelocity.value = mouse.vel;
      uniforms.uBass.value = audio.bass;
      uniforms.uMid.value = audio.mid;
      uniforms.uTreble.value = audio.treble;
      uniforms.uHold.value = holdRamp;
      uniforms.uAscent.value = ascentSmooth;
      uniforms.uDropPulse.value = dropPulse;
      uniforms.uKnockoutAlpha.value = knockoutAlpha;
      uniforms.uHasDropped.value = audio.hasDropped ? 1 : 0;
      uniforms.uShockTime.value = (now - shockPerf) * 0.001;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      audioEngine.setHoldMuffle(0);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);

      videoA.pause();
      videoA.removeAttribute("src");
      videoA.load();
      texA.dispose();

      if (videoB) {
        videoB.pause();
        videoB.removeAttribute("src");
        videoB.load();
        texB.dispose();
      }
      trailTex.dispose();
      textMaskTex.dispose();
      if (artTex) artTex.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [track]);

  const cursorClass =
    track.id === "dark-fantasy" || track.id === "devil-in-a-new-dress" || track.id === "power"
      ? isDragging
        ? "cursor-grabbing"
        : "cursor-grab"
      : "cursor-crosshair";

  return (
    <div
      data-track-canvas={track.id}
      onContextMenu={(e) => e.preventDefault()}
      className={`fixed inset-0 z-10 h-screen w-screen overflow-hidden bg-[#090808] select-none ${cursorClass}`}
    >
      <div ref={mountRef} className="absolute inset-0" />

      {/* Kinetic editorial phrase overlay for All of the Lights (post-Interlude) */}
      {track.id === "all-of-the-lights" && kineticPhrase && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap transition-opacity duration-300"
          style={{
            left: `${phrasePos.x}%`,
            top: `${phrasePos.y}%`,
          }}
        >
          <p className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-[0.14em] text-[#F4EFE6]/90 mix-blend-difference drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)]">
            {kineticPhrase}
          </p>
        </div>
      )}

      {/* Subtle transition invite on Lost in the World (glows brightest after >65% burned) */}
      {track.id === "lost-in-the-world" && onGoToOutro && (
        <div
          className={`fixed bottom-8 right-8 z-30 transition-all duration-700 ${
            burnRatio > 0.65 ? "opacity-100 scale-105" : "opacity-55 hover:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={onGoToOutro}
            className="portal-link font-sans text-[10px] font-light uppercase tracking-[0.3em] text-[#F4EFE6] hover:text-[#EC6B2E]"
          >
            {burnRatio > 0.65 ? "A fênix despertou · Seguir ao Outro →" : "Seguir ao Outro →"}
          </button>
        </div>
      )}
    </div>
  );
}
