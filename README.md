# My Beautiful Dark Twisted Fantasy — v3 (3D Portal Hall & 6 Interactive GLSL Shaders)

Experiência espacial em **Three.js puro + WebGL/GLSL** (`100vw × 100vh`) inspirada em *My Beautiful Dark Twisted Fantasy* (Kanye West, 2010), com tipografia editorial (**Bodoni Moda** + **Inter**), **zero player de música / zero cards**, sample real da nota `E6` de *Runaway* e **6 shaders interativos**.

## Jornada
1. **O Relicário Barroco 3D (`BaroqueReliquaryPrologue.tsx`):** moldura barroca dourada flutuando em fumaça carmesim com brasas e carregamento vivo (`0% → 100%`) piscando as pinturas oficiais. Trava na capa oficial nítida (`00-cover-official.jpg`). Quatro toques reais em `00-runaway-note.mp3` (clique ou `Espaço`/`E`) mergulham a câmera através da moldura.
2. **O Salão 3D de Portais (`PortalHall3D.tsx`):** 6 portais em arco côncavo com navegação inercial (`wheel`, arrasto ou `←`/`→`), **eco abafado espacial (`~580 Hz` low-pass)** do portal em foco e mergulho em *film burn* ao clicar.
3. **6 Experiências GPU Interativas (`InteractiveTrackCanvas.tsx`):**
   - `01 · RUNAWAY` *(feat. Pusha T)* — dupla exposição dourada (bailarinas + MPC) + segurar o clique derrete em ouro líquido com abafamento analógico.
   - `02 · DARK FANTASY` — ascensão vertical em camadas (floresta → meteoro → céu) + tipografia-janela *"CAN WE GET MUCH HIGHER?"* no `dropSec`.
   - `03 · POWER` — escultura de tempo 2.5D no plano contínuo do afresco de Marco Brambilla + choque dourado ao clicar.
   - `04 · ALL OF THE LIGHTS` — emenda real **`Interlude (6.2s) → explosão dos metais`** + prisma cromático refrativo e frases cinéticas.
   - `05 · DEVIL IN A NEW DRESS` *(feat. Rick Ross)* — tinta a óleo molhada persistente revelando fogos e pintura; o solo acende veios de ouro líquido.
   - `06 · LOST IN THE WORLD` *(feat. Bon Iver)* — queima interativa de película P&B revelando a fênix noturna em chamas (`Seguir ao Outro →`).
4. **Outro Cinematográfico (`RunawayVocoderOutro.tsx`):** vocoder final (`370s`) de *Runaway* sobre fogo desacelerado dissolvendo em `#000000` com contraste impecável e a capa oficial nítida.

## Soberania das Obras Oficiais (`public/artwork/`)
O script `scripts/prepare-v3-media.ps1` **nunca sobrescreve** arquivos já colocados manualmente (> 10 KB):
- `00-cover-official.jpg` (capa oficial vermelha `1200×1200`)
- `01-ballerina.jpg` (Runaway)
- `02-phoenix.jpg` (Dark Fantasy)
- `03-crown-sword.jpg` (POWER)
- `04-distorted-face.jpg` (All of the Lights)
- `05-priest.jpg` (Devil in a New Dress)
- `06-litw-frame.jpg` (frame arquitetônico P&B gerado de `06a-litw-bw.mp4`)

## Scripts de Mídia & Áudio (`.mp3` fora do Git)
```powershell
powershell -ExecutionPolicy Bypass -File scripts/prepare-v3-media.ps1
powershell -ExecutionPolicy Bypass -File scripts/prepare-v3-audio.ps1
```

## Desenvolvimento
```powershell
npm install
npm run dev
```
