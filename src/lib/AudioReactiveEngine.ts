"use client";

import {
  getTrackById,
  OUTRO_AUDIO_URL,
  REAL_E6_SAMPLE_URL,
  TRACK_MANIFEST,
  type TrackId,
} from "@/data/manifest";

export type EngineMode = "idle" | "hallPreview" | "activeTrack" | "outro";
type AudioChannelId = TrackId | "outro";

export interface FrameMetrics {
  bass: number;
  mid: number;
  treble: number;
  energy: number;
  currentTime: number;
  elapsedSinceStart: number;
  dropProgress: number; // 0..1 leading into dropSec (1 after drop)
  hasDropped: boolean;
  mode: EngineMode;
  activeTrackId: TrackId | null;
  isMuted: boolean;
  isPlaying: boolean;
}

function makeWarmCurve(amount = 24): Float32Array<ArrayBuffer> {
  const n = 256;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const deg = Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

/** Procedural warm concert-hall stereo impulse response (3.4s) for lush acoustic piano sustain */
function createConcertHallIR(ctx: AudioContext, durationSec = 3.4): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const ir = ctx.createBuffer(2, length, sampleRate);

  // Simple deterministic LCG + 1-pole lowpass damping inside IR so tail is velvety, never metallic
  let seed = 0x51a7f31;
  const nextNoise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let lp = 0;
    const preDelaySamples = Math.floor(sampleRate * (ch === 0 ? 0.014 : 0.019));
    for (let i = 0; i < length; i++) {
      if (i < preDelaySamples) {
        data[i] = 0;
        continue;
      }
      const t = (i - preDelaySamples) / (length - preDelaySamples);
      // Smooth attack bloom (25ms) + natural exponential hall decay
      const attack = Math.min(1, (i - preDelaySamples) / (sampleRate * 0.025));
      const decay = Math.pow(1 - t, 2.85) * Math.exp(-t * 1.45);
      // Progressive high-frequency air absorption
      const alpha = 0.24 - t * 0.14;
      lp += alpha * (nextNoise() - lp);
      data[i] = lp * attack * decay * 1.65;
    }
  }
  return ir;
}

class AudioReactiveEngine {
  private ctx: AudioContext | null = null;
  private elements = new Map<AudioChannelId, HTMLAudioElement>();
  private gains = new Map<AudioChannelId, GainNode>();
  private filterNode: BiquadFilterNode | null = null;
  private shaperNode: WaveShaperNode | null = null;
  private shaperWet: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private fftData: Uint8Array<ArrayBuffer> | null = null;

  private e6Buffer: AudioBuffer | null = null;
  private e6Promise: Promise<AudioBuffer | null> | null = null;
  private e6ReverbConvolver: ConvolverNode | null = null;
  private e6ReverbFilter: BiquadFilterNode | null = null;
  private e6DryBus: GainNode | null = null;
  private e6WetBus: GainNode | null = null;

  private initialized = false;
  private muted = false;
  private mode: EngineMode = "idle";
  private activeTrackId: TrackId | null = null;
  private activeChannelId: AudioChannelId | null = null;
  private holdMuffle = 0;
  private switchToken = 0;
  private trackStartedPerf = 0;
  private activeCueStart = 0;
  private hasSyncedCurrentPlay = false;

  // Reusable metrics object (zero GC at 60fps)
  private metrics: FrameMetrics = {
    bass: 0,
    mid: 0,
    treble: 0,
    energy: 0,
    currentTime: 0,
    elapsedSinceStart: 0,
    dropProgress: 0,
    hasDropped: false,
    mode: "idle",
    activeTrackId: null,
    isMuted: false,
    isPlaying: false,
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

    this.filterNode = ctx.createBiquadFilter();
    this.filterNode.type = "lowpass";
    this.filterNode.frequency.value = 20000;
    this.filterNode.Q.value = 0.7;

    this.shaperNode = ctx.createWaveShaper();
    this.shaperNode.curve = makeWarmCurve(28);
    this.shaperNode.oversample = "2x";

    this.shaperWet = ctx.createGain();
    this.shaperWet.gain.value = 0;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.94;

    if (!this.analyser) {
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;
      this.fftData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.analyser.connect(ctx.destination);
    }

    // Dry + subtle analog saturation bus
    this.filterNode.connect(this.masterGain);
    this.filterNode.connect(this.shaperNode);
    this.shaperNode.connect(this.shaperWet);
    this.shaperWet.connect(this.masterGain);

    this.masterGain.connect(this.analyser);

    for (const track of TRACK_MANIFEST) {
      const audio = new Audio();
      audio.src = track.audio;
      audio.crossOrigin = "anonymous";
      audio.loop = true;
      audio.preload = "none";

      const src = ctx.createMediaElementSource(audio);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(gain);
      gain.connect(this.filterNode);

      this.elements.set(track.id, audio);
      this.gains.set(track.id, gain);
    }

    // Dedicated Runaway vocoder outro channel (starts directly at 0.0s, zero seek needed)
    const outroAudio = new Audio();
    outroAudio.src = OUTRO_AUDIO_URL;
    outroAudio.crossOrigin = "anonymous";
    outroAudio.loop = true;
    outroAudio.preload = "none";

    const outroSrc = ctx.createMediaElementSource(outroAudio);
    const outroGain = ctx.createGain();
    outroGain.gain.value = 0;
    outroSrc.connect(outroGain);
    outroGain.connect(this.filterNode);

    this.elements.set("outro", outroAudio);
    this.gains.set("outro", outroGain);

    this.initialized = true;
  }

