/**
 * The light at the edge of a picture, or of a page that has none. It has two
 * parts, kept apart on purpose. What falls on the paper is generous: up to five
 * hues, found in the picture and laid in its own order, leaning to and fro slowly
 * enough to live with and fast enough to notice. The edge it falls from is
 * calm: a hair of lamplight that only breathes. Nothing runs along it.
 *
 *   foot   off the lower edge of a picture that runs across the page
 *   top    from the top edge of a page without a picture
 *   round  behind a framed picture
 *   room   out from both sides of the feed's one card, over the whole page
 *
 * Every light on a page is drawn on one graphics context and copied out, because
 * a browser allows only so many, and the pictures need theirs. The canvases are
 * clear but for the light, and a page reads the same without them.
 */
import { program } from '../optics/stage';

/** Wider than this, in pixels, and the graphics card is working for nobody. */
const MOST = 2200;
/** Milliseconds between two drawings of it. It moves too slowly to need more. */
const PACE = 50;
/** The share of the way to the next picture's hues that it goes at each drawing: there in about a second. */
const FLOW = 0.12;
/** How far the light reaches over the foot of a picture: the height of .lamp--over. */
const LIP = 40;

/**
 * What each picture gives off, from its left to its right: the hues found
 * under that part of it, picked by eye and cleared of grey. An average of the
 * pixels is mud.
 */
const SPILL = {
  cove: '2aa9c4 3b8fd6 45bcd0 e8a45e f0b67a',
  pine: 'b8a03a 3f5be0 5a4be8 ff5a2a 2f7fd0',
  tower: '2b49e6 3a63f0 e6c99a 3a63f0 2b49e6',
  moon: '3a63f0 5a6cf0 f0c070 5a6cf0 3a63f0',
  shrine: 'f0694a f09a5a 4f8fe0 f09a5a f0694a',
  torii: '2f7fd0 45a8d0 f0553a 45a8d0 2f7fd0',
  canopy: '4fae62 8fbf4a f0c860 8fbf4a 4fae62',
  paint: '4a55ee a56be0 f0694a f0b84a 45a8d0',
  river: '4fae62 9bc552 2f86d6 4fae62 a9cf6a',
  garden: 'f07a5a 4a55ee 2f49e0 a56be0 f0bf30',
  harbour: '7fb2e8 5aa0e0 f05238 f7a860 e09030',
  agate: 'd8b06a e09a3a d0a63c 3fa678 2f9a80',
  shore: 'e8a070 7f8cf0 3f6fe8 3560d8 2f56c8',
  cloud: '8fae48 d8ac4c 5a9ad8 e0a848 7fa648',
  isoline: '3a5bf0 6a7cf4 8f9cf8 6a7cf4 3a5bf0',
  savanna: '2f6ae0 4a84ee e0a050 4a84ee 2f6ae0',
  blossom: 'd8527e e07a9c 5a86d8 e07a9c d8527e',
  dusk: 'b070d8 f08a70 f8b050 f08a70 b070d8',
  palms: 'e0603c ec7a4c 7fa648 ec7a4c e0603c',
  wires: '3a5be8 e85a3a e8c030 2fa060 b05ad0',
  ridges: '3530e0 5a50f4 8a84f8 5a50f4 3530e0',
  orbit: '2f5ad0 3f8ad8 e85a3a e89a5a 3f9ad8',
  rail: 'e0563c 3fa678 e8443c 5a9ad8 e8905a',
  signal: '2f8ac8 3fa090 e0503c 3a6ae0 e8a040',
  contact: '2a30f0 4a50f8 7f8cf8 4a50f8 2a30f0',
  frames: 'e8763a 3fa65a f0b840 e0508a 4a6af0',
  reeds: '3f7fb0 d0983c e8b860 c8903a 3f7fb0',
  meadow: '3f74e0 4f9a50 e87a5a 5a8cec 4f9a50',
  hall: '3a7f98 e0b868 e05038 e0b868 3a7f98',
  tiles: '3a7ae8 e8302c f0c030 2f9a5a 3a7ae8',
  canal: 'e0a850 f0623a 3f94a8 4a7fc0 e0b060',
  crossing: 'f0604a a56be0 50b8d8 5a7cf0 c05ad0',
  offline: '2f56d8 4a72ec e85a40 4f9a50 2f56d8',
  street: '5a9ad0 7fa648 e0b050 5f9a48 5a9ad0',
  board: '3f8ad0 3fa66a d8b880 e0503c 3fa66a',
  glitch: 'f078d0 5ac0e0 e88ad8 2aa9b8 b04ae0',
  archive: 'e8c890 e8604a f0b84a 4fae62 8aa0c8',
};
/** Where there is no picture: the site's own indigo, and what a lamp and the seal would add to it. */
const PLAIN = '2f5bf0 6a6cf4 c55b86 e0a060 4a86ee';
/**
 * How dark the light may make the light paper, and how bright the dark one, as relative
 * luminance: muted ink needs .669 behind it to be read at 4.5:1, and the dark page's full ink at most .142.
 */
