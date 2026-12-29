/**
 * Three prints standing at the far edge of a pool at night, seen in the water.
 *
 * The pool is 6.1 m across and 3.8 m deep into the picture, a grid of 24 mm
 * cells moved by the wave equation. Every pixel is a ray: from the eye down to
 * the water, off the tilt it finds there, and on to the prints or past them into
 * the dark. Nothing pushes the pictures about but the tilt of the water.
 *
 * All waves here travel at one speed, that of long waves in 25 mm of water.
 * Real ripples run at a speed that depends on their length.
 */
import { crop } from '../lib/ink.js';
import { FINISH, SCREEN, inTurns, program } from './stage.js';

const NX = 256;
const NZ = 160;
const CELL = 0.024;
const DT = 1 / 60;
const SPEED = 0.5;

/** Metres from the eye to the prints, and from the water up to the eye. */
const FAR = 5;
const HIGH = 1.1;
/** Focal length in picture heights, and where the water meets the prints, from the bottom. */
const LENS = 1.6;
const EDGE = 0.5;
/** The eye looks level, so the horizon is a fixed height. */
const HORIZON = EDGE + (LENS * HIGH) / FAR;
/** The nearest water in the frame. */
const NEAR = (LENS * HIGH) / HORIZON;

/** Every print stands there in its turn, three at a time, each with the height it is cut about. A wide one has all three places. */
export const SHOWN = [
  [['torii', 0.4], ['moon', 0.42], ['tower', 0.3]],
  [['hall', 0.5], ['meadow', 0.7], ['orbit', 0.6]],
  [['reeds', 0.4], ['harbour', 0.4], ['canal', 0.4]],
  [['cove', 0.62], ['dusk', 0.5], ['palms', 0.7]],
  [['glitch', 0.6]],
  [['agate', 0.5], ['board', 0.52], ['signal', 0.4]],
  [['pine', 0.66], ['cat', 0.6], ['offline', 0.62]],
  [['canopy', 0.5], ['blossom', 0.5], ['garden', 0.6]],
  [['river', 0.5], ['cloud', 0.5], ['street', 0.5]],
  [['isoline', 0.66], ['ridges', 0.5], ['contact', 0.42]],
  [['archive', 0.3]],
  [['rail', 0.4], ['shrine', 0.6], ['crossing', 0.5]],
  [['tiles', 0.5], ['paint', 0.5], ['wires', 0.45]],
  [['frames', 0.5], ['savanna', 0.5], ['shore', 0.45]],
];
/** Sets kept on the card: the one that shows, and the two after it. */
const HELD = 3;
/** Seconds without a touch before the next three come by themselves. */
const STAY = 14;
/** The shape they are all cut to: in pixels, then in metres with the gap. */
const CUT = [576, 720];
const [WIDE, TALL, APART] = [1.2, 1.5, 1.34];
/** All three and the gaps between them, against one. */
const SPAN = (2 * APART + WIDE) / WIDE;
const START = 3;

