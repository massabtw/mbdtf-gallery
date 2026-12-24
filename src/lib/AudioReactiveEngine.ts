"use client";

import { ALBUM_ACTS, REAL_E6_SAMPLE_URL } from "@/data/exhibition";

export interface AudioMetrics {
  bass: number;
  mid: number;
  treble: number;
  energy: number;
  currentTime: number;
  relativeTime: number;
  duration: number;
  activeAct: number;
  isPlaying: boolean;
  isMuted: boolean;
}

const FADE_IN_SEC = 0.6;
// Distinct underlying MP3 files (Act 5 OUTRO reuses 01-runaway.mp3 at 370s)
const UNIQUE_TRACK_URLS: readonly string[] = [
  "/audio/01-runaway.mp3",
  "/audio/02-dark-fantasy.mp3",
  "/audio/03-power.mp3",
  "/audio/04-devil-in-a-new-dress.mp3",
  "/audio/05-lost-in-the-world.mp3",
];

function actToTrackIndex(actIndex: number): number {
  const act = ALBUM_ACTS[Math.max(0, Math.min(ALBUM_ACTS.length - 1, actIndex))];
  const idx = UNIQUE_TRACK_URLS.indexOf(act.audioSrc);
  return idx >= 0 ? idx : 0;
}

class AudioReactiveEngine {
  private ctx: AudioContext | null = null;
  private elements: HTMLAudioElement[] = [];
  private gains: GainNode[] = [];
  private masterFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private fftData: Uint8Array<ArrayBuffer> | null = null;

  private e6Buffer: AudioBuffer | null = null;
  private e6LoadingPromise: Promise<AudioBuffer | null> | null = null;

  private initialized = false;
  private unlocked = false;
  private muted = false;
  private activeAct = 0;
  private activeTrackIndex = -1;
  private holdMuffle = 0;
  private switchToken = 0;
  private fallbackStartPerf = 0;
  private hasSyncedCurrentPlay = false;

  // Reusable metrics object to avoid GC churn at 60fps
  private metrics: AudioMetrics = {
    bass: 0,
    mid: 0,
    treble: 0,
    energy: 0,
    currentTime: 0,
    relativeTime: 0,
    duration: 0,
    activeAct: 0,
    isPlaying: false,
    isMuted: false,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private initGraph(): void {
    if (this.initialized || typeof window === "undefined") return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.masterFilter = ctx.createBiquadFilter();
    this.masterFilter.type = "lowpass";
    this.masterFilter.frequency.value = 19000;
    this.masterFilter.Q.value = 0.65;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.92;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.8;
    this.fftData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

    this.masterFilter.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this.elements = UNIQUE_TRACK_URLS.map((url) => {
      const audio = new Audio();
      audio.src = url;
      audio.crossOrigin = "anonymous";
      audio.loop = true;
      audio.preload = "none"; // Strictly lazy — zero wasted bandwidth or aborted preloads

      const source = ctx.createMediaElementSource(audio);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain);
      gain.connect(this.masterFilter!);
      this.gains.push(gain);
      return audio;
    });

    this.initialized = true;
  }

  /** Pre-fetch & decode the real single E6 piano note from 01-runaway.mp3 */
  public preloadE6Sample(): Promise<AudioBuffer | null> {
    if (this.e6Buffer) return Promise.resolve(this.e6Buffer);
    if (this.e6LoadingPromise) return this.e6LoadingPromise;

    const ctx = this.ensureContext();
    if (!ctx) return Promise.resolve(null);

    this.e6LoadingPromise = fetch(REAL_E6_SAMPLE_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => {
        this.e6Buffer = decoded;
        return decoded;
      })
      .catch(() => {
        this.e6LoadingPromise = null;
        return null;
      });

    return this.e6LoadingPromise;
  }

