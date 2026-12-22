// Everything you hear is synthesised: a generative night score plus short effects.
const N = (m) => 440 * 2 ** ((m - 69) / 12);
const SCALES = { dusk: [50, 53, 55, 57, 60, 62, 65, 67, 69, 72], red: [50, 51, 55, 56, 60, 62, 63, 67, 68, 72], dawn: [50, 54, 57, 59, 62, 66, 69, 71, 74, 78] };
const CH = { dusk: [[38, 57, 60, 65], [34, 57, 62, 65], [41, 57, 60, 64], [36, 55, 60, 62]], red: [[38, 56, 60, 63], [39, 55, 58, 62], [38, 57, 60, 63], [32, 56, 60, 63]], dawn: [[38, 57, 62, 66], [43, 59, 62, 66], [35, 57, 62, 66], [45, 57, 61, 64]] };

export class Audio {
  constructor() { this.on = false; this.last = {}; this.vol = { music: 0.7, sfx: 0.8 }; this.mode = 'dusk'; this.heat = 0; this.run = 0; }
  init() {
    if (this.on) return; const C = (this.c = new (window.AudioContext || window.webkitAudioContext)()); this.on = true;
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(C.destination); this.mu = C.createGain(); this.fx = C.createGain(); this.mu.connect(comp); this.fx.connect(comp);
    const L = C.sampleRate * 3.2, b = C.createBuffer(2, L, C.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 2.8; }
    const rv = C.createConvolver(); rv.buffer = b; const rg = C.createGain(); rg.gain.value = 0.55; rv.connect(rg); rg.connect(this.mu); this.rv = rv; const fr = C.createConvolver(); fr.buffer = b; const fg = C.createGain(); fg.gain.value = 0.32; fr.connect(fg); fg.connect(this.fx); this.fr = fr;
    const nb = (this.nb = C.createBuffer(1, C.sampleRate * 2, C.sampleRate)), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // lake bed: filtered noise breathing slowly
    const w = C.createBufferSource(); w.buffer = nb; w.loop = true; const wf = C.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 420; const wg = C.createGain(); wg.gain.value = 0.045; const lf = C.createOscillator(), lg = C.createGain(); lf.frequency.value = 0.11; lg.gain.value = 0.02; lf.connect(lg); lg.connect(wg.gain); w.connect(wf); wf.connect(wg); wg.connect(this.mu); w.start(); lf.start();
    this.setVol(); this.next = C.currentTime + 0.1; this.step = 0; this.timer = setInterval(() => this.sched(), 60);
  }
  setVol() { if (this.on) { this.mu.gain.setTargetAtTime(this.vol.music * 0.9, this.c.currentTime, 0.1); this.fx.gain.setTargetAtTime(this.vol.sfx * 0.8, this.c.currentTime, 0.1); } }
  tone(f, t, d, g, { type = 'sine', to, a = 0.004, out = this.fx, wet = 0, cut, det = 0 } = {}) {
    const C = this.c, o = C.createOscillator(), v = C.createGain(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(to, 10), t + d); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + d); let n = o; if (cut) { const q = C.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); n = q; } n.connect(v); v.connect(out); if (wet) { const s = C.createGain(); s.gain.value = wet; v.connect(s); s.connect(out === this.mu ? this.rv : this.fr); } o.start(t); o.stop(t + d + 0.05);
  }
  noise(t, d, g, f0, f1, { q = 0.8, type = 'bandpass', out = this.fx, wet = 0, a = 0.004 } = {}) { const C = this.c, s = C.createBufferSource(), f = C.createBiquadFilter(), v = C.createGain(); s.buffer = this.nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(v); v.connect(out); if (wet) { const w = C.createGain(); w.gain.value = wet; v.connect(w); w.connect(this.fr); } s.start(t, Math.random()); s.stop(t + d + 0.05); }
  sched() {
    const C = this.c; if (C.state !== 'running') { this.next = C.currentTime + 0.1; return; } if (this.next < C.currentTime - 0.5) this.next = C.currentTime + 0.05; const S16 = 60 / 88 / 4;
    while (this.next < C.currentTime + 0.22) {
      const t = this.next, ky = this.key || 0, s = this.step, bar = (s / 16) | 0, k = s % 16, sc = SCALES[this.mode].map((q) => q + ky), ch = CH[this.mode][((bar / 2) | 0) % 4].map((q) => q + ky), h = this.heat, M = this.mu;
      if (s % 32 === 0) { for (let i = 1; i < 4; i++) for (const d of [-7, 6]) this.tone(N(ch[i]), t, 6.2, 0.028, { type: 'sawtooth', cut: 620 + 500 * h, a: 1.6, out: M, wet: 0.7, det: d }); this.tone(N(ch[0]), t, 6, 0.13, { a: 0.5, out: M }); }
      // kalimba phrase: sparse walk over the scale
      const pr = [0.75, 0, 0.12, 0.35, 0, 0.12, 0.5, 0.1, 0.5, 0, 0.15, 0.4, 0.1, 0.1, 0.4, 0.15][k] * (0.62 + 0.38 * h); if (Math.random() < pr) { this.w = Math.max(0, Math.min(sc.length - 1, (this.w ?? 4) + ((Math.random() * 5) | 0) - 2)); const f = N(sc[this.w] + 12), g = 0.055 + 0.03 * Math.random(); this.tone(f, t, 1.5, g, { out: M, wet: 0.8 }); this.tone(f * 3.01, t, 0.28, g * 0.28, { out: M, wet: 0.5 }); }
      if (this.run) {
        const n = (f, g) => this.noise(t, 0.05, g, f, f * 0.8, { out: M, type: 'highpass' });
        if (k === 0 || k === 10 || (h > 0.5 && k === 6)) this.tone(112, t, 0.32, 0.26 + 0.16 * h, { to: 40, out: M }); if (h > 0.12 && (k === 4 || k === 12)) { this.noise(t, 0.16, 0.07 + 0.05 * h, 1700, 700, { out: M }); this.tone(210, t, 0.12, 0.07, { to: 130, out: M }); } if (h > 0.25 && k % 2 === 0) n(6800, k % 4 === 2 ? 0.035 : 0.018); if (h > 0.6 && k % 2) n(8200, 0.012);
        if (h > 0.18 && [0, 3, 6, 8, 11, 14].includes(k)) this.tone(N(ch[0] + (k === 14 ? 12 : 0)), t, 0.3, 0.12, { type: 'triangle', cut: 500, out: M }); if (h > 0.7 && [0, 6, 12].includes(k)) for (let i = 1; i < 4; i++) this.tone(N(ch[i] + 12), t, 0.22, 0.02, { type: 'sawtooth', cut: 1900, out: M, wet: 0.5 });
      }
      this.next += S16; this.step++;
    }
  }
  play(n, v) {
    if (!this.on || this.c.state !== 'running') return; const t = this.c.currentTime, gap = { hit: 0.045, kill: 0.05, gem: 0.035, burst: 0.06, storm: 0.09, moon: 0.08, crane: 0.12, ember: 0.07, petal: 0.1, step: 0.2, warn: 0.15, clang: 0.09, wail: 0.5, shatter: 0.07 }[n] || 0.02; if (t - (this.last[n] || 0) < gap) return; this.last[n] = t; const r = 0.94 + Math.random() * 0.12, T = (f, d, g, o) => this.tone(f, t, d, g, o);
    switch (n) {
      case 'hit': this.noise(t, 0.05, 0.07, 2300 * r, 900); break;
      case 'kill': T(260 * r, 0.16, 0.09, { type: 'triangle', to: 80 }); this.noise(t, 0.16, 0.06, 900 * r, 300); break;
      case 'gem': this.gs = t - (this.gt || 0) < 0.6 ? Math.min((this.gs || 0) + 1, 14) : 0; this.gt = t; T(N(74 + [0, 3, 5, 7, 10][this.gs % 5] + 12 * ((this.gs / 5) | 0)), 0.22, 0.05, { wet: 0.4 }); break;
      case 'ember': this.noise(t, 0.13, 0.05, 700 * r, 2400); T(430 * r, 0.1, 0.03, { to: 900 }); break;
      case 'burst': T(170 * r, 0.2, 0.12, { to: 48 }); this.noise(t, 0.2, 0.09, 1200 * r, 240); break;
      case 'tide': this.noise(t, 0.95, 0.2, 260, 1500, { q: 0.6, a: 0.12, wet: 0.5 }); T(75, 0.7, 0.18, { to: 42 }); break;
      case 'moon': T(N(86) * r, 0.7, 0.045, { wet: 0.9 }); T(N(93) * r, 0.5, 0.03, { wet: 0.9 }); this.noise(t, 0.3, 0.09, 3200, 380); T(120, 0.25, 0.14, { to: 45 }); break;
      case 'storm': this.noise(t, 0.2, 0.16, 5200 * r, 480, { q: 0.4 }); T(1500 * r, 0.11, 0.035, { type: 'sawtooth', to: 120 }); break;
      case 'petal': T(N(81) * r, 0.45, 0.05, { wet: 0.7 }); this.noise(t, 0.35, 0.1, 1700, 420); break;
      case 'crane': this.noise(t, 0.13, 0.05, 3400 * r, 1500, { q: 2 }); break;
      case 'step': this.noise(t, 0.12, 0.028, 640 * r, 260); break;
      case 'warn': T(N(57), 0.34, 0.06, { type: 'sawtooth', cut: 1300, to: N(63) }); break;
      case 'hurt': T(150, 0.26, 0.26, { type: 'triangle', to: 52 }); this.noise(t, 0.16, 0.15, 800, 200); break;
      case 'boom': T(95, 0.8, 0.4, { to: 28, wet: 0.4 }); this.noise(t, 0.6, 0.18, 420, 90); break;
      case 'rise': T(48, 1.8, 0.3, { to: 72, a: 0.5, wet: 0.5 }); this.noise(t, 1.5, 0.12, 180, 760, { a: 0.4, wet: 0.4 }); T(N(50), 1.8, 0.06, { type: 'sawtooth', cut: 420, a: 0.3, wet: 0.6 }); T(N(56), 1.8, 0.05, { type: 'sawtooth', cut: 420, a: 0.3, wet: 0.6 }); break;
      case 'bossDie': T(130, 2, 0.4, { to: 24, wet: 0.6 }); this.noise(t, 1.8, 0.22, 1400, 90, { wet: 0.5 }); [62, 66, 69, 74].forEach((m, i) => this.tone(N(m), t + 0.5 + i * 0.13, 1.8, 0.07, { wet: 0.8 })); break;
      case 'level': [62, 69, 74, 78, 81].forEach((m, i) => { this.tone(N(m), t + i * 0.065, 1.1, 0.075, { wet: 0.7 }); this.tone(N(m) * 2.99, t + i * 0.065, 0.2, 0.018); }); break;
      case 'evolve': [50, 57, 62, 66, 69, 74, 78, 86].forEach((m, i) => this.tone(N(m), t + i * 0.05, 2, 0.08, { wet: 0.9, type: i < 3 ? 'triangle' : 'sine' })); this.noise(t, 1, 0.16, 500, 5200, { a: 0.4, wet: 0.5 }); break;
      case 'lamp': [57, 64, 69, 76].forEach((m, i) => this.tone(N(m), t + i * 0.07, 1.3, 0.07, { wet: 0.8 })); this.noise(t, 0.4, 0.12, 500, 2600); break;
      case 'bell': for (const [m, g] of [[1, 0.24], [2.01, 0.13], [2.76, 0.1], [4.1, 0.05], [5.4, 0.03]]) this.tone(147 * m, t, 4.2 / m ** 0.5, g, { wet: 0.8 }); break;
      case 'pickup': [69, 74, 81].forEach((m, i) => this.tone(N(m), t + i * 0.05, 0.6, 0.07, { wet: 0.5 })); break;
      case 'death': T(220, 2.4, 0.2, { type: 'triangle', to: 38, wet: 0.8 }); this.noise(t, 1.8, 0.14, 900, 110, { wet: 0.6 }); break;
      case 'dawn': [50, 57, 62, 66, 69, 74, 78, 81].forEach((m, i) => this.tone(N(m), t + i * 0.16, 5, 0.075, { a: 0.1, wet: 0.9 })); break;
      case 'clang': T(1900 * r, 0.12, 0.03, { type: 'triangle' }); T(2730 * r, 0.09, 0.02); break;
      case 'shatter': this.noise(t, 0.22, 0.13, 5200 * r, 1700, { q: 1.5 }); T(N(98) * r, 0.25, 0.03, { wet: 0.6 }); break;
      case 'wail': T(N(69), 1.1, 0.05, { to: N(63), a: 0.2, wet: 0.9 }); T(N(72), 1.1, 0.04, { to: N(65), a: 0.25, wet: 0.9 }); break;
      case 'omen': [69, 76, 81, 88].forEach((m, i) => this.tone(N(m), t + i * 0.11, 1.8, 0.06, { wet: 0.9 })); break;
      case 'omenbad': [50, 56, 62].forEach((m, i) => this.tone(N(m), t + i * 0.14, 1.6, 0.07, { type: 'sawtooth', cut: 900, wet: 0.8 })); T(70, 1.2, 0.25, { to: 40 }); break;
      case 'ui': T(N(81), 0.09, 0.035, { wet: 0.3 }); break;
      case 'pick': T(N(69), 0.35, 0.07, { wet: 0.5 }); T(N(76), 0.45, 0.06, { wet: 0.5 }); break;
    }
  }
}