// In pieces, so that the notes between them are not sent to the reader.
const FRAG = [
  `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
in vec2 u;out vec4 o;
uniform sampler2D sea;uniform highp sampler2DArray art;uniform vec3 set;
${FINISH}`,
  // How far the water leans, from a cubic B-spline through the sixteen nearest
  // cells and its exact derivative. Its curvature is continuous, which is why
  // the reflected edges are clean.
  `void spline(float t,out vec4 w,out vec4 d){
  float r=1.-t;
  w=vec4(r*r*r,3.*t*t*t-6.*t*t+4.,3.*r*r*r-6.*r*r+4.,t*t*t)/6.;
  d=vec4(-r*r,3.*t*t-4.*t,4.*r-3.*r*r,t*t)/2.;
}
vec2 lean(vec2 g){
  vec2 i=floor(g),s=vec2(0);vec4 wx,wz,dx,dz;
  spline(g.x-i.x,wx,dx);spline(g.y-i.y,wz,dz);
  for(int k=0;k<16;k++){
    int x=k&3,z=k>>2;
    float h=texelFetch(sea,clamp(ivec2(i)+ivec2(x-1,z-1),ivec2(0),ivec2(${NX - 1},${NZ - 1})),0).r;
    s+=h*vec2(dx[x]*wz[z],wx[x]*dz[z]);
  }
  return s/${CELL};
}`,
  // The light at a point of the prints' plane. An edge is shared out over one
  // pixel; where a picture is drawn larger than life the edge that costs it is
  // put back.
  `vec3 print(vec2 q,vec2 dx,vec2 dy){
  float k=clamp(floor(q.x/${APART}+.5),-1.,1.);q.x-=k*${APART};
  vec2 s=vec2(1,-1)/vec2(${WIDE},${TALL}),v=vec2(.5,1)+q*s,w=(abs(dx)+abs(dy))*.6;
  vec2 c=clamp(vec2(${WIDE / 2}-abs(q.x),min(q.y,${TALL}-q.y))/w+.5,0.,1.);
  if(c.x*c.y<=0.)return vec3(0);
  dx*=s;dy*=s;
  float big=clamp(1.7-max(length(dx*vec2(${CUT})),length(dy*vec2(${CUT}))),0.,.8);
  vec3 l=vec3(0);
  for(int i=0;i<2;i++){
    float share=i==0?1.-set.z:set.z;if(share<=0.)continue;
    vec3 u=vec3(v,set[i]*3.+k+1.),e=textureGrad(art,u,dx,dy).rgb;
    l+=share*max(e+big*(e-textureLod(art,u,1.5).rgb),0.);
  }
  return l*c.x*c.y;
}`,
  // Water at this angle gives back between a third and a thirtieth of the
  // light. The exposure makes up most of what a flat pool would lose, as a
  // graduated filter does, and the ripples keep all of their own share.
  `float mirror(float c){return .02+.98*pow(1.-c,5.);}
void main(){
  vec3 d=vec3((u.x-.5)*${16 / 9},u.y-${HORIZON},${LENS}),p=vec3(0,${HIGH},0);
  float k=p.y/-d.y,shine=1.;
  if(d.y<0.&&k*d.z<${FAR}.){
    p+=d*k;d=normalize(d);
    vec2 s=lean(vec2(p.x/${CELL}+${NX / 2 - 0.5},(${FAR}.-p.z)/${CELL}-.5));
    vec3 n=normalize(vec3(-s.x,1,s.y));
    shine=mirror(max(-dot(d,n),0.))/pow(mirror(-d.y),.62);
    d=reflect(d,n);
  }
  vec2 q=p.xy+d.xy*(${FAR}.-p.z)/max(d.z,.01),dx=dFdx(q),dy=dFdy(q);
  o=vec4(finish(1.25*print(q,dx,dy)*shine),1);
}`,
].join('');

/** Where the breeze touches the water: across, away, beats a second, where in the beat, and how slowly it wanders. */
const WIND = [
  [-2.2, 2.2, 0.93, 0.2, 0.031],
  [2.3, 2.7, 1.17, 1.9, 0.043],
  [-1.3, 1.45, 1.41, 3.1, 0.037],
  [1.1, 1.4, 0.81, 4.4, 0.029],
  [2.6, 4.1, 1.26, 5.3, 0.047],
  [-2.7, 3.8, 1.13, 2.6, 0.033],
];

