import { KEEPERS, WEAPONS, CHARMS, MAXW, MAXC, WL, CL, RUN } from './data.js';
import { icon } from './icons.js';

const $ = (s) => document.querySelector(s);
const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const colOf = (o) => (o.kind === 'c' ? '#d9c7a0' : o.kind === 'heal' ? '#ff9a3c' : WEAPONS[o.id].col);
// level shown as moons filling up
const moons = (lv, n, hot) => `<span class="moons" aria-label="Level ${lv} of ${n}">${Array.from({ length: n }, (_, i) => `<i class="${i < lv ? 'on' : ''}${hot && i === lv - 1 ? ' new' : ''}"></i>`).join('')}</span>`;

export class UI {
  constructor(app) {
    this.app = app; this.k = 0; this.el = Object.fromEntries(['title', 'hud', 'xp', 'lv', 'clock', 'kills', 'wslots', 'cslots', 'boss', 'bossn', 'bossb', 'toast', 'stage', 'modal', 'keepers', 'best', 'stick', 'nub', 'hptext'].map((i) => [i, $('#' + i)]));
    this.el.keepers.innerHTML = KEEPERS.map((k, i) => `<button class="keeper" data-i="${i}" style="--c:${WEAPONS[k.start].col}" aria-label="${k.name} the ${k.kind}"><img src="${app.faces[k.id]}" alt="" draggable="false"></button>`).join('');
    this.el.keepers.addEventListener('click', (e) => { const b = e.target.closest('.keeper'); if (b) this.keeper(+b.dataset.i); });
    this.el.keepers.addEventListener('focusin', (e) => { const b = e.target.closest('.keeper'); if (b) this.keeper(+b.dataset.i); });
    $('#play').onclick = () => app.start(); $('#opt').onclick = () => this.pause(true); $('#pausebtn').onclick = () => app.pause();
    this.best(); this.keeper(app.first, true);
  }
  best() { const b = this.app.best; this.el.best.textContent = b.t ? `Longest night ${mmss(b.t)}  ·  Most foes ${b.k.toLocaleString('en-US')}${b.w ? `  ·  Dawns ${b.w}` : ''}` : 'No night survived yet'; }
  keeper(i, quiet) { this.k = i; const k = KEEPERS[i]; document.querySelectorAll('.keeper').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('#kline').style.setProperty('--c', WEAPONS[k.start].col); $('#kline').innerHTML = `<b>${k.name} the ${k.kind}</b><em>${k.role}</em><p>${k.line}</p><p class="st">${icon(k.start)}Begins with ${WEAPONS[k.start].name}, ${k.perk}</p>`; this.app.preview(k); if (!quiet) this.app.audio.play('ui'); }
  mode(m) { document.body.dataset.mode = m; if (m === 'title') { this.best(); this.close(); } }
  build(g) {
    const s = (id, o, lv, evo, n, c, name) => (id ? `<div class="slot${evo ? ' evo' : ''}" style="--c:${c}" title="${name}">${icon(id)}<small>${evo ? '★' : lv}</small></div>` : '<div class="slot empty"></div>');
    this.el.wslots.innerHTML = Array.from({ length: MAXW }, (_, i) => { const w = g.w[i]; return w ? s(w.id, 0, w.lv, w.evo, WL, WEAPONS[w.id].col, w.evo ? WEAPONS[w.id].evo.name : WEAPONS[w.id].name) : s(); }).join('');
    const c = Object.entries(g.c); this.el.cslots.innerHTML = Array.from({ length: MAXC }, (_, i) => (c[i] ? s(c[i][0], 0, c[i][1], false, CL, '#d9c7a0', CHARMS[c[i][0]].name) : s())).join('');
  }
  hud(g) {
    const t = Math.floor(g.t); if (t !== this.pt) { this.pt = t; this.el.clock.textContent = mmss(Math.max(0, RUN - t)); }
    if (g.kills !== this.pk) { this.pk = g.kills; this.el.kills.textContent = g.kills.toLocaleString('en-US'); } if (g.level !== this.pl) { this.pl = g.level; this.el.lv.textContent = g.level; }
    this.el.xp.style.transform = `scaleX(${Math.min(1, g.xp / g.need).toFixed(3)})`; const h = `${Math.ceil(g.p.hp)} / ${Math.round(g.p.max)}`; if (h !== this.ph) { this.ph = h; this.el.hptext.textContent = h; }
    const b = g.boss; this.el.boss.classList.toggle('on', !!b); if (b) { this.el.bossn.textContent = b.d.boss; this.el.bossb.style.transform = `scaleX(${Math.max(0, b.hp / b.max).toFixed(3)})`; }
  }
  toast(m, cls = '') { const e = this.el.toast; e.textContent = m; e.className = 'on ' + cls; clearTimeout(this.tt); this.tt = setTimeout(() => (e.className = ''), 2300); }
  stage([, a, b]) { const e = this.el.stage; e.innerHTML = `<b>${a}</b><span>${b}</span>`; e.className = ''; void e.offsetWidth; e.className = 'on'; }
  open(html, cls = '') { const m = this.el.modal; m.innerHTML = html; m.className = 'on ' + cls; this.btns = [...m.querySelectorAll('[data-pick]')]; const f = m.querySelector('[data-pick],button'); setTimeout(() => f?.focus({ preventScroll: true }), 30); this.at = performance.now(); }
  close() { this.el.modal.className = ''; this.el.modal.innerHTML = ''; this.btns = null; }
  _card(o, i, tag = 'button') {
    const n = o.kind === 'c' ? CHARMS[o.id].max || CL : WL, sub = o.kind === 'evo' ? 'Awakens' : o.lv === 1 ? (o.kind === 'c' ? 'New charm' : 'New weapon') : o.kind === 'heal' ? 'Rest' : `Level ${o.lv}`, d = o.kind !== 'heal' && o.kind !== 'c' && o.kind !== 'evo' && WEAPONS[o.id].charm;
    const note = o.pair ? `Awakens ${WEAPONS[o.pair].name}` : d && !this.app.g.c[d] ? `Awakens with ${CHARMS[d].name}` : d ? `${CHARMS[d].name} held` : '';
    return `<${tag} class="card ${o.kind}" data-pick="${i}" style="--c:${colOf(o)};--i:${i}"><span class="ic">${icon(o.id)}</span><span class="sub">${sub}</span><b>${o.name}</b><span class="tx">${o.text}</span>${o.kind === 'heal' || o.kind === 'evo' ? '' : moons(o.lv, n, true)}<span class="note">${note}</span></${tag}>`;
  }
  level(list, g) {
    this.open(`<div class="sheet"><h2>The lamp burns brighter</h2><div class="cards">${list.map((o, i) => this._card(o, i)).join('')}</div><button class="link" id="rr" ${g.rerolls ? '' : 'disabled'}>Draw again (${g.rerolls} left)</button></div>`, 'level');
    this.btns.forEach((b, i) => (b.onclick = () => this.pick(i))); this.list = list; $('#rr').onclick = () => { if (g.rerolls > 0) { g.rerolls--; this.app.audio.play('ui'); this.level(g.choices(), g); } };
  }
  pick(i) { if (!this.list || performance.now() - this.at < 260 || !this.list[i]) return; const o = this.list[i]; this.list = null; this.app.audio.play('pick'); this.close(); this.app.g.take(o); this.app.g.resume(); }
  chest(got) { this.open(`<div class="sheet"><h2>The chest opens</h2><div class="cards got">${got.map((o, i) => this._card(o, i, 'div')).join('')}</div><button class="go" id="ok">Take ${got.length > 1 ? 'them' : 'it'}</button></div>`, 'chest'); this.btns = null; $('#ok').onclick = () => { if (performance.now() - this.at < 260) return; this.close(); this.app.g.resume(); }; $('#ok').focus(); }
  pause(menu) {
    const a = this.app, v = a.audio.vol, r = (id, l, x) => `<label>${l}<input type="range" id="${id}" min="0" max="1" step="0.05" value="${x}"></label>`;
    this.open(`<div class="sheet narrow"><h2>${menu ? 'Settings' : 'Paused'}</h2><div class="opts">${r('vm', 'Music', v.music)}${r('vs', 'Effects', v.sfx)}<label>Screen shake<input type="checkbox" id="sh" ${a.view.shakeOn ? 'checked' : ''}></label><label>Quality<select id="ql">${['high', 'medium', 'low'].map((q) => `<option value="${q}" ${a.view.W.quality === q ? 'selected' : ''}>${q[0].toUpperCase() + q.slice(1)}</option>`).join('')}</select></label></div><div class="keys"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move</span><span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> Choose</span><span><kbd>Esc</kbd> Pause</span></div><button class="go" id="rs">${menu ? 'Close' : 'Keep wading'}</button>${menu ? '' : '<button class="link" id="qt">Give up this night</button>'}</div>`, 'pause');
    $('#vm').oninput = (e) => { v.music = +e.target.value; a.audio.setVol(); a.save(); }; $('#vs').oninput = (e) => { v.sfx = +e.target.value; a.audio.setVol(); a.audio.play('gem'); a.save(); }; $('#sh').onchange = (e) => { a.view.shakeOn = e.target.checked; a.save(); }; $('#ql').onchange = (e) => { a.view.W.quality = e.target.value; a.view.W.scale = 1; a.view.W.resize(); a.save(); };
    $('#rs').onclick = () => (menu ? this.close() : a.pause()); if (!menu) $('#qt').onclick = () => a.title(); $('#rs').focus();
  }
  end(win, g, rec) {
    const tot = Object.values(g.dmgBy).reduce((a, b) => a + b, 0) || 1, top = Object.entries(g.dmgBy).filter(([k]) => WEAPONS[k]).sort((a, b) => b[1] - a[1]).slice(0, 5), mx = top[0]?.[1] || 1;
    this.open(`<div class="sheet end"><h2>${win ? 'Dawn' : 'The lamp goes out'}</h2><p>${win ? 'The lake lies still. The drowned sleep.' : `You held the dark back for ${mmss(g.t)}.`}</p><dl><div><dt>Time</dt><dd>${mmss(g.t)}</dd></div><div><dt>Foes</dt><dd>${g.kills.toLocaleString('en-US')}</dd></div><div><dt>Level</dt><dd>${g.level}</dd></div><div><dt>Lamps lit</dt><dd>${g.lit}</dd></div></dl>${rec ? '<p class="rec">New longest night</p>' : ''}<div class="dmg">${top.map(([k, v]) => { const w = g.weapon(k); return `<div style="--c:${WEAPONS[k].col}">${icon(k)}<span>${w?.evo ? WEAPONS[k].evo.name : WEAPONS[k].name}</span><i style="--v:${(v / mx).toFixed(3)}"></i><b>${Math.round((v / tot) * 100)}%</b></div>`; }).join('')}</div><button class="go" id="ag">Wade again</button><button class="link" id="mt">Back to the shore</button></div>`, win ? 'won' : 'dead');
    $('#ag').onclick = () => this.app.start(); $('#mt').onclick = () => this.app.title(); $('#ag').focus();
  }
}
