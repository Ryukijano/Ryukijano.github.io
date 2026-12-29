/**
 * The light at the edge of a picture, or of a page that has none. It is light in
 * a room, and not a lit outline: it stands a little to one side, as a lamp behind
 * a paper screen does, thins out over a long way, and one pigment is graded into
 * the paper the way a printer wipes a block. The edge itself is a hair of warmth.
 *
 *   foot   off the lower edge of a picture that runs across the page
 *   top    from the top edge of a page without a picture
 *   round  behind a framed picture
 *
 * Nothing in it travels. The lamp leans and breathes over minutes, slowly enough
 * that a reader sees it only on stopping. Every light on a page is drawn on one
 * graphics context and copied out, because a browser allows only so many, and the
 * pictures need theirs. The canvases are clear but for the light, and a page reads
 * the same without them.
 */
import { program } from '../optics/stage';

/** Wider than this, in pixels, and the graphics card is working for nobody. */
const MOST = 2200;
/** Milliseconds between two drawings of it. It moves too slowly to need more. */
const PACE = 80;
/** How far the light reaches over the foot of a picture: the height of .lamp--over. */
const LIP = 40;

/**
 * Two pigments for each picture, found in it and picked by eye: the one graded
 * into the paper, and the warmer one that stands where the lamp is.
 */
const PIGMENT = {
  cove: '0b8fb4 eca150',
  pine: '4459bb d06b4e',
  tower: '4161c1 ddb271',
  moon: '037e9f e9a846',
  shrine: 'c65333 e2ab6a',
  torii: 'c85438 e99b5c',
  canopy: '639640 e6b44b',
  paint: '6283cf dc8a6a',
  river: '239865 d0b860',
  garden: '5767cb e4895e',
  harbour: '5c94c1 d16c4f',
  agate: 'a07d26 e7a444',
  shore: '3365b0 d99c6f',
  cloud: '5c92bf dfaa49',
  isoline: '5c6fb6 cab38c',
  savanna: '3669c6 e19e4d',
  orbit: '2768b7 d9764d',
  rail: '6c869b d36e52',
  signal: '208a93 df9041',
  contact: '4a54b8 b0a0cf',
  frames: '6980a7 e2993f',
  reeds: '3680a8 da9c3d',
  meadow: '3c72cf b1ab49',
  hall: '288495 e3a553',
  tiles: '3c72cf d06954',
  canal: '278fa6 dd7f49',
  crossing: '667bc9 d46d54',
  offline: '3e5fbf ca8463',
  street: '5b9a8c e0ab4b',
};
/** Where there is no picture: the site's own indigo, and lamplight. */
const PLAIN = '4965c6 e3a263';
const stops = (id) =>
  (PIGMENT[id] ?? PLAIN).split(' ').flatMap((hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));

const VERTEX = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1);gl_Position=vec4(p,0,1);}`;

/** `d` is the distance from the edge, less than nothing over the picture. */
const LIGHT = `#version 300 es
precision highp float;
uniform vec2 size,round;uniform float ratio,t,dark,lip;uniform vec3 stops[2];out vec4 o;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 vec2 p=vec2(gl_FragCoord.x,size.y*ratio-gl_FragCoord.y)/ratio;
 bool framed=round.x>0.;
 float d=p.y-lip;
 if(framed){vec2 e=abs(p-.5*size)-.5*size+round;d=length(max(e,0.))+min(max(e.x,e.y),0.);}
 float off=max(d,0.),over=max(-d,0.);
 // The lamp stands a third of the way along, leans, and breathes.
 float breath=.5+.5*sin(t*.21);
 vec2 stand=vec2(.38+.2*sin(t*.083),.3);
 float lean=framed?length((p/size-stand*vec2(1,.2))*vec2(.7,.55)):p.x/size.x-stand.x;
 float pool=exp(-pow(lean/.36,2.));
 // A block is wiped by hand, so no two parts of the grade are the same length.
 float hand=.6*noise(vec2(p.x/310.+t*.03,t*.04))+.4*noise(p/vec2(140.,110.)+4.);
 float power=(.62+.38*pool)*(.8+.2*breath);
 float reach=(framed?34.:mix(120.,230.,pool)*min(1.,size.y/440.))*mix(.72,1.28,hand);
 float grade=1./pow(1.+off/reach,2.2);
 float wash=mix(.62,.74,dark)*power*grade;
 if(framed){vec2 b=min(p,size-p);wash*=mix(.06,1.05,pool)*smoothstep(0.,.7*round.x,min(b.x,b.y));}
 else wash*=1.-smoothstep((size.y-lip)*.45,size.y-lip,off);
 // The warmth is nearest the lamp, and the pigment outlasts it. The site bar's words stand close to the top of a page.
 bool bare=lip+round.x<=0.;
 if(bare)wash*=.88;
 float warm=clamp((.12+.88*pool)*exp(-off/(framed?46.:mix(26.,62.,pool)*(bare?.5:1.)))*mix(.8,1.,breath),0.,1.);
 vec3 k=mix(stops[0],stops[1],warm);
 float line=(1.-smoothstep(.6,1.7,off))*mix(.5,.85,power)*(framed?pool:1.);
 vec3 hair=mix(stops[1]*.78,mix(stops[1],vec3(1.,.93,.8),.55),dark);
 if(d<0.){wash=.5*power*exp(-over/(4.+9.*pool));k=mix(stops[1],vec3(1.,.93,.8),.35);line=0.;
  wash*=1.-smoothstep(lip*.6,lip,over);}
 k=mix(k,hair,line);float a=mix(wash,1.,line);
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
  const now = { t: 6, dark: 0, print: null };
  let raf = 0;
  let last = 0;
  let seen = false;
  let moving = false;

  function draw() {
    const { clientWidth: w, clientHeight } = canvas;
    const made = w && lathe();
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
    gl.uniform2f(at.round, ...(kind === 'round' ? [-canvas.offsetLeft, -canvas.offsetTop] : [0, 0]));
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
    if (time - last < PACE) return;
    now.t += Math.min(time - last, 2 * PACE) / 1000;
    last = time;
    draw();
  }

  /** Runs only while it is seen and motion is wanted. Otherwise one quiet frame stands. */
  function turn() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (seen && moving) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    } else {
      draw();
    }
  }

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
