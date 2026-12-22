// Particles, light ribbons, damage numbers and dynamic lights. All premultiplied, so glow and matter share one draw.
import * as THREE from 'three';
import { U, NOISE, NL } from './glsl.js';

// shapes: 0 glow, 1 petal, 2 streak, 3 ring, 4 smoke, 5 star, 6 wave(flat), 7 beam, 8 aura disc, 9 warning, 10 leaf/ash
const PV = /* glsl */ `
attribute vec4 pA,pB,pC; uniform float uMirror; varying vec2 vU; varying vec4 vC; varying float vS,vK;
void main(){ vU=position.xy; vC=pB; vS=pC.x; vK=pC.w; float ori=pC.z,rot=pC.y; float c=cos(rot),s=sin(rot); vec3 w=pA.xyz; vec2 q=position.xy;
 vec3 cx=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),cy=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 if(ori<.5){ vec2 r=mat2(c,s,-s,c)*vec2(q.x*(vS==2.?.22:1.),q.y); if(vS==1.||vS==10.){float f=sin(rot*2.3+vK*9.);r.x*=.35+.65*abs(f);} w+=(cx*r.x+cy*r.y)*pA.w; }
 else if(ori<1.5){ vec2 r=mat2(c,s,-s,c)*q; w+=vec3(r.x,0.,r.y)*pA.w; }
 else { vec3 sd=normalize(vec3(cx.x,0.,cx.z)); w+=sd*q.x*pA.w+vec3(0.,(q.y+1.)*.5*rot,0.); }
 gl_Position=projectionMatrix*viewMatrix*vec4(w.x,w.y*uMirror,w.z,1.);
 if(ori<.5&&uMirror>0.){vec4 f=projectionMatrix*viewMatrix*vec4(w+normalize(cameraPosition-w)*pA.w*1.1,1.);gl_Position.z=f.z/f.w*gl_Position.w;} }`;
const PF = /* glsl */ `
precision highp float; uniform float uTime; varying vec2 vU; varying vec4 vC; varying float vS,vK; ${NOISE}
void main(){ float r=length(vU),a=0.,o=0.; vec3 c=vC.rgb;
 if(vS<.5){ a=pow(max(1.-r,0.),2.4); a+=smoothstep(.32,.0,r)*.9; }
 else if(vS<1.5){ vec2 p=vU; p.y=p.y*.5+.5; float w=sin(3.14159*pow(clamp(p.y,0.,1.),.8))*.62; a=smoothstep(w,w-.12,abs(p.x)); if(p.y<0.||p.y>1.)a=0.; c*=.7+.6*p.y; o=.85; }
 else if(vS<2.5){ a=pow(max(1.-r,0.),1.6)*1.4; }
 else if(vS<3.5){ a=smoothstep(.12,.0,abs(r-.84))*.9; }
 else if(vS<4.5){ float n=fbm(vU*1.6+vK*17.+uTime*.12); a=smoothstep(1.,.15,r+.5*(n-.45))*n; o=.8; }
 else if(vS<5.5){ float s=max(0.,1.-abs(vU.x)*14.*(.3+abs(vU.y)))*max(0.,1.-abs(vU.y))+max(0.,1.-abs(vU.y)*14.*(.3+abs(vU.x)))*max(0.,1.-abs(vU.x)); a=s+pow(max(1.-r,0.),4.); }
 else if(vS<6.5){ float n=fbm(vU*7.+uTime*.7); float e=r+.05*(n-.5); a=smoothstep(.60,.95,e)*smoothstep(1.,.965,e)*(.35+.9*n)+smoothstep(.035,.0,abs(e-.945))*1.3; }
 else if(vS<7.5){ float x=abs(vU.x),y=vU.y*.5+.5; float n=vn(vec2(vU.x*6.,y*4.-uTime*4.)); a=(pow(max(1.-x,0.),2.5)*.55*(.6+.7*n)+smoothstep(.22,.0,x)*.9)*smoothstep(1.,.35,y); }
 else if(vS<8.5){ float an=atan(vU.y,vU.x); a=smoothstep(1.,.90,r)*(.10+.30*pow(r,4.))+smoothstep(.03,.0,abs(r-.93))*(.35+.45*step(.5,fract(an*3.8197+uTime*.25))); }
 else if(vS<9.5){ a=smoothstep(1.,.96,r)*(.16+.2*step(r,vK))+smoothstep(.04,.0,abs(r-.95)); }
 else { a=smoothstep(.75,.4,abs(vU.x)*1.8+abs(vU.y)); o=.9; }
 a*=vC.a; if(a<.004)discard; gl_FragColor=vec4(c*a,min(a*o,1.)); }`;

