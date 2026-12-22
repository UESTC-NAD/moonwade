// Shared uniforms and GLSL chunks. Every material in the game lights itself with the same code.
import * as THREE from 'three';

export const NL = 12;
const v3 = () => ({ value: new THREE.Vector3() });
function noiseTex() {
  const N = 256, v = new Float32Array(N * N); let q = 12345; for (let i = 0; i < v.length; i++) { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; v[i] = ((q >>> 8) & 0xffff) / 65535; }
  const d = new Uint16Array(N * N * 4), h = THREE.DataUtils.toHalfFloat; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = h(v[y * N + x]); d[i + 1] = h(v[((y + 17) % N) * N + ((x + 37) % N)]); d[i + 3] = h(1); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export const U = {
  uNoise: { value: noiseTex() },
  uTime: { value: 0 }, uMirror: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) },
  uLamp: v3(), uLampCol: { value: new THREE.Vector3(1, 0.55, 0.2) }, uLampI: { value: 1 }, uLampR: { value: 15 },
  uMoonDir: { value: new THREE.Vector3(0, 0.8, -0.6) }, uMoonCol: v3(), uMoonR: { value: 0.09 }, uMoonI: { value: 1 },
  uSkyTop: v3(), uSkyMid: v3(), uSkyHor: v3(), uAmbUp: v3(), uAmbDn: v3(), uFogCol: v3(), uDeep: v3(),
  uStars: { value: 1 }, uAurora: { value: 0 }, uFogD: { value: 0.016 }, uSun: { value: 0 },
  uPlayer: v3(), uPlayerNdc: { value: new THREE.Vector2() }, uFade: { value: 0 },
  uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, 0, 0, 1)) },
  uLC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
  uSurf: { value: 0 }, uDust: { value: new THREE.Vector4(0, 0, 0, 0) }, uShadow: { value: null }, uRip: { value: null }, uRipC: { value: new THREE.Vector2() },
};
export const RIP = 46; // world units covered by the ripple field
export const SHR = 24; // lamp shadow map range

export const NOISE = /* glsl */ `
uniform sampler2D uNoise;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
// value noise through one filtered fetch; G holds R shifted by (37,17) so 3D noise is also one fetch
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uNoise,(i+f+.5)/256.).r;}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 r=texture2D(uNoise,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.).rg;return mix(r.x,r.y,f.z);}
const mat2 M2=mat2(.8,.6,-.6,.8);
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=M2*p*2.03+7.1;a*=.5;}return s/.9375;}
`;

export const COMMON = /* glsl */ `
precision highp float;
uniform vec4 uDust;uniform float uSurf,uTime,uMirror,uLampI,uLampR,uMoonR,uMoonI,uStars,uAurora,uFogD,uSun,uFade;
uniform vec2 uRes,uPlayerNdc,uRipC;
uniform vec3 uLamp,uLampCol,uMoonDir,uMoonCol,uSkyTop,uSkyMid,uSkyHor,uAmbUp,uAmbDn,uFogCol,uDeep,uPlayer;
uniform vec4 uLP[${NL}]; uniform vec3 uLC[${NL}];
uniform sampler2D uShadow,uRip;
${NOISE}
float lampAt(float d){float f=clamp(1.-d/uLampR,0.,1.);return uLampI*f*f/(1.+d*d*.055);}
float lampSh(vec3 P){vec2 q=P.xz-uLamp.xz;float d=length(q);float a=atan(q.y,q.x)/6.2831853+.5;
 float w=.0016+.004/max(d,.6);
 float s=0.;for(int i=-1;i<=1;i++){float sd=texture2D(uShadow,vec2(a+float(i)*w,.5)).r*${SHR.toFixed(1)};
  s+=smoothstep(sd,sd+.35,d)*(1.-smoothstep(sd*1.5+1.5,sd*2.2+3.5,d));}
 return 1.-.75*s/3.;}
vec3 lit(vec3 P,vec3 N,vec3 V,vec3 a,float ao,float gl){
 vec3 c=a*mix(uAmbDn,uAmbUp,N.y*.5+.5)*ao;
 float ml=max(dot(N,uMoonDir)*.65+.35,0.);c+=a*uMoonCol*uMoonI*ml*ml*ao;
 float nv=max(dot(N,V),0.);float fr=pow(1.-nv,3.);
 c+=uMoonCol*uMoonI*fr*(.12+.55*max(dot(N,uMoonDir),0.))*ao;
 vec3 L=uLamp-P;float d=length(L);L/=d;float at=lampAt(d);
 c+=uLampCol*at*ao*(a*max(dot(N,L)*.75+.25,0.)*3.2+gl*pow(max(dot(N,normalize(L+V)),0.),28.)*1.4);
 for(int i=0;i<${NL};i++){float r=uLP[i].w;vec3 l=uLP[i].xyz-P;float q=length(l);if(q>r)continue;l/=q;float f=1.-q/r;f*=f;
  c+=uLC[i]*f*ao*(a*max(dot(N,l)*.7+.3,0.)*2.+gl*pow(max(dot(N,normalize(l+V)),0.),20.));}
 return c;}
vec3 fog(vec3 c,vec3 P){float d=length(P-cameraPosition);float f=1.-exp(-pow(d*uFogD,2.2));
 f=max(f,(1.-smoothstep(-.1,1.1,P.y))*.10);return mix(c,uFogCol,clamp(f,0.,1.));}
`;

