/**
 * Three copies of one cloth, and what a small mistake in every step does to them.
 *
 * The cloth is a metre and a half of 48 by 30 points, hung in a wind and moved by
 * position-based dynamics, a sixtieth of a second at a time, shown eight times
 * slower. The first copy is left alone. In the other two every step lands a
 * little off, by a smooth push of the size the rule asks for and a different one
 * in each, and the solver has to carry on from there. That is a network's place:
 * its next step starts from its own last answer.
 *
 * Each copy is printed in one ink, and the three inks add up to white. So where
 * the copies agree the cloth is white, and where they have drifted apart it
 * comes apart into colour. The colour is the disagreement and nothing else.
 */
import { FINISH, SCREEN, SHAPE, inTurns, program } from './stage.js';

const ACROSS = 48;
const DOWN = 30;
const POINTS = ACROSS * DOWN;
const REST = 1 / 30;
const DT = 1 / 60;
const PARTS = 6;
const SLOWER = 8;
/** Steps in one run, and how long it then rests and is laid back in register, in seconds. */
const LAST = 48;
const HOLD = 1.6;
const BACK = 1.4;
/** The still: far enough for the colours to have parted, not so far that the cloth is lost. */
const STILL = 32;

// Every pair of points the solver keeps apart: threads, diagonals, and every
// other point for the bend. They are visited in an order that favours no corner.
const pairs = [];
for (let r = 0; r < DOWN; r += 1) {
  for (let c = 0; c < ACROSS; c += 1) {
    for (const [dr, dc, give] of [[0, 1, 0], [1, 0, 0], [1, 1, 3e-7], [1, -1, 3e-7], [0, 2, 3e-6], [2, 0, 3e-6]]) {
      const [y, x] = [r + dr, c + dc];
      if (y < DOWN && x >= 0 && x < ACROSS) pairs.push([3 * (r * ACROSS + c), 3 * (y * ACROSS + x), REST * Math.hypot(dr, dc), give / (DT / PARTS) ** 2]);
    }
  }
}
for (let i = pairs.length - 1, k = 7; i > 0; i -= 1) {
  k = (k * 48271) % 2147483647;
  const j = k % (i + 1);
  [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
}
const ENDS = Int32Array.from(pairs.flatMap(([a, b]) => [a, b]));
const FORM = Float64Array.from(pairs.flatMap(([, , long, give]) => [long, give]));
/** Nought where a peg holds the cloth, one where it is free. */
const FREE = Float64Array.from({ length: 3 * POINTS }, (_, i) => Number(![0, 16, 31, 47].includes(i / 3)));

/** Hung from its top edge by four pegs, with some slack between them. */
const hang = () => {
  const p = new Float64Array(3 * POINTS);
  for (let i = 0; i < POINTS; i += 1) {
    const [u, v] = [(i % ACROSS) / (ACROSS - 1) - 0.5, Math.floor(i / ACROSS)];
    p.set([u * 1.42, 0.47 - v * REST * 0.985, 0.03 * Math.sin(9 * u) * (v / DOWN)], 3 * i);
  }
  return p;
};
const copy = ([now, before]) => [now.slice(), before.slice()];

/** One sixtieth of a second, in place, at `t` seconds into the wind. */
export function advance([now, before], t) {
  const h = DT / PARTS;
  for (let s = 0; s < PARTS; s += 1) {
    for (let i = 0; i < now.length; i += 3) {
      if (!FREE[i]) continue;
      const [x, y] = [now[i], now[i + 1]];
      const gust = 6 + 4 * Math.sin(1.9 * t + 1.3 * x);
      const push = [1.6 * Math.sin(1.7 * t + 3 * y), -9.81, 2.4 + gust * Math.sin(4.6 * x - 3.1 * t + 2.2 * y)];
      for (let k = 0; k < 3; k += 1) {
        const v = (now[i + k] - before[i + k]) * 0.998;
        before[i + k] = now[i + k];
        now[i + k] += v + push[k] * h * h;
      }
    }
    for (let j = 0; j < ENDS.length; j += 2) {
      const [a, b] = [ENDS[j], ENDS[j + 1]];
      const [x, y, z] = [now[b] - now[a], now[b + 1] - now[a + 1], now[b + 2] - now[a + 2]];
      const [wa, wb] = [FREE[a], FREE[b]];
      const long = Math.sqrt(x * x + y * y + z * z);
      const q = (long - FORM[j]) / (long * (wa + wb + FORM[j + 1]));
      now[a] += wa * q * x;
      now[a + 1] += wa * q * y;
      now[a + 2] += wa * q * z;
      now[b] -= wb * q * x;
      now[b + 1] -= wb * q * y;
      now[b + 2] -= wb * q * z;
    }
  }
}

/** Lands the step `size` metres off, on average over the cloth. `seed` makes one copy's mistakes unlike another's. */
export function err([now, before], size, step, seed) {
  if (!size) return;
  const a = 0.31 * step + 2.1 * seed;
  for (let i = 0; i < now.length; i += 3) {
    if (!FREE[i]) continue;
    const [x, y] = [now[i], now[i + 1]];
    const off = [Math.sin(5 * x + a) * Math.cos(4 * y + seed), 0.6 * Math.sin(4 * y - 3 * x + 0.7 * a), 1.3 * Math.cos(6 * x - 3 * y * seed + 0.9 * a)];
    for (let k = 0; k < 3; k += 1) {
      const e = 0.93 * size * off[k];
      now[i + k] += e;
      // The step before stays where it was, so the mistake is in the speed as well.
      before[i + k] += e * (1 - 1 / PARTS);
    }
  }
}

/** The mean distance between the points of two cloths, in metres. */
export const apart = (a, b) => {
  let sum = 0;
  for (let i = 0; i < a.length; i += 3) sum += Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]);
  return sum / (a.length / 3);
};

