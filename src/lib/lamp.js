/**
 * The light on the paper. It has one source on each page. Where a picture runs
 * across the top, its colours spill off its lower edge; where there is none,
 * light comes through the top edge of the page. It is drawn on a clear canvas
 * laid on the page's own paper, and a page reads the same without it.
 *
 * The light swells and thins as it goes along the edge. `flare` is a page
 * arriving: the light reaches further and moves faster, then settles in a
 * couple of seconds.
 */
import { program } from '../optics/stage';

/** Wider than this, in pixels, and the graphics card is working for nobody. */
const MOST = 1600;
/** Seconds in which a flare falls to about a third. */
const COOLS = 0.9;

/** Light through the page itself goes round these four, and back to the first. */
const EDGE = ['2253f5', '605bfb', 'c55b71', 'ca9f79', '2253f5'];

/**
 * What each picture gives off, from its left to its right: the hues found
 * under that part of it, picked by eye and cleared of grey. An average of the
 * pixels is mud.
 */
const SPILL = {
  cove: ['2aa9c4', '3b8fd6', '45bcd0', 'e8a45e', 'f0b67a'],
  pine: ['b8a03a', '3f5be0', '5a4be8', 'ff5a2a', '2f7fd0'],
  tower: ['2b49e6', '3a63f0', 'e6c99a', '3a63f0', '2b49e6'],
  moon: ['3a63f0', '5a6cf0', 'f0c070', '5a6cf0', '3a63f0'],
  shrine: ['f0694a', 'f09a5a', '4f8fe0', 'f09a5a', 'f0694a'],
  torii: ['2f7fd0', '45a8d0', 'f0553a', '45a8d0', '2f7fd0'],
  canopy: ['4fae62', '8fbf4a', 'f0c860', '8fbf4a', '4fae62'],
  paint: ['4a55ee', 'a56be0', 'f0694a', 'f0b84a', '45a8d0'],
  river: ['4fae62', '9bc552', '2f86d6', '4fae62', 'a9cf6a'],
  garden: ['f07a5a', '4a55ee', '2f49e0', 'a56be0', 'f0bf30'],
  harbour: ['7fb2e8', '5aa0e0', 'f05238', 'f7a860', 'e09030'],
  agate: ['d8b06a', 'e09a3a', 'd0a63c', '3fa678', '2f9a80'],
  shore: ['e8a070', '7f8cf0', '3f6fe8', '3560d8', '2f56c8'],
};
const stops = (id) => (SPILL[id] ?? EDGE).flatMap((hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));

const VERTEX = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1);gl_Position=vec4(p,0,1);}`;

const LIGHT = `#version 300 es
precision highp float;
uniform vec2 size,hand;uniform float ratio,t,flare,dark,spill;uniform vec3 stops[5];out vec4 o;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec3 hue(float x){x*=4.;int i=int(min(x,3.));return mix(stops[i],stops[i+1],smoothstep(0.,1.,x-float(i)));}
void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y*ratio-gl_FragCoord.y)/ratio;float u=p.x/size.x;
 float swell=.5+.5*sin(u*3.4+t*.4)*cos(u*1.9-t*.27);
 float near=hand.y*exp(-pow((p.x-hand.x)/170.,2.));
 float reach=mix(mix(40.,150.,swell),mix(70.,190.,swell),spill)*(1.+.7*flare+.45*near);
 float a=.9*exp(-p.y/reach)*(.88+.24*(.6*noise(p/90.)+.4*noise(p/37.)));
 a*=1.-smoothstep(size.y*.6,size.y,p.y);
 vec3 c=hue(spill>.5?clamp(u+.05*sin(t*.31+u*5.),0.,1.):fract(u*.45+t*.05));
 c=mix(mix(c,vec3(1),.3),c,dark);a*=mix(.8,mix(.66,.6,spill),dark);
 float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 a=clamp(a+n/160.*step(.004,a),0.,1.);
 o=vec4(c*a,a);
}`;

/** Lights `canvas`. Null where there is no WebGL2. */
export function light(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const { prog, at } = program(gl, VERTEX, LIGHT);
  gl.useProgram(prog);

  /** `t` starts where the first still stands. */
  const now = { t: 6, flare: 0, dark: 0, hand: [0, 0], print: null };
  const aim = [0, 0];
  let raf = 0;
  let last = 0;
  let slow = 16;
  let scale = 1;
  let seen = false;
  let moving = false;

  function draw() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || gl.isContextLost()) return;
    // It is all soft, so one pixel to one is plenty on any screen.
    const ratio = scale * Math.min(1, MOST / w);
    const [width, height] = [Math.round(w * ratio), Math.round(h * ratio)];
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    gl.viewport(0, 0, width, height);
    gl.uniform2f(at.size, w, h);
    gl.uniform2f(at.hand, ...now.hand);
    gl.uniform1f(at.ratio, ratio);
    gl.uniform1f(at.t, now.t);
    gl.uniform1f(at.flare, now.flare);
    gl.uniform1f(at.dark, now.dark);
    gl.uniform1f(at.spill, now.print ? 1 : 0);
    gl.uniform3fv(at.stops, stops(now.print));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(time) {
    raf = requestAnimationFrame(tick);
    const dt = time - last;
    last = time;
    // A card that cannot keep up draws fewer pixels, not fewer frames.
    slow = 0.9 * slow + 0.1 * dt;
    if (slow > 30 && scale > 0.4) [slow, scale] = [16, scale * 0.75];
    const step = Math.min(dt, 50) / 1000;
    now.t += step * (1 + 4 * now.flare);
    now.flare *= Math.exp(-step / COOLS);
    now.hand = now.hand.map((v, i) => v + (aim[i] - v) * (1 - Math.exp(-step * 5)));
    draw();
  }

  /** Runs only while it is seen and motion is wanted. Otherwise one quiet frame stands. */
  function turn() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (seen && moving) {
      [last, slow] = [performance.now(), 16];
      raf = requestAnimationFrame(tick);
    } else {
      now.flare = 0;
      draw();
    }
  }

  const point = ({ clientX, clientY, pointerType }) => {
    if (pointerType !== 'mouse') return;
    if (!aim[1] && now.hand[1] < 0.05) now.hand[0] = clientX;
    aim[0] = clientX;
    const { top, height } = canvas.getBoundingClientRect();
    aim[1] = clientY < top ? 0 : Math.max(0, 1 - (clientY - top) / height);
  };
  const leave = () => (aim[1] = 0);
  window.addEventListener('pointermove', point, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  const sizes = new ResizeObserver(() => raf || draw());
  const sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    turn();
  });
  sizes.observe(canvas);
  sight.observe(canvas);

  return {
    look(next) {
      now.dark = next.dark ? 1 : 0;
      now.print = next.print ?? null;
      moving = next.moving;
      turn();
    },
    flare() {
      if (moving) now.flare = 1;
    },
    moment: () => ({ ...now }),
    /** Any moment of it, for the tests that measure how well text reads on it. */
    photograph(moment) {
      cancelAnimationFrame(raf);
      Object.assign(now, moment);
      draw();
    },
    destroy() {
      cancelAnimationFrame(raf);
      sizes.disconnect();
      sight.disconnect();
      window.removeEventListener('pointermove', point);
      document.documentElement.removeEventListener('pointerleave', leave);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
