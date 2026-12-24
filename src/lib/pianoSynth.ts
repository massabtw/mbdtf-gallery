"use client";

let sharedCtx: AudioContext | null = null;
let sharedReverb: ConvolverNode | null = null;
let sharedReverbGain: GainNode | null = null;
let sharedMasterPadGain: GainNode | null = null;

function createCathedralImpulse(ctx: AudioContext, durationSec = 3.6, decay = 2.6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const white = Math.random() * 2 - 1;
      // Soft dark cathedral absorption curve
      const coeff = 0.22 + 0.52 * t;
      lp = lp + (1 - coeff) * (white - lp);
      const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (sampleRate * 0.018)));
      // Subtle early reflections
      const early =
        i === Math.floor(sampleRate * (0.042 + channel * 0.009)) ? 0.65 :
        i === Math.floor(sampleRate * (0.087 - channel * 0.011)) ? 0.48 :
        i === Math.floor(sampleRate * (0.141 + channel * 0.013)) ? 0.32 : 0;
      data[i] = lp * env * 0.72 + early;
    }
  }
  return impulse;
}

function makeSoftClipCurve(amount = 28): Float32Array<ArrayBuffer> {
  const samples = 256;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const k = amount;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

export function getSharedAudioContext(): AudioContext {
  if (typeof window === "undefined") {
    throw new Error("AudioContext is only available in the browser.");
  }
  if (!sharedCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {
      // Autoplay policies may keep context suspended until user gesture.
    });
  }
  return sharedCtx;
}

function getPadBus(ctx: AudioContext): { dry: AudioNode; wet: AudioNode } {
  if (!sharedMasterPadGain) {
    sharedMasterPadGain = ctx.createGain();
    sharedMasterPadGain.gain.value = 0.85;
    sharedMasterPadGain.connect(ctx.destination);
  }
  if (!sharedReverb || !sharedReverbGain) {
    sharedReverb = ctx.createConvolver();
    sharedReverb.buffer = createCathedralImpulse(ctx, 3.8, 2.5);
    sharedReverbGain = ctx.createGain();
    sharedReverbGain.gain.value = 0.56;
    sharedReverb.connect(sharedReverbGain);
    sharedReverbGain.connect(sharedMasterPadGain);
  }
  return { dry: sharedMasterPadGain, wet: sharedReverb };
}

/**
 * Synthesizes the iconic high E6 (1318.51 Hz) piano note of "Runaway"
 * with stretched concert-grand harmonics, felt hammer transient, and cathedral reverb tail.
 */
export function playRunawayE6(velocity = 1): void {
  const ctx = getSharedAudioContext();
  const { dry, wet } = getPadBus(ctx);
  const now = ctx.currentTime;
  const f0 = 1318.51; // E6

  const voiceGain = ctx.createGain();
  voiceGain.gain.setValueAtTime(0.0001, now);
  voiceGain.gain.linearRampToValueAtTime(0.32 * Math.min(1.2, Math.max(0.2, velocity)), now + 0.007);
  voiceGain.gain.exponentialRampToValueAtTime(0.0008, now + 3.2);

  const toneFilter = ctx.createBiquadFilter();
  toneFilter.type = "lowpass";
  toneFilter.frequency.setValueAtTime(6200, now);
  toneFilter.frequency.exponentialRampToValueAtTime(1750, now + 1.85);
  toneFilter.Q.value = 0.7;

  const drySend = ctx.createGain();
  drySend.gain.value = 0.58;
  const wetSend = ctx.createGain();
  wetSend.gain.value = 0.92;

  voiceGain.connect(toneFilter);
  toneFilter.connect(drySend);
  toneFilter.connect(wetSend);
  drySend.connect(dry);
  wetSend.connect(wet);

  // Concert grand slightly stretched partials + unison detune shimmer
  const partials: Array<{ ratio: number; detune: number; amp: number; decay: number; type: OscillatorType }> = [
    { ratio: 1.0, detune: -3.2, amp: 0.62, decay: 3.1, type: "triangle" },
    { ratio: 1.0, detune: 3.0, amp: 0.58, decay: 2.95, type: "sine" },
    { ratio: 2.0014, detune: 0, amp: 0.28, decay: 1.9, type: "sine" },
    { ratio: 3.0042, detune: -1.5, amp: 0.13, decay: 1.15, type: "sine" },
    { ratio: 4.009, detune: 2.0, amp: 0.06, decay: 0.68, type: "sine" },
    { ratio: 5.995, detune: 0, amp: 0.025, decay: 0.36, type: "sine" },
  ];

  for (const p of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = p.type;
    osc.frequency.setValueAtTime(f0 * p.ratio, now);
    osc.detune.setValueAtTime(p.detune, now);
    g.gain.setValueAtTime(p.amp, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
    osc.connect(g);
    g.connect(voiceGain);
    osc.start(now);
    osc.stop(now + p.decay + 0.05);
  }

  // Felt hammer click transient
  const hammerBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate);
  const hd = hammerBuf.getChannelData(0);
  for (let i = 0; i < hd.length; i++) {
    hd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.0055));
  }
  const hammer = ctx.createBufferSource();
  hammer.buffer = hammerBuf;
  const hammerFilter = ctx.createBiquadFilter();
  hammerFilter.type = "bandpass";
  hammerFilter.frequency.value = 2850;
  hammerFilter.Q.value = 1.6;
  const hammerGain = ctx.createGain();
  hammerGain.gain.setValueAtTime(0.18 * velocity, now);
  hammer.connect(hammerFilter);
  hammerFilter.connect(hammerGain);
  hammerGain.connect(voiceGain);
  hammer.start(now);
}

