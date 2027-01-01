/**
 * Draws solid things as an ink drawing: outlines, creases, hatching that sticks to the surface,
 * and a hatched shadow on the ground. WebGL2, no libraries. y is up. From ../lib/ink.js, without its
 * X-ray, and with mirrored things, tables, a night version and less work for the empty paper.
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
  /** An eye at [0, high, far] that looks straight ahead, so that uprights stay upright; a unit at z = 0 is `u` pixels, and [0, 0, 0] is at (x, y). */
  stage({ u, x, y, high, far, width, height }, near = 2, back = 80) {
    const o = new Array(16).fill(0);
    o[0] = (2 * u * far) / width;
    o[5] = (2 * u * far) / height;
    o[8] = 1 - (2 * x) / width;
    o[9] = (2 * (y - high * u)) / height - 1;
    o[10] = (back + near) / (near - back);
    o[11] = -1;
    o[14] = (2 * back * near) / (near - back);
    return { view: M.move(0, -high, -far), proj: o };
  },
  lens(fov, wide, near = 0.1, far = 60) {
    const f = 1 / Math.tan(fov / 2);
    return [f / wide, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
  },
  at: (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]],
  dir: (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z],
};

/* Shapes. Each is { p, n, i }: points, normals, triangles. All are centred unless it says otherwise. */

export function box(w, h, d, r = 0.01, k = r > 0.03 ? 3 : r > 0.013 ? 2 : 1) {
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
  const o = { p: [], n: [], i: [], along: [0, 1, 0] }; // its strokes go round it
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
      if (line[j][0] > 0) o.i.push(q, q + 1, q + 2);
      if (line[j + 1][0] > 0) o.i.push(q + 1, q + 3, q + 2);
    }
  }
  return o;
}
/** A rod along y with rounded rims of `b`. */
export const rod = (r, h, b = 0.006, n = 40) => turned([[0, -h / 2], [r - b, -h / 2], [r - b * 0.3, -h / 2 + b * 0.3], [r, -h / 2 + b], [r, h / 2 - b], [r - b * 0.3, h / 2 - b * 0.3], [r - b, h / 2], [0, h / 2]], n);
export const ball = (r, n = 32) => turned([...Array(n / 2 + 1).keys()].map((j) => [r * Math.sin((j / (n / 2)) * Math.PI), -r * Math.cos((j / (n / 2)) * Math.PI)]), n, 9);
export const ring = (R, r, n = 56, k = 14) => turned([...Array(k + 1).keys()].map((j) => [R - r * Math.cos((-j / k) * 2 * Math.PI), -r * Math.sin((-j / k) * 2 * Math.PI)]), n, 9);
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

