// Second bestiary and the scenery of the four further maps. +z is forward, y=0 is the waterline.
import * as THREE from 'three';
import { Sculpt, lin } from './sculpt.js';

const S = () => new Sculpt();
const { sin, cos, PI, abs, sqrt, pow, hypot } = Math, TAU = PI * 2;
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t)));
const set = (o, c, k = 1) => { for (let i = 0; i < 3; i++) o[i] += (c[i] - o[i]) * k; };
let seed = 1; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rr = (a, b) => a + (b - a) * R();
const eyes = (s, x, y, z, r, c, e = 3) => { for (const q of [-1, 1]) s.ball(q * x, y, z, r, { c, e, seg: 7, rings: 5 }); };

// ------------------------------------------------------------------ common foes
export function eel() {
  const s = S(), b = '#1d3a52';
  s.ell(0, 0.42, 0.95, 0.2, 0.17, 0.32, { c: b, k: 0.05 });
  s.cap(0, 0.42, 0.8, 0, 0.26, 0.1, 0.19, 0.2, { c: b, k: 0.1, l: [0, 0, 0.1] });
  s.cap(0, 0.26, 0.1, 0, 0.14, -0.7, 0.2, 0.16, { c: b, k: 0.1, l: [0, 0, 0.24] });
  s.cap(0, 0.14, -0.7, 0, 0.1, -1.6, 0.16, 0.03, { c: b, k: 0.1, l: [0, 0, 0.4] });
  s.ell(0, 0.36, 1.22, 0.15, 0.03, 0.2, { c: '#200810', k: 0.03, sub: true });
  s.net([-0.35, -0.15, -1.75], [0.35, 0.7, 1.4], 0.062, (x, y, z, nx, ny, nz, o) => { if (ny < -0.2 || y < 0.12) set(o, lin('#8fb0a8'), 0.6); if (abs(nx) > 0.7 && sin(z * 11) > 0.72) { set(o, lin('#6ff0ff')); o[3] = 1.7; } });
  eyes(s, 0.13, 0.52, 1.08, 0.045, '#fff08a', 4);
  const A = lin('#2a6a8a'), B = lin('#8af4ff');
  s.patch((u, v) => { const z = 0.75 - u * 2.35; return [0, 0.55 - u * 0.42 + v * 0.24 * sin(PI * Math.min(1, u * 1.15)), z]; }, 14, 2, (u, v) => ({ c: mixc(A, B, v), e: v * 0.7, l: [0, 0, 0.08 + u * 0.32] }));
  return s.geo();
}
export function bloat() {
  const s = S();
  s.ell(0, 0.55, 0, 0.56, 0.52, 0.58, { c: '#c8903a', k: 0.05 }); s.ell(0, 0.36, 0.08, 0.5, 0.36, 0.5, { c: '#f4e2b4', k: 0.15 });
  s.ell(0, 0.5, 0.56, 0.15, 0.1, 0.09, { c: '#8a4a34', k: 0.05 }); s.ell(0, 0.5, 0.66, 0.08, 0.035, 0.08, { c: '#1a0808', k: 0.02, sub: true });
  s.cap(0, 0.55, -0.5, 0, 0.6, -0.85, 0.14, 0.04, { c: '#c8903a', k: 0.1, l: [0, 0, 0.1] });
  s.net([-0.7, -0.1, -1], [0.7, 1.2, 0.8], 0.068, (x, y, z, nx, ny, nz, o) => { if (y > 0.5 && sin(x * 13) * sin(z * 11 + y * 5) > 0.35) { set(o, lin('#6a2a18')); } });
  for (let i = 0; i < 34; i++) { const y = 1 - (i + 0.5) / 34 * 1.7, r = sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; if (sin(a) * r > 0.78) continue; const d = [cos(a) * r, y, sin(a) * r]; s.tube([[d[0] * 0.52, 0.55 + d[1] * 0.48, d[2] * 0.54], [d[0] * 0.76, 0.55 + d[1] * 0.72, d[2] * 0.78]], [0.045, 0.002], { c: '#f0d8a0', c2: '#ff7a3a', e: 0, e2: 0.8, seg: 4 }); }
  for (const q of [-1, 1]) { s.ball(q * 0.29, 0.72, 0.42, 0.125, { c: '#fff4d8', e: 0.7 }); s.ball(q * 0.31, 0.72, 0.52, 0.06, { c: '#120604' }); s.patch((u, v) => [q * (0.5 + u * 0.3), 0.45 + v * 0.26, -0.05 - u * 0.25], 3, 3, (u, v) => ({ c: mixc(lin('#c86a2a'), lin('#ffd88a'), u), e: 0.2 * u, l: [0, u * 0.16, 0] })); }
  return s.geo();
}
export function mourner() { // hovering veiled widow with a candle crown
  const s = S(), c = '#6a6a88';
  s.robe(0.32, 1.55, 0.44, 0.13, 8, 0.09, { c, k: 0.02, l: [0, 0, 0.09] }); s.ell(0, 1.5, 0, 0.27, 0.16, 0.2, { c, k: 0.12 }); s.ell(0, 1.83, 0.05, 0.19, 0.24, 0.2, { c: '#c8c8dc', k: 0.08 });
  for (const q of [-1, 1]) { s.cap(q * 0.24, 1.48, 0.02, q * 0.27, 1.16, 0.28, 0.08, 0.06, { c, k: 0.06 }); s.cap(q * 0.27, 1.16, 0.28, q * 0.05, 1.22, 0.46, 0.055, 0.035, { c: '#d8d4e0', k: 0.03 }); }
  s.ell(0, 1.82, 0.27, 0.11, 0.15, 0.1, { c: '#08060e', k: 0.03, sub: true });
  s.net([-0.65, 0.1, -0.65], [0.65, 2.2, 0.65], 0.06); s.ball(0, 1.83, 0.17, [0.05, 0.08, 0.03], { c: '#c89aff', e: 3.4 });
  const A = lin('#8a86b0'), B = lin('#e8e0ff');
  for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * 0.36, l = rr(0.9, 1.5); s.patch((u, v) => { const r = 0.2 + v * 0.34, b = a + (u - 0.5) * 0.36; return [cos(b) * r, 2.02 - v * l, sin(b) * r + 0.03]; }, 2, 5, (u, v) => ({ c: mixc(B, A, v), e: 0.12, l: [0, 0, v * v * 0.3] })); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = cos(a) * 0.17, z = 0.05 + sin(a) * 0.17; s.tube([[x, 2.0, z], [x, 2.17 + 0.05 * (i % 2), z]], [0.026, 0.022], { c: '#f0e8d8', seg: 5 }); s.ball(x, 2.24 + 0.05 * (i % 2), z, [0.026, 0.055, 0.026], { c: '#c8a0ff', e: 6, seg: 5, rings: 4 }); }
  return s.geo();
}
export function brood() { // toad matron carrying glowing eggs
  const s = S(), b = '#4a5a34';
  s.ell(0, 0.55, -0.05, 0.86, 0.6, 0.85, { c: b, k: 0.1 }); s.ell(0, 0.45, 0.62, 0.68, 0.38, 0.45, { c: '#5a6a3c', k: 0.2 }); s.ell(0, 0.24, 0.55, 0.6, 0.28, 0.5, { c: '#c8b888', k: 0.2 });
  s.ell(0, 0.48, 1.06, 0.55, 0.035, 0.3, { c: '#180a0a', k: 0.03, sub: true });
  for (const q of [-1, 1]) { s.ell(q * 0.42, 0.86, 0.68, 0.19, 0.2, 0.19, { c: b, k: 0.08 }); s.ell(q * 0.85, 0.3, -0.4, 0.3, 0.32, 0.48, { c: b, k: 0.1, l: [q * 0.12, 0, 0] }); s.cap(q * 0.68, 0.3, 0.55, q * 0.92, -0.08, 0.82, 0.15, 0.09, { c: b, k: 0.08, l: [q * 0.22, 0, 0] }); }
  s.net([-1.3, -0.2, -1.05], [1.3, 1.3, 1.25], 0.085, (x, y, z, nx, ny, nz, o) => { const w = sin(x * 9 + 2) * sin(z * 8) * sin(y * 7 + 1); if (w > 0.35 && ny > 0) set(o, lin('#7a8a4a'), 0.8); });
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.52 * sqrt(i / 17), x = cos(a) * r, z = -0.2 + sin(a) * r, y = 0.55 + 0.6 * sqrt(Math.max(0, 1 - r * r * 1.4)); s.ball(x, y + 0.03, z, 0.125, { c: '#7ae0b0', e: 0.8, seg: 8, rings: 6 }); s.ball(x, y + 0.1, z + 0.02, 0.055, { c: '#0c2a24', seg: 6, rings: 4 }); }
  eyes(s, 0.45, 0.92, 0.82, 0.1, '#ff9a4a', 2); return s.geo();
}
export function kasa() { // one-legged paper umbrella
  const s = S(), A = lin('#c8382c'), B = lin('#f0dcb4'), n = 12;
  s.patch((u, v) => { const a = u * TAU, f = 1 + 0.07 * cos(a * n), r = (0.06 + pow(v, 0.85) * 0.5) * f; return [sin(a) * r, 1.78 - v * 1.15 + 0.05 * cos(a * n) * v, cos(a) * r]; }, 48, 7, (u, v) => ({ c: v > 0.72 && v < 0.88 ? B : v > 0.95 ? lin('#2a1210') : mixc(A, lin('#8a1c1c'), 0.5 - 0.5 * cos(u * TAU * n)), e: 0.06 }));
  s.tube([[0, 1.7, 0], [0, 1.98, 0], [0.04, 2.12, 0]], [0.05, 0.035, 0.012], { c: '#3a2418', sub: 2 });
  s.ell(0, 0.95, 0, 0.3, 0.4, 0.3, { c: '#e8c8a0', k: 0.04 }); s.cap(0, 0.6, 0, 0, 0.12, 0.02, 0.1, 0.075, { c: '#e8c8a0', k: 0.06 }); s.box(0, 0.02, 0.06, 0.13, 0.04, 0.22, 0.02, { c: '#5a3420', k: 0.01 }); s.net([-0.4, -0.12, -0.4], [0.4, 1.45, 0.45], 0.055);
  s.ball(0, 1.24, 0.33, [0.2, 0.19, 0.11], { c: '#fff6e0', e: 0.8 }); s.ball(0, 1.23, 0.42, [0.095, 0.11, 0.05], { c: '#e08a1a', e: 1.4 }); s.ball(0, 1.23, 0.46, [0.04, 0.075, 0.03], { c: '#080404' });
  s.patch((u, v) => [(u - 0.5) * 0.2 * (1 - v * 0.4), 0.9 - v * 0.5 + 0.1 * sin(v * 3), 0.44 + 0.22 * sin(v * 2)], 2, 6, (u, v) => ({ c: mixc(lin('#8a1428'), lin('#ff5a78'), v), e: 0.15, l: [0, 0, 0.15 * v] }));
  for (const q of [-1, 1]) s.tube([[q * 0.36, 1.0, 0.1], [q * 0.6, 0.9, 0.24], [q * 0.68, 1.1, 0.34]], [0.045, 0.035, 0.03], { c: '#e8c8a0', sub: 3 }); return s.geo();
}
export function chochin() { // paper lantern ghost, origin at centre
  const s = S(), A = lin('#ff7a2a'), B = lin('#ffd890'), K = lin('#2a0c08');
  s.patch((u, v) => { const a = u * TAU, y = 0.62 - v * 1.24, r = 0.47 * pow(Math.max(0, 1 - pow(abs(y) / 0.72, 2.6)), 0.5) * (1 + 0.035 * cos(v * 75)); return [sin(a) * r, y, cos(a) * r]; }, 26, 26, (u, v) => {
    const x = ((u + 0.5) % 1) - 0.5, y = 0.62 - v * 1.24, m = y < -0.02 && y > -0.3 + 0.9 * x * x - 0.12 && abs(x) < 0.17 && y < -0.06 + 0.07 * abs(sin(x * 42)); return m ? { c: K, e: 0 } : { c: mixc(A, B, 0.5 + 0.5 * cos(v * 75)), e: 0.85 };
  });
  for (const y of [0.63, -0.63]) s.tube([[0, y - 0.05, 0], [0, y + 0.05, 0]], [0.2, 0.2], { c: '#1a0d0a', seg: 12 });
  for (const q of [-1, 1]) { s.ball(q * 0.18, 0.2, 0.41, [0.1, 0.12, 0.05], { c: '#fff8e0', e: 1.6 }); s.ball(q * 0.17, 0.19, 0.46, [0.04, 0.06, 0.025], { c: '#100404' }); s.tube([[q * 0.08, 0.36, 0.45], [q * 0.28, 0.42, 0.39]], [0.025, 0.012], { c: '#1a0806' }); }
  s.patch((u, v) => [(u - 0.5) * 0.24 * (1 - v * 0.5), -0.2 - v * 0.62, 0.42 + 0.26 * sin(v * 2.4)], 2, 7, (u, v) => ({ c: mixc(lin('#7a1020'), lin('#ff4a6a'), v), e: 0.3, l: [0, 0, 0.24 * v] }));
  for (let i = 0; i < 5; i++) { const a = i * 1.3; s.tube([[cos(a) * 0.08, 0.66, sin(a) * 0.08], [cos(a) * 0.13, 0.85, sin(a) * 0.13], [cos(a) * 0.05, rr(1.0, 1.2), sin(a) * 0.05]], [0.07, 0.06, 0.003], { c: '#ff8a2a', c2: '#ffe08a', e: 2, e2: 3.5, sub: 2, seg: 5, tipSway: 0.14 }); }
  s.tube([[0, -0.66, 0], [0, -1.05, -0.05]], [0.05, 0.075], { c: '#c8302a', seg: 6, tipSway: 0.16 }); return s.geo();
}
export function hound() {
  const s = S(), b = '#7f93ab';
  s.ell(0, 0.86, 0.22, 0.27, 0.32, 0.42, { c: b, k: 0.08 }); s.ell(0, 0.82, -0.42, 0.21, 0.24, 0.4, { c: b, k: 0.14 }); s.cap(0, 0.98, 0.45, 0, 1.2, 0.78, 0.2, 0.15, { c: '#a8b8c8', k: 0.12 });
  s.ell(0, 1.26, 0.86, 0.17, 0.16, 0.2, { c: b, k: 0.06 }); s.cap(0, 1.21, 0.98, 0, 1.15, 1.28, 0.095, 0.055, { c: '#c8d4dc', k: 0.06 });
  for (const q of [-1, 1]) s.cap(q * 0.1, 1.36, 0.8, q * 0.13, 1.6, 0.72, 0.065, 0.01, { c: b, k: 0.04 });
  for (const [q, z, g] of [[-1, 0.4, 1], [1, 0.4, -1], [-1, -0.62, -1], [1, -0.62, 1]]) { const k = z < 0 ? -0.14 : 0.04; s.cap(q * 0.17, 0.8, z, q * 0.18, 0.4, z + k, 0.115, 0.065, { c: b, k: 0.08, l: [g * 0.25, 0, 0] }); s.cap(q * 0.18, 0.4, z + k, q * 0.18, -0.12, z + 0.05, 0.06, 0.05, { c: '#c8d4dc', k: 0.04, l: [g * 0.5, 0, 0] }); }
  s.cap(0, 0.95, -0.75, 0, 1.02, -1.35, 0.13, 0.03, { c: '#a8b8c8', k: 0.1, l: [0, 0, 0.14] });
  s.net([-0.45, -0.22, -1.5], [0.45, 1.75, 1.45], 0.064, (x, y, z, nx, ny, nz, o) => { if (ny < -0.1) set(o, lin('#dce6ec'), 0.6); if (ny > 0.4 && sin(z * 9 + x * 5) > 0) set(o, lin('#54687f'), 0.6); });
  for (let i = 0; i < 9; i++) { const z = 0.6 - i * 0.16, h = 0.36 - abs(i - 3) * 0.035; s.tube([[rr(-0.06, 0.06), 1.05 - i * 0.015, z], [rr(-0.1, 0.1), 1.05 + h, z - 0.16]], [0.06, 0.003], { c: '#9fe0ff', c2: '#e8fbff', e: 0.25, e2: 0.9, seg: 5 }); }
  eyes(s, 0.085, 1.3, 1.0, 0.03, '#7ae8ff', 7); s.ball(0, 1.165, 1.32, 0.04, { c: '#0a0c12' }); return s.geo();
}
export function rime() { // drowned knight sheathed in ice
  const s = S(), m = '#4a586c', I = '#a8dcf4';
  s.robe(-0.1, 1.2, 0.56, 0.34, 6, 0.05, { c: '#2c3444', k: 0.02 }); s.ell(0, 1.3, 0, 0.5, 0.36, 0.34, { c: m, k: 0.08 }); s.ell(0, 1.75, 0.05, 0.22, 0.27, 0.24, { c: m, k: 0.04 }); s.box(0, 1.74, 0.28, 0.16, 0.022, 0.08, 0.01, { c: '#020408', k: 0.01, sub: true });
  for (const q of [-1, 1]) { s.ell(q * 0.5, 1.45, 0, 0.25, 0.2, 0.25, { c: I, k: 0.04 }); s.cap(q * 0.52, 1.35, 0, q * 0.5, 0.92, 0.32, 0.14, 0.11, { c: m, k: 0.05, l: [q * 0.08, 0, 0] }); s.cap(q * 0.19, 1.9, 0, q * 0.42, 2.18, 0.02, 0.07, 0.01, { c: '#e0d8c4', k: 0.03 }); }
  s.box(-0.42, 0.92, 0.55, 0.36, 0.52, 0.06, 0.05, { c: I, rot: [0.08, -0.25, 0], k: 0.02, l: [0, 0, 0] });
  s.net([-1, -0.15, -0.65], [1, 2.3, 0.85], 0.07, (x, y, z, nx, ny, nz, o) => { if (ny > 0.5 || sin(x * 9 + y * 7) * sin(z * 8 + y * 4) > 0.62) set(o, lin('#d4f0ff'), 0.7); });
  eyes(s, 0.07, 1.74, 0.24, 0.026, '#6ae0ff', 8);
  for (let i = 0; i < 11; i++) { const q = i % 2 ? 1 : -1, z = rr(-0.25, 0.1), x = q * rr(0.36, 0.62); s.tube([[x, 1.5, z], [x + q * rr(0.05, 0.25), rr(1.85, 2.2), z - 0.12]], [0.07, 0.003], { c: '#8ad0f0', c2: '#f0fcff', e: 0.2, e2: 0.8, seg: 5 }); }
  s.tube([[0.5, 0.92, 0.4], [0.52, 1.25, 0.95], [0.5, 1.6, 1.5]], [0.05, 0.075, 0.004], { c: '#8ad0f0', c2: '#f4feff', e: 0.3, e2: 1.2, sub: 2, seg: 5 }); return s.geo();
}
export function sala() { // magma salamander
  const s = S(), b = '#241c20';
  s.ell(0, 0.32, 0, 0.32, 0.24, 0.62, { c: b, k: 0.08 }); s.ell(0, 0.36, 0.78, 0.28, 0.18, 0.32, { c: b, k: 0.12 }); s.cap(0, 0.3, -0.5, 0, 0.22, -1.1, 0.2, 0.13, { c: b, k: 0.14, l: [0, 0, 0.14] }); s.cap(0, 0.22, -1.1, 0, 0.3, -1.75, 0.13, 0.02, { c: b, k: 0.08, l: [0, 0, 0.32] });
  s.ell(0, 0.3, 1.1, 0.24, 0.03, 0.22, { c: '#ff6a1a', e: 2, k: 0.02, sub: true });
  for (const [q, z, g] of [[-1, 0.4, 1], [1, 0.4, -1], [-1, -0.42, -1], [1, -0.42, 1]]) { s.cap(q * 0.25, 0.3, z, q * 0.6, 0.26, z + 0.1, 0.1, 0.075, { c: b, k: 0.08, l: [g * 0.18, 0, 0] }); s.cap(q * 0.6, 0.26, z + 0.1, q * 0.66, -0.06, z + 0.22, 0.07, 0.06, { c: b, k: 0.04, l: [g * 0.28, 0, 0] }); }
  s.net([-0.85, -0.18, -1.85], [0.85, 0.7, 1.2], 0.062, (x, y, z, nx, ny, nz, o) => { const v = abs(sin(x * 8 + sin(z * 5) * 1.6) + sin(z * 7 + x * 3)); if (v < 0.17 && ny > -0.2) { set(o, lin('#ff5a14')); o[3] = 2.4; } else if (v < 0.32) { set(o, lin('#7a2010'), 0.8); o[3] = 0.4; } });
  eyes(s, 0.18, 0.5, 0.94, 0.06, '#ffe06a', 5);
  for (let i = 0; i < 10; i++) { const z = 0.6 - i * 0.2, h = 0.3 * sin((i + 1.5) / 11 * PI) + 0.08; s.tube([[0, 0.48 - i * 0.02, z], [0.02, 0.5 + h * 0.6, z - 0.08], [0, 0.5 + h * 1.3, z - 0.2]], [0.075, 0.055, 0.002], { c: '#ff5a14', c2: '#ffd86a', e: 1.8, e2: 3.2, sub: 2, seg: 5, l: [0, 0, 0.02 + i * 0.02], tipSway: 0.09 }); } return s.geo();
}
export function spore() { // walking mushroom child
  const s = S(), A = lin('#2f8f9a'), B = lin('#a8fff0');
  s.cap(0, 0.12, 0, 0, 0.52, 0, 0.2, 0.15, { c: '#e8e0cc', k: 0.06 }); for (const q of [-1, 1]) { s.ell(q * 0.12, 0.02, 0.05, 0.1, 0.1, 0.14, { c: '#d0c4a8', k: 0.05, l: [q * 0.24, 0, 0] }); s.cap(q * 0.17, 0.36, 0.02, q * 0.31, 0.22, 0.08, 0.05, 0.035, { c: '#e8e0cc', k: 0.04, l: [-q * 0.15, 0, 0] }); }
  s.net([-0.45, -0.14, -0.3], [0.45, 0.72, 0.32], 0.05); eyes(s, 0.075, 0.42, 0.155, 0.032, '#0a1210', 0);
  s.patch((u, v) => { const a = u * TAU, t = v * PI * 0.56, r = sin(t) * 0.5 * (1 + 0.04 * sin(a * 5)); return [cos(a) * r, 0.5 + cos(t) * 0.42, sin(a) * r]; }, 18, 7, (u, v) => ({ c: mixc(B, A, v * 1.1), e: 0.28 + 0.35 * v, l: [0, 0, 0.03] }));
  s.patch((u, v) => { const a = u * TAU, r = 0.12 + v * 0.38; return [cos(a) * r, 0.49 - v * 0.05, sin(a) * r]; }, 24, 2, (u, v) => ({ c: B, e: 0.5 + 0.9 * pow(abs(cos(u * PI * 24)), 4) }));
  for (let i = 0; i < 8; i++) { const a = i * 2.4, t = 0.35 + (i % 3) * 0.32; s.ball(sin(t) * cos(a) * 0.49, 0.5 + cos(t) * 0.42, sin(t) * sin(a) * 0.49, [0.055, 0.03, 0.055], { c: '#f0fff8', e: 1.3, seg: 6, rings: 4 }); } return s.geo();
}
export function mantis() {
  const s = S(), b = '#c86a94', p = '#f4c8d8';
  s.cap(0, 0.95, -0.1, 0, 0.8, -1.1, 0.17, 0.06, { c: p, k: 0.08 }); s.cap(0, 0.98, -0.05, 0, 1.62, 0.32, 0.12, 0.09, { c: b, k: 0.08 }); s.ell(0, 1.78, 0.42, 0.19, 0.12, 0.12, { c: p, k: 0.05 }); s.cap(0, 1.74, 0.46, 0, 1.6, 0.54, 0.07, 0.03, { c: p, k: 0.05 });
  s.net([-0.4, 0.55, -1.3], [0.4, 2.0, 0.7], 0.055, (x, y, z, a, ny, c, o) => { if (z < -0.15 && sin(z * 22) > 0.4) set(o, lin('#7a2a54')); });
  for (const q of [-1, 1]) {
    s.ball(q * 0.17, 1.83, 0.45, [0.075, 0.095, 0.075], { c: '#b8ff7a', e: 2.6 }); s.tube([[q * 0.05, 1.88, 0.46], [q * 0.16, 2.15, 0.6], [q * 0.3, 2.2, 0.85]], [0.014, 0.01, 0.003], { c: '#7a2a54', sub: 3, seg: 4, tipSway: 0.08 });
    s.tube([[q * 0.1, 1.5, 0.28], [q * 0.4, 1.36, 0.5], [q * 0.36, 1.82, 0.82]], [0.06, 0.075, 0.06], { c: b, sub: 3, seg: 6, l: [q * 0.05, 0, 0] });
    s.patch((u, v) => [q * (0.36 - u * 0.06), 1.82 - u * 0.85 + v * 0.06, 0.82 + sin(u * PI * 0.8) * 0.36 + v * 0.13 * (1 - u)], 8, 2, (u, v) => ({ c: mixc(lin(p), lin('#fff4f0'), v), e: 0.15 + v * 0.7 }));
    for (let i = 0; i < 2; i++) { const z = 0.05 - i * 0.35, g = (i ? 1 : -1) * q; s.tube([[q * 0.1, 0.95, z], [q * 0.62, 1.15, z + (i ? -0.35 : 0.3)], [q * 0.85, -0.15, z + (i ? -0.65 : 0.55)]], [0.045, 0.035, 0.015], { c: b, c2: '#f4c8d8', sub: 4, seg: 5, l: [g * 0.28, 0, 0] }); }
    s.patch((u, v) => [q * (0.05 + v * 0.34 * sin(PI * pow(u, 0.7))), 1.02 - u * 0.12 + v * 0.05, -0.1 - u * 1.25], 8, 3, (u, v) => ({ c: mixc(lin(b), lin('#fff0f4'), v), e: 0.12, l: [0, u * 0.07, 0] }));
    s.patch((u, v) => [q * (0.64 + 0.16 * (v - 0.5)), 1.0 - u * 0.5 + 0.1 * v, 0.28 + (v - 0.5) * 0.3], 3, 3, () => ({ c: lin(p), e: 0.1 }));
  } return s.geo();
}

