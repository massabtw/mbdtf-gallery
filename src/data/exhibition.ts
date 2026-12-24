import type { AudioMode } from "@/lib/AudioReactiveEngine";

export interface ExhibitionRoom {
  id: string;
  index: number;
  numeral: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  quote: string;
  curatorialNote: string;
  trackLabel: string;
  audioMode: AudioMode;
}

export interface MuseumArtwork {
  id: string;
  plateNumber: string;
  src: string;
  title: string;
  year: string;
  medium: string;
  aspect: "square" | "portrait";
  curatorialNote: string;
}

// Verified from ffmpeg bandpass astats scan on public/audio/04-devil-in-a-new-dress.mp3 (352.5s)
// Breath dip (-40.6 dB) at 172s, soaring Mike Dean solo sustains from 173s onward
export const DEVIL_GUITAR_SOLO_SEC = 173;

// Verified on public/audio/01-runaway.mp3 (547.7s)
export const RUNAWAY_CODA_START_SEC = 375;

export const EXHIBITION_ROOMS: readonly ExhibitionRoom[] = [
  {
    id: "runaway",
    index: 0,
    numeral: "I",
    shortLabel: "I · RUNAWAY",
    title: "RUNAWAY",
    subtitle: "A Confissão & As Bailarinas",
    quote: "Let's have a toast for the douchebags.",
    curatorialNote:
      "Um réquiem em smoking branco. A repetição solitária de Mi6 transforma vaidade em pedido de desculpas público, entre tutus negros e uma mesa de banquete.",
    trackLabel: "Runaway · 09:08",
    audioMode: 0,
  },
  {
    id: "dark-fantasy",
    index: 1,
    numeral: "II",
    shortLabel: "II · DARK FANTASY",
    title: "DARK FANTASY",
    subtitle: "A Queda do Céu",
    quote: "Can we get much higher?",
    curatorialNote:
      "No exílio vulcânico do Havaí, o disco nasce como uma fábula de queda e renascimento. A fênix rasga a névoa carmesim antes que o mundo decida se ela é anjo ou presságio.",
    trackLabel: "Dark Fantasy · 04:42",
    audioMode: 1,
  },
  {
    id: "power",
    index: 2,
    numeral: "III",
    shortLabel: "III · POWER",
    title: "POWER",
    subtitle: "O Afresco Vivo",
    quote: "No one man should have all that power.",
    curatorialNote:
      "Inspirado na tapeçaria barroca de Marco Brambilla: mármore, ouro maciço e a Espada de Dâmocles suspensa acima do trono. Cada movimento do olhar altera o tempo do império.",
    trackLabel: "POWER · 04:52",
    audioMode: 2,
  },
  {
    id: "devil",
    index: 3,
    numeral: "IV",
    shortLabel: "IV · DEVIL",
    title: "DEVIL IN A NEW DRESS",
    subtitle: "O Banquete & A Parede de Pinturas",
    quote: "We love Jesus, but she done learned a lot from Satan.",
    curatorialNote:
      "Cinco telas em penumbra sob luz de velas. A opulência revela suas rachaduras enquanto a guitarra de Mike Dean ergue o salão em ouro líquido.",
    trackLabel: "Devil In A New Dress · 05:53",
    audioMode: 3,
  },
  {
    id: "lost",
    index: 4,
    numeral: "V",
    shortLabel: "V · LOST",
    title: "LOST IN THE WORLD",
    subtitle: "Ruptura P&B & A Fênix em Chamas",
    quote: "I'm up in the woods, I'm down on my mind.",
    curatorialNote:
      "O veludo carmesim se apaga. Resta apenas arquitetura monocromática, percussão tribal e o último clarão laranja-ouro da fênix subindo contra o céu.",
    trackLabel: "Lost In The World · 04:19",
    audioMode: 4,
  },
  {
    id: "coda",
    index: 5,
    numeral: "VI",
    shortLabel: "CODA",
    title: "CODA",
    subtitle: "O Vocoder Final & O MPC",
    quote: "My Beautiful Dark Twisted Fantasy — 2010.",
    curatorialNote:
      "O círculo se fecha no outro distorcido de Runaway. Quatro pads silenciosos esperam para recompôr o vocabulário sonoro da obra.",
    trackLabel: "Runaway (Outro) · 06:15",
    audioMode: "coda",
  },
];

export const MUSEUM_ARTWORKS: readonly MuseumArtwork[] = [
  {
    id: "cover-official",
    plateNumber: "PRANCHA I",
    src: "/artwork/01-cover-official.jpg",
    title: "A Pintura Censurada (Capa Oficial)",
    year: "2010",
    medium: "Óleo digitalizado sob censura em mosaico, moldura dourada",
    aspect: "square",
    curatorialNote:
      "O paradoxo central de MBDTF: uma obra que nasce simultaneamente exposta e interditada, transformando o pixel de censura em emblema de luxo e escândalo.",
  },
  {
    id: "fresco-crown",
    plateNumber: "PRANCHA II",
    src: "/artwork/02-fresco-crown.jpg",
    title: "Coroa e Espada de Dâmocles",
    year: "2010",
    medium: "Estudo de quadro em movimento, óleo e luz chiaroscuro",
    aspect: "square",
    curatorialNote:
      "A simetria religiosa de Brambilla coloca o ícone pop no centro de um juízo final contemporâneo, onde a glória e a ameaça dividem o mesmo eixo vertical.",
  },
  {
    id: "ballerinas-study",
    plateNumber: "PRANCHA III",
    src: "/artwork/03-ballerinas-study.jpg",
    title: "Estudo das Bailarinas em Tutu Negro",
    year: "2010",
    medium: "Estampa cinematográfica 4:5, tratamento pictórico",
    aspect: "portrait",
    curatorialNote:
      "Coreografia de graça severa e confissão imperfeita. O branco do piano e do smoking corta o cinza do galpão enquanto o coro de bailarinas orbita o erro.",
  },
  {
    id: "phoenix-banquet",
    plateNumber: "PRANCHA IV",
    src: "/artwork/04-phoenix-banquet.jpg",
    title: "O Banquete da Fênix",
    year: "2010",
    medium: "Estudo de cena noturna, óleo quente sobre tela",
    aspect: "square",
    curatorialNote:
      "A excessividade do banquete se volta contra os próprios convidados. Entre velas, plumas e porcelana, o apetite pela fama revela seu traço grotesco.",
  },
  {
    id: "crimson-forest",
    plateNumber: "PRANCHA V",
    src: "/artwork/05-crimson-forest.jpg",
    title: "Fuga na Floresta Carmesim",
    year: "2010",
    medium: "Estampa atmosférica 4:5, névoa e pigmento rubi",
    aspect: "portrait",
    curatorialNote:
      "O instante do exílio e da fuga antes do impacto do meteoro. Um vulto solitário atravessa o crepúsculo em busca de um silêncio que o palco não concede.",
  },
];
