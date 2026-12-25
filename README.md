# My Beautiful Dark Twisted Fantasy — v4 (Editorial Crimson & 6 Interactive GLSL Works)

Experiência audiovisual editorial em **Next.js + Tailwind CSS v4 + Three.js puro + WebGL/GLSL** (`100vw × 100vh`) inspirada em *My Beautiful Dark Twisted Fantasy* (Kanye West, 2010), construída com estética suíça DONDA (**Archivo** + **Inter**), paleta carmesim fosco oficial (`#8F0B14`), cursor nativo do sistema, sample real da nota `E6` de *Runaway* e **6 obras interativas em tela cheia + Outro cinematográfico**.

## Jornada
1. **Prólogo Editorial Vermelho (`BaroqueReliquaryPrologue.tsx`):** fundo carmesim fosco `#8F0B14` com a **capa oficial única da censura** (`00-cover-official.jpg`) nítida e pulso tátil ao tocar a nota real `E6` (`00-runaway-note.mp3`) quatro vezes (clique ou `Espaço`/`E`).
2. **Índice Editorial Vermelho (`EditorialTrackIndex.tsx`):** layout assimétrico de revista com a capa oficial única à esquerda e a lista tipográfica monumental `01–07` à direita. O hover exibe o vídeo limpo da faixa em tela cheia ao fundo com eco abafado (`low-pass`) sem sobreposição de áudio.
3. **6 Obras Interativas em GPU (`InteractiveTrackCanvas.tsx`):** clique direito bloqueado, cursor nativo e shaders limpos sem RGB split exagerado:
   - `01 · RUNAWAY` *(feat. Pusha T)* — dupla exposição 35mm (bailarinas + Kanye no palco/MPC); segurar o clique mergulha em onda líquida carmesim com filtro analógico.
   - `02 · DARK FANTASY` — ascensão contínua via scroll entre floresta e estrada noturna (zero buraco preto) + tipografia-janela `CAN WE GET MUCH HIGHER?` em `Archivo` ExtraBold no `dropSec` e ao clicar.
   - `03 · POWER` — escultura de tempo 2.5D sobre o afresco de Marco Brambilla (mouse X controla `0.2x–2.2x` de velocidade) + refração vítrea ao clicar.
   - `04 · ALL OF THE LIGHTS` — emenda real **`Interlude (6.2s) → explosão dos metais`** + foco refrativo limpo e tipografia cinética monumental *Enter the Void*.
   - `05 · DEVIL IN A NEW DRESS` *(feat. Rick Ross)* — fluido de tinta a óleo escuro misturando salão noturno à luz de velas e fogos; solo de guitarra acende leve brilho âmbar.
   - `06 · LOST IN THE WORLD` *(feat. Bon Iver)* — queima interativa de película P&B revelando a fênix noturna em chamas com tone-mapping controlado e transição limpa `OUTRO →`.
4. **Outro Cinematográfico (`RunawayVocoderOutro.tsx`):** vocoder distorcido real de *Runaway* (`382.0s` / `6:22`) sobre a fênix em câmera lenta (`0.6x`) por 15s (com botão `Pular`), dissolvendo suavemente em `#090808` com a capa oficial nítida.

## Scripts de Mídia & Áudio (`.mp3` fora do Git)
```powershell
powershell -ExecutionPolicy Bypass -File scripts/prepare-v3-media.ps1
powershell -ExecutionPolicy Bypass -File scripts/fix-v4-media.ps1
powershell -ExecutionPolicy Bypass -File scripts/prepare-v3-audio.ps1
```

## Desenvolvimento
```powershell
npm install
npm run dev
```