// ------------------------------------------------------------------ bosses
export function oni() {
  const s = S(), b = '#a8281e';
  s.robe(-0.2, 1.5, 1.35, 0.85, 7, 0.1, { c: '#2a2434', k: 0.04 }); s.ell(0, 2.0, 0, 1.05, 0.85, 0.7, { c: b, k: 0.2 }); s.ell(0, 1.55, 0.35, 0.8, 0.6, 0.5, { c: '#b83426', k: 0.2 }); s.ell(0, 3.05, 0.25, 0.55, 0.58, 0.52, { c: b, k: 0.12 });
  s.ell(0, 2.82, 0.66, 0.4, 0.14, 0.2, { c: '#1a0404', k: 0.04, sub: true }); s.ell(0, 3.24, 0.68, 0.48, 0.09, 0.14, { c: '#7a1610', k: 0.05 }); s.ell(0, 3.05, 0.78, 0.13, 0.11, 0.12, { c: b, k: 0.05 });
  for (const q of [-1, 1]) { s.ell(q * 1.12, 2.4, 0, 0.45, 0.42, 0.45, { c: b, k: 0.15 }); s.cap(q * 1.2, 2.3, 0, q * 1.42, 1.45, 0.45, 0.33, 0.27, { c: b, k: 0.1, l: [q * 0.12, 0, 0] }); s.cap(q * 1.42, 1.45, 0.45, q * 1.12, 1.25, 1.15, 0.25, 0.24, { c: b, k: 0.08, l: [q * 0.2, 0, 0] }); s.cap(q * 0.3, 3.5, 0.3, q * 0.62, 4.25, 0.42, 0.15, 0.015, { c: '#e8d8b0', k: 0.05 }); }
  s.net([-1.85, -0.25, -1.3], [1.85, 4.4, 1.6], 0.1, (x, y, z, nx, ny, nz, o) => { if (o[0] > 0.25 && y < 2.6 && y > 1.2 && abs(sin(x * 5 + y * 3)) < 0.13) { set(o, lin('#ffb03a')); o[3] = 1.3; } });
  eyes(s, 0.22, 3.16, 0.75, 0.095, '#ffd84a', 6); for (const q of [-1, 1]) { s.tube([[q * 0.24, 2.76, 0.7], [q * 0.27, 3.08, 0.86]], [0.07, 0.006], { c: '#fff4d8' }); for (let i = 0; i < 3; i++) s.tube([[q * (0.05 + i * 0.09), 2.9, 0.72], [q * (0.05 + i * 0.09), 2.78, 0.76]], [0.035, 0.004], { c: '#fff4d8', seg: 4 }); }
  for (let i = 0; i < 30; i++) { const a = PI + 0.05 + (i / 29) * (PI - 0.1), l = rr(0.7, 1.4), x = cos(a), z = sin(a); s.tube([[x * 0.46, 3.4, 0.2 + z * 0.4], [x * 0.75, 3.0, 0.1 + z * 0.62], [x * 0.85, 3.2 - l, z * 0.85]], [0.1, 0.11, 0.01], { c: '#f0e8dc', c2: '#b8a8b8', seg: 5, sub: 2, tipSway: 0.1 }); }
  s.tube([[1.12, 1.25, 1.15], [1.25, 1.75, 1.75], [1.42, 2.4, 2.45]], [0.1, 0.24, 0.32], { c: '#2a2630', c2: '#4a4650', sub: 3, seg: 8 }); for (let i = 0; i < 16; i++) { const a = i * 2.4, t = 0.35 + (i / 16) * 0.65; const x = 1.12 + 0.3 * t, y = 1.25 + 1.15 * t, z = 1.15 + 1.3 * t, r = 0.17 + 0.14 * t; s.ball(x + cos(a) * r, y + sin(a) * r * 0.7, z - sin(a) * r * 0.6, 0.06, { c: '#c8b888', e: 0.2, seg: 5, rings: 4 }); }
  for (let i = 0; i < 9; i++) { const a = 0.35 + i / 8 * (PI - 0.7); s.ball(cos(a) * 0.95, 1.72 - 0.35 * sin(a), 0.2 + sin(a) * 0.72, 0.14, { c: '#3a2a50', e: 0.1 }); } return s.geo();
}
export function mammoth() {
  const s = S(), b = '#6a5a58';
  s.ell(0, 2.1, -0.2, 1.05, 1.15, 1.5, { c: b, k: 0.2 }); s.ell(0, 2.75, 0.75, 0.85, 0.8, 0.7, { c: b, k: 0.35 }); s.ell(0, 2.75, 1.5, 0.62, 0.75, 0.55, { c: '#7a6a66', k: 0.2 });
  const T = [[0, 2.6, 1.95], [0, 1.9, 2.3], [0, 1.1, 2.3], [0, 0.55, 2.55], [0, 0.6, 2.9]], tr = [0.3, 0.24, 0.17, 0.13, 0.09]; for (let i = 0; i < 4; i++) s.cap(...T[i], ...T[i + 1], tr[i], tr[i + 1], { c: '#7a6a66', k: 0.06, l: [0, 0, 0.05 * i] });
  for (const q of [-1, 1]) s.ell(q * 0.72, 2.85, 1.2, 0.12, 0.48, 0.36, { c: b, k: 0.06, rot: [0, q * 0.5, 0], l: [0, 0, 0.04] });
  for (const [q, z, g] of [[-1, 0.75, 1], [1, 0.75, -1], [-1, -1.1, -1], [1, -1.1, 1]]) s.cap(q * 0.58, 1.6, z, q * 0.6, -0.25, z, 0.42, 0.3, { c: '#5a4c4c', k: 0.15, l: [g * 0.36, 0, 0] });
  s.net([-1.45, -0.3, -1.95], [1.45, 3.85, 3.15], 0.115, (x, y, z, nx, ny, nz, o) => { if (ny > 0.35 && y > 2.2) set(o, lin('#e8f2fa'), 0.85); });
  for (const q of [-1, 1]) s.tube([[q * 0.36, 2.15, 1.95], [q * 0.75, 1.35, 2.6], [q * 0.85, 1.2, 3.4], [q * 0.4, 1.75, 3.95]], [0.17, 0.15, 0.11, 0.008], { c: '#e8dcc0', c2: '#d8f4ff', e: 0.05, e2: 0.7, sub: 5, seg: 8 });
  eyes(s, 0.42, 2.9, 1.9, 0.07, '#7ae8ff', 7);
  for (let i = 0; i < 58; i++) { const q = i % 2 ? 1 : -1, z = 1.2 - (i / 58) * 2.9, y = rr(1.5, 2.0), x = q * rr(0.88, 1.05) * sqrt(Math.max(0.15, 1 - pow((z + 0.2) / 1.7, 2))); s.tube([[x, y, z], [x * 1.08, y - 0.5, z], [x * 1.02, y - rr(0.8, 1.25), z - 0.08]], [0.11, 0.1, 0.008], { c: '#5a4844', c2: '#8a7468', seg: 4, sub: 2, tipSway: 0.12 }); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.75 * sqrt(i / 16), x = cos(a) * r, z = -0.1 + sin(a) * r * 1.3; s.tube([[x, 2.95 - r * 0.4, z], [x * 1.25, 3.55 + rr(0, 0.75) - r * 0.4, z * 1.1]], [0.17, 0.006], { c: '#7ac8f0', c2: '#f0fcff', e: 0.2, e2: 0.9, seg: 6 }); } return s.geo();
}
export function kiln() { // tortoise with a volcano for a shell
  const s = S(), b = '#4a3c3a';
  s.add((x, y, z) => { const q = hypot(x, z * 0.92), t = Math.min(1, Math.max(0, (y - 0.7) / 2.3)); return Math.max(q - (1.75 - 1.25 * pow(t, 0.75)) - 0.05 * sin(Math.atan2(z, x) * 9 + y * 3), 0.6 - y, y - 3.0) * 0.72; }, { c: '#2a2224', k: 0.1 });
  s.ell(0, 0.65, 0, 1.75, 0.4, 1.85, { c: '#5a4640', k: 0.1 }); s.ell(0, 3.15, 0, 0.42, 0.55, 0.42, { c: '#ff6a1a', e: 3, k: 0.08, sub: true });
  s.cap(0, 0.8, 1.5, 0, 1.15, 2.25, 0.42, 0.34, { c: b, k: 0.15 }); s.ell(0, 1.3, 2.5, 0.4, 0.34, 0.46, { c: b, k: 0.1 }); s.cap(0, 1.25, 2.8, 0, 1.08, 3.05, 0.17, 0.06, { c: '#2a2020', k: 0.08 }); s.ell(0, 1.14, 2.9, 0.34, 0.035, 0.28, { c: '#ff5a14', e: 2.5, k: 0.03, sub: true });
  for (const [q, z, g] of [[-1, 1.05, 1], [1, 1.05, -1], [-1, -1.1, -1], [1, -1.1, 1]]) s.cap(q * 1.25, 0.7, z, q * 1.65, -0.2, z * 1.25, 0.42, 0.36, { c: b, k: 0.12, l: [g * 0.25, 0, 0] });
  s.cap(0, 0.6, -1.7, 0, 0.4, -2.5, 0.25, 0.04, { c: b, k: 0.1, l: [0, 0, 0.12] });
  s.net([-2.2, -0.3, -2.65], [2.2, 3.2, 3.2], 0.115, (x, y, z, nx, ny, nz, o) => { if (y > 0.75 && z < 1.75) { const a = Math.atan2(z, x), v = abs(sin(a * 4 + sin(y * 4) * 0.9)), w = abs(sin(y * 4.4 + sin(a * 3) * 0.7)); if (v < 0.13 || w < 0.09 || (y > 2.85)) { set(o, lin('#ff5210')); o[3] = 1.4 + y * 0.55; } } });
  eyes(s, 0.3, 1.45, 2.72, 0.085, '#ffe06a', 6); s.ball(0, 2.75, 0, [0.36, 0.1, 0.36], { c: '#ffb84a', e: 5 }); return s.geo();
}
export function morel() {
  const s = S(), A = lin('#4a2a7a'), B = lin('#d87ae8'), G = lin('#8affe0');
  s.robe(-0.2, 2.0, 0.95, 0.55, 7, 0.09, { c: '#d8ccc0', k: 0.03 }); s.ell(0, 1.25, 0.66, 0.36, 0.17, 0.25, { c: '#120818', k: 0.05, sub: true }); for (const q of [-1, 1]) s.ell(q * 0.27, 1.68, 0.6, 0.13, 0.17, 0.2, { c: '#120818', k: 0.05, sub: true });
  s.net([-1.15, -0.25, -1.1], [1.15, 2.2, 1.1], 0.085, (x, y, z, nx, ny, nz, o) => { if (y < 0.7) set(o, lin('#7a6a80'), 0.7 - y); }); eyes(s, 0.27, 1.68, 0.52, 0.075, '#8affe0', 8);
  s.patch((u, v) => { const a = u * TAU, t = v * PI * 0.55, r = sin(t) * 2.0 * (1 + 0.05 * sin(a * 7) * v); return [cos(a) * r, 2.05 + cos(t) * 1.5 + 0.12 * sin(a * 7) * v * v, sin(a) * r]; }, 42, 14, (u, v) => { const w = sin(u * TAU * 5 + v * 9) * sin(v * 14); return { c: mixc(mixc(B, A, v), G, w > 0.62 ? 0.9 : 0), e: 0.16 + (w > 0.62 ? 1 : 0), l: [0, 0, 0.03] }; });
  s.patch((u, v) => { const a = u * TAU, r = 0.5 + v * 1.46; return [cos(a) * r, 1.98 - v * 0.2, sin(a) * r]; }, 72, 3, (u, v) => ({ c: G, e: 0.35 + 1.5 * pow(abs(cos(u * PI * 36)), 5) }));
  s.patch((u, v) => { const a = u * TAU, r = 0.62 + v * 0.55 + 0.07 * sin(a * 9) * v; return [cos(a) * r, 1.95 - v * 0.55, sin(a) * r]; }, 54, 4, (u, v) => ({ c: mixc(lin('#f4e8f8'), B, v), e: 0.25 + 0.4 * v, l: [0, 0, v * 0.1] }));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = 1.75, l = rr(1.1, 1.8); s.tube([[cos(a) * r, 1.75, sin(a) * r], [cos(a) * r * 1.04, 1.75 - l / 2, sin(a) * r * 1.04], [cos(a) * r * 0.95, 1.75 - l, sin(a) * r * 0.95]], [0.035, 0.03, 0.05], { c: '#8a5ab8', c2: '#8affe0', e: 0.3, e2: 2.4, sub: 3, seg: 5, tipSway: 0.24 }); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, t = 0.3 + (i % 3) * 0.28, r = sin(t) * 1.95, x = cos(a) * r, z = sin(a) * r, y = 2.0 + cos(t) * 1.5, h = rr(0.3, 0.6); s.tube([[x, y, z], [x * 1.08, y + h, z * 1.08]], [0.06, 0.045], { c: '#e8dcd0', seg: 5 }); s.ball(x * 1.08, y + h, z * 1.08, [0.2, 0.13, 0.2], { c: '#8affe0', e: 0.9 }); }
  for (const q of [-1, 1]) s.tube([[q * 0.65, 1.35, 0.2], [q * 1.35, 0.95, 0.6], [q * 1.5, 1.25, 1.35], [q * 1.15, 1.0, 1.75]], [0.17, 0.13, 0.09, 0.02], { c: '#d8ccc0', c2: '#8a5ab8', sub: 5, seg: 7, l: [q * 0.1, 0, 0] }); return s.geo();
}

