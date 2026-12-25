# My Beautiful Dark Twisted Fantasy — Editorial Crimson & 6 Visceral GLSL Works

Experiência audiovisual editorial em **Next.js + Tailwind CSS v4 + Three.js puro + WebGL/GLSL** (`100vw × 100vh`) inspirada em *My Beautiful Dark Twisted Fantasy* (Kanye West, 2010), construída com direção de arte suíça DONDA (**Archivo** + **Inter**), paleta carmesim fosco (`#8F0B14`) com grão analógico de impressão, cursor nativo do sistema, sample real da nota `E6` com reverb de sala de concerto (`3.4s`) e **6 obras WebGL interativas + Outro cinematográfico**.

## Jornada
1. **Prólogo — Pôster de Exposição Suíço (`BaroqueReliquaryPrologue.tsx`):** carmesim fosco `#8F0B14` com `FANTASY` monumental em baixo-relevo, faixa arquitetônica superior (`ROC-A-FELLA / DEF JAM` · `HONOLULU SESSIONS · 2010` · `NOTA E6 · 1318.51 HZ`), capa oficial da censura (`00-cover-official.jpg`) com tilt físico 3D (`±4.5°`), osciloscópio em tempo real ligado à onda da nota `E6` (`00-runaway-note.mp3` + `ConvolverNode` estéreo de `3.4s`) e abertura gatefold no 4º toque.
2. **Índice Editorial em 12 Colunas (`EditorialTrackIndex.tsx`):** encarte vivo `38% / 62%` separado por hairlines `1px` com capa oficial única, dossiê dinâmico dos liner notes reais de 2010 (duração, produção, sample e notas), medidor FFT minimalista de 24 micro-barras, palco de vídeo fullscreen no hover com preview abafado (`low-pass`) e cortina física de transição (`EditorialShutter.tsx`).
3. **6 Obras Interativas em GPU (`InteractiveTrackCanvas.tsx`):** clique direito bloqueado, cursor nativo e shaders limpos:
   - `01 · RUNAWAY` *(feat. Pusha T)* — dupla exposição 35mm persistente (`~0.984`) com bordas fBM orgânicas; segurar o clique mergulha em zoom hipnótico, ondas verticais de calor e banho carmesim sincronizado ao filtro analógico.
   - `02 · DARK FANTASY` — ascensão contínua no scroll (zero buraco preto) + tipografia-janela única `CAN WE GET MUCH HIGHER?` em `24.8s` sobre o vídeo atenuado.
   - `03 · POWER` — escultura de tempo 2.5D (`0.18x` à esquerda até `2.25x` à direita), feixe chiaroscuro de museu seguindo o cursor e onda de lente gravitacional vítrea no clique.
   - `04 · ALL OF THE LIGHTS` — emenda real **`Interlude (6.2s) → metais`** + créditos *Enter the Void* sincronizados estritamente de `6.2s` a `15.6s`, prisma de vidro anamórfico vertical e troca suave (`~0.6s`) entre 3 atmosferas de luz no clique.
   - `05 · DEVIL IN A NEW DRESS` *(feat. Rick Ross)* — advecção espessa de tinta a óleo persistente (`~0.988`) revelando os fogos noturnos com reflexo especular de luz de vela/folha de ouro nas cristas da pincelada durante o solo de Mike Dean.
   - `06 · LOST IN THE WORLD` *(feat. Bon Iver)* — queima física orgânica de película P&B revelando a fênix noturna em chamas (`OUTRO →`).
4. **Outro Cinematográfico (`RunawayVocoderOutro.tsx`):** arquivo dedicado do vocoder distorcido (`07-runaway-outro.mp3` a partir de `0.0s`) sobre a fênix em `0.65x` por `16s` (com `Pular`), dissolvendo suavemente em `#090808` com a capa oficial nítida.

## Scripts de Mídia & Áudio (`.mp3` fora do Git)
```powershell
powershell -ExecutionPolicy Bypass -File scripts/prepare-v3-media.ps1
powershell -ExecutionPolicy Bypass -File scripts/fix-v4-media.ps1
powershell -ExecutionPolicy Bypass -File scripts/prepare-v3-audio.ps1
powershell -ExecutionPolicy Bypass -File scripts/fix-outro-audio.ps1
```

## Desenvolvimento
```powershell
npm install
npm run dev
```
