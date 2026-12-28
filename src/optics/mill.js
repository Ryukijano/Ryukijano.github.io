import { random } from '../kinetic/geometry.js';
import { FINISH, SCREEN, program } from './stage.js';

/**
 * A mill as Gaussian splats, each as blurred as ten photographs leave it.
 *
 * Every point on the building starts as a soft ball, uncertain by a metre or so: we
 * know roughly where a mill is. A photograph fixes the direction of a point and
 * not its distance, so one camera draws the ball out into a streak along its
 * line of sight, and a second, from the side, closes the streak to a dot. What
 * no camera saw stays a ball. The sums are the ordinary ones for combining
 * measurements, done for each point: add up the information, take the inverse,
 * and draw that covariance.
 *
 * Lengths are in metres. The long wall stands along x with its face at z = 0.
 */
const LONG = 36;
const DEEP = 11;
const EAVES = 15;
const RISE = 3.2;
const TOWER = 20.5;
/** The error of a photograph, as an angle: half a pixel where the lens is 1,000 pixels long. */
const ERROR = 0.0005;
/** Near enough to be called fixed. */
const FIXED = 0.05;
const CAMERAS = 10;
const STILL = 6;

const less = (a, b) => a.map((v, k) => v - b[k]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => a.map((v) => v / Math.hypot(...a));
const smooth = (p) => p * p * (3 - 2 * p);

// Our own eye, up and to the right, and what it turns about.
const EYE = [61, 9, -41];
const AIM = [17.6, 13, 1];
const FOCAL = 0.94;

const next = random(12);
const points = [];
/**
 * `light` is what the point gives off, in square metres of white wall, and
 * `loose` how far out it may be, in metres, before anybody photographs it.
 */
const put = (at, normal, light) => points.push({ at, normal, light, loose: 0.6 + 1.3 * next() ** 2 });

/**
 * A wall of `bays` windows on each of five floors. `place` takes a point from
 * the wall (along, up, inwards) into the yard. Panes are set back in their
 * openings and some rooms are lit.
 */
function wall(place, normal, bays, share = 1) {
  const some = (u, v, d, light) => next() < share && put(place(u, v, d), normal, light / share);
  for (let i = 0; i < bays * 5; i += 1) {
    const row = Math.floor(i / bays);
    const u = 3 * (i % bays) + 0.7;
    const v = 3 * row + 0.7;
    const lit = next() < 0.55 ? 0.012 + 0.1 * next() ** 3 : 0.001;
    for (let k = 0; k < 20; k += 1) {
      const [a, b] = [(k % 4) * 0.4 + 0.2, Math.floor(k / 4) * 0.4 + 0.15];
      some(u + a, v + b, 0.3, lit * (0.7 + 0.6 * next()));
    }
    for (let a = 0; a < 1; a += 0.17) {
      some(u - 0.12, v + a * 2, 0, 0.003);
      some(u + 1.72, v + a * 2, 0, 0.003);
      some(u + a * 1.7, v - 0.12, 0, 0.008);
    }
    // The arched heads of the top floor, and flat ones below.
    for (let a = 0; a <= 1; a += 0.125) some(u + 0.8 - 0.92 * Math.cos(Math.PI * a), v + 2 + (row > 3 ? 0.55 : 0.12) * Math.sin(Math.PI * a), 0, 0.004);
  }
  for (const y of [0.1, 3, 6, 9, 12, 14.7, EAVES]) for (let u = 0; u < 3 * bays; u += 0.24) some(u, y, 0, y > 14 ? 0.009 : 0.004);
  for (let k = 0; k < 18 * bays; k += 1) some(3 * bays * next(), Math.floor(EAVES * 4 * next()) / 4, 0, 0.002);
}

wall((u, v, d) => [u, v, d], [0, 0, -1], LONG / 3);
wall((u, v, d) => [LONG - d, v, u + 0.7], [1, 0, 0], 3, 0.2);
wall((u, v, d) => [u, v, DEEP - d], [0, 0, 1], LONG / 3, 0.1);
// The slates, both slopes, and the triangle of wall under the ridge.
for (let k = 0; k < 760; k += 1) {
  const [back, up] = [k % 5 === 0, next()];
  const z = (up * DEEP) / 2;
  put([LONG * next(), EAVES + RISE * up, back ? DEEP - z : z], unit([0, DEEP / 2, back ? RISE : -RISE]), 0.001 + 0.3 * next() ** 14);
}
for (let k = 0; k < 40; k += 1) {
  const up = next() ** 2;
  put([LONG, EAVES + RISE * up, (DEEP / 2) * (1 + (1 - up) * (2 * next() - 1))], [1, 0, 0], 0.006);
}
// The stair tower: a front, a side towards us, and a spire.
for (let v = 0; v <= TOWER; v += 0.4) {
  for (const x of [0, 0.3, 5.1, 5.4]) put([x - 5.4, v, -1.2], [0, 0, -1], 0.005);
  for (let k = 0; k < 7; k += 1) put([0, v, 5.4 * next() - 1.2], [1, 0, 0], 0.004);
}
for (let u = 0; u < 5.4; u += 0.22) for (const v of [3, 9, 14.6, 19.6, TOWER]) put([u - 5.4, v, -1.2], [0, 0, -1], 0.006);
for (const [u, v] of [[-4.4, 16], [-1.9, 16], [-3.2, 11], [-3.2, 6]]) for (let k = 0; k < 24; k += 1) put([u + (k % 4) * 0.3, v + Math.floor(k / 4) * 0.4, -1.2], [0, 0, -1], 0.04);
for (let k = 0; k < 220; k += 1) {
  const [side, up] = [k % 4, Math.floor(k / 20) / 11];
  const u = (Math.floor((k % 20) / 4) / 2 - 1) * 2.7 * (1 - up);
  const out = 2.7 * (1 - up) * (side % 3 ? 1 : -1);
  put([-2.7 + (side < 2 ? u : out), TOWER + 4.8 * up, 1.5 + (side < 2 ? out : u)], unit(side < 2 ? [0, 0.5, Math.sign(out)] : [Math.sign(out), 0.5, 0]), 0.006);
}
// The chimney tapers to a collar, in rings.
for (let k = 0; k < 576; k += 1) {
  const [a, ring] = [(Math.PI * (k % 24)) / 12, Math.floor(k / 24)];
  const y = 15 + 0.565 * ring;
  const r = ring > 20 ? 1.6 : 1.8 - 0.0226 * y;
  put([22 + r * Math.cos(a), y, 8 + r * Math.sin(a)], [Math.cos(a), 0, Math.sin(a)], ring > 20 ? 0.01 : 0.004);
}
// Setts in the yard.
for (let k = 0; k < 324; k += 1) put([1.2 * (k % 36) - 6 + 0.3 * next(), 0, -Math.floor(k / 36) - 1.6], [0, 1, 0], 0.005);
const COUNT = points.length;

/** What gets in the way, as boxes a little inside the walls. */
const SOLID = [
  [0.4, 0, 0.4, LONG - 0.4, EAVES - 0.1, DEEP - 0.4],
  [0.4, EAVES - 0.1, 2.8, LONG - 0.4, 16.5, 8.2],
  [0.4, 16.5, 4.7, LONG - 0.4, 17.6, 6.3],
  [-5, 0, -0.8, -0.4, TOWER, 3.8],
  [21.2, 0, 7.2, 22.8, 28, 8.8],
];
/** Whether a point faces an eye, not too edge on, with nothing between them. */
function faces(eye, { at, normal }) {
  const d = less(at, eye);
  const far = Math.hypot(...d);
  if (-dot(d, normal) < 0.11 * far) return false;
  return SOLID.every((box) => {
    let [enter, leave] = [0, 1 - 0.05 / far];
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [(box[k] - eye[k]) / d[k], (box[k + 3] - eye[k]) / d[k]];
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    return enter > leave;
  });
}

/**
 * The cameras of the drawing on the front page, in the order they fired there:
 * two rows in the yard, all looking square at the wall and none past its end.
 * There each took four metres of wall. Here the lenses are wide enough for
 * neighbours to overlap, without which no point would be seen twice.
 */
const cameras = [1, 6, 3, 8, 0, 5, 9, 2, 7, 4].map((k) => {
  const aim = k ? 4 * k - 2 : -2.7;
  const eye = k % 2 ? [aim + 1, 2.3, 0.3 * k - 13] : [aim - 1, 2.3, 0.3 * k - 19.5];
  const tall = k % 2 ? 1.25 : 1.1;
  const sees = [];
  points.forEach((point, i) => {
    const d = less(point.at, eye);
    if (Math.abs(d[0]) > 0.5 * d[2] || d[1] > tall * d[2] || d[1] < -0.3 * d[2] || !faces(eye, point)) return;
    // What this one photograph says: a good deal across the line of sight, nothing along it.
    const r2 = dot(d, d);
    const [x, y, z] = d.map((v) => v / Math.sqrt(r2));
    const much = 1 / (ERROR * ERROR * r2);
    sees.push({ i, says: [1 - x * x, 1 - y * y, 1 - z * z, -x * y, -x * z, -y * z].map((v) => v * much) });
  });
  return { eye, sees };
});

// One quad for each splat. Its covariance is carried through the lens (Zwicker
// and others, 2001; Kerbl and others, 2023) and the quad is cut to three
// standard deviations.
const SPLAT = [
  `#version 300 es
layout(location=0)in vec4 p;layout(location=1)in vec3 v;layout(location=2)in vec3 c;layout(location=3)in float s;
uniform mat3 view;uniform vec3 eye;uniform vec2 size;uniform float f,time,soft;
out vec2 r;flat out vec2 ink;
void main(){
  vec3 q=(p.xyz-eye)*view;float k=f/q.z;
  mat3 S=transpose(view)*mat3(v.x,c.xy,c.x,v.y,c.z,c.yz,v.z)*view;
  vec3 i=vec3(k,0,-k*q.x/q.z),j=vec3(0,k,-k*q.y/q.z);`,
  // No dot is finer than the grid of pixels it is drawn on.
  `  float own=.25+.0025*k*k,a=dot(i,S*i)+own,b=dot(i,S*j),d=dot(j,S*j)+own,t=.5*(a+d),area=sqrt(a*d-b*b);
  float thin=t-sqrt(max(t*t-area*area,0.));
  mat2 L=mat2(sqrt(a),b/sqrt(a),0,area/sqrt(a));`,
  // A sixth of the doubt is drawn as wandering and the rest as blur, so the
  // whole is still the covariance: what is fixed stands still.
  `  float h=float(gl_InstanceID)*2.4;
  vec2 to=.58*vec2(cos(h+time*(.2+.1*sin(h*7.))),sin(h*1.7+time*(.2+.1*cos(h*5.))));
  r=3.*vec2(gl_VertexID&1,gl_VertexID>>1)*2.-3.;
  vec2 at=k*q.xy+L*(to+.91*r);
  gl_Position=vec4(at*2./size,0,1);`,
  // Broad splats go to a small canvas and fine ones to the full one.
  `  if((thin>30.)!=(soft>0.))gl_Position=vec4(2,2,2,1);`,
  // The same light over a larger area is dimmer. The exponent, a little short
  // of one, and the 1.8 for what is unseen keep the blue from sinking into the
  // black: together they show it about four times as bright as it should be.
  `  ink=p.w*k*k/6.2832/.83*pow(area,-.88)*vec2(s,1.8*(1.-s));
}`,
].join('\n');
const FALL = `#version 300 es
precision highp float;in vec2 r;flat in vec2 ink;out vec4 o;
void main(){o=vec4(ink*max(exp(-.5*dot(r,r))-.0111,0.),0,1);}`;

const RAY = `#version 300 es
layout(location=0)in vec4 p;uniform mat3 view;uniform vec3 eye;uniform vec2 size;uniform float f;out float e;
void main(){vec3 q=(p.xyz-eye)*view;gl_Position=vec4(f*q.xy/q.z*2./size,0,1);e=p.w;}`;
const GLOW = `#version 300 es
precision highp float;in float e;uniform float on;out vec4 o;
void main(){o=vec4(on*(1.-e)*(1.-e),0,0,1);}`;

const PRINT = `#version 300 es
precision highp float;uniform sampler2D fine,broad;in vec2 u;out vec4 o;${FINISH}
void main(){vec2 q=gl_FragCoord.xy/vec2(textureSize(fine,0)),l=texture(fine,q).rg+texture(broad,q).rg;
o=vec4(finish(l.r*vec3(.91,.89,.84)+l.g*vec3(.05,.15,.56)),1);}`;

export function create(gl) {
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float targets');
  const splat = program(gl, SPLAT, FALL);
  const ray = program(gl, RAY, GLOW);
  const print = program(gl, SCREEN, PRINT);

  const buffer = (data, use) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, use);
  };
  const attribute = (at, size, stride, from) => {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, from * 4);
  };

  // A fan from each camera to a few dozen of the points it takes in.
  const rays = gl.createVertexArray();
  gl.bindVertexArray(rays);
  const fan = 90;
  buffer(new Float32Array(cameras.flatMap(({ eye, sees }) => Array.from({ length: fan }, (_, k) => [
    ...eye, 0, ...points[sees[Math.floor((k / fan) * sees.length)].i].at, 1,
  ]).flat())), gl.STATIC_DRAW);
  attribute(0, 4, 4, 0);

  const cloud = gl.createVertexArray();
  gl.bindVertexArray(cloud);
  // What the building itself would hide from us still shows, but faintly.
  buffer(new Float32Array(points.flatMap((p) => [...p.at, p.light * (faces(EYE, p) ? 1 : 0.07)])), gl.STATIC_DRAW);
  attribute(0, 4, 4, 0);
  const shape = new Float32Array(COUNT * 7);
  buffer(shape, gl.DYNAMIC_DRAW);
  attribute(1, 3, 7, 0);
  attribute(2, 3, 7, 3);
  attribute(3, 1, 7, 6);
  for (let k = 0; k < 4; k += 1) gl.vertexAttribDivisor(k, 1);

  const targets = [1, 4].map((down) => ({ down, texture: gl.createTexture(), frame: gl.createFramebuffer() }));
  let [wide, tall] = [0, 0];
  function resize(width, height) {
    [wide, tall] = [width, height];
    for (const { down, texture, frame } of targets) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, Math.ceil(width / down), Math.ceil(height / down), 0, gl.RG, gl.HALF_FLOAT, null);
      for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    }
  }

  // How far each photograph has developed, 0 to 1.
  const developed = new Float32Array(CAMERAS);
  let held = null;
  let count = STILL;
  let clock = 0;
  let time = 0;
  let share = 0;
  let stale = true;
  const lean = [0, 0];
  const push = [0, 0];

  /** Adds up what the photographs say and inverts it, point by point. */
  const sum = new Float64Array(COUNT * 7);
  function solve() {
    stale = false;
    for (let i = 0; i < COUNT; i += 1) {
      const prior = points[i].loose ** -2;
      for (let k = 0; k < 7; k += 1) sum[7 * i + k] = k < 3 ? prior : 0;
    }
    cameras.forEach(({ sees }, k) => {
      if (!developed[k]) return;
      // As it develops, its error closes from metres to centimetres at an even rate.
      const p = smooth(developed[k]);
      const w = Math.exp(11 * (p - 1)) * Math.min(1, 9 * p);
      for (const { i, says } of sees) {
        for (let n = 0; n < 6; n += 1) sum[7 * i + n] += w * says[n];
        sum[7 * i + 6] = Math.max(sum[7 * i + 6], p);
      }
    });
    let fixed = 0;
    for (let i = 0; i < 7 * COUNT; i += 7) {
      const [a, b, c, d, e, f] = sum.subarray(i, i + 6);
      const [A, D, E] = [b * c - f * f, e * f - d * c, d * f - e * b];
      const whole = a * A + d * D + e * E;
      const of = [A, a * c - e * e, a * b - d * d, D, E, d * e - a * f];
      for (let n = 0; n < 6; n += 1) shape[i + n] = of[n] / whole;
      shape[i + 6] = sum[i + 6];
      if (shape[i] + shape[i + 1] + shape[i + 2] < FIXED * FIXED) fixed += 1;
    }
    share = Math.round((100 * fixed) / COUNT);
  }

  const look = ({ at }, view, eye, size, f) => {
    gl.uniformMatrix3fv(at.view, false, view);
    gl.uniform3fv(at.eye, eye);
    gl.uniform2fv(at.size, size);
    gl.uniform1f(at.f, f);
  };

  return {
    set(value) {
      held = Math.max(0, Math.min(CAMERAS, Math.round(value)));
      count = held;
    },
    settle() {
      count = held ?? STILL;
      developed.forEach((_, k) => { developed[k] = k < count ? 1 : 0; });
      clock = 1.6 * count;
      time = 0;
      push.fill(0);
      lean.fill(0);
      stale = true;
    },
    step(dt) {
      time += dt;
      clock += dt;
      // Left alone, one photograph after another, a rest, and away again.
      if (held === null) {
        if (clock > 31) clock = 0;
        count = clock > 26 ? 0 : Math.min(CAMERAS, Math.floor(clock / 1.6));
      }
      developed.forEach((was, k) => {
        const now = k < count ? Math.min(1, was + dt / 1.2) : Math.max(0, was - dt / (held === null ? 3.5 : 1.2));
        if (now !== was) stale = true;
        developed[k] = now;
      });
      for (const k of [0, 1]) lean[k] += (push[k] - lean[k]) * Math.min(1, 2.5 * dt);
    },
    point(x, y) {
      push[0] = x - 0.5;
      push[1] = y - 0.5;
    },
    leave: () => push.fill(0),
    reading: () => ({
      value: count,
      text: `${count || 'no'} photograph${count === 1 ? '' : 's'}, and ${share || 'none'}${share ? '%' : ''} of the points ${share ? 'are' : 'is'} fixed to within 5 cm`,
    }),
    draw({ width, height, crop }) {
      if (stale) {
        solve();
        gl.bindVertexArray(cloud);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, shape);
      }
      if (width !== wide || height !== tall) resize(width, height);

      // Round the building a few degrees each way, about once a minute.
      const turn = 0.07 * Math.sin(time * 0.1) - 0.22 * lean[0];
      const [x, , z] = less(EYE, AIM);
      const eye = [AIM[0] + x * Math.cos(turn) - z * Math.sin(turn), EYE[1] + 9 * lean[1], AIM[2] + x * Math.sin(turn) + z * Math.cos(turn)];
      const ahead = unit(less(AIM, eye));
      const across = unit([ahead[2], 0, -ahead[0]]);
      const up = [ahead[1] * across[2], ahead[2] * across[0] - ahead[0] * across[2], -ahead[1] * across[0]];
      const at = [new Float32Array([...across, ...up, ...ahead]), eye, [width, height], (FOCAL * width) / crop[0]];

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (const { down, frame } of targets) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.viewport(0, 0, Math.ceil(width / down), Math.ceil(height / down));
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(splat.prog);
        look(splat, ...at);
        gl.uniform1f(splat.at.time, time);
        gl.uniform1f(splat.at.soft, down - 1);
        gl.bindVertexArray(cloud);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, COUNT);
        if (down > 1) continue;
        gl.useProgram(ray.prog);
        look(ray, ...at);
        gl.bindVertexArray(rays);
        developed.forEach((p, k) => {
          if (p === 1 || k >= count) return;
          gl.uniform1f(ray.at.on, 0.16 * Math.sin(Math.PI * p) ** 2);
          gl.drawArrays(gl.LINES, 2 * fan * k, 2 * fan);
        });
      }
      gl.disable(gl.BLEND);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(print.prog);
      targets.forEach(({ texture }, k) => {
        gl.activeTexture(gl.TEXTURE0 + k);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(k ? print.at.broad : print.at.fine, k);
      });
      gl.uniform2fv(print.at.crop, crop);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
