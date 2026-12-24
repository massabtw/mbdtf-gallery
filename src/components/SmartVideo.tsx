"use client";

import { useEffect, useRef, type CSSProperties, type MutableRefObject } from "react";

interface SmartVideoProps {
  src: string;
  isActive: boolean;
  isNearby: boolean;
  manualControl?: boolean;
  className?: string;
  style?: CSSProperties;
  externalRef?: MutableRefObject<HTMLVideoElement | null>;
}

/**
 * Memory-conscious museum video player (16GB RAM safe):
 * Only videos inside the active room invoke play(); adjacent rooms preload metadata/buffer;
 * distant rooms remain strictly paused.
 */
export function SmartVideo({
  src,
  isActive,
  isNearby,
  manualControl = false,
  className = "",
  style,
  externalRef,
}: SmartVideoProps) {
  const internalRef = useRef<HTMLVideoElement | null>(null);

  const assignRef = (el: HTMLVideoElement | null) => {
    internalRef.current = el;
    if (externalRef) {
      externalRef.current = el;
    }
  };

  useEffect(() => {
    const video = internalRef.current;
    if (!video) return;

    if (isActive && !manualControl) {
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          // Muted autoplay should succeed; ignore transient abort during fast room transitions.
        });
      }
    } else if (!video.paused) {
      video.pause();
    }
  }, [isActive, manualControl]);

  return (
    <video
      ref={assignRef}
      src={src}
      muted
      playsInline
      loop
      preload={isActive || isNearby ? "auto" : "none"}
      className={className}
      style={style}
    />
  );
}
