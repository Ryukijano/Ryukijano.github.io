/**
 * Draws solid things as an ink drawing: heavy contours, thin seams, creases, hatching that sticks to the surface and
 * the shadows that parts throw on each other. Inside a round lens the shells turn to ghosts and what is in them is
 * drawn in white ink. WebGL2, no libraries. Lengths are metres, y is up.
 */
export const V = {
  add: (a, b) => a.map((v, i) => v + b[i]),
  sub: (a, b) => a.map((v, i) => v - b[i]),
  mul: (a, k) => a.map((v) => v * k),
  dot: (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
  cross: ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x],
  len: (a) => Math.hypot(...a),
  unit: (a) => V.mul(a, 1 / (Math.hypot(...a) || 1)),
  mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
};

/** 4x4 matrices, column by column, as plain arrays. `M.chain(a, b, c)` puts c on first. */
export const M = {
  one: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c += 1) for (let r = 0; r < 4; r += 1) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  chain: (...list) => list.reduce(M.mul),
  move: (x = 0, y = 0, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  scale: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  turnX: (a) => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1],
  turnY: (a) => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1],
  turnZ: (a) => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  /** Its y axis along `y`, its x axis as near `x` as it can be, at `at`. */
  frame(at, y, x = [1, 0, 0]) {
    const b = V.unit(y);
    let c = V.cross(x, b);
    if (V.len(c) < 1e-4) c = V.cross([0, 0, 1], b);
    c = V.unit(c);
    const a = V.cross(b, c);
    return [...a, 0, ...b, 0, ...c, 0, ...at, 1];
  },
  look(eye, to, up = [0, 1, 0]) {
    const z = V.unit(V.sub(eye, to));
    const x = V.unit(V.cross(up, z));
    const y = V.cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1];
  },
  lens(fov, wide, near = 0.1, far = 60) {
    const f = 1 / Math.tan(fov / 2);
    return [f / wide, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
  },
  at: (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]],
  dir: (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z],
};

/* Shapes. Each is { p, n, i }: points, normals, triangles. All are centred unless it says otherwise. */

export function box(w, h, d, r = 0.004, k = 2) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const half = [w / 2, h / 2, d / 2];
  const o = { p: [], n: [], i: [] };
  const steps = (a) => [...Array(k + 1).keys()].map((s) => -a + (r * s) / k).concat([...Array(k + 1).keys()].map((s) => a - r + (r * s) / k));
  for (let axis = 0; axis < 3; axis += 1) {
    for (const side of [-1, 1]) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      const [us, vs] = [steps(half[u]), steps(half[v])];
      const from = o.p.length / 3;
      for (const a of us) {
        for (const b of vs) {
          const p = [0, 0, 0];
          p[axis] = side * half[axis];
          p[u] = a;
          p[v] = b;
          const core = p.map((c, j) => Math.max(-half[j] + r, Math.min(half[j] - r, c)));
          const n = V.unit(V.sub(p, core));
          o.p.push(...V.add(core, V.mul(n, r)));
          o.n.push(...n);
        }
      }
      const across = vs.length;
      for (let a = 0; a < us.length - 1; a += 1) {
        for (let b = 0; b < across - 1; b += 1) {
          const q = from + a * across + b;
          const quad = [q, q + across, q + across + 1, q, q + across + 1, q + 1];
          o.i.push(...(side > 0 ? quad : [quad[0], quad[2], quad[1], quad[3], quad[5], quad[4]]));
        }
      }
    }
  }
  return o;
}

