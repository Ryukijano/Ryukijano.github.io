import { useEffect, useRef } from 'react';
import { PRINTS, maskSrc, printSrc } from '../data/prints';
import { cropShare } from '../lib/ink';
import { audition, useMotion } from '../lib/motion';

/**
 * A moving print. The still is an ordinary <img>, so the picture is there
 * before the script and without it; the canvas is laid over it once drawn.
 *
 * `stills` lets a print carry one still per stock and leave the choice to CSS,
 * because the server cannot know which stock the reader is on.
 */
export default function Print({ id, alt = '', stills, className = '' }) {
  const host = useRef(null);
  const ink = useRef(null);
  const live = useRef({ id, playing: false, lead: false });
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

  // Decorative artwork plays only in its original presentation, without lens or raster controls.
  const needed = playing;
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
      let made = await createInk(canvas, live.current.id).catch(() => null);
      if (!made) {
        canvas.remove();
        const { createPlain } = await import('../lib/reel');
        made = createPlain(box, live.current.id);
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
        setTimeout(() => !gone && !starting && live.current.lead && start(), 1000);
      });
      ink.current = made;
      made.show(live.current.id);
      canvas.classList.add('is-drawn');
      sync();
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
      box.querySelectorAll('canvas').forEach((canvas) => canvas.remove());
    };
  }, [needed]);

  const layers = stills ?? [{ id, alt }];
  return (
    <div className={`ink ${className}`}>
      <div
        ref={host}
        className="ink__sheet"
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
      </div>
    </div>
  );
}
