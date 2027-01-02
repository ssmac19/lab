// woogie_fur.js : the fur core. Joints + settings + light in, picture out.
// No UI, no rig in here. See README.md for how it works.
import * as THREE from 'three';

const NP = 10;            // points per hair
const TW = 2040;          // hair texture width, 204 hairs per row
const PER_ROW = TW / NP;
const NJ = 64;            // joints are resampled to this many

// every number the fur understands. Presets only override these.
export const DEFAULTS = {
  hairs: 140000, radius: 0.40,
  // shape
  length: 0.5, lengthVar: 0.35, thickness: 1.0, taper: 0.75, under: 0.6, underLength: 0.45, headFluff: 0, tailFluff: 0,
  // groom
  clumpSize: 0.13, clump: 0.6, fineClump: 0.5, splay: 0, curl: 0, curlFreq: 2, frizz: 0.3, stand: 0.7, comb: -0.3, swirl: 0.35, messy: 0.25,
  droop: 0.5, loft: 0.35, flyaway: 0.04,
  // body
  segments: 0, segmentDepth: 0,
  // colour (sRGB hex)
  colorRoot: '#6b3f1f', colorTip: '#b98550', colorBand: '#16110e', band: 0, bandStart: 0.3, bandEnd: 0.68, bandSoft: 0.03,
  colorVar: 0.35, grey: 0.02, skin: '#3a2418',
  // custom gradient, like a colour ramp: [place 0..1, colour]. gradAlong 0 = along the body, tail to head; 1 = along each hair, root to tip
  grad: 0, gradAlong: 0, gradRoot: 0.45, gradMix: 0.04, gradStops: [[0, '#2b1a4f'], [0.35, '#c2356b'], [0.7, '#f08a3c'], [1, '#ffe08a']],
  // light response
  shine: 1, roughness: 0.32, glow: 1, shadow: 1,
};

// az/el in degrees, size = soft box half angle in degrees, colours are linear rgb, I = strength
export const LIGHTS = {
  Studio:   { key:{az:38,el:42,size:13,c:[1,.955,.89],I:5.2}, rim:{az:-142,el:32,size:9,c:[.86,.93,1],I:5.0}, top:[.62,.68,.78], mid:[.34,.35,.38], bot:[.2,.18,.16], paper:[.42,.41,.40], exposure:1 },
  Backlit:  { key:{az:-158,el:24,size:6,c:[1,.80,.56],I:12},  rim:{az:125,el:38,size:12,c:[1,.9,.78],I:3.0},  top:[.34,.42,.58], mid:[.30,.27,.27], bot:[.16,.12,.09], paper:[.26,.23,.21], exposure:1.1 },
  Window:   { key:{az:-78,el:26,size:24,c:[.90,.96,1],I:6.0}, rim:{az:110,el:20,size:20,c:[1,.86,.7],I:.5},   top:[.16,.18,.22], mid:[.17,.17,.18], bot:[.09,.08,.07], paper:[.36,.36,.37], exposure:1.15 },
  Overcast: { key:{az:20,el:72,size:34,c:[.95,.98,1],I:2.6},  rim:{az:-120,el:45,size:30,c:[.95,.98,1],I:1.0}, top:[1.0,1.07,1.18], mid:[.62,.66,.70], bot:[.24,.23,.21], paper:[.46,.47,.47], exposure:.95 },
  Night:    { key:{az:58,el:18,size:7,c:[1,.36,.2],I:5.5},    rim:{az:-112,el:28,size:7,c:[.16,.42,1],I:9},   top:[.05,.06,.12], mid:[.04,.04,.07], bot:[.03,.02,.03], paper:[.12,.12,.14], exposure:1.25 },
};

const lin = h => { const c = new THREE.Color(h); return new THREE.Vector3(c.r, c.g, c.b); };
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const frac = x => x - Math.floor(x);

// points -> joints {p,n,u} with frames that don't twist (parallel transport)
export function jointsFromPoints(pts) {
  const P = pts.map(p => new THREE.Vector3(...p)), out = [];
  const T = P.map((_, i) => P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize());
  let n = Math.abs(T[0].z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  n.addScaledVector(T[0], -n.dot(T[0])).normalize();
  for (let i = 0; i < P.length; i++) {
    if (i) { n.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(T[i - 1], T[i])); n.addScaledVector(T[i], -n.dot(T[i])).normalize(); }
    out.push({ p: P[i].toArray(), n: n.toArray(), u: i / (P.length - 1) });
  }
  return out;
}

// ------------------------------------------------------------------ shaders
// The body's shape. Give new WoogieFur(r, { shape }) another one and the same fur grows on that:
// shape.glsl = surface() (T = the way the hair lies), bodyU() (0..1 along the joints), hairLen() (0 = bald) and coatAt() (colour)
// shape.roots(n, out) spreads n roots evenly, shape.flat(x, t) is where a root sits at rest, shape.geo = { position, index } the skin, shape.uniforms, shape.box = [lo, hi]
const SURFACE = /* glsl */`float prof(float u){ float seg = uSegs>0.5 ? abs(sin(u*uSegs*PI)) : 1.; return (1.+uBreath*.05*sin(uTime*1.9-u*2.5))*(1.-uSegDepth*(1.-pow(seg,.6)))*(1.-.10*smoothstep(.6,0.,u)*0.-.12*u*u); }
float bodyU(vec2 st){ return st.x/uL; }
void surface(vec2 st,out vec3 P,out vec3 N,out vec3 T,out vec3 B){
  float sc=clamp(st.x,0.,uL), u=sc/uL, a=clamp((st.x-sc)/uR,-1.,1.), c=sqrt(max(0.,1.-a*a));
  vec3 C=jt(u,0).xyz, n=normalize(jt(u,1).xyz), ax=normalize(jt(u,2).xyz), b=cross(ax,n);
  vec3 rad=n*cos(st.y)+b*sin(st.y);
  N=normalize(rad*c+ax*a); T=normalize(ax*c-rad*a); B=cross(N,T); P=C+N*uR*prof(u);
}`;
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
#define NP ${NP}
#define PER_ROW ${PER_ROW}
#define NJ ${NJ}
#define PI 3.14159265
uniform sampler2D uJoints;
uniform float uL, uR, uSegs, uSegDepth, uBreath, uTime, uWind;
uniform float uTrim; uniform sampler2D uEyeT;   // eyes, one row each: centre + radius, outward direction, X + lid, Y, look X, look Y, look Z
#define EYE(k,i) texelFetch(uEyeT,ivec2(k,i),0)
// NB bodies share one set of hair roots. gB: which body, gS: its size. Everything is worked out at size 1 and multiplied at the end
uniform int uRowsB; int gB=0; float gS=1.;
float hash(uint x){ x=x*747796405u+2891336453u; x=((x>>((x>>28u)+4u))^x)*277803737u; x=(x>>22u)^x; return float(x)*2.3283064365e-10; }
float h1(float s,float k){ return fract(sin(s*91.345+k*47.853)*43758.5453); }
vec4 jt(float u,int row){ float x=clamp(u,0.,1.)*float(NJ-1); int i=int(min(floor(x),float(NJ-2))); return mix(texelFetch(uJoints,ivec2(i,row+4*gB),0),texelFetch(uJoints,ivec2(i+1,row+4*gB),0),x-float(i)); }
${SURFACE}
`;

const BAKE = COMMON + /* glsl */`
uniform sampler2D uA,uB2,uC;
uniform float uLen,uLenVar,uUnder,uUnderLen,uHead,uTail,uClump,uFine,uSplay,uCurl,uCurlF,uFrizz,uStand,uComb,uSwirl,uMessy,uDroop,uLoft,uFly;
out vec4 o;
float lenAlong(float s){ float u=s/uL; return max(.05,1.+uHead*smoothstep(.62,1.05,u)+uTail*smoothstep(.3,-.05,u)); }
vec3 strand(vec2 st,float seed,float len,int k,float mess,float lay,vec3 fan,out vec3 root){
  vec3 P,N,T,B; surface(st,P,N,T,B); root=P;
  // slow flow over the skin, so neighbours agree but the coat is not combed by a ruler
  float a=uSwirl*(1.6*sin(st.x*2.7+2.*sin(st.y))+1.3*sin(st.y*2.+st.x*4.1+1.7)), ca=cos(a), sa=sin(a);
  vec3 flow=(T*ca+B*sa)*uComb+B*sa*.35*uSwirl;
  vec3 rnd=vec3(h1(seed,1.),h1(seed,2.),h1(seed,3.))*2.-1.;
  vec3 d=normalize(N*uStand+flow+rnd*mess+fan);
  if(dot(d,N)<.08) d=normalize(d+N*(.08-dot(d,N)));
  float stp=len/float(NP-1), s=clamp(st.x,0.,uL);
  // the coat trails behind when the body moves, and wind runs through it
  vec3 drag=-jt(bodyU(vec2(s,st.y)),3).xyz*3.2+uWind*.35*vec3(sin(uTime*2.1-P.x*2.+P.y)+.5*sin(uTime*5.3+P.y*4.),.2*sin(uTime*3.+P.x*3.),.6*sin(uTime*1.7+P.y*2.+1.));
  for(int j=0;j<k;j++){
    float t=(float(j)+.5)/float(NP-1);
    d=normalize(d+drag*t*.32+vec3(0.,-1.,0.)*uDroop*(.12+.5*t)*(.7+.6*h1(seed,5.)));
    vec3 Q=P+d*stp;
    s=clamp(s+dot(d,jt(s/uL,2).xyz)*stp,0.,uL);
#ifdef SHAPE
    float dn=dot(Q-root,N), mn=len*uLoft*lay*smoothstep(0.,.7,t)+.003; if(dn<mn) Q+=N*(mn-dn);
#else
    vec3 q=Q-jt(s/uL,0).xyz; float dd=length(q);
    float m=uR*prof(s/uL)+len*uLoft*lay*smoothstep(0.,.7,t)+.004;
    if(dd<m) Q+=q/max(dd,1e-4)*(m-dd);
#endif
    Q.y=max(Q.y,.006+.05*lay);
    d=normalize(Q-P+d*1e-4); P=P+d*stp;
  }
  return P;
}
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy); int k=px.x%NP, h=px.x/NP; gB=px.y/uRowsB; gS=jt(0.,0).w; ivec2 hp=ivec2(h,px.y-gB*uRowsB);
  vec4 A=texelFetch(uA,hp,0), C1=texelFetch(uB2,hp,0), C2=texelFetch(uC,hp,0);
  float seed=A.z*977.+A.w*13., t=float(k)/float(NP-1);
  bool und=A.w<uUnder; bool fly=h1(seed,11.)<uFly;
  float len=uLen*lenAlong(A.x)*(und?uUnderLen*(.6+.8*h1(seed,7.)):1.-uLenVar*pow(h1(seed,7.),1.5))*(.88+.24*h1(C1.z,8.));
  if(fly) len*=1.15;
