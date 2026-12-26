/**
 * One picture, three ways: print, pixels, wireframe.
 *
 * Plays a print from src/data/prints.js on a canvas, its supplied loop over its
 * still, and adds motion from a small mask: red travels, green sways, blue breathes. The same shader breaks
 * the picture into pixels and then into a wireframe, under the pointer, by
 * choice, or in a front that sweeps across when one print replaces another.
 *
 * Loaded on demand. The page is complete without it: the still is an <img>
 * underneath, and it stays if WebGL2 is missing.
 */
import { PRINTS, maskSrc, printSrc } from '../data/prints';
import { crop } from './ink';
import { reel } from './reel';

const VERT = `#version 300 es
in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0,1);}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 q;out vec4 o;
uniform sampler2D ta,ma,tb,mb;
uniform vec4 ca,cb,fa,fb;
uniform vec2 res,ptr;
uniform float t,lens,view,front,cell;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 shift(vec2 u,vec4 m,vec4 f,float ph){
  return u-f.xy*m.r*(ph-.5)+vec2(sin(t*1.3+u.y*9.+u.x*5.),.35*cos(t*1.1+u.x*8.))*.005*m.g;
}
vec3 art(sampler2D s,sampler2D k,vec4 f,vec2 u,float lod){
  vec4 m=texture(k,u);
  float a=fract(t*.16),b=fract(a+.5);
  vec2 ua=shift(u,m,f,a),ub=shift(u,m,f,b);
  float x=abs(a*2.-1.);
  vec3 c=mix(textureLod(s,ua,lod).rgb,textureLod(s,ub,lod).rgb,x);
  // The stills are drawn larger than life; put back the edge that costs them.
  if(lod<.5)c+=.7*(c-mix(textureLod(s,ua,1.5).rgb,textureLod(s,ub,1.5).rgb,x));
  vec2 g=floor(u*max(f.w,1.));
  float w=.5+.5*sin(t*(.8+1.4*h(g+3.))+6.28*h(g));
  return c*(1.+m.b*(w*.55-.2));
}
vec3 pick(vec2 p,float side,float lod){
  return side>0.?art(ta,ma,fa,p*ca.xy+ca.zw,lod):art(tb,mb,fb,p*cb.xy+cb.zw,lod);
}
void main(){
  vec2 p=vec2(q.x,1.-q.y),px=p*res;
  vec2 c=floor(px/cell),mid=(c+.5)*cell/res;
  float n=h(c+7.),d=(mid.x+(n-.5)*.16+(mid.y-.5)*.12-front)/.3;
  float v=max(view,2.2*max(0.,1.-abs(d)));
  v=max(v,lens*2.5*(1.-smoothstep(.05,.24,length((mid-ptr)*res)/min(res.x,res.y))));
  float k=v-n;
  vec3 col;
  if(k<=.02)col=pick(p,d,0.);
  else if(k<=1.){
    vec2 e=fract(px/cell);
    float r=smoothstep(0.,.12,min(min(e.x,e.y),min(1.-e.x,1.-e.y)));
    col=pick(mid,d,3.);
    col=clamp(mix(vec3(dot(col,vec3(.3,.6,.1))),col,1.35),0.,1.)*(.82+.18*r);
  }else{
    vec3 s=pick(p,d,2.6);
    float l=dot(s,vec3(.3,.6,.1));
    vec2 g=px/(cell*1.15)+vec2(l*3.2,-l*5.);
    vec2 w=fwidth(g),e=abs(fract(g-.5)-.5)/max(w,vec2(1e-4));
    float line=1.-min(min(e.x,e.y),1.);
    vec3 hue=clamp(mix(vec3(l),s,2.2),0.,1.);
    col=mix(vec3(.03,.045,.09)+s*.1,hue*.75+.3,line*.9);
  }
  o=vec4(col,1);
}`;

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

function program(gl) {
  const prog = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(prog, shader);
  }
  gl.linkProgram(prog);
  return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
}

function texture(gl, image, mips) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  return tex;
}

/** Puts the loop's present frame where the still was. */
function expose(gl, { still, film }) {
  if (!film || film.readyState < 2) return;
  gl.bindTexture(gl.TEXTURE_2D, still);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, film);
  gl.generateMipmap(gl.TEXTURE_2D);
}

const FRAME = 1000 / 30;
const SWEEP = 1500;