// ------------------------------------------------------------------ event and map objects
export function ferry() {
  const s = S(), A = lin('#4a3428'), B = lin('#8a6a4a');
  s.patch((u, v) => { const t = u * 2 - 1, w = 0.7 * (1 - pow(abs(t), 3)), a = (v - 0.5) * PI; return [sin(a) * w, -0.12 + (1 - cos(a)) * 0.5 + pow(abs(t), 3) * 0.75, t * 2.1]; }, 20, 10, (u, v) => ({ c: mixc(A, B, 0.5 + 0.5 * sin(v * 34)), ao: 0.5 + abs(v - 0.5) }));
  const n = s.count; s.robe(0.05, 1.3, 0.42, 0.15, 7, 0.05, { c: '#3a3448', k: 0.02 }); s.ell(0, 1.24, 0, 0.32, 0.18, 0.24, { c: '#3a3448', k: 0.1 }); s.ell(0, 1.55, 0.02, 0.23, 0.26, 0.24, { c: '#4a4458', k: 0.08 }); s.ell(0, 1.53, 0.25, 0.14, 0.17, 0.15, { c: '#050308', k: 0.03, sub: true }); s.cap(0.28, 1.2, 0, 0.5, 1.05, 0.3, 0.09, 0.08, { c: '#3a3448', k: 0.06 }); s.net([-0.6, 0, -0.6], [0.7, 1.95, 0.6], 0.05);
  eyes(s, 0.055, 1.55, 0.13, 0.028, '#8ae8ff', 6); s.tube([[0.52, -0.3, 0.32], [0.52, 1.2, 0.32], [0.56, 2.7, 0.2]], [0.03, 0.03, 0.025], { c: '#7a5a3a', sub: 2 }); s.xform(n, new THREE.Matrix4().makeTranslation(0, 0.1, -0.8));
  s.box(0, 0.35, 0.45, 0.3, 0.2, 0.25, 0.03, { c: '#6a4a2a' }); s.net([-0.4, 0.08, 0.1], [0.4, 0.65, 0.8], 0.05); s.tube([[0, 0.5, 1.75], [0, 1.35, 1.95], [0, 1.45, 2.2]], [0.03, 0.025, 0.02], { c: '#7a5a3a', sub: 3 }); s.ball(0, 1.2, 2.2, [0.12, 0.17, 0.12], { c: '#7ae0ff', e: 3 }); return s.geo();
}
export function floatLamp() { const s = S(), A = lin('#ff9a4a'), B = lin('#ffe2a8'); s.box(0, 0.03, 0, 0.36, 0.05, 0.36, 0.02, { c: '#6a4630' }); s.net([-0.45, -0.1, -0.45], [0.45, 0.2, 0.45], 0.06); for (let i = 0; i < 4; i++) { const m = i * PI / 2; s.patch((u, v) => { const x = (u - 0.5) * 0.5 * (1 - v * 0.12), z = 0.25 * (1 - v * 0.12); return [x * cos(m) + z * sin(m), 0.08 + v * 0.52, -x * sin(m) + z * cos(m)]; }, 4, 4, (u, v) => ({ c: abs(u - 0.5) > 0.47 ? lin('#5a2a1a') : mixc(B, A, v), e: 1.5 - v * 0.7 })); } return s.geo(); }
export function puff() { const s = S(); s.ell(0, 0.3, 0, 0.42, 0.36, 0.42, { c: '#5a4a8a' }); s.net([-0.5, -0.12, -0.5], [0.5, 0.75, 0.5], 0.06, (x, y, z, a, b, c, o) => { if (sin(x * 15) * sin(z * 15 + y * 6) > 0.3) { set(o, lin('#8affe0')); o[3] = 1.7; } }); s.tube([[0, 0.6, 0], [0, 0.72, 0]], [0.09, 0.13], { c: '#8affe0', e: 1.8 }); return s.geo(); }

