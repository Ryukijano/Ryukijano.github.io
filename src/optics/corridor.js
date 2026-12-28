/**
 * How fast a DGX Spark copies data, against how much of it there is, as a path
 * of lit gates over black water. Reads and writes are counted together.
 *
 * Each gate is a size of working set, 4 MB nearest and 4 GB last, spaced evenly
 * for every doubling. The light it gives off per unit of its face is its GB/s,
 * to one scale and before the shared finish; nothing is taken off for distance.
 * Broad gates are readings. Thin ones stand between readings and are read off
 * the straight line that joins them. The thin red one is the place on that line
 * where the speed passes the 273 GB/s the memory is rated for. It is a mark, so
 * it is not lit to scale, and it is a little smaller, to clear the gate before it.
 *
 * The streaks at the foot of the gates move at the speed measured where they
 * are, one doubling a second for 1,200 GB/s, and each is as long as the way it
 * goes in the same slice of time.
 *
 * The lens is a thin one: a gate out of focus is spread over its circle of
 * confusion, and what is spread is not lost. The floor is a mirror with
 * Schlick's reflectance and a few sine waves for a surface.
 */
import { FINISH, SCREEN, program } from './stage.js';

/** Log2 of the megabytes, and GB/s. The three between 8 and 16 MB are from the finer run. */
const READINGS = [
  [2, 978.15], [3, 1219.3], [Math.log2(10), 471], [Math.log2(12), 362], [Math.log2(14), 325],
  [4, 275.98], [6, 211.56], [12, 201.7],
];
const RATED = 273;
const [FIRST, LAST] = [2, 12];

export const rate = (k) => {
  const j = Math.min(Math.max(READINGS.findIndex(([at]) => at >= k), 1), READINGS.length - 1);
  const [[a, x], [b, y]] = [READINGS[j - 1], READINGS[j]];
  return x + ((y - x) * Math.min(Math.max(k - a, 0), b - a)) / (b - a);
};

/** [where, GB/s, half the breadth of its frame, 1 for the red one] */
const GATES = READINGS.map((r) => [...r, 0.017, 0]);
for (let k = FIRST; k <= LAST; k += 1) if (!READINGS.some(([at]) => at === k)) GATES.push([k, rate(k), 0.0065, 0]);
GATES.push([4 + (2 * (275.98 - RATED)) / (275.98 - 211.56), RATED, 0.008, 1]);

/** For every point of the path, the speed there and the time to reach it at that speed. */
const FINE = 1024;
const table = new Float32Array(2 * FINE);
for (let i = 0, t = 0; i < FINE; i += 1) {
  const v = rate(FIRST + ((LAST - FIRST) * i) / (FINE - 1));
  table.set([v, t], 2 * i);
  t += (1000 * (LAST - FIRST)) / (FINE - 1) / v;
}

/** Between one doubling and the next, the lens, and the eye above the water, in halves of a gate's breadth. */
const STEP = 1.5;
const LONG = 2.8;
const EYE = 0.42;
/** From the face of a gate to its back. */
const DEEP = 0.13;