/** A turned part round the y axis. `line` is [[radius, height], ...] from the bottom up. Corners sharper than `crease` stay sharp. */
export function turned(line, n = 48, crease = 0.6) {
  const o = { p: [], n: [], i: [] };
  const normals = line.slice(1).map(([r, y], j) => V.unit([y - line[j][1], -(r - line[j][0])]));
  for (let j = 0; j < normals.length; j += 1) {
    const ends = [0, 1].map((e) => {
      const other = normals[j + (e ? 1 : -1)];
      return other && Math.acos(Math.min(1, V.dot(other, normals[j]))) < crease ? V.unit(V.add(other, normals[j])) : normals[j];
    });
    const from = o.p.length / 3;
    for (let s = 0; s <= n; s += 1) {
      const [c, z] = [Math.cos((s / n) * 2 * Math.PI), Math.sin((s / n) * 2 * Math.PI)];
      for (const e of [0, 1]) {
        const [r, y] = line[j + e];
        o.p.push(r * c, y, r * z);
        o.n.push(ends[e][0] * c, ends[e][1], ends[e][0] * z);
      }
    }
    for (let s = 0; s < n; s += 1) {
      const q = from + s * 2;
      // At the axis two corners are one, and half of the quad is nothing.
      if (line[j][0] > 1e-6) o.i.push(q, q + 1, q + 2);
      if (line[j + 1][0] > 1e-6) o.i.push(q + 1, q + 3, q + 2);
    }
  }
  return o;
}
/** A rod along y with rounded rims of `b`. */
export const rod = (r, h, b = 0.006, n = 48) => turned([[0, -h / 2], [r - b, -h / 2], [r - b * 0.3, -h / 2 + b * 0.3], [r, -h / 2 + b], [r, h / 2 - b], [r - b * 0.3, h / 2 - b * 0.3], [r - b, h / 2], [0, h / 2]], n);
export const ball = (r, n = 32) => turned([...Array(n / 2 + 1).keys()].map((j) => [r * Math.sin((j / (n / 2)) * Math.PI), -r * Math.cos((j / (n / 2)) * Math.PI)]), n, 9);
export const ring = (R, r, n = 56, k = 14) => turned([...Array(k + 1).keys()].map((j) => [R + r * Math.cos((j / k) * 2 * Math.PI), r * Math.sin((j / k) * 2 * Math.PI)]), n, 9);
/** A cone-ended limb along y, from radius a at the bottom to b at the top. */
export const limb = (a, b, h, n = 40) => {
  const cap = (r, y, up) => [...Array(7).keys()].map((j) => (up ? [r * Math.cos((j / 6) * Math.PI / 2), y + r * Math.sin((j / 6) * Math.PI / 2)] : [r * Math.sin((j / 6) * Math.PI / 2), y - r * Math.cos((j / 6) * Math.PI / 2)]));
  return turned([...cap(a, -h / 2, false), ...cap(b, h / 2, true)], n, 9);
};

/** A flat outline [[x, y], ...], anticlockwise, `d` thick along z. Holes are not possible: lay a ring or a dark disc on it. */
export function plate(outline, d, crease = 0.5) {
  const o = { p: [], n: [], i: [] };
  const N = outline.length;
  const sides = outline.map(([x, y], j) => {
    const [a, b] = outline[(j + 1) % N];
    return V.unit([b - y, -(a - x), 0]);
  });
  for (let j = 0; j < N; j += 1) {
    const ends = [0, 1].map((e) => {
      const other = sides[(j + (e ? 1 : N - 1)) % N];
      return Math.acos(Math.min(1, V.dot(other, sides[j]))) < crease ? V.unit(V.add(other, sides[j])) : sides[j];
    });
    const q = o.p.length / 3;
    [0, 1].forEach((e) => {
      const [x, y] = outline[(j + e) % N];
      o.p.push(x, y, -d / 2, x, y, d / 2);
      o.n.push(...ends[e], ...ends[e]);
    });
    o.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3);
  }
  // Ears, clipped one by one.
  const left = outline.map((_, j) => j);
  const tris = [];
  const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 0; left.length > 2 && guard < 4000; guard += 1) {
    const j = guard % left.length;
    const [a, b, c] = [left.at(j - 1), left[j], left[(j + 1) % left.length]];
    const [A, B, C] = [outline[a], outline[b], outline[c]];
    if (area(A, B, C) <= 0) continue;
    if (left.some((q) => q !== a && q !== b && q !== c && area(A, B, outline[q]) >= 0 && area(B, C, outline[q]) >= 0 && area(C, A, outline[q]) >= 0)) continue;
    tris.push([a, b, c]);
    left.splice(j, 1);
  }
  for (const side of [-1, 1]) {
    const q = o.p.length / 3;
    outline.forEach(([x, y]) => {
      o.p.push(x, y, (side * d) / 2);
      o.n.push(0, 0, side);
    });
    tris.forEach(([a, b, c]) => o.i.push(...(side > 0 ? [q + a, q + b, q + c] : [q + a, q + c, q + b])));
  }
  return o;
}
/** Outline of a bar with round ends, radius a at the origin and b at [0, h]. For `plate`. */
export function link(a, b, h, k = 14) {
  const t = Math.asin((a - b) / h);
  const arc = (x, y, r, from, to) => [...Array(k + 1).keys()].map((j) => [x + r * Math.cos(from + ((to - from) * j) / k), y + r * Math.sin(from + ((to - from) * j) / k)]);
  return [...arc(0, 0, a, Math.PI - t, 2 * Math.PI + t), ...arc(0, h, b, t, Math.PI - t)];
}

