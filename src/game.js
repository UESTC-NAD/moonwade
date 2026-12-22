// Simulation. Knows nothing about rendering: it talks to `fx` (view) and `on` (events).
import { RUN, KEEPERS, WEAPONS, CHARMS, FOES, WAVES, ELITES, BOSSES, STAGES, MAXW, MAXC, WL, CL, hpScale, xpNeed } from './data.js';
import { MAPS } from './maps.js';
import { OMENS, deals } from './events.js';

const { sin, cos, PI, hypot, atan2, random, min, max, floor } = Math;
const TAU = PI * 2, rnd = (a, b) => a + (b - a) * random(), pick = (a) => a[floor(random() * a.length)];
const turn = (a, b, k) => { let d = ((b - a + PI) % TAU + TAU) % TAU - PI; return a + max(-k, min(k, d)); };
const HC = 2, HN = 64; // spatial hash

export class Game {
  constructor(fx, on) { this.fx = fx; this.on = on; this.head = new Int32Array(HN * HN); this.next = new Int32Array(1200); this.map = MAPS[0]; this.reset(KEEPERS[0]); }
  reset(keeper) {
    this.keeper = keeper; this.state = 'title'; this.t = 0; this.clock = 0;
    this.p = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0, face: 0, hp: 100, max: 100, inv: 0, walk: 0, phase: 0, hurt: 0, scale: 1 };
    this.s = { might: 1, area: 1, haste: 0, amount: 0, speed: 1, hp: 100, regen: 0, magnet: 1 };
    this.foes = []; this.dead = []; this.bolts = []; this.rings = []; this.orbs = []; this.koi = []; this.beams = []; this.lotus = []; this.cranes = []; this.arcs = []; this.shots = []; this.drops = []; this.lamps = [];
    this.w = []; this.c = {}; this.level = 1; this.xp = 0; this.need = xpNeed(1); this.pending = 0; this.kills = 0; this.lit = 0; this.rerolls = 2; this.spawnT = 0; this.lampT = 6; this.swarmT = 8; this.ei = 0; this.bi = 0; this.si = 0; this.boss = null; this.dmgBy = {}; this.zones = []; this.pods = []; this.podT = 1; this.ventT = 5; this.omen = null; this.omenT = 48; this.bag = []; this.murk = 0; this.xpk = 1; this.foeK = 1; this.wepK = 1; this.omens = 0;
  }
  start(keeper) {
    this.reset(keeper); this.state = 'play'; for (const k in keeper.stat) this._stat(k, keeper.stat[k]); this.p.hp = this.p.max; this.addWeapon(keeper.start); this.on.start?.();
  }
  _stat(k, v) { if (k === 'might' || k === 'area' || k === 'speed' || k === 'magnet') this.s[k] += v; else if (k === 'hp') { this.s.hp += v; this.p.max = this.s.hp; this.p.hp = min(this.p.max, this.p.hp + max(0, v)); } else this.s[k] += v; }

  // ---------------------------------------------------------------- upgrades
  addWeapon(id) { const d = WEAPONS[id]; this.w.push({ id, lv: 1, evo: false, st: { ...d.base }, t: 0.4, a: 0 }); }
  weapon(id) { return this.w.find((q) => q.id === id); }
  _pool() {
    const o = [];
    for (const w of this.w) { const d = WEAPONS[w.id]; if (w.lv < WL) o.push({ kind: 'w', id: w.id, lv: w.lv + 1, name: d.name, text: d.ups[w.lv - 1][0], wt: 1.25 }); else if (!w.evo && this.c[d.charm]) o.push({ kind: 'evo', id: w.id, name: d.evo.name, text: d.evo.desc, wt: 100 }); }
    if (this.w.length < MAXW) for (const id in WEAPONS) if (!this.weapon(id)) o.push({ kind: 'w', id, lv: 1, name: WEAPONS[id].name, text: WEAPONS[id].desc, wt: this.w.length < 3 ? 1.1 : 0.7 });
    const nc = Object.keys(this.c).length;
    for (const id in CHARMS) { const l = this.c[id] || 0, d = CHARMS[id]; if (l < (d.max || CL) && (l || nc < MAXC)) { const pair = this.w.some((w) => WEAPONS[w.id].charm === id && !w.evo); o.push({ kind: 'c', id, lv: l + 1, name: d.name, text: d.desc, wt: pair && !l ? 1.15 : 0.7, pair: pair && !l ? this.w.find((w) => WEAPONS[w.id].charm === id).id : null }); } }
    return o;
  }
  choices(n = 3) {
    const o = this._pool(), r = [];
    while (r.length < n && o.length) { let s = o.reduce((a, q) => a + q.wt, 0) * random(), i = 0; while (i < o.length - 1 && (s -= o[i].wt) > 0) i++; r.push(o.splice(i, 1)[0]); }
    if (!r.length) r.push({ kind: 'heal', id: 'heal', name: 'Lamp Oil', text: 'Restore 40 health' });
    return r;
  }
  take(o) {
    if (o.kind === 'heal') this.heal(40);
    else if (o.kind === 'evo') { const w = this.weapon(o.id), a = WEAPONS[o.id].evo.add; w.evo = true; for (const k in a) w.st[k] = (w.st[k] || 0) + a[k]; w.t = 0; this.fx.evolve(this.p.x, this.p.z, WEAPONS[o.id].col); }
    else if (o.kind === 'w') { const w = this.weapon(o.id); if (!w) this.addWeapon(o.id); else { w.lv++; const a = WEAPONS[o.id].ups[w.lv - 2][1]; for (const k in a) w.st[k] = (w.st[k] || 0) + a[k]; } }
    else { this.c[o.id] = (this.c[o.id] || 0) + 1; const a = CHARMS[o.id].stat; for (const k in a) this._stat(k, a[k]); }
    this.on.build?.();
  }
  resume() { this.state = 'play'; this.p.inv = max(this.p.inv, 0.8); if (this.pending) { this.pending--; this._levelUp(); } }
  _levelUp() { this.state = 'level'; this.on.level(this.choices()); }
  gain(v) { this.xp += v * this.xpk; while (this.xp >= this.need) { this.xp -= this.need; this.level++; this.need = xpNeed(this.level); this.pending++; } if (this.pending && this.state === 'play') { this.pending--; this.fx.levelUp(this.p.x, this.p.z); this._levelUp(); } }
  _still() { for (const k of ['bolts', 'rings', 'orbs', 'koi', 'beams', 'lotus', 'cranes', 'shots', 'arcs', 'zones', 'pods']) this[k] = []; this._endOmen(); this.w.forEach((w) => (w.q = 0)); }
  heal(v) { const p = this.p, a = min(v, p.max - p.hp); p.hp += a; if (v > 3) this.fx.heal(p.x, p.z); }

  // ---------------------------------------------------------------- foes
  spawn(type, x, z, o = {}) {
    if (this.foes.length > 620) return null; const d = FOES[type], k = o.hp ? o.hp / d.hp : hpScale(this.t) * (this.map.thin || 1) * (o.elite ? 9 : 1) * (o.mark ? 5 : 1), H = o.boss ? BOSSES[o.slot].hp * hpScale(this.t) * 0.45 : d.hp * k;
    const e = { type, d, x, z, y: d.y || 0, vx: 0, vz: 0, hp: H, max: H, mark: !!o.mark, name: o.boss?.name, line2: o.boss?.line, tc: o.boss?.tint || this.map.tint?.[type], hy: 0, yaw: atan2(this.p.x - x, this.p.z - z), ph: random() * TAU, flash: 0, kx: 0, kz: 0, born: 0, st: 0, stT: rnd(1.5, 4), elite: !!o.elite, s: (d.s || 1) * (o.elite ? 1.75 : o.mark ? 1.4 : rnd(0.9, 1.12)), r: d.r * (o.elite ? 1.6 : o.mark ? 1.3 : 1), cd: {}, slow: 0, line: o.line || null, hitT: 0, tint: rnd(0.82, 1.18), life: 0 };
    if (d.boss) { e.s = d.s; this.boss = e; } this.foes.push(e); if (!o.quiet) this.fx.rise(x, z, e.r, !!d.boss || e.elite); return e;
  }
  _edge() { const a = random() * TAU, vx = this.p.vx, vz = this.p.vz, b = hypot(vx, vz) > 1 && random() < 0.45 ? atan2(vz, vx) + rnd(-0.9, 0.9) : a; return [this.p.x + cos(b) * rnd(17.5, 20), this.p.z + sin(b) * (sin(b) > 0 ? rnd(10.5, 13) : rnd(15, 18))]; }
  _director(dt) {
    const m = min(WAVES.length - 1, floor(this.t / 60)), W = WAVES[m], F = this.map.waves[m]; this.spawnT -= dt;
    if (this.spawnT <= 0) { this.spawnT = W.gap; const need = W.min - this.foes.length, n = need > 0 ? min(6, 1 + floor(need / 12)) : 1; for (let i = 0; i < n; i++) this.spawn(pick(F), ...this._edge()); }
    if (W.swarm && (this.swarmT -= dt) <= 0) { this.swarmT = W.swarm; const a = random() * TAU, n = 9 + m * 2, cx = this.p.x - cos(a) * 21, cz = this.p.z - sin(a) * 17, L = hypot(cos(a), sin(a)); for (let i = 0; i < n; i++) { const o = rnd(-4.5, 4.5), b = rnd(-3, 3); this.spawn('moth', cx - sin(a) * o + cos(a) * b, cz + cos(a) * o + sin(a) * b, { quiet: true, line: [cos(a) / L, sin(a) / L] }); } }
    while (this.ei < ELITES.length && this.t >= ELITES[this.ei]) { this.ei++; const f = F.filter((q) => q !== 'tad' || F.length < 2); this.spawn(pick(f), ...this._edge(), { elite: true }); this.on.toast?.('Something large stirs', 'elite'); }
    while (this.bi < BOSSES.length && this.t >= BOSSES[this.bi].t) { const slot = this.bi++, q = this.map.boss[slot], b = this.spawn(q.type, this.p.x + rnd(-3, 3), this.p.z - 12, { boss: q, slot }); if (b) this.on.boss?.(b); }
    while (this.si < STAGES.length && this.t >= STAGES[this.si]) { const q = this.map.stages[this.si++]; this.on.stage?.(q); }
    this._omens(dt); this._hazards(dt);
    // stone lamps waiting to be lit
    if ((this.lampT -= dt) <= 0) { this.lampT = rnd(17, 24); this.lamps = this.lamps.filter((l) => hypot(l.x - this.p.x, l.z - this.p.z) < 55); if (this.lamps.filter((l) => !l.lit).length < 3) { const v = hypot(this.p.vx, this.p.vz) > 1, a = v ? atan2(this.p.vz, this.p.vx) + rnd(-0.6, 0.6) : random() * TAU; this.lamps.push({ x: this.p.x + cos(a) * 19, z: this.p.z + sin(a) * 17, lit: 0, yaw: random() * 6 }); } }
  }
  // ---------------------------------------------------------------- omens, zones and map hazards
  _omens(dt) {
    const e = this.omen; if (e) {
      e.t += dt; const won = e.o.tick(this, e, dt); if (this.omen !== e) return;
      if (won || e.t >= e.o.dur) { const ok = won || e.o.over(this, e); this.omen = null; this.omenT = rnd(34, 46); if (ok) { this.omens++; this.fx.omenEnd(true); if (e.o.win) this.on.toast?.(e.o.win, 'good'); } else { this.fx.omenEnd(false); if (e.o.lose) this.on.toast?.(e.o.lose); } this.on.omen?.(null); }
      return;
    }
    const nb = BOSSES[this.bi]; if (this.boss || (nb && nb.t - this.t < 14) || this.t > RUN - 40) return; if ((this.omenT -= dt) <= 0) this.beginOmen();
  }
  beginOmen(id) {
    if (!id) { if (!this.bag.length) this.bag = OMENS.map((o) => o.id).sort(() => random() - 0.5); const gentle = (q) => !['ring', 'hunt', 'frenzy', 'murk'].includes(q), i = this.t < 120 ? this.bag.findIndex(gentle) : this.bag.length - 1; id = this.bag.splice(max(0, i), 1)[0]; }
    const o = OMENS.find((q) => q.id === id), e = (this.omen = { o, t: 0, n: 0, k: null, at: null }); o.start?.(this, e); this.fx.omen(o.id); this.on.omen?.(e);
  }
  _endOmen() { const e = this.omen; if (e) { e.o.over(this, e); this.omen = null; this.on.omen?.(null); } this.murk = 0; this.xpk = this.foeK = this.wepK = 1; }
  trade() { this.state = 'trade'; this.on.trade?.(deals(this)); }
  // a circle on the water: warns for `delay`, bursts, then may burn for `dur`
  zone(x, z, r, delay, o = {}) { if (this.zones.length < 70) this.zones.push({ x, z, r, delay, t: 0, tick: 0, dmg: 0, foe: 0, dur: 0, kind: 'fire', ...o }); }
  _zones(dt) {
    const p = this.p, hs = hpScale(this.t); let n = 0; for (const z of this.zones) {
      z.t += dt; if (z.t >= z.delay) {
        if (!z.on) { z.on = true; if (!z.quiet) this.fx.zone(z); if (z.foe) this.near(z.x, z.z, z.r, (e) => { this.hit(e, z.foe * hs * 0.5, (e.x - z.x) * 2, (e.z - z.z) * 2, 'omen'); }); if (z.dmg && !z.dur && hypot(p.x - z.x, p.z - z.z) < z.r + 0.2) this.hurt(z.dmg); if (z.gem && random() < z.gem) this._gem(z.x, z.z, 5); }
        if (z.dur && (z.tick -= dt) <= 0) { z.tick = 0.4; if (z.dmg && hypot(p.x - z.x, p.z - z.z) < z.r) this.hurt(z.dmg); if (z.burn) this.near(z.x, z.z, z.r, (e) => { e.slow = 0.6; this.hit(e, z.burn * hs * 0.5, 0, 0, 'omen'); }); }
      } if (z.t < z.delay + z.dur) this.zones[n++] = z;
    } this.zones.length = n;
  }
  _hazards(dt) {
    const p = this.p, m = this.map; if (m.vents && (this.ventT -= dt) <= 0) { this.ventT = rnd(1.5, 2.6); for (let i = 0; i < 2; i++) this.zone(p.x + p.vx * 0.8 + rnd(-6, 6), p.z + p.vz * 0.8 + rnd(-5, 5), 1.8, 1.35, { dmg: 11, foe: 80, kind: 'fire' }); }
    if (m.pod) { this.pods = this.pods.filter((q) => !q.gone && hypot(q.x - p.x, q.z - p.z) < 34); if ((this.podT -= dt) <= 0) { this.podT = 1.6; if (this.pods.length < 9) { const a = random() * TAU, R = rnd(11, 21); this.pods.push({ x: p.x + cos(a) * R, z: p.z + sin(a) * R, ph: random() * 6, vx: rnd(-0.35, 0.35), vz: rnd(-0.35, 0.35), fuse: 0 }); } }
      for (const q of this.pods) { q.x += q.vx * dt; q.z += q.vz * dt; if (q.fuse) { if ((q.fuse -= dt) <= 0) { q.gone = true; if (m.pod === 'lamp') this.zone(q.x, q.z, 3.1, 0, { foe: 70, kind: 'fire' }); else this.zone(q.x, q.z, 2.9, 0, { foe: 22, burn: 13, dur: 3.2, kind: 'spore' }); } } else if (hypot(q.x - p.x, q.z - p.z) < 1.05) { q.fuse = 0.42; this.fx.pod(q); } } }
  }
  _hash() { this.head.fill(-1); const f = this.foes; for (let i = 0; i < f.length; i++) { const e = f[i], c = (floor(e.x / HC) & (HN - 1)) + (floor(e.z / HC) & (HN - 1)) * HN; this.next[i] = this.head[c]; this.head[c] = i; } }
  near(x, z, r, fn) { const a = floor((x - r - 1.6) / HC), b = floor((x + r + 1.6) / HC), c = floor((z - r - 1.6) / HC), d = floor((z + r + 1.6) / HC); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) for (let q = this.head[(i & (HN - 1)) + (j & (HN - 1)) * HN]; q >= 0; q = this.next[q]) { const e = this.foes[q]; if (!e || e.hp <= 0) continue; const D = hypot(e.x - x, e.z - z); if (D < r + e.r && fn(e, D) === true) return; } }
  nearest(x, z, R, skip) { let b = null, bd = R; for (const e of this.foes) { if (e.hp <= 0 || (skip && skip.has(e))) continue; const d = hypot(e.x - x, e.z - z) - e.r; if (d < bd) { bd = d; b = e; } } return b; }
  hit(e, dmg, kx, kz, src) {
    if (e.hp <= 0) return; const crit = random() < 0.07; let v = dmg * this.s.might * (crit ? 2 : 1) * rnd(0.9, 1.1); if (e.d.hits) v = 1; else if (e.d.armor && kx * sin(e.yaw) + kz * cos(e.yaw) < -0.05) { v *= 0.4; this.fx.clang(e); } e.hp -= v; e.flash = 1; const h = e.d.heavy ?? 1, k = e.elite ? h * 0.25 : h; e.kx += kx * k; e.kz += kz * k; this.dmgBy[src] = (this.dmgBy[src] || 0) + v; this.fx.hit(e, v, crit, src); if (e.hp <= 0) this.kill(e);
  }
  kill(e) {
    this.kills++; e.dt = 0; this.dead.push(e); if (this.dead.length > 90) this.dead.shift(); this.fx.die(e); const d = e.d; if (d.burst) for (let i = 0; i < 8; i++) this._shot(e.x, e.z, cos(i / 8 * TAU), sin(i / 8 * TAU), 3.8, d.dmg, [1.6, 0.6, 0.15]); if (d.brood) for (let i = 0; i < d.brood; i++) this.spawn('tad', e.x + rnd(-1, 1), e.z + rnd(-1, 1)); if (d.cloud && random() < d.cloud) this.zone(e.x, e.z, 1.3, 0.35, { dmg: 6, dur: 2.4, kind: 'mist' }); if (d.hits) return;
    if (e.elite || e.d.boss) { this.drops.push({ k: 'chest', x: e.x, z: e.z, y: 0, t: 0 }); const n = e.d.boss ? 24 : 7; for (let i = 0; i < n; i++) this._gem(e.x + rnd(-2, 2), e.z + rnd(-2, 2), e.d.boss ? 8 : 5); if (e === this.boss) { this.boss = null; this.on.bossDown?.(e); } }
    else { if (random() < 0.92) this._gem(e.x, e.z, e.mark ? 8 : e.d.xp); if (random() < 0.006) this.drops.push({ k: 'oil', x: e.x, z: e.z, y: 0, t: 0 }); }
  }
  _gem(x, z, v) { let n = 0; for (const d of this.drops) if (d.k === 'xp') n++; if (n > 320) { for (let i = 0; i < 12; i++) { const d = pick(this.drops); if (d.k === 'xp' && !d.go) { d.v += v; return; } } } this.drops.push({ k: 'xp', x, z, v, y: 0.6, vy: 2.5, t: random() * 6 }); }

  _foes(dt) {
    const p = this.p, f = this.foes; this._hash();
    for (let i = 0; i < f.length; i++) {
      const e = f[i], d = e.d; e.born += dt; e.life += dt; e.flash = max(0, e.flash - dt * 7); e.slow = max(0, e.slow - dt); if (e.born < 0.45 && !d.fly) { e.x += e.kx * dt; continue; }
      let dx = p.x - e.x, dz = p.z - e.z; const D = hypot(dx, dz) || 1; dx /= D; dz /= D; let sp = d.sp * (e.slow > 0 ? 0.45 : 1) * (1 + this.t / 2600) * this.foeK, wx = dx, wz = dz;
      if (e.line) { wx = e.line[0]; wz = e.line[1]; e.y = 1 + 0.35 * sin(e.life * 3 + e.ph); if (e.life > 11) e.gone = true; }
      else if (!d.boss && !e.elite && !e.mark && !d.flee && D > 27) { const q = this._edge(); e.x = q[0]; e.z = q[1]; e.born = d.fly ? 1 : 0; continue; }
      if (d.weave) { const w = sin(e.life * 3.4 + e.ph * 0.01 + i) * 0.95; wx = dx - dz * w; wz = dz + dx * w; }
      if (d.hop) { const h = (e.life * 1.5 + e.tint * 9) % 1; sp *= h < 0.62 ? 1.65 : 0.05; e.hy = h < 0.62 ? sin(h / 0.62 * PI) * 0.75 * e.s : 0; if (h >= 0.62 && !e.land) { e.land = 1; this.fx.land(e); } else if (h < 0.62) e.land = 0; }
      if (d.flee) { const w = sin(e.life * 1.3) * 0.9; wx = -dx - dz * w; wz = -dz + dx * w; if (D > 9) { wx = dx * 0.4 - dz; wz = dz * 0.4 + dx; } if (e.slow > 0) sp *= 1.4; }
      if (d.trail && (e.stT -= dt) < 0) { e.stT = 0.85; if (D < 15 && this.zones.length < 42) this.zone(e.x, e.z, 0.62, 0.3, { dmg: 6, dur: 2.2, kind: 'fire', quiet: true }); }
      if (d.wail && (e.stT -= dt) < 0) { e.stT = 3; let n = 0; this.near(e.x, e.z, 4.5, (o) => { if (o !== e && !o.d.boss && o.hp < o.max) { o.hp = min(o.max, o.hp + o.max * (o.elite ? 0.04 : 0.35)); n++; } }); if (n) this.fx.wail(e); }
      if (d.stalk && e.st === 0 && D < 6.5) { wx = -dz - dx * 0.25; wz = dx - dz * 0.25; }
      if (d.dash) { e.stT -= dt; if (e.st === 0 && e.stT < 0 && D < 8.5) { e.st = 1; e.stT = 0.65; e.dx = dx; e.dz = dz; this.fx.warn(e); } else if (e.st === 1) { sp = 0; if (e.stT < 0) { e.st = 2; e.stT = 0.5; } } else if (e.st === 2) { wx = e.dx; wz = e.dz; sp = d.dsp || 11.5; if (e.stT < 0) { e.st = 0; e.stT = rnd(2.6, 4.5); } } }
      if (d.shoot) { e.y = d.y + 0.2 * sin(e.life * 1.7 + e.ph); e.stT -= dt; if (D < 6.5) { wx = -dz * 0.7; wz = dx * 0.7; } if (e.stT < 0 && D < 11) { e.stT = rnd(3.4, 5.5); for (let q = 0; q < d.shoot; q++) { const a = atan2(dz, dx) + (q - (d.shoot - 1) / 2) * 0.32; this._shot(e.x, e.z, cos(a), sin(a), 4.2, d.dmg, d.sc || [0.9, 0.45, 1.5]); } } }
      if (d.boss) { const r = this._boss(e, dt, D, dx, dz); sp = r[0]; wx = r[1]; wz = r[2]; }
      const ac = min(1, dt * (this.map.slip && !d.fly ? 2.6 : 7)); e.vx += (wx * sp - e.vx) * ac; e.vz += (wz * sp - e.vz) * ac;
      // crowd separation
      let sx = 0, sz = 0, c = 0; if (!d.boss && !e.line) { const cx = floor(e.x / HC), cz = floor(e.z / HC); for (let j = -1; j <= 1 && c < 7; j++) for (let k = -1; k <= 1 && c < 7; k++) for (let q = this.head[((cx + k) & (HN - 1)) + ((cz + j) & (HN - 1)) * HN]; q >= 0 && c < 7; q = this.next[q]) { if (q === i) continue; const o = f[q], ax = e.x - o.x, az = e.z - o.z, l = hypot(ax, az), R = e.r + o.r; if (l < R && l > 0.001) { const w = (R - l) / l * (o.r > e.r ? 1.4 : 0.6); sx += ax * w; sz += az * w; c++; } } }
      const kd = Math.exp(-dt * 7); e.kx *= kd; e.kz *= kd; e.x += (e.vx + e.kx) * dt + sx * min(1, dt * 7); e.z += (e.vz + e.kz) * dt + sz * min(1, dt * 7);
      const v = hypot(e.vx, e.vz); if (v > 0.15) e.yaw = turn(e.yaw, atan2(e.vx, e.vz), dt * (d.boss ? 2.4 : 7)); else if (e.st === 1) e.yaw = turn(e.yaw, atan2(e.dx, e.dz), dt * 9); e.walk = min(1, v / d.sp); e.ph += dt * d.step * (0.35 + 0.65 * min(2, v / d.sp));
      e.hitT -= dt; if (d.dmg && D < e.r + 0.42 && e.hitT <= 0 && (d.y ? true : e.born > 0.5)) { e.hitT = 0.55; this.hurt(d.dmg * (e.elite ? 1.5 : 1) * (1 + this.t / 900)); }
    }
    for (let i = f.length - 1; i >= 0; i--) if (f[i].hp <= 0 || f[i].gone) { f[i] = f[f.length - 1]; f.pop(); }
    this._hash(); for (const e of this.dead) e.dt += dt; while (this.dead.length && this.dead[0].dt > 0.75 && (!this.dead[0].d.boss || this.dead[0].dt > 2.6)) this.dead.shift();
  }
  _boss(e, dt, D, dx, dz) {
    e.stT -= dt; let sp = e.d.sp, wx = dx, wz = dz;
    const C = e.d.col, late = this.t > 480 ? 1 : 0, ring = (n, v, off) => { for (let i = 0; i < n; i++) { const a = (i + off) / n * TAU; this._shot(e.x, e.z, cos(a), sin(a), v, 15, C); } }, K = { oni: 'fire', kiln: 'fire', mammoth: 'ice', morel: 'mist' }[e.type] || 'light';
    if (e.st === 0 && e.stT < 0) { e.k = pick(e.d.acts); if (e.k === 'charge' && e.k === e.lk && random() < 0.5) e.k = pick(e.d.acts); e.lk = e.k; e.st = 1; e.stT = e.k === 'charge' ? 0.9 : 0.7; e.dx = dx; e.dz = dz; if (e.k === 'charge') this.fx.warn(e, 14); }
    else if (e.st === 1) { sp = 0; if (e.stT < 0) { e.st = 2; e.stT = { charge: 1.05, spiral: 1.7 }[e.k] || 0.5; e.n = 0;
      if (e.k === 'spit') for (let i = -3; i <= 3; i++) { const a = atan2(dz, dx) + i * 0.24; this._shot(e.x + dx, e.z + dz, cos(a), sin(a), 5.6, 14, C); }
      if (e.k === 'ring') { ring(late ? 22 : 14, 4.4, random()); this.fx.stomp(e); }
      if (e.k === 'slam') { this.fx.stomp(e); for (let i = 1; i <= 7; i++) this.zone(e.x + dx * i * 1.9, e.z + dz * i * 1.9, 1.5, 0.45 + i * 0.12, { dmg: 18, kind: K }); }
      if (e.k === 'rain') { this.fx.stomp(e); for (let i = 0; i < 9; i++) this.zone(this.p.x + (i ? rnd(-6, 6) : this.p.vx * 0.5), this.p.z + (i ? rnd(-5, 5) : this.p.vz * 0.5), 1.6, 1.0 + i * 0.09, { dmg: K === 'mist' ? 7 : 16, dur: K === 'mist' ? 3 : e.type === 'kiln' ? 1.6 : 0, kind: K }); }
      if (e.k === 'call') for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; this.spawn(this.map.grunt, this.p.x + cos(a) * 8, this.p.z + sin(a) * 8); } } }
    else if (e.st === 2) { if (e.k === 'charge') { wx = e.dx; wz = e.dz; sp = late ? 13 : 12; this.fx.wake(e); } else sp = 0; if (e.k === 'spiral' && (e.n -= dt) < 0) { e.n = 0.12; e.sa = (e.sa || 0) + 0.42; for (let i = 0; i < 3; i++) this._shot(e.x, e.z, cos(e.sa + i * TAU / 3), sin(e.sa + i * TAU / 3), 4.3, 13, C); } if (e.stT < 0) { e.st = 0; e.stT = rnd(1.8, 3.2); } }
    if (D > 24) { e.x = this.p.x - dx * 16; e.z = this.p.z - dz * 14; e.born = 0; this.fx.rise(e.x, e.z, e.r, true); } return [sp, wx, wz];
  }
  _shot(x, z, dx, dz, sp, dmg, c) { if (this.shots.length < 220) this.shots.push({ x, z, y: 0.9, vx: dx * sp, vz: dz * sp, t: 0, dmg, c }); }
  hurt(v) { const p = this.p; if (p.inv > 0 || this.state !== 'play' || this.god) return; p.hp -= v * (this.map.soft || 1); p.inv = 0.22; p.hurt = 1; this.fx.hurt(p.x, p.z); if (p.hp <= 0) { p.hp = 0; this.state = 'dead'; this._over = true; this.fx.playerDie(p.x, p.z); this.on.end?.(false); } }

  // ---------------------------------------------------------------- weapons
  _weapons(dt) {
    const p = this.p, S = this.s, F = this.foes;
    for (const w of this.w) {
      const s = w.st, cd = s.cd ? max(0.2, s.cd * (1 - min(0.5, S.haste))) : 0, A = S.area; w.t -= dt * this.wepK;
      switch (w.id) {
        case 'ember': if (w.q > 0 && (w.qt -= dt) <= 0) { w.q--; w.qt = 0.07; const e = this.nearest(p.x, p.z, 14), a = (e ? atan2(e.z - p.z, e.x - p.x) : random() * TAU) + (w.evo ? rnd(-0.5, 0.5) : rnd(-0.22, 0.22)), v = w.evo ? 11 : 13.5; this.bolts.push({ x: p.lx ?? p.x, z: p.lz ?? p.z, y: 1.5, vx: cos(a) * v, vz: sin(a) * v, v, t: 0, dmg: s.dmg, pierce: s.pierce, boom: s.boom * A, evo: w.evo, hits: new Set() }); this.fx.cast('ember', p.x, p.z); } if (w.t <= 0 && F.length) { w.t = cd; w.q = s.n + S.amount; w.qt = 0; } break;
        case 'tide': if (w.t <= 0) { w.t = cd; for (let i = 0; i < s.n + (S.amount > 1 ? 1 : 0); i++) this.rings.push({ x: p.x, z: p.z, r: 0.3, R: s.size * A * (i ? 1.15 : 1), wait: i * 0.32, dmg: s.dmg, push: s.push, evo: w.evo, hits: new Set() }); } break;
        case 'wisp': { w.a += dt * s.spin; const n = s.n + S.amount, tot = n * (s.court ? 2 : 1); if (this.orbs.length !== tot) this.orbs = Array.from({ length: tot }, () => ({ x: p.x, z: p.z, y: 0.9 })); for (let i = 0; i < tot; i++) { const o = this.orbs[i], c = i >= n, a = (c ? -w.a * 0.8 : w.a) + (i % n) / n * TAU, R = (s.size + (c ? 1.7 : 0)) * A * (1 + 0.06 * sin(this.clock * 2 + i)); o.x = p.x + cos(a) * R; o.z = p.z + sin(a) * R; o.y = 0.85 + 0.2 * sin(this.clock * 3 + i * 2); o.evo = c; this.near(o.x, o.z, 0.42 * A, (e) => { if ((e.cd.wisp || 0) < this.clock) { e.cd.wisp = this.clock + (s.court ? 0.35 : s.hit); this.hit(e, s.dmg, (e.x - p.x) * 1.3, (e.z - p.z) * 1.3, 'wisp'); } }); } break; }
        case 'koi': { const n = s.n + S.amount; while (this.koi.length < n) this.koi.push({ x: p.x, z: p.z, yaw: random() * 6, tgt: null, ph: random() * 6, y: 0.25 });
          this.koi.forEach((k, i) => { const far = hypot(k.x - p.x, k.z - p.z); if (far > 26) { k.x = p.x; k.z = p.z; k.warp = 1; } if (!k.tgt || k.tgt.hp <= 0 || k.tgt.gone || hypot(k.tgt.x - p.x, k.tgt.z - p.z) > 10 || far > 11) { k.tgt = null; if (far < 9) { let b = null, bs = 1e9; for (let q = 0; q < 14 && F.length; q++) { const e = pick(F), D = hypot(e.x - p.x, e.z - p.z), sc = hypot(e.x - k.x, e.z - k.z) + D * 0.5; if (D < 9 && sc < bs && e.hp > 0) { b = e; bs = sc; } } k.tgt = b; } }
            const oa = this.clock * 1.5 + i / n * TAU, tx = k.tgt ? k.tgt.x : p.x + cos(oa) * 2.6, tz = k.tgt ? k.tgt.z : p.z + sin(oa) * 2.6, v = s.speed * (k.tgt ? 1 : 0.62); k.yaw = turn(k.yaw, atan2(tx - k.x, tz - k.z), dt * (k.tgt ? 7.5 : 5)); k.v = v; k.x += sin(k.yaw) * v * dt; k.z += cos(k.yaw) * v * dt; k.ph += dt * v * 1.5; k.evo = w.evo; k.size = s.size * A; if (k.tgt && hypot(tx - k.x, tz - k.z) < 0.7) k.tgt = null;
            this.near(k.x, k.z, 0.5 * s.size * A, (e) => { if ((e.cd['k' + i] || 0) < this.clock) { e.cd['k' + i] = this.clock + 0.38; this.hit(e, s.dmg, sin(k.yaw) * 3, cos(k.yaw) * 3, 'koi'); } }); }); break; }
        case 'moon': if (w.t <= 0 && F.length) { w.t = cd; for (let i = 0; i < s.n + S.amount; i++) { let e = null; for (let q = 0; q < 10; q++) { const c = pick(F); if (hypot(c.x - p.x, c.z - p.z) < 10.5) { e = c; break; } } const x = e ? e.x + e.vx * 0.3 : p.x + rnd(-6, 6), z = e ? e.z + e.vz * 0.3 : p.z + rnd(-6, 6); this.beams.push({ x, z, t: -0.32 - i * 0.11, r: s.size * A, dmg: s.dmg, linger: s.linger ? 1.6 : 0, tick: 0 }); } } break;
        case 'lotus': if (w.t <= 0) { w.t = cd; for (let i = 0; i < s.n + S.amount; i++) { const e = random() < 0.65 ? this.nearest(p.x + rnd(-5, 5), p.z + rnd(-5, 5), 7) : null, a = random() * TAU, R = rnd(1.8, 5); this._lotus(e ? e.x : p.x + cos(a) * R, e ? e.z : p.z + sin(a) * R, s, 1); } } break;
        case 'crane': if (w.t <= 0) { const mk = (a, b) => this.cranes.push({ x: p.x, z: p.z, y: 1.1, a, bend: b, t: 0, dmg: s.dmg, R: s.range * A, r: s.size * A, hits: {}, ph: random() * 6, spiral: !!s.spiral, yaw: a, dur: s.spiral ? 1.75 : 1.5 }); if (s.spiral) { w.t = 0.5 / (s.n + S.amount) * (1 - min(0.5, S.haste)) + 0.03; w.a += 0.83; mk(w.a, 1); } else { w.t = cd; const n = s.n + S.amount, b = p.face; for (let i = 0; i < n; i++) mk(b + (i - (n - 1) / 2) * min(0.5, TAU / n), i % 2 ? 1 : -1); } this.fx.cast('crane', p.x, p.z); } break;
        case 'storm': if (w.t <= 0 && F.length) { w.t = cd; const used = new Set(); for (let i = 0; i < s.n + S.amount; i++) { let e = this.nearest(p.x + rnd(-3, 3) * i, p.z + rnd(-3, 3) * i, 9.5, used), px = p.lx ?? p.x, pz = p.lz ?? p.z, py = 1.9; for (let j = 0; e && j <= s.jumps; j++) { used.add(e); this.arcs.push({ a: [px, py, pz], b: [e.x, e.y + 0.7, e.z], t: 0, seed: random() * 99 }); this.fx.zap(e.x, e.z); const ex = e.x, ez = e.z; this.hit(e, s.dmg, 0, 0, 'storm'); if (s.shock) this.near(ex, ez, s.shock * A, (o) => { if (!used.has(o)) this.hit(o, s.dmg * 0.4, 0, 0, 'storm'); }); px = ex; pz = ez; py = 0.7; e = this.nearest(px, pz, 4.6, used); } } } break;
      }
    }
  }
  _lotus(x, z, s, k) { if (this.lotus.length < 40) { this.lotus.push({ x, z, t: 0, dur: s.dur * (k < 1 ? 0.5 : 1), r: s.size * this.s.area * k, dmg: s.dmg * k, burst: s.burst * k, seeds: k === 1 ? s.seeds || 0 : 0, tick: 0, s, k }); } }
  _projectiles(dt) {
    const p = this.p, keep = (a, f) => { let n = 0; for (let i = 0; i < a.length; i++) if (f(a[i])) a[n++] = a[i]; a.length = n; };
    keep(this.bolts, (b) => {
      b.t += dt; const e = this.nearest(b.x, b.z, 5, b.hits); if (e) { const a = turn(atan2(b.vz, b.vx), atan2(e.z - b.z, e.x - b.x), dt * 5); b.vx = cos(a) * b.v; b.vz = sin(a) * b.v; } b.x += b.vx * dt; b.z += b.vz * dt; b.y += (0.75 - b.y) * min(1, dt * 5); let live = b.t < 1.5;
      this.near(b.x, b.z, b.evo ? 0.8 : 0.28, (e) => { if (b.hits.has(e)) return; b.hits.add(e); const ex = e.x, ez = e.z; this.hit(e, b.dmg, b.vx * 0.32, b.vz * 0.32, 'ember'); this.near(ex, ez, b.boom, (o) => { if (o !== e) { b.evo && b.hits.add(o); this.hit(o, b.dmg * 0.45, (o.x - ex) * 2, (o.z - ez) * 2, 'ember'); } }); this.fx.burst(ex, ez, b.boom, b.evo); if (b.pierce-- <= 0) { live = false; return true; } }); return live; });
    keep(this.rings, (r) => {
      if ((r.wait -= dt) > 0) return true; if (!r.on) { r.on = true; r.x = p.x; r.z = p.z; this.fx.cast('tide', p.x, p.z); } r.r += dt * (6 + r.R * 1.1); this.fx.ring(r);
      this.near(r.x, r.z, r.r, (e, D) => { if (r.hits.has(e) || D < r.r - 1.5 - e.r) return; r.hits.add(e); const l = D || 1; this.hit(e, r.dmg, (e.x - r.x) / l * r.push, (e.z - r.z) / l * r.push, 'tide'); }); if (r.r >= r.R && r.evo) for (const d of this.drops) if (d.k === 'xp' && hypot(d.x - r.x, d.z - r.z) < r.R) d.go = true; return r.r < r.R; });
    keep(this.beams, (b) => { b.t += dt; if (b.t >= 0 && !b.hit) { b.hit = true; this.fx.beam(b.x, b.z, b.r); this.near(b.x, b.z, b.r, (e) => this.hit(e, b.dmg, (e.x - b.x) * 2, (e.z - b.z) * 2, 'moon')); } if (b.linger && b.t > 0 && b.t < b.linger && (b.tick -= dt) < 0) { b.tick = 0.35; this.near(b.x, b.z, b.r, (e) => this.hit(e, b.dmg * 0.22, 0, 0, 'moon')); } return b.t < max(0.5, b.linger + 0.3); });
    keep(this.lotus, (l) => { l.t += dt; if (l.t > 0.5 && (l.tick -= dt) < 0) { l.tick = 0.45; this.near(l.x, l.z, l.r, (e) => { e.slow = 0.6; this.hit(e, l.dmg, 0, 0, 'lotus'); }); } if (l.t > l.dur) { this.fx.petals(l.x, l.z, l.r); this.near(l.x, l.z, l.r * 1.15, (e) => this.hit(e, l.burst, (e.x - l.x) * 2.5, (e.z - l.z) * 2.5, 'lotus')); for (let i = 0; i < l.seeds; i++) { const a = i / l.seeds * TAU + random(); this._lotus(l.x + cos(a) * l.r * 1.3, l.z + sin(a) * l.r * 1.3, l.s, 0.6); } return false; } return true; });
    keep(this.cranes, (c) => { c.t += dt; const q = c.t / c.dur, ox = c.x, oz = c.z; if (c.spiral) { const R = c.R * q, a = c.a + q * 3.4; c.x = p.x + cos(a) * R; c.z = p.z + sin(a) * R; } else { const R = sin(q * PI) * c.R, a = c.a + c.bend * (q - 0.5) * 1.5; c.x = p.x + cos(a) * R; c.z = p.z + sin(a) * R; } c.yaw = atan2(c.x - ox, c.z - oz); c.ph += dt * 15; c.y = 1.05 + sin(q * PI) * 0.35; this.near(c.x, c.z, c.r, (e) => { if ((e.cd.crane || 0) < this.clock) { e.cd.crane = this.clock + 0.28; this.hit(e, c.dmg, (e.x - ox) * 1.6, (e.z - oz) * 1.6, 'crane'); } }); return q < 1; });
    keep(this.arcs, (a) => (a.t += dt) < 0.24);
    keep(this.shots, (s) => { s.t += dt; s.x += s.vx * dt; s.z += s.vz * dt; if (hypot(s.x - p.x, s.z - p.z) < 0.5) { this.hurt(s.dmg); this.fx.splash(s.x, s.z, 0.6); return false; } return s.t < 5; });
  }
  _drops(dt) {
    const p = this.p, R = 1.9 * this.s.magnet; let n = 0;
    for (const d of this.drops) {
      d.t += dt; const D = hypot(d.x - p.x, d.z - p.z); if (d.k === 'xp') { if (d.y > 0.12 || d.vy > 0) { d.vy -= 9 * dt; d.y = max(0.12, d.y + d.vy * dt); if (d.y <= 0.12) d.vy = 0; } if (D < R) d.go = true; if (d.go) { d.sp = min(24, (d.sp ?? -3) + dt * 34); const k = d.sp * dt / (D || 1); d.x += (p.x - d.x) * k; d.z += (p.z - d.z) * k; d.y += (0.9 - d.y) * min(1, dt * 8); if (D < 0.55 || (k > 0 && D < d.sp * dt + 0.3)) { this.fx.gem(d); this.gain(d.v); continue; } } }
      else if (D < 1.1 && this.state === 'play') { this._pickup(d); continue; }
      this.drops[n++] = d;
    }
    this.drops.length = n;
    for (const l of this.lamps) if (!l.lit && hypot(l.x - p.x, l.z - p.z) < 1.7) { l.lit = 0.01; this.lit++; this.fx.lampLit(l.x, l.z); this.near(l.x, l.z, 6, (e) => this.hit(e, 60, (e.x - l.x) * 1.5, (e.z - l.z) * 1.5, 'lamp')); const r = random(), a = random() * TAU; this.drops.push({ k: r < 0.5 ? 'oil' : r < 0.78 ? 'shell' : 'bell', x: l.x + cos(a) * 1.9, z: l.z + sin(a) * 1.9, y: 0, t: 0 }); } else if (l.lit) l.lit = min(1, l.lit + dt * 1.5);
  }
  _pickup(d) {
    const p = this.p; this.fx.pickup(d.k, d.x, d.z);
    if (d.k === 'oil') { this.heal(30); this.on.toast?.('Lamp oil: +30 health'); } else if (d.k === 'shell') { for (const q of this.drops) if (q.k === 'xp') q.go = true; this.on.toast?.('Siren shell: every dewdrop answers'); }
    else if (d.k === 'bell') { this.on.toast?.('Drowned bell: the lake falls silent'); for (const e of [...this.foes]) if (hypot(e.x - p.x, e.z - p.z) < 17) this.hit(e, e.d.boss ? e.max * 0.05 : e.elite ? e.max * 0.3 : 1e6, 0, 0, 'bell'); }
    else if (d.k === 'chest') { const got = [], n = random() < 0.12 ? 3 : random() < 0.35 ? 2 : 1; for (let i = 0; i < n; i++) { const o = this._pool().filter((q) => q.kind === 'evo' || q.lv > 1), e = o.find((q) => q.kind === 'evo') || (o.length ? pick(o) : this.choices(1)[0]); this.take(e); got.push(e); } this.state = 'chest'; this.on.chest(got); }
  }

  // ---------------------------------------------------------------- tick
  tick(dt, mx, mz) {
    this.clock += dt; const p = this.p; p.hurt = max(0, p.hurt - dt * 2.2);
    if (this.state === 'play') {
      this.t += dt; p.inv -= dt; const l = hypot(mx, mz), v = 4.35 * this.s.speed, k = min(1, dt * (this.map.slip ? 2.7 : 11)); if (l > 1) { mx /= l; mz /= l; } p.vx += (mx * v - p.vx) * k; p.vz += (mz * v - p.vz) * k; p.x += p.vx * dt; p.z += p.vz * dt;
      const c = this.solids; if (c) for (let i = 0; i < c.length; i += 3) { const dx = p.x - c[i], dz = p.z - c[i + 1], R = c[i + 2] + 0.35, D = hypot(dx, dz); if (D < R && D > 0.001) { p.x = c[i] + dx / D * R; p.z = c[i + 1] + dz / D * R; } }
      const sp = hypot(p.vx, p.vz); p.walk = sp / v; p.phase += dt * (2 + sp * 1.7); if (l > 0.1) { p.face = atan2(mz, mx); p.yaw = turn(p.yaw, atan2(mx, mz), dt * 9); }
      if (this.s.regen) p.hp = min(p.max, p.hp + this.s.regen * dt);
      this._director(dt); this._foes(dt); this._weapons(dt); this._projectiles(dt); this._zones(dt); if (this.state === 'play') this._drops(dt);
      if (this.t >= RUN && this.state === 'play') { this.state = 'won'; this.fx.dawn(); for (const e of [...this.foes]) { e.hp = 0; e.dt = -random() * 1.4; this.dead.push(e); } this.foes.length = 0; this.drops.length = 0; this._still(); this.boss = null; this.on.end?.(true); }
    } else if (this.state === 'dead' || this.state === 'won') { if (this._over) { this._over = false; this._still(); } for (const e of this.dead) e.dt += dt; for (const e of this.foes) { e.ph += dt * e.d.step * 0.4; e.walk = 0.3; } if (this.state === 'dead') this.dT = (this.dT || 0) + dt; for (const a of this.arcs) a.t += dt; this.arcs = this.arcs.filter((a) => a.t < 0.24); for (const l of this.lamps) if (l.lit) l.lit = min(1, l.lit + dt); }
  }
}
