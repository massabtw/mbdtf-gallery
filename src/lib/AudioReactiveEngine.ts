"use client";

import { getSharedAudioContext } from "./pianoSynth";

export type AudioMode = 0 | 1 | 2 | 3 | 4 | "coda";

export interface AudioMetrics {
  bass: number;
  mid: number;
  treble: number;
  energy: number;
  currentTime: number;
  duration: number;
  activeMode: AudioMode;
  isPlaying: boolean;
  isMuted: boolean;
}

const TRACK_URLS: readonly string[] = [
  "/audio/01-runaway.mp3",
  "/audio/02-dark-fantasy.mp3",
  "/audio/03-power.mp3",
  "/audio/04-devil-in-a-new-dress.mp3",
  "/audio/05-lost-in-the-world.mp3",
];

// Verified from ffprobe + energy scan on 01-runaway.mp3 (547.7s)
export const RUNAWAY_VOCODER_OUTRO_SEC = 375;
const CROSSFADE_SEC = 1.4;

function makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const n = 256;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const deg = Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

class AudioReactiveEngine {
  private ctx: AudioContext | null = null;
  private elements: HTMLAudioElement[] = [];
  private gains: GainNode[] = [];
  private masterFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private shaper: WaveShaperNode | null = null;
  private shaperWet: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private fftData: Uint8Array<ArrayBuffer> | null = null;

  private initialized = false;
  private unlocked = false;
  private activeMode: AudioMode = 0;
  private activeTrackIndex = 0;
  private muted = false;
  private meltAmount = 0;
  private fadeTimers: Array<ReturnType<typeof setTimeout> | null> = [null, null, null, null, null];

  // Reusable metrics object to avoid GC churn at 60fps
  private metrics: AudioMetrics = {
    bass: 0,
    mid: 0,
    treble: 0,
    energy: 0,
    currentTime: 0,
    duration: 0,
    activeMode: 0,
    isPlaying: false,
    isMuted: false,
  };

  private initGraph(): void {
    if (this.initialized || typeof window === "undefined") return;
    this.ctx = getSharedAudioContext();

    this.masterFilter = this.ctx.createBiquadFilter();
    this.masterFilter.type = "lowpass";
    this.masterFilter.frequency.value = 18500;
    this.masterFilter.Q.value = 0.7;

    this.shaper = this.ctx.createWaveShaper();
    this.shaper.curve = makeDistortionCurve(34);
    this.shaper.oversample = "2x";

    this.shaperWet = this.ctx.createGain();
    this.shaperWet.gain.value = 0;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.9;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.82;
    this.fftData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

    // Dry + subtle distortion parallel bus
    this.masterFilter.connect(this.masterGain);
    this.masterFilter.connect(this.shaper);
    this.shaper.connect(this.shaperWet);
    this.shaperWet.connect(this.masterGain);

    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    this.elements = TRACK_URLS.map((url, idx) => {
      const audio = new Audio();
      audio.src = url;
      audio.crossOrigin = "anonymous";
      audio.loop = true;
      audio.preload = idx === 0 ? "auto" : "metadata";

      const source = this.ctx!.createMediaElementSource(audio);
      const gain = this.ctx!.createGain();
      gain.gain.value = 0;
      source.connect(gain);
      gain.connect(this.masterFilter!);
      this.gains.push(gain);
      return audio;
    });

    this.initialized = true;
  }

  public unlockAndStart(mode: AudioMode = 0): void {
    this.initGraph();
    if (!this.ctx) return;

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    this.transitionTo(mode, true);
  }

  public transitionTo(mode: AudioMode, forceStart = false): void {
    if (!this.unlocked && !forceStart) {
      this.activeMode = mode;
      return;
    }
    this.initGraph();
    if (!this.ctx || !this.masterFilter) return;

    const targetTrack = mode === "coda" ? 0 : mode;
    const isSameTrack = this.activeTrackIndex === targetTrack;
    const wasCoda = this.activeMode === "coda";
    const isCoda = mode === "coda";
    this.activeMode = mode;

    // Gentle warm coloration during vocoder coda
    this.applyFilterState();

    const now = this.ctx.currentTime;
    const targetAudio = this.elements[targetTrack];
    const targetGain = this.gains[targetTrack];

    if (!targetAudio || !targetGain) return;

    // Clear any pending pause timer for the incoming track
    if (this.fadeTimers[targetTrack]) {
      clearTimeout(this.fadeTimers[targetTrack]!);
      this.fadeTimers[targetTrack] = null;
    }

    // Position track for coda vocoder outro or reset from coda when returning to Room I
    const seekIfNeeded = (desiredTime: number) => {
      try {
        if (Math.abs(targetAudio.currentTime - desiredTime) > 2.5) {
          targetAudio.currentTime = desiredTime;
        }
      } catch {
        targetAudio.addEventListener(
          "loadedmetadata",
          () => {
            try {
              targetAudio.currentTime = Math.min(desiredTime, Math.max(0, targetAudio.duration - 20));
            } catch {
              // ignore
            }
          },
          { once: true }
        );
      }
    };

    if (isCoda) {
      seekIfNeeded(RUNAWAY_VOCODER_OUTRO_SEC);
    } else if (wasCoda && targetTrack === 0) {
      seekIfNeeded(0);
    }

    // Ensure target is playing
    if (targetAudio.paused) {
      void targetAudio.play().catch(() => {
        // Autoplay or missing local file fallback — UI stays reactive via synth
      });
    }

    // Fade in target
    const currentTargetVal = Math.max(0.0001, targetGain.gain.value);
    targetGain.gain.cancelScheduledValues(now);
    targetGain.gain.setValueAtTime(currentTargetVal, now);
    targetGain.gain.linearRampToValueAtTime(1.0, now + (isSameTrack && !isCoda && !wasCoda ? 0.35 : CROSSFADE_SEC));

    // Fade out other tracks and pause after fade completes to spare memory/CPU
    this.elements.forEach((audio, idx) => {
      if (idx === targetTrack) return;
      const g = this.gains[idx];
      if (!g) return;
      const val = Math.max(0.0001, g.gain.value);
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(val, now);
      g.gain.linearRampToValueAtTime(0.0, now + CROSSFADE_SEC);

      if (this.fadeTimers[idx]) clearTimeout(this.fadeTimers[idx]!);
      this.fadeTimers[idx] = setTimeout(() => {
        if (this.activeTrackIndex !== idx && !audio.paused) {
          audio.pause();
        }
        this.fadeTimers[idx] = null;
      }, CROSSFADE_SEC * 1000 + 180);
    });

    this.activeTrackIndex = targetTrack;
  }

