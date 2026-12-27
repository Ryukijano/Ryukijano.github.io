/** The supplied Gemini folio's flowing aurora: a time-varying vector field.
 * The same four sinusoidal ribbons deform away from the pointer. The palette
 * continuously breathes between gentle and vivid; no mode switch. This is atmosphere, not data.
 */
export function trackField(element) {
  const canvas = element.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};
  const root = document.documentElement;
  const fine = matchMedia('(pointer: fine)').matches;
  const colours = [[56,189,248],[167,139,250],[255,107,74],[45,212,191]];
  let w = 0, h = 0, t = Number(canvas.dataset.phase) || 0, raf = 0, last = 0;
  let mouse = {x:-999,y:-999};

  function resize() {
    w = innerWidth; h = innerHeight;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    ctx.setTransform(scale,0,0,scale,0,0);
    draw();
  }

  function move(e) {
    mouse = {x:e.clientX,y:e.clientY};
    const card = e.target.closest?.('.pick, .catalog__row');
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', (e.clientX-r.left)+'px');
      card.style.setProperty('--spot-y', (e.clientY-r.top)+'px');
    }
    element.style.setProperty('--field-x', ((mouse.x/w-.5)*36)+'px');
    element.style.setProperty('--field-y', ((mouse.y/h-.5)*24)+'px');
  }
  function leave(e) {
    if (!e.relatedTarget) mouse = {x:-999,y:-999};
  }

  function draw() {
    const dark = root.dataset.theme === 'dark';
    ctx.clearRect(0,0,w,h);
    const n = .72 + .28 * (.5 + .5*Math.sin(t*.32));
    element.style.setProperty('--ambient-energy',String(.80 + .20*n));
    for(let k=0;k<4;k++) {
      const y0 = h * (.24 + k*.19);
      const base = dark ? [89,143,213] : [90,113,191];
      const blend = .47 + .53*(.5+.5*Math.sin(t*.25+k*.8));
      const [r,g,b] = colours[k].map((v,i)=>Math.round(base[i]+(v-base[i])*blend));
      ctx.beginPath();
      for(let x=-28;x<=w+28;x+=28) {
        const wave = Math.sin(x*.0032+t*(1+k*.22)+k*1.4)*38
                   + Math.cos(x*.0018-t*.7+k)*22;
        const dy=y0+wave-mouse.y, dist=Math.hypot(x-mouse.x,dy);
        const push=dist<240?(1-dist/240)*52*Math.sign(dy||1):0;
        if(x===-28)ctx.moveTo(x,y0+wave+push);
        else ctx.lineTo(x,y0+wave+push);
      }
      // An optical shoulder under the original thin vector stroke.
      const a=(dark?.28:.18)*n*(1-k*.11);
      ctx.strokeStyle=`rgba(${r},${g},${b},${a*.17})`;ctx.lineWidth=13;ctx.stroke();
      ctx.strokeStyle=`rgba(${r},${g},${b},${a})`;ctx.lineWidth=1.6;ctx.stroke();
    }
    if(mouse.x>=0&&mouse.y>=0) {
      const rgb=dark?'167,139,250':'105,114,190';
      const grad=ctx.createRadialGradient(mouse.x,mouse.y,0,mouse.x,mouse.y,260);
      grad.addColorStop(0,`rgba(${rgb},${(dark?.14:.08)*n})`);
      grad.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=grad;
      ctx.fillRect(mouse.x-260,mouse.y-260,520,520);
    }
    canvas.dataset.ready='true';
  }

  function tick(now) {
    t+=Math.min(.05,(now-last)/1000)*(.52+.23*(.5+.5*Math.sin(t*.24)));
    last=now;draw();raf=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(raf);raf=0;
    const running=!document.hidden;
    canvas.dataset.running=String(running);
    if(running){last=performance.now();raf=requestAnimationFrame(tick);}
    else draw();
  }
  const watch=new MutationObserver(sync);
  watch.observe(root,{attributes:true,attributeFilter:['data-theme']});
  window.addEventListener('resize',resize);
  if(fine){window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerout',leave);}
  document.addEventListener('visibilitychange',sync);
  resize();sync();
  return () => {
    cancelAnimationFrame(raf);
    canvas.dataset.phase=String(t);
    canvas.dataset.running='false';
    watch.disconnect();
    window.removeEventListener('resize',resize);
    window.removeEventListener('pointermove',move);
    window.removeEventListener('pointerout',leave);
    document.removeEventListener('visibilitychange',sync);
  };
}
