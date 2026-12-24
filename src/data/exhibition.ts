export interface MontageScene {
  src: string;
  durationSec: number;
  /** Optional CSS filter grading for cinema look */
  filter?: string;
  /** Crossfade ms (0 = hard cut on beat drop) */
  transitionMs?: number;
  /** Subtle Ken Burns zoom direction */
  zoom?: "in" | "out";
  /** Object position override (e.g. framing vertical subjects) */
  objectPosition?: string;
}

export interface AlbumAct {
  id: string;
  index: number;
  code: string; // "01", "02", ..., "05", "OUTRO"
  chapterLabel: string; // "01 RUNAWAY", ..., "OUTRO"
  title: string; // Original track title
  featuring?: string; // Original featuring credit
  audioSrc: string;
  cueStartSeconds: number;
  /** Duration in seconds when Film Mode auto-advances */
  filmDurationSeconds: number;
  /** Optional dark prelude before beat explosion */
  preludeDurationSeconds?: number;
  preludeQuote?: string;
  preludeMode?: "crimson-mist" | "black-acapella";
  /** Brief intro overlay (e.g. 1.2s title or cover light watermark) */
  introHoldSeconds?: number;
  introWatermarkCover?: boolean;
  /** Visual accent palette */
  mode: "crimson" | "gold" | "bw-fire" | "outro";
  /** Fullscreen montage sequence */
  scenes: MontageScene[];
}

export const REAL_E6_SAMPLE_URL = "/audio/00-runaway-note.mp3";
export const OFFICIAL_COVER_URL = "/artwork/01-cover-official.jpg";

/**
 * Verified timestamps (probed with ffprobe + ffmpeg RMS bandpass scans):
 * - 00-runaway-note.mp3: 0.00s..1.36s extracted directly from 01-runaway.mp3 (note 2 attacks at 1.40s)
 * - 01-runaway.mp3 (547.7s): starts at 0s; drums drop ~36s; vocoder outro clean from 370s (6:10)
 * - 02-dark-fantasy.mp3 (282.0s): cue at 34s -> ~9.5s Nicki Minaj closing narration -> drop at 43.5s
 * - 03-power.mp3 (292.1s): starts immediately at 0s (claps & chant)
 * - 04-devil-in-a-new-dress.mp3 (352.5s): cue at 170s -> Mike Dean guitar solo at 173s -> Rick Ross verse
 * - 05-lost-in-the-world.mp3 (258.5s): cue at 48s -> 10.0s Bon Iver acapella -> tribal drum slam at 58s
 */
