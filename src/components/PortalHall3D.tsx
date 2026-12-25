"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { TRACK_MANIFEST, type TrackId } from "@/data/manifest";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import { GLSL_COMMON_HELPERS } from "@/shaders/common";

interface PortalHall3DProps {
  initialTrackId?: TrackId;
  onEnterTrack: (trackId: TrackId) => void;
  onEnterOutro: () => void;
  onRestartPrologue: () => void;
  onHoverHintChange?: (hint: string | null) => void;
}

const PORTAL_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uFocus; // 0..1 proximity to center
  uniform float uBass;
  uniform float uBurn;
  uniform vec2 uMouse;
  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    vec2 uv = vUv;
    vec3 col = texture2D(uTexture, uv).rgb;

    // Gentle living sheen on focused portal
    vec2 lp = vec2(0.5 + uMouse.x * 0.25, 0.5 - uMouse.y * 0.22);
    float sheen = pow(max(0.0, 1.0 - distance(uv, lp) * 1.1), 2.5);
    col += vec3(0.92, 0.78, 0.42) * sheen * (0.04 + uFocus * 0.08 + uBass * uFocus * 0.12);

    // Dim distant portals so focused artwork commands the hall
    col *= mix(0.46, 1.06 + uBass * 0.08, uFocus);

    // Subtle crimson/gold edge rim glow on focus
    float edgeDist = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
    float rim = smoothstep(0.06, 0.0, edgeDist) * uFocus;
    col += vec3(0.92, 0.74, 0.28) * rim * (0.28 + uBass * 0.35);

    col = filmBurnOverlay(col, uv, uBurn, uTime);
    col += filmGrain35mm(gl_FragCoord.xy, uTime) * 0.45;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const COUNT = TRACK_MANIFEST.length; // 6
const ARC_RADIUS = 7.4;
const ARC_SPAN_RAD = 1.85; // ~106 deg concave gallery arc

function indexToAngle(idx: number): number {
  const norm = idx / (COUNT - 1) - 0.5;
  return norm * ARC_SPAN_RAD;
}