// ------------------------------------------------------------------ scenery
// a ball of small leaf cards with outward normals: reads as soft foliage
function fluff(s, x, y, z, r, n, sz, c, c2, { sway = 0.05, flat = 0.7, e = 0 } = {}) {
  const A = lin(c), B = lin(c2);
  for (let i = 0; i < n; i++) {
    const h = 1 - 2 * R(), a = R() * TAU, q = sqrt(1 - h * h), d = [cos(a) * q, h, sin(a) * q], k = r * (0.45 + 0.55 * sqrt(R())), p = [x + d[0] * k, y + d[1] * k * flat, z + d[2] * k];
    const t = new THREE.Vector3(rr(-1, 1), rr(-0.4, 0.4), rr(-1, 1)).normalize(), u = new THREE.Vector3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).cross(t).normalize(), g = sz * rr(0.7, 1.35), col = mixc(A, B, h * 0.35 + 0.35 + R() * 0.4), ao = 0.45 + 0.55 * (h * 0.5 + 0.5), nn = [d[0] * 0.8, d[1] * 0.8 + 0.45, d[2] * 0.8], L = hypot(...nn), N = nn.map((v) => v / L), l = [0, 0, sway];
    const V = (m, w) => s._v([p[0] + t.x * m * g + u.x * w * g, p[1] + t.y * m * g + u.y * w * g, p[2] + t.z * m * g + u.z * w * g], N, col, e, l, ao), i0 = V(-1, 0), i1 = V(0, -0.6), i2 = V(1, 0), i3 = V(0, 0.6); s.idx.push(i0, i1, i2, i0, i2, i3);
  }
}
export function sakura(sd) {
  const s = S(); seed = 4000 + sd * 977; const tips = [];
  const grow = (p, d, len, r, n) => { const m = p.map((v, i) => v + d[i] * len * 0.5 + rr(-0.16, 0.16) * len), e = p.map((v, i) => v + d[i] * len); s.tube([p, m, e], [r, r * 0.82, n ? r * 0.64 : 0.02], { c: '#3a2628', c2: '#5a3c3c', seg: n > 2 ? 8 : 5, sub: n > 2 ? 4 : 2, ao: 0.8 }); if (!n) { tips.push(e); return; } for (let i = 0; i < (n > 2 ? 3 : 2); i++) { const v = [d[0] + rr(-1, 1), d[1] * 0.55 + rr(-0.05, 0.4), d[2] + rr(-1, 1)], l = hypot(...v); grow(e, v.map((q) => q / l), len * rr(0.6, 0.82), r * 0.6, n - 1); } };
  grow([0, -0.3, 0], [rr(-0.3, 0.3), 0.95, rr(-0.2, 0.2)], 1.65, 0.27, 3);
  for (const t of tips) fluff(s, t[0], t[1] + 0.05, t[2], rr(0.42, 0.68), 62, 0.13, '#c84a78', '#ffd8e4', { e: 0.05 });
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + R() * 0.4, d = rr(0.7, 1.1); s.tube([[0, 0.55, 0], [cos(a) * 0.36, 0.22, sin(a) * 0.36], [cos(a) * d, -0.2, sin(a) * d]], [0.15, 0.11, 0.03], { c: '#3a2628', sub: 3, seg: 6 }); } return s.geo();
}
const worn = (c, d) => (x, y, z, nx, ny, nz, o) => { const n = sin(x * 7 + y * 3) * sin(z * 9 + y * 5) + sin(y * 11 + x * 2) * 0.4; if (n > 0.75) set(o, lin(d), 0.8); if (y < 0.2) for (let i = 0; i < 3; i++) o[i] *= 0.45 + y * 2; if (ny > 0.75 && n > -0.2) set(o, lin('#4c6a38'), 0.35); };
export function torii() {
  const s = S(), c = '#b8321e'; for (const q of [-1, 1]) { s.cap(q * 1.42, -0.3, 0, q * 1.28, 3.3, 0, 0.19, 0.155, { c, k: 0.02 }); s.ell(q * 1.42, 0.05, 0, 0.32, 0.26, 0.32, { c: '#2a2426', k: 0.04 }); }
  s.box(0, 2.6, 0, 1.75, 0.11, 0.09, 0.03, { c, k: 0.02 }); s.box(0, 3.0, 0, 0.12, 0.35, 0.07, 0.02, { c: '#d8a84a', k: 0.02 });
  s.add((x, y, z) => { const t = y - 3.42 - 0.075 * x * x; return Math.max(abs(t) - 0.12, abs(x) - 2.15, abs(z) - 0.17) * 0.85; }, { c, k: 0.02 }); s.add((x, y, z) => { const t = y - 3.62 - 0.085 * x * x; return Math.max(abs(t) - 0.09, abs(x) - 2.35, abs(z) - 0.24) * 0.85; }, { c: '#2a2426', k: 0.02 });
  s.net([-2.5, -0.35, -0.45], [2.5, 4.35, 0.45], 0.085, worn('', '#6a4238'));
  s.tube([[-1.25, 2.4, 0.1], [-0.6, 2.12, 0.14], [0, 2.02, 0.15], [0.6, 2.12, 0.14], [1.25, 2.4, 0.1]], [0.05, 0.075, 0.09, 0.075, 0.05], { c: '#d8c48a', sub: 4, seg: 7 }); for (let i = 0; i < 5; i++) { const x = -0.8 + i * 0.4, y = 2.04 + x * x * 0.2; s.patch((u, v) => [x + (u - 0.5) * 0.16 + (Math.floor(v * 3.99) % 2) * 0.05, y - v * 0.42, 0.16], 1, 6, () => ({ c: lin('#fff8ec'), e: 0.12, l: [0, 0, 0.05] })); } return s.geo();
}
export function pagoda() { const s = S(), c = '#7f7c7a'; s.box(0, 0.05, 0, 0.62, 0.22, 0.62, 0.05, { c, k: 0.03 }); for (let i = 0; i < 4; i++) { const y = 0.3 + i * 0.68, w = 0.56 - i * 0.085; s.box(0, y + 0.18, 0, w * 0.62, 0.24, w * 0.62, 0.03, { c, k: 0.02 }); s.add((x, Y, z) => { const q = Math.max(abs(x), abs(z)), t = Math.min(1, Math.max(0, (Y - y - 0.38) / 0.26)); return Math.max(q - w * (1.25 - 0.75 * pow(t, 0.55)), y + 0.38 - Y + 0.12 * q * q * -1, Y - y - 0.66) * 0.7; }, { c: '#5a5a62', k: 0.02 }); } s.cap(0, 2.95, 0, 0, 3.55, 0, 0.07, 0.025, { c: '#a8884a', k: 0.03 }); s.net([-0.95, -0.25, -0.95], [0.95, 3.65, 0.95], 0.08, worn('', '#54524e')); return s.geo(); }
export function bridge() {
  const s = S(), A = lin('#7a3024'), B = lin('#b84a34'), y = (t) => 0.1 + 0.85 * (1 - t * t);
  for (let i = 0; i < 13; i++) { if (i === 8 || i === 9) continue; const t = -0.96 + i * 0.16, z = t * 2.4; s.patch((u, v) => [(u - 0.5) * 1.5, y(t) + 0.03 * sin(i * 5), z + (v - 0.5) * 0.31], 3, 1, (u) => ({ c: mixc(A, B, R() * 0.5 + 0.2), ao: 0.8 })); }
  for (const q of [-1, 1]) { const P = []; for (let i = 0; i <= 6; i++) { const t = -1 + i / 3, z = t * 2.4; if (i < 5) { P.push([q * 0.75, y(t) + 0.55, z]); } s.tube([[q * 0.75, -0.3, z], [q * 0.75, y(t) + 0.72, z]], [0.07, 0.06], { c: '#a83a28', seg: 6 }); s.ball(q * 0.75, y(t) + 0.78, z, 0.09, { c: '#d8a84a', e: 0.15, seg: 7, rings: 5 }); } s.tube(P, P.map(() => 0.05), { c: '#a83a28', sub: 3, seg: 6 }); s.tube(P.map((p) => [p[0], p[1] - 0.32, p[2]]), P.map(() => 0.035), { c: '#a83a28', sub: 3, seg: 5 }); } return s.geo();
}
export function kitsune() { const s = S(), c = '#a8a49c'; s.box(0, 0.25, 0, 0.42, 0.45, 0.5, 0.05, { c: '#7a7874', k: 0.02 }); s.ell(0, 1.05, -0.08, 0.23, 0.4, 0.3, { c, k: 0.08 }); s.ell(0, 1.55, 0.14, 0.18, 0.17, 0.2, { c, k: 0.08 }); s.cap(0, 1.51, 0.28, 0, 1.46, 0.48, 0.09, 0.035, { c, k: 0.05 }); for (const q of [-1, 1]) { s.cap(q * 0.1, 1.66, 0.1, q * 0.14, 1.92, 0.07, 0.065, 0.01, { c, k: 0.03 }); s.cap(q * 0.13, 1.0, 0.2, q * 0.13, 0.7, 0.28, 0.08, 0.07, { c, k: 0.05 }); } s.cap(0, 0.85, -0.3, 0.12, 1.5, -0.42, 0.13, 0.17, { c, k: 0.08 }); s.cap(0.12, 1.5, -0.42, 0.08, 1.85, -0.3, 0.17, 0.02, { c, k: 0.05 }); s.box(0, 1.33, 0.14, 0.2, 0.07, 0.2, 0.05, { c: '#c8342a', k: 0.03 }); s.net([-0.6, -0.25, -0.7], [0.6, 2.05, 0.65], 0.055, worn('', '#6f6c68')); return s.geo(); }