const DIMMEST = 0.685;
const BRIGHTEST = 0.137;

const levels = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const linear = (v) => (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92);
const lightness = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/** How much colour a hue has on light paper, from its least channel to its most. More of it and leaves turn to neon. */
const DEPTH = 0.26;

/** The hue as light paper takes it. Every one is as light as the words need and as strong as the next, or as near as a screen can show. */
function tint(hue) {
  const [least, most] = [Math.min(...hue), Math.max(...hue)];
  let [mixed, base] = [hue, 1 - DEPTH];
  for (let depth = DEPTH; base >= 1 - depth; depth -= 0.01) {
    for (base = 0; lightness(mixed = hue.map((v) => base + (depth * (v - least)) / (most - least))) < DIMMEST; ) base += 0.005;
  }
  return mixed;
}
const stops = (id, dark) =>
  (SPILL[id] ?? PLAIN).split(' ').map(levels).flatMap((hue) => (dark ? hue : tint(hue)));

const VERTEX = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1);gl_Position=vec4(p,0,1);}`;

/** `d` is the distance from the edge, less than nothing over the picture, and `u` the way along it, 0 to 1. */
const LIGHT = `#version 300 es
precision highp float;
uniform vec2 size,round;uniform float ratio,t,dark,lip,room;uniform vec3 stops[5],paper;out vec4 o;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float lightness(vec3 c){return dot(mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)),vec3(.2126,.7152,.0722));}
vec3 hue(float x){x=clamp(x,0.,1.)*4.;int i=int(min(x,3.));return mix(stops[i],stops[i+1],smoothstep(0.,1.,x-float(i)));}
void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y*ratio-gl_FragCoord.y)/ratio;
 bool framed=round.x>0.,bare=lip+round.x<=0.;
 float u=p.x/size.x,d=p.y-lip;
 if(framed){vec2 e=abs(p-.5*size)-.5*size+round;d=length(max(e,0.))+min(max(e.x,e.y),0.);}
 // A card as wide as the window leaves nothing at its sides to light.
 if(room>0.&&!framed)discard;
 float off=max(d,0.),over=max(-d,0.);
 // The colours keep their order, lean to and fro, and reach further into the paper in one place and then another.
 float hand=.6*noise(vec2(p.x/260.+t*.05,p.y/210.-t*.07))+.4*noise(p/vec2(120.,95.)+vec2(-t*.05,4.));
 float swell=.5+.5*sin(u*3.4+t*.4)*cos(u*1.9-t*.27);
 vec3 c=hue(u+.09*sin(t*.31+u*5.)+.16*(hand-.5));
 float reach=(room>0.?mix(120.,260.,swell):framed?26.:mix(90.,205.,swell)*min(1.,size.y/420.))*mix(.75,1.25,hand);
 // Colour on light paper is thin, so there it holds longer before it thins.
 float grade=exp(-off/reach),wash=mix(1.-exp(-2.8*grade),.62*grade,dark)*mix(.86,1.1,hand);
 if(room>0.)wash*=smoothstep(0.,.6*round.x,min(p.x,size.x-p.x));
 else if(framed){
  // A lamp behind its upper edge, so the lower one is nearly dark.
  vec2 b=min(p,size-p);wash*=mix(.1,1.,exp(-pow(length((p/size-vec2(.4,.06))*vec2(.7,.55))/.36,2.)))*smoothstep(0.,.7*round.x,min(b.x,b.y));
 }else wash*=1.-smoothstep((size.y-lip)*.6,size.y-lip,off);
 vec3 k=c;
 // Words stand on it, so it may change the paper's colour as much as it likes and its lightness only so far.
 float bright=lightness(paper),slack=abs(bright-mix(${DIMMEST},${BRIGHTEST},dark));
 for(int i=0;i<4;i++)wash*=min(1.,slack/max(abs(lightness(mix(paper,k,wash))-bright),.0001));
 // The edge itself is calm: a hair of lamplight, and a little warmth close under it.
 vec3 lamp=vec3(.89,.64,.38);
 float breath=.5+.5*sin(t*.21),glow=.7+.3*breath*sin(u*3.1416);
 k=mix(k,lamp,.55*glow*exp(-off/(bare?7.:14.)));
 float line=(1.-smoothstep(.6,1.7,off))*(.7+.25*glow)*(framed?smoothstep(.0,.5,wash):1.);
 if(d<0.){k=mix(lamp,vec3(1.,.93,.8),.35);line=0.;wash=.4*glow*exp(-over/9.)*(1.-smoothstep(lip*.6,lip,over));}
 k=mix(k,mix(lamp*.82,mix(lamp,vec3(1.,.93,.8),.5),dark),line);
 float a=mix(wash,1.,line);
 float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 a=clamp(a+n/160.*step(.004,a),0.,1.);
 o=vec4(k*a,a);
}`;

/** The one context, made when the first light asks and made again if the browser takes it back. */
let bench = null;
function lathe() {
  if (bench && !bench.gl.isContextLost()) return bench;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const { prog, at } = program(gl, VERTEX, LIGHT);
  gl.useProgram(prog);
  bench = { canvas, gl, at };
  return bench;
}

/** Lights `canvas`, and `over`, the strip of it that lies on the picture's own foot. Null where there is no WebGL2. */
export function light(canvas, { kind, over = null }) {
  if (!lathe()) return null;
  const lip = kind === 'foot' ? LIP : 0;
  const paper = canvas.getContext('2d');
  const foot = over?.getContext('2d');

  /** `t` starts where the first still stands. */
  const now = { t: 6, dark: 0, paper: [1, 1, 1], print: null };
  /** The hues it has, and the ones it is on its way to. One picture's light runs into the next one's. */
  let hues = null;
  let next = null;
  let raf = 0;
  let last = 0;
  let seen = false;
  let moving = false;

  /** A card as wide as the window leaves no room at its sides to light. */
  const shut = () => kind === 'room' && !canvas.offsetLeft;

  function draw() {
    if (shut()) return;
    const { clientWidth: w, clientHeight } = canvas;
    const made = w && hues && lathe();
    if (!made) return;
    const { gl, at, canvas: table } = made;
    const h = clientHeight + lip;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.max(1, MOST / w));
    const [width, height, top] = [w, h, lip].map((v) => Math.round(v * ratio));
    if (table.width < width) table.width = width;
    if (table.height < height) table.height = height;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(at.size, w, h);
    gl.uniform1f(at.ratio, ratio);
    gl.uniform1f(at.t, now.t);
    gl.uniform1f(at.dark, now.dark);
    gl.uniform1f(at.lip, lip);
    gl.uniform3f(at.paper, ...now.paper);
    gl.uniform2f(at.round, ...(kind[0] === 'r' ? [-canvas.offsetLeft, -canvas.offsetTop] : [0, 0]));
    gl.uniform1f(at.room, kind === 'room' ? 1 : 0);
    gl.uniform3fv(at.stops, hues);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const copy = (sheet, from, deep) => {
      const to = sheet.canvas;
      if (to.width !== width || to.height !== deep) Object.assign(to, { width, height: deep });
      else sheet.clearRect(0, 0, width, deep);
      sheet.drawImage(table, 0, table.height - height + from, width, deep, 0, 0, width, deep);
    };
    copy(paper, top, height - top);
    if (foot) copy(foot, 0, top);
  }

  function tick(time) {
    raf = requestAnimationFrame(tick);
    if (time - last < PACE) return;
    now.t += Math.min(time - last, 2 * PACE) / 1000;
    hues = hues.map((hue, i) => hue + (next[i] - hue) * FLOW);
    last = time;
    draw();
  }

  /** Runs only while it is seen and motion is wanted. Otherwise one quiet frame stands. */
  function turn() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (seen && moving && !shut()) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    } else {
      draw();
    }
  }

  const sizes = new ResizeObserver(() => (kind === 'room' ? turn() : raf || draw()));
  const sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    turn();
  });
  sizes.observe(canvas);
  sight.observe(canvas);

  return {
    look(wants) {
      const same = hues && wants.moving && now.dark === Number(wants.dark);
      now.dark = Number(wants.dark);
      now.paper = levels(getComputedStyle(document.documentElement).getPropertyValue('--color-washi').trim().slice(1));
      now.print = wants.print ?? null;
      next = stops(now.print, now.dark);
      if (!same) hues = next;
      moving = wants.moving;
      turn();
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
    },
  };
}