/** A cable through points. */
export function cable(points, r, n = 10, k = 8) {
  const o = { p: [], n: [], i: [] };
  const at = (j) => points[Math.max(0, Math.min(points.length - 1, j))];
  const path = [];
  for (let j = 0; j < points.length - 1; j += 1) {
    for (let s = 0; s < k; s += 1) {
      const t = s / k;
      const [a, b, c, d] = [at(j - 1), at(j), at(j + 1), at(j + 2)];
      path.push(b.map((_, x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3)));
    }
  }
  path.push(points.at(-1));
  let side = [0.3, 0.9, 0.31];
  path.forEach((p, j) => {
    const along = V.unit(V.sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(j - 1, 0)]));
    side = V.unit(V.sub(side, V.mul(along, V.dot(side, along))));
    const other = V.cross(along, side);
    for (let s = 0; s < n; s += 1) {
      const w = (s / n) * 2 * Math.PI;
      const q = V.add(V.mul(side, Math.cos(w)), V.mul(other, Math.sin(w)));
      o.p.push(...V.add(p, V.mul(q, r)));
      o.n.push(...q);
      if (j) {
        const [a, b] = [(j - 1) * n + s, (j - 1) * n + ((s + 1) % n)];
        o.i.push(a, b, a + n, b, b + n, a + n);
      }
    }
  });
  return o;
}

/** What is seen of a thing for its two bones to reach `to` from `from`: where the elbow is, bent towards `pole`. */
export function reach(from, to, a, b, pole) {
  let d = V.sub(to, from);
  const l = Math.min(Math.max(V.len(d), Math.abs(a - b) + 1e-3), a + b - 1e-3);
  d = V.unit(d);
  const x = (a * a - b * b + l * l) / (2 * l);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  const up = V.unit(V.sub(pole, V.mul(d, V.dot(pole, d))));
  return { elbow: V.add(from, V.add(V.mul(d, x), V.mul(up, h))), hand: V.add(from, V.mul(d, l)) };
}

const VERT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 t;
uniform mat4 uM,uV,uP; uniform float uId; uniform vec4 uVal[80]; uniform int uUse;
out vec3 vN; out vec3 vE; flat out vec3 vT; out float vH;
void main(){ vec4 e=uV*(uM*vec4(p,1.)); vN=mat3(uV)*(mat3(uM)*n); vE=e.xyz; int k=int(t.x+.5);
 vT=vec3(t.x+uId,t.y,uUse==1?uVal[k>>2][k&3]:1.); vH=t.z; gl_Position=uP*e; }`;
/* The first picture is colour and part, the second is which way a surface faces, how far it is, and its place in the hatching. */
const SOLID = `#version 300 es
precision highp float; in vec3 vN; in vec3 vE; flat in vec3 vT; in float vH; uniform vec3 uTone[8]; uniform float uFar;
layout(location=0) out vec4 a; layout(location=1) out vec4 b;
void main(){ vec3 n=normalize(vN); a=vec4(uTone[int(vT.y+.5)],mod(vT.x,254.)/255.+1./255.); b=vec4(n.xy,-vE.z-uFar,vH); }`;
const INNER = `#version 300 es
precision highp float; in vec3 vN; in vec3 vE; flat in vec3 vT; in float vH; uniform vec3 uGlow; uniform float uFar;
layout(location=0) out vec4 a; layout(location=1) out vec4 b;
void main(){ if(uGlow.y<.02&&vT.z<.05) discard; vec3 n=normalize(vN); a=vec4(uGlow.x*vT.z,uGlow.y,uGlow.z,mod(vT.x,254.)/255.+1./255.); b=vec4(n.xy,-vE.z-uFar,vH); }`;
const RAYS = `#version 300 es
precision highp float; in vec3 vN; in vec3 vE; out vec4 a;
void main(){ float f=1.-abs(dot(normalize(vN),normalize(vE))); a=vec4(.03+.34*f*f*sqrt(f)); }`;
const FULL = `#version 300 es
layout(location=0) in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const INK = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o;
uniform sampler2D uA,uB,uC,uD,uR; uniform vec2 uSize,uBox; uniform float uPx,uK,uMore,uHatch,uLine,uShade,uFar,uThrow; uniform int uTimes;
uniform vec4 uProj; uniform vec3 uInk,uPaper,uNight,uBone,uWarm,uGlass,uSunV; uniform vec3 uLens;
const vec2 D[8]=vec2[8](vec2(1,0),vec2(.7071,.7071),vec2(0,1),vec2(-.7071,.7071),vec2(-1,0),vec2(-.7071,-.7071),vec2(0,-1),vec2(.7071,-.7071));
const float E=.5/255.;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec4 at(sampler2D s,vec2 p){return texelFetch(s,clamp(ivec2(p),ivec2(0),textureSize(s,0)-1),0);}
vec3 N(vec4 b){return vec3(b.xy,sqrt(max(0.,1.-dot(b.xy,b.xy))));}
/* x: a contour or a part's edge. y: a seam or a crease. z: something nearer is passing close by. w: how much of the edge is with a part of the same colour. */
vec4 lines(sampler2D S,sampler2D T,vec2 q,vec4 a,vec4 b,float px,bool inner){
 bool on=a.a>E; float full=0.,thin=0.,far=0.,halo=0.,kin=0.,all=0.; vec3 n=N(b); float z[8]; bool same[8];
 for(int i=0;i<8;i++){ vec4 a1=at(S,q+D[i]*px*.5*uLine),b1=at(T,q+D[i]*px*.5*uLine); bool o1=a1.a>E; z[i]=b1.z; same[i]=on&&a1.a==a.a; float k=inner&&!on?a1.g:1.;
  if(on!=o1) full+=k; else if(on){ if(!same[i]){ all+=1.; if(distance(a1.rgb,a.rgb)<.06) kin+=1.; if(abs(b1.z-b.z)<.0032&&dot(N(b1),n)>.9) thin+=1.; else full+=1.; } else if(dot(N(b1),n)<.86) thin+=.9; }
  vec2 p2=q+D[i]*px*1.2*uLine; vec4 a2=at(S,p2); bool o2=a2.a>E; if(on!=o2) far+=inner&&!on?a2.g:1.; else if(on&&a2.a!=a.a){ float g=b.z-at(T,p2).z; if(g>.022) far+=1.; }
  if(on){ vec2 p3=q+D[i]*px*3.1; if(at(S,p3).a>E&&b.z-at(T,p3).z>.03) halo=1.; } }
 for(int i=0;i<4;i++) if(same[i]&&same[i+4]&&abs(z[i]+z[i+4]-2.*b.z)>.016) full+=1.6;
 return vec4(clamp(max(full/3.3,far/4.4),0.,1.),clamp(thin/3.2,0.,1.),halo,all>0.?kin/all:1.); }
