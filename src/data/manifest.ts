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

export interface TrackCredits {
  duration: string;
  producers: string;
  sample: string;
  visualNote: string;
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
  credits: TrackCredits;
}

export const OFFICIAL_COVER_ART = "/artwork/00-cover-official.jpg";
export const REAL_E6_SAMPLE_URL = "/audio/00-runaway-note.mp3";

/** Dedicated normalized distorted vocoder outro cut (06:14 -> 08:55 of Runaway) */
export const OUTRO_AUDIO_URL = "/audio/07-runaway-outro.mp3";

export const OUTRO_CREDITS: TrackCredits = {
  duration: "02:41",
  producers: "Kanye West, Mike Dean",
  sample: "Runaway Vocoder Coda",
  visualNote: "Fênix desacelerada · Encerramento",
};

export const ALBUM_DOSSIER = {
  release: "22 Nov 2010",
  studio: "Avex Recording Studio, Honolulu",
  artwork: "George Condo",
  prompt: "Passe o cursor sobre uma faixa para prévia",
} as const;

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
    credits: {
      duration: "09:08",
      producers: "Kanye West, Emile Haynie, Jeff Bhasker, Mike Dean",
      sample: "Pete Rock & C.L. Smooth · Rick James",
      visualNote: "Dupla exposição 35mm · Segure para derreter",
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
    interactionHint: "Role ou arraste na vertical para atravessar a estrada",
    cuePoints: {
      startSec: 18.2,
      dropSec: 24.8,
      previewSec: 24.8,
    },
    credits: {
      duration: "04:40",
      producers: "RZA, Kanye West, No I.D., Jeff Bhasker, Mike Dean",
      sample: "Mike Oldfield — In High Places",
      visualNote: "Ascensão vertical em camadas · Coro tipográfico",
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
    credits: {
      duration: "04:52",
      producers: "S1, Kanye West, Jeff Bhasker, Mike Dean",
      sample: "King Crimson — 21st Century Schizoid Man",
      visualNote: "Afresco de Marco Brambilla · Escultura de tempo",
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
    credits: {
      duration: "04:59",
      producers: "Kanye West, Jeff Bhasker",
      sample: "Interlude (Elton John & Strings) → Brass Fanfare",
      visualNote: "Abertura cinética · Prisma de cor noturno",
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
    credits: {
      duration: "05:52",
      producers: "Bink!, Mike Dean",
      sample: "Smokey Robinson — Will You Love Me Tomorrow",
      visualNote: "Solo de Mike Dean · Tinta a óleo sobre velas",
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
    credits: {
      duration: "04:16",
      producers: "Kanye West, Jeff Bhasker",
      sample: "Bon Iver — Woods · Gil Scott-Heron",
      visualNote: "Queima física de película P&B revelando o fogo",
    },
  },
];

export function getTrackById(id: TrackId): TrackManifestItem {
  return TRACK_MANIFEST.find((t) => t.id === id) ?? TRACK_MANIFEST[0];
}
