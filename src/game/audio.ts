/** Musica originale del romanzo (file) + effetti e ambienti sintetizzati sul momento. */
import { ASSETS } from '../ui/dom';
export interface Volumes { master: number; music: number; sfx: number; voice: number }
const TRACKS: Record<string, string> = { 'tema-principale': 'tema-principale.mp3', 'capitolo-01': 'capitolo-01.mp3', 'capitolo-02': 'capitolo-02.mp3', 'capitolo-03': 'capitolo-03.mp3', 'capitolo-04': 'capitolo-04.mp3', 'capitolo-05': 'capitolo-05.mp3', 'capitolo-06': 'capitolo-06.mp3', 'capitolo-07': 'capitolo-07.mp3', 'capitolo-08': 'capitolo-08.mp3', 'capitolo-09': 'capitolo-09.mp3', 'capitolo-10': 'capitolo-10.mp3', 'capitolo-11': 'capitolo-11.mp3', 'capitolo-12': 'capitolo-12.mp3' };
export class Sound {
  v: Volumes = { master: 0.9, music: 0.55, sfx: 0.8, voice: 0.8 }; private ctx?: AudioContext; private out?: GainNode; private amb?: GainNode; private ambNodes: AudioScheduledSourceNode[] = []; private timers: number[] = []; private noiseBuf?: AudioBuffer;
  private els = new Map<string, { el: HTMLAudioElement; k: number; to: number }>(); private track = ''; private kinds: string[] = []; private last = performance.now(); duck = 1; failed = false;
  constructor() { setInterval(() => this.tick(), 60); document.addEventListener('visibilitychange', () => { for (const t of this.els.values()) if (document.hidden) t.el.pause(); else if (t.to > 0) void t.el.play().catch(() => {}); if (document.hidden) void this.ctx?.suspend(); else void this.ctx?.resume(); }); }
  /** I browser concedono l'audio solo dopo un gesto della persona. */
  unlock() { if (!this.ctx) { try { this.ctx = new AudioContext(); this.out = this.ctx.createGain(); this.out.connect(this.ctx.destination); this.amb = this.ctx.createGain(); this.amb.connect(this.out); const n = this.ctx.sampleRate * 3, b = this.noiseBuf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.ambience(this.kinds); } catch { this.failed = true; } } void this.ctx?.resume(); if (this.track) this.music(this.track); }
  set(v: Volumes) { this.v = v; this.tick(); }
  music(id: string) {
    this.track = id; if (!TRACKS[id]) return; for (const [k, t] of this.els) t.to = k === id ? 1 : 0;
    if (!this.els.has(id)) { const el = new Audio(`${ASSETS}/music/${TRACKS[id]}`); el.loop = true; el.volume = 0; el.preload = 'auto'; this.els.set(id, { el, k: 0, to: 1 }); }
    const t = this.els.get(id)!; if (t.el.paused) void t.el.play().catch(() => {});
  }
  private tick() { const now = performance.now(), dt = Math.min(0.3, (now - this.last) / 1000); this.last = now; for (const t of this.els.values()) { t.k += Math.sign(t.to - t.k) * Math.min(Math.abs(t.to - t.k), dt / 2.4); t.el.volume = Math.max(0, Math.min(1, t.k * this.v.music * this.v.master * this.duck)); if (t.k <= 0 && t.to === 0 && !t.el.paused) t.el.pause(); } if (this.out) this.out.gain.value = this.v.sfx * this.v.master; }
  private noise(type: BiquadFilterType, f: number, q: number, g: number, lfo?: [number, number]) { const c = this.ctx!, s = c.createBufferSource(); s.buffer = this.noiseBuf!; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const a = c.createGain(); a.gain.value = g; s.connect(b).connect(a).connect(this.amb!); s.start(0, Math.random() * 2); this.ambNodes.push(s); if (lfo) { const o = c.createOscillator(), k = c.createGain(); o.frequency.value = lfo[0]; k.gain.value = lfo[1]; o.connect(k).connect(b.frequency); o.start(); this.ambNodes.push(o); } }
  private drone(f: number, g: number) { const c = this.ctx!, a = c.createGain(); a.gain.value = g; for (const d of [0, 0.7, -0.5]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f + d; o.connect(a); o.start(); this.ambNodes.push(o); } a.connect(this.amb!); }
  private every(a: number, b: number, f: () => void) { const go = () => { const id = window.setTimeout(() => { f(); go(); }, (a + Math.random() * (b - a)) * 1000); this.timers.push(id); if (this.timers.length > 60) this.timers.splice(0, 30); }; go(); }
  ambience(ks: string[]) {
    this.kinds = ks; for (const t of this.timers) clearTimeout(t); this.timers = []; for (const n of this.ambNodes) try { n.stop(); } catch { /* già fermo */ } this.ambNodes = []; if (!this.ctx) return;
    for (const k of ks) switch (k) {
      case 'vento': this.noise('bandpass', 420, 0.7, 0.1, [0.11, 190]); this.noise('bandpass', 900, 3, 0.02, [0.07, 350]); break;
      case 'valle': this.every(6, 16, () => this.tone(1800 + Math.random() * 900, 0.13, 0.018, 'sine', 500)); break;
      case 'profondo': this.drone(43, 0.05); this.noise('lowpass', 150, 0.5, 0.11, [0.05, 50]); this.every(5, 14, () => this.play('goccia')); break;
      case 'abisso': this.noise('bandpass', 210, 2, 0.05, [0.04, 90]); break;
      case 'battito': this.every(4.2, 4.2, () => this.heart()); break;
      case 'pioggia': this.noise('highpass', 1700, 0.3, 0.075); this.noise('bandpass', 620, 0.6, 0.05); break;
      case 'tuono': this.every(12, 26, () => this.play('tuono')); break;
      case 'candele': this.noise('highpass', 5200, 0.4, 0.007); this.drone(98, 0.012); break;
      case 'fiume': this.noise('lowpass', 700, 0.4, 0.05, [0.13, 160]); this.noise('bandpass', 1500, 0.8, 0.018, [0.3, 400]); break;
      case 'silenzio': this.drone(58, 0.022); break;
      case 'campane': this.every(9, 20, () => this.bell(330, 0.035)); break;
      case 'pozzo': this.noise('bandpass', 320, 5, 0.05, [0.09, 120]); this.every(13, 26, () => this.bell(110 + Math.random() * 40, 0.03)); break;
    }
  }
  private tone(f: number, d: number, g: number, type: OscillatorType = 'sine', slide = 0, at = 0) { const c = this.ctx; if (!c) return; const o = c.createOscillator(), a = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a).connect(this.out!); o.start(t); o.stop(t + d + 0.05); }
  private hiss(f: number, d: number, g: number, q = 1, type: BiquadFilterType = 'bandpass', at = 0, to = 0) { const c = this.ctx; if (!c) return; const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(), t = c.currentTime + at; s.buffer = this.noiseBuf!; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(a).connect(this.out!); s.start(t, Math.random() * 2, d + 0.05); }
  private bell(f: number, g: number) { for (const [m, k, d] of [[1, 1, 4.5], [2.01, 0.6, 3.2], [2.74, 0.42, 2.4], [5.4, 0.2, 1.2], [0.5, 0.5, 5.5]]) this.tone(f * m, d, g * k); }
  private heart() { for (const [t, l] of [[0, 1], [0.95, 1], [1.9, 1], [2.75, 0.5]]) { this.tone(52, 0.34 * l + 0.1, 0.24, 'sine', -18, t); this.tone(44, 0.22 * l + 0.1, 0.15, 'sine', -12, t + 0.17); } }
  play(k: string) {
    if (!this.ctx) return; const r = Math.random();
    switch (k) {
      case 'passo_pietra': this.hiss(900 + r * 500, 0.07, 0.07, 1.4); this.tone(95 + r * 20, 0.06, 0.045); break; case 'passo_erba': this.hiss(2600 + r * 900, 0.1, 0.038, 0.8); break; case 'passo_fango': this.hiss(500 + r * 200, 0.13, 0.085, 0.8); break; case 'passo_legno': this.tone(150 + r * 30, 0.08, 0.1, 'triangle', -50); this.hiss(700, 0.04, 0.04); break;
      case 'ui': this.tone(620, 0.05, 0.035, 'triangle'); break; case 'conferma': this.tone(440, 0.12, 0.05, 'triangle'); this.tone(660, 0.18, 0.035, 'triangle', 0, 0.05); break; case 'pagina': this.hiss(3400, 0.17, 0.05, 0.7, 'bandpass', 0, 1500); break;
      case 'dado': for (let i = 0; i < 6; i++) this.hiss(2300 + Math.random() * 1500, 0.035, 0.1, 3, 'bandpass', i * 0.075 + Math.random() * 0.03); break; case 'successo': this.bell(523, 0.05); this.tone(784, 0.9, 0.035, 'sine', 0, 0.12); break; case 'fallimento': this.tone(196, 0.7, 0.09, 'triangle', -60); this.tone(147, 0.9, 0.06, 'sine', -30, 0.1); break;
      case 'fendente': this.hiss(1500, 0.2, 0.17, 1.1, 'bandpass', 0, 4600); break; case 'colpo': this.hiss(420, 0.15, 0.34, 0.8); this.tone(120, 0.16, 0.24, 'square', -70); this.tone(2400, 0.2, 0.03, 'triangle', -900); break; case 'critico': this.play('colpo'); this.bell(392, 0.07); break; case 'mancato': this.hiss(2300, 0.17, 0.08, 1, 'bandpass', 0, 5200); break; case 'ferita': this.hiss(300, 0.2, 0.22, 0.7); this.tone(140, 0.22, 0.13, 'sawtooth', -80); break;
      case 'magia': for (let i = 0; i < 5; i++) this.tone(520 * 1.25 ** i, 0.5, 0.032, 'sine', 90, i * 0.06); this.hiss(4200, 0.5, 0.025, 2, 'bandpass', 0, 7600); break; case 'cura': for (let i = 0; i < 4; i++) this.tone([392, 494, 587, 784][i], 0.7, 0.038, 'sine', 0, i * 0.09); break; case 'oscuro': this.tone(110, 0.9, 0.1, 'sawtooth', -60); this.hiss(400, 0.7, 0.09, 3, 'bandpass', 0, 120); break;
      case 'caduta': this.tone(85, 0.4, 0.28, 'sine', -45); this.hiss(260, 0.3, 0.24, 0.7); break; case 'goccia': this.tone(1100 + r * 700, 0.11, 0.022, 'sine', 700); break; case 'campana': this.bell(196, 0.11); break; case 'tuono': this.hiss(160, 2.6, 0.45, 0.5, 'lowpass', 0, 55); this.hiss(700, 0.5, 0.09, 0.5); break; case 'catena': for (let i = 0; i < 7; i++) this.tone(1500 + Math.random() * 1500, 0.09, 0.028, 'square', -300, i * 0.055); break; case 'fischio': this.tone(1568, 0.3, 0.06); this.tone(1175, 0.45, 0.06, 'sine', 0, 0.36); break; case 'crollo': this.hiss(200, 1.7, 0.5, 0.5, 'lowpass', 0, 60); for (let i = 0; i < 8; i++) this.hiss(500 + r * 500, 0.1, 0.13, 1, 'bandpass', i * 0.13); break; case 'cuore': this.heart(); break; case 'turno': this.tone(330, 0.16, 0.045, 'triangle'); this.tone(494, 0.24, 0.038, 'triangle', 0, 0.09); break;
      default: this.tone(500, 0.06, 0.03);
    }
  }
}
