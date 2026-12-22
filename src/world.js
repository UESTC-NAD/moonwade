// Renderer: instanced batches, ripple simulation, mirrored water, mist, scenery and the HDR post chain.
import * as THREE from 'three';
import { U, COMMON, SKY, NOISE, RIP, SHR } from './glsl.js';
import * as M from './models.js';

// ------------------------------------------------------------------ lit instanced material
const VERT = (prop) => /* glsl */ `
attribute vec4 aCol,aLimb,iA,iB,iC; uniform vec4 uAnim; uniform float uTime,uMirror; uniform vec3 uPlayer;
varying vec4 vCol; varying vec3 vW,vN,vO,vTint; varying float vAO,vFlash,vDis;
void main(){
 vec3 p=position,n=normal; vO=position; vCol=aCol; vAO=aLimb.w; vTint=iC.rgb;
 ${prop ? `float yaw=iB.x; vFlash=0.; vDis=0.; float tl=iB.y; p.xy=mat2(cos(tl),-sin(tl),sin(tl),cos(tl))*p.xy; n.xy=mat2(cos(tl),-sin(tl),sin(tl),cos(tl))*n.xy; vCol.a*=iB.w;` : `
 float yaw=iB.x,ph=iB.y; vFlash=iB.z; vDis=iB.w; float walk=iC.w;
 float sd=aLimb.x<0.?3.14159:0.,sw=abs(aLimb.x);
 p.z+=sin(ph+sd)*sw*walk; p.y+=max(0.,cos(ph+sd))*sw*.55*walk;
 p.y+=sin(ph*uAnim.x)*aLimb.y; p.x+=sin(ph*.8+p.z*2.6+p.y*2.)*aLimb.z;
 p.y+=abs(sin(ph))*uAnim.y*walk; float rk=sin(ph)*uAnim.z*walk; p.xy=mat2(cos(rk),-sin(rk),sin(rk),cos(rk))*p.xy;
 p.xz*=1.+vFlash*.16; p.y*=1.-vFlash*.12;`}
 float c=cos(yaw),s=sin(yaw); mat2 r=mat2(c,-s,s,c);
 p.xz=r*p.xz; n.xz=r*n.xz; vec3 w=p*iA.w+iA.xyz;
 ${prop ? `float wi=aLimb.z*iA.w; w.x+=wi*(sin(uTime*1.25+w.x*.35+w.z*.22)*.55+.35*sin(uTime*2.9+w.z*.9)); w.z+=wi*.3*sin(uTime*1.7+w.x*.6);
 vec2 dv=w.xz-uPlayer.xz; float dd=length(dv); w.xz+=dv/(dd+.01)*smoothstep(1.7,.2,dd)*min(aLimb.z*4.,.7);` : ''}
 vW=w; vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(w.x,w.y*uMirror,w.z,1.);
}`;
const FRAG = (prop) => /* glsl */ `
${COMMON}
uniform float uGloss; uniform vec3 uEdge;
varying vec4 vCol; varying vec3 vW,vN,vO,vTint; varying float vAO,vFlash,vDis;
void main(){
 if(vW.y<-.02&&uMirror<0.)discard;
 vec3 cam=cameraPosition; cam.y*=uMirror; vec3 V=normalize(cam-vW); vec3 N=normalize(vN);
 float g=vn3(vO*9.)*.6+vn3(vO*23.)*.4;
 ${prop ? `vec3 bp=vec3(vn3(vW*7.),vn3(vW*7.+9.),vn3(vW*7.+19.))-.5; N=normalize(N+bp*.45);
 if(uMirror>0.&&vW.y>1.1&&vW.z>uPlayer.z+.4&&uFade>.5){vec2 sp=gl_FragCoord.xy/uRes;vec2 q=(sp-uPlayerNdc)*vec2(uRes.x/uRes.y,1.);float k=smoothstep(.26,.1,length(q));
  if(k>fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;}` : `
 float e=0.; if(vDis>0.){float q=vn3(vO*5.+3.)*.7+vn3(vO*14.)*.3; if(q<vDis)discard; e=smoothstep(vDis+.16,vDis,q);}`}
 if(dot(N,V)<0.)N=-N;
 vec3 a=vCol.rgb*vTint*(.62+.76*g); float wet=smoothstep(.42,.02,vW.y); a*=1.-.55*wet;
 vec3 c=lit(vW,N,V,a,vAO,uGloss*(.5+g)+wet*.5);
 c+=vCol.rgb*vCol.a*vTint;
 ${prop ? '' : `{float nv=1.-max(dot(N,V),0.); c=c*(1.+1.3*vFlash)+vec3(1.,.86,.62)*vFlash*(.10+.95*nv*nv);} c+=uEdge*e*2.6*step(.001,vDis);`}
 float ln=smoothstep(.09,.0,abs(vW.y-.02)); c+=(uAmbUp*.5+uLampCol*lampAt(length(vW-uLamp))*.35)*ln*.6;
 gl_FragColor=vec4(fog(c,vW),1.);
}`;
export function litMat({ prop = false, anim = [1, 0, 0], gloss = 0.35, edge = [0.3, 1, 0.8] } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT(prop), fragmentShader: FRAG(prop), side: THREE.DoubleSide,
    uniforms: { ...U, uAnim: { value: new THREE.Vector4(anim[0], anim[1], anim[2], 0) }, uGloss: { value: gloss }, uEdge: { value: new THREE.Vector3(...edge) } },
  });
}
export class Batch {
  constructor(scene, geo, mat, max, layer = 0) {
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.max = max; this.n = 0;
    this.a = ['iA', 'iB', 'iC'].map((k) => { const at = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at); return at; });
    this.g = g; this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.layers.set(layer); scene.add(this.mesh); g.instanceCount = 0; this.mesh.visible = false;
  }
  begin() { this.n = 0; }
  push(x, y, z, s, yaw = 0, phase = 0, flash = 0, dis = 0, r = 1, g = 1, b = 1, walk = 1) {
    if (this.n >= this.max) return; const i = this.n++ * 4, [A, B, C] = this.a;
    A.array[i] = x; A.array[i + 1] = y; A.array[i + 2] = z; A.array[i + 3] = s; B.array[i] = yaw; B.array[i + 1] = phase; B.array[i + 2] = flash; B.array[i + 3] = dis; C.array[i] = r; C.array[i + 1] = g; C.array[i + 2] = b; C.array[i + 3] = walk;
  }
  end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = this.n > 0; } }
}