export function create(gl) {
  /** Height in metres at this step and the last. The difference is the speed. */
  let now = new Float32Array(NX * NZ);
  let before = new Float32Array(NX * NZ);
  // Ripples die away over some ten seconds. The far wall throws them back; the
  // other three sides are out of the picture and swallow them.
  const keep = Float32Array.from(now, (_, i) => {
    const x = i % NX;
    const e = Math.max(0, 1 - Math.min(x, NX - 1 - x, NZ - 1 - Math.floor(i / NX)) / 14);
    return 1 - DT / 5 - 0.16 * e * e;
  });
  let wind = START;
  let clock = 0;
  let owed = 0;
  let due = 0;
  let lot = 1;
  let steep = 0;
  let last = null;
  let still = true;

  /** Pushes down at a point and up around it, so that no water is made or lost. */
  const press = (x, z, size, push) => {
    const cx = x / CELL + NX / 2 - 0.5;
    const cz = (FAR - z) / CELL - 0.5;
    const s = size / CELL;
    const r = 2.6 * s;
    for (let j = Math.max(0, Math.ceil(cz - r)); j <= Math.min(NZ - 1, cz + r); j += 1) {
      for (let i = Math.max(0, Math.ceil(cx - r)); i <= Math.min(NX - 1, cx + r); i += 1) {
        const q = ((i - cx) ** 2 + (j - cz) ** 2) / (s * s);
        before[j * NX + i] += push * (1 - q) * Math.exp(-q);
      }
    }
  };
  const chance = () => (lot = (lot * 48271) % 2147483647) / 2147483647;

  function blow() {
    WIND.forEach(([x, z, beat, phase, wander]) => {
      const w = 2 * Math.PI * wander * clock + phase;
      const gust = 6e-5 * wind * (0.65 + 0.35 * Math.sin(1.7 * w));
      press(x + 0.25 * Math.sin(w), z + 0.2 * Math.cos(1.3 * w), 0.13, gust * Math.sin(2 * Math.PI * beat * clock + phase));
    });
    if (clock < due) return;
    if (due) press(1.6 * (chance() - 0.5), 2.2 + 1.8 * chance(), 0.07, 0.002);
    due = clock + 5 + 5 * chance();
  }

  /** One sixtieth of a second. Waves cross a third of a cell in it, well inside what is stable. */
  function tick() {
    clock += DT;
    if (wind) blow();
    // All eight neighbours, weighed so that rings come out round.
    const c = ((SPEED * DT) / CELL) ** 2 / 6;
    for (let z = 0, i = 0; z < NZ; z += 1) {
      const up = z ? i - NX : i;
      const dn = z < NZ - 1 ? i + NX : i;
      for (let x = 0; x < NX; x += 1, i += 1) {
        const l = x ? x - 1 : 0;
        const r = x < NX - 1 ? x + 1 : x;
        const row = i - x;
        const h = now[i];
        const sides = now[row + l] + now[row + r] + now[up + x] + now[dn + x];
        const corners = now[up + l] + now[up + r] + now[dn + l] + now[dn + r];
        before[i] = h + (h - before[i]) * keep[i] + c * (4 * sides + corners - 20 * h);
      }
    }
    [now, before] = [before, now];
  }

  /** The steepest lean on the water in the frame, in degrees, of the same spline that is drawn. */
  function measure() {
    let most = 0;
    for (let i = NX; i < NX * (NZ - 1); i += 1) {
      const away = FAR - (Math.floor(i / NX) + 0.5) * CELL;
      if (Math.abs((i % NX) - NX / 2 + 0.5) * CELL > (away * 8) / 9 / LENS || away < NEAR) continue;
      const a = now[i - NX + 1] - now[i + NX - 1];
      const b = now[i + NX + 1] - now[i - NX - 1];
      const x = a + b + 4 * (now[i + 1] - now[i - 1]);
      const z = b - a + 4 * (now[i + NX] - now[i - NX]);
      most = Math.max(most, x * x + z * z);
    }
    steep = (Math.atan(Math.sqrt(most) / (12 * CELL)) * 180) / Math.PI;
    // Numbers too small to see are slow to multiply, so still water is made truly still.
    if (!wind && steep < 0.001) [now, before].forEach((h) => h.fill(0));
  }

  const { prog, at } = program(gl, SCREEN, FRAG);
  const fine = gl.getExtension('EXT_texture_filter_anisotropic');
  const hold = (min, mag) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [key, value] of [['MIN_FILTER', min], ['MAG_FILTER', mag], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) {
      gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${key}`], value);
    }
    return tex;
  };
  // Read cell by cell, never filtered, so plain core WebGL2 takes it on any phone.
  const sea = hold(gl.NEAREST, gl.NEAREST);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, NX, NZ);

  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 9, gl.SRGB8_ALPHA8, ...CUT, 3 * HELD);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  if (fine) gl.texParameterf(gl.TEXTURE_2D_ARRAY, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  /** Cuts one print, or what is seen of it in one of the three places, to the common shape about its own focus, and puts it on its sheet of the stack. */
  const mount = async (id, focus, sheet, place) => {
    const img = Object.assign(new Image(), { src: `/assets/prints/${id}.webp` });
    await img.decode();
    const cut = Object.assign(document.createElement('canvas'), { width: CUT[0], height: CUT[1] });
    const span = place === undefined ? 1 : SPAN;
    const [x, y, across, down] = crop({ w: img.width, h: img.height, focus }, CUT[0] * span, CUT[1]).map((v, k) => v * (k % 2 ? img.height : img.width));
    cut.getContext('2d').drawImage(img, across + (x / span) * (APART / WIDE) * (place ?? 0), down, x / span, y, 0, 0, ...CUT);
    gl.activeTexture(gl.TEXTURE1);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, sheet, ...CUT, 1, gl.RGBA, gl.UNSIGNED_BYTE, cut);
  };
  // Sets are counted on and on, and each lies on the sheets its number falls to.
  let from = 0;
  let to = 0;
  let fade = 0;
  let idle = 0;
  /** How many sets have come. */
  let sets = 0;
  let asked = false;
  let loading = null;
  const load = async () => {
    const k = sets;
    const set = SHOWN[k % SHOWN.length];
    await Promise.all([0, 1, 2].map((n) => mount(...(set[n] ?? set[0]), 3 * (k % HELD) + n, set[1] ? undefined : n)));
    gl.activeTexture(gl.TEXTURE1);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    sets += 1;
    turn();
  };
  /** Fetches as far ahead as there is room for. One that does not come is asked for again at the next turn. */
  const fill = () => {
    if (loading || sets >= from + HELD) return;
    loading = load().then(() => {
      loading = null;
      fill();
    }, () => (loading = null));
  };
  /** The next three, in a second, or at once where nothing is moving. */
  function turn() {
    if (asked && sets > to + 1) {
      from = to;
      to += 1;
      [asked, fade, idle] = [false, 0, 0];
      if (still) from = to;
    }
    fill();
  }
  const first = load();
  first.then(fill, () => {});

  /** Seven seconds of the breeze, and a stone 0.9 s before the end. */
  const LEAD = 420;
  const calm = () => {
    now.fill(0);
    before.fill(0);
    clock = owed = due = fade = idle = 0;
    [from, last, lot, still] = [to, null, 1, true];
  };
  const blown = (k) => {
    if (k === LEAD - 54) press(-0.1, 2.25, 0.1, 0.005);
    tick();
  };
  let kept = null;
  const lead = inTurns(LEAD, blown).then(() => {
    kept = { wind, now: now.slice(), before: before.slice(), rest: [clock, due, lot] };
  });

  return {
    /** Kept once the first prints can be drawn, and the water has been blown about. */
    ready: Promise.all([first, lead]),
    set(value) {
      wind = value;
    },
    settle() {
      calm();
      if (kept.wind === wind) {
        now.set(kept.now);
        before.set(kept.before);
        [clock, due, lot] = kept.rest;
      } else for (let k = 0; k < LEAD; k += 1) blown(k);
      measure();
    },
    step(dt) {
      still = false;
      for (owed += dt; owed > DT / 2; owed -= DT) {
        tick();
        if (Math.floor(clock * 2) > Math.floor((clock - DT) * 2)) measure();
      }
      if (from !== to) fade += dt;
      if (fade >= 1) {
        [from, fade] = [to, 0];
        fill();
      }
      idle += dt;
      if (idle > STAY) {
        [asked, idle] = [true, 0];
        turn();
      }
    },
    point(x, y, down) {
      const fall = y - 1 + HORIZON;
      const z = (HIGH * LENS) / fall;
      if (fall <= 0 || z > FAR) {
        last = null;
        return;
      }
      const across = (((x - 0.5) * 16) / 9) * (HIGH / fall);
      if (down && !last?.[2]) press(across, z, 0.1, 0.006);
      if (last) {
        // The push goes by the distance covered, not by how often we are told.
        const [a, b] = [across - last[0], z - last[1]];
        const far = Math.min(3, Math.hypot(a, b));
        const n = Math.ceil(far / 0.05);
        for (let k = 1; k <= n; k += 1) press(last[0] + (a * k) / n, last[1] + (b * k) / n, 0.08, ((down ? 0.013 : 0.009) * far) / n);
      }
      last = [across, z, down];
      idle = 0;
    },
    leave() {
      last = null;
    },
    act() {
      asked = true;
      turn();
    },
    draw({ crop: shown }) {
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sea);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, NZ, gl.RED, gl.FLOAT, now);
      gl.uniform1i(at.art, 1);
      gl.uniform3f(at.set, from % HELD, to % HELD, sets ? fade * fade * (3 - 2 * fade) : 0);
      gl.uniform2fv(at.crop, shown);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    reading: () => ({
      text: steep < 0.05 ? 'The water is flat' : `The water leans ${steep.toFixed(1)}° at its steepest`,
      value: wind,
    }),
  };
}
