"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import {
  mosaicRevealFragmentShader,
  mosaicRevealVertexShader,
} from "@/shaders/mosaicReveal";

interface MosaicCanvasProps {
  imageSrc: string;
  reveal: number; // 0..1 target unpixelation
  melt?: number;
  goldGlow?: number;
  className?: string;
}

export function MosaicCanvas({
  imageSrc,
  reveal,
  melt = 0,
  goldGlow = 0,
  className = "",
}: MosaicCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const revealTargetRef = useRef(reveal);
  const meltTargetRef = useRef(melt);
  const goldGlowTargetRef = useRef(goldGlow);

  useEffect(() => {
    revealTargetRef.current = reveal;
  }, [reveal]);

  useEffect(() => {
    meltTargetRef.current = melt;
  }, [melt]);

  useEffect(() => {
    goldGlowTargetRef.current = goldGlow;
  }, [goldGlow]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const uniforms = {
      uTexture: { value: null as THREE.Texture | null },
      uImageAspect: { value: 1.0 },
      uCanvasAspect: { value: width / height },
      uTime: { value: 0 },
      uReveal: { value: revealTargetRef.current },
      uBass: { value: 0 },
      uMid: { value: 0 },
      uMelt: { value: meltTargetRef.current },
      uGoldGlow: { value: goldGlowTargetRef.current },
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: mosaicRevealVertexShader,
      fragmentShader: mosaicRevealFragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let disposed = false;
    let activeTexture: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();
    loader.load(imageSrc, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      activeTexture = tex;
      uniforms.uTexture.value = tex;
      const img = tex.image as HTMLImageElement | undefined;
      if (img && img.width > 0 && img.height > 0) {
        uniforms.uImageAspect.value = img.width / img.height;
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      renderer.setSize(w, h, false);
      uniforms.uCanvasAspect.value = w / h;
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const startTime = performance.now();

    const animate = (now: number) => {
      if (disposed) return;
      uniforms.uTime.value = (now - startTime) * 0.001;

      const audio = audioEngine.getMetrics();
      uniforms.uBass.value = audio.bass;
      uniforms.uMid.value = audio.mid;

      // Smooth painterly interpolation of reveal, melt, and gold glow
      uniforms.uReveal.value += (revealTargetRef.current - uniforms.uReveal.value) * 0.075;
      uniforms.uMelt.value += (meltTargetRef.current - uniforms.uMelt.value) * 0.09;
      uniforms.uGoldGlow.value += (goldGlowTargetRef.current - uniforms.uGoldGlow.value) * 0.08;

      if (uniforms.uTexture.value) {
        renderer.render(scene, camera);
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (activeTexture) activeTexture.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [imageSrc]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden bg-[#080203] ${className}`}
    />
  );
}