/** Points round a rectangle with round corners, anticlockwise, for `plate` and `pillow`. */
export function round(w, h, r, k = 5) {
  const o = [];
  [[1, -1, -1], [1, 1, 0], [-1, 1, 1], [-1, -1, 2]].forEach(([sx, sy, q]) => {
    for (let j = 0; j <= k; j += 1) {
      const a = (q + j / k) * (Math.PI / 2);
      o.push([sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]);
    }
  });
  return o;
}
/** A smooth closed curve through points, `k` steps between each pair. */
export function curve(points, k = 5) {
  const o = [];
  const N = points.length;
  points.forEach((b, j) => {
    const [a, c, d] = [points[(j + N - 1) % N], points[(j + 1) % N], points[(j + 2) % N]];
    for (let s = 0; s < k; s += 1) {
      const t = s / k;
      o.push(b.map((_, x) => 0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3)));
    }
  });
  return o;
}
/** Like `plate`, with rims rounded by `r`, as a casting has. */
export function pillow(outline, d, r, k = 4) {
  const N = outline.length;
  const away = outline.map((p, j) => {
    const [a, c] = [outline[(j + N - 1) % N], outline[(j + 1) % N]];
    const [u, v] = [V.unit([p[1] - a[1], a[0] - p[0]]), V.unit([c[1] - p[1], p[0] - c[0]])];
    const m = V.unit(V.add(u, v));
    return V.mul(m, 1 / Math.max(0.5, V.dot(m, u)));
  });
  const flat = plate(outline.map((p, j) => V.sub(p, V.mul(away[j], r))), d);
  // Keep the two faces, which `plate` puts last, and turn a rim round them.
  const from = N * 4;
  const o = { p: flat.p.slice(from * 3), n: flat.n.slice(from * 3), i: flat.i.slice(N * 6).map((v) => v - from) };
  const rows = [];
  for (let j = 0; j <= k; j += 1) rows.push([(j / k) * (Math.PI / 2), -1]);
  for (let j = k; j >= 0; j -= 1) rows.push([(j / k) * (Math.PI / 2), 1]);
  const start = o.p.length / 3;
  rows.forEach(([a, side]) => {
    outline.forEach((p, j) => {
      const q = V.sub(p, V.mul(away[j], r * (1 - Math.sin(a))));
      o.p.push(q[0], q[1], side * (d / 2 - r + r * Math.cos(a)));
      const n = V.unit(away[j]);
      o.n.push(n[0] * Math.sin(a), n[1] * Math.sin(a), side * Math.cos(a));
    });
  });
  for (let j = 0; j < rows.length - 1; j += 1) {
    for (let s = 0; s < N; s += 1) {
      const [a, b] = [start + j * N + s, start + j * N + ((s + 1) % N)];
      o.i.push(a, b, a + N, b, b + N, a + N);
    }
  }
  return o;
}

