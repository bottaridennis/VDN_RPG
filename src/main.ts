import '@fontsource/cormorant-garamond/latin-600.css'; import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/alegreya/latin-400.css'; import '@fontsource/alegreya/latin-400-italic.css'; import '@fontsource/alegreya/latin-700.css';
import '@fontsource/alegreya-sans/latin-400.css'; import '@fontsource/alegreya-sans/latin-700.css';
import './ui/style.css';
import { Game } from './game/game';
import { loadArt } from './render/arte';
import { bindArt } from './render/surface';
import { loadSettings } from './game/settings';
const fail = (m: string) => { const d = document.createElement('div'); d.className = 'fatal'; d.textContent = m; document.body.append(d); };
const wait = document.createElement('div'); wait.className = 'attesa'; wait.setAttribute('role', 'status'); wait.textContent = 'Si accendono le lanterne…'; document.body.append(wait);
/** Prima texture e modelli, poi il gioco: niente oggetti che compaiono a scatti. */
(async () => {
  try {
    if (!document.createElement('canvas').getContext('webgl2')) throw new Error('WebGL 2 assente'); const q = loadSettings().quality; await loadArt(q === 'bassa' ? 256 : 512, q === 'alta' ? 8 : q === 'media' ? 4 : 1); bindArt();
    const g = new Game(document.getElementById('scena') as HTMLCanvasElement); if (new URLSearchParams(location.search).has('collaudo')) (window as unknown as { gioco: Game }).gioco = g;
  } catch (e) { console.error(e); fail('Il gioco richiede WebGL 2. Aggiorna il browser o attiva l’accelerazione grafica, poi ricarica la pagina.'); } finally { wait.remove(); }
})();