export function pine(sd) {
  const s = S(); seed = 7000 + sd * 611; const H = rr(3.3, 4.1), A = lin('#14302e'), B = lin('#2f5a4e'); s.tube([[0, -0.3, 0], [0.04, H * 0.5, 0], [0, H, 0]], [0.17, 0.1, 0.02], { c: '#3a2a26', seg: 6, sub: 3 });
  for (let t = 0; t < 8; t++) { const f = t / 7, y = 0.7 + f * (H - 0.85), r = (1.28 - f * 1.08) * rr(0.9, 1.08), n = 11 - t; for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 0.7 + rr(-0.12, 0.12), l = r * rr(0.85, 1.12), w = 0.2 + 0.24 * (1 - f); s.patch((u, v) => { const d = v * l, k = (u - 0.5) * 2 * w * sin(PI * Math.min(1, 0.22 + v * 0.8)) * (1 + 0.25 * sin(v * 20)); return [cos(a) * d - sin(a) * k, y + 0.12 - v * v * 0.42 * (1.2 - f) - abs(u - 0.5) * 0.16, sin(a) * d + cos(a) * k]; }, 2, 5, (u, v) => ({ c: mixc(A, B, v * 0.8 + R() * 0.25), ao: 0.4 + 0.6 * v, l: [0, 0, 0.02 * v] })); } } return s.geo();
}
export function iceSpire() { const s = S(); seed = 91; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.62 * sqrt(i / 9), x = cos(a) * r, z = sin(a) * r, h = (2.7 - r * 2.3) * rr(0.75, 1.15), k = 0.3 - r * 0.2; s.tube([[x, -0.3, z], [x * 1.25, h * 0.72, z * 1.25], [x * 1.42, h, z * 1.42]], [k, k * 0.8, 0.012], { c: '#5aa8d0', c2: '#e4f8ff', e: 0.08, e2: 0.32, seg: 6, sub: 2 }); } return s.geo(); }
export function wreck() {
  const s = S(), A = lin('#3a2c28'), B = lin('#6a5244');
  s.patch((u, v) => { const t = u * 2 - 1, w = 1.25 * (1 - pow(abs(t), 2.8)), a = (v - 0.5) * PI; return [sin(a) * w, -0.75 + (1 - cos(a)) * 1.65 + pow(abs(t), 3) * 0.8, t * 3.3]; }, 26, 14, (u, v) => ({ c: mixc(A, B, 0.5 + 0.5 * sin(v * 48)), ao: 0.45 + abs(v - 0.5) * 1.1 }));
  for (const z of [-1.9, -1.0, 0, 1.0, 1.9]) s.tube([[-1.05, 0.55, z], [1.05, 0.55, z]], [0.09, 0.09], { c: '#5a4438', seg: 5 }); s.tube([[0, -0.3, 0.3], [0.05, 2.2, 0.35], [0.1, 4.1, 0.4]], [0.15, 0.12, 0.06], { c: '#5a4438', sub: 2, seg: 7 }); s.tube([[-1.35, 3.2, 0.4], [1.35, 3.35, 0.35]], [0.06, 0.05], { c: '#5a4438', seg: 5 });
  s.patch((u, v) => [(-1.2 + u * 2.4) * (1 - v * 0.1), 3.2 + u * 0.13 - v * (1.5 + 0.35 * sin(u * 17)), 0.44 + 0.28 * sin(v * PI) + 0.06 * sin(u * 9)], 14, 8, (u, v) => ({ c: mixc(lin('#8a8478'), lin('#c8c4bc'), v), ao: 0.8, l: [0, 0, v * 0.06] })); s.xform(0, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.09, 0, 0.2))); return s.geo();
}