  public preloadE6Sample(): Promise<AudioBuffer | null> {
    if (this.e6Buffer) return Promise.resolve(this.e6Buffer);
    if (this.e6Promise) return this.e6Promise;
    const ctx = this.ensureContext();
    if (!ctx) return Promise.resolve(null);

    this.e6Promise = fetch(REAL_E6_SAMPLE_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.arrayBuffer();
      })
      .then((ab) => ctx.decodeAudioData(ab))
      .then((buf) => {
        this.e6Buffer = buf;
        return buf;
      })
      .catch(() => {
        this.e6Promise = null;
        return null;
      });
    return this.e6Promise;
  }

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
    const buf = this.e6Buffer ?? (await this.preloadE6Sample());
    if (!buf) return;

    if (!this.analyser) {
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;
      this.fftData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.analyser.connect(ctx.destination);
    }

    if (!this.e6ReverbConvolver || !this.e6ReverbFilter || !this.e6DryBus || !this.e6WetBus) {
      this.e6DryBus = ctx.createGain();
      this.e6DryBus.gain.value = 0.85;
      this.e6DryBus.connect(this.analyser);

      this.e6WetBus = ctx.createGain();
      this.e6WetBus.gain.value = 0.65;

      this.e6ReverbConvolver = ctx.createConvolver();
      this.e6ReverbConvolver.buffer = createConcertHallIR(ctx, 3.4);

      this.e6ReverbFilter = ctx.createBiquadFilter();
      this.e6ReverbFilter.type = "lowpass";
      this.e6ReverbFilter.frequency.value = 2600;
      this.e6ReverbFilter.Q.value = 0.7;

      this.e6WetBus.connect(this.e6ReverbConvolver);
      this.e6ReverbConvolver.connect(this.e6ReverbFilter);
      this.e6ReverbFilter.connect(this.analyser);
    }

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    // Dedicated voice envelope: immediate attack, natural hold, smooth exponential release before EOF (zero click/cut)
    const voiceGain = ctx.createGain();
    const peakGain = this.muted ? 0.0001 : 1.0;
    const holdUntil = Math.min(1.05, buf.duration * 0.66);
    const fadeEnd = Math.min(1.80, Math.max(holdUntil + 0.14, buf.duration - 0.035));

    voiceGain.gain.setValueAtTime(peakGain, now);
    voiceGain.gain.setValueAtTime(peakGain, now + holdUntil);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeEnd);

    src.connect(voiceGain);
    voiceGain.connect(this.e6DryBus);
    voiceGain.connect(this.e6WetBus);
    src.start(now);
  }

  private pauseOthers(keepId: AudioChannelId | null): void {
    const now = this.ctx?.currentTime ?? 0;
    this.elements.forEach((audio, id) => {
      if (id === keepId) return;
      const g = this.gains.get(id);
      if (g) {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(0, now);
      }
      if (!audio.paused) {
        audio.pause();
      }
    });
  }

  private startTrackInternal(
    channelId: AudioChannelId,
    nextMode: EngineMode,
    seekSeconds: number,
    targetGainVal: number,
    filterTargetHz: number,
    fadeSec: number
  ): void {
    this.initGraph();
    if (!this.ctx || !this.filterNode || !this.shaperWet) return;
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }

    const token = ++this.switchToken;
    const prevChannel = this.activeChannelId;
    this.mode = nextMode;
    this.activeChannelId = channelId;
    this.activeTrackId = channelId === "outro" ? null : channelId;
    this.activeCueStart = seekSeconds;
    this.trackStartedPerf = performance.now();
    this.hasSyncedCurrentPlay = false;
    this.holdMuffle = 0;

    // 1. Synchronously silence & pause every other channel (zero overlap guarantee!)
    this.pauseOthers(channelId);

    const targetAudio = this.elements.get(channelId);
    const targetGain = this.gains.get(channelId);
    if (!targetAudio || !targetGain) return;

    const now = this.ctx.currentTime;
    this.filterNode.frequency.cancelScheduledValues(now);
    this.filterNode.frequency.setTargetAtTime(filterTargetHz, now, nextMode === "activeTrack" ? 0.14 : 0.08);
    this.filterNode.Q.setTargetAtTime(nextMode === "hallPreview" ? 1.15 : 0.7, now, 0.1);
    this.shaperWet.gain.setTargetAtTime(nextMode === "outro" ? 0.08 : 0, now, 0.12);

    // If dedicated outro is already playing smoothly from hover preview, open filter & ramp volume seamlessly
    const seamlessOutroHandoff =
      channelId === "outro" &&
      nextMode === "outro" &&
      prevChannel === "outro" &&
      !targetAudio.paused &&
      targetAudio.readyState >= 2;

    if (seamlessOutroHandoff) {
      this.hasSyncedCurrentPlay = true;
      const curGain = Math.max(0.05, targetGain.gain.value);
      targetGain.gain.cancelScheduledValues(now);
      targetGain.gain.setValueAtTime(curGain, now);
      targetGain.gain.linearRampToValueAtTime(targetGainVal, now + fadeSec);
      return;
    }

    const runPlay = async () => {
      if (token !== this.switchToken) {
        targetAudio.pause();
        targetGain.gain.setValueAtTime(0, this.ctx?.currentTime ?? 0);
        return;
      }

      if (this.ctx && this.ctx.state === "suspended") {
        try {
          await this.ctx.resume();
        } catch {
          // ignore
        }
      }
      if (token !== this.switchToken) return;

      const clampedSeek =
        Number.isFinite(targetAudio.duration) && targetAudio.duration > 1
          ? Math.max(0, Math.min(targetAudio.duration - 2, seekSeconds))
          : Math.max(0, seekSeconds);

      try {
        if (Math.abs(targetAudio.currentTime - clampedSeek) > 0.45) {
          targetAudio.currentTime = clampedSeek;
        }
      } catch {
        // Ignore if seekable range still buffering
      }

      const t0 = this.ctx?.currentTime ?? 0;
      targetGain.gain.cancelScheduledValues(t0);
      targetGain.gain.setValueAtTime(0.0001, t0);

      try {
        await targetAudio.play();
        if (token !== this.switchToken) {
          targetAudio.pause();
          targetGain.gain.setValueAtTime(0, this.ctx?.currentTime ?? 0);
          return;
        }
        // Re-assert seek once playing if the browser snapped back to 0 during initial load
        if (clampedSeek > 5 && targetAudio.currentTime < clampedSeek - 3) {
          try {
            targetAudio.currentTime = clampedSeek;
          } catch {
            // ignore
          }
        }
        this.hasSyncedCurrentPlay = true;
        const t1 = this.ctx?.currentTime ?? 0;
        targetGain.gain.cancelScheduledValues(t1);
        targetGain.gain.setValueAtTime(0.0001, t1);
        targetGain.gain.linearRampToValueAtTime(targetGainVal, t1 + fadeSec);
      } catch {
        // Browser autoplay gate until next gesture
      }
    };

    if (targetAudio.readyState >= 1) {
      void runPlay();
    } else {
      const onReady = () => {
        if (token !== this.switchToken) return;
        void runPlay();
      };
      targetAudio.addEventListener("loadedmetadata", onReady, { once: true });
      targetAudio.preload = "auto";
      targetAudio.load();
    }
  }

  /** Spatial low-pass muffled echo (~580Hz, gain 0.38) while hovering on the Editorial Index */
  public enterHallPreview(trackId: TrackId): void {
    const track = getTrackById(trackId);
    if (this.mode === "hallPreview" && this.activeChannelId === trackId) return;
    this.startTrackInternal(trackId, "hallPreview", track.cuePoints.previewSec, 0.38, 580, 0.45);
  }

  /** Muffled low-pass hover preview for 07 OUTRO using dedicated 07-runaway-outro.mp3 from 0.0s */
  public enterOutroPreview(): void {
    if (this.mode === "hallPreview" && this.activeChannelId === "outro") return;
    this.startTrackInternal("outro", "hallPreview", 0.0, 0.38, 580, 0.45);
  }

  /** Opens filter cleanly to 20kHz and enters track directly at its viral cue startSec */
  public enterTrack(trackId: TrackId): void {
    const track = getTrackById(trackId);
    this.startTrackInternal(trackId, "activeTrack", track.cuePoints.startSec, 0.94, 20000, 0.5);
  }

  /** Dedicated Runaway vocoder outro (/audio/07-runaway-outro.mp3 from 0.0s) — open 20kHz filter, gain 0.85 */
  public enterOutro(): void {
    this.startTrackInternal("outro", "outro", 0.0, 0.85, 20000, 0.85);
  }

  public silenceAll(): void {
    this.switchToken++;
    this.mode = "idle";
    this.activeTrackId = null;
    this.activeChannelId = null;
    this.hasSyncedCurrentPlay = false;
    this.pauseOthers(null);
  }

  /** Emotional hold-to-melt low-pass sweep (~420Hz + subtle analog saturation) */
  public setHoldMuffle(amount: number): void {
    this.holdMuffle = Math.max(0, Math.min(1, amount));
    if (!this.ctx || !this.filterNode || !this.shaperWet) return;
    if (this.mode !== "activeTrack") return;

    const now = this.ctx.currentTime;
    const targetHz = 20000 * Math.pow(420 / 20000, this.holdMuffle);
    this.filterNode.frequency.cancelScheduledValues(now);
    this.filterNode.frequency.setTargetAtTime(targetHz, now, 0.08);
    this.filterNode.Q.setTargetAtTime(0.7 + this.holdMuffle * 2.2, now, 0.08);
    this.shaperWet.gain.setTargetAtTime(this.holdMuffle * 0.28, now, 0.08);
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    this.metrics.isMuted = mute;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.94, now, 0.05);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getPlayingTrackCount(): number {
    let count = 0;
    this.elements.forEach((audio) => {
      if (!audio.paused) count++;
    });
    return count;
  }

  /** Read-only waveform helper for the live E6 oscilloscope */
  public getTimeDomainData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteTimeDomainData(target);
    return true;
  }

  /** Read-only FFT spectrum helper for the live editorial audio meter */
  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  public getFrameMetrics(): FrameMetrics {
    const m = this.metrics;
    m.mode = this.mode;
    m.activeTrackId = this.activeTrackId;
    m.isMuted = this.muted;

    const activeEl = this.activeChannelId ? this.elements.get(this.activeChannelId) : null;
    if (activeEl && !activeEl.paused && activeEl.readyState >= 2) {
      m.currentTime = activeEl.currentTime || 0;
      m.isPlaying = true;
      const rawElapsed = m.currentTime - this.activeCueStart;
      m.elapsedSinceStart =
        this.hasSyncedCurrentPlay && rawElapsed >= -0.4
          ? Math.max(0, rawElapsed)
          : Math.max(0, (performance.now() - this.trackStartedPerf) * 0.001);
    } else {
      m.currentTime = this.activeCueStart;
      m.elapsedSinceStart = Math.max(0, (performance.now() - this.trackStartedPerf) * 0.001);
      m.isPlaying = false;
    }

    if (this.activeTrackId && this.mode === "activeTrack") {
      const track = getTrackById(this.activeTrackId);
      const dropWindow = Math.max(0.25, track.cuePoints.dropSec - track.cuePoints.startSec);
      const prog = m.elapsedSinceStart / dropWindow;
      m.dropProgress = Math.max(0, Math.min(1, prog));
      m.hasDropped = m.elapsedSinceStart >= dropWindow;
    } else {
      m.dropProgress = 1;
      m.hasDropped = true;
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

    let b = 0;
    for (let i = 0; i < 8; i++) b += data[i];
    let md = 0;
    for (let i = 8; i < 36; i++) md += data[i];
    let tr = 0;
    for (let i = 36; i < len; i++) tr += data[i];

    m.bass = m.bass * 0.5 + Math.min(1, (b / (8 * 255)) * 1.18) * 0.5;
    m.mid = m.mid * 0.5 + Math.min(1, (md / (28 * 255)) * 1.32) * 0.5;
    m.treble = m.treble * 0.5 + Math.min(1, (tr / ((len - 36) * 255)) * 1.65) * 0.5;
    m.energy = m.bass * 0.48 + m.mid * 0.32 + m.treble * 0.2;
    return m;
  }
}

export const audioEngine = new AudioReactiveEngine();