export function PortalHall3D({
  initialTrackId = "runaway",
  onEnterTrack,
  onEnterOutro,
  onRestartPrologue,
  onHoverHintChange,
}: PortalHall3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const startIdx = Math.max(
    0,
    TRACK_MANIFEST.findIndex((t) => t.id === initialTrackId)
  );

  const [focusedIdx, setFocusedIdx] = useState(startIdx);
  const [diving, setDiving] = useState(false);

  const targetFloatRef = useRef(startIdx);
  const smoothFloatRef = useRef(startIdx);
  const focusedIdxRef = useRef(startIdx);
  const divingRef = useRef(false);
  const diveStartRef = useRef(0);
  const diveTrackIdRef = useRef<TrackId>(TRACK_MANIFEST[startIdx].id);
  const mouseRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startVal: number; moved: boolean }>({
    active: false,
    startX: 0,
    startVal: 0,
    moved: false,
  });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Trigger initial muffled hall preview for focused portal
  useEffect(() => {
    audioEngine.enterHallPreview(TRACK_MANIFEST[startIdx].id);
    onHoverHintChange?.("ENTRAR");
    return () => {
      onHoverHintChange?.(null);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [startIdx, onHoverHintChange]);

  const startDive = useCallback(
    (trackId: TrackId) => {
      if (divingRef.current) return;
      divingRef.current = true;
      diveTrackIdRef.current = trackId;
      diveStartRef.current = performance.now();
      setDiving(true);
      onHoverHintChange?.(null);

      // Open audio into track viral startSec slightly into the plunge
      timerRef.current = setTimeout(() => {
        onEnterTrack(trackId);
      }, 720);
    },
    [onEnterTrack, onHoverHintChange]
  );

  const stepFocus = useCallback((delta: number) => {
    if (divingRef.current) return;
    const next = Math.max(0, Math.min(COUNT - 1, Math.round(targetFloatRef.current) + delta));
    targetFloatRef.current = next;
  }, []);

  // Keyboard & wheel controls
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (divingRef.current) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      targetFloatRef.current = Math.max(
        0,
        Math.min(COUNT - 1, targetFloatRef.current + delta * 0.0028)
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (divingRef.current) return;
      if (e.key === "ArrowRight") {
        stepFocus(1);
      } else if (e.key === "ArrowLeft") {
        stepFocus(-1);
      } else if (e.key === "Enter") {
        startDive(TRACK_MANIFEST[focusedIdxRef.current].id);
      } else if (e.key >= "1" && e.key <= "6") {
        targetFloatRef.current = Number(e.key) - 1;
      }
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [stepFocus, startDive]);

  // Pure Three.js 3D Concave Arc Hall Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(window.innerWidth, 1);
    const height = Math.max(window.innerHeight, 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#060203");
    scene.fog = new THREE.FogExp2("#140204", 0.075);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 60);
    camera.position.set(0, 0.18, 0.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    // Subtle museum lighting & cursor-following spotlight
    const ambient = new THREE.AmbientLight("#401015", 0.75);
    scene.add(ambient);

    const spotLight = new THREE.PointLight("#f0c869", 18, 22, 1.4);
    spotLight.position.set(0, 2.2, -3.5);
    scene.add(spotLight);

    const crimsonFill = new THREE.PointLight("#9c1118", 11, 20, 1.5);
    crimsonFill.position.set(0, -2.5, -2.0);
    scene.add(crimsonFill);

    // Build 6 monumental portals in a concave arc
    const portalWidth = 2.08;
    const portalHeight = 2.52;
    const artGeo = new THREE.PlaneGeometry(portalWidth, portalHeight);
    const frameHGeo = new THREE.BoxGeometry(portalWidth + 0.14, 0.065, 0.1);
    const frameVGeo = new THREE.BoxGeometry(0.065, portalHeight + 0.14, 0.1);

    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#b8902a"),
      metalness: 0.88,
      roughness: 0.28,
      emissive: new THREE.Color("#291a04"),
      emissiveIntensity: 0.28,
    });

    const loader = new THREE.TextureLoader();
    const loadedTextures: THREE.Texture[] = [];
    const portalMeshes: THREE.Mesh[] = [];
    const portalGroups: THREE.Group[] = [];
    const portalUniformsList: Array<{
      uTexture: { value: THREE.Texture | null };
      uTime: { value: number };
      uFocus: { value: number };
      uBass: { value: number };
      uBurn: { value: number };
      uMouse: { value: THREE.Vector2 };
    }> = [];

    let disposed = false;

    TRACK_MANIFEST.forEach((track, idx) => {
      const group = new THREE.Group();
      const angle = indexToAngle(idx);
      const x = Math.sin(angle) * ARC_RADIUS;
      const z = -Math.cos(angle) * ARC_RADIUS;
      group.position.set(x, 0.36, z);
      group.lookAt(0, 0.36, 0);
      group.userData = { index: idx, trackId: track.id };

      // Minimal gilded portal frame
      const tBar = new THREE.Mesh(frameHGeo, goldMat);
      tBar.position.set(0, portalHeight * 0.5 + 0.03, 0.02);
      const bBar = new THREE.Mesh(frameHGeo, goldMat);
      bBar.position.set(0, -(portalHeight * 0.5 + 0.03), 0.02);
      const lBar = new THREE.Mesh(frameVGeo, goldMat);
      lBar.position.set(-(portalWidth * 0.5 + 0.03), 0, 0.02);
      const rBar = new THREE.Mesh(frameVGeo, goldMat);
      rBar.position.set(portalWidth * 0.5 + 0.03, 0, 0.02);
      group.add(tBar, bBar, lBar, rBar);

      const uniforms = {
        uTexture: { value: null as THREE.Texture | null },
        uTime: { value: 0 },
        uFocus: { value: idx === startIdx ? 1 : 0 },
        uBass: { value: 0 },
        uBurn: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
      };
      const mat = new THREE.ShaderMaterial({
        vertexShader: PORTAL_VERTEX_SHADER,
        fragmentShader: PORTAL_FRAGMENT_SHADER,
        uniforms,
      });
      const artMesh = new THREE.Mesh(artGeo, mat);
      artMesh.userData = { index: idx, trackId: track.id };
      group.add(artMesh);

      loader.load(track.artwork, (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        loadedTextures.push(tex);
        uniforms.uTexture.value = tex;
      });

      scene.add(group);
      portalGroups.push(group);
      portalMeshes.push(artMesh);
      portalUniformsList.push(uniforms);
    });

    // Subtle dark museum floor sheen line
    const floorGeo = new THREE.PlaneGeometry(36, 28);
    const floorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0b0405"),
      metalness: 0.72,
      roughness: 0.34,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.set(0, -1.65, -4);
    scene.add(floor);

    // Rising atmospheric dust embers
    const emberCount = 160;
    const ePos = new Float32Array(emberCount * 3);
    const eSpeed = new Float32Array(emberCount);
    for (let i = 0; i < emberCount; i++) {
      ePos[i * 3] = (Math.random() - 0.5) * 18;
      ePos[i * 3 + 1] = Math.random() * 6 - 1.5;
      ePos[i * 3 + 2] = -Math.random() * 11 - 1;
      eSpeed[i] = 0.06 + Math.random() * 0.16;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute("position", new THREE.BufferAttribute(ePos, 3));
    const emberMat = new THREE.PointsMaterial({
      color: new THREE.Color("#d4af37"),
      size: 0.036,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(emberGeo, emberMat));

    // Raycaster for clicking portals in 3D
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      if (divingRef.current) return;
      if ((e.target as HTMLElement | null)?.closest("button, a")) return;
      dragRef.current = {
        active: true,
        startX: e.clientX,
        startVal: targetFloatRef.current,
        moved: false,
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseRef.current.tx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      mouseRef.current.ty = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      if (dragRef.current.active && !divingRef.current) {
        const dx = e.clientX - dragRef.current.startX;
        if (Math.abs(dx) > 8) dragRef.current.moved = true;
        targetFloatRef.current = Math.max(
          0,
          Math.min(COUNT - 1, dragRef.current.startVal - dx * 0.0042)
        );
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasMoved = dragRef.current.moved;
      dragRef.current.active = false;
      dragRef.current.moved = false;
      if (wasMoved || divingRef.current) return;
      if ((e.target as HTMLElement | null)?.closest("button, a")) return;

      // Magnetic snap check via raycaster
      pointerNdc.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerNdc.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(portalMeshes, false);

      if (hits.length > 0) {
        const hitIdx = hits[0].object.userData.index as number;
        const hitId = hits[0].object.userData.trackId as TrackId;
        if (hitIdx === focusedIdxRef.current) {
          startDive(hitId);
        } else {
          targetFloatRef.current = hitIdx;
        }
      }
    };

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const t0 = performance.now();

    const animate = (now: number) => {
      if (disposed) return;
      const t = (now - t0) * 0.001;
      const audio = audioEngine.getFrameMetrics();

      // Gentle magnetic pull toward nearest integer when not actively dragging
      if (!dragRef.current.active && !divingRef.current) {
        const snap = Math.round(targetFloatRef.current);
        targetFloatRef.current += (snap - targetFloatRef.current) * 0.04;
      }

      smoothFloatRef.current += (targetFloatRef.current - smoothFloatRef.current) * 0.085;
      const nearest = Math.max(0, Math.min(COUNT - 1, Math.round(smoothFloatRef.current)));

      // Switch spatial low-pass preview when centered portal changes
      if (nearest !== focusedIdxRef.current) {
        focusedIdxRef.current = nearest;
        setFocusedIdx(nearest);
        if (!divingRef.current) {
          audioEngine.enterHallPreview(TRACK_MANIFEST[nearest].id);
        }
      }

      const mr = mouseRef.current;
      mr.x += (mr.tx - mr.x) * 0.06;
      mr.y += (mr.ty - mr.y) * 0.06;

      // Rotate camera smoothly along the concave arc toward the focused portal
      const focusAngle = indexToAngle(smoothFloatRef.current);
      const lookX = Math.sin(focusAngle) * ARC_RADIUS;
      const lookZ = -Math.cos(focusAngle) * ARC_RADIUS;

      if (divingRef.current) {
        const p = Math.min(1, (now - diveStartRef.current) / 700);
        const ease = Math.pow(p, 2.5);
        camera.position.set(
          lookX * ease * 0.88,
          0.18 + ease * 0.18,
          0.4 + (lookZ - 0.4) * ease * 0.88
        );
        camera.lookAt(lookX, 0.36, lookZ);
      } else {
        camera.position.set(mr.x * 0.28, 0.18 - mr.y * 0.14, 0.55);
        camera.lookAt(lookX + mr.x * 0.35, 0.34 - mr.y * 0.22, lookZ);
      }

      spotLight.position.set(
        Math.sin(focusAngle) * (ARC_RADIUS - 2.4) + mr.x * 1.4,
        2.1 - mr.y * 0.6,
        -Math.cos(focusAngle) * (ARC_RADIUS - 2.4)
      );

      // Update per-portal shader focus, audio reactivity, and gentle float
      portalUniformsList.forEach((u, idx) => {
        const dist = Math.abs(smoothFloatRef.current - idx);
        const focus = Math.max(0, 1 - dist * 1.05);
        u.uTime.value = t;
        u.uFocus.value = focus;
        u.uBass.value = audio.bass;
        u.uMouse.value.set(mr.x, mr.y);
        u.uBurn.value =
          divingRef.current && idx === focusedIdxRef.current
            ? Math.min(1, ((now - diveStartRef.current) / 680) * 1.05)
            : 0;

        portalGroups[idx].position.y = 0.36 + Math.sin(t * 0.65 + idx * 1.1) * 0.04;
      });

      // Drift ambient gold dust embers
      const attr = emberGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < emberCount; i++) {
        let y = attr.getY(i) + eSpeed[i] * 0.012;
        if (y > 4.5) y = -1.5;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      loadedTextures.forEach((tx) => tx.dispose());
      portalMeshes.forEach((m) => (m.material as THREE.Material).dispose());
      artGeo.dispose();
      frameHGeo.dispose();
      frameVGeo.dispose();
      floorGeo.dispose();
      emberGeo.dispose();
      goldMat.dispose();
      floorMat.dispose();
      emberMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [startIdx, startDive]);

  const focusedTrack = TRACK_MANIFEST[focusedIdx];

  return (
    <section
      aria-label="Salão 3D de Portais"
      className="fixed inset-0 z-20 h-screen w-screen overflow-hidden bg-[#050404] select-none"
    >
      {/* Pure Three.js 3D Concave Portal Hall */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* Gentle bottom gradient scrim for legible floating typography */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[34vh]"
        style={{
          background:
            "linear-gradient(to top, rgba(5,4,4,0.92) 0%, rgba(5,4,4,0.42) 55%, transparent 100%)",
        }}
      />

      {/* Film-burn dive transition flash */}
      {diving && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 animate-film-burn"
          style={{
            background:
              "radial-gradient(circle at 50% 48%, rgba(255,212,118,0.88) 0%, rgba(162,18,24,0.9) 48%, #050404 100%)",
          }}
        />
      )}

      {/* Minimal Top Bar */}
      <header className="pointer-events-none fixed top-6 left-7 right-7 z-30 flex items-center justify-between">
        <button
          type="button"
          onClick={onRestartPrologue}
          className="pointer-events-auto portal-link font-sans text-[10px] font-light uppercase tracking-[0.34em] text-[#EAE3D5]/55 hover:text-[#D4AF37]"
        >
          MBDTF · 2010
        </button>

        <span className="font-sans text-[10px] font-light uppercase tracking-[0.3em] text-[#EAE3D5]/42">
          Arraste ou role para girar
        </span>
      </header>

      {/* Hairline Directional Chevrons */}
      {focusedIdx > 0 && (
        <button
          type="button"
          onClick={() => stepFocus(-1)}
          aria-label="Portal anterior"
          className="fixed left-4 md:left-7 top-1/2 -translate-y-1/2 z-30 cursor-pointer bg-transparent border-0 p-3 text-[#EAE3D5]/40 hover:text-[#D4AF37] transition-colors"
        >
          <svg width="18" height="34" viewBox="0 0 18 34" fill="none" stroke="currentColor" strokeWidth="1.1">
            <polyline points="14,3 4,17 14,31" />
          </svg>
        </button>
      )}
      {focusedIdx < COUNT - 1 && (
        <button
          type="button"
          onClick={() => stepFocus(1)}
          aria-label="Próximo portal"
          className="fixed right-4 md:right-7 top-1/2 -translate-y-1/2 z-30 cursor-pointer bg-transparent border-0 p-3 text-[#EAE3D5]/40 hover:text-[#D4AF37] transition-colors"
        >
          <svg width="18" height="34" viewBox="0 0 18 34" fill="none" stroke="currentColor" strokeWidth="1.1">
            <polyline points="4,3 14,17 4,31" />
          </svg>
        </button>
      )}

      {/* Floating Museum Caption Below Focused Portal (ZERO bottom tab bar!) */}
      <footer className="pointer-events-none fixed bottom-7 left-7 right-7 z-30 flex flex-col items-center text-center gap-2">
        <p className="font-sans text-[10px] font-light uppercase tracking-[0.36em] text-[#D4AF37]">
          {focusedTrack.indexLabel} / 06
        </p>

        <button
          type="button"
          onClick={() => startDive(focusedTrack.id)}
          className="pointer-events-auto cursor-pointer bg-transparent border-0 p-0 focus:outline-none group"
        >
          <h2 className="font-display text-3xl sm:text-5xl md:text-[3.4rem] font-normal tracking-[0.14em] text-[#F4EFE6] group-hover:text-[#F2DC8A] transition-colors leading-none drop-shadow-[0_6px_26px_rgba(0,0,0,0.92)]">
            {focusedTrack.title}
          </h2>
          {focusedTrack.featuring && (
            <p className="font-display italic text-sm text-[#EAE3D5]/62 mt-1.5">
              {focusedTrack.featuring}
            </p>
          )}
        </button>

        <p className="font-sans text-[9px] font-light uppercase tracking-[0.32em] text-[#EAE3D5]/48 mt-1">
          Clique na obra para entrar
        </p>
      </footer>

      {/* Discreet corner link to jump straight to Outro */}
      <button
        type="button"
        onClick={onEnterOutro}
        className="fixed bottom-7 right-7 z-30 portal-link font-sans text-[10px] font-light uppercase tracking-[0.28em] text-[#EAE3D5]/45 hover:text-[#D4AF37]"
      >
        OUTRO · RUNAWAY
      </button>
    </section>
  );
}
