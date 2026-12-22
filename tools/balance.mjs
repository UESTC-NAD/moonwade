// Headless runs of the simulation with a dodging bot, to check difficulty and progression.
import { Game } from '../src/game.js';
import { KEEPERS } from '../src/data.js';
const nofx = new Proxy({}, { get: () => () => {} }), N = +process.argv[2] || 4, skill = +(process.argv[3] || 1);
const bot = (g) => { const p = g.p; let x = 0, z = 0; for (const e of g.foes) { const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) - e.r; if (d < 5) { const w = skill * (e.d.boss ? 5 : 1) / (0.25 + d * d); x += dx * w; z += dz * w; } } for (const s of g.shots) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz); if (d < 3) { x += (dx * 2 * skill) / (0.2 + d * d); z += (dz * 2 * skill) / (0.2 + d * d); } } let b = null, bd = 14; for (const q of g.drops) { const d = Math.hypot(q.x - p.x, q.z - p.z) * (q.k === 'xp' ? 1 : 0.35); if (d < bd) { bd = d; b = q; } } for (const q of g.lamps) if (!q.lit) { const d = Math.hypot(q.x - p.x, q.z - p.z) * 0.4; if (d < bd) { bd = d; b = q; } } if (b) { const d = Math.hypot(b.x - p.x, b.z - p.z) || 1; x += ((b.x - p.x) / d) * 1.1; z += ((b.z - p.z) / d) * 1.1; } const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
for (const K of KEEPERS) for (let r = 0; r < N; r++) {
  let list = null; const log = []; let end = null, m = 0, ups = 0, bossDown = [];
  const g = new Game(nofx, { level: (l) => (list = l), chest: () => (list = 'chest'), end: (w) => (end = w), bossDown: (e) => bossDown.push(`${e.type}@${Math.round(g.t)}`) });
  g.start(K); let i = 0; while (end === null && i++ < 60000) {
    if (g.state === 'level') { ups++; const o = list; const b = o.find((q) => q.kind === 'evo') || o.find((q) => q.kind === 'w' && (q.lv > 1 || g.w.length < 4)) || o.find((q) => q.pair) || o[0]; g.take(b); g.resume(); } else if (g.state === 'chest') g.resume();
    g.tick(1 / 45, ...bot(g)); if (g.t >= (m + 1) * 60) { m++; log.push(`${m}m L${g.level} hp${Math.round(g.p.hp)}/${g.p.max} n${g.foes.length} k${g.kills}`); }
  }
  console.log(`${K.name} ${end ? 'DAWN' : 'died'} ${Math.round(g.t)}s L${g.level} k${g.kills} evo:${g.w.filter((w) => w.evo).map((w) => w.id)} w:${g.w.map((w) => w.id + w.lv)} boss:${bossDown} lit${g.lit}`); if (r === 0) console.log('   ' + log.join(' | '));
}
