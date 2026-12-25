"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ALL_ARTWORK_URLS, OFFICIAL_COVER_ART } from "@/data/manifest";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import { preloadGalleryAssets } from "@/lib/texturePreloader";
import { GLSL_COMMON_HELPERS } from "@/shaders/common";

interface BaroqueReliquaryPrologueProps {
  onEnterHall: () => void;
}

const PAINTING_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PAINTING_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uBurn;
  uniform float uPulse;
  uniform vec2 uMouse;
  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    vec3 col = texture2D(uTexture, vUv).rgb;

    // Subtle living oil-varnish sheen following cursor
    vec2 lightPos = vec2(0.5 + uMouse.x * 0.28, 0.5 - uMouse.y * 0.24);
    float spec = pow(max(0.0, 1.0 - distance(vUv, lightPos) * 1.15), 2.8);
    col += vec3(0.92, 0.78, 0.42) * spec * (0.045 + uPulse * 0.14);

    // Subtle breathing glow on strike
    col *= 1.0 + uPulse * 0.14;
    col = filmBurnOverlay(col, vUv, uBurn, uTime);
    col += filmGrain35mm(gl_FragCoord.xy, uTime) * 0.55;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function BaroqueReliquaryPrologue({
  onEnterHall,
}: BaroqueReliquaryPrologueProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [loadPct, setLoadPct] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [strikes, setStrikes] = useState(0);
  const [plunging, setPlunging] = useState(false);

  const isReadyRef = useRef(false);
  const strikesRef = useRef(0);
  const plungingRef = useRef(false);
  const plungeStartRef = useRef(0);
  const pulseRef = useRef(0);
  const burnRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const enterCalledRef = useRef(false);

  const triggerPlunge = useCallback(
    (delayMs = 550) => {
      if (plungingRef.current) return;
      plungingRef.current = true;
      setPlunging(true);

      const t = setTimeout(() => {
        plungeStartRef.current = performance.now();
        const tDone = setTimeout(() => {
          if (!enterCalledRef.current) {
            enterCalledRef.current = true;
            onEnterHall();
          }
        }, 780);
        timersRef.current.push(tDone);
      }, delayMs);
      timersRef.current.push(t);
    },
    [onEnterHall]
  );

  const handleStrike = useCallback(() => {
    if (!isReadyRef.current || plungingRef.current) return;
    const next = Math.min(4, strikesRef.current + 1);
    strikesRef.current = next;
    setStrikes(next);
    pulseRef.current = 1.0;
    burnRef.current = Math.max(burnRef.current, 0.22 + next * 0.06);

    void audioEngine.playRealE6Note();

    if (next >= 4) {
      triggerPlunge(550);
    }
  }, [triggerPlunge]);

  // Preload artworks & E6 sample
  useEffect(() => {
    let alive = true;
    void preloadGalleryAssets((pct) => {
      if (!alive) return;
      setLoadPct(pct);
    }).then(() => {
      if (!alive) return;
      isReadyRef.current = true;
      setIsReady(true);
      burnRef.current = 0.55;
    });

    const timers = timersRef.current;
    return () => {
      alive = false;
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  // Keyboard trigger (Space / E)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Space" || e.code === "KeyE") {
        e.preventDefault();
        handleStrike();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleStrike]);

  // Pure Three.js 3D Baroque Reliquary Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(window.innerWidth, 1);
    const height = Math.max(window.innerHeight, 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#070203");
    scene.fog = new THREE.FogExp2("#140204", 0.12);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 40);
    camera.position.set(0, 0.06, 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    // Warm museum lighting tracking cursor
    const ambient = new THREE.AmbientLight("#3d0f12", 0.9);
    scene.add(ambient);

    const keyLight = new THREE.PointLight("#f3cf72", 9.5, 18, 1.5);
    keyLight.position.set(2.2, 2.0, 3.6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight("#a8121b", 8.0, 16, 1.6);
    rimLight.position.set(-2.6, -1.6, 2.8);
    scene.add(rimLight);

    // Texture loader for all 7 artworks (flicker during load -> sharp 00-cover-official.jpg at 100%)
    const loader = new THREE.TextureLoader();
    const textures: THREE.Texture[] = [];
    let officialTex: THREE.Texture | null = null;
    let disposed = false;

    ALL_ARTWORK_URLS.forEach((url) => {
      loader.load(url, (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        textures.push(tex);
        if (url === OFFICIAL_COVER_ART) {
          officialTex = tex;
        }
      });
    });

    // Sculpted 3D Baroque Gilded Frame Group
    const reliquary = new THREE.Group();
    reliquary.position.set(0, 0.24, 0);
    scene.add(reliquary);

    const artSize = 2.02;
    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#b9912d"),
      metalness: 0.88,
      roughness: 0.28,
      emissive: new THREE.Color("#2b1c05"),
      emissiveIntensity: 0.28,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#221208"),
      metalness: 0.6,
      roughness: 0.55,
    });

    const outerThick = 0.14;
    const outerDepth = 0.22;
    const railHGeo = new THREE.BoxGeometry(artSize + outerThick * 2.2, outerThick, outerDepth);
    const railVGeo = new THREE.BoxGeometry(outerThick, artSize + outerThick * 2.0, outerDepth);
    const topBar = new THREE.Mesh(railHGeo, goldMat);
    topBar.position.set(0, artSize * 0.5 + outerThick * 0.55, 0.04);
    const botBar = new THREE.Mesh(railHGeo, goldMat);
    botBar.position.set(0, -(artSize * 0.5 + outerThick * 0.55), 0.04);
    const leftBar = new THREE.Mesh(railVGeo, goldMat);
    leftBar.position.set(-(artSize * 0.5 + outerThick * 0.55), 0, 0.04);
    const rightBar = new THREE.Mesh(railVGeo, goldMat);
    rightBar.position.set(artSize * 0.5 + outerThick * 0.55, 0, 0.04);
    reliquary.add(topBar, botBar, leftBar, rightBar);

    // Stepped inner molding fillet
    const filletHGeo = new THREE.BoxGeometry(artSize + 0.08, 0.045, 0.26);
    const filletVGeo = new THREE.BoxGeometry(0.045, artSize + 0.08, 0.26);
    const fTop = new THREE.Mesh(filletHGeo, darkTrimMat);
    fTop.position.set(0, artSize * 0.5 + 0.02, 0.05);
    const fBot = new THREE.Mesh(filletHGeo, darkTrimMat);
    fBot.position.set(0, -(artSize * 0.5 + 0.02), 0.05);
    const fLeft = new THREE.Mesh(filletVGeo, darkTrimMat);
    fLeft.position.set(-(artSize * 0.5 + 0.02), 0, 0.05);
    const fRight = new THREE.Mesh(filletVGeo, darkTrimMat);
    fRight.position.set(artSize * 0.5 + 0.02, 0, 0.05);
    reliquary.add(fTop, fBot, fLeft, fRight);

    // Subtle crown finial ornaments on corners
    const finialGeo = new THREE.OctahedronGeometry(0.095, 0);
    [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ].forEach(([sx, sy]) => {
      const m = new THREE.Mesh(finialGeo, goldMat);
      m.position.set(
        sx * (artSize * 0.5 + outerThick * 0.72),
        sy * (artSize * 0.5 + outerThick * 0.72),
        0.13
      );
      m.rotation.set(0.3, Math.PI * 0.25, 0);
      reliquary.add(m);
    });

    // Central Painting Canvas (100% sharp texture, zero pixelation!)
    const artUniforms = {
      uTexture: { value: null as THREE.Texture | null },
      uTime: { value: 0 },
      uBurn: { value: 0 },
      uPulse: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
    };
    const artGeo = new THREE.PlaneGeometry(artSize, artSize);
    const artMat = new THREE.ShaderMaterial({
      vertexShader: PAINTING_VERTEX_SHADER,
      fragmentShader: PAINTING_FRAGMENT_SHADER,
      uniforms: artUniforms,
    });
    const artMesh = new THREE.Mesh(artGeo, artMat);
    artMesh.position.z = 0.0;
    reliquary.add(artMesh);

    // ~220 rising gold-leaf embers in 3D space
    const emberCount = 220;
    const emberPositions = new Float32Array(emberCount * 3);
    const emberSpeeds = new Float32Array(emberCount);
    for (let i = 0; i < emberCount; i++) {
      emberPositions[i * 3] = (Math.random() - 0.5) * 10.5;
      emberPositions[i * 3 + 1] = (Math.random() - 0.5) * 7.5;
      emberPositions[i * 3 + 2] = (Math.random() - 0.5) * 6.5;
      emberSpeeds[i] = 0.08 + Math.random() * 0.24;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPositions, 3));
    const emberMat = new THREE.PointsMaterial({
      color: new THREE.Color("#e8c35a"),
      size: 0.042,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const embers = new THREE.Points(emberGeo, emberMat);
    scene.add(embers);

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const onMouseMove = (e: MouseEvent) => {
      mouseRef.current.tx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      mouseRef.current.ty = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    let rafId = 0;
    let lastFlicker = 0;
    let flickerIdx = 0;
    const startTime = performance.now();

    const animate = (now: number) => {
      if (disposed) return;
      const t = (now - startTime) * 0.001;

      const mr = mouseRef.current;
      mr.x += (mr.tx - mr.x) * 0.05;
      mr.y += (mr.ty - mr.y) * 0.05;

      // Move warm lights softly with mouse
      keyLight.position.x = 2.0 + mr.x * 2.2;
      keyLight.position.y = 1.6 - mr.y * 1.4;
      rimLight.position.x = -2.2 - mr.x * 1.6;
      rimLight.intensity = 7.5 + pulseRef.current * 14.0;
      keyLight.intensity = 9.0 + pulseRef.current * 16.0;

      // Flicker official paintings while loading, then lock onto sharp official cover at 100%
      if (!isReadyRef.current && textures.length > 0) {
        if (now - lastFlicker > 105) {
          lastFlicker = now;
          flickerIdx = (flickerIdx + 1) % textures.length;
          artUniforms.uTexture.value = textures[flickerIdx];
          artUniforms.uBurn.value = 0.25 + Math.random() * 0.35;
        }
      } else if (officialTex) {
        artUniforms.uTexture.value = officialTex;
      }

      // Decay strike pulse & film burn
      pulseRef.current *= 0.9;
      if (pulseRef.current < 0.002) pulseRef.current = 0;
      burnRef.current *= 0.92;
      if (burnRef.current < 0.002) burnRef.current = 0;

      artUniforms.uTime.value = t;
      artUniforms.uPulse.value = pulseRef.current;
      artUniforms.uBurn.value = Math.max(artUniforms.uBurn.value * 0.92, burnRef.current);
      artUniforms.uMouse.value.set(mr.x, mr.y);

      // Gentle 3D reliquary float & mouse tilt
      reliquary.rotation.y = mr.x * 0.14 + Math.sin(t * 0.45) * 0.03;
      reliquary.rotation.x = mr.y * 0.09 + Math.cos(t * 0.38) * 0.02;
      reliquary.position.y = 0.24 + Math.sin(t * 0.7) * 0.045;

      // Camera dolly-in on each strike + exponential plunge on 4th strike
      if (plungeStartRef.current > 0) {
        const p = Math.min(1, (now - plungeStartRef.current) / 760);
        const ease = Math.pow(p, 2.8);
        camera.position.z = 4.55 - ease * 6.0;
        camera.position.y = 0.24 * ease + 0.06 * (1 - ease);
        artUniforms.uBurn.value = Math.max(artUniforms.uBurn.value, ease * 0.95);
      } else {
        const targetZ = 5.4 - strikesRef.current * 0.22 - pulseRef.current * 0.18;
        camera.position.z += (targetZ - camera.position.z) * 0.07;
        camera.position.x += (mr.x * 0.25 - camera.position.x) * 0.04;
      }

      // Rise gold-leaf embers continuously
      const posAttr = emberGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < emberCount; i++) {
        let y = posAttr.getY(i) + emberSpeeds[i] * 0.016;
        if (y > 3.8) y = -3.8;
        posAttr.setY(i, y);
        posAttr.setX(i, posAttr.getX(i) + Math.sin(t * 0.6 + i) * 0.0012);
      }
      posAttr.needsUpdate = true;

      if (artUniforms.uTexture.value || !isReadyRef.current) {
        renderer.render(scene, camera);
      }
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
      textures.forEach((tx) => tx.dispose());
      railHGeo.dispose();
      railVGeo.dispose();
      filletHGeo.dispose();
      filletVGeo.dispose();
      finialGeo.dispose();
      artGeo.dispose();
      emberGeo.dispose();
      goldMat.dispose();
      darkTrimMat.dispose();
      artMat.dispose();
      emberMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      aria-label="O Relicário Barroco — My Beautiful Dark Twisted Fantasy"
      onClick={handleStrike}
      className="fixed inset-0 z-30 h-screen w-screen overflow-hidden bg-[#050404] select-none"
    >
      {/* Pure Three.js 3D Reliquary Stage */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* Deep safe-zone vignettes for crisp editorial legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(5,4,4,0.72) 0%, transparent 24%, transparent 62%, rgba(5,4,4,0.9) 100%)",
        }}
      />

      {/* Film-burn plunge flash overlay */}
      {plunging && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 animate-film-burn"
          style={{
            background:
              "radial-gradient(circle at 50% 48%, rgba(255,212,118,0.88) 0%, rgba(162,18,24,0.9) 48%, #050404 100%)",
          }}
        />
      )}

      {/* Editorial Chrome */}
      <div className="pointer-events-none relative z-20 flex h-full w-full flex-col items-center justify-between px-6 py-8 md:py-10">
        <header className="text-center space-y-1.5">
          <p className="font-sans text-[10px] font-light uppercase tracking-[0.38em] text-[#EAE3D5]/58">
            Kanye West · 2010
          </p>
          <h1 className="font-display text-xl sm:text-3xl md:text-[2.25rem] font-normal tracking-[0.14em] text-[#F4EFE6] drop-shadow-[0_6px_24px_rgba(0,0,0,0.9)]">
            MY BEAUTIFUL DARK TWISTED FANTASY
          </h1>
        </header>

        <div className="flex flex-col items-center gap-4 text-center pb-1">
          {!isReady ? (
            <p className="font-display text-3xl sm:text-4xl tracking-[0.18em] text-[#D4AF37]">
              {String(loadPct).padStart(2, "0")}%
            </p>
          ) : (
            <>
              <div
                className="flex items-center gap-4"
                aria-label={`${strikes} de 4 toques`}
              >
                {[0, 1, 2, 3].map((idx) => {
                  const lit = idx < strikes;
                  return (
                    <span
                      key={idx}
                      className="block h-[2px] w-7 transition-all duration-300 ease-out"
                      style={{
                        backgroundColor: lit ? "#D4AF37" : "rgba(234,227,213,0.24)",
                        boxShadow: lit ? "0 0 14px rgba(212,175,55,0.75)" : "none",
                      }}
                    />
                  );
                })}
              </div>

              <p className="font-display italic text-sm sm:text-base text-[#EAE3D5]/82 tracking-[0.02em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                {strikes < 4
                  ? "Toque a nota quatro vezes (clique ou Espaço)"
                  : "Atravessando a moldura..."}
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerPlunge(0);
                }}
                className="pointer-events-auto portal-link font-sans text-[10px] font-light uppercase tracking-[0.34em] text-[#EAE3D5]/48 hover:text-[#D4AF37] mt-1"
              >
                Entrar direto
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