/* A stroke of the graver is as wide as the place is dark. Where strokes would crowd, every other one tapers out. */
float strokes(sampler2D S,sampler2D T,vec2 q,vec4 a,vec4 b,float px,float hatch,float dark){
 if(dark<.03) return 0.; vec2 g=vec2(0.);
 for(int i=0;i<2;i++){ vec2 d=i==0?vec2(1,0):vec2(0,1); float x=at(S,q+d).a==a.a?abs(at(T,q+d).w-b.w):9.,y=at(S,q-d).a==a.a?abs(at(T,q-d).w-b.w):9.; x=min(x,y); if(x<9.) g[i]=x; }
 float w=max(length(g)*hatch*px,1e-4),lv=max(0.,log2(w*2.7)),L=floor(lv),fr=lv-L; w*=exp2(-L);
 float u=b.w*hatch*exp2(-L),i=floor(u+.5),off=abs(u-i)/w,wide=dark/w*mix(1.+fr,1.-fr,mod(i,2.));
 return clamp((wide*.5-off)*min(px,3.)+.5,0.,1.)*clamp(wide*2.,0.,1.)*step(L,3.)*step(2e-3,w); }
/* Whether something stands between this place and the sun: a walk towards it over what the picture can see. */
float thrown(vec2 f,vec4 b,vec3 n){ float d=b.z+uFar; vec2 c=f/uSize*2.-1.; vec3 P=vec3(d*(c.x+uProj.z)/uProj.x,d*(c.y+uProj.w)/uProj.y,-d)+n*.004; float s=.006,hit=0.,was=0.;
 for(int i=0;i<11;i++){ vec3 X=P+uSunV*s; float dd=-X.z; vec2 u=(vec2(uProj.x*X.x,uProj.y*X.y)/dd-uProj.zw)*.5+.5; vec2 p=u*uSize; float is=0.; if(at(uA,p).a>E){ float g=dd-(at(uB,p).z+uFar); if(g>.004+.03*s&&g<.07) is=1.; } if(is*(i<2?1.:was)>.5) hit=max(hit,1.-float(i)*.085); was=is; s*=1.24; }
 return hit; }
