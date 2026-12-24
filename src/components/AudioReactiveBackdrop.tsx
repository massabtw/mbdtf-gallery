"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { audioEngine } from "@/lib/AudioReactiveEngine";
import {
  stageBackdropFragmentShader,
  stageBackdropVertexShader,
} from "@/shaders/audioReactiveStage";

export interface BackdropSignals {
  roomProgress: number; // 0..5 smoothly interpolated
  melt: number; // 0..1
  flash: number; // 0..1 decayed impulse
}

interface AudioReactiveBackdropProps {
  signalsRef: MutableRefObject<BackdropSignals>;
}

export function AudioReactiveBackdrop({ signalsRef }: AudioReactiveBackdropProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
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

    const uniforms = {
      uResolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
      uTime: { value: 0 },
      uRoomProgress: { value: signalsRef.current.roomProgress },
      uBass: { value: 0 },
      uMid: { value: 0 },
      uTreble: { value: 0 },
      uEnergy: { value: 0 },
      uMelt: { value: 0 },
      uFlash: { value: 0 },
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: stageBackdropVertexShader,
      fragmentShader: stageBackdropFragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const onResize = () => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w * nextDpr, h * nextDpr);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let disposed = false;
    const startTime = performance.now();

    const animate = (now: number) => {
      if (disposed) return;
      uniforms.uTime.value = (now - startTime) * 0.001;

      const audio = audioEngine.getMetrics();
      const signals = signalsRef.current;

      uniforms.uBass.value = audio.bass;
      uniforms.uMid.value = audio.mid;
      uniforms.uTreble.value = audio.treble;
      uniforms.uEnergy.value = audio.energy;
      uniforms.uRoomProgress.value = signals.roomProgress;
      uniforms.uMelt.value += (signals.melt - uniforms.uMelt.value) * 0.1;

      // Decay flash impulse smoothly
      signals.flash *= 0.91;
      if (signals.flash < 0.002) signals.flash = 0;
      uniforms.uFlash.value = signals.flash;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [signalsRef]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
