/** Decorative optical fields inspired by the supplied Gemini concept.
 * These are procedural light studies, not scientific figures or benchmarks.
 * Keep them static so the site remains legible with WebGL unavailable.
 */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const output = fileURLToPath(new URL('../public/assets/optical/', import.meta.url));
await mkdir(output, { recursive: true });
const W = 1120, H = 480;
const exp = Math.exp, sin = Math.sin, cos = Math.cos;
const fract = x => x - Math.floor(x);
const mix = (a,b,t) => a + (b-a)*t;
const smooth = t => t*t*(3-2*t);
const palette = [
  [0.12,0.32,0.86], [0.27,0.55,0.95], [0.65,0.44,0.92],
  [0.96,0.54,0.20], [0.18,0.67,0.63], [0.12,0.32,0.86],
];
const colour = phase => {
  const k = fract(phase/(Math.PI*2))*5, a = Math.floor(k);
  return palette[a].map((v,i)=>mix(v,palette[a+1][i],smooth(k-a)));
};
const add = (out, rgb, amp) => { for (let c=0;c<3;c++) out[c] += amp*rgb[c]; };
const clamp = x => Math.min(1,Math.max(0,x));

function rays(x,y) {
  const rgb=[0,0,0], px=x+.13, py=y-.045;
  for(let i=0;i<9;i++){
    const a=(i-4)*.145+.09, u=px*cos(a)+py*sin(a), v=-px*sin(a)+py*cos(a);
    const sigma=.014+.047*Math.abs(u), shift=.012*Math.abs(u);
    const c=colour(i*.65+u*2);
    for(let k=0;k<3;k++){
      const d=v+(k-1)*shift;
      rgb[k]+=c[k]*exp(-d*d/(2*sigma*sigma)-u*u*.78)*.26;
    }
  }
  const r=Math.hypot(px,py);
  add(rgb,[.18,.5,.94],exp(-r*r/.015)*.26);
  return rgb;
}

function folds(x,y) {
  const rgb=[0,0,0]; let h=0,gx=0,gy=0;
  for(let i=1;i<=5;i++){
    const f=3.1*(.7+.3*i), a=i*.91+.15, kx=f*cos(a), ky=f*sin(a), amp=.27/i**.72;
    const p=kx*x+ky*y-i*.58; h+=amp*sin(p); gx+=amp*kx*cos(p); gy+=amp*ky*cos(p);
  }
  const n=Math.hypot(gx*.72,gy*.72,1), light=Math.max(0,(-gx*.28-gy*.36+.83)/n);
  const ridge=exp(-(sin(h*6.2)**2)*18);
  const env=exp(-x*x*.9-y*y*2.9);
  add(rgb,colour(h*3.6+x*2.2+2.2),(light**6*.64+ridge*.36)*env);
  add(rgb,[.13,.43,.85],(1-1/n)**2*.17*env);
  return rgb;
}

function tiles(x,y) {
  const rgb=[0,0,0];
  for(let i=-4;i<=4;i++) for(let j=-1;j<=1;j++){
    const hash=fract(sin(i*12.9898+j*78.233)*43758.5453);
    const cx=i*.206+.023*sin(j*1.7+hash*6), cy=j*.216+.026*cos(i*1.9+hash*6);
    const dx=Math.abs(x-cx)-.058, dy=Math.abs(y-cy)-.05;
    const d=Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(Math.max(dx,dy),0)-.012;
    const sigma=.031+.013*(i+4)/8;
    const glow=exp(-(Math.max(d,0)**2)/(2*sigma*sigma));
    const pulse=.58+.34*sin(i*.65-j*.61+hash*6.28);
    add(rgb,colour(i*.57+j*.86+hash*1.5+2.5),glow*pulse*.33);
  }
  const env=exp(-x*x*.7-y*y*1.8);
  return rgb.map(v=>v*env);
}

function make(field) {
  const buffer=Buffer.alloc(W*H*3);
  for(let j=0;j<H;j++) for(let i=0;i<W;i++){
    const x=(i+.5-W/2)/H, y=(j+.5-H/2)/H;
    const rgb=field(x,y);
    const edge=exp(-x*x*.65-y*y*3.0);
    const d=(fract(52.9829189*fract(i*.06711056+j*.00583715))-.5)/255;
    for(let c=0;c<3;c++){
      const z=rgb[c]*edge;
      // indigo, rather than a harsh pure-black quadrangle on the paper.
      const base=[.007,.012,.030][c];
      const mapped=z/(1+.45*z);
      buffer[(j*W+i)*3+c]=Math.round(255*clamp(Math.pow(base+mapped,.5)*.92+d));
    }
  }
  return buffer;
}
for(const [name,field] of [['rays',rays],['folds',folds],['tiles',tiles]]) {
  await sharp(make(field),{raw:{width:W,height:H,channels:3}})
    .webp({quality:79,effort:6}).toFile(output+name+'.webp');
}