/** A cable through points. */
export function cable(points, r, n = 10, k = 6) {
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
uniform mat4 uM,uV,uP; uniform float uId; uniform vec4 uSun; uniform int uFlat;
out vec3 vN; out float vZ; flat out vec2 vT; out float vH;
void main(){ vec4 w=uM*vec4(p,1.); if(uFlat==1) w.xyz-=uSun.xyz*((w.y-uSun.w)/uSun.y);
 vec4 e=uV*w; vN=mat3(uV)*mat3(uM)*n; vZ=-e.z; vT=vec2(t.x+uId,t.y); vH=t.z; gl_Position=uP*e; }`;
const SOLID = `#version 300 es
precision highp float; in vec3 vN; in float vZ; flat in vec2 vT; in float vH; uniform vec3 uTone[8],uSunV; uniform vec2 uLit; uniform float uWarm,uFar,uHatch,uPx,uNight;
layout(location=0) out vec4 a; layout(location=1) out vec4 b;
void main(){ vec3 n=normalize(vN); a=vec4(mix(uTone[int(vT.y+.5)],uTone[7],uWarm),mod(vT.x,254.)/255.+1./255.);
 // A stroke of the graver: as wide as the place is dark, and never closer to the next than the eye can part them.
 float lit=dot(n,uSunV); float dark=mix(clamp((.34-lit)/1.15,0.,1.),clamp((lit-uLit.x)/uLit.y,0.,1.),uNight);
 // Where they would crowd, every other stroke tapers out.
 float w=max(length(vec2(dFdx(vH),dFdy(vH)))*uHatch*uPx,1e-5); float lv=max(0.,log2(w*2.9)),L=floor(lv),fr=lv-L; w*=exp2(-L);
 float u=vH*uHatch*exp2(-L),i=floor(u+.5); float off=abs(u-i)/w; float wide=.56*dark/w*mix(1.+fr,1.-fr,mod(i,2.));
 float s=clamp((wide*.5-off)*min(uPx,3.)+.5,0.,1.)*clamp(wide*2.,0.,1.)*step(L,3.)*step(1e-3,w);
 b=vec4(n.xy,vZ-uFar,s); }`;
const MASK = `#version 300 es
precision highp float; out vec4 a; void main(){ a=vec4(1.); }`;
const FULL = `#version 300 es
layout(location=0) in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const INK = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o;
uniform sampler2D uA,uB,uS; uniform vec2 uSize; uniform float uPx,uK,uLine,uStep,uNight,uBand; uniform int uTimes; uniform vec3 uInk,uPaper,uDusk,uSunV; uniform vec4 uEdge;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float A(vec2 p){return texelFetch(uA,ivec2(clamp(p,vec2(0),uSize-1.)),0).a;} vec4 B(vec2 p){return texelFetch(uB,ivec2(clamp(p,vec2(0),uSize-1.)),0);}
vec3 N(vec4 b){return vec3(b.xy,sqrt(max(0.,1.-dot(b.xy,b.xy))));}
const vec2 W[8]=vec2[8](vec2(1,0),vec2(.7071,.7071),vec2(0,1),vec2(-.7071,.7071),vec2(-1,0),vec2(-.7071,-.7071),vec2(0,-1),vec2(.7071,-.7071));
const vec2 U[8]=vec2[8](vec2(.9239,.3827),vec2(.3827,.9239),vec2(-.3827,.9239),vec2(-.9239,.3827),vec2(-.9239,-.3827),vec2(-.3827,-.9239),vec2(.3827,-.9239),vec2(.9239,-.3827));
const float NONE=.5/255.;
vec3 shade(vec2 f){
 // The line is a hand's: it wanders by a fraction of its own width, and is pressed now more, now less.
 vec2 q=f+uPx*.2*(vec2(noise(f/(uPx*38.)),noise(f/(uPx*38.)+9.))*2.-1.);
 float press=.9+.22*noise(f/(uPx*52.)+4.); float r=uPx*uLine*press;
 float a=A(q); float on=step(NONE,a); float between=0.,out_=0.; float ring1[8];
 for(int i=0;i<8;i++){ float a1=A(q+W[i]*r*.36),a2=A(q+U[i]*r*.72),a3=A(q+W[i]*r*1.12); ring1[i]=a1;
  float o2=step(NONE,a2); between+=step(NONE,abs(a1-a))+step(NONE,abs(a2-a)); out_+=abs(o2-on)+abs(step(NONE,a3)-on); }
 float line=max(.94*smoothstep(.04,.25,between/16.),smoothstep(.05,.27,out_/16.));
 vec3 c=uPaper; float z=99.;
 if(on>.5){ vec4 b=B(q); z=b.z; vec3 n=N(b); float deep=0.,fold=0.;
  for(int i=0;i<4;i++) if(ring1[i]==a&&ring1[i+4]==a){ vec2 d=W[i]*r*.4; vec4 b1=B(q+d),b2=B(q-d);
   deep+=smoothstep(uStep*.7,uStep*1.5,abs(b1.z+b2.z-2.*b.z)); fold+=smoothstep(.16,.5,1.-dot(N(b1),N(b2))); }
  line=max(line,max(.9*smoothstep(.3,1.9,deep),.62*smoothstep(.3,2.6,fold)));
  float lit=dot(n,uSunV); float dark=mix(clamp((.34-lit)/1.15,0.,1.),clamp((lit-.4)/.95,0.,1.),uNight);
  c=mix(texelFetch(uA,ivec2(q),0).rgb,uInk,smoothstep(0.,.75,dark)*mix(.07,.12,uNight));
  c=mix(c,uInk,textureLod(uB,q/uSize,0.).w*mix(.78,.6,uNight)); }
 else if(any(lessThan(abs(f.y-uEdge.xyz-vec3(uBand*.5)),vec3(uBand*.5)))&&textureLod(uS,f/uSize,4.).r>0.){ float m=0.; for(int i=0;i<12;i++){float w=float(i)*.5236;float s=uPx*(2.5+7.*fract(float(i)*.618));m+=textureLod(uS,(f+vec2(cos(w),sin(w))*s)/uSize,0.).r;} m/=12.;
  float l=(f.x*.3+f.y)/(uPx*3.9); float j=noise(vec2(floor(l)*7.3,f.x/(uPx*70.))); float off=abs(fract(l)-.5)*3.74; float wide=m*mix(1.5+.9*j,1.9+j,uNight)-.12;
  c=mix(c,uDusk,clamp(wide*.5-off+.5*clamp(wide*2.,0.,1.),0.,1.)*clamp(wide*2.,0.,1.)*mix(.62,.9,uNight)); }
 c=mix(c,uInk,line);
 // The edges of the tables, ruled right across the page.
 if(on<.5||z>uEdge.w){ vec3 e=abs(f.y-uEdge.xyz); c=mix(c,uInk,.95*clamp((uPx*.62-min(e.x,min(e.y,e.z)))/uK+.5,0.,1.)); }
 return c; }
const vec2 G[4]=vec2[4](vec2(.125,.375),vec2(-.375,.125),vec2(.375,-.125),vec2(-.125,-.375));
void main(){ vec2 f=gl_FragCoord.xy*uK; vec3 c=vec3(0.);
 for(int i=0;i<uTimes;i++) c+=shade(f+uK*(uTimes==2?vec2(i==0?.25:-.25):G[i])); c/=float(uTimes);
 o=vec4(c,1.); }`;

const rgb = (hex) => [1, 3, 5].map((j) => parseInt(hex.slice(j, j + 2), 16) / 255);

/**
 * Null if the browser has no WebGL2 or can't draw to what this needs.
 * `fine` is how many points of the drawing go to a CSS pixel, at most `budget` in all, and `coarse` the share of them that is used.
 * `tones` are the eight colours a part can have; the last is also what a node turns to as its `warm` goes to 1.
 * `hatch` is lines a unit, `line` the weight of the outline, `step` the jump in depth that earns a line.
 * With `night` the strokes lie on the lit side, as on a scraped board.
 */
export function createInk(canvas, { paper = '#f4f2ed', ink = '#1a237e', dusk = ink, night = 0, tones = ['#ffffff', '#e9e9ee', '#1a237e', '#c8452b', '#dfe7f5', '#f3e3c8', '#9aa3c9', '#c8452b'], hatch = 20, line = 1, step = 0.1, sun = [-0.55, 1, 0.6], fine = 3, budget = 6e6 } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  gl.getExtension('WEBGL_provoking_vertex')?.provokingVertexWEBGL(0x8e4d); // the first corner speaks for its triangle, which is what most cards do best
  const program = (v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([kind, text]) => {
      const s = gl.createShader(kind);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {};
    for (let j = 0; j < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); j += 1) {
      const name = gl.getActiveUniform(p, j).name.replace('[0]', '');
      at[name] = gl.getUniformLocation(p, name);
    }
    return { p, at };
  };
  const [solid, mask, full] = [program(VERT, SOLID), program(VERT, MASK), program(FULL, INK)];
  const look = { paper, ink, dusk, night, tones, hatch, line, step, sun, fine, budget, coarse: 1 };
  let [W, H, px] = [0, 0, 1]; // the hidden pictures, and how many of their points go to a CSS pixel
  let [w_, h_, dpr] = [0, 0, 1]; // the canvas, and its points to a CSS pixel
  let buf = null;
  const quads = gl.createVertexArray();
  const quad = gl.createBuffer();
  gl.bindVertexArray(quads);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  function target(kinds, depth, w, h, levels = 1) {
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const tex = kinds.map(([format, least, filter], j) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h);
      [[gl.TEXTURE_MIN_FILTER, least], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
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
    return { fb, tex, rb, w, h };
  }

  const drop = () => Object.values(buf ?? {}).forEach(({ fb, tex, rb }) => {
    gl.deleteFramebuffer(fb);
    tex.forEach((t) => gl.deleteTexture(t));
    if (rb) gl.deleteRenderbuffer(rb);
  });
  /** Lets go of the surfaces. They are made anew for the next picture. */
  function free() { drop(); buf = null; W = 0; }

  /** Fits the drawing to the canvas' box. Its surfaces are kept at `fine` points a CSS pixel, fewer on a very large page or a slow machine, and the line is drawn from them. */
  function fit() {
    const [cw, ch] = [canvas.clientWidth, canvas.clientHeight];
    const own = window.devicePixelRatio || 1;
    px = Math.min(look.fine, own < 1.5 ? 2 : own, Math.sqrt(look.budget / (cw * ch)));
    if (Math.abs(px / own - 1) < 0.1) px = own; // points that match the screen's need no stretching
    px = Math.max(0.6, px * look.coarse);
    dpr = Math.min(own, px);
    const [w, h] = [Math.max(1, Math.round(cw * px)), Math.max(1, Math.round(ch * px))];
    const [cW, cH] = [Math.max(1, Math.round(cw * dpr)), Math.max(1, Math.round(ch * dpr))];
    if (w === W && h === H && cW === w_ && cH === h_) return;
    [W, H, w_, h_] = [w, h, cW, cH];
    canvas.width = cW;
    canvas.height = cH;
    drop();
    const small = [Math.ceil(cw), Math.ceil(ch)];
    buf = {
      solid: target([[gl.RGBA8, gl.NEAREST, gl.NEAREST], [gl.RGBA16F, gl.LINEAR, gl.LINEAR]], true, W, H),
      shadow: target([[gl.R8, gl.LINEAR_MIPMAP_NEAREST, gl.LINEAR]], false, ...small, Math.max(1, Math.floor(Math.log2(Math.min(...small))))),
    };
  }

  let ids = 1;
  function fill(parts) {
    const data = new Float32Array(parts.reduce((s, { g }) => s + g.p.length / 3, 0) * 9);
    let v = 0;
    parts.forEach(({ g: { p, n, along: own = [0.35, 1, 0.2] }, m = M.one(), tone = 0, along = own }, j) => {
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
    });
    return data;
  }
  /** Six boxes, one on the other along y, that between them hold a thing: they tell where on the page it is. */
  function slabsOf(data, index, n = 6) {
    let [lo, hi] = [Infinity, -Infinity];
    for (let v = 1; v < data.length; v += 9) { lo = Math.min(lo, data[v]); hi = Math.max(hi, data[v]); }
    const step = (hi - lo) / n || 1;
    const slabs = Array.from({ length: n }, () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
    for (let j = 0; j < index.length; j += 3) {
      const at = [0, 1, 2].map((k) => index[j + k] * 9);
      const least = [0, 1, 2].map((k) => Math.min(...at.map((v) => data[v + k])));
      const most = [0, 1, 2].map((k) => Math.max(...at.map((v) => data[v + k])));
      for (let i = Math.max(0, Math.floor((least[1] - lo) / step)); i < n && lo + i * step <= most[1]; i += 1) {
        const q = slabs[i];
        const cut = [[least[0], Math.max(least[1], lo + i * step), least[2]], [most[0], Math.min(most[1], lo + (i + 1) * step), most[2]]];
        for (let k = 0; k < 3; k += 1) { q[k] = Math.min(q[k], cut[0][k]); q[k + 3] = Math.max(q[k + 3], cut[1][k]); }
      }
    }
    return slabs.filter((q) => q[0] <= q[3]);
  }
  /**
   * One rigid thing out of several parts: [{ g: shape, m: matrix, tone: 0-7, along: [x, y, z] }]. Each part gets
   * an outline of its own. `along` is the way its hatching climbs, in the part's own axes.
   */
  function solidOf(parts) {
    const index = [];
    let from = 0;
    parts.forEach(({ g, m }) => {
      // A part that is mirrored is wound the other way round.
      const flip = m && V.dot(V.cross(m.slice(0, 3), m.slice(4, 7)), m.slice(8, 11)) < 0;
      for (let k = 0; k < g.i.length; k += 3) index.push(from + g.i[k], from + g.i[k + (flip ? 2 : 1)], from + g.i[k + (flip ? 1 : 2)]);
      from += g.p.length / 3;
    });
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const data = fill(parts);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [0, 1, 2].forEach((j) => {
      gl.enableVertexAttribArray(j);
      gl.vertexAttribPointer(j, 3, gl.FLOAT, false, 36, j * 12);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const made = { vao, count: index.length, id: ids, slabs: slabsOf(data, index) };
    ids = (ids + parts.length) % 254;
    return made;
  }
  const TILE = 32; // CSS pixels
  let full_ = new Uint8Array(0);
  let quads_ = new Float32Array(0);
  /** The corners of the tiles of the page that have anything on them, in runs: the rest is paper and costs nothing. */
  function tiles(nodes, view, proj, light, edges) {
    const [cw, ch] = [canvas.clientWidth, canvas.clientHeight];
    const nx = Math.ceil(cw / TILE);
    const ny = Math.ceil(ch / TILE);
    if (full_.length !== nx * ny) {
      full_ = new Uint8Array(nx * ny);
      quads_ = new Float32Array(nx * ny * 12);
    } else full_.fill(0);
    const mark = (x0, y0, x1, y1) => {
      const a = Math.max(0, Math.floor(x0 / TILE));
      const c = Math.min(nx - 1, Math.floor(x1 / TILE));
      const d = Math.min(ny - 1, Math.floor(y1 / TILE));
      for (let y = Math.max(0, Math.floor(y0 / TILE)); y <= d; y += 1) for (let x = a; x <= c; x += 1) full_[y * nx + x] = 1;
    };
    const e = M.mul(proj, view);
    // Run for every frame, so with plain numbers and nothing to throw away.
    const boxes = (slabs, m, ground) => {
      const shadow = ground !== null;
      const more = shadow ? 11 : 3;
      for (let s = 0; s < slabs.length; s += 1) {
        const q = slabs[s];
        let x0 = Infinity;
        let y0 = Infinity;
        let x1 = -Infinity;
        let y1 = -Infinity;
        for (let k = 0; k < 8; k += 1) {
          const a = q[k & 1 ? 3 : 0];
          const b = q[k & 2 ? 4 : 1];
          const c = q[k & 4 ? 5 : 2];
          let x = m[0] * a + m[4] * b + m[8] * c + m[12];
          let y = m[1] * a + m[5] * b + m[9] * c + m[13];
          let z = m[2] * a + m[6] * b + m[10] * c + m[14];
          if (shadow) { const t = (y - ground) / light[1]; x -= light[0] * t; z -= light[2] * t; y = ground; }
          const w = e[3] * x + e[7] * y + e[11] * z + e[15];
          const px_ = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w + 1) * 0.5 * cw;
          const py_ = (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w) * 0.5 * ch;
          if (px_ < x0) x0 = px_;
          if (px_ > x1) x1 = px_;
          if (py_ < y0) y0 = py_;
          if (py_ > y1) y1 = py_;
        }
        mark(x0 - more, y0 - more, x1 + more, y1 + more);
      }
    };
    nodes.forEach(({ mesh, m = M.one(), ground = null }) => {
      boxes(mesh.slabs, m, null);
      if (ground !== null) boxes(mesh.slabs, m, ground);
    });
    edges.forEach((y) => mark(0, y - 2, cw, y + 2));
    let n = 0;
    for (let y = 0; y < ny; y += 1) {
      const b = 1 - ((y * TILE) / ch) * 2;
      const d = 1 - (((y + 1) * TILE) / ch) * 2;
      for (let x = 0; x < nx; x += 1) {
        if (!full_[y * nx + x]) continue;
        const a = ((x * TILE) / cw) * 2 - 1;
        while (x < nx && full_[y * nx + x]) x += 1;
        const c = ((x * TILE) / cw) * 2 - 1;
        quads_[n] = a; quads_[n + 1] = b; quads_[n + 2] = a; quads_[n + 3] = d; quads_[n + 4] = c; quads_[n + 5] = b;
        quads_[n + 6] = c; quads_[n + 7] = b; quads_[n + 8] = a; quads_[n + 9] = d; quads_[n + 10] = c; quads_[n + 11] = d;
        n += 12;
      }
    }
    return quads_.subarray(0, n);
  }

  /**
   * Draws one picture. `nodes` are [{ mesh, m, warm?, off?, bare?, ground? }]: `off` tells apart two nodes with one mesh,
   * `bare` ones have their strokes at night only where the light is fullest, so that what stands on them can be read, and
   * `ground` is the height of the floor that takes the node's shadow, or null. `edges` are up to three heights in the
   * page, in CSS pixels, of lines right across it, `front` how far before the middle they lie, and
   * `band` how far above each of them its table is seen.
   */
  function draw({ nodes, view, proj, far = 0, edges = [], front = 0, band = 0 }) {
    fit();
    const wear = ({ p, at }) => {
      gl.useProgram(p);
      if (at.uV) gl.uniformMatrix4fv(at.uV, false, view);
      if (at.uP) gl.uniformMatrix4fv(at.uP, false, proj);
      return at;
    };
    const light = V.unit(look.sun);
    const seen = V.unit(M.dir(view, light));
    const turned_ = (m) => m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) < 0;

    gl.viewport(0, 0, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buf.solid.fb);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
    gl.clearBufferfv(gl.COLOR, 1, [0, 0, 60, 0]);
    gl.clearBufferfv(gl.DEPTH, 0, [1]);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    let at = wear(solid);
    gl.uniform3fv(at.uTone, look.tones.flatMap(rgb));
    gl.uniform1i(at.uFlat, 0);
    gl.uniform1f(at.uFar, far);
    gl.uniform1f(at.uPx, px);
    gl.uniform1f(at.uHatch, look.hatch);
    gl.uniform1f(at.uNight, look.night);
    gl.uniform3fv(at.uSunV, seen);
    nodes.forEach(({ mesh, m = M.one(), warm = 0, off = 0, bare = false }) => {
      gl.frontFace(turned_(m) ? gl.CW : gl.CCW);
      gl.uniformMatrix4fv(at.uM, false, m);
      gl.uniform1f(at.uId, mesh.id + off);
      gl.uniform1f(at.uWarm, warm);
      gl.uniform2f(at.uLit, bare ? 0.68 : 0.4, bare ? 0.55 : 0.95);
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    });
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    gl.viewport(0, 0, buf.shadow.w, buf.shadow.h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buf.shadow.fb);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
    at = wear(mask);
    gl.uniform1i(at.uFlat, 1);
    nodes.forEach(({ mesh, m = M.one(), ground = null }) => {
      if (ground === null) return;
      gl.uniform4f(at.uSun, ...light, ground);
      gl.uniformMatrix4fv(at.uM, false, m);
      gl.bindVertexArray(mesh.vao);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    });
    gl.bindTexture(gl.TEXTURE_2D, buf.shadow.tex[0]);
    gl.generateMipmap(gl.TEXTURE_2D);

    gl.viewport(0, 0, w_, h_);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearBufferfv(gl.COLOR, 0, [...rgb(look.paper), 1]);
    at = wear(full);
    [[at.uA, buf.solid.tex[0]], [at.uB, buf.solid.tex[1]], [at.uS, buf.shadow.tex[0]]].forEach(([u, t], j) => {
      gl.activeTexture(gl.TEXTURE0 + j);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(u, j);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(at.uSize, W, H);
    gl.uniform1f(at.uPx, px);
    gl.uniform1f(at.uK, px / dpr);
    gl.uniform1i(at.uTimes, px / dpr > 1.8 ? 4 : 2);
    gl.uniform1f(at.uLine, look.line);
    gl.uniform1f(at.uStep, look.step);
    gl.uniform1f(at.uNight, look.night);
    gl.uniform1f(at.uBand, band * px);
    gl.uniform4f(at.uEdge, ...[0, 1, 2].map((j) => (edges[j] === undefined ? -9999 : H - (Math.floor(edges[j]) + 0.5) * px)), -front);
    [[at.uInk, look.ink], [at.uPaper, look.paper], [at.uDusk, look.dusk]].forEach(([u, c]) => u && gl.uniform3fv(u, rgb(c)));
    gl.uniform3fv(at.uSunV, seen);
    const list = tiles(nodes, view, proj, light, edges);
    gl.bindVertexArray(quads);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, list, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, list.length / 2);
    gl.bindVertexArray(null);
  }

  return { gl, look, fit, free, solid: solidOf, draw };
}