// ------------------------------------------------------------------ palettes: dusk -> midnight -> red hour -> dawn
const H = (h) => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
const PAL = [
  { t: 0, top: '#171a4a', mid: '#553a78', hor: '#d98270', moon: '#ffe3bd', up: '#565492', dn: '#1d1a38', fog: '#54406e', deep: '#0c1233', stars: 0.55, aur: 0, mi: 0.95, exp: 1.05, sun: 0 },
  { t: 0.24, top: '#040b22', mid: '#0d2f50', hor: '#2f7486', moon: '#d6ecff', up: '#335a8a', dn: '#0a1826', fog: '#123a50', deep: '#03121f', stars: 1.1, aur: 1, mi: 1.0, exp: 1.08, sun: 0 },
  { t: 0.54, top: '#050a26', mid: '#122a58', hor: '#3a6a92', moon: '#d6e4ff', up: '#3a5692', dn: '#0c1428', fog: '#1a3358', deep: '#050f22', stars: 1.1, aur: 0.8, mi: 1.0, exp: 1.08, sun: 0 },
  { t: 0.62, top: '#13040f', mid: '#480f28', hor: '#c43c2e', moon: '#ff9468', up: '#74344a', dn: '#1c0a14', fog: '#4c1826', deep: '#13060f', stars: 0.6, aur: 0, mi: 1.0, exp: 1.1, sun: 0 },
  { t: 0.82, top: '#13061a', mid: '#4a1838', hor: '#c8483a', moon: '#ff9c74', up: '#703a58', dn: '#1c0c1a', fog: '#4a1c34', deep: '#120716', stars: 0.6, aur: 0, mi: 1.0, exp: 1.1, sun: 0 },
  { t: 0.93, top: '#1a2c5e', mid: '#5a5c98', hor: '#f0a088', moon: '#fff0dc', up: '#6a74aa', dn: '#1e2440', fog: '#66648e', deep: '#0e1d3e', stars: 0.35, aur: 0, mi: 1.0, exp: 1.05, sun: 0.1 },
  { t: 1, top: '#4f86c4', mid: '#f0b48c', hor: '#ffe0a0', moon: '#fff2cc', up: '#c8aca0', dn: '#5a4a4c', fog: '#e8b088', deep: '#2a5470', stars: 0, aur: 0, mi: 1.7, exp: 1.0, sun: 1 },
].map((p) => ({ ...p, ...Object.fromEntries(['top', 'mid', 'hor', 'moon', 'up', 'dn', 'fog', 'deep'].map((k) => [k, H(p[k])])) }));
export const grade = { exp: 1, tint: new THREE.Vector3(1, 1, 1) };
export function setPalette(t) {
  let i = 0; while (i < PAL.length - 2 && PAL[i + 1].t < t) i++;
  const a = PAL[i], b = PAL[i + 1]; let k = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))); k = k * k * (3 - 2 * k);
  const L = (u, q) => u.value.lerpVectors(a[q], b[q], k), f = (q) => a[q] + (b[q] - a[q]) * k;
  L(U.uSkyTop, 'top'); L(U.uSkyMid, 'mid'); L(U.uSkyHor, 'hor'); L(U.uMoonCol, 'moon'); L(U.uAmbUp, 'up'); L(U.uAmbDn, 'dn'); L(U.uFogCol, 'fog'); L(U.uDeep, 'deep');
  U.uStars.value = f('stars'); U.uAurora.value = f('aur'); U.uMoonI.value = f('mi'); U.uSun.value = f('sun'); grade.exp = f('exp');
}