const CAP = 5200;
export class Particles {
  constructor(scene) {
    this.n = 0; const F = (k) => new Float32Array(CAP * k);
    this.p = F(3); this.v = F(3); this.life = F(1); this.max = F(1); this.size = F(1); this.grow = F(1); this.c = F(4); this.sh = F(1); this.rot = F(1); this.vr = F(1); this.ori = F(1); this.k = F(1); this.drag = F(1); this.g = F(1); this.curl = F(1);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = ['pA', 'pB', 'pC'].map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array((CAP + 700) * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; });
    this.geo = g; this.mat = premul(PV, PF); const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.renderOrder = 8; scene.add(m); this.im = 0;
  }
  emit(x, y, z, vx, vy, vz, life, size, r, g, b, a = 1, o = {}) {
    let i = this.n; if (i >= CAP) i = (Math.random() * CAP) | 0; else this.n++;
    const q = i * 3, w = i * 4; this.p[q] = x; this.p[q + 1] = y; this.p[q + 2] = z; this.v[q] = vx; this.v[q + 1] = vy; this.v[q + 2] = vz; this.life[i] = this.max[i] = life; this.size[i] = size;
    this.grow[i] = o.grow || 0; this.c[w] = r; this.c[w + 1] = g; this.c[w + 2] = b; this.c[w + 3] = a; this.sh[i] = o.sh || 0; this.rot[i] = o.rot ?? Math.random() * 6.28; this.vr[i] = o.vr || 0; this.ori[i] = o.ori || 0; this.k[i] = o.k ?? Math.random(); this.drag[i] = o.drag ?? 1.5; this.g[i] = o.g || 0; this.curl[i] = o.curl || 0;
  }
  // one-frame immediate sprite
  im1(x, y, z, size, r, g, b, a, sh = 0, rot = 0, ori = 0, k = 0) { if (this.im >= 700) return; const i = (CAP + this.im++) * 4; this._w(i, x, y, z, size, r, g, b, a, sh, rot, ori, k); }
  _w(i, x, y, z, s, r, g, b, a, sh, rot, ori, k) { const [A, B, C] = this.at; A.array[i] = x; A.array[i + 1] = y; A.array[i + 2] = z; A.array[i + 3] = s; B.array[i] = r; B.array[i + 1] = g; B.array[i + 2] = b; B.array[i + 3] = a; C.array[i] = sh; C.array[i + 1] = rot; C.array[i + 2] = ori; C.array[i + 3] = k; }
  kill(i) { const l = --this.n; if (i === l) return; for (const [a, k] of [[this.p, 3], [this.v, 3], [this.c, 4]]) for (let j = 0; j < k; j++) a[i * k + j] = a[l * k + j]; for (const a of [this.life, this.max, this.size, this.grow, this.sh, this.rot, this.vr, this.ori, this.k, this.drag, this.g, this.curl]) a[i] = a[l]; }
  update(dt, t) {
    for (let i = this.n - 1; i >= 0; i--) {
      this.life[i] -= dt; if (this.life[i] <= 0) { this.kill(i); continue; }
      const q = i * 3, d = Math.exp(-this.drag[i] * dt); this.v[q] *= d; this.v[q + 1] = this.v[q + 1] * d - this.g[i] * dt; this.v[q + 2] *= d;
      const cu = this.curl[i]; if (cu) { this.v[q] += Math.sin(this.p[q + 2] * 1.3 + t * 2 + i) * cu * dt; this.v[q + 2] += Math.cos(this.p[q] * 1.3 + t * 1.7 + i) * cu * dt; }
      this.p[q] += this.v[q] * dt; this.p[q + 1] += this.v[q + 1] * dt; this.p[q + 2] += this.v[q + 2] * dt; this.rot[i] += this.vr[i] * dt; this.size[i] += this.grow[i] * dt;
      if (this.p[q + 1] < 0.03 && this.g[i] > 0) { this.p[q + 1] = 0.03; this.v[q + 1] = 0; this.v[q] *= 0.9; this.v[q + 2] *= 0.9; this.g[i] = 0; if (this.sh[i] === 2) this.life[i] = 0.001; if (this.sh[i] === 1) { this.ori[i] = 1; this.vr[i] *= 0.2; } }
    }
  }
  flush() {
    const n = this.n; for (let i = 0; i < n; i++) { const q = i * 3, w = i * 4, k = this.life[i] / this.max[i], f = Math.min(1, k * 2.2) * Math.min(1, (1 - k) * 12 + 0.25); this._w(w, this.p[q], this.p[q + 1], this.p[q + 2], Math.max(0, this.size[i]), this.c[w], this.c[w + 1], this.c[w + 2], this.c[w + 3] * f, this.sh[i], this.rot[i], this.ori[i], this.k[i]); }
    for (const a of this.at) { a.array.copyWithin(n * 4, CAP * 4, (CAP + this.im) * 4); a.clearUpdateRanges(); a.addUpdateRange(0, (n + this.im) * 4); a.needsUpdate = true; }
    this.geo.instanceCount = n + this.im; this.im = 0;
  }
}
function premul(v, f, u = {}) { return new THREE.ShaderMaterial({ uniforms: { uNoise: U.uNoise, uTime: U.uTime, uMirror: U.uMirror, ...u }, vertexShader: v, fragmentShader: f, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }); }