// The points are the corners of a smooth sheet, not of a net: every vertex is a
// cubic B-spline of the sixteen points round it, and so is its slope.
const FINE = [ACROSS * 4, DOWN * 4];
const SHEET = `#version 300 es
precision highp float;
uniform sampler2D points;uniform vec2 crop;uniform vec3 lean;uniform float layer;
out vec3 n,eye;out vec2 cloth;
vec4 w(float t){float s=1.-t;return vec4(s*s*s,3.*t*t*t-6.*t*t+4.,3.*s*s*s-6.*s*s+4.,t*t*t)/6.;}
vec4 dw(float t){float s=1.-t;return vec4(-s*s,3.*t*t-4.*t,-3.*s*s+4.*s,t*t)*.5;}
const vec2 SIZE=vec2(${ACROSS},${DOWN});
void main(){
  int q=gl_VertexID/6,k=gl_VertexID%6;
  ivec2 cell=ivec2(q%${FINE[0]},q/${FINE[0]})+ivec2(k==1||k==2||k==4,k==2||k==4||k==5);
  cloth=vec2(cell)/vec2(${FINE});
  vec2 g=cloth*(SIZE-1.),f=min(floor(g),SIZE-2.),t=g-f;
  vec4 a=w(t.x),b=w(t.y),da=dw(t.x),db=dw(t.y);
  vec3 p=vec3(0),px=vec3(0),py=vec3(0);
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){
    ivec2 at=ivec2(f)+ivec2(i,j)-1,in_=clamp(at,ivec2(0),ivec2(SIZE)-1);
    vec3 s=texelFetch(points,in_+ivec2(0,int(layer)*${DOWN}),0).xyz;
    p+=a[i]*b[j]*s;px+=da[i]*b[j]*s;py+=a[i]*db[j]*s;
  }
  n=cross(px,py);
  float c=cos(lean.x),s=sin(lean.x),e=cos(lean.y),d=sin(lean.y);
  mat3 turn=mat3(c,0,-s,0,1,0,s,0,c)*mat3(1,0,0,0,e,d,0,-d,e);
  p=turn*p;n=turn*n;
  vec3 v=p-vec3(0,lean.z,2.55);eye=-v;
  gl_Position=vec4(vec2(v.x/${SHAPE.toFixed(5)},v.y)*4.15/crop,-v.z*1.002-.2,-v.z);
}`;