  public setMeltAmount(amount: number): void {
    this.meltAmount = Math.max(0, Math.min(1, amount));
    this.applyFilterState();
  }

  private applyFilterState(): void {
    if (!this.ctx || !this.masterFilter || !this.shaperWet) return;
    const now = this.ctx.currentTime;
    const isCoda = this.activeMode === "coda";
    const baseFreq = isCoda ? 3600 : 18500;
    const meltTargetFreq = 620;
    const targetFreq = baseFreq * Math.pow(meltTargetFreq / baseFreq, this.meltAmount);
    const targetQ = 0.7 + this.meltAmount * 2.4 + (isCoda ? 0.6 : 0);
    const targetWet = this.meltAmount * 0.24 + (isCoda ? 0.08 : 0);

    this.masterFilter.frequency.cancelScheduledValues(now);
    this.masterFilter.frequency.setTargetAtTime(targetFreq, now, 0.09);
    this.masterFilter.Q.cancelScheduledValues(now);
    this.masterFilter.Q.setTargetAtTime(targetQ, now, 0.09);

    this.shaperWet.gain.cancelScheduledValues(now);
    this.shaperWet.gain.setTargetAtTime(targetWet, now, 0.09);
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    this.metrics.isMuted = mute;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.9, now, 0.06);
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

  public getActiveMode(): AudioMode {
    return this.activeMode;
  }

  public getMetrics(): AudioMetrics {
    const m = this.metrics;
    m.activeMode = this.activeMode;
    m.isMuted = this.muted;

    const activeEl = this.elements[this.activeTrackIndex];
    if (activeEl) {
      m.currentTime = activeEl.currentTime || 0;
      m.duration = Number.isFinite(activeEl.duration) ? activeEl.duration : 0;
      m.isPlaying = !activeEl.paused && activeEl.readyState >= 2;
    } else {
      m.currentTime = 0;
      m.duration = 0;
      m.isPlaying = false;
    }

    if (!this.analyser || !this.fftData || !m.isPlaying) {
      // Smooth idle decay so shaders breathe gently even before/without playback
      m.bass *= 0.92;
      m.mid *= 0.92;
      m.treble *= 0.92;
      m.energy = m.bass * 0.45 + m.mid * 0.35 + m.treble * 0.2;
      return m;
    }

    this.analyser.getByteFrequencyData(this.fftData);
    const data = this.fftData;
    const len = data.length; // 128 bins

    let bassSum = 0;
    const bassEnd = 8; // ~0..340 Hz
    for (let i = 0; i < bassEnd; i++) bassSum += data[i];

    let midSum = 0;
    const midEnd = 36; // ~340..1.5-2.8 kHz
    for (let i = bassEnd; i < midEnd; i++) midSum += data[i];

    let trebleSum = 0;
    for (let i = midEnd; i < len; i++) trebleSum += data[i];

    const rawBass = bassSum / (bassEnd * 255);
    const rawMid = midSum / ((midEnd - bassEnd) * 255);
    const rawTreble = trebleSum / ((len - midEnd) * 255);

    // Slight smooth lerp for painterly visual stability
    m.bass = m.bass * 0.55 + Math.min(1, rawBass * 1.18) * 0.45;
    m.mid = m.mid * 0.55 + Math.min(1, rawMid * 1.32) * 0.45;
    m.treble = m.treble * 0.55 + Math.min(1, rawTreble * 1.65) * 0.45;
    m.energy = m.bass * 0.48 + m.mid * 0.32 + m.treble * 0.2;
    return m;
  }
}

export const audioEngine = new AudioReactiveEngine();