#ifdef SHAPE
  len*=hairLen(A.xy);
#endif
  float lay=.15+.85*h1(seed,4.); if(und) lay*=.4;
  vec3 r0,r1,r2,N,T,B,tmp; surface(A.xy,tmp,N,T,B);
  vec3 c0; vec3 n1,t1,b1; surface(C1.xy,c0,n1,t1,b1);
  vec3 fan=(tmp-c0)*uSplay/max(.04,.11);
  vec3 p=strand(A.xy,seed,len,k,uMessy*(und?1.6:1.)*(fly?2.2:1.),lay,fan,r0);
  float amt=(fly?.15:1.)*(und?.55:1.);
  if(uFine>.001){ vec3 g=strand(C2.xy,C2.z*531.,len,k,uMessy*.9,lay*.8+.1,vec3(0.),r2); float w=smoothstep(0.,.75,t); p=mix(p,g+(r0-r2)*(1.-.85*w),uFine*amt*w); }
  if(uClump>.001){ vec3 g=strand(C1.xy,C1.z*317.,len,k,uMessy*.8,.55*lay+.25,vec3(0.),r1); float w=pow(t,1.25); float am=uClump*amt*(.55+.6*h1(seed,6.)); am=mix(am,1.1,jt(bodyU(A.xy),3).w*.75); p=mix(p,g+(r0-r1)*(1.-.8*w),clamp(am*w,0.,.97)); }
  // curl is shared inside a fine clump, frizz belongs to each hair
  float ph=C2.z*40.+h1(seed,9.)*.9, cf=uCurlF*(.75+.5*C2.w)*6.2832;
  float e=uCurl*len*.13*smoothstep(0.,.35,t);
  p+=e*(B*cos(ph+cf*t)+normalize(cross(B,normalize(p-r0+N*1e-3)))*sin(ph+cf*t));
  float f=uFrizz*len*.075*t*(fly?2.5:1.)*(und?1.5:1.);
  p+=f*(B*(sin(t*6.+seed)+.45*sin(t*11.+seed*3.))+T*(sin(t*7.+seed*1.7+2.)+.45*sin(t*12.+seed*2.3))+N*.5*sin(t*9.+seed*.7));
  // comb the coat out of the eyes: push it aside, around a tube that looks outward
  float boom=jt(0.,1).w; if(boom<=0.) for(int i=2*gB;i<2*gB+2;i++){ vec4 eP=EYE(0,i); vec3 eD=EYE(1,i).xyz; float R=eP.w; if(R<=0.) continue; vec3 q=p-eP.xyz; float al=dot(q,eD); vec3 sd=q-eD*al; float l=length(sd), r=R*(1.02+.10*h1(seed,31.));
    float in_=al>0.?1.:clamp(1.+al/(R*1.1),0.,1.); r*=sqrt(max(0.,in_*(2.-in_))); if(l<r&&al<R*6.) p+=(l>1e-4?sd/l:B)*(r-l)*(1.-smoothstep(R*3.,R*6.,al)); }
  // popped: every tuft flies off on its own, tumbles, floats down and lies on the floor. boom = seconds since
  if(boom>0.){ vec3 tf=vec3(h1(C1.z,41.),h1(C1.z,42.),h1(C1.z,43.)), own=vec3(h1(seed,44.),h1(seed,45.),h1(seed,46.))-.5, q=p-r0;
    vec3 v=N*(1.6+6.*tf.x*tf.x*tf.x)+vec3(tf.y-.5,0.,tf.z-.5)*3.2+own*(.5+1.6*h1(seed,51.)*h1(seed,52.))+vec3(0.,3.+6.*tf.y*tf.x,0.); float dr=2.4, kt=(1.-exp(-dr*boom))/dr, y=r0.y+v.y*kt-(2.2+1.6*h1(seed,47.))*(boom-kt), fl=.02+.07*h1(seed,48.)*h1(C1.z,49.);
    vec3 ax=normalize(tf-.5+own*.5+1e-3); float an=(6.+16.*tf.z)*kt, ca=cos(an), sa=sin(an); q=q*ca+cross(ax,q)*sa+ax*dot(ax,q)*(1.-ca);
    float land=1.-smoothstep(0.,.35,y-fl); q.y*=mix(1.,.07,land); p=vec3(r0.x+v.x*kt,max(y,fl),r0.z+v.z*kt)+q;
    if(h1(seed,50.)<.55*smoothstep(.5,2.6,boom)+.45*smoothstep(5.,12.,boom)) p=vec3(r0.x,-3.,r0.z); else p.y=max(p.y,.012); }
  p.y=boom>0.?p.y:max(p.y,.004);
  o=vec4(p*gS,len);
}`;

const TRI_VS = `precision highp float; in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }`;

const HAIR_VS = COMMON + /* glsl */`
in vec3 position;
uniform sampler2D uPts,uA,uC;
uniform int uStep,uRowsD;
uniform mat4 uView,uProj; uniform float uPx; uniform vec3 uEye;          // main view
uniform vec3 uLR,uLU,uLD,uCen; uniform float uRb,uTexel,uLMul; // light view
uniform float uThick,uTaper,uUnder,uBand,uBand0,uBand1,uBandS,uCVar,uGrey;
uniform vec3 uCRoot,uCTip,uCBand,uWetC; uniform sampler2D uGrad; uniform vec4 uGradS; uniform vec3 uDye;   // uWetC: what soaking does to the colour. uDye: how much goop colours wet hair, skin takes its coat's colour from this far up the hair (0 = plain skin), how dark that skin is
centroid out vec3 vW,vT,vCol; centroid out float vA,vX; flat out uint vId; flat out float vGloss;
vec3 pt(int id,int k){ return texelFetch(uPts,ivec2((id%PER_ROW)*NP+clamp(k,0,NP-1),id/PER_ROW),0).xyz; }
void curve(int id,float x,out vec3 P,out vec3 T){ int i=min(int(x),NP-2); float f=x-float(i); vec3 a=pt(id,i-1),b=pt(id,i),c=pt(id,i+1),d=pt(id,i+2);
  P=.5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-3.*c+d-a)*f*f*f); T=.5*((c-a)+2.*(2.*a-5.*b+4.*c-d)*f+3.*(3.*b-3.*c+d-a)*f*f); }
