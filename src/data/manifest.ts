export type TrackId =
  | "runaway"
  | "dark-fantasy"
  | "power"
  | "all-of-the-lights"
  | "devil-in-a-new-dress"
  | "lost-in-the-world";

export interface TrackCuePoints {
  /** Exact entry second when plunging into the track from the 3D Portal Hall */
  startSec: number;
  /** Exact second of the signature drop/explosion (triggers GPU shock/knockout/prism) */
  dropSec: number;
  /** Exact second used for the muffled low-pass proximity preview inside the 3D Hall */
  previewSec: number;
}

export interface TrackManifestItem {
  id: TrackId;
  indexLabel: string; // "01" .. "06"
  title: string; // 100% original track title
  featuring?: string;
  artwork: string;
  videos: readonly string[];
  audio: string;
  accentColor: string;
  cursorHint: "SEGURE" | "ELEVE" | "TEMPO" | "PRISMA" | "ARRASTE" | "QUEIME";
  interactionHint: string;
  cuePoints: TrackCuePoints;
}

export const OFFICIAL_COVER_ART = "/artwork/00-cover-official.jpg";
export const REAL_E6_SAMPLE_URL = "/audio/00-runaway-note.mp3";

/** Verified clean distorted vocoder outro timestamp inside public/audio/01-runaway.mp3 (547.7s) */
export const RUNAWAY_OUTRO_VOCODER_SEC = 370.0;

/**
 * Single Source of Truth for all 6 portal tracks.
 * Cue points measured directly against the normalized MP3 files in public/audio/
 * via ffmpeg RMS/bandpass energy scans — feel free to fine-tune any tenth of a second.
 */
export const TRACK_MANIFEST: readonly TrackManifestItem[] = [
  {
    id: "runaway",
    indexLabel: "01",
    title: "RUNAWAY",
    featuring: "feat. Pusha T",
    artwork: "/artwork/01-ballerina.jpg",
    videos: [
      "/media/01a-runaway-ballerinas.mp4",
      "/media/01b-runaway-mpc.mp4",
    ],
    audio: "/audio/01-runaway.mp3",
    accentColor: "#D4AF37",
    cursorHint: "SEGURE",
    interactionHint: "Mova para fundir as cenas · Segure o clique para derreter em ouro líquido",
    cuePoints: {
      // Final piano hits before drums slam at ~36.2s
      startSec: 32.0,
      dropSec: 36.2,
      previewSec: 0.0,
    },
  },
  {
    id: "dark-fantasy",
    indexLabel: "02",
    title: "DARK FANTASY",
    artwork: "/artwork/02-phoenix.jpg",
    videos: [
      "/media/02a-forest-run.mp4",
      "/media/02b-meteor-parade.mp4",
    ],
    audio: "/audio/02-dark-fantasy.mp3",
    accentColor: "#B31B24",
    cursorHint: "ELEVE",
    interactionHint: "Role ou arraste na vertical para ascender da floresta ao céu",
    cuePoints: {
      // Closing bars of Nicki Minaj narration before "Can we get much higher?" at ~43.5s
      startSec: 34.0,
      dropSec: 43.5,
      previewSec: 43.5,
    },
  },
  {
    id: "power",
    indexLabel: "03",
    title: "POWER",
    artwork: "/artwork/03-crown-sword.jpg",
    videos: ["/media/03a-power-fresco.mp4"],
    audio: "/audio/03-power.mp3",
    accentColor: "#E0B948",
    cursorHint: "TEMPO",
    interactionHint: "Mova o cursor para esculpir o tempo 2.5D · Clique para choque dourado",
    cuePoints: {
      // Verified breath at 16s ("I guess every superhero...") -> bass slam at 24.0s
      startSec: 16.5,
      dropSec: 24.0,
      previewSec: 0.0,
    },
  },
  {
    id: "all-of-the-lights",
    indexLabel: "04",
    title: "ALL OF THE LIGHTS",
    artwork: "/artwork/04-distorted-face.jpg",
    videos: ["/media/04a-lights-nocturne.mp4"],
    audio: "/audio/04-all-of-the-lights.mp3",
    accentColor: "#D94A58",
    cursorHint: "PRISMA",
    interactionHint: "Mova o prisma cromático · Clique para alternar a paleta de luz",
    cuePoints: {
      // Final 6.2s of Interlude spliced seamlessly before the brass explosion at 6.2s (-33.2dB -> -12.4dB)
      startSec: 0.0,
      dropSec: 6.2,
      previewSec: 6.2,
    },
  },
  {
    id: "devil-in-a-new-dress",
    indexLabel: "05",
    title: "DEVIL IN A NEW DRESS",
    featuring: "feat. Rick Ross",
    artwork: "/artwork/05-priest.jpg",
    videos: [
      "/media/05a-banquet-night.mp4",
      "/media/05b-fireworks-sky.mp4",
    ],
    audio: "/audio/05-devil-in-a-new-dress.mp3",
    accentColor: "#D4AF37",
    cursorHint: "ARRASTE",
    interactionHint: "Arraste para borrar a tinta a óleo · O solo acende veios de ouro",
    cuePoints: {
      // Verified Mike Dean guitar solo breath at 172s -> soaring solo from 173.5s
      startSec: 169.0,
      dropSec: 173.5,
      previewSec: 173.5,
    },
  },
  {
    id: "lost-in-the-world",
    indexLabel: "06",
    title: "LOST IN THE WORLD",
    featuring: "feat. Bon Iver",
    artwork: "/artwork/06-litw-frame.jpg",
    videos: [
      "/media/06a-litw-bw.mp4",
      "/media/06b-phoenix-fire.mp4",
    ],
    audio: "/audio/06-lost-in-the-world.mp3",
    accentColor: "#EC6B2E",
    cursorHint: "QUEIME",
    interactionHint: "Arraste ou clique para queimar a película P&B e revelar o fogo",
    cuePoints: {
      // Bon Iver acapella -> tribal drum slam measured at 58.2s (-41.8dB -> -12.7dB)
      startSec: 52.0,
      dropSec: 58.2,
      previewSec: 52.0,
    },
  },
];

export const ALL_ARTWORK_URLS: readonly string[] = [
  OFFICIAL_COVER_ART,
  ...TRACK_MANIFEST.map((t) => t.artwork),
];

export function getTrackById(id: TrackId): TrackManifestItem {
  return TRACK_MANIFEST.find((t) => t.id === id) ?? TRACK_MANIFEST[0];
}