/** Returns null when WebGL2 is not available. */
export async function createInk(canvas, id) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  const prog = gl && program(gl);
  if (!prog) return null;

  gl.useProgram(prog);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(prog, 'p'));
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(
    ['ta', 'ma', 'tb', 'mb', 'ca', 'cb', 'fa', 'fb', 'res', 'ptr', 't', 'lens', 'view', 'front', 'cell'].map((n) => [
      n,
      gl.getUniformLocation(prog, n),
    ]),
  );
  ['ta', 'ma', 'tb', 'mb'].forEach((name, unit) => gl.uniform1i(at[name], unit));

  const prints = new Map();
  const load = (key) => {
    if (!prints.has(key)) {
      prints.set(
        key,
        Promise.all([loadImage(printSrc(key)), loadImage(maskSrc(key))]).then(([still, mask]) => ({
          ...PRINTS[key],
          key,
          still: texture(gl, still, true),
          mask: texture(gl, mask, false),
        })),
      );
    }
    return prints.get(key);
  };

  let from = await load(id);
  let to = from;
  let wanted = id;
  let front = 2;
  let view = 0;
  let viewTo = 0;
  let lens = 0;
  let lensTo = 0;
  const ptr = [0.5, 0.5];
  let clock = 0;
  let last = 0;
  let raf = 0;
  /** The loops that have been asked for, by print. */
  const films = [];
  const roll = (print) => {
    if (print.loop === false) return;
    if (!print.film) films.push((print.film = reel(print.key)));
    print.film.play().catch(() => {}); // A phone saving power may refuse. The still sways on.
  };
  const hold = (but) => films.forEach((film) => film !== but && film.pause());
  let running = false;
  let gone = false;

  function draw() {
    if (gone) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.activeTexture(gl.TEXTURE0);
    new Set([from, to]).forEach((print) => expose(gl, print));
    [from.still, from.mask, to.still, to.mask].forEach((tex, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
    });
    const motion = (print) => [...(print.flow ?? [0, 0]), 0, print.twinkle ?? 1];
    gl.uniform4fv(at.ca, crop(from, width, height));
    gl.uniform4fv(at.cb, crop(to, width, height));
    gl.uniform4fv(at.fa, motion(from));
    gl.uniform4fv(at.fb, motion(to));
    gl.uniform2f(at.res, width, height);
    gl.uniform2fv(at.ptr, ptr);
    gl.uniform1f(at.t, clock);
    gl.uniform1f(at.lens, lens);
    gl.uniform1f(at.view, view);
    gl.uniform1f(at.front, front);
    gl.uniform1f(at.cell, Math.round(9 * ratio));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const ease = (value, target, step) => {
    const next = value + (target - value) * Math.min(1, step);
    return Math.abs(next - target) < 0.004 ? target : next;
  };

  function tick(now) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const dt = now - last;
    if (dt < FRAME - 4) return;
    last = now;
    const step = Math.min(dt, 100) / 1000;
    clock += step;
    if (front < 1.6) front += (step * 1000 * 2.2) / SWEEP;
    else if (from !== to) {
      from = to;
      hold(to.film);
    }
    view = ease(view, viewTo, step * 3.2);
    lens = ease(lens, lensTo, step * 5);
    draw();
  }

  draw();

  return {
    draw,
    play() {
      if (running || gone) return;
      running = true;
      last = performance.now();
      roll(to);
      raf = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      hold();
      // Settle whatever was in flight, so a paused print is a finished one.
      if (from !== to) {
        from = to;
        front = 2;
      }
      view = viewTo;
      lens = lensTo = 0;
      draw();
    },
    /** Replace the print, sweeping while it plays and cutting while it does not. */
    async show(next) {
      if (next === wanted) return;
      wanted = next;
      const print = await load(next);
      if (gone || wanted !== next) return;
      from = to;
      to = print;
      front = running ? -0.6 : 2;
      if (running) roll(to);
      else from = to;
      draw();
    },
    sweep() {
      if (running && front >= 1.6) front = -0.6;
    },
    setView(next) {
      viewTo = next;
      if (!running) {
        view = next;
        draw();
      }
    },
    point(x, y) {
      ptr[0] = x;
      ptr[1] = y;
      lensTo = 1;
    },
    leave() {
      lensTo = 0;
    },
    destroy() {
      gone = true;
      running = false;
      cancelAnimationFrame(raf);
      hold();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
