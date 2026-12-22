import { Game } from './game.js';
import { View } from './view.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { KEEPERS, RUN } from './data.js';
import { MAPS } from './maps.js';

const Q = new URLSearchParams(location.search), KEY = 'moonwade.v1';
const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();

class App {
  constructor() {
    this.bests = store.bests || (store.best ? { lake: store.best } : {}); this.mi = Math.max(0, MAPS.findIndex((m) => m.id === store.m)); if (Q.has('map')) this.mi = Math.max(0, MAPS.findIndex((m) => m.id === Q.get('map'))); this.audio = new Audio(); if (store.vol) this.audio.vol = store.vol;
    this.view = new View(document.querySelector('#gl'), this.audio); if (store.shake === false) this.view.shakeOn = false; if (store.q) { this.view.W.quality = store.q; this.view.W.resize(); }
    this.g = new Game(this.view, {
      start: () => {}, level: (l) => this.ui.level(l, this.g), build: () => this.ui.build(this.g), chest: (c) => this.ui.chest(c), toast: (m, c) => this.ui.toast(m, c), stage: (s) => this.ui.stage(s),
      boss: (b) => this.ui.stage([b.name, b.line2]), bossDown: (e) => this.ui.toast(`${e.name} sinks`, 'elite'),
      omen: (e) => { this.ui.omen(e); if (e) this.ui.stage([e.o.name, e.o.goal]); }, trade: (d) => this.ui.trade(d, this.g), end: (w) => this.end(w),
    });
    this.g.solids = this.view.W.colliders; this.keys = new Set(); this.faces = this.view.portraits(); this.setMap(this.mi); this.first = Math.max(0, KEEPERS.findIndex((k) => k.id === store.k)); this.ui = new UI(this); this.ui.mode('title'); this.input(); addEventListener('resize', () => this.view.W.resize());
    document.fonts?.ready.then(() => { document.fonts.load('800 74px "Alegreya Sans"').then(() => this.view.N.paint()); });
    this.pt = performance.now(); this.ft = 16; this.slow = 0; if (!Q.has('manual')) requestAnimationFrame((t) => this.loop(t));
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ bests: this.bests, m: store.m, vol: this.audio.vol, shake: this.view.shakeOn, q: this.view.W.quality, k: store.k })); } catch { /* private mode */ } }
  preview(k) { if (this.g.keeper !== k) this.view.swap(); this.g.keeper = k; store.k = k.id; this.save(); }
  get best() { return (this.bests[MAPS[this.mi].id] ||= { t: 0, k: 0, w: 0 }); }
  setMap(i) { this.mi = i; const m = MAPS[i]; this.g.map = m; this.audio.key = m.key; this.view.setMap(m); store.m = m.id; this.save(); }
  start() { if (this.view.want.length && !this.busy) { this.busy = true; document.body.classList.add('loading'); const go = () => { if (this.view.warm()) setTimeout(go, 0); else { this.busy = false; document.body.classList.remove('loading'); this.start(); } }; setTimeout(go, 60); return; } if (this.busy) return; this.audio.init(); this.audio.c.resume(); this.ui.close(); this.g.start(KEEPERS[this.ui.k]); this.view.setup(); this.view.cx = this.view.cz = 0; this.ui.mode('play'); this.ui.build(this.g); this.audio.play('lamp'); document.activeElement?.blur(); }
  title() { const k = KEEPERS[this.ui.k]; this.g.reset(k); this.view.setup(); this.view.cx = this.view.cz = 0; this.ui.mode('title'); }
  pause() { const g = this.g; if (g.state === 'play') { g.state = 'pause'; this.ui.pause(); } else if (g.state === 'pause') { this.ui.close(); g.state = 'play'; } }
  end(w) { const g = this.g, b = this.best, rec = g.t > b.t + 1; b.t = Math.max(b.t, g.t); b.k = Math.max(b.k, g.kills); if (w) b.w = (b.w || 0) + 1; this.save(); this.ui.mode('end'); g.dT = 0; const tok = (this.endTok = {}); setTimeout(() => { if (this.endTok === tok && (g.state === 'dead' || g.state === 'won')) this.ui.end(w, g, rec); }, w ? 5200 : 1900); }
  input() {
    const K = this.keys, mv = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    addEventListener('keydown', (e) => {
      const s = this.g.state; if (mv.includes(e.code)) { K.add(e.code); if (s === 'play') e.preventDefault(); }
      if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (s === 'title') this.ui.close(); else this.pause(); }
      if (s === 'trade') { const n = { Digit1: 0, Digit2: 1, Digit3: 2 }[e.code]; if (n !== undefined) this.ui.deal(n); }
      if (s === 'level') { const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code]; if (n !== undefined) this.ui.pick(n); if (e.code === 'KeyR') document.querySelector('#rr')?.click(); const d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code]; if (d && this.ui.btns) { const i = this.ui.btns.indexOf(document.activeElement); this.ui.btns[(i + d + this.ui.btns.length) % this.ui.btns.length].focus(); } }
      else if (s === 'title' && !document.querySelector('#modal.on')) { const v = { ArrowUp: -1, ArrowDown: 1 }[e.code]; if (v) { this.ui.map((this.mi + v + MAPS.length) % MAPS.length); e.preventDefault(); } const d = { ArrowLeft: -1, ArrowRight: 1 }[e.code]; if (d) { this.ui.keeper((this.ui.k + d + KEEPERS.length) % KEEPERS.length); e.preventDefault(); } if ((e.code === 'Enter' || e.code === 'Space') && !document.activeElement?.closest?.('#opt')) { e.preventDefault(); this.start(); } }
    });
    addEventListener('keyup', (e) => K.delete(e.code)); addEventListener('blur', () => { K.clear(); if (this.g.state === 'play' && !Q.has('manual') && !Q.has('bot')) this.pause(); });
    const c = document.querySelector('#gl'), st = this.ui.el.stick, nb = this.ui.el.nub; this.joy = null;
    c.addEventListener('pointerdown', (e) => { if (this.g.state !== 'play') return; this.joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; c.setPointerCapture(e.pointerId); st.style.cssText = `left:${e.clientX}px;top:${e.clientY}px`; st.className = 'on'; nb.style.transform = ''; });
    c.addEventListener('pointermove', (e) => { const j = this.joy; if (!j || j.id !== e.pointerId) return; let x = e.clientX - j.x, y = e.clientY - j.y; const l = Math.hypot(x, y), m = 46; if (l > m) { x *= m / l; y *= m / l; } j.dx = x / m; j.dy = y / m; nb.style.transform = `translate(${x}px,${y}px)`; });
    const up = (e) => { if (this.joy?.id === e.pointerId) { this.joy = null; st.className = ''; } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }
  move() {
    const K = this.keys, a = (...k) => k.some((q) => K.has(q)); let x = a('KeyD', 'ArrowRight') - a('KeyA', 'ArrowLeft'), z = a('KeyS', 'ArrowDown') - a('KeyW', 'ArrowUp'); if (this.joy) { x = this.joy.dx; z = this.joy.dy; }
    const p = navigator.getGamepads?.()[0]; if (p) { if (Math.hypot(p.axes[0], p.axes[1]) > 0.2) { x = p.axes[0]; z = p.axes[1]; } const s = p.buttons[9]?.pressed; if (s && !this.gs) this.g.state === 'title' ? this.start() : this.pause(); this.gs = s; const A = p.buttons[0]?.pressed; if (A && !this.ga && this.g.state !== 'play') document.activeElement?.click?.(); this.ga = A; }
    return this.bot ? this.bot(this.g) : [x, z];
  }
  step(dt) { const g = this.g, s = g.state, run = s === 'play' || s === 'dead' || s === 'won' || s === 'title'; if (run) { const [x, z] = this.move(); g.tick(dt, x, z); } return run ? dt : 0; }
  loop(t) {
    requestAnimationFrame((q) => this.loop(q)); const raw = t - this.pt; this.pt = t; const dt = Math.min(0.045, Math.max(0.001, raw / 1000)); const sd = this.step(dt); this.view.frame(this.g, dt, sd); if (this.g.state !== 'title') this.ui.hud(this.g, this.view);
    const g = this.g, A = this.audio; A.run = g.state === 'play' || g.state === 'level' || g.state === 'pause' || g.state === 'chest' || g.state === 'trade' ? 1 : 0; A.mode = g.state === 'won' ? 'dawn' : g.t > 360 ? 'red' : 'dusk'; A.heat = Math.min(1, g.t / 420 + (g.boss ? 0.4 : 0));
    // dynamic resolution keeps slow machines fluid
    if (raw < 200) { this.ft += (raw - this.ft) * 0.04; this.slow = this.ft > 21 ? this.slow + 1 : this.ft < 14 ? this.slow - 0.25 : this.slow * 0.98; const W = this.view.W; if (this.slow > 80 && W.scale > 0.55) { W.scale = Math.max(0.55, W.scale * 0.85); W.resize(); this.slow = 0; this.ft = 16; } }
  }
}
window.__app = new App(); window.__RUN = RUN; document.body.classList.add('ready');
