import type { Volumes } from './audio';
export interface Settings { vol: Volumes; text: number; contrast: boolean; still: boolean; flash: boolean; tutorial: boolean; chance: boolean; punt: boolean; quality: 'alta' | 'media' | 'bassa'; speed: number }
const K = 'vdn-rpg.impostazioni';
export const defaults = (): Settings => ({ vol: { master: 0.9, music: 0.55, sfx: 0.8, voice: 0.8 }, text: 1, contrast: false, still: matchMedia('(prefers-reduced-motion: reduce)').matches, flash: true, tutorial: true, chance: true, punt: true, quality: 'alta', speed: 1 });
export function loadSettings(): Settings { try { const s = JSON.parse(localStorage.getItem(K) ?? '{}'); const d = defaults(); return { ...d, ...s, vol: { ...d.vol, ...s.vol } }; } catch { return defaults(); } }
export function saveSettings(s: Settings) { try { localStorage.setItem(K, JSON.stringify(s)); } catch { /* spazio esaurito: restano valide per questa seduta */ } }
