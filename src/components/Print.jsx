import { useEffect, useRef, useState } from 'react';
import { PRINTS, maskSrc, printSrc, smallSrc } from '../data/prints';
import { cropShare } from '../lib/ink';
import { audition, setMotion, useMotion } from '../lib/motion';
import Lamp from './Lamp';

const VIEWS = ['Print', 'Pixels', 'Wireframe'];

/**
 * A moving print. The still is an ordinary <img>, so the picture is there
 * before the script and without it; the canvas is laid over it once drawn.
 *
 * `stills` lets a print carry one still per stock and leave the choice to CSS,
 * because the server cannot know which stock the reader is on. `lit` puts
 * its colours on the paper at its edge: see `kind` in Lamp.
 */
export default function Print({ id, alt = '', stills, controls = false, lens = false, lit = null, className = '' }) {
  const host = useRef(null);
  const ink = useRef(null);
  const live = useRef({ id, playing: false, lead: false });
  const [view, setView] = useState(0);
  const [ready, setReady] = useState(false);
  // A phone saving power plays no video by itself, but it does move an image.
  const [refused, setRefused] = useState(false);
  const playing = useMotion();

  const sync = () => {
    const { playing: on, lead } = live.current;
    if (!ink.current) return;
    if (on && lead) ink.current.play();
    else ink.current.stop();
  };

  useEffect(() => {
    live.current.playing = playing;
    sync();
  }, [playing]);

  useEffect(() => {
    live.current.id = id;
    ink.current?.show(id);
  }, [id]);

  useEffect(() => {
    ink.current?.setView(view);
  }, [view, ready]);

  // The canvas arrives when the print is first on screen and there is a reason
  // to draw: it is meant to move, or the reader asked for another view of it.
  const needed = playing || view > 0;
  useEffect(() => {
    if (!needed) return undefined;
    const box = host.current;
    let gone = false;
    let starting = false;

    async function start() {
      starting = true;
      const canvas = document.createElement('canvas');
      canvas.className = 'ink__canvas';
      box.append(canvas);
      const { createInk } = await import('../lib/ink-gl');
      let made = await createInk(canvas, live.current.id, () => setRefused(true)).catch(() => null);
      if (!made) {
        canvas.remove();
        const { createPlain } = await import('../lib/reel');
        made = createPlain(box, live.current.id, () => setRefused(true));
      }
      if (gone) {
        made.destroy();
        canvas.remove();
        return;
      }
      // A phone may take the context back while the tab is in the background.
      // The still is underneath; draw over it again once things settle.
      canvas.addEventListener('webglcontextlost', () => {
        if (gone) return;
        made.destroy();
        canvas.remove();
        ink.current = null;
        starting = false;
        setReady(false);
        setTimeout(() => !gone && !starting && live.current.lead && start(), 1000);
      });
      ink.current = made;
      made.show(live.current.id);
      canvas.classList.add('is-drawn');
      setReady(true);
      sync();
      made.sweep();
    }

    const leave = audition(box, (lead) => {
      live.current.lead = lead;
      if (lead && !starting) start();
      else sync();
    });
    const resize = new ResizeObserver(() => ink.current?.draw());
    resize.observe(box);

    return () => {
      gone = true;
      leave();
      resize.disconnect();
      ink.current?.destroy();
      ink.current = null;
      setReady(false);
      box.querySelectorAll('canvas').forEach((canvas) => canvas.remove());
    };
  }, [needed]);

  const point = (event) => {
    const box = host.current.getBoundingClientRect();
    ink.current?.point((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
  };

  const { w, h, whole } = PRINTS[id];
  const layers = stills ?? [{ id, alt: alt || PRINTS[id].alt || '' }];
  return (
    <div className={`ink ${className}`} style={whole ? { '--lowest': `${(100 * h) / w}vw` } : undefined}>
      <div className="ink__frame">
        <div
          ref={host}
          className="ink__sheet"
          onPointerMove={lens ? point : undefined}
          onPointerDown={lens ? point : undefined}
          onPointerLeave={lens ? () => ink.current?.leave() : undefined}
          onPointerCancel={lens ? () => ink.current?.leave() : undefined}
        >
          {layers.map((layer) => (
            <img
              key={layer.stock ?? 'still'}
              className={layer.stock ? `ink__still ink__still--${layer.stock}` : 'ink__still'}
              src={printSrc(layer.id)}
              data-motion-src={maskSrc(layer.id)}
              alt={layer.alt}
              width={PRINTS[layer.id].w}
              height={PRINTS[layer.id].h}
              style={{ objectPosition: `50% ${cropShare(PRINTS[layer.id].focus) * 100}%` }}
              loading="lazy"
              decoding="async"
            />
          ))}
          {refused && playing && view === 0 ? (
            <img className="ink__reel" src={smallSrc(id)} alt="" style={{ objectPosition: `50% ${cropShare(PRINTS[id].focus) * 100}%` }} />
          ) : null}
        </div>
        {lit ? <Lamp kind={lit} print={id} /> : null}
      </div>
      {controls ? (
        <div className="ink__controls">
          <div role="group" aria-label="Show the picture as">
            {VIEWS.map((label, i) => (
              <button key={label} type="button" aria-pressed={view === i} onClick={() => setView(i)}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setMotion(!playing)}>
            {playing ? 'Pause' : 'Play'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