function prism(s, x, z, h, r, c, rot, top) { const A = lin(c), T = lin(top || c); const v = []; for (let i = 0; i < 6; i++) { const a = rot + i * PI / 3; v.push([x + cos(a) * r, z + sin(a) * r]); } for (let i = 0; i < 6; i++) { const a = v[i], b = v[(i + 1) % 6], m = rot + (i + 0.5) * PI / 3, n = [cos(m), 0, sin(m)], q = [s._v([a[0], -0.3, a[1]], n, A, 0, [0, 0, 0], 0.4), s._v([b[0], -0.3, b[1]], n, A, 0, [0, 0, 0], 0.4), s._v([b[0], h, b[1]], n, A, 0, [0, 0, 0], 1), s._v([a[0], h, a[1]], n, A, 0, [0, 0, 0], 1)]; s.idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); } const o = s._v([x, h + 0.02, z], [0, 1, 0], T, 0, [0, 0, 0]), e = v.map((p) => s._v([p[0], h, p[1]], [0, 1, 0], T, 0, [0, 0, 0])); for (let i = 0; i < 6; i++) s.idx.push(o, e[i], e[(i + 1) % 6]); }
export function basalt(sd) { const s = S(); seed = 300 + sd * 71; const g = 0.27; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = (i + (j & 1) * 0.5) * g * 1.75, z = j * g * 1.52, d = hypot(x * 0.8, z) / 1.45; if (d > 1 || R() < d * 0.35) continue; prism(s, x, z, Math.max(0.05, (1 - d * d) * rr(1.5, 2.7) * (sd % 2 ? 0.6 : 1)), g * 0.985, R() < 0.5 ? '#3c363c' : '#4a4248', 0.52, '#6a6064'); } return s.geo(); }
export function vent() { const s = S(); s.add((x, y, z) => { const q = hypot(x, z), t = Math.max(0, y) / 1.25; return Math.max(q - (1.15 - 0.72 * pow(Math.min(1, t), 0.6)) - 0.06 * sin(Math.atan2(z, x) * 7 + y * 4), y - 1.2, -y - 0.3) * 0.75; }, { c: '#352c30' }); s.ell(0, 1.3, 0, 0.3, 0.42, 0.3, { c: '#ff5a14', e: 3, k: 0.06, sub: true }); s.net([-1.4, -0.3, -1.4], [1.4, 1.4, 1.4], 0.085, (x, y, z, nx, ny, nz, o) => { const a = Math.atan2(z, x); if (abs(sin(a * 2.5 + sin(y * 5) * 0.5)) < 0.12 && y > 0.05) { set(o, lin('#ff5210')); o[3] = 1.2 + y * 1.4; } }); return s.geo(); }
export function ribs() { const s = S(), o = { c: '#a89a88', c2: '#dcd0ba', sub: 5, seg: 7 }; s.tube([[0, 0.1, 2.3], [0, 0.45, 1], [0, 0.4, -1], [0, 0, -2.6]], [0.1, 0.17, 0.17, 0.06], o); for (let i = 0; i < 6; i++) { const z = 1.6 - i * 0.68, h = 2.5 - abs(i - 2) * 0.36; for (const q of [-1, 1]) { if (i === 4 && q > 0) continue; s.tube([[0, 0.42, z], [q * 1.15, 0.7, z + 0.1], [q * 1.45, h * 0.72, z + 0.18], [q * 0.6, h, z + 0.35]], [0.11, 0.12, 0.09, 0.015], o); } } return s.geo(); }