vec3 shade(vec2 f,float thr){
 float inLens=uLens.z>0.?length(f-uLens.xy)-uLens.z:1e5;
 if(inLens>uPx*4.&&at(uA,f).a<E){ float any=0.; for(int i=0;i<8;i+=2) any+=at(uA,f+D[i]*uPx*2.4).a; if(any<E) return uPaper; }
 // The line is a hand's: it wanders by less than its own width.
 vec2 q=f+uPx*.3*(vec2(noise(f/(uPx*30.)),noise(f/(uPx*30.)+9.))-.5)*2.;
 vec4 a=at(uA,q),b=at(uB,q); bool on=a.a>E; vec4 l=lines(uA,uB,q,a,b,uPx,false); vec3 c=uPaper; vec3 n=N(b);
 float edge=max(l.x,.78*l.y);
 if(inLens>-uPx*5.){
  if(on){ c=a.rgb; float deep=1.-smoothstep(.05,.3,length(c-uInk)); float lit=dot(n,uSunV); float dark=clamp((.30-lit)/1.15,0.,1.);
   dark=max(dark*1.02,thr*.52+dark*.4); dark*=1.-l.z;
   c=mix(c,uInk,smoothstep(0.,.8,dark)*.07*uShade); float s=strokes(uA,uB,q,a,b,uPx,uHatch,dark*.8)*(.80+.3*noise(f/(uPx*7.))); c=mix(c,uInk,clamp(s,0.,1.)*.68*uShade*(1.-deep));
   vec3 pen=mix(uInk,mix(uInk,uPaper,.62),deep); c=mix(c,pen,edge*mix(1.,l.w,deep)*(1.-.55*l.z*step(l.x,.6)));
  } else c=mix(c,uInk,edge);
 }
 if(inLens<uPx*2.){
  vec2 g=(q-uBox)*uMore; float fine=uPx*uMore; vec4 ia=at(uC,g),ib=at(uD,g); vec4 il=lines(uC,uD,g,ia,ib,fine,true); float x=at(uR,(f-uBox)*uMore).r;
  // Beside the machine it is clear glass.
  vec3 r=mix(uGlass,uInk,edge);
  if(on||ia.a>E||x>0.) r=mix(mix(uNight,uBone,.40*(1.-exp(-x*1.1))),uBone,edge*.16);
  if(ia.a>E){ vec3 m=N(ib); float lit=dot(m,uSunV); vec3 pen=mix(uBone,uWarm,ia.b); r=mix(r,uNight,.72*step(.01,ia.g)); float fill=clamp(ia.r,0.,1.); r=mix(r,pen,fill);
   float s=strokes(uC,uD,g,ia,ib,fine,uHatch*1.3,clamp(lit*.62-.06,0.,.8)*(1.-il.z)); r=mix(r,pen,s*.5*ia.g*(1.-fill)); r=mix(r,mix(pen,uNight,step(.75,fill)*.8),max(il.x,.7*il.y)*ia.g); }
  else if(on||x>0.) r=mix(r,uBone,il.x*.9);
  float u=-inLens/uPx; r=mix(uPaper,r,smoothstep(2.9,3.7,u)); r=mix(uInk,r,smoothstep(1.3,2.1,u)); c=mix(c,r,smoothstep(-.9,0.,u)); }
 return c; }