  /** Plays the real Runaway E6 note with zero-latency overlapping sustain */
  public async playRealE6Note(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // ignore
      }
    }

    const buffer = this.e6Buffer ?? (await this.preloadE6Sample());
    if (!buffer) return;

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const g = ctx.createGain();
    g.gain.setValueAtTime(this.muted ? 0 : 0.92, ctx.currentTime);
    src.connect(g);
    g.connect(ctx.destination);
    src.start(0);
  }

  /** Synchronously kills every audio track except none (strict zero-bleed guarantee) */
  public stopAll(): void {
    this.switchToken++;
    this.hasSyncedCurrentPlay = false;
    const now = this.ctx?.currentTime ?? 0;

    for (let i = 0; i < this.elements.length; i++) {
      const el = this.elements[i];
      const g = this.gains[i];
      if (g) {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(0, now);
      }
      if (!el.paused) {
        el.pause();
      }
    }
    this.activeTrackIndex = -1;
  }

  /**
   * Transitions to an act with strict single-track cancellation token:
   * - Increments switchToken so stale async play/seek promises abort immediately.
   * - Synchronously pauses & zeros gain on all other tracks.
   * - Starts the target track at its verified cueStartSeconds with clean 0.6s fade-in.
   */
  public playAct(actIndex: number): void {
    const clamped = Math.max(0, Math.min(ALBUM_ACTS.length - 1, actIndex));
    const act = ALBUM_ACTS[clamped];
    this.activeAct = clamped;
    this.fallbackStartPerf = performance.now();
    this.hasSyncedCurrentPlay = false;

    this.initGraph();
    if (!this.ctx || !this.masterFilter) return;

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;

    const token = ++this.switchToken;
    const targetTrack = actToTrackIndex(clamped);
    const targetEl = this.elements[targetTrack];
    const targetGain = this.gains[targetTrack];
    const now = this.ctx.currentTime;

    // 1. Synchronously silence & pause EVERY other track (zero overlap, ever!)
    for (let i = 0; i < this.elements.length; i++) {
      if (i === targetTrack) continue;
      const otherEl = this.elements[i];
      const otherGain = this.gains[i];
      if (otherGain) {
        otherGain.gain.cancelScheduledValues(now);
        otherGain.gain.setValueAtTime(0, now);
      }
      if (!otherEl.paused) {
        otherEl.pause();
      }
    }

    if (!targetEl || !targetGain) return;

    this.activeTrackIndex = targetTrack;
    this.setHoldMuffle(0);

    // 2. Hard reset incoming gain & cue start
    targetGain.gain.cancelScheduledValues(now);
    targetGain.gain.setValueAtTime(0.0001, now);

    const startPlayback = () => {
      if (token !== this.switchToken) {
        // Stale request: force pause so two songs never bleed
        targetEl.pause();
        targetGain.gain.setValueAtTime(0, this.ctx?.currentTime ?? 0);
        return;
      }

      const seekTarget = Math.max(0, act.cueStartSeconds);
      try {
        targetEl.currentTime = seekTarget;
      } catch {
        // Will re-seek once metadata arrives
      }

      const playPromise = targetEl.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            if (token !== this.switchToken) {
              targetEl.pause();
              targetGain.gain.setValueAtTime(0, this.ctx?.currentTime ?? 0);
              return;
            }
            this.hasSyncedCurrentPlay = true;
            const t = this.ctx?.currentTime ?? 0;
            targetGain.gain.cancelScheduledValues(t);
            targetGain.gain.setValueAtTime(0.0001, t);
            targetGain.gain.linearRampToValueAtTime(1.0, t + FADE_IN_SEC);
          })
          .catch(() => {
            // Browser may block autoplay before interaction; mute/unmute or next gesture retries
          });
      }
    };

    if (targetEl.readyState >= 1) {
      startPlayback();
    } else {
      const onLoaded = () => {
        if (token !== this.switchToken) return;
        startPlayback();
      };
      targetEl.addEventListener("loadedmetadata", onLoaded, { once: true });
      // Also trigger load + immediate play attempt (browsers queue nicely)
      targetEl.load();
      startPlayback();
    }
  }

  public setHoldMuffle(amount: number): void {
    this.holdMuffle = Math.max(0, Math.min(1, amount));
    if (!this.ctx || !this.masterFilter) return;
    const now = this.ctx.currentTime;
    const baseFreq = this.activeAct === 5 ? 5200 : 19000;
    const muffleFreq = 680;
    const targetFreq = baseFreq * Math.pow(muffleFreq / baseFreq, this.holdMuffle);
    this.masterFilter.frequency.cancelScheduledValues(now);
    this.masterFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.masterFilter.Q.setTargetAtTime(0.65 + this.holdMuffle * 1.9, now, 0.08);
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    this.metrics.isMuted = mute;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.92, now, 0.05);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public getPlayingTrackCount(): number {
    return this.elements.reduce((acc, el) => acc + (el.paused ? 0 : 1), 0);
  }

  public getMetrics(): AudioMetrics {
    const m = this.metrics;
    const act = ALBUM_ACTS[this.activeAct] ?? ALBUM_ACTS[0];
    m.activeAct = this.activeAct;
    m.isMuted = this.muted;

    const activeEl =
      this.activeTrackIndex >= 0 ? this.elements[this.activeTrackIndex] : null;

    if (activeEl && !activeEl.paused && activeEl.readyState >= 2) {
      m.currentTime = activeEl.currentTime || 0;
      m.duration = Number.isFinite(activeEl.duration) ? activeEl.duration : 0;
      m.isPlaying = true;
      // Guard against brief 0-value before seek settles
      const rawRel = m.currentTime - act.cueStartSeconds;
      m.relativeTime =
        this.hasSyncedCurrentPlay && rawRel >= -0.4
          ? Math.max(0, rawRel)
          : Math.max(0, (performance.now() - this.fallbackStartPerf) * 0.001);
    } else {
      m.currentTime = act.cueStartSeconds;
      m.relativeTime = Math.max(0, (performance.now() - this.fallbackStartPerf) * 0.001);
      m.duration = 0;
      m.isPlaying = false;
    }

    if (!this.analyser || !this.fftData || !m.isPlaying) {
      m.bass *= 0.9;
      m.mid *= 0.9;
      m.treble *= 0.9;
      m.energy = m.bass * 0.45 + m.mid * 0.35 + m.treble * 0.2;
      return m;
    }

    this.analyser.getByteFrequencyData(this.fftData);
    const data = this.fftData;
    const len = data.length;

    let bassSum = 0;
    for (let i = 0; i < 8; i++) bassSum += data[i];
    let midSum = 0;
    for (let i = 8; i < 36; i++) midSum += data[i];
    let trebleSum = 0;
    for (let i = 36; i < len; i++) trebleSum += data[i];

    const rawBass = bassSum / (8 * 255);
    const rawMid = midSum / (28 * 255);
    const rawTreble = trebleSum / ((len - 36) * 255);

    m.bass = m.bass * 0.52 + Math.min(1, rawBass * 1.18) * 0.48;
    m.mid = m.mid * 0.52 + Math.min(1, rawMid * 1.32) * 0.48;
    m.treble = m.treble * 0.52 + Math.min(1, rawTreble * 1.65) * 0.48;
    m.energy = m.bass * 0.48 + m.mid * 0.32 + m.treble * 0.2;
    return m;
  }
}

export const audioEngine = new AudioReactiveEngine();
