export type TrackId =
  | "runaway"
  | "dark-fantasy"
  | "power"
  | "all-of-the-lights"
  | "devil-in-a-new-dress"
  | "lost-in-the-world";

export interface TrackCuePoints {
  /** Exact entry second when opening the track from the Editorial Index */
  startSec: number;
  /** Exact second of the signature drop/explosion */
  dropSec: number;
  /** Exact second used for the muffled low-pass hover preview on the Index */
  previewSec: number;
}

export interface TrackManifestItem {
  id: TrackId;
  indexLabel: string; // "01" .. "06"
  title: string; // 100% original track title
  featuring?: string;
  videos: readonly string[];
  audio: string;
  interactionHint: string;
  cuePoints: TrackCuePoints;
}

export const OFFICIAL_COVER_ART = "/artwork/00-cover-official.jpg";
export const REAL_E6_SAMPLE_URL = "/audio/00-runaway-note.mp3";

/** Dedicated normalized distorted vocoder outro cut (06:14 -> 08:55 of Runaway) */
export const OUTRO_AUDIO_URL = "/audio/07-runaway-outro.mp3";

/**
 * Single Source of Truth for the 6 album experiences.
 * Cue points measured directly against normalized MP3s in public/audio/.
 */
export const TRACK_MANIFEST: readonly TrackManifestItem[] = [
  {
    id: "runaway",
    indexLabel: "01",
    title: "RUNAWAY",
    featuring: "feat. Pusha T",
    videos: [
      "/media/01a-runaway-ballerinas.mp4",
      "/media/01b-runaway-mpc.mp4",
    ],
    audio: "/audio/01-runaway.mp3",
    interactionHint: "Mova para fundir as cenas · Segure o clique para filtrar e aquecer",
    cuePoints: {
      startSec: 32.0,
      dropSec: 36.2,
      previewSec: 0.0,
    },
  },
  {
    id: "dark-fantasy",
    indexLabel: "02",
    title: "DARK FANTASY",
    videos: [
      "/media/02a-forest-run.mp4",
      "/media/02b-meteor-parade.mp4",
    ],
    audio: "/audio/02-dark-fantasy.mp3",
    interactionHint: "Role ou arraste na vertical para cruzar a estrada · Clique no refrão",
    cuePoints: {
      startSec: 34.0,
      dropSec: 43.5,
      previewSec: 43.5,
    },
  },
  {
    id: "power",
    indexLabel: "03",
    title: "POWER",
    videos: ["/media/03a-power-fresco.mp4"],
    audio: "/audio/03-power.mp3",
    interactionHint: "Mova na horizontal para controlar o tempo · Clique para refração",
    cuePoints: {
      startSec: 16.5,
      dropSec: 24.0,
      previewSec: 0.0,
    },
  },
  {
    id: "all-of-the-lights",
    indexLabel: "04",
    title: "ALL OF THE LIGHTS",
    videos: ["/media/04a-lights-nocturne.mp4"],
    audio: "/audio/04-all-of-the-lights.mp3",
    interactionHint: "Interlude -> metais · Mova para refração · Clique para mudar a luz",
    cuePoints: {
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
    videos: [
      "/media/05a-banquet-night.mp4",
      "/media/05b-fireworks-sky.mp4",
    ],
    audio: "/audio/05-devil-in-a-new-dress.mp3",
    interactionHint: "Arraste para fluidificar o óleo escuro · O solo acende em âmbar",
    cuePoints: {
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
    videos: [
      "/media/06a-litw-bw.mp4",
      "/media/06b-phoenix-fire.mp4",
    ],
    audio: "/audio/06-lost-in-the-world.mp3",
    interactionHint: "Arraste ou clique para queimar a película P&B e revelar a fênix",
    cuePoints: {
      startSec: 52.0,
      dropSec: 58.2,
      previewSec: 52.0,
    },
  },
];

export function getTrackById(id: TrackId): TrackManifestItem {
  return TRACK_MANIFEST.find((t) => t.id === id) ?? TRACK_MANIFEST[0];
}
