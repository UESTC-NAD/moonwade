// Omens: things that happen during a night. Drawn from a shuffled bag so nothing repeats until all have been seen.
import { hpScale } from './data.js';
const { sin, cos, PI, hypot, random, min, max, floor } = Math, TAU = PI * 2, rnd = (a, b) => a + (b - a) * random();
const spot = (g, d) => { const a = random() * TAU; return { x: g.p.x + cos(a) * d, z: g.p.z + sin(a) * d * 0.85 }; };
const dist = (g, o) => hypot(o.x - g.p.x, o.z - g.p.z);

// start(g,e) sets up, tick(g,e,dt) returns true when won, over(g,e) runs when time is up. e.at is what the pointer aims at, e.k is progress 0..1.
export const OMENS = [
  { id: 'star', name: 'Starfall', goal: 'Stand clear, then gather the shards', dur: 15, win: 'The sky is quiet again',
    tick(g, e, dt) { if (e.t < 13 && (e.n -= dt) < 0) { e.n = rnd(0.2, 0.42); const near = random() < 0.35; g.zone(g.p.x + (near ? rnd(-1.5, 1.5) + g.p.vx * 0.6 : rnd(-10, 10)), g.p.z + (near ? rnd(-1.5, 1.5) + g.p.vz * 0.6 : rnd(-7.5, 7.5)), 1.7, 1.15, { dmg: 15, foe: 75, kind: 'star', gem: 0.6 }); } }, over: () => true },
  { id: 'carp', name: 'The Golden Carp', goal: 'Catch it before it slips away', dur: 24, win: 'The carp gives up its hoard', lose: 'The carp is gone',
    start(g, e) { const s = spot(g, 8); e.f = g.spawn('carp', s.x, s.z, { hp: 26 }); if (e.f) e.f.omen = true; }, tick(g, e) { if (!e.f) return false; e.at = e.f; e.k = 1 - e.f.hp / e.f.max; if (e.f.hp <= 0) { g.drops.push({ k: 'chest', x: e.f.x, z: e.f.z, y: 0, t: 0 }); for (let i = 0; i < 10; i++) g._gem(e.f.x + rnd(-1.5, 1.5), e.f.z + rnd(-1.5, 1.5), 5); return true; } }, over(g, e) { if (e.f) e.f.gone = true; } },
  { id: 'ferry', name: 'The Ferryman', goal: 'Reach the blue lamp to trade', dur: 30, win: null, lose: 'The ferryman poles away',
    start(g, e) { e.at = { ...spot(g, 10), yaw: random() * 6 }; }, tick(g, e) { if (dist(g, e.at) < 2.1) { g.trade(); return true; } }, over() {} },
  { id: 'vigil', name: 'The Old Vigil', goal: 'Stay in the circle until the flame is full', dur: 38, win: 'The vigil is kept', lose: 'The flame gutters out',
    start(g, e) { e.at = spot(g, 9); e.r = 3.3; e.k = 0; }, tick(g, e, dt) { if (dist(g, e.at) < e.r) { e.k = min(1, e.k + dt / 10); if ((e.n -= dt) < 0) { e.n = 1.3; const a = random() * TAU; for (let i = 0; i < 3; i++) g.spawn(g.map.grunt, e.at.x + cos(a + i * 0.35) * 9, e.at.z + sin(a + i * 0.35) * 8); } } if (e.k >= 1) { g.drops.push({ k: 'chest', x: e.at.x, z: e.at.z + 1.2, y: 0, t: 0 }); g.zone(e.at.x, e.at.z, 7, 0, { foe: 120, kind: 'light' }); return true; } }, over() {} },
  { id: 'murk', name: 'Blind Fog', goal: 'The dark pays double dewdrops', dur: 20, win: 'The fog lifts', start(g) { g.murk = 1; g.xpk = 2; }, tick() {}, over(g) { g.murk = 0; g.xpk = 1; return true; } },
  { id: 'frenzy', name: 'Hungry Moon', goal: 'Foes run faster, your weapons fire twice as fast', dur: 20, win: 'The moon is fed', start(g) { g.foeK = 1.35; g.wepK = 2; }, tick() {}, over(g) { g.foeK = 1; g.wepK = 1; return true; } },
  { id: 'flies', name: 'Firefly Trail', goal: 'Gather every light in time', dur: 24, win: 'The lights settle in your lamp', lose: 'The lights scatter',
    start(g, e) { let a = random() * TAU, x = g.p.x, z = g.p.z; e.l = []; for (let i = 0; i < 9; i++) { a += rnd(-0.75, 0.75); x += cos(a) * 3.7; z += sin(a) * 3.7; e.l.push({ x, z }); } }, tick(g, e) { e.l = e.l.filter((q) => { if (dist(g, q) > 1.5) return true; g.fx.gem({ x: q.x, y: 1, z: q.z, v: 5 }); g.heal(3); return false; }); e.k = 1 - e.l.length / 9; let b = null; for (const q of e.l) if (!b || dist(g, q) < dist(g, b)) b = q; e.at = b; if (!e.l.length) { g.heal(25); g.gain(g.need); return true; } }, over() {} },
  { id: 'whirl', name: 'Undertow', goal: 'Lead them into it, do not fall in', dur: 17, win: 'The water closes',
    start(g, e) { e.at = spot(g, 7); e.r = 8.5; e.n = 0; }, tick(g, e, dt) { const w = min(1, e.t / 2) * min(1, (17 - e.t) / 1.5), pull = (o, f) => { const dx = e.at.x - o.x, dz = e.at.z - o.z, D = hypot(dx, dz) || 1; if (D > e.r) return D; const k = f * w * (1 - D / e.r * 0.7) * dt / D; o.x += (dx - dz * 0.7) * k; o.z += (dz + dx * 0.7) * k; return D; }; const D = pull(g.p, 3.1); for (const f of g.foes) if (!f.d.boss) pull(f, 5.5); if ((e.n -= dt) < 0) { e.n = 0.3; g.near(e.at.x, e.at.z, 1.7, (f) => g.hit(f, f.d.boss ? 20 : 26 * hpScale(g.t), 0, 0, 'omen')); if (D < 1.5) g.hurt(11); } }, over: () => true },
  { id: 'ring', name: 'The Closing Ring', goal: 'Break out', dur: 13, win: 'You are through', start(g) { const n = 26 + min(18, floor(g.t / 16)), t = g.map.waves[max(0, min(9, floor(g.t / 60)) - 1)][0]; for (let i = 0; i < n; i++) { const a = i / n * TAU; g.spawn(t, g.p.x + cos(a) * 10.5, g.p.z + sin(a) * 9); } }, tick() {}, over: () => true },
  { id: 'hunt', name: 'Three Marked', goal: 'Bring down all three', dur: 45, win: 'The marks are paid', lose: 'The marked slip into the crowd',
    start(g, e) { const L = g.map.waves[min(9, floor(g.t / 60))].filter((q) => q !== 'bloat' && q !== 'tad'), t = L.length ? L[floor(random() * L.length)] : g.map.grunt; e.f = [0, 1, 2].map((i) => { const a = i / 3 * TAU + random(); return g.spawn(t, g.p.x + cos(a) * 12, g.p.z + sin(a) * 10, { mark: true }); }).filter(Boolean); }, tick(g, e) { const L = e.f.filter((q) => q.hp > 0); e.k = 1 - L.length / 3; let b = null; for (const q of L) if (!b || dist(g, q) < dist(g, b)) b = q; e.at = b; if (!L.length) { g.drops.push({ k: 'chest', x: g.p.x + 1.6, z: g.p.z, y: 0, t: 0 }); return true; } }, over(g, e) { for (const q of e.f) q.mark = false; } },
];

