/**
 * The light at the edge of a picture, or of a page that has none. One edge
 * everywhere: a crisp bright line where the light meets the paper, a short
 * saturated tail, then a long soft one. Two brighter runs of light travel
 * slowly along it, one each way.
 *
 *   foot   off the lower edge of a picture that runs across the page
 *   top    through the top edge of a page without a picture
 *   round  round a framed picture, on all four sides
 *
 * Every light on a page is drawn on one graphics context and copied out, because
 * a browser allows only so many, and the pictures need theirs. The canvases are
 * clear but for the light, and a page reads the same without them. `flare` is a
 * page arriving: the light reaches further and moves faster, then settles.
 */
import { program } from '../optics/stage';

/** Wider than this, in pixels, and the graphics card is working for nobody. */
const MOST = 2200;
/** Seconds in which a flare falls to about a third. */
const COOLS = 0.9;
/** How far the light reaches over the foot of a picture: the height of .lamp--over. */
const LIP = 40;

const EDGE = '2253f5 605bfb c55b71 ca9f79 2253f5';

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
};
const stops = (id) =>
  (SPILL[id] ?? EDGE).split(' ').flatMap((hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));

const VERTEX = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1);gl_Position=vec4(p,0,1);}`;

/** `d` is the distance from the edge, less than nothing over the picture, and `u` the way along it, 0 to 1. */
const LIGHT = `#version 300 es
precision highp float;
uniform vec2 size,hand,round;uniform float ratio,t,flare,dark,spill,lip;uniform vec3 stops[5];out vec4 o;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec3 hue(float x){x=clamp(x,0.,1.)*4.;int i=int(min(x,3.));return mix(stops[i],stops[i+1],smoothstep(0.,1.,x-float(i)));}
float run(float u,float at,float way){
 float x=round.x>0.?fract((u-at)*way+.75)-.75:(u-(fract(at)*1.6-.3))*way;
 return exp(-pow(x/(x>0.?.015:.17),2.));}
void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y*ratio-gl_FragCoord.y)/ratio;
 float u=p.x/size.x,d=p.y-lip,near=hand.y*exp(-pow((p.x-hand.x)/170.,2.));
 if(round.x>0.){
  vec2 h=.5*size-round,q=p-.5*size,e=abs(q)-h;
  d=length(max(e,0.))+min(max(e.x,e.y),0.);
  q=clamp(q,-h,h)/h;u=atan(q.y,q.x)/6.28319+.5;
  near=hand.y*exp(-pow(length(p-vec2(hand.x,size.y))/260.,2.));
 }
 float w=u*(round.x>0.?6.28319:3.4);
 float swell=.5+.5*sin(w+t*.4)*(round.x>0.?cos(2.*w-t*.27):cos(u*1.9-t*.27));
 float runs=run(u,t*.05+.42,1.)+.85*run(u,1.-fract(t*.036+.6),-1.);
 float power=.45+.35*swell+runs+.7*near+.5*flare;
 vec3 c=hue(spill>0.?(round.x>0.?1.-abs(2.*fract(u+t*.01)-1.):u+.05*sin(t*.31+u*5.)):fract(u*(round.x>0.?1.:.45)+t*.05));
 // On light paper light can only show as colour, so there the edge is deeper than what falls from it.
 vec3 pale=mix(c,vec3(1),.3),deep=clamp(mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.45)*.94,0.,1.);
 float out_=max(d,0.),over=max(-d,0.);
 float reach=(round.x>0.?mix(12.,30.,swell):mix(mix(40.,150.,swell),mix(70.,190.,swell),spill)*min(1.,size.y/420.))*(1.+.7*flare+.45*near);
 float far=.9*exp(-out_/reach)*(.88+.24*(.6*noise(p/90.)+.4*noise(p/37.)))*mix(.8,mix(.66,.6,spill),dark);
 float end=size.y-lip;
 if(round.x<=0.)far*=1.-smoothstep(end*.6,end,out_);
 // The site bar's words stand closer to the top of the page than any do to a picture.
 float room=lip+round.x>0.?1.:.5;
 float tail=min(.94,mix(.62,.35,dark)+.45*power)*exp(-out_/(room*(3.5+4.*min(power,1.6))))*(1.-smoothstep(room*9.,room*26.,out_));
 float line=1.-smoothstep(1.4,2.6,out_);
 if(d<0.){far=0.;tail=min(.85,.6*power)*exp(-over/(3.+6.*min(power,1.6)));line=exp(-over/mix(1.6,1.1,dark));
  tail*=1.-smoothstep(lip*.6,lip,over);}
 vec3 core=mix(mix(deep,c,dark),vec3(1),clamp(d<0.?mix(.7,.45,dark)+.5*runs:dark*(.5+.5*runs),0.,.95));
 if(round.x>0.){vec2 b=min(p,size-p);float s=smoothstep(0.,.6*round.x,min(b.x,b.y));far*=s;tail*=s;}
 line*=clamp(.55+.5*power,0.,1.);
 float a=1.-(1.-far)*(1.-tail);
 vec3 k=mix(mix(pale,c,dark),mix(deep,pale,dark),tail/max(a,.001));
 k=mix(k,core,line);a=mix(a,1.,line);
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
  const now = { t: 6, flare: 0, dark: 0, hand: [0, 0], print: null };
  const aim = [0, 0];
  let raf = 0;
  let last = 0;
  let slow = 16;
  let scale = 1;
  let seen = false;
  let moving = false;

  function draw() {
    const { clientWidth: w, clientHeight } = canvas;
    const made = w && lathe();
    if (!made) return;
    const { gl, at, canvas: table } = made;
    const h = clientHeight + lip;
    const ratio = scale * Math.min(window.devicePixelRatio || 1, 1.5, Math.max(1, MOST / w));
    const [width, height, top] = [w, h, lip].map((v) => Math.round(v * ratio));
    if (table.width < width) table.width = width;
    if (table.height < height) table.height = height;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(at.size, w, h);
    gl.uniform2f(at.hand, ...now.hand);
    gl.uniform1f(at.ratio, ratio);
    gl.uniform1f(at.t, now.t);
    gl.uniform1f(at.flare, now.flare);
    gl.uniform1f(at.dark, now.dark);
    gl.uniform1f(at.lip, lip);
    gl.uniform2f(at.round, ...(kind === 'round' ? [-canvas.offsetLeft, -canvas.offsetTop] : [0, 0]));
    gl.uniform1f(at.spill, now.print ? 1 : 0);
    gl.uniform3fv(at.stops, stops(now.print));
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
    const dt = time - last;
    last = time;
    // A card that cannot keep up draws fewer pixels, not fewer frames.
    slow = 0.9 * slow + 0.1 * dt;
    if (slow > 30 && scale > 0.5) [slow, scale] = [16, scale * 0.8];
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
    if (pointerType !== 'mouse' || !seen) return;
    const { left, top, height } = canvas.getBoundingClientRect();
    if (!aim[1] && now.hand[1] < 0.05) now.hand[0] = clientX - left;
    aim[0] = clientX - left;
    aim[1] = clientY < top || clientY > top + height ? 0 : 1 - (clientY - top) / height;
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
    },
  };
}
