# My Beautiful Dark Twisted Fantasy — Visual Album Cinema

Experiência cinematográfica em tela cheia (`100vw × 100vh`) inspirada em *My Beautiful Dark Twisted Fantasy* (Kanye West, 2010), com tipografia editorial (**Bodoni Moda** + **Inter**), sample real da nota `E6` de *Runaway*, motor de áudio de faixa única com cancelamento por token e montagem visual double-buffered sincronizada.

## Estrutura
- **Prólogo:** capa oficial nítida (`1200×1200`) + título original + 4 toques reais na nota `E6` (`public/audio/00-runaway-note.mp3`, extraída de `01-runaway.mp3`) ou tecla `Espaço`/`E`.
- **01 · RUNAWAY** *(feat. Pusha T)* — montagem em tela cheia com hold-to-muffle em câmera lenta e filtro analógico.
- **02 · DARK FANTASY** — prelúdio em névoa carmesim explodindo no refrão *"Can we get much higher?"*.
- **03 · POWER** — afresco de Marco Brambilla em tela cheia com paralaxe de câmera e pulso dourado.
- **04 · DEVIL IN A NEW DRESS** *(feat. Rick Ross)* — entrada direta no solo de guitarra de Mike Dean (`170s`).
- **05 · LOST IN THE WORLD** *(feat. Bon Iver)* — prelúdio acapella em preto absoluto cortando seco para P&B de alto contraste + fênix em chamas.
- **OUTRO · RUNAWAY** — vocoder final (`370s`) em câmera lenta com fechamento na capa oficial.

## Scripts de Mídia (`.mp3` fora do Git)
```powershell
powershell -ExecutionPolicy Bypass -File scripts/fetch-media.ps1
powershell -ExecutionPolicy Bypass -File scripts/fetch-audio.ps1
powershell -ExecutionPolicy Bypass -File scripts/prepare-v2-assets.ps1
```

## Controles
- `←` / `→`, `scroll` ou teclas `1`–`6`: alternar capítulos.
- `M`: silenciar / ativar som.
- `Modo Filme: ON/OFF`: avanço contínuo automático entre os atos (~3 min).
- Auto-hide: controles e cursor somem após `2.8s` de inatividade.

## Desenvolvimento
```powershell
npm install
npm run dev
```