// what the ferryman offers: every deal costs something
export const DEALS = [
  { id: 'glass', name: 'A Sharper Lamp', cost: 'Lose 20 maximum health', gain: '+18% damage', ok: (g) => g.p.max > 60, go(g) { g._stat('hp', -20); g._stat('might', 0.18); } },
  { id: 'twin', name: 'Borrowed Skill', cost: 'Pay 40 health', gain: 'Two weapon levels, his choice', ok: (g) => g.p.hp > 45 && g.w.some((w) => w.lv < 6), go(g) { g.p.hp -= 40; for (let i = 0; i < 2; i++) { const o = g._pool().filter((q) => q.kind === 'w' && q.lv > 1); if (o.length) g.take(o[floor(random() * o.length)]); } } },
  { id: 'oil', name: 'A Full Flask', cost: 'Lose your dewdrop progress', gain: 'Restore all health, +15 maximum', ok: () => true, go(g) { g.xp = 0; g._stat('hp', 15); g.heal(999); } },
  { id: 'sandals', name: 'Lighter Boots', cost: 'Lose 6% damage', gain: '+14% move speed', ok: () => true, go(g) { g._stat('might', -0.06); g._stat('speed', 0.14); } },
  { id: 'wide', name: 'A Wider Dark', cost: 'Lose 7% move speed', gain: '+16% area', ok: () => true, go(g) { g._stat('speed', -0.07); g._stat('area', 0.16); } },
  { id: 'lode', name: 'Loaded Dice', cost: 'Pay 15 health', gain: '3 more draws', ok: (g) => g.p.hp > 20, go(g) { g.p.hp -= 15; g.rerolls += 3; } },
];
export const deals = (g) => { const o = DEALS.filter((d) => d.ok(g)); for (let i = o.length - 1; i > 0; i--) { const j = floor(random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o.slice(0, 3); };