const FRAG = [
  `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
in vec2 u;out vec4 o;
uniform sampler2D path;uniform vec4 gate[${GATES.length}];uniform vec3 eye;uniform float sharp,wide,px,time;`,
  // The light of a speed: warm out of cache, cold out of memory, and either
  // way as bright as the number.
  `vec3 lit(float v){return v/740.*mix(vec3(.42,.99,2.65),vec3(1.32,.95,.56),smoothstep(260.,900.,v));}
float over(float r,float d){return smoothstep(-r,r,d);}
float bar(float r,float d,float w){return over(r,d+w)-over(r,d-w);}`,
  // How far a point at depth z is spread, in the plane of that depth.
  `float blur(float z){return z*(wide*abs(1./z-1./sharp)+px);}`,
  // One gate, standing in the water, so that it and its reflection make one
  // frame: its face, and at a tenth of the light the inside of its posts,
  // which is what shows between its opening here and its opening at the back.
  // The outline is a rounded box; the blur is an ellipse where the water is too
  // fine to draw.
  `float edge(vec2 q,vec2 r,out float s){
  vec2 b=abs(q)-vec2(1,1.02)+.03,m=max(b,0.);float l=length(m);
  s=length((l>0.?m/l:b.x>b.y?vec2(1,0):vec2(0,1))*r);
  return l+min(max(b.x,b.y),0.)-.03;
}
float frame(vec2 q,vec2 far,vec2 r,float w){
  float s,a,d=edge(q,r,s);if(d>w+s)return 0.;
  return bar(s,d,w)+.1*over(s,-w-d)*over(s,edge(far,r,a)+w);
}`,
  // The streaks along one line that runs straight away from the eye.
  `vec3 streak(vec2 c,vec2 d,float rough){
  float z=dot(c,c)/max(dot(c,d),1e-4);
  float s=(z+eye.z)/${STEP}/${LAST - FIRST}.;
  if(z<.1||s<0.||s>1.)return vec3(0);
  float r=blur(z)+rough*z,at=s*${FINE - 1}.;ivec2 i=ivec2(at,0);
  vec2 v=mix(texelFetch(path,i,0).rg,texelFetch(path,min(i+ivec2(1,0),ivec2(${FINE - 1},0)),0).rg,fract(at));
  float x=fract(.6*v.y-time)-.5,b=600./v.x*r*z/length(c)/${STEP}+.02;
  float on=mix(bar(min(b,.3),x,.17),.34,smoothstep(.2,.5,b));
  return lit(v.x)*on*bar(r,(c.x*d.y-c.y*d.x)*z/length(c),.013);
}
${FINISH}
void main(){
  vec2 p=(u*2.-1.)*vec2(${16 / 9},1)-vec2(0,.06);vec3 d=vec3(p/${LONG},1),e=d,c=vec3(0);
  float hit=1e5,back=0.,rough=0.;vec2 from=vec2(0);`,
  // Below the horizon the ray meets the water. Waves finer than a pixel are
  // not drawn; what they would do to the slope is kept as roughness.
  `if(d.y<-1e-4){
    hit=eye.y/-d.y;from=eye.xy+d.xy*hit;from.y=0.;
    vec2 g=vec2(0),at=vec2(from.x,hit+eye.z);float foot=hit*hit/eye.y*px;
    for(int i=0;i<7;i++){
      float f=float(i),k=2.3*pow(1.62,f),a=2.4*sin(f*2.1);
      vec2 way=vec2(sin(a)*.55,cos(a));float gone=exp(-pow(k*way.y*foot,2.)),h=.026;
      g+=way*h*gone*cos(k*dot(way,at)+time*(.7+.2*f)+f*4.);rough+=h*h*(1.-gone*gone)*.5;
    }
    rough=2.*sqrt(rough);
    e=reflect(d,normalize(vec3(-g.x,1,-g.y)));e/=max(e.z,.2);
    back=.07+.93*pow(1.-abs(normalize(d).y),5.);
  }`,
  // Where a wave squeezes the picture into less than a pixel, it is averaged.
  `float fine=rough+.6*min(fwidth(e.y),.3);
  for(int i=0;i<${GATES.length};i++){
    vec4 g=gate[i];float z=g.x;if(z<.12)continue;
    float r=blur(z),trim=1.+.06*g.w;vec2 q=eye.xy+d.xy*z;float up=over(r,q.y);
    float l=up>0.?up*frame(q*trim,(q+d.xy*${DEEP})*trim,vec2(r),g.z):0.;
    if(up<1.&&back>0.){
      float on=max(z-hit,0.);
      vec2 m=from+e.xy*on;l+=(1.-up)*back*frame(m*trim,(m+e.xy*${DEEP})*trim,vec2(r,r+fine*on),g.z);
    }
    c+=l*(g.w>0.?vec3(.62,.07,.03):lit(g.y));
  }`,
  `for(int i=-1;i<2;i+=2){
    vec2 a=vec2(float(i)*.8,.03)-eye.xy;
    c+=streak(a,d.xy,0.);
    if(back>0.)c+=back*streak(vec2(a.x,-.03-eye.y),vec2(d.x,d.y-(e.y+d.y)*.1),rough*.2);
  }
  o=vec4(finish(c),1);
}`,
].join('');

/** What is said at 8 MB and the other readings; everywhere else the number is a guess, and says so. */
const SPOKEN = {
  2: 'still inside the cache',
  3: 'the fastest reading',
  4: 'under a quarter of the speed at 8 MB',
  6: 'about a sixth of the speed at 8 MB',
  12: 'about a sixth of the speed at 8 MB',
};
const size = (k) => (k < 10 ? `${2 ** k} MB` : `${2 ** (k - 10)} GB`);

export function create(gl) {
  const { prog, at } = program(gl, SCREEN, FRAG);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, FINE, 1, 0, gl.RG, gl.FLOAT, table);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const gates = new Float32Array(4 * GATES.length);

  let aim = 3;
  let way = 1;
  let held = false;
  let stood = 0;
  let here = aim;
  let pace = 0;
  let time = 0;
  let lean = 0;
  let side = 0;

  return {
    step(dt) {
      time += dt / 2;
      stood += dt;
      // Left alone, it walks to the far end and back, a gate at a time.
      if (!held && stood > 3.4) {
        if (aim + way > LAST || aim + way < FIRST) way = -way;
        aim += way;
        stood = 0;
      }
      pace += dt * (5 * (aim - here) - 4.5 * pace);
      here += dt * pace;
      lean += (1 - Math.exp(-2 * dt)) * (side - lean);
    },
    settle() {
      [here, pace, stood, time, lean, side] = [aim, 0, 0, 4.7, 0, 0];
    },
    set(value) {
      aim = Math.min(Math.max(Math.round(value), FIRST), LAST);
      held = true;
    },
    draw({ height, crop }) {
      const walked = STEP * (0.5 * (here - FIRST)) - 3.4;
      GATES.forEach(([k, v, w, red], i) => gates.set([STEP * (k - FIRST) - walked, v, w, red], 4 * i));
      gl.useProgram(prog);
      gl.uniform2fv(at.crop, crop);
      gl.uniform4fv(at.gate, gates);
      gl.uniform3f(at.eye, lean, EYE, walked);
      gl.uniform1f(at.sharp, STEP * (here - FIRST) - walked);
      gl.uniform1f(at.wide, 0.046);
      gl.uniform1f(at.px, (1.5 * crop[1]) / height / LONG);
      gl.uniform1f(at.time, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    /** The pointer leans the eye to one side, which moves near gates against far ones. */
    point(x) {
      side = 0.5 * (x - 0.5);
    },
    leave() {
      side = 0;
    },
    reading() {
      const speed = Math.round(rate(aim)).toLocaleString('en-GB');
      return { text: `${size(aim)}: ${SPOKEN[aim] ? `${speed} GB/s, ${SPOKEN[aim]}` : `about ${speed} GB/s, between readings`}`, value: aim };
    },
  };
}