void main(){
  int id=gl_InstanceID, k=int(position.x+.5), row=id/PER_ROW; gB=row/uRowsD; row-=gB*uRowsD; ivec2 hp=ivec2(id%PER_ROW,row); id=(gB*uRowsB+row)*PER_ROW+hp.x; gS=jt(0.,0).w;
  vec4 A=texelFetch(uA,hp,0); float t=position.x/float(NP-1);
  vec3 P,T;
#ifdef LIGHT
  P=pt(id,k); T=pt(id,min(k+uStep,NP-1))-pt(id,max(k-uStep,0));
#else
  curve(id,position.x,P,T);
#endif
  T=normalize(T+1e-6);
  float r=h1(A.z*977.,21.), r2=h1(A.w*531.,22.), r3=h1(A.z*313.+A.w*77.,23.); bool und=A.w<uUnder;
  float wid=.0042*uThick*(und?.62:.8+.5*r)*(1.-uTaper*pow(t,1.6))*min(1.,.5+t*6.)*gS;
#ifndef LIGHT
  // fringe trim: most hairs that would hang between the lens and an eye get cut there, a few strays stay
  if(h1(A.z*417.+A.w*91.,24.)<uTrim&&jt(0.,1).w<=0.) for(int i=2*gB;i<2*gB+2;i++){ vec4 eP=EYE(0,i)*gS; float R=eP.w; if(R<=0.) continue; vec3 v=normalize(uEye-eP.xyz), q=P-eP.xyz; float al=dot(q,v);
    wid*=1.-smoothstep(-.1,.25,dot(EYE(1,i).xyz,v))*smoothstep(-.1*R,.3*R,al)*(1.-smoothstep(3.*R,4.5*R,al))*(1.-smoothstep(.8*R,1.12*R,length(q-v*al))); }
#endif
  vId=uint(id); vW=P; vT=T; vGloss=und?.45:1.;
#ifdef LIGHT
  vec3 q=P-uCen; vec3 side=normalize(cross(T,uLD)+1e-6);
  float w=max(wid,uTexel); vA=wid/w*uLMul; q+=side*position.y*w*.5;
  vX=-dot(q,uLD); gl_Position=vec4(dot(q,uLR)/uRb,dot(q,uLU)/uRb,0.,1.); vCol=vec3(0.);
#else
  vec4 v=uView*vec4(P,1.); vec3 tv=mat3(uView)*T; vec2 sd=normalize(vec2(-tv.y*-v.z-tv.z*v.y, tv.x*-v.z+tv.z*v.x)+1e-7);
  float pxw=uPx*-v.z, w=max(wid,pxw*1.05); vA=wid/w; v.xy+=sd*position.y*w*.5;
  gl_Position=uProj*v; vX=position.y;
  // colour lives in the hair: root to tip, then band, then each hair its own
  float u=A.x/uL+ (r-.5)*.02;
  vec3 c=mix(uCRoot,uCTip,smoothstep(.05,.95,t+(r3-.5)*.3));
  float b=smoothstep(uBand0-uBandS,uBand0+uBandS,u+(r2-.5)*uBandS)*(1.-smoothstep(uBand1-uBandS,uBand1+uBandS,u+(r3-.5)*uBandS));
  c=mix(c,mix(c,uCBand*(.8+.5*t),1.-b),uBand);
  if(uGradS.x>.5){ int coat=int(jt(0.,2).w+.5); float along=texelFetch(uGrad,ivec2(0,coat),0).a, g=mix((A.x+uR)/(uL+2.*uR),t,along)+(r2-.5)*uGradS.w;
    c=texelFetch(uGrad,ivec2(int(clamp(g,0.,1.)*255.+.5),coat),0).rgb; c*=mix(1.,mix(1.-.9*uGradS.z,1.,smoothstep(0.,.85,t)),1.-along); }
#ifdef SHAPE
  c=coatAt(A.xy,(r2-.5))*mix(.72,1.08,smoothstep(0.,.8,t)); wid*=step(.05,hairLen(A.xy));
#endif
  float clv=texelFetch(uC,hp,0).w;
  c*=exp2(uCVar*((r-.5)*1.6+(clv-.5)*1.1)); c=mix(c,c*vec3(1.12,.95,.8),uCVar*(r2-.3));
  if(r3<uGrey) c=mix(c,vec3(.70,.58,.43),.7);
  if(und) c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.12)*1.06;
  // soaked from below: darker, shinier
  float wet=jt(bodyU(A.xy),3).w*(1.-smoothstep(.15,1.,P.y/gS));
  if(uDye.x>0.&&wet>0.){ vec3 pg=vec3(texelFetch(uJoints,ivec2(1,2+4*gB),0).w,texelFetch(uJoints,ivec2(2,2+4*gB),0).w,texelFetch(uJoints,ivec2(3,2+4*gB),0).w); c=mix(c,pg*(.45+.55*t),wet*uDye.x*step(.001,pg.r+pg.g+pg.b)); }
  c*=mix(vec3(1.),uWetC,wet); vGloss*=1.+2.2*wet;
  vCol=clamp(c,.002,.96);