// ------------------------------------------------------------------ fullscreen pass helper
const fsGeo = new THREE.BufferGeometry(); fsGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); fsGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const FSV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Pass { constructor(frag, uniforms) { this.m = new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false }); this.u = uniforms; this.s = new THREE.Scene(); const q = new THREE.Mesh(fsGeo, this.m); q.frustumCulled = false; this.s.add(q); } run(r, t) { r.setRenderTarget(t); r.render(this.s, fsCam); } }

export class World {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); r.autoClear = false; r.info.autoReset = false;
    r.setClearColor(0, 0);
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false;
    this.cam = new THREE.PerspectiveCamera(36, 1, 0.3, 500); this.scale = 1; this.quality = 'high';
    this.shData = new Uint8Array(1024).fill(255); this.shTex = new THREE.DataTexture(this.shData, 1024, 1, THREE.RedFormat); this.shTex.wrapS = THREE.RepeatWrapping; this.shTex.magFilter = this.shTex.minFilter = THREE.LinearFilter; this.shTex.needsUpdate = true; U.uShadow.value = this.shTex;
    this.ripples(); this.water(); this.post(); this.scenery(); this.resize();
  }
  // ---- ripple height field (ping-pong wave equation that scrolls with the player)
  ripples() {
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    const N = this.rn = 512; this.ra = new THREE.WebGLRenderTarget(N, N, o); this.rb = new THREE.WebGLRenderTarget(N, N, o);
    this.ripC = new THREE.Vector2(); this.drops = [];
    this.ripPass = new Pass(`varying vec2 vUv;uniform sampler2D t;uniform vec2 off;
     void main(){vec2 p=vUv+off;vec2 e=vec2(1./${N}.,0.);vec4 c=texture2D(t,p);
      float l=texture2D(t,p+e).r+texture2D(t,p-e).r+texture2D(t,p+e.yx).r+texture2D(t,p-e.yx).r;
      float h=2.*c.r-c.g+(l-4.*c.r)*.24; h*=.984; vec2 q=abs(vUv-.5)*2.; h*=1.-smoothstep(.86,1.,max(q.x,q.y));
      gl_FragColor=vec4(clamp(h,-2.,2.),c.r*.992,0.,1.);}`, { t: { value: null }, off: { value: new THREE.Vector2() } });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.dropA = new THREE.InstancedBufferAttribute(new Float32Array(900 * 4), 4); this.dropA.setUsage(THREE.DynamicDrawUsage); g.setAttribute('d', this.dropA);
    const m = new THREE.ShaderMaterial({ uniforms: { c: { value: this.ripC } }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 d;uniform vec2 c;varying vec3 v;void main(){v=vec3(position.xy,d.w);vec2 p=(d.xy-c+position.xy*d.z)/${(RIP / 2).toFixed(1)};gl_Position=vec4(p,0.,1.);}`,
      fragmentShader: `varying vec3 v;void main(){float r=dot(v.xy,v.xy);float k=max(1.-r,0.);gl_FragColor=vec4(v.z*k*k,0.,0.,0.);}` });
    this.dropG = g; this.dropS = new THREE.Scene(); const q = new THREE.Mesh(g, m); q.frustumCulled = false; this.dropS.add(q);
  }
  drop(x, z, r, s) { if (this.drops.length < 900 * 4) this.drops.push(x, z, r, s); }
  stepRipples(cx, cz, n) {
    const tx = RIP / this.rn, x = Math.round(cx / tx) * tx, z = Math.round(cz / tx) * tx;
    for (let i = 0; i < n; i++) {
      const u = this.ripPass.u; u.t.value = this.ra.texture; if (i === 0) { u.off.value.set((x - this.ripC.x) / RIP, (z - this.ripC.y) / RIP); this.ripC.set(x, z); } else u.off.value.set(0, 0);
      this.ripPass.run(this.r, this.rb);
      if (i === 0 && this.drops.length) { this.dropA.array.set(this.drops); this.dropG.instanceCount = this.drops.length / 4; this.dropA.needsUpdate = true; this.r.render(this.dropS, fsCam); this.drops.length = 0; }
      [this.ra, this.rb] = [this.rb, this.ra];
    }
    U.uRip.value = this.ra.texture; U.uRipC.value.copy(this.ripC);
  }
  // ---- water, mist, sky
  water() {
    this.tRefl = { value: null };
    const g = new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2);
    const vs = 'varying vec3 vW;uniform vec3 uPlayer;uniform float uH;void main(){vW=position+vec3(uPlayer.x,uH,uPlayer.z);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}';
    this.wm = new THREE.ShaderMaterial({ uniforms: { ...U, tRefl: this.tRefl, uH: { value: 0 }, uMoonK: { value: 0.6 } }, vertexShader: vs, fragmentShader: `${COMMON}${SKY}
     varying vec3 vW;uniform sampler2D tRefl;uniform float uMoonK;
     float rip(vec2 u){return texture2D(uRip,u).r;}
     void main(){
      vec2 p=vW.xz;vec3 toC=cameraPosition-vW;float dist=length(toC);vec3 V=toC/dist;
      vec2 u=(p-uRipC)/${RIP.toFixed(1)}+.5;float e=1.4/512.;vec2 g=vec2(0.);float h=0.;
      if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){h=rip(u);g=vec2(rip(u+vec2(e,0.))-rip(u-vec2(e,0.)),rip(u+vec2(0.,e))-rip(u-vec2(0.,e)))*.95;}
      float far=1./(1.+dist*.018);
      vec2 q=p*.55+vec2(uTime*.16,uTime*.10);vec2 k=vec2(.12,0.);
      float n0=fbm(q);vec2 wv=vec2(fbm(q+k.xy)-n0,fbm(q+k.yx)-n0)*.17;
      vec2 q2=p*2.6-vec2(uTime*.35,uTime*.12);float m0=vn(q2);wv+=vec2(vn(q2+k.xy)-m0,vn(q2+k.yx)-m0)*.042;
      vec3 N=normalize(vec3(-(g.x+wv.x*far),1.,-(g.y+wv.y*far)));
      vec3 R=reflect(-V,N);R.y=abs(R.y);
      vec3 sk=sky(R,uMoonK);
      vec2 su=gl_FragCoord.xy/uRes;vec2 of=N.xz*vec2(.55,-.55)*min(14./dist,1.)*.55;
      vec4 rf=texture2D(tRefl,su+of);vec3 refl=sk*(1.-clamp(rf.a,0.,1.))+min(rf.rgb,vec3(2.6));
      float fr=pow(1.-max(dot(N,V),0.),4.);float K=mix(.50,1.,fr);
      float dl=length(vW-uLamp);float sh=lampSh(vW);float la=lampAt(dl);
      float bed=fbm(p*.8+N.xz*1.2);
      vec3 body=uDeep*(.75+.7*bed)+uAmbUp*.06;
      vec3 lampBody=uLampCol*vec3(.60,.74,.66)*la*sh*(.22+.62*bed)*(.35+.65*V.y);
      // caustic web inside the lamp pool
      vec2 cq=p*1.5+N.xz*2.+uTime*.12;float ca=abs(vn(cq)-vn(cq*1.27+5.+uTime*.2));lampBody+=uLampCol*la*sh*pow(1.-ca,14.)*.35;
      vec3 c=body+lampBody+refl*K;
      for(int i=0;i<${12};i++){float rr=uLP[i].w;vec3 l=uLP[i].xyz-vW;float d=length(l);if(d>rr)continue;float f=1.-d/rr;f*=f;l/=d;
       c+=uLC[i]*f*(.05+.12*bed);vec3 hh=normalize(l+V);c+=uLC[i]*f*pow(max(dot(N,hh),0.),90.)*.7;}
      c/=1.+max(dot(c,vec3(.3,.5,.2))-.45,0.)*.9;
      vec3 hl=normalize(normalize(uLamp-vW)+V);c+=uLampCol*la*sh*pow(max(dot(N,hl),0.),140.)*5.;
      vec3 hm=normalize(uMoonDir+V);c+=uMoonCol*uMoonI*pow(max(dot(N,hm),0.),420.)*.8*uMoonK;
      c+=(uMoonCol*.10+uLampCol*la*sh*.5)*clamp(h*1.5,-.2,1.2);
      // duckweed drifting in rafts
      vec2 dw=p+N.xz*.35;float raft=smoothstep(.50,.72,fbm(dw*.15+31.)+.16*(fbm(dw*1.1)-.5));
      if(raft>.01&&dist<75.){vec3 dn=vec3(0.);float dk=0.;vec3 al=vec3(0.);
       for(int L=0;L<3;L++){float fl=float(L);float sc=4.6+fl*2.9;vec2 cc=mat2(cos(fl*1.1+.4),sin(fl*1.1+.4),-sin(fl*1.1+.4),cos(fl*1.1+.4))*dw*sc+fl*17.3;
        vec2 id=floor(cc);vec2 o=h22(id);vec2 lp=fract(cc)-.22-.56*o;float an=atan(lp.y,lp.x)+o.x*6.28;float s=length(lp)*(1.+.16*cos(an*3.));float rad=.10+.12*h21(id+3.);
        float m=smoothstep(rad,rad-.05,s)*step(h21(id+7.+fl),raft*(.95-.18*fl));vec3 cL=mix(vec3(.035,.10,.035),vec3(.17,.29,.08),h21(id+11.))*(.75+.5*smoothstep(rad,0.,s));al=mix(al,cL,m);dk=max(dk,m);}
       vec3 dc=al*(uAmbUp*.9+uMoonCol*uMoonI*.6)+al*uLampCol*la*sh*2.6;c=mix(c,dc,dk*.94);}
      float d2=length(vW-uPlayer);float ff=1.-exp(-pow(dist*uFogD,2.2));
      c=mix(c,uFogCol,clamp(ff,0.,1.)*.92);
      gl_FragColor=vec4(c,1.);}` });
    this.wmesh = new THREE.Mesh(g, this.wm); this.wmesh.frustumCulled = false; this.wmesh.layers.set(1); this.wmesh.renderOrder = 1; this.scene.add(this.wmesh);
    const sg = new THREE.SphereGeometry(1, 24, 16);
    this.sky = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: { ...U }, side: THREE.BackSide, depthWrite: false, depthTest: true, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position*300.+cameraPosition,1.);gl_Position=p.xyww;}', fragmentShader: `${COMMON}${SKY}varying vec3 vD;void main(){gl_FragColor=vec4(sky(normalize(vD),1.),1.);}` }));
    this.sky.frustumCulled = false; this.sky.layers.set(1); this.sky.renderOrder = 2; this.scene.add(this.sky);
    const mg = new THREE.PlaneGeometry(170, 170).rotateX(-Math.PI / 2);
    for (const [h, a, s] of [[0.34, 0.5, 0.11], [0.8, 0.34, 0.075]]) {
      const m = new THREE.Mesh(mg, new THREE.ShaderMaterial({ uniforms: { ...U, uH: { value: h }, uK: { value: a }, uS: { value: s } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: vs, fragmentShader: `${COMMON}varying vec3 vW;uniform float uK,uS;
       void main(){vec2 p=vW.xz;vec2 w=vec2(uTime*.22,uTime*.09);float n=fbm(p*uS+w*uS*3.+2.*vec2(fbm(p*uS*1.8-w*.1),0.));n=smoothstep(.40,.86,n);
        float d=length(p-uPlayer.xz);n*=smoothstep(1.,5.5,d)*.75+.25;n*=1.-smoothstep(55.,84.,d);float a=n*uK;
        float la=lampAt(length(vW-uLamp))*lampSh(vW);a*=smoothstep(.015,.4,abs(normalize(cameraPosition-vW).y));vec3 c=uFogCol*1.05+uMoonCol*uMoonI*.055+uLampCol*la*.8;
        for(int i=0;i<12;i++){float r=uLP[i].w;float q=length(uLP[i].xyz-vW);if(q<r){float f=1.-q/r;c+=uLC[i]*f*f*.16;}}
        gl_FragColor=vec4(c*a,a);}` }));
      m.frustumCulled = false; m.layers.set(1); m.renderOrder = 5; this.scene.add(m);
    }
  }
  // ---- endless scenery, streamed by cell
  scenery() {
    const B = (g, n, o = {}) => new Batch(this.scene, g, litMat({ prop: true, gloss: 0.12, ...o }), n);
    this.pr = { reeds: B(M.reeds(), 520), lilies: B(M.lilies(), 260, { gloss: 0.5 }), lotus: B(M.lotus(), 200), islet: B(M.islet(), 110), t0: B(M.tree(1), 60), t1: B(M.tree(2), 60), t2: B(M.tree(5), 60), arch: B(M.arch(), 30), pillar: B(M.pillar(), 80), grave: B(M.grave(), 90), hand: B(M.hand(), 16), boat: B(M.boat(), 30) };
    this.colliders = []; this.cell = null; this.clear = 0;
  }
  stream(px, pz, wide) {
    const CS = 7, cx = Math.floor(px / CS), cz = Math.floor(pz / CS), key = cx + ',' + cz + wide; if (key === this.cell) return; this.cell = key;
    for (const k in this.pr) this.pr[k].begin(); this.colliders.length = 0;
    const hash = (x, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(s, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const smooth = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b; };
    const RX = wide ? 13 : 6, Z0 = wide ? -13 : -6, Z1 = wide ? 2 : 5, P = this.pr;
    for (let j = Z0; j <= Z1; j++) for (let i = -RX; i <= RX; i++) {
      const x = cx + i, z = cz + j, h = (s) => hash(x, z, s), X = (s) => (x + 0.12 + 0.76 * h(s)) * CS, Z = (s) => (z + 0.12 + 0.76 * h(s + 50)) * CS;
      const wood = smooth(x / 4.5, z / 4.5, 3), ruin = smooth(x / 5.5, z / 5.5, 8), open = Math.hypot(x + 0.5, z + 0.5) < 1.6, t = () => 0.86 + 0.28 * h(77);
      const put = (b, s, sc, tilt = 0, tint = 1, col = 0) => { const a = X(s), c = Z(s); b.push(a, 0, c, sc, h(s + 9) * 6.28, tilt, h(s + 4), 1, tint, tint, tint, 1); if (col) this.colliders.push(a, c, col * sc); };
      if (h(1) < 0.62) put(P.reeds, 10, 0.75 + 0.6 * h(11), 0, t()); if (h(2) < 0.3 + wood * 0.4) put(P.reeds, 12, 0.6 + 0.6 * h(13), 0, t());
      if (h(3) < 0.4) { put(P.lilies, 14, 0.8 + 0.5 * h(15), 0, t()); if (h(4) < 0.7) { const a = X(14) + (h(16) - 0.5) * 1.8, c = Z(14) + (h(17) - 0.5) * 1.8; P.lotus.push(a, 0.03, c, 0.55 + 0.35 * h(18), h(19) * 6, 0, 0, 0.42, 1, 1, 1, 1); } }
      if (open) continue;
      if (h(5) < 0.2) put(P.islet, 20, 0.7 + 0.6 * h(21), 0, t());
      if (wood > 0.55 && h(6) < 0.5) put(P['t' + Math.floor(h(22) * 3)], 24, 0.72 + 0.5 * h(25), (h(26) - 0.5) * 0.2, t(), 0.42);
      if (ruin > 0.6) { if (h(7) < 0.35) put(P.pillar, 28, 0.85 + 0.5 * h(29), (h(30) - 0.5) * 0.28, 1, 0.5); if (h(8) < 0.11) put(P.arch, 32, 1 + 0.25 * h(33), (h(34) - 0.5) * 0.08, 1, 0); }
      if (ruin < 0.4 && h(9) < 0.3) put(P.grave, 36, 0.8 + 0.4 * h(37), (h(38) - 0.5) * 0.15);
      if (h(40) < 0.02) put(P.hand, 41, 1.1 + 0.5 * h(42), (h(43) - 0.5) * 0.25, 1, 0.75); if (h(44) < 0.045) put(P.boat, 45, 1.1);
    }
    for (const k in this.pr) this.pr[k].end();
  }
  // ---- post
  post() {
    const D = `varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;
     vec3 s(vec2 o){return min(texture2D(t,vUv+o*px).rgb,vec3(40.));}
     vec3 q(vec3 c){float l=max(c.r,max(c.g,c.b));return first>.5?c*smoothstep(.55,1.7,l)/(1.+l*.06):c;}
     void main(){vec3 a=s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));vec3 b=s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2));vec3 c=s(vec2(0,-2))+s(vec2(0,2))+s(vec2(-2,0))+s(vec2(2,0));
      gl_FragColor=vec4(q(a*.125+b*.03125+c*.0625+s(vec2(0))*.125),1.);}`;
    this.down = new Pass(D, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = new Pass(`varying vec2 vUv;uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(2.-abs(float(x)))*(2.-abs(float(y)))/16.;c+=texture2D(t,vUv+vec2(x,y)*px).rgb*w;}gl_FragColor=vec4(texture2D(b,vUv).rgb+c*k,1.);}`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0.85 } });
    this.fin = new Pass(`varying vec2 vUv;uniform sampler2D t,b;uniform float uTime,exposure,hurt,flash,dark,sun,blur;uniform vec2 px;uniform vec3 fcol;${NOISE}
     vec3 aces(vec3 x){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
      x=A*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(B*x,0.,1.);}
     void main(){vec2 c=vUv-.5;float r=dot(c,c);vec2 ab=c*r*(.006+hurt*.05);
      vec3 x=vec3(texture2D(t,vUv+ab).r,texture2D(t,vUv).g,texture2D(t,vUv-ab).b);
      float bl=smoothstep(.30,.5,abs(c.y+.02))*blur;if(bl>.01){vec3 s=x;for(int i=0;i<10;i++){float a=float(i)*2.4;float q=sqrt(float(i)+.5)*1.5*bl;s+=min(texture2D(t,vUv+vec2(cos(a),sin(a))*px*q).rgb,vec3(6.));}x=s/11.;}
      vec3 bb=texture2D(b,vUv).rgb;x+=bb*(.115+.05*sun);x*=exposure*1.12;x=mix(x,x*vec3(1.,.4,.32)+vec3(.05,0.,0.),hurt*smoothstep(.04,.4,r));
      x+=fcol*flash;x*=1.-smoothstep(.12,.72,r)*.62;x=aces(x);float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,1.12);
      x=pow(max(x,0.),vec3(1./2.2));x=mix(x,x*x*(3.-2.*x),.22);x=mix(x,vec3(l)*vec3(.5,.55,.68),dark*.55)*(1.-dark*.45);
      x+=(h21(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.022;gl_FragColor=vec4(x,1.);}`,
      { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, uNoise: U.uNoise, uTime: U.uTime, exposure: { value: 1 }, hurt: { value: 0 }, flash: { value: 0 }, fcol: { value: new THREE.Vector3(1, 0.8, 0.5) }, dark: { value: 0 }, sun: U.uSun, blur: { value: 1 } });
  }
  resize() {
    const w = innerWidth, h = innerHeight, cap = { high: 3.0e6, medium: 1.7e6, low: 0.9e6 }[this.quality];
    let pr = Math.min(devicePixelRatio || 1, 2); pr = Math.min(pr, Math.sqrt(cap / (w * h))) * this.scale;
    this.r.setPixelRatio(pr); this.r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * pr)), Q = Math.max(2, Math.floor(h * pr)); this.W = W; this.Ht = Q; U.uRes.value.set(W, Q);
    for (const t of [this.hdr, this.refl, ...(this.mips || []), ...(this.ups || [])]) t?.dispose();
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.hdr = new THREE.WebGLRenderTarget(W, Q, { ...o, samples: this.quality === 'low' ? 0 : 4 }); this.refl = new THREE.WebGLRenderTarget(W >> 1, Q >> 1, o); this.tRefl.value = this.refl.texture;
    this.mips = []; this.ups = []; for (let i = 1; i <= 6; i++) { const a = Math.max(2, W >> i), b = Math.max(2, Q >> i); this.mips.push(new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); if (i < 6) this.ups.push(new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); }
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  setLampShadow(px, pz, list, get) {
    const d = this.shData; d.fill(255);
    for (const e of list) { const q = get(e); if (!q) continue; const x = q[0] - px, z = q[1] - pz, r = q[2], l = Math.hypot(x, z); if (l > SHR || l < r) continue; const a = (Math.atan2(z, x) / 6.2831853 + 0.5) * 1024, w = Math.asin(Math.min(1, r / l)) / 6.2831853 * 1024, v = Math.min(255, (l / SHR) * 255) | 0; for (let i = Math.floor(a - w); i <= a + w; i++) { const k = i & 1023; if (d[k] > v) d[k] = v; } }
    this.shTex.needsUpdate = true;
  }
  render() {
    const r = this.r, c = this.cam; r.info.reset(); c.updateMatrixWorld();
    const v = new THREE.Vector3().copy(U.uPlayer.value); v.y = 0.9; v.project(c); U.uPlayerNdc.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
    this.scene.updateMatrixWorld?.();
    U.uMirror.value = -1; c.layers.set(0); r.setRenderTarget(this.refl); r.clear(); r.render(this.scene, c);
    U.uMirror.value = 1; c.layers.enable(1); r.setRenderTarget(this.hdr); r.clear(); r.render(this.scene, c);
    let src = this.hdr; for (let i = 0; i < 6; i++) { const u = this.down.u; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.down.run(r, this.mips[i]); src = this.mips[i]; }
    for (let i = 4; i >= 0; i--) { const u = this.up.u; u.t.value = src.texture; u.b.value = this.mips[i].texture; u.px.value.set(1 / src.width, 1 / src.height); this.up.run(r, this.ups[i]); src = this.ups[i]; }
    const f = this.fin.u; f.t.value = this.hdr.texture; f.b.value = src.texture; f.px.value.set(1 / this.W, 1 / this.Ht); f.exposure.value = grade.exp; this.fin.run(r, null);
  }
}
