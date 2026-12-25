"use client";

import { useEffect, useRef } from "react";
import { audioEngine } from "@/lib/AudioReactiveEngine";

interface CustomReactiveCursorProps {
  label?: string | null;
  accentColor?: string;
}

export function CustomReactiveCursor({
  label = null,
  accentColor = "#D4AF37",
}: CustomReactiveCursorProps) {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    // Only enable custom editorial cursor on fine-pointer desktop devices
    if (typeof window === "undefined") return;
    const isFine = window.matchMedia("(pointer: fine)").matches;
    if (!isFine) return;

    document.documentElement.classList.add("has-custom-cursor");

    const pos = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
    const target = { x: pos.x, y: pos.y };
    let isDown = false;
    let visible = false;

    const onMove = (e: MouseEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
      visible = true;
    };
    const onDown = () => {
      isDown = true;
    };
    const onUp = () => {
      isDown = false;
    };
    const onLeave = () => {
      visible = false;
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mousedown", onDown, { passive: true });
    window.addEventListener("mouseup", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    let rafId = 0;
    const animate = () => {
      pos.x += (target.x - pos.x) * 0.18;
      pos.y += (target.y - pos.y) * 0.18;

      const audio = audioEngine.getFrameMetrics();
      const ringScale = isDown ? 0.62 : 1 + audio.bass * 0.42;

      if (ringRef.current) {
        ringRef.current.style.opacity = visible ? "1" : "0";
        ringRef.current.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${ringScale.toFixed(3)})`;
        ringRef.current.style.backgroundColor = isDown
          ? "rgba(212, 175, 55, 0.28)"
          : "transparent";
        ringRef.current.style.borderColor = isDown ? "#F2DC8A" : accentColor;
      }

      if (dotRef.current) {
        dotRef.current.style.opacity = visible ? "1" : "0";
        dotRef.current.style.transform = `translate3d(${target.x.toFixed(1)}px, ${target.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${isDown ? 1.8 : 1})`;
        dotRef.current.style.backgroundColor = isDown ? "#F2DC8A" : "#F4EFE6";
      }

      if (labelRef.current) {
        labelRef.current.style.opacity = visible && label ? "0.9" : "0";
        labelRef.current.style.transform = `translate3d(${(pos.x + 22).toFixed(1)}px, ${(pos.y - 4).toFixed(1)}px, 0)`;
      }

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      document.documentElement.classList.remove("has-custom-cursor");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [accentColor, label]);

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[90] h-[26px] w-[26px] rounded-full border transition-[background-color,border-color,opacity] duration-150 will-change-transform opacity-0"
        style={{
          borderWidth: "1px",
          borderColor: accentColor,
        }}
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[91] h-[3px] w-[3px] rounded-full transition-opacity duration-150 will-change-transform opacity-0"
        style={{ backgroundColor: "#F4EFE6" }}
      />
      <span
        ref={labelRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[90] font-sans text-[9px] font-light uppercase tracking-[0.28em] text-[#F4EFE6]/90 whitespace-nowrap transition-opacity duration-200 opacity-0 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]"
      >
        {label ?? ""}
      </span>
    </>
  );
}
