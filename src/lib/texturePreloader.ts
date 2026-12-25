"use client";

import { ALL_ARTWORK_URLS } from "@/data/manifest";
import { audioEngine } from "./AudioReactiveEngine";

export interface PreloadResult {
  images: HTMLImageElement[];
  completedAt: number;
}

const imageCache = new Map<string, HTMLImageElement>();

export function getCachedArtwork(url: string): HTMLImageElement | undefined {
  return imageCache.get(url);
}

/**
 * Preloads all 7 official artworks and the real E6 piano AudioBuffer with smooth
 * 0 -> 100 progress reporting for the 3D Baroque Reliquary flicker sequence.
 */
export function preloadGalleryAssets(
  onProgress: (percent: number) => void
): Promise<PreloadResult> {
  const totalTasks = ALL_ARTWORK_URLS.length + 1;
  let finished = 0;

  const tick = () => {
    finished++;
    const rawPct = Math.round((finished / totalTasks) * 100);
    onProgress(Math.min(100, rawPct));
  };

  const imgPromises = ALL_ARTWORK_URLS.map(
    (url) =>
      new Promise<HTMLImageElement>((resolve) => {
        const cached = imageCache.get(url);
        if (cached && cached.complete) {
          tick();
          resolve(cached);
          return;
        }
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          imageCache.set(url, img);
          tick();
          resolve(img);
        };
        img.onerror = () => {
          tick();
          resolve(img);
        };
        img.src = url;
      })
  );

  const audioPromise = audioEngine.preloadE6Sample().finally(() => {
    tick();
  });

  const minShowTime = new Promise<void>((resolve) => setTimeout(resolve, 950));

  return Promise.all([Promise.all(imgPromises), audioPromise, minShowTime]).then(
    ([images]) => {
      onProgress(100);
      return { images, completedAt: performance.now() };
    }
  );
}
