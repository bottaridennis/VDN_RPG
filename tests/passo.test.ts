import { expect, test } from 'vitest';
import * as THREE from 'three';
import { Gait } from '../src/render/motion';

type Foot = { x: number; z: number; h: number; pitch: number; yaw: number };
const still = (x: number): Foot => ({ x, z: 0, h: 0, pitch: 0, yaw: 0 });
/** Ciclo schematico: il piede va da davanti a dietro in appoggio, torna avanti sollevato in volo. */
const cycle = (p: number, d: number, x: number): Foot => p < d ? { x, z: 0.35 - 0.7 * p / d, h: 0, pitch: 0, yaw: 0 } : { x, z: -0.35 + 0.7 * (p - d) / (1 - d), h: 0.12 * Math.sin(Math.PI * (p - d) / (1 - d)), pitch: 0, yaw: 0 };

/** Percorre un copione di [secondi, vx, vz] e riferisce quanto si spostano i piedi fra un fotogramma e l’altro. */
function walk(script: [number, number, number][], hz: number) {
  const g = new Gait(), at = new THREE.Vector3(20, 0, 30), rest = { L: still(0.1), R: still(-0.1) }, dt = 1 / hz; let yaw = 0, leap = 0, away = 0, slip = 0, flips = 0, was = false;
  g.snap(at, yaw, rest as never, 1);
  for (const [sec, vx, vz] of script) for (let i = 0; i < sec * hz; i++) {
    const before = { L: g.L.p.clone(), R: g.R.p.clone() }, planted = { L: g.L.s < 0 && g.L.fix < 0, R: g.R.s < 0 && g.R.fix < 0 };
    at.x += vx * dt; at.z += vz * dt; if (vx || vz) yaw += Math.atan2(Math.sin(Math.atan2(vx, vz) - yaw), Math.cos(Math.atan2(vx, vz) - yaw)) * Math.min(1, dt * 10);
    g.advance(dt, at, 1, 1); if (g.moving !== was) { flips++; was = g.moving; } const d = g.duty = Math.max(0.22, Math.min(0.66, 0.7 / g.len));
    g.place(dt, at, yaw, rest as never, { L: cycle(g.phase, d, 0.1), R: cycle((g.phase + 0.5) % 1, d, -0.1) } as never, { L: [0, d], R: [0.5, d] }, 1, 1, false);
    for (const s of ['L', 'R'] as const) { const m = Math.hypot(g[s].p.x - before[s].x, g[s].p.z - before[s].z); leap = Math.max(leap, m / dt); away = Math.max(away, Math.hypot(g[s].p.x - at.x, g[s].p.z - at.z)); if (planted[s] && g[s].s < 0 && g[s].fix < 0) slip = Math.max(slip, m); }
  }
  return { leap, away, slip, flips };
}

test('partenze, arresti e svolte non fanno schizzare i piedi', () => {
  for (const hz of [30, 60, 144]) for (const stop of [0.31, 0.38, 0.44, 0.5, 0.57, 0.63]) {
    const r = walk([[0.2, 0, 0], [stop, 0, 3.5], [0.07, 0, 0], [stop, 3.5, 0], [0.3, 0, 0], [0.9, 0, -3.5], [0.5, 3.5, 0], [0.4, 0, 0]], hz);
    expect(r.away, `${hz} Hz, arresto a ${stop}`).toBeLessThan(0.95); expect(r.leap).toBeLessThan(22); expect(r.slip).toBeLessThan(1e-6);
  }
});

test('a velocità costante il passo non si interrompe, neppure con fotogrammi brevi', () => {
  for (const hz of [30, 60, 144, 240]) for (const v of [0.8, 1.4, 3.5, 5.2]) expect(walk([[3, 0, v]], hz).flips, `${v} m/s a ${hz} Hz`).toBe(1);
});