export const ALBUM_ACTS: readonly AlbumAct[] = [
  {
    id: "runaway",
    index: 0,
    code: "01 / 05",
    chapterLabel: "01 RUNAWAY",
    title: "RUNAWAY",
    featuring: "feat. Pusha T",
    audioSrc: "/audio/01-runaway.mp3",
    cueStartSeconds: 0,
    filmDurationSeconds: 44,
    introHoldSeconds: 1.2,
    mode: "crimson",
    scenes: [
      {
        src: "/media/01a-runaway-ballerinas.mp4",
        durationSec: 8,
        filter: "contrast(1.08) saturate(0.95) brightness(0.88)",
        transitionMs: 600,
        zoom: "in",
      },
      {
        src: "/media/01b-runaway-mpc.mp4",
        durationSec: 7.5,
        filter: "contrast(1.1) saturate(1.06) brightness(0.86)",
        transitionMs: 500,
        zoom: "out",
        objectPosition: "50% 28%",
      },
      {
        src: "/media/01c-runaway-toast.mp4",
        durationSec: 7.5,
        filter: "contrast(1.08) saturate(0.96) brightness(0.88)",
        transitionMs: 500,
        zoom: "in",
      },
    ],
  },
  {
    id: "dark-fantasy",
    index: 1,
    code: "02 / 05",
    chapterLabel: "02 DARK FANTASY",
    title: "DARK FANTASY",
    audioSrc: "/audio/02-dark-fantasy.mp3",
    cueStartSeconds: 34,
    filmDurationSeconds: 38,
    preludeDurationSeconds: 9.5,
    preludeQuote: "Can we get much higher?",
    preludeMode: "crimson-mist",
    mode: "crimson",
    scenes: [
      {
        src: "/media/02a-forest-run.mp4",
        durationSec: 8,
        filter: "contrast(1.12) saturate(1.12) brightness(0.9)",
        transitionMs: 0, // bursts out on chorus drop!
        zoom: "in",
      },
      {
        src: "/media/02b-meteor-phoenix.mp4",
        durationSec: 7,
        filter: "contrast(1.14) saturate(1.16) brightness(0.92)",
        transitionMs: 450,
        zoom: "in",
      },
      {
        src: "/media/02c-parade-flags.mp4",
        durationSec: 7.5,
        filter: "contrast(1.12) saturate(1.22) brightness(0.9)",
        transitionMs: 450,
        zoom: "out",
      },
    ],
  },
  {
    id: "power",
    index: 2,
    code: "03 / 05",
    chapterLabel: "03 POWER",
    title: "POWER",
    audioSrc: "/audio/03-power.mp3",
    cueStartSeconds: 0,
    filmDurationSeconds: 38,
    mode: "gold",
    scenes: [
      {
        src: "/media/03a-power-fresco.mp4",
        durationSec: 14,
        filter: "contrast(1.1) saturate(1.08) brightness(0.9)",
        transitionMs: 550,
        zoom: "in",
      },
      {
        src: "/media/03b-power-detail.mp4",
        durationSec: 6.5,
        filter: "contrast(1.14) saturate(1.1) brightness(0.92)",
        transitionMs: 320,
        zoom: "in",
        objectPosition: "50% 25%",
      },
      {
        src: "/media/03a-power-fresco.mp4",
        durationSec: 14,
        filter: "contrast(1.1) saturate(1.12) brightness(0.92)",
        transitionMs: 550,
        zoom: "out",
      },
    ],
  },
  {
    id: "devil-in-a-new-dress",
    index: 3,
    code: "04 / 05",
    chapterLabel: "04 DEVIL IN A NEW DRESS",
    title: "DEVIL IN A NEW DRESS",
    featuring: "feat. Rick Ross",
    audioSrc: "/audio/04-devil-in-a-new-dress.mp3",
    cueStartSeconds: 170,
    filmDurationSeconds: 38,
    introHoldSeconds: 1.2,
    introWatermarkCover: true,
    mode: "gold",
    scenes: [
      {
        src: "/media/04a-banquet-night.mp4",
        durationSec: 8,
        filter: "contrast(1.1) saturate(1.08) sepia(0.14) brightness(0.86)",
        transitionMs: 650,
        zoom: "in",
      },
      {
        src: "/media/04b-fireworks-sky.mp4",
        durationSec: 7.5,
        filter: "contrast(1.14) saturate(1.15) sepia(0.12) brightness(0.88)",
        transitionMs: 500,
        zoom: "out",
      },
      {
        src: "/media/04c-lights-portrait.mp4",
        durationSec: 8,
        filter: "contrast(1.12) saturate(1.12) sepia(0.18) brightness(0.9)",
        transitionMs: 600,
        zoom: "in",
      },
    ],
  },
  {
    id: "lost-in-the-world",
    index: 4,
    code: "05 / 05",
    chapterLabel: "05 LOST IN THE WORLD",
    title: "LOST IN THE WORLD",
    featuring: "feat. Bon Iver",
    audioSrc: "/audio/05-lost-in-the-world.mp3",
    cueStartSeconds: 48,
    filmDurationSeconds: 40,
    preludeDurationSeconds: 10.0,
    preludeQuote: "I'm up in the woods, I'm down on my mind...",
    preludeMode: "black-acapella",
    mode: "bw-fire",
    scenes: [
      {
        src: "/media/05a-litw-bw.mp4",
        durationSec: 7.5,
        filter: "grayscale(1) contrast(1.34) brightness(0.88)",
        transitionMs: 0, // hard cut on tribal drum slam!
        zoom: "in",
      },
      {
        src: "/media/05b-phoenix-fire.mp4",
        durationSec: 6.5,
        filter: "contrast(1.22) saturate(1.32) brightness(0.84)",
        transitionMs: 0,
        zoom: "in",
      },
      {
        src: "/media/05a-litw-bw.mp4",
        durationSec: 6.5,
        filter: "grayscale(1) contrast(1.38) brightness(0.84)",
        transitionMs: 180,
        zoom: "out",
      },
      {
        src: "/media/05b-phoenix-fire.mp4",
        durationSec: 6.5,
        filter: "contrast(1.26) saturate(1.38) brightness(0.88)",
        transitionMs: 180,
        zoom: "out",
      },
    ],
  },
  {
    id: "outro",
    index: 5,
    code: "OUTRO",
    chapterLabel: "OUTRO",
    title: "OUTRO · RUNAWAY",
    audioSrc: "/audio/01-runaway.mp3",
    cueStartSeconds: 370,
    filmDurationSeconds: 45,
    mode: "outro",
    scenes: [
      {
        src: "/media/05b-phoenix-fire.mp4",
        durationSec: 18,
        filter: "contrast(1.2) saturate(1.22) brightness(0.68)",
        transitionMs: 800,
        zoom: "in",
      },
    ],
  },
];