/**
 * Pad S: Baroque minor choir swell (E3 - G#3/B3 - E4 - B4) through soft vocal formants.
 */
export function playChoirSwell(): void {
  const ctx = getSharedAudioContext();
  const { dry, wet } = getPadBus(ctx);
  const now = ctx.currentTime;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.24, now + 0.42);
  master.gain.setValueAtTime(0.22, now + 1.05);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

  const formantA = ctx.createBiquadFilter();
  formantA.type = "bandpass";
  formantA.frequency.setValueAtTime(620, now);
  formantA.frequency.exponentialRampToValueAtTime(980, now + 1.4);
  formantA.Q.value = 1.8;

  const warmLp = ctx.createBiquadFilter();
  warmLp.type = "lowpass";
  warmLp.frequency.setValueAtTime(1950, now);

  master.connect(formantA);
  formantA.connect(warmLp);
  warmLp.connect(dry);
  warmLp.connect(wet);

  // Dark baroque chord: E3, B3, G3, D#4 (hinting major-minor ambiguity)
  const chord = [164.81, 196.0, 246.94, 311.13, 329.63];
  for (const freq of chord) {
    for (const detune of [-9, 0, 9]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(detune + (Math.random() - 0.5) * 4, now);
      const vg = ctx.createGain();
      vg.gain.value = 0.055;
      osc.connect(vg);
      vg.connect(master);
      osc.start(now);
      osc.stop(now + 3.5);
    }
  }
}

/**
 * Pad D: Punchy dry MBDTF 808 sub thump.
 */
export function play808Thump(): void {
  const ctx = getSharedAudioContext();
  const { dry } = getPadBus(ctx);
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(148, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.068);
  osc.frequency.exponentialRampToValueAtTime(39, now + 0.55);

  const clickOsc = ctx.createOscillator();
  clickOsc.type = "triangle";
  clickOsc.frequency.setValueAtTime(220, now);
  clickOsc.frequency.exponentialRampToValueAtTime(64, now + 0.032);
  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.32, now);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

  const shaper = ctx.createWaveShaper();
  shaper.curve = makeSoftClipCurve(22);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(0.68, now + 0.006);
  env.gain.exponentialRampToValueAtTime(0.38, now + 0.14);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(340, now);

  osc.connect(shaper);
  clickOsc.connect(clickGain);
  clickGain.connect(shaper);
  shaper.connect(lp);
  lp.connect(env);
  env.connect(dry);

  osc.start(now);
  clickOsc.start(now);
  osc.stop(now + 0.82);
  clickOsc.stop(now + 0.08);
}

/**
 * Pad F: Filtered robotic vocoder echo hit with stereo-feeling delay repeats.
 */
export function playVocoderEcho(): void {
  const ctx = getSharedAudioContext();
  const { dry, wet } = getPadBus(ctx);
  const now = ctx.currentTime;

  const voice = ctx.createGain();
  voice.gain.setValueAtTime(0.0001, now);
  voice.gain.linearRampToValueAtTime(0.28, now + 0.025);
  voice.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

  const shaper = ctx.createWaveShaper();
  shaper.curve = makeSoftClipCurve(60);

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(920, now);
  bp.frequency.exponentialRampToValueAtTime(480, now + 0.45);
  bp.Q.value = 3.2;

  const delay = ctx.createDelay(1.0);
  delay.delayTime.value = 0.28;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.42;

  voice.connect(shaper);
  shaper.connect(bp);
  bp.connect(dry);
  bp.connect(wet);
  bp.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(dry);
  delay.connect(wet);

  // Stacked vocoder-like carrier chord on E
  for (const f of [164.81, 329.63, 493.88, 659.25]) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.linearRampToValueAtTime(f * 0.985, now + 0.55);
    const og = ctx.createGain();
    og.gain.value = 0.22;
    osc.connect(og);
    og.connect(voice);
    osc.start(now);
    osc.stop(now + 0.72);
  }
}