// ------------------------------------------------------------------ ribbons
const RV = 9000;
export class Ribbons {
  constructor(scene) {
    this.pos = new Float32Array(RV * 3); this.col = new Float32Array(RV * 4); this.uv = new Float32Array(RV); this.idx = new Uint16Array(RV * 3);
    const g = this.geo = new THREE.BufferGeometry(); this.A = [new THREE.BufferAttribute(this.pos, 3), new THREE.BufferAttribute(this.col, 4), new THREE.BufferAttribute(this.uv, 1), new THREE.BufferAttribute(this.idx, 1)]; this.A.forEach((a) => a.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('position', this.A[0]); g.setAttribute('c', this.A[1]); g.setAttribute('e', this.A[2]); g.setIndex(this.A[3]);
    const m = new THREE.Mesh(g, premul('attribute vec4 c;attribute float e;varying vec4 v;varying float u;uniform float uMirror;void main(){v=c;u=e;gl_Position=projectionMatrix*viewMatrix*vec4(position.x,position.y*uMirror,position.z,1.);}', 'precision highp float;varying vec4 v;varying float u;void main(){float e=1.-u*u;if(v.a<0.){float a=-v.a*smoothstep(0.,.25,e);gl_FragColor=vec4(v.rgb*a,a);}else gl_FragColor=vec4(v.rgb*v.a*(e*e+.5*pow(e,8.)),0.);}'));
    m.frustumCulled = false; m.renderOrder = 7; scene.add(m); this.nv = 0; this.ni = 0;
  }
  // pts: flat array x,y,z newest first; matte ribbons use solid=true. flat ribbons lie on the water.
  strip(pts, n, w0, w1, r, g, b, a, { solid = false, cam, flat = false, r2 = r, g2 = g, b2 = b } = {}) {
    if (n < 2 || this.nv + n * 2 > RV) return; const base = this.nv;
    for (let i = 0; i < n; i++) {
      const j = i * 3, k = Math.min(n - 1, i + 1) * 3, l = Math.max(0, i - 1) * 3, x = pts[j], y = pts[j + 1], z = pts[j + 2];
      let dx = pts[l] - pts[k], dy = pts[l + 1] - pts[k + 1], dz = pts[l + 2] - pts[k + 2], vx = flat ? 0 : cam.x - x, vy = flat ? 1 : cam.y - y, vz = flat ? 0 : cam.z - z;
      let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const L = Math.hypot(nx, ny, nz) || 1, t = i / (n - 1), w = (w0 + (w1 - w0) * t) / L; nx *= w; ny *= w; nz *= w;
      const q = this.nv * 3, c = this.nv * 4, al = solid ? -a : a * (1 - t) * (1 - t * 0.3);
      this.pos[q] = x + nx; this.pos[q + 1] = y + ny; this.pos[q + 2] = z + nz; this.pos[q + 3] = x - nx; this.pos[q + 4] = y - ny; this.pos[q + 5] = z - nz;
      for (let s = 0; s < 2; s++) { this.col[c + s * 4] = r + (r2 - r) * t; this.col[c + s * 4 + 1] = g + (g2 - g) * t; this.col[c + s * 4 + 2] = b + (b2 - b) * t; this.col[c + s * 4 + 3] = al; this.uv[this.nv + s] = s ? 1 : -1; }
      this.nv += 2; if (i) { const v = base + i * 2, I = this.idx; let e = this.ni; I[e++] = v - 2; I[e++] = v - 1; I[e++] = v; I[e++] = v - 1; I[e++] = v + 1; I[e++] = v; this.ni = e; }
    }
  }
  flush() { const s = [this.nv * 3, this.nv * 4, this.nv, this.ni]; this.A.forEach((a, i) => { a.clearUpdateRanges(); a.addUpdateRange(0, s[i]); a.needsUpdate = true; }); this.geo.setDrawRange(0, this.ni); this.nv = this.ni = 0; }
}
export class Trail { // ring-shifted history, newest first
  constructor(n, gap = 0.16) { this.a = new Float32Array(n * 3); this.m = n; this.n = 0; this.gap = gap; }
  add(x, y, z) { const a = this.a; if (this.n > 1 && Math.hypot(x - a[3], y - a[4], z - a[5]) < this.gap) { a[0] = x; a[1] = y; a[2] = z; return; } a.copyWithin(3, 0, Math.min(this.n, this.m - 1) * 3); a[0] = x; a[1] = y; a[2] = z; if (this.n < this.m) this.n++; }
}

// ------------------------------------------------------------------ damage numbers
export class Numbers {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = 640; c.height = 96; this.cv = c; this.tex = new THREE.CanvasTexture(c); this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; this.paint();
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = ['a', 'b'].map((k) => { const t = new THREE.InstancedBufferAttribute(new Float32Array(600 * 4), 4); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, t); return t; }); this.geo = g;
    const m = new THREE.Mesh(g, premul('attribute vec4 a,b;varying vec2 v;varying float d,h,al;void main(){d=b.y;h=b.w;al=b.z;v=position.xy+.5;vec4 p=viewMatrix*vec4(a.xyz,1.);p.xy+=vec2(position.x*.66+b.x,position.y)*a.w;p.z+=1.5;gl_Position=projectionMatrix*p;}', 'uniform sampler2D t;varying vec2 v;varying float d,h,al;void main(){vec2 s=texture2D(t,vec2((d+v.x)/10.,v.y)).rg;vec3 c=h>1.5?vec3(1.4,.12,.08):h>.5?vec3(2.2,1.1,.25):vec3(1.15,1.05,.9);float a=s.g*al;gl_FragColor=vec4(c*s.r*al,a*.8);}', { t: { value: this.tex } }));
    m.material.depthTest = false; m.frustumCulled = false; m.layers.set(1); m.renderOrder = 20; scene.add(m); this.l = [];
  }
  paint() { const x = this.cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 640, 96); x.font = '800 74px "Alegreya Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; for (let i = 0; i < 10; i++) { x.strokeStyle = '#0f0'; x.lineWidth = 13; x.strokeText(i, 32 + i * 64, 50); x.fillStyle = '#ff0'; x.fillText(i, 32 + i * 64, 50); } this.tex.needsUpdate = true; }
  add(x, y, z, v, kind = 0, key = null) { if (key) { const o = this.l.find((q) => q.key === key && q.age < 0.35); if (o) { o.v += v; o.s = String(Math.round(o.v)); o.kind = Math.max(o.kind, kind); o.t = Math.min(o.t, 0.12); return; } } if (this.l.length > 34 && kind === 0 && Math.random() < 0.5) return; if (this.l.length > 90) this.l.shift(); this.l.push({ key, v, age: 0, x: x + (Math.random() - 0.5) * 0.5, y, z, s: String(Math.max(1, Math.round(v))), t: 0, kind }); }
  update(dt) {
    let n = 0; const [A, B] = this.at; this.l = this.l.filter((q) => ((q.age += dt), (q.t += dt) < 0.75));
    for (const q of this.l) { const pop = q.t < 0.09 ? 0.6 + q.t * 7 : 1.23 - Math.min(0.23, (q.t - 0.09) * 1.6), sz = (q.kind === 1 ? 0.78 : 0.52) * pop, al = Math.min(1, (0.75 - q.t) * 4); for (let i = 0; i < q.s.length && n < 600; i++, n++) { const k = n * 4; A.array[k] = q.x; A.array[k + 1] = q.y + q.t * 1.5; A.array[k + 2] = q.z; A.array[k + 3] = sz; B.array[k] = (i - (q.s.length - 1) / 2) * 0.5; B.array[k + 1] = +q.s[i]; B.array[k + 2] = al; B.array[k + 3] = q.kind; } }
    this.geo.instanceCount = n; A.needsUpdate = B.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ dynamic lights (nearest NL are used)
export class Lights {
  constructor() { this.t = []; this.f = []; }
  flash(x, y, z, r, c, i, life) { if (this.t.length < 40) this.t.push({ x, y, z, r, c, i, life, m: life }); }
  add(x, y, z, r, c, i) { this.f.push({ x, y, z, r, c, i }); }
  update(dt, px, pz) {
    this.t = this.t.filter((l) => (l.life -= dt) > 0); const a = this.f.concat(this.t.map((l) => ({ ...l, i: l.i * (l.life / l.m) ** 1.5 }))); this.f = [];
    a.sort((p, q) => (Math.hypot(p.x - px, p.z - pz) - p.r - p.i * 2) - (Math.hypot(q.x - px, q.z - pz) - q.r - q.i * 2));
    for (let i = 0; i < NL; i++) { const l = a[i], P = U.uLP.value[i], C = U.uLC.value[i]; if (l) { P.set(l.x, l.y, l.z, l.r); C.set(l.c[0] * l.i, l.c[1] * l.i, l.c[2] * l.i); } else { P.set(0, -99, 0, 0.001); C.set(0, 0, 0); } }
  }
}