const SILK = [
  `#version 300 es
precision highp float;
in vec3 n,eye;in vec2 cloth;out vec4 o;
float lobe(vec3 m,vec3 v,vec3 l,float k){return pow(max(dot(m,normalize(l+v)),0.),k);}`,
  // Waves of the blue-sea pattern, seigaiha: rows of discs, each a set of rings,
  // every row laid over the one above.
  `float sea(vec2 p){
  float r=9.,line=0.;
  for(int k=1;k>=-1;k--){
    float row=floor(p.y*2.)+float(k);
    vec2 c=vec2(floor(p.x-.5*mod(row,2.)+.5)+.5*mod(row,2.),row*.5+.5);
    float d=length((p-c)*vec2(1,1));
    if(d<.52&&p.y<c.y){r=d;break;}
  }
  float g=r/.52*4.,w=fwidth(p.x)/.52*4.;
  line=smoothstep(.17+w,.17-w*.4,abs(fract(g+.0)-.86));
  return mix(line,.34,smoothstep(.35,1.1,w));
}`,
  `void main(){
  vec3 v=normalize(eye),m=normalize(n);if(dot(m,v)<0.)m=-m;`,
  // Silk: a broad light from the left, a narrow one behind the shoulder, and
  // the sheen that a woven surface has where it turns away.
  `  vec3 key=normalize(vec3(-.75,.45,.5)),rim=normalize(vec3(.95,.15,-.12));
  float wrap=max(dot(m,key)*.8+.2,0.),edge=1.-dot(m,v);
  float body=.035+1.15*wrap*wrap*wrap+1.3*max(dot(m,rim),0.)*edge;
  float shine=1.7*lobe(m,v,key,36.)+1.5*lobe(m,v,rim,18.)+.8*edge*edge*edge;
  float ink=sea(cloth*vec2(14.,8.7));
  float hem=smoothstep(.0,.004,min(min(cloth.x,1.-cloth.x)*1.6,min(cloth.y,1.-cloth.y)));
  float light=body*mix(.1,1.,ink)+shine*mix(.28,1.,ink);
  o=vec4(sqrt(light*.22)*hem);
}`,
].join('\n');

const PRESS = `#version 300 es
precision highp float;
uniform sampler2D sheets;uniform vec2 res;out vec4 o;in vec2 u;
const mat3 INKS=mat3(.27,.38,.12,.60,.13,.03,.04,.38,.69);
${FINISH}
void main(){vec3 s=texelFetch(sheets,ivec2(gl_FragCoord.xy),0).rgb;o=vec4(finish(INKS*(s*s/.22)),1);}`;

