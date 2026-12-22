// Procedural modelling: smooth-blended signed distance fields polygonised with
// surface nets (organic bodies, baked AO) plus thin mesh parts (tubes, fins, petals).
import * as THREE from 'three';

const _c = new THREE.Color();
export const lin = (hex) => { _c.set(hex); return [_c.r, _c.g, _c.b]; };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const len = Math.hypot;

function rotInv(rot) {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
  const e = m.invert().elements;
  return (x, y, z) => [e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z];
}

export class Sculpt {
  constructor() {
    this.prims = [];
    this.pos = []; this.nor = []; this.col = []; this.limb = []; this.idx = [];
  }
  // ---------- distance field primitives ----------
  add(f, o = {}) {
    this.prims.push({ f, c: lin(o.c || '#888888'), e: o.e || 0, l: o.l || [0, 0, 0], k: o.k ?? 0.08, sub: !!o.sub });
    return this;
  }
  ell(x, y, z, rx, ry, rz, o = {}) {
    const R = o.rot ? rotInv(o.rot) : null;
    return this.add((px, py, pz) => {
      let a = px - x, b = py - y, c = pz - z;
      if (R) [a, b, c] = R(a, b, c);
      const k0 = len(a / rx, b / ry, c / rz), k1 = len(a / (rx * rx), b / (ry * ry), c / (rz * rz));
      return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
    }, o);
  }
  cap(ax, ay, az, bx, by, bz, ra, rb, o = {}) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1e-6;
    return this.add((x, y, z) => {
      const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L, 0, 1);
      return len(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (ra + (rb - ra) * t);
    }, o);
  }
  box(x, y, z, hx, hy, hz, r, o = {}) {
    const R = o.rot ? rotInv(o.rot) : null;
    return this.add((px, py, pz) => {
      let a = px - x, b = py - y, c = pz - z;
      if (R) [a, b, c] = R(a, b, c);
      const qx = Math.abs(a) - hx + r, qy = Math.abs(b) - hy + r, qz = Math.abs(c) - hz + r;
      return len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
    }, o);
  }
  // robe / cloak: a cone with folds
  robe(y0, y1, r0, r1, folds, amp, o = {}) {
    const ox = o.x || 0, oz = o.z || 0, lean = o.lean || 0;
    return this.add((x, y, z) => {
      const t = clamp((y - y0) / (y1 - y0), 0, 1);
      const px = x - ox, pz = z - oz - lean * t * t;
      const a = Math.atan2(pz, px), q = len(px, pz);
      const r = r0 + (r1 - r0) * Math.pow(t, 0.62) + Math.sin(a * folds + y * 1.5) * amp * (1 - t) + Math.sin(a * folds * 1.7 + 1.3) * amp * 0.5 * (1 - t);
      const hem = y0 + Math.sin(a * folds * 0.5) * amp * 1.4;
      return Math.max((q - r) * 0.85, hem - y, y - y1);
    }, o);
  }
  dist(x, y, z) {
    let d = 1e3;
    for (const p of this.prims) {
      const f = p.f(x, y, z);
      if (p.sub) { const h = clamp(0.5 - (0.5 * (d + f)) / p.k, 0, 1); d = d + (-f - d) * h + p.k * h * (1 - h); }
      else { const h = clamp(0.5 + (0.5 * (d - f)) / p.k, 0, 1); d = d + (f - d) * h - p.k * h * (1 - h); }
    }
    return d;
  }
  shade(x, y, z, o) {
    let d = 1e3; o.fill(0);
    for (const p of this.prims) {
      const f = p.f(x, y, z); let h;
      if (p.sub) { h = clamp(0.5 - (0.5 * (d + f)) / p.k, 0, 1); d = d + (-f - d) * h + p.k * h * (1 - h); }
      else { h = clamp(0.5 + (0.5 * (d - f)) / p.k, 0, 1); d = d + (f - d) * h - p.k * h * (1 - h); }
      for (let i = 0; i < 3; i++) { o[i] += (p.c[i] - o[i]) * h; o[4 + i] += (p.l[i] - o[4 + i]) * h; }
      o[3] += (p.e - o[3]) * h;
    }
    return d;
  }
  // polygonise the field. paint(x,y,z,nx,ny,nz,out) may tweak colours.
  net(min, max, h, paint) {
    const nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1;
    const g = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1);
    const at = (i, j, k) => i + nx * (j + ny * k);
    // sample in blocks of 4 and skip blocks that are clearly far from the surface
    const B = 4, far = B * h * 0.87 * 2.2;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const m = this.dist(min[0] + (i + 1.5) * h, min[1] + (j + 1.5) * h, min[2] + (k + 1.5) * h), skip = Math.abs(m) > far;
      for (let c = k; c < Math.min(k + B, nz); c++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++)
        g[at(a, b, c)] = skip ? m : this.dist(min[0] + a * h, min[1] + b * h, min[2] + c * h);
    }
    const base = this.pos.length / 3, out = new Float32Array(7), e = h * 0.35;
    let n = 0;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let sx = 0, sy = 0, sz = 0, c = 0;
      const v = [];
      for (let b = 0; b < 8; b++) v.push(g[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))]);
      for (let a = 0; a < 8; a++) for (let ax = 0; ax < 3; ax++) {
        const b = a | (1 << ax);
        if (b === a || v[a] < 0 === v[b] < 0) continue;
        const t = v[a] / (v[a] - v[b]);
        sx += (a & 1) + (ax === 0 ? t : 0); sy += ((a >> 1) & 1) + (ax === 1 ? t : 0); sz += (a >> 2) + (ax === 2 ? t : 0); c++;
      }
      if (!c) continue;
      const x = min[0] + (i + sx / c) * h, y = min[1] + (j + sy / c) * h, z = min[2] + (k + sz / c) * h;
      let gx = this.dist(x + e, y, z) - this.dist(x - e, y, z), gy = this.dist(x, y + e, z) - this.dist(x, y - e, z), gz = this.dist(x, y, z + e) - this.dist(x, y, z - e);
      const l = len(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      let ao = 1;
      for (let s = 1; s <= 4; s++) { const q = s * 0.07; ao -= Math.max(0, q - this.dist(x + gx * q, y + gy * q, z + gz * q)) * (1.9 / s); }
      ao = clamp(ao, 0.12, 1);
      this.shade(x, y, z, out);
      if (paint) paint(x, y, z, gx, gy, gz, out);
      id[at(i, j, k)] = base + n++;
      this.pos.push(x, y, z); this.nor.push(gx, gy, gz);
      this.col.push(out[0], out[1], out[2], out[3]); this.limb.push(out[4], out[5], out[6], ao);
    }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? this.idx.push(a, c, b, a, d, c) : this.idx.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = g[at(i, j, k)] < 0;
      if (s !== g[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
      if (s !== g[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
      if (s !== g[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
    }
    this.prims = [];
    return this;
  }
  // ---------- mesh parts ----------
  _v(p, n, c, e, l, ao = 1) { this.pos.push(...p); this.nor.push(...n); this.col.push(c[0], c[1], c[2], e); this.limb.push(l[0], l[1], l[2], ao); return this.pos.length / 3 - 1; }
  tube(pts, radii, o = {}) {
    const seg = o.seg || 6, sub = o.sub || 1;
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const N = (pts.length - 1) * sub, c0 = lin(o.c || '#888'), c1 = o.c2 ? lin(o.c2) : c0, l = o.l || [0, 0, 0];
    const fr = curve.computeFrenetFrames(Math.max(N, 1), false);
    const rings = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = curve.getPoint(t), f = t * (radii.length - 1), a = Math.floor(f), r = radii[a] + ((radii[a + 1] ?? radii[a]) - radii[a]) * (f - a);
      const lw = o.tipSway ? [l[0], l[1], l[2] + o.tipSway * t * t] : l;
      const col = c0.map((v, q) => v + (c1[q] - v) * t), em = (o.e || 0) + ((o.e2 ?? o.e ?? 0) - (o.e || 0)) * t;
      const ring = [];
      for (let s = 0; s <= seg; s++) {
        const an = (s / seg) * Math.PI * 2, n = fr.normals[i].clone().multiplyScalar(Math.cos(an)).addScaledVector(fr.binormals[i], Math.sin(an));
        ring.push(this._v([p.x + n.x * r, p.y + n.y * r, p.z + n.z * r], [n.x, n.y, n.z], col, em, lw, o.ao ?? 0.9));
      }
      rings.push(ring);
    }
    for (let i = 0; i < N; i++) for (let s = 0; s < seg; s++) { const a = rings[i][s], b = rings[i][s + 1], c = rings[i + 1][s + 1], d = rings[i + 1][s]; this.idx.push(a, b, c, a, c, d); }
    return this;
  }
  ball(x, y, z, r, o = {}) {
    const g = new THREE.SphereGeometry(1, o.seg || 10, o.rings || 7), P = g.attributes.position, I = g.index, base = this.pos.length / 3;
    const s = Array.isArray(r) ? r : [r, r, r], c = lin(o.c || '#fff');
    for (let i = 0; i < P.count; i++) this._v([x + P.getX(i) * s[0], y + P.getY(i) * s[1], z + P.getZ(i) * s[2]], [P.getX(i), P.getY(i), P.getZ(i)], c, o.e || 0, o.l || [0, 0, 0]);
    for (let i = 0; i < I.count; i++) this.idx.push(base + I.getX(i));
    return this;
  }
  // parametric patch: f(u,v)->[x,y,z], shade(u,v)->{c:[r,g,b],e,l,ao}
  patch(f, nu, nv, shade) {
    const base = this.pos.length / 3, e = 0.004;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = f(u, v), a = f(Math.min(u + e, 1), v), a0 = f(Math.max(u - e, 0), v), b = f(u, Math.min(v + e, 1)), b0 = f(u, Math.max(v - e, 0));
      const U = [a[0] - a0[0], a[1] - a0[1], a[2] - a0[2]], V = [b[0] - b0[0], b[1] - b0[1], b[2] - b0[2]];
      let n = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]];
      const l = len(...n); n = l > 1e-9 ? n.map((q) => q / l) : [0, 1, 0];
      if (n[1] < 0) n = n.map((q) => -q);
      const s = shade(u, v);
      this._v(p, n, s.c, s.e || 0, s.l || [0, 0, 0], s.ao ?? 1);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = b + nu + 1, d = a + nu + 1; this.idx.push(a, b, c, a, c, d); }
    return this;
  }
  xform(from, m) { // transform vertices added since index `from`
    const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = from; i < this.pos.length / 3; i++) {
      v.fromArray(this.pos, i * 3).applyMatrix4(m).toArray(this.pos, i * 3);
      v.fromArray(this.nor, i * 3).applyMatrix3(nm).normalize().toArray(this.nor, i * 3);
    }
    return this;
  }
  get count() { return this.pos.length / 3; }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.col, 4));
    g.setAttribute('aLimb', new THREE.Float32BufferAttribute(this.limb, 4));
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    return g;
  }
}
