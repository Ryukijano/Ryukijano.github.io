import { useEffect, useRef, useState } from 'react';
import { OPTICS, opticSrc } from '../data/optics';
import Link from '../lib/Link';
import { audition, setMotion, useMotion } from '../lib/motion';
import Lamp from './Lamp';

const PROGRAMS = {
  cloth: () => import('../optics/cloth'),
  corridor: () => import('../optics/corridor'),
  mill: () => import('../optics/mill'),
  water: () => import('../optics/water'),
};

/**
 * A black area with a live picture in it, and the rule that changes it. The still
 * is an ordinary <img> taken from the same program, so the picture is there
 * before the script and without it; the canvas is laid over it once drawn.
 *
 * As a `strip` it runs across the page with one line under it and no rule.
 */
export default function Optic({ id, strip = false }) {
  const { alt, caption, scope, rule, act, reads } = OPTICS[id];
  const box = useRef(null);
  const live = useRef({ stage: null, lead: false, value: null });
  const motion = useMotion();
  const [now, setNow] = useState({ text: reads, value: rule.start });
  // Someone who prefers stillness gets the canvas when they move the rule, and it holds.
  const [asked, setAsked] = useState(false);
  const [dead, setDead] = useState(false);

  useEffect(() => {
    live.current.motion = motion;
    live.current.stage?.run(motion && live.current.lead);
  }, [motion]);

  const needed = (motion || asked) && !dead;
  useEffect(() => {
    if (!needed) return undefined;
    const own = live.current;
    const host = box.current;
    let gone = false;
    let starting = false;

    async function start() {
      starting = true;
      const [{ stage }, { create }] = await Promise.all([import('../optics/stage'), PROGRAMS[id]()]);
      if (gone) return;
      const canvas = document.createElement('canvas');
      host.append(canvas);
      let made = null;
      try {
        made = stage(canvas, create, { report: setNow });
        await made.ready;
      } catch {
        made = null; // The graphics card is not up to it, or a picture did not come.
      }
      if (gone || !made) {
        made?.destroy();
        canvas.remove();
        if (!gone) setDead(true);
        return;
      }
      // A phone may take the context back in the background. The still is underneath.
      canvas.addEventListener('webglcontextlost', () => {
        if (gone) return;
        made.destroy();
        canvas.remove();
        own.stage = null;
        setTimeout(() => {
          if (gone) return;
          starting = false;
          if (own.lead) start();
        }, 1000);
      });
      own.stage = made;
      if (own.value === null) made.photograph();
      else made.set(own.value);
      canvas.className = 'is-drawn';
      made.run(own.motion && own.lead);
    }

    const leave = audition(host, (lead) => {
      own.lead = lead;
      if (lead && !starting) start();
      else own.stage?.run(own.motion && lead);
    });
    const resize = new ResizeObserver(() => own.stage?.draw());
    resize.observe(host);
    return () => {
      gone = true;
      leave();
      resize.disconnect();
      own.stage?.destroy();
      own.stage = null;
      host.querySelectorAll('canvas').forEach((canvas) => canvas.remove());
    };
  }, [id, needed]);

  const point = (event) => {
    const { left, top, width, height } = box.current.getBoundingClientRect();
    live.current.stage?.point((event.clientX - left) / width, (event.clientY - top) / height, event.type === 'pointerdown' || event.buttons > 0);
  };
  const leave = () => live.current.stage?.leave();
  const turn = (event) => {
    const value = Number(event.target.value);
    live.current.value = value;
    setNow((was) => ({ ...was, value }));
    setAsked(true);
    live.current.stage?.set(value);
  };

  return (
    <div className={strip ? 'optic optic--strip' : 'optic'}>
      <div className="optic__frame">
        <div
          ref={box}
          className="optic__void"
          data-optic={id}
          onPointerMove={point}
          onPointerDown={point}
          onPointerUp={leave}
          onPointerLeave={leave}
          onPointerCancel={leave}
        >
          <img src={opticSrc(id)} alt={alt} width={1600} height={900} loading="lazy" decoding="async" />
        </div>
        <Lamp kind={strip ? 'foot' : 'round'} />
      </div>
      {strip ? (
        <p className="caption">
          Drag across the water. There is more of it in <Link href="/playground">the playground</Link>.
        </p>
      ) : (
        <>
          {dead ? null : (
            <div className="toy__bar">
              <label className="toy__range">
                <span>
                  {rule.label}, {rule.say(now.value)}
                </span>
                <input type="range" min={rule.min} max={rule.max} step={rule.step} value={now.value} onChange={turn} />
              </label>
              <p className="toy__result">{now.text}</p>
              <div className="toy__buttons">
                {act ? (
                  <button type="button" className="btn" onClick={() => (live.current.stage ? live.current.stage.act() : setAsked(true))}>
                    {act}
                  </button>
                ) : null}
                <button type="button" className="btn" onClick={() => setMotion(!motion)}>
                  {motion ? 'Pause' : 'Play'}
                </button>
              </div>
            </div>
          )}
          {caption ? (
            <p className="caption">
              {caption} <em>{scope}</em>
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