export function create(gl) {
  const [sheet, press] = [program(gl, SHEET, SILK), program(gl, SCREEN, PRESS)];
  gl.bindVertexArray(gl.createVertexArray());

  const points = gl.createTexture();
  const held = new Float32Array(4 * POINTS * 3);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, points);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, ACROSS, 3 * DOWN);
  for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);

  // The three sheets are the red, green and blue of one picture, four samples to
  // a pixel, and are only mixed into inks at the end.
  const [many, one] = [gl.createFramebuffer(), gl.createFramebuffer()];
  const [colour, depth] = [gl.createRenderbuffer(), gl.createRenderbuffer()];
  let plain = null;
  let [wide, high] = [0, 0];
  function room(width, height) {
    if (width === wide && height === high) return;
    [wide, high] = [width, height];
    gl.bindFramebuffer(gl.FRAMEBUFFER, many);
    for (const [buffer, format, place] of [[colour, gl.RGBA8, gl.COLOR_ATTACHMENT0], [depth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, place, gl.RENDERBUFFER, buffer);
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.deleteTexture(plain);
    plain = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, plain);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, one);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, plain, 0);
  }

  const first = [hang(), hang()];
  let air = 0;
  let size = 0.001;
  let step;
  let clock;
  let from;
  let to;
  let due;
  const start = () => {
    [step, clock, due] = [0, 0, 0];
    from = [first, first, first].map(copy);
    to = from.map(copy);
  };
  /** The next step of one copy. One is worked out in each frame of the screen, so that no frame waits for all three. */
  const work = () => {
    advance(to[due], air + step * DT);
    if (due) err(to[due], size, step, due);
    due += 1;
  };
  const turn = () => {
    while (due < 3) work();
    from = to.map(copy);
    due = 0;
    step += 1;
  };
  // A second and a half in the wind before a run starts, and then the run as far
  // as the still. Both are kept, because together they take a while.
  let kept = null;
  const ready = (async () => {
    await inTurns(90, () => advance(first, (air += DT)));
    start();
    await inTurns(3 * STILL, (k) => (k % 3 === 2 ? turn() : work()));
    kept = { size, cloths: from.map(copy) };
  })();

  const lean = [0, 0];
  let eye = [0, 0];
  let back = 0;

  return {
    ready,
    step(dt) {
      eye = eye.map((v, k) => v + (lean[k] - v) * (1 - Math.exp(-3 * dt)));
      clock += dt / (DT * SLOWER);
      if (step < LAST) {
        while (clock >= 1 && step < LAST) {
          turn();
          clock -= 1;
        }
        if (due < 3 && step < LAST) work();
      } else {
        const rest = clock * DT * SLOWER;
        back = Math.min(1, Math.max(0, rest - HOLD) / BACK);
        if (back === 1) {
          start();
          back = 0;
        }
      }
    },
    settle() {
      start();
      back = 0;
      if (kept.size === size) [step, from] = [STILL, kept.cloths.map(copy)];
      while (step < STILL) turn();
      to = from.map(copy);
      clock = 0;
    },
    set(value) {
      size = value / 1000;
      if (step > 1) start();
      back = 0;
    },
    point(x, y) {
      lean[0] = (x - 0.5) * 0.7;
      lean[1] = (y - 0.5) * 0.35;
    },
    leave: () => lean.fill(0),
    reading() {
      const far = 500 * (apart(from[1][0], from[0][0]) + apart(from[2][0], from[0][0]));
      return { text: `Step ${step}: the other two are ${far < 9.95 ? far.toFixed(1) : Math.round(far)} mm off, on average`, value: size * 1000 };
    },

    draw({ width, height, crop }) {
      room(width, height);
      // Between two steps the points are part of the way; at the end every copy
      // is drawn back on to the first.
      const s = step < LAST ? Math.min(clock, 1) : 0;
      const home = back * back * (3 - 2 * back);
      for (let k = 0; k < 3; k += 1) {
        for (let i = 0; i < POINTS; i += 1) {
          for (let c = 0; c < 3; c += 1) {
            const j = 3 * i + c;
            const v = from[k][0][j] + (due > k ? to[k][0][j] - from[k][0][j] : 0) * s;
            held[4 * (k * POINTS + i) + c] = v + (first[0][j] - v) * home;
          }
        }
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, points);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ACROSS, 3 * DOWN, gl.RGBA, gl.FLOAT, held);

      gl.bindFramebuffer(gl.FRAMEBUFFER, many);
      gl.enable(gl.DEPTH_TEST);
      gl.colorMask(true, true, true, true);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(sheet.prog);
      gl.uniform2fv(sheet.at.crop, crop);
      gl.uniform3f(sheet.at.lean, eye[0] - 0.16, eye[1] + 0.02, 0);
      for (let k = 0; k < 3; k += 1) {
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.colorMask(k === 0, k === 1, k === 2, false);
        gl.uniform1f(sheet.at.layer, k);
        gl.drawArrays(gl.TRIANGLES, 0, 6 * FINE[0] * FINE[1]);
      }
      gl.colorMask(true, true, true, true);
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, one);
      gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, plain);
      gl.useProgram(press.prog);
      gl.uniform1i(press.at.sheets, 1);
      gl.uniform2fv(press.at.crop, crop);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