#endif
}`;

// light maps: how many hairs the light has crossed, at 8 depths below the coat's surface
export const LAYER_FS = /* glsl */`
precision highp float; precision highp sampler2D;
centroid in vec3 vW,vT,vCol; centroid in float vA,vX; flat in uint vId; flat in float vGloss;
uniform sampler2D uProxy; uniform vec4 uD0,uD1; uniform vec2 uTile; uniform float uTileN,uSolid;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){
  float z=texelFetch(uProxy,ivec2(gl_FragCoord.xy),0).r, x=vX-(z>0.?10.-z:-1.);
  float a=uSolid>0.?uSolid:vA, s=uD0.x*.5+1e-4;
  o0=a*smoothstep(x-s,x+s,uD0); o1=a*smoothstep(x-s,x+s,uD1); o1.w=a;
}`;

const BODY_VS = COMMON + /* glsl */`
in vec3 position; uniform mat4 uView,uProj; uniform vec3 uLR,uLU,uLD,uCen; uniform float uRb,uInflate; uniform vec3 uCRoot,uDye; uniform sampler2D uGrad;
centroid out vec3 vW,vT,vCol; centroid out float vA,vX; flat out uint vId; flat out float vGloss;
void main(){ gB=gl_InstanceID; gS=jt(0.,1).w>0.?0.:jt(0.,0).w; vec3 P,N,T,B; surface(vec2(mix(-uR,uL+uR,position.x),position.y*6.2831853),P,N,T,B); P=(P+N*uInflate)*gS; vW=P; vT=N; vA=1.; vId=0u; vGloss=0.; vCol=uCRoot;
  if(uDye.y>0.){ int coat=int(jt(0.,2).w+.5); float along=texelFetch(uGrad,ivec2(0,coat),0).a; vCol=texelFetch(uGrad,ivec2(int(mix(uDye.y,position.x,along)*255.),coat),0).rgb*uDye.z; }
#ifdef SHAPE
  vCol=coatAt(vec2(position.x*uL,position.y*6.2831853),0.)*uCRoot;
#endif
#ifdef LIGHT
  vec3 q=P-uCen; vX=-dot(q,uLD); gl_Position=vec4(dot(q,uLR)/uRb,dot(q,uLU)/uRb,clamp(vX/uRb,-1.,1.)*.9,1.);
#else
  vX=0.; gl_Position=uProj*uView*vec4(P,1.);
#endif
}`;
const PROXY_FS = `precision highp float; centroid in float vX; out vec4 o; void main(){ o=vec4(10.-vX); }`;

export const LIGHTING = /* glsl */`
uniform sampler2D uS0,uS1,uProxy; uniform vec4 uD0,uD1;
uniform vec3 uLDir[4],uLCol[4],uLRt[4],uLUp[4]; uniform vec3 uCen,uEye; uniform float uRb,uMap; uniform uint uSeed;
uint sd; float rnd(){ sd=sd*747796405u+2891336453u; uint x=sd; x=((x>>((x>>28u)+4u))^x)*277803737u; return float((x>>22u)^x)*2.3283064365e-10; }
float crossed(int i,vec3 P,float bias){
  vec3 q=P-uCen; vec2 uv=vec2(dot(q,uLRt[i]),dot(q,uLUp[i]))/uRb; if(any(greaterThan(abs(uv),vec2(.99)))) return 0.;
  uv=uv*.5+.5; uv+=(vec2(rnd(),rnd())-.5)*2.2/uMap; uv=clamp(uv,2./uMap,1.-2./uMap);
  uv=(uv+vec2(float(i&1),float(i>>1)))*.5;
  float z=textureLod(uProxy,uv,0.).r, x=-dot(q,uLDir[i])-(z>0.?10.-z:-1.)-bias;
  vec4 a=textureLod(uS0,uv,0.), b=textureLod(uS1,uv,0.);
  if(x<=0.) return a.x*clamp(1.+x/uD0.x,0.,1.)*.5;
  if(x<uD0.x) return mix(a.x*.5,a.x,x/uD0.x);
  if(x<uD0.y) return mix(a.x,a.y,(x-uD0.x)/(uD0.y-uD0.x));
  if(x<uD0.z) return mix(a.y,a.z,(x-uD0.y)/(uD0.z-uD0.y));
  if(x<uD0.w) return mix(a.z,a.w,(x-uD0.z)/(uD0.w-uD0.z));
  if(x<uD1.x) return mix(a.w,b.x,(x-uD0.w)/(uD1.x-uD0.w));
  if(x<uD1.y) return mix(b.x,b.y,(x-uD1.x)/(uD1.y-uD1.x));
  if(x<uD1.z) return mix(b.y,b.z,(x-uD1.y)/(uD1.z-uD1.y));
  return mix(b.z,b.w,clamp((x-uD1.z)/uD1.z,0.,1.));
}`;

const HAIR_FS = `precision highp float; precision highp int; precision highp sampler2D;
#define PI 3.14159265
` + LIGHTING + /* glsl */`
centroid in vec3 vW,vT,vCol; centroid in float vA,vX; flat in uint vId; flat in float vGloss;
uniform float uShine,uRough,uGlow,uShadow; out vec4 o;
float g(float b,float x){ return exp(-.5*x*x/(b*b))/(2.5066*b); }
float fr(float c){ float k=1.-c; return .0465+.9535*k*k*k*k*k; }
// R = white skin of the hair, TT = light straight through it, TRT = in, bounce, out: the tinted highlight
vec3 fibre(vec3 L,vec3 V,vec3 T,vec3 C,float r,float gloss){
  float sl=clamp(dot(T,L),-1.,1.), sv=clamp(dot(T,V),-1.,1.), cd=cos(.5*abs(asin(sv)-asin(sl)));
  vec3 Lp=L-sl*T,Vp=V-sv*T; float cp=dot(Lp,Vp)*inversesqrt(dot(Lp,Lp)*dot(Vp,Vp)+1e-4), ch=sqrt(clamp(.5+.5*cp,0.,1.));
  float n=1.19/cd+.36*cd, a=.05, b=r*r; vec3 S=vec3(0.);
  float sh=sl+sv-2.*sin(-a)*(cos(a)*ch*sqrt(max(0.,1.-sv*sv))+sin(-a)*sv);
  S+=g(max(b*1.414*ch,.02),sh)*.25*ch*fr(sqrt(clamp(.5+.5*dot(L,V),0.,1.)))*uShine*gloss*1.7;
  float ia=1./n, h=ch*(1.+ia*(.6-.8*cp)), f=fr(cd*sqrt(clamp(1.-h*h,0.,1.)));
  S+=g(b*.5+.03,sl+sv-a)*exp(-3.65*cp-3.98)*(1.-f)*(1.-f)*pow(C,vec3(.5*sqrt(clamp(1.-h*h*ia*ia,0.,1.))/cd))*uGlow;
  f=fr(cd*.5);
  S+=g(b*2.,sl+sv-a*4.)*exp(17.*cp-16.78)*(1.-f)*(1.-f)*f*pow(C,vec3(.8/cd))*uShine*gloss*1.8;
  return S;
}
void main(){
  sd=vId*1973u+uSeed*9277u+1u; if(rnd()>vA) discard;
  sd^=uint(gl_FragCoord.x)*1597u+uint(gl_FragCoord.y)*51749u; rnd();
  vec3 T=normalize(vT), V=normalize(uEye-vW), C=vCol, sum=vec3(0.);
  T=normalize(T+(vec3(rnd(),rnd(),rnd())-.5)*.10);           // cuticle is never clean
  float sv=dot(T,V); vec3 af=pow(C,vec3(.30))*.94;            // what survives each hair on the way in
  for(int i=0;i<4;i++){
    vec3 L=uLDir[i]; float n=crossed(i,vW,.012)*uShadow*.95, dir=exp(-n);
    float sl=dot(T,L), cl=sqrt(max(0.,1.-sl*sl));
    vec3 thru=pow(af,vec3(n))*(1.-dir)*exp(-n*.10);           // light that came via other hairs
    vec3 S=fibre(L,V,T,C,uRough,vGloss)*dir;
    S+=fibre(L,V,T,C,min(uRough*1.9,.85),vGloss*.6)*thru*.52;
    // light that went past and came back from hairs behind this one
    vec3 back=pow(C,vec3(.85))*(.55+.45*dot(L,V)*.5)*cl*.235;
    S+=back*(dir+thru*.8);
    sum+=S*uLCol[i];
  }
  o=vec4(min(sum,vec3(14.)),0.);
}`;

const BODY_FS = `precision highp float; precision highp int; precision highp sampler2D;
` + LIGHTING + /* glsl */`
centroid in vec3 vW,vT,vCol; out vec4 o;
void main(){ sd=uint(gl_FragCoord.x)*1597u+uint(gl_FragCoord.y)*51749u+uSeed*9277u; rnd(); vec3 N=normalize(vT),s=vec3(0.);
  for(int i=0;i<4;i++){ float n=crossed(i,vW+N*.01,.03); s+=vCol*.32*max(0.,dot(N,uLDir[i]))*uLCol[i]*exp(-min(n,20.)*.62); } o=vec4(s,0.); }`;

// paper sweep: floor that curls up into a wall all the way round
const SET_VS = `precision highp float; in vec3 position; uniform mat4 uView,uProj; out vec3 vW;
void main(){ vW=position; gl_Position=uProj*uView*vec4(position,1.); }`;
const SET_FS = `precision highp float; precision highp int; precision highp sampler2D;
` + LIGHTING + /* glsl */`
in vec3 vW; out vec4 o; uniform vec3 uPaper; uniform float uSoft,uBlack,uPool; uniform vec4 uEnvS;
void main(){ sd=uint(gl_FragCoord.x)*1597u+uint(gl_FragCoord.y)*51749u+uSeed*9277u; rnd();
  float r=length(vW.xz), k=smoothstep(7.,13.,r); vec3 N=normalize(mix(vec3(0.,1.,0.),vec3(-vW.xz/max(r,1e-3),.25).xzy,k)); vec3 s=vec3(0.);
  // while he moves there are only a few light directions per picture: widen each one's shadow, more the further from his feet
  float wide=uSoft*min(1.1,.12+.34*r), turn=rnd()*6.2832; int taps=uSoft>.01?10:1;
  for(int i=0;i<4;i++){ float lit=0.; vec3 side=wide*(i<2?.35:1.)*uLRt[i], up=wide*(i<2?.35:1.)*uLUp[i];
    for(int j=0;j<taps;j++){ float a=turn+float(j)*2.39996, q=taps>1?sqrt((float(j)+.5)/10.):0.; lit+=exp(-min(crossed(i,vW+(side*cos(a)+up*sin(a))*q,0.),20.)*.75); }
    lit=mix(lit/float(taps),1.,i<2?0.:k*uSoft); float pool=i<2&&uEnvS.x<.5?mix(1.,.22,smoothstep(1.5,10.,r)):1.;
    s+=uPaper*.3183*max(0.,mix(dot(N,uLDir[i]),.28,k*.7))*uLCol[i]*pool*lit*mix(1.,.09*exp(-r*r*uPool),uBlack); }
  o=vec4(s,0.); }`;

// a real place: the panorama on a big dome whose lower half is pressed flat into the floor he stands on, darkened where he shades it
const ENV_FS = `precision highp float; precision highp int; precision highp sampler2D;
` + LIGHTING + /* glsl */`
in vec3 vW; out vec4 o; uniform sampler2D uEnv; uniform vec4 uEnvS; uniform float uSoft;
void main(){ sd=uint(gl_FragCoord.x)*1597u+uint(gl_FragCoord.y)*51749u+uSeed*9277u; rnd();
  vec3 d=normalize(vW-vec3(0.,3.,0.)); float a=atan(d.x,-d.z)-uEnvS.y; vec2 uv=vec2(fract(a/6.2831853+.5),acos(clamp(d.y,-1.,1.))/3.14159265);
  vec3 c=min(textureLod(uEnv,uv,.6).rgb,vec3(12.))*uEnvS.z; float r=length(vW.xz);
  if(vW.y<.02&&r<7.){ float all=1e-4,lit=0.,wide=.1+uSoft*min(1.,.1+.3*r),turn=rnd()*6.2832;
    for(int i=0;i<4;i++){ float w=max(0.,uLDir[i].y)*dot(uLCol[i],vec3(.2126,.7152,.0722)); all+=w; if(w<=0.) continue;
      for(int j=0;j<6;j++){ float an=turn+float(j)*2.39996,q=sqrt((float(j)+.5)/6.)*wide; lit+=w/6.*exp(-min(crossed(i,vW+(uLRt[i]*cos(an)+uLUp[i]*sin(an))*q,0.),20.)*.75); } }
    c*=mix(1.,lit/all,1.-smoothstep(4.,7.,r)); }
  o=vec4(c,0.); }`;

// see-through: nothing behind him but his shadow. Alpha below zero = how much of the page behind shows
const CLEAR_FS = `precision highp float; precision highp int; precision highp sampler2D;
` + LIGHTING + /* glsl */`
in vec3 vW; out vec4 o; uniform float uSoft;
void main(){ sd=uint(gl_FragCoord.x)*1597u+uint(gl_FragCoord.y)*51749u+uSeed*9277u; rnd(); float r=length(vW.xz), see=1.;
  if(vW.y<.02&&r<8.){ float all=1e-4,lit=0.,wide=.06+uSoft*min(.8,.08+.25*r),turn=rnd()*6.2832;
    for(int i=0;i<4;i++){ float w=max(0.,uLDir[i].y)*dot(uLCol[i],vec3(.2126,.7152,.0722)); all+=w; if(w<=0.) continue;
      for(int j=0;j<6;j++){ float an=turn+float(j)*2.39996,q=sqrt((float(j)+.5)/6.)*wide; lit+=w/6.*exp(-min(crossed(i,vW+(uLRt[i]*cos(an)+uLUp[i]*sin(an))*q,0.),20.)*.75); } }
    see=mix(1.,pow(lit/all,.45),1.-smoothstep(5.,8.,r)); }
  o=vec4(0.,0.,0.,-see); }`;

const ACC_FS = `precision highp float; precision highp sampler2D; uniform sampler2D uNew,uOld; uniform float uMix; out vec4 o;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); o=mix(texelFetch(uOld,p,0),texelFetch(uNew,p,0),uMix); }`;

const OUT_FS = /* glsl */`precision highp float; precision highp sampler2D; uniform sampler2D uOld; uniform vec2 uRes,uFishC; uniform float uExp,uGrain,uFish; out vec4 o;
vec3 agx(vec3 v){ v=mat3(.842479062,.0423282422,.0423756549,.0784336,.878468636,.0784336,.0792237451,.0791661274,.879142974)*v;
  v=(clamp(log2(max(v,1e-8)),-12.47393,4.026069)+12.47393)/16.5; vec3 x2=v*v,x4=x2*x2;
  v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
  v=pow(max(v,0.),vec3(1.22)); float l=dot(v,vec3(.2126,.7152,.0722)); v=l+1.22*(v-l);
  return mat3(1.19687900512,-.0528968517,-.0529716355,-.098020881,1.15190313,-.09804345,-.09902974,-.098961177,1.151073673)*v; }
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 uv=gl_FragCoord.xy/uRes, a=uv-.5;
  vec2 asp=vec2(uRes.x/uRes.y,1.), q=(uv-uFishC)*asp; float R2=dot(asp,asp)*.25; uv=uFishC+q/asp*(1.+uFish*min(dot(q,q)/R2,1.6))/(1.+uFish);
  // above: fisheye, the middle swells and the edges bend
  vec3 c=textureLod(uOld,uv,0.).rgb;
  vec3 b=vec3(0.); for(int i=0;i<16;i++){ float f=float(i)*2.39996, r=sqrt((float(i)+.5)/16.)*.022; b+=min(textureLod(uOld,uv+vec2(cos(f)*uRes.y/uRes.x,sin(f))*r,0.).rgb,vec3(4.)); }
  c=mix(c,b/16.,.045); c*=uExp*(1.-.55*dot(a,a));
  float al=textureLod(uOld,uv,0.).a, ink=clamp(al,0.,1.), see=clamp(-al,0.,1.), rest=max(1.-ink-see,.02); c=clamp(agx(c/rest)*(1.-ink)+ink,0.,1.); c+=(h(gl_FragCoord.xy)+h(gl_FragCoord.yx+7.)-1.)*uGrain; o=vec4(max(c,0.)*(1.-see),1.-see); }`;

// ------------------------------------------------------------------ the class
export class WoogieFur {
  constructor(renderer, { maxHairs = 260000, lightMap = 1024, bodies = 1, shape = null } = {}) {
    this.shape = shape; const sub = s => shape ? s.replace(SURFACE, () => shape.glsl) : s;
    this.bodies = bodies; this.crowd = bodies > 1; this.props = [];   // props: more things that shade and are shaded, { main, light, on }
    this.r = renderer; renderer.autoClear = false; this.max = maxHairs; this.map = lightMap;
    const gl = renderer.getContext();
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('This browser cannot draw the fur (no float targets).');
    this.fullFloat = !!gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
    this.s = { ...DEFAULTS }; this.samples = 0; this.light = LIGHTS.Studio; this.lens = 0.014; this.lightThin = 2; this.focus = null;
    this.rows = Math.ceil(maxHairs / PER_ROW);
    const ft = this.fullFloat ? THREE.FloatType : THREE.HalfFloatType;
    const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false };
    this.pts = new THREE.WebGLRenderTarget(TW, this.rows, { ...near, type: ft });
    const M = lightMap * 2, hf = { type: THREE.HalfFloatType };
    this.proxyRT = new THREE.WebGLRenderTarget(M, M, { ...near, ...hf, depthBuffer: true });
    this.layRT = new THREE.WebGLRenderTarget(M, M, { ...hf, count: 2, depthBuffer: false });
    const dt = (w, h) => { const t = new THREE.DataTexture(new Float32Array(w * h * 4), w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    this.gTex = dt(256, bodies); this.jTex = dt(NJ, 4 * bodies); this.eTex = dt(7, 2 * bodies); this.floor = null; this.aTex = dt(PER_ROW, this.rows); this.bTex = dt(PER_ROW, this.rows); this.cTex = dt(PER_ROW, this.rows);
    const V3 = () => new THREE.Vector3(), V4 = () => new THREE.Vector4(), v = value => ({ value });
    const U = this.U = {
      uJoints: v(this.jTex), uL: v(1), uR: v(.4), uSegs: v(0), uSegDepth: v(0), uA: v(this.aTex), uB2: v(this.bTex), uC: v(this.cTex), uPts: v(this.pts.texture),
      uRowsB: v(this.rows), uEyeT: v(this.eTex), uTrim: v(.9), uEyeP: v(Array.from({ length: 2 * bodies }, () => new THREE.Vector4(0, 0, 0, 0))), uEyeD: v(Array.from({ length: 2 * bodies }, V4)), uBreath: v(0), uTime: v(0), uWind: v(0), uView: v(new THREE.Matrix4()), uProj: v(new THREE.Matrix4()), uPx: v(.001), uEye: v(V3()), uCen: v(V3()), uRb: v(2), uTexel: v(.004), uMap: v(lightMap), uLMul: v(1),
      uLR: v(V3()), uLU: v(V3()), uLD: v(V3()), uD0: v(V4()), uD1: v(V4()), uSeed: v(0), uProxy: v(null), uS0: v(null), uS1: v(null),
      uLDir: v([V3(), V3(), V3(), V3()]), uLCol: v([V3(), V3(), V3(), V3()]), uLRt: v([V3(), V3(), V3(), V3()]), uLUp: v([V3(), V3(), V3(), V3()]),
      uCRoot: v(V3()), uCTip: v(V3()), uCBand: v(V3()), uGrad: v(this.gTex), uGradS: v(new THREE.Vector4()), uPaper: v(V3()), uBlack: v(0), uPool: v(.16), uEnv: v(null), uEnvS: v(new THREE.Vector4(0, 0, .55, 0)), uNew: v(null), uOld: v(null), uMix: v(1), uRes: v(new THREE.Vector2()), uExp: v(1), uSoft: v(0), uFish: v(0), uFishC: v(new THREE.Vector2(.5, .5)), uGrain: v(.009), uWetC: v(new THREE.Vector3(.36, .37, .35)), uDye: v(new THREE.Vector3(0, 0, .4)),
    };
    for (const k of ['Len','LenVar','Under','UnderLen','Head','Tail','Clump','Fine','Splay','Curl','CurlF','Frizz','Stand','Comb','Swirl','Messy','Droop','Loft','Fly','Thick','Taper','Band','Band0','Band1','BandS','CVar','Grey','Shine','Rough','Glow','Shadow']) U['u' + k] = v(0);
    const mat = (vs, fs, extra = {}, own = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: sub(vs), fragmentShader: sub(fs), uniforms: { ...U, ...shape?.uniforms, ...own }, ...extra, defines: { NB: bodies, ...(shape ? { SHAPE: 1 } : {}), ...extra.defines } });
    const flat = { depthTest: false, depthWrite: false }, add = { ...flat, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation };
    const scene = (geo, m) => { const o = new THREE.Mesh(geo, m), s = new THREE.Scene(); o.frustumCulled = false; s.add(o); s.matrixAutoUpdate = false; return s; };
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]), 3));
    const ribbon = step => { const p = [], ix = []; let n = 0; for (let k = 0; k < NP - .01; k += step) { p.push(k,-1,0,k,1,0); if (n) ix.push(n-2,n-1,n,n-1,n+1,n); n += 2; }
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); return g; };
    this.hairGeo = ribbon(.6); this.hairGeoL = ribbon(3);
    const bp = [], bi = [], A = 140, B = 40; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { bp.push(.5 - .5 * Math.cos(Math.PI * i / A) * (1), j / B, 0); if (i < A && j < B) { const a = i * (B + 1) + j, b = a + B + 1; bi.push(a, a + 1, b, b, a + 1, b + 1); } }
    const body = new THREE.InstancedBufferGeometry(); body.instanceCount = bodies; body.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bp), 3)); body.setIndex(bi); if (shape) { body.setAttribute('position', new THREE.BufferAttribute(shape.geo.position, 3)); body.setIndex(new THREE.BufferAttribute(shape.geo.index, 1)); }
    const sp = [], si = [], prof = []; for (let i = 0; i <= 40; i++) { const r = i / 40 * 16; prof.push([r, r < 7 ? 0 : 9 * Math.pow((r - 7) / 9, 2.2)]); } prof.push([17, 24]);
    prof.forEach(([r, y], i) => { for (let j = 0; j <= 64; j++) { const a = j / 64 * 2 * Math.PI; sp.push(r * Math.cos(a), y, r * Math.sin(a)); if (i < prof.length - 1 && j < 64) { const q = i * 65 + j; si.push(q, q + 1, q + 65, q + 65, q + 1, q + 66); } } });
    const set = new THREE.BufferGeometry(); set.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sp), 3)); set.setIndex(si);
    Object.assign(this, { mat, scene, add, extra: null });
    const L = { defines: { LIGHT: 1 } }, ds = { side: THREE.DoubleSide };
    this.inflate = v(0); this.rowsM = v(this.rows); this.rowsL = v(this.rows); this.step1 = v(1); this.step3 = v(3); const skin = this.skin = v(V3());
    this.sBake = scene(tri, mat(TRI_VS, BAKE, flat));
    this.sProxy = scene(body, mat(BODY_VS, PROXY_FS, { ...L, ...ds }, { uInflate: this.inflate }));
    this.sBodyL = scene(body, mat(BODY_VS, LAYER_FS, { ...add, ...L, ...ds }, { uInflate: v(0), uSolid: v(12) }));
    this.sHairL = scene(this.hairGeoL, mat(HAIR_VS, LAYER_FS, { ...add, ...L, ...ds }, { uSolid: v(0), uStep: this.step3, uRowsD: this.rowsL }));
    this.sHair = scene(this.hairGeo, mat(HAIR_VS, HAIR_FS, ds, { uStep: this.step1, uRowsD: this.rowsM }));
    this.sBody = scene(body, mat(BODY_VS, BODY_FS, ds, { uInflate: v(0), uCRoot: skin }));
    this.sSet = scene(set, mat(SET_VS, SET_FS, ds)); const dome = new THREE.SphereGeometry(26, 96, 64), dp = dome.getAttribute('position');
    for (let i = 0; i < dp.count; i++) if (dp.getY(i) < 0) dp.setY(i, 0);
    this.sEnv = scene(dome, mat(SET_VS, ENV_FS, ds));
    this.sClear = scene(dome, mat(SET_VS, CLEAR_FS, ds));
    this.sAcc = scene(tri, mat(TRI_VS, ACC_FS, flat)); this.sOut = scene(tri, mat(TRI_VS, OUT_FS, flat));
    this.cam = new THREE.Camera(); this._roots(); this.set({});
  }

  // straight-tube position of a root, used to find who clumps with whom
  _flat(s, th, L, R) { const sc = Math.min(Math.max(s, 0), L), a = Math.min(1, Math.max(-1, (s - sc) / R)), c = Math.sqrt(1 - a * a) * R; return [sc + a * R, c * Math.cos(th), c * Math.sin(th)]; }
  _roots() { this.rootKey = null; this.clumpKey = null; }
  _seed() {
    const { radius: R, clumpSize } = this.s, L = this.L || 3, n = this.max, A = this.aTex.image.data, rk = L.toFixed(3) + R;
    if (this.rootKey !== rk) {
      this.rootKey = rk; this.clumpKey = null; let x = 12345; const rn = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
      if (this.shape) this.shape.roots(n, A); else for (let i = 0; i < n; i++) { const s = frac(.5 + i * .7548776662), t = frac(.5 + i * .5698402910); A[i*4] = -R + (L + 2 * R) * frac(s + rn() * .004); A[i*4+1] = (t + rn() * .004) * 2 * Math.PI; A[i*4+2] = rn(); A[i*4+3] = rn(); }
      this.aTex.needsUpdate = true;
    }
    const ck = rk + '|' + clumpSize.toFixed(3); if (this.clumpKey === ck) return; this.clumpKey = ck;
    const sh = this.shape, [lo, hi] = sh ? sh.box : [[-R, -R, -R], [L + R, R, R]], place = (s, t) => sh ? sh.flat(s, t) : this._flat(s, t, L, R);
    const near = (size, data) => {
      const area = sh ? sh.area : 2 * Math.PI * R * (L + 2 * R), m = Math.max(8, Math.min(60000, Math.round(area / (size * size * .8)))), cell = size * 1.3, C = new Float32Array(m * 7), S4 = new Float32Array(m * 4); if (sh) sh.roots(m, S4, 77);
      const [gx, gy, gz] = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / cell) + 3), key = (x, y, z) => ((x - lo[0]) / cell | 0) + 1 + gx * (((y - lo[1]) / cell | 0) + 1 + gy * (((z - lo[2]) / cell | 0) + 1));
      const head = new Int32Array(gx * gy * gz).fill(-1), next = new Int32Array(m);
      for (let i = 0; i < m; i++) { const s = sh ? S4[i * 4] : -R + (L + 2 * R) * frac(.31 + i * .7548776662 + Math.sin(i * 12.9) * .5 / Math.sqrt(m)), th = sh ? S4[i * 4 + 1] : frac(.17 + i * .5698402910 + Math.sin(i * 78.2) * .5 / Math.sqrt(m)) * 2 * Math.PI, p = place(s, th);
        C.set([s, th, frac(Math.sin(i * 127.1 + 3.3) * 43758.5), frac(Math.sin(i * 311.7 + 1.1) * 24634.6), ...p], i * 7); const k = key(...p); next[i] = head[k]; head[k] = i; }
      for (let i = 0; i < n; i++) { const p = place(A[i*4], A[i*4+1]), k = key(...p); let bd = 1e9, b = 0;
        for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) for (let j = head[k + a + gx * (e + gy * f)]; j >= 0; j = next[j]) { const q = j * 7, d = (C[q+4]-p[0])**2 + (C[q+5]-p[1])**2 + (C[q+6]-p[2])**2; if (d < bd) { bd = d; b = q; } }
        data[i*4] = C[b]; data[i*4+1] = C[b+1]; data[i*4+2] = C[b+2]; data[i*4+3] = C[b+3]; }
    };
    near(clumpSize, this.bTex.image.data); near(Math.max(.022, clumpSize * .32), this.cTex.image.data); this.bTex.needsUpdate = this.cTex.needsUpdate = true;
  }

  set(part) { Object.assign(this.s, part); const s = this.s, U = this.U, m = { Len:'length', LenVar:'lengthVar', Under:'under', UnderLen:'underLength', Head:'headFluff', Tail:'tailFluff', Clump:'clump', Fine:'fineClump', Splay:'splay', Curl:'curl', CurlF:'curlFreq', Frizz:'frizz', Stand:'stand', Comb:'comb', Swirl:'swirl', Messy:'messy', Droop:'droop', Loft:'loft', Fly:'flyaway', Thick:'thickness', Taper:'taper', Band:'band', Band0:'bandStart', Band1:'bandEnd', BandS:'bandSoft', CVar:'colorVar', Grey:'grey', Shine:'shine', Rough:'roughness', Glow:'glow', Shadow:'shadow', R:'radius', Segs:'segments', SegDepth:'segmentDepth' };
    for (const k in m) U['u' + k].value = s[m[k]];
    U.uCRoot.value.copy(lin(s.colorRoot)); U.uCTip.value.copy(lin(s.colorTip)); U.uCBand.value.copy(lin(s.colorBand)); this._ramp(); this.skin.value.copy(lin(s.skin)); this.dirty = true; this.samples = 0; }
  // b: which body, for a crowd where each has its own colours
  _ramp(b = 0, s = this.s) {
    const S = [...s.gradStops].sort((a, b) => a[0] - b[0]), D = this.gTex.image.data, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), C = S.map(q => hex(q[1]));
    for (let i = 0, j = 0; i < 256; i++) { const x = i / 255; while (j < S.length - 2 && x > S[j + 1][0]) j++; const k = Math.min(j + 1, S.length - 1), f = Math.min(1, Math.max(0, (x - S[j][0]) / Math.max(1e-5, S[k][0] - S[j][0])));
      for (let c = 0; c < 3; c++) D[(b * 256 + i) * 4 + c] = Math.pow(C[j][c] + (C[k][c] - C[j][c]) * f, 2.2); D[(b * 256 + i) * 4 + 3] = s.gradAlong; }
    this.gTex.needsUpdate = true; this.U.uGradS.value.set(this.s.grad, this.s.gradAlong, this.s.gradRoot, this.s.gradMix);
  }
  setLight(l) { this.light = typeof l === 'string' ? LIGHTS[l] : l; this.samples = 0; }

  // joints: [{p:[x,y,z], n:[x,y,z], u}]  n = any steady sideways direction at that joint
  setJoints(J, length) {   // length: the body's own length. Give it while animating, so hair roots stay put
    const P = new THREE.CatmullRomCurve3(J.map(j => new THREE.Vector3(...j.p)), false, 'centripetal'), D = this.jTex.image.data, N = NJ;
    P.arcLengthDivisions = 200; P.updateArcLengths(); const len = P.getLength(); this.L = length || len; this.U.uL.value = this.L;
    const box = new THREE.Box3(), n = new THREE.Vector3();
    for (let i = 0; i < N; i++) { const u = i / (N - 1), t = P.getUtoTmapping(u), p = P.getPoint(t), T = P.getTangent(t), x = t * (J.length - 1), a = Math.min(Math.floor(x), J.length - 2), f = x - a;
      n.set(...J[a].n).lerp(new THREE.Vector3(...J[a + 1].n), f); n.addScaledVector(T, -n.dot(T)).normalize(); box.expandByPoint(p);
      D.set([p.x, p.y, p.z, 1], i * 4); D.set([n.x, n.y, n.z, 0], (N + i) * 4); D.set([T.x, T.y, T.z, 0], (2 * N + i) * 4);
      const g = J[a].lag, h = J[a + 1].lag; if (g) D.set([g[0] + (h[0] - g[0]) * f, g[1] + (h[1] - g[1]) * f, g[2] + (h[2] - g[2]) * f, 0], (3 * N + i) * 4); }
    this.jTex.needsUpdate = true; this.box = box; this.dirty = true;
  }

  // one body of a crowd, ready made: P = NJ points evenly along the body, F = a sideways direction at each, G = how the fur lags (or null), all at size 1.
  // Call for every body, then crowdDone(length, world box)
  // dye(b, [r,g,b]) after it: which goop he is soaked in (needs uDye.x)
  dye(b, c) { const D = this.jTex.image.data, o = (b * 4 + 2) * NJ * 4; for (let i = 0; i < 3; i++) D[o + (i + 1) * 4 + 3] = c[i]; }
  // boom: seconds since it popped (0 = alive). coat: which colour ramp. wet: how soaked at each point (or null)
  setBody(b, P, F, G, size, boom = 0, coat = b, wet = null) {
    const D = this.jTex.image.data, N = NJ, o = b * 4 * N * 4; let tx = 0, ty = 1, tz = 0;
    for (let i = 0; i < N; i++) { const q = Math.min(i + 1, N - 1) * 3, r = Math.max(i - 1, 0) * 3, k = o + i * 4; tx = P[q] - P[r]; ty = P[q+1] - P[r+1]; tz = P[q+2] - P[r+2]; const l = Math.hypot(tx, ty, tz) || 1;
      for (let c = 0; c < 3; c++) { D[k + c] = P[i*3+c]; D[k + 4*N + c] = F[i*3+c]; D[k + 12*N + c] = G ? G[i*3+c] : 0; } D[k + 3] = size; D[k + 4*N + 3] = boom; D[k + 8*N + 3] = coat; D[k + 12*N + 3] = wet ? wet[i] : 0; D[k + 8*N] = tx / l; D[k + 8*N + 1] = ty / l; D[k + 8*N + 2] = tz / l; }
  }
  crowdDone(length, box) { this.L = length; this.U.uL.value = length; this.box = box; this.jTex.needsUpdate = true; this.dirty = true; }

  _full(scene, rt) { this.r.setRenderTarget(rt); this.r.render(scene, this.cam); }
  _bake() {
    this._seed(); const s = this.s, c = this.U.uCen.value; this.box.getCenter(c);
    const reach = s.length * Math.max(1, 1 + s.headFluff, 1 + s.tailFluff); this.U.uRb.value = this.box.getSize(new THREE.Vector3()).length() / 2 + s.radius + reach * 1.05;
    this.U.uTexel.value = this.U.uRb.value * 2 / this.map * 1.1;
    const th = reach * Math.min(1, .35 + .5 * s.stand / (1 + s.droop)); this.inflate.value = th * .85;
    const d = [.03, .08, .16, .28, .45, .7, 1.1, 2].map(x => x * th * 1.25); this.U.uD0.value.set(...d.slice(0, 4)); this.U.uD1.value.set(...d.slice(4));
    this.pts.viewport.set(0, 0, TW, this.crowd ? this.bodies * this.U.uRowsB.value : Math.min(this.rows, Math.ceil((this.drawn || this.max) / PER_ROW))); this._full(this.sBake, this.pts); this.dirty = false;
  }
  _size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; for (const k of ['ms', 'a0', 'a1']) this[k]?.dispose();
    this.ms = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); const o = { type: this.fullFloat ? THREE.FloatType : THREE.HalfFloatType, depthBuffer: false };
    this.a0 = new THREE.WebGLRenderTarget(w, h, o); this.a1 = new THREE.WebGLRenderTarget(w, h, o); this.samples = 0;
  }
  // env = what loadHDR gave, or null for the studio lights. turn in degrees
  setEnv(env, turn = 0) {
    if (env && env !== this.env) { const H = new Uint16Array(env.data.length); for (let i = 0; i < H.length; i++) H[i] = THREE.DataUtils.toHalfFloat(env.data[i]); this.U.uEnv.value?.dispose();
      const t = this.U.uEnv.value = new THREE.DataTexture(H, env.w, env.h, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; }
    this.env = env; this.turn = turn * Math.PI / 180; this.U.uEnvS.value.x = env ? 1 : 0; this.U.uEnvS.value.y = this.turn; this.samples = 0;
  }
  // Paper, Black, Place (the panorama itself, only with an env) or Clear (see-through, needs a canvas with alpha)
  setBack(name) { this.back = name; this.U.uBlack.value = name === 'Black' ? 1 : 0; this.samples = 0; }
  _lights(i) {
    const U = this.U, l = this.light, D = Math.PI / 180, up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    const put = (k, d, c, I) => { U.uLDir.value[k].copy(d); a.crossVectors(Math.abs(d.y) > .98 ? new THREE.Vector3(1, 0, 0) : up, d).normalize(); b.crossVectors(d, a); U.uLRt.value[k].copy(a); U.uLUp.value[k].copy(b); U.uLCol.value[k].set(c[0] * I, c[1] * I, c[2] * I); };
    if (this.env) { const cs = Math.cos(this.turn), sn = Math.sin(this.turn);
      for (let k = 0; k < 4; k++) { const q = this.env.sample((k + halton(i + 1, 2)) / 4, frac(halton(i + 1, 3) + k * .618)), [x, y, z] = q.dir; dir.set(x * cs - z * sn, y, x * sn + z * cs); put(k, dir, q.col, .25); } return; }
    [l.key, l.rim].forEach((q, k) => { const el = q.el * D, az = q.az * D, x = halton(i + 1, 2 + k * 3) * 2 - 1, y = halton(i + 1, 3 + k * 4) * 2 - 1, z = Math.tan(q.size * D);
      dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); a.crossVectors(up, dir).normalize(); b.crossVectors(dir, a); dir.addScaledVector(a, x * z).addScaledVector(b, y * z).normalize(); put(k, dir, q.c, q.I); });
    for (let k = 0; k < 2; k++) { const j = i * 2 + k, y = k ? halton(i + 1, 2) : -halton(i + 1, 2), az = frac(.2 + j * .6180339887) * 2 * Math.PI, r = Math.sqrt(1 - y * y); dir.set(Math.cos(az) * r, y, Math.sin(az) * r);
      const t = Math.sqrt(Math.abs(y)), e = y > 0 ? l.top : l.bot; put(2 + k, dir, [0, 1, 2].map(n => l.mid[n] + (e[n] - l.mid[n]) * t), 2 * Math.PI); }
  }
  // one call = `passes` more samples of the same picture. moving = start over, no lens blur, steady pattern.
  // window = how many samples the picture remembers. Small while things move, endless when still.
  // lod = share of the hairs to draw (fewer, a bit thicker).
  render(camera, { passes = 2, moving = false, window = Infinity, target = null, lod = 1 } = {}) {
    const r = this.r, U = this.U, M = this.map, sz = r.getDrawingBufferSize(new THREE.Vector2()); this._size(sz.x, sz.y);
    if (moving) this.samples = 0;
    let H = Math.min(this.max, Math.round(this.s.hairs * lod)); const B = this.bodies;
    if (this.crowd) { const n = Math.max(2, 2 * Math.floor(H / PER_ROW / B / 2)); if (n !== U.uRowsB.value) this.dirty = true; U.uRowsB.value = this.rowsM.value = n; this.rowsL.value = n / 2; H = n * B * PER_ROW; }   // hairs is the whole crowd's
    this.hairGeo.instanceCount = this.drawn = H; U.uThick.value = this.s.thickness * Math.pow(lod, -.65); this.hairGeoL.instanceCount = Math.ceil(H / this.lightThin); U.uLMul.value = this.lightThin;
    { const D = this.eTex.image.data, X = this.extra?.u; for (let i = 0; i < 2 * B; i++) { const o = i * 28, put = (k, v, w) => { D[o + k*4] = v.x; D[o + k*4 + 1] = v.y; D[o + k*4 + 2] = v.z; D[o + k*4 + 3] = w; }; put(0, U.uEyeP.value[i], U.uEyeP.value[i].w); put(1, U.uEyeD.value[i], 0); if (X) { put(2, X.uEX.value[i], X.uLid.value[i]); const c = X.uLidC?.value[i]; put(3, X.uEY.value[i], c ? 1 : 0); put(4, X.uLX.value[i], c ? c.x : 0); put(5, X.uLY.value[i], c ? c.y : 0); put(6, X.uLZ.value[i], c ? c.z : 0); } } this.eTex.needsUpdate = true; }
    if (H > (this.baked || 0)) this.dirty = true; if (this.dirty) { this._bake(); this.baked = H; }
    camera.updateMatrixWorld(); r.setClearColor(0x000000, 0); U.uPaper.value.set(...this.light.paper); U.uExp.value = this.light.exposure; U.uRes.value.copy(sz);
    const e = camera.matrixWorld.elements, rt = new THREE.Vector3(e[0], e[1], e[2]), upv = new THREE.Vector3(e[4], e[5], e[6]), eye = new THREE.Vector3(e[12], e[13], e[14]);
    const f = this.focus ? this.focus.clone().sub(eye).dot(new THREE.Vector3(-e[8], -e[9], -e[10])) : eye.distanceTo(U.uCen.value) - this.s.radius - this.s.length * .45, m = new THREE.Matrix4();
    if (window < passes * 2.5) { this.samples = 0; window = passes; }   // too fast to remember anything: a clean picture each frame
    U.uSoft.value += (Math.min(1, Math.max(0, 1 - (window - 20) / 70)) - U.uSoft.value) * .12;
    for (let p = 0; p < passes; p++) {
      const steady = window <= passes * 1.5, i = steady ? p : this.tick = ((this.tick || 0) + 1) % 4096; this._lights(i); U.uSeed.value = i;
      U.uProxy.value = null; r.setRenderTarget(this.proxyRT); this.proxyRT.viewport.set(0, 0, 2 * M, 2 * M); r.setRenderTarget(this.proxyRT); r.clear();
      const tile = (rt2, k) => { rt2.viewport.set((k & 1) * M, (k >> 1) * M, M, M); r.setRenderTarget(rt2); U.uLR.value.copy(U.uLRt.value[k]); U.uLU.value.copy(U.uLUp.value[k]); U.uLD.value.copy(U.uLDir.value[k]); };
      for (let k = 0; k < 4; k++) { tile(this.proxyRT, k); r.render(this.sProxy, this.cam); for (const q of this.props) if (q.on && q.proxy) r.render(q.proxy, this.cam); }
      U.uProxy.value = this.proxyRT.texture; U.uS0.value = U.uS1.value = null; this.layRT.viewport.set(0, 0, 2 * M, 2 * M); r.setRenderTarget(this.layRT); r.clear();
      for (let k = 0; k < 4; k++) { tile(this.layRT, k); r.render(this.sBodyL, this.cam); r.render(this.sHairL, this.cam); if (this.extra?.on) r.render(this.extra.light, this.cam); for (const q of this.props) if (q.on) r.render(q.light, this.cam); }
      U.uS0.value = this.layRT.textures[0]; U.uS1.value = this.layRT.textures[1];
      const q = Math.sqrt(halton(i + 1, 5)) * (moving || window < 20 ? 0 : this.lens), a = halton(i + 1, 7) * 6.2832, dx = Math.cos(a) * q, dy = Math.sin(a) * q;
      U.uEye.value.copy(eye).addScaledVector(rt, dx).addScaledVector(upv, dy);
      m.copy(camera.matrixWorld).setPosition(U.uEye.value); U.uView.value.copy(m).invert();
      const P = U.uProj.value.copy(camera.projectionMatrix).elements; P[8] += -P[0] * dx / f + (halton(i + 1, 2) - .5) * 2 / sz.x; P[9] += -P[5] * dy / f + (halton(i + 1, 3) - .5) * 2 / sz.y;
      U.uPx.value = 2 / (P[5] * sz.y);
      r.setRenderTarget(this.ms); r.clear(); r.render(this.floor ? this.floor : this.back === 'Clear' ? this.sClear : this.env && this.back === 'Place' ? this.sEnv : this.sSet, this.cam); r.render(this.sBody, this.cam); if (this.extra?.on) r.render(this.extra.main, this.cam); for (const q of this.props) if (q.on) r.render(q.main, this.cam); r.render(this.sHair, this.cam);
      U.uNew.value = this.ms.texture; U.uOld.value = this.a0.texture; U.uMix.value = 1 / Math.min(this.samples + 1, Math.max(window, passes)); this._full(this.sAcc, this.a1); [this.a0, this.a1] = [this.a1, this.a0]; this.samples++;
    }
    U.uOld.value = this.a0.texture; this._full(this.sOut, target);
  }
}