const vec2 G[4]=vec2[4](vec2(.125,.375),vec2(-.375,.125),vec2(.375,-.125),vec2(-.125,-.375));
void main(){ vec2 f=gl_FragCoord.xy*uK; vec3 c=vec3(0.); vec4 a=at(uA,f),b=at(uB,f); vec3 n=N(b);
 float thr=uThrow>0.&&a.a>E&&dot(n,uSunV)>-.05?thrown(f,b,n)*uThrow:0.;
 for(int i=0;i<uTimes;i++) c+=shade(f+uK*(uTimes==2?vec2(i==0?.25:-.25):G[i]),thr);
 o=vec4(c/float(uTimes),1.); }`;

const rgb = (hex) => [1, 3, 5].map((j) => parseInt(hex.slice(j, j + 2), 16) / 255);
const TILE = 32; // CSS pixels

/**
 * Null if the browser has no WebGL2 or can't draw to what this needs. `tones` are the eight colours a part can have.
 * `hatch` is lines a metre, `line` the weight of the line, `far` the eye's distance. `glass` is the lens where there is
 * nothing of the machine behind it. `fine` is how many points of the drawing go to a CSS pixel, at most `budget` in
 * all, and `coarse` the share of them that is used.
 */
export function createInk(canvas, { paper = '#f4f2ed', ink = '#1a237e', warm = '#f28d76', night = '#1a237e', bone = '#f6f4ef', glass = paper, tones = ['#ffffff', '#eceae6', '#1a237e', '#c8452b', '#dcdff0', '#f3e3c8', '#9aa3c9', '#f0a08c'], hatch = 130, line = 1, shade = 1, throws = 1, sun = [-0.55, 1, 0.6], far = 3.2, fine = 3, budget = 6e6 } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  const program = (v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([kind, text]) => {
      const s = gl.createShader(kind);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(p));
    const at = {};
    for (let j = 0; j < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); j += 1) {
      const name = gl.getActiveUniform(p, j).name.replace('[0]', '');
      at[name] = gl.getUniformLocation(p, name);
    }
    return { p, at };
  };
  const [solid, inner, rays, full] = [program(VERT, SOLID), program(VERT, INNER), program(VERT, RAYS), program(FULL, INK)];
  const look = { paper, ink, warm, night, bone, glass, tones, hatch, line, shade, throws, sun, far, fine, budget, coarse: 1 };
  let [W, H, px] = [0, 0, 1]; // the hidden pictures, and how many of their points go to a CSS pixel
  let [w_, h_, dpr] = [0, 0, 1]; // the canvas, and its points to a CSS pixel
  let side = 0; // the lens' own pictures are only as large as it is, and finer, for what is in it is small
  let more = 1;
  const buf = {};
  const quads = gl.createVertexArray();
  const quad = gl.createBuffer();
  gl.bindVertexArray(quads);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  function target(name, kinds, depth, w, h) {
    const old = buf[name];
    if (old) {
      gl.deleteFramebuffer(old.fb);
      old.tex.forEach((t) => gl.deleteTexture(t));
      gl.deleteRenderbuffer(old.rb);
    }
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const tex = kinds.map((format, j) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
      [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + j, gl.TEXTURE_2D, t, 0);
      return t;
    });
    gl.drawBuffers(kinds.map((_, j) => gl.COLOR_ATTACHMENT0 + j));
    let rb = null;
    if (depth) {
      rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error('nothing to draw on');
    buf[name] = { fb, tex, rb };
  }

  /** Fits the drawing to the canvas' box. The canvas has the screen's own points, and the line is drawn from surfaces kept at `fine` points a CSS pixel, fewer on a slow machine. */
  function fit(r = 0) {
    const [cw, ch] = [canvas.clientWidth || 1, canvas.clientHeight || 1];
    const own = window.devicePixelRatio || 1;
    px = Math.min(look.fine, own < 1.5 ? 2 : own, Math.sqrt(look.budget / (cw * ch)));
    if (Math.abs(px / own - 1) < 0.1) px = own; // points that match the screen's need no stretching
    px = Math.max(1, px * look.coarse);
    dpr = Math.min(own, px);
    const [w, h] = [Math.max(1, Math.round(cw * px)), Math.max(1, Math.round(ch * px))];
    const [cW, cH] = [Math.max(1, Math.round(cw * dpr)), Math.max(1, Math.round(ch * dpr))];
    if (w !== W || h !== H) {
      [W, H] = [w, h];
      target('solid', [gl.RGBA8, gl.RGBA16F], true, W, H);
    }
    if (cW !== w_ || cH !== h_) Object.assign(canvas, { width: cW, height: cH });
    [w_, h_] = [cW, cH];
    more = Math.max(1, Math.min(2, 4 / px));
    const need = Math.ceil(2 * (r + 4) * px * more);
    if (need > side || need < side * 0.7) {
      side = need;
      target('inner', [gl.RGBA8, gl.RGBA16F], true, side, side);
      target('rays', [gl.R16F], false, side, side);
    }
  }

  let ids = 1;
  /** The corners of the box round a mesh's points. */
  function around(data) {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let v = 0; v < data.length; v += 9) for (let k = 0; k < 3; k += 1) {
      const x = data[v + k];
      if (x < b[k]) b[k] = x;
      if (x > b[k + 3]) b[k + 3] = x;
    }
    return b;
  }
  /**
   * One rigid thing out of several parts: [{ g: shape, m: matrix, tone: 0-7, along: [x, y, z] }]. Each part gets
   * an outline of its own. `along` is the way its hatching climbs, in the part's own axes.
   */
  function solidOf(parts, { moving = false } = {}) {
    const data = new Float32Array(parts.reduce((s, { g }) => s + g.p.length / 3, 0) * 9);
    const index = [];
    const small = []; // screws and the like, which the ghost of a shell can do without
    let v = 0;
    parts.forEach(({ g: { p, n, i }, m = M.one(), tone = 0, along = [0.35, 1, 0.2], fine: little = false }, j) => {
      const from = v / 9;
      const flip = V.dot(V.cross(m.slice(0, 3), m.slice(4, 7)), m.slice(8, 11)) < 0;
      for (let k = 0; k < p.length; k += 3) {
        const [x, y, z, a, b, c] = [p[k], p[k + 1], p[k + 2], n[k], n[k + 1], n[k + 2]];
        const [e, f, g] = [m[0] * a + m[4] * b + m[8] * c, m[1] * a + m[5] * b + m[9] * c, m[2] * a + m[6] * b + m[10] * c];
        const l = 1 / (Math.hypot(e, f, g) || 1);
        data[v] = m[0] * x + m[4] * y + m[8] * z + m[12];
        data[v + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
        data[v + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        data[v + 3] = e * l;
        data[v + 4] = f * l;
        data[v + 5] = g * l;
        data[v + 6] = j;
        data[v + 7] = tone;
        data[v + 8] = x * along[0] + y * along[1] + z * along[2];
        v += 9;
      }
      const list = little ? small : index;
      for (let k = 0; k < i.length; k += 3) list.push(from + i[k], from + i[k + (flip ? 2 : 1)], from + i[k + (flip ? 1 : 2)]);
    });
    const main = index.length;
    small.forEach((k) => index.push(k));
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const store = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, store);
    gl.bufferData(gl.ARRAY_BUFFER, data, moving ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    [0, 1, 2].forEach((j) => {
      gl.enableVertexAttribArray(j);
      gl.vertexAttribPointer(j, 3, gl.FLOAT, false, 36, j * 12);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const made = { vao, store, data: moving ? data : null, main, count: index.length, id: ids, box: around(data), parts: parts.length };
    ids = (ids + parts.length) % 254;
    return made;
  }
  /** Sends a moving mesh's `data` again after its points have been changed. */
  function again(mesh) {
    mesh.box = around(mesh.data);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.store);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.data);
  }

  /** Where on the canvas a thing is, in CSS pixels: left, top, right, bottom. */
  function rect({ mesh: { box: q }, m = M.one() }, e) {
    const r = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0; k < 8; k += 1) {
      const [x, y, z] = M.at(m, [q[k & 1 ? 3 : 0], q[k & 2 ? 4 : 1], q[k & 4 ? 5 : 2]]);
      const w = e[3] * x + e[7] * y + e[11] * z + e[15];
      const u = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w + 1) * 0.5 * (W / px);
      const v = (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w) * 0.5 * (H / px);
      if (u < r[0]) r[0] = u;
      if (v < r[1]) r[1] = v;
      if (u > r[2]) r[2] = u;
      if (v > r[3]) r[3] = v;
    }
    return r;
  }
  /** The corners of the tiles of the canvas that have anything on them, in runs: the rest is paper and costs nothing. */
  function tiles(rects) {
    const [cw, ch] = [W / px, H / px];
    const [nx, ny] = [Math.ceil(cw / TILE), Math.ceil(ch / TILE)];
    const has = new Uint8Array(nx * ny);
    for (const [x0, y0, x1, y1] of rects) {
      for (let y = Math.max(0, Math.floor((y0 - 4) / TILE)); y < ny && y * TILE <= y1 + 4; y += 1) for (let x = Math.max(0, Math.floor((x0 - 4) / TILE)); x < nx && x * TILE <= x1 + 4; x += 1) has[y * nx + x] = 1;
    }
    const out = [];
    for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1) {
      if (!has[y * nx + x]) continue;
      const a = ((x * TILE) / cw) * 2 - 1;
      while (x < nx && has[y * nx + x]) x += 1;
      const [b, c, d] = [1 - ((y * TILE) / ch) * 2, ((x * TILE) / cw) * 2 - 1, 1 - (((y + 1) * TILE) / ch) * 2];
      out.push(a, b, a, d, c, b, c, b, a, d, c, d);
    }
    return new Float32Array(out);
  }

  /**
   * Draws one picture. `shells` are [{ mesh, m }] and `insides`, which only the lens sees, are
   * [{ mesh, m, fill, line, warm, vals }]: how full of white, how strong its line, how far its colour is turned to the
   * accent, and, if given, one brightness a part. `lens` is { x, y, r } in CSS pixels, or null.
   */
  function draw({ shells, insides = [], view, proj, lens = null }) {
    if (gl.isContextLost()) return;
    fit(lens?.r);
    const wear = ({ p, at }) => {
      gl.useProgram(p);
      if (at.uV) gl.uniformMatrix4fv(at.uV, false, view);
      if (at.uP) gl.uniformMatrix4fv(at.uP, false, proj);
      if (at.uFar) gl.uniform1f(at.uFar, look.far);
      return at;
    };
    const e = M.mul(proj, view);
    const where = new Map(shells.map((s) => [s, rect(s, e)]));
    // What cannot touch the lens is not sent to it. Of a thing that is wholly in it only the ghost is seen, and its screws need not be drawn.
    const near = ([x0, y0, x1, y1]) => Math.hypot(Math.max(x0 - lens.x, 0, lens.x - x1), Math.max(y0 - lens.y, 0, lens.y - y1)) < lens.r;
    const within = ([x0, y0, x1, y1]) => lens && Math.hypot(Math.max(lens.x - x0, x1 - lens.x), Math.max(lens.y - y0, y1 - lens.y)) < lens.r;
    const each = (at, list, all = true) =>
      list.forEach(({ mesh, m = M.one(), fill = 0, line: strong = 1, warm: turned_ = 0, vals = null }) => {
        gl.uniformMatrix4fv(at.uM, false, m);
        if (at.uId) gl.uniform1f(at.uId, mesh.id);
        if (at.uGlow) gl.uniform3f(at.uGlow, vals ? 1 : fill, strong, turned_);
        if (at.uUse) gl.uniform1i(at.uUse, vals ? 1 : 0);
        if (vals && at.uVal) gl.uniform4fv(at.uVal, vals);
        gl.bindVertexArray(mesh.vao);
        gl.drawElements(gl.TRIANGLES, all ? mesh.count : mesh.main, gl.UNSIGNED_INT, 0);
      });
    const clear = ({ fb }, both) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
      if (!both) return;
      gl.clearBufferfv(gl.COLOR, 1, [0, 0, 9, 0]);
      gl.clearBufferfv(gl.DEPTH, 0, [1]);
    };

    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    clear(buf.solid, true);
    let at = wear(solid);
    gl.uniform3fv(at.uTone, look.tones.flatMap(rgb));
    each(at, shells.filter((s) => !within(where.get(s))));
    each(at, shells.filter((s) => within(where.get(s))), false);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);

    const corner = lens ? [Math.floor(lens.x * px - side / more / 2), Math.floor(H - lens.y * px - side / more / 2)] : [0, 0];
    if (lens) {
      gl.viewport(-corner[0] * more, -corner[1] * more, W * more, H * more);
      clear(buf.inner, true);
      at = wear(inner);
      const met = insides.filter((s) => near(rect(s, e)));
      each(at, met.filter(({ top }) => !top));
      // The things worth finding are never hidden behind a motor.
      for (const level of [1, 2, 3]) {
        const over = met.filter(({ top }) => top && +top === level);
        if (!over.length) continue;
        gl.clearBufferfv(gl.DEPTH, 0, [1]);
        each(at, over);
      }
      gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      clear(buf.rays);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      each(wear(rays), shells.filter((s) => near(where.get(s))), false);
      gl.disable(gl.BLEND);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    gl.viewport(0, 0, w_, h_);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearBufferfv(gl.COLOR, 0, [...rgb(look.paper), 1]);
    at = wear(full);
    [[at.uA, buf.solid.tex[0]], [at.uB, buf.solid.tex[1]], [at.uC, buf.inner.tex[0]], [at.uD, buf.inner.tex[1]], [at.uR, buf.rays.tex[0]]].forEach(([u, t], j) => {
      gl.activeTexture(gl.TEXTURE0 + j);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(u, j);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(at.uSize, W, H);
    gl.uniform2f(at.uBox, ...corner);
    gl.uniform1i(at.uTimes, px / dpr > 1.8 ? 4 : 2);
    gl.uniform4f(at.uProj, proj[0], proj[5], proj[8], proj[9]);
    [[at.uPx, px], [at.uK, px / dpr], [at.uMore, more], [at.uHatch, look.hatch], [at.uLine, look.line], [at.uShade, look.shade], [at.uThrow, look.throws], [at.uFar, look.far]].forEach(([u, v]) => gl.uniform1f(u, v));
    [[at.uInk, look.ink], [at.uPaper, look.paper], [at.uNight, look.night], [at.uBone, look.bone], [at.uWarm, look.warm], [at.uGlass, look.glass]].forEach(([u, c]) => gl.uniform3fv(u, rgb(c)));
    gl.uniform3fv(at.uSunV, V.unit(M.dir(view, look.sun)));
    gl.uniform3f(at.uLens, lens ? lens.x * px : 0, lens ? H - lens.y * px : 0, lens ? lens.r * px : 0);
    const list = tiles([...where.values(), ...(lens ? [[lens.x - lens.r, lens.y - lens.r, lens.x + lens.r, lens.y + lens.r]] : [])]);
    gl.bindVertexArray(quads);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, list, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, list.length / 2);
    gl.bindVertexArray(null);
  }

  return { gl, look, fit, solid: solidOf, again, draw };
}