export function bigcap(sd) {
  const s = S(); seed = 9000 + sd * 313; const pal = [['#4a2a8a', '#c88aff', '#8affe0'], ['#1a5a6a', '#7af0d8', '#d0fff0'], ['#8a2a5a', '#ff9ac0', '#ffd8a0']][sd % 3].map(lin);
  const one = (x, z, h, r, lean) => { const e = [x + lean[0], h, z + lean[1]]; s.tube([[x, -0.3, z], [x + lean[0] * 0.25, h * 0.5, z + lean[1] * 0.25], e], [r * 0.22, r * 0.14, r * 0.15], { c: '#8a8078', c2: '#e8e0d4', seg: 9, sub: 4 });
    s.patch((u, v) => { const a = u * TAU, t = v * PI * 0.54, q = sin(t) * r * (1 + 0.03 * sin(a * 6) * v); return [e[0] + cos(a) * q, h - r * 0.12 + cos(t) * r * 0.62, e[2] + sin(a) * q]; }, 24, 8, (u, v) => { const w = sin(u * TAU * 4 + v * 6) * sin(v * 11 + sd); return { c: mixc(mixc(pal[0], pal[1], 0.25 + v * 0.5), pal[2], w > 0.68 ? 0.85 : 0), e: 0.08 + v * 0.16 + (w > 0.68 ? 0.45 : 0) }; });
    s.patch((u, v) => { const a = u * TAU, q = r * (0.14 + v * 0.85); return [e[0] + cos(a) * q, h - r * 0.13 - v * r * 0.03 + (1 - v) * r * 0.06, e[2] + sin(a) * q]; }, 40, 2, (u, v) => ({ c: pal[1], e: 0.3 + 1.1 * pow(abs(cos(u * PI * 20)), 4) })); };
  one(0, 0, rr(2.3, 3.0), rr(0.95, 1.2), [rr(-0.4, 0.4), rr(-0.3, 0.3)]); one(rr(0.6, 0.9), rr(0.2, 0.6), rr(1.1, 1.6), rr(0.45, 0.62), [rr(0.1, 0.3), 0.1]); one(rr(-0.9, -0.6), rr(0, 0.5), rr(0.7, 1.1), rr(0.32, 0.45), [-0.15, 0.1]); return s.geo();
}
export function glowcaps() { const s = S(); seed = 41; for (let i = 0; i < 15; i++) { const a = i * 2.4, d = 0.85 * sqrt(i / 15), x = cos(a) * d, z = sin(a) * d, h = rr(0.2, 0.65), r = rr(0.09, 0.19), c = i % 4 ? '#6af0d0' : '#d89aff'; s.tube([[x, -0.05, z], [x + rr(-0.06, 0.06), h, z]], [0.03, 0.022], { c: '#c8d8cc', seg: 5, l: [0, 0, 0.02] }); s.ball(x, h, z, [r, r * 0.62, r], { c, e: 0.95, seg: 9, rings: 6, l: [0, 0, 0.02] }); } return s.geo(); }
export function ferns() { const s = S(); seed = 63; const A = lin('#12302c'), B = lin('#3f9a7a'); for (let i = 0; i < 17; i++) { const a = i * 2.4, l = rr(0.8, 1.45), h = rr(0.6, 1.15); s.patch((u, v) => { const d = v * l, k = (u - 0.5) * 0.36 * sin(PI * pow(v, 0.7)) * (0.7 + 0.3 * abs(sin(v * 30))); return [cos(a) * d - sin(a) * k, h * sin(v * 2.3) * 1.05 - abs(u - 0.5) * 0.12, sin(a) * d + cos(a) * k]; }, 2, 11, (u, v) => ({ c: mixc(A, B, v), e: v > 0.86 ? 0.8 : 0.02, l: [0, 0, v * v * 0.16], ao: 0.35 + 0.65 * v })); } return s.geo(); }
export function root() { const s = S(); s.tube([[-2.2, -0.5, 0.3], [-1.5, 1.2, 0], [0, 2.2, -0.15], [1.5, 1.3, 0.1], [2.3, -0.5, -0.3]], [0.42, 0.36, 0.3, 0.33, 0.4], { c: '#3c3430', c2: '#4a4238', sub: 6, seg: 10 }); s.tube([[-1.1, 1.55, 0], [-0.2, 1.2, 0.5], [0.9, -0.3, 0.9]], [0.17, 0.14, 0.08], { c: '#443a34', sub: 5, seg: 7 }); for (let i = 0; i < 12; i++) { const t = -1.3 + i * 0.23, y = 2.2 - t * t * 0.5, l = rr(0.5, 1.2); s.tube([[t, y - 0.2, 0], [t, y - 0.2 - l / 2, 0.04], [t, y - 0.2 - l, 0]], [0.04, 0.03, 0.045], { c: '#3d5a46', c2: '#6af0d0', e: 0, e2: 1.2, seg: 4, sub: 2, tipSway: 0.2 }); if (i % 2) s.ball(t, y + 0.28, 0.12, [0.14, 0.08, 0.14], { c: '#6af0d0', e: 0.9, seg: 8, rings: 5 }); } return s.geo(); }