export const SKY = /* glsl */ `
vec3 sky(vec3 d,float moonK){
 float h=max(d.y,0.);
 vec3 c=mix(uSkyHor,uSkyMid,smoothstep(0.,.30,h));c=mix(c,uSkyTop,smoothstep(.18,.9,h));
 float ang=acos(clamp(dot(d,uMoonDir),-1.,1.));
 float R=uMoonR;
 c+=uMoonCol*(.10*exp(-ang*3.)+.30*exp(-max(ang-R,0.)*9.))*(.4+.6*moonK);
 vec2 q=d.xz/(d.y+.22);
 float cl=fbm(q*1.5+vec2(uTime*.008,uTime*.003));cl=smoothstep(.46,.86,cl+.10*vn(q*7.));
 if(uAurora>.01){vec2 a=q*1.1+vec2(uTime*.02,0.);float w=fbm(a*.9+3.);float r=abs(fract(w*3.+uTime*.008)-.5)*2.;
  r=pow(1.-r,mix(2.2,5.,moonK))*smoothstep(.12,.45,h)*mix(.45,1.,moonK);float st=.6+.4*vn(vec2(q.x*16.+w*20.,uTime*.4));
  c+=uAurora*r*st*mix(vec3(.05,.75,.5),vec3(.35,.2,.85),smoothstep(.4,.62,w))*.42;}
 vec2 s=d.xz/(1.+d.y)*66.;vec2 id=floor(s);vec2 o=h22(id);float b=h21(id+9.);
 float tw=.65+.35*sin(uTime*(1.+3.*b)+b*40.);
 float st=smoothstep(.065*b*b*b+.022,.0,length(fract(s)-.2-.6*o))*step(.62,b)*tw;
 c+=st*uStars*mix(.55,1.,moonK)*(1.-cl)*smoothstep(.03,.3,h)*vec3(.85,.93,1.1)*1.7;
 vec3 cc=mix(uSkyMid*1.35+uSkyHor*.12,uMoonCol*.6,.75*exp(-ang*3.6));
 c=mix(c,cc,cl*.55);
 vec3 t=normalize(cross(vec3(0,1,0),uMoonDir)),u=cross(uMoonDir,t);
 vec2 m=vec2(dot(d,t),dot(d,u))/R;float rr=length(m);
 float disc=1.-smoothstep(.975,1.,rr);
 if(disc>0.&&dot(d,uMoonDir)>0.){float z=sqrt(max(1.-rr*rr,0.));
  float mare=fbm(m*1.55+vec2(23.4,8.2));float cr=0.;
  for(int i=0;i<3;i++){float k=3.+float(i)*3.3;vec2 g=m*k+float(i)*3.7;vec2 ci=floor(g);vec2 cp=h22(ci)*.5+.25;float cd=length(fract(g)-cp);float rad=.12+.16*h21(ci+5.);
   cr+=(smoothstep(rad,rad*.75,cd)*-.16+smoothstep(.07,.0,abs(cd-rad))*.12)*step(.45,h21(ci+1.7));}
  float sf=(1.05-.66*smoothstep(.40,.64,mare)+cr)*(.62+.38*z);sf=mix(sf,1.7+.5*z,uSun);
  c=mix(c,uMoonCol*sf*1.5*moonK+c*.12,disc*(1.-cl*.35));}
 if(d.y<.2){float az=atan(d.x,-d.z);
  for(int i=0;i<3;i++){float fi=float(i);float r=.085-.026*fi+.055*(fbm(vec2(az*(3.+fi*2.5)+fi*9.,fi))-.5)+.012*vn(vec2(az*(40.+30.*fi),fi));
   float mk=smoothstep(r+.0025,r-.0025,d.y);c=mix(c,mix(uSkyHor*.8+uFogCol*.2,uDeep*.9+uFogCol*.22,.35+.27*fi)+uFogCol*.35*smoothstep(r,0.,d.y),mk);}}
 return c;}
`;
