import { useEffect, useRef } from 'react';
import { useMotion, useTheme } from '../lib/motion';

/** This near the top, in pixels, the bar lets the light through. */
const TOP = 8;

/**
 * Light at the edge of whatever it stands in: `foot` of a picture across the
 * page, `round` a framed one, or through the `top` of a page that opens without
 * one. At the top it outlives the page, so it does not start again at each link:
 * it flares, and settles. The site bar is clear while such a page stands at its
 * top, and paper once text goes under it.
 */
export default function Lamp({ kind, print, path }) {
  const canvas = useRef(null);
  const over = useRef(null);
  const lamp = useRef(null);
  const wants = useRef({});
  const moving = useMotion();
  const dark = useTheme() === 'dark';

  useEffect(() => {
    wants.current = { moving, dark, print };
    lamp.current?.look(wants.current);
  }, [moving, dark, print]);

  useEffect(() => lamp.current?.flare(), [path]);

  useEffect(() => {
    const element = canvas.current;
    const root = document.documentElement;
    let gone = false;
    const scrolled = () => root.toggleAttribute('data-top', window.scrollY < TOP);
    import('../lib/lamp')
      .then(({ light }) => {
        const made = gone ? null : light(element, { kind, over: over.current });
        if (!made) return;
        lamp.current = made;
        element.lamp = made;
        made.look(wants.current);
        made.flare();
        for (const sheet of [element, over.current]) if (sheet) sheet.dataset.lit = '';
        if (kind !== 'top') return;
        scrolled();
        window.addEventListener('scroll', scrolled, { passive: true });
      })
      // Without it the page is plain paper.
      .catch(() => {});
    return () => {
      gone = true;
      lamp.current?.destroy();
      lamp.current = null;
      window.removeEventListener('scroll', scrolled);
      root.removeAttribute('data-top');
    };
  }, [kind]);

  return (
    <>
      <canvas ref={canvas} className={`lamp lamp--${kind}`} aria-hidden="true" />
      {kind === 'foot' ? <canvas ref={over} className="lamp lamp--over" aria-hidden="true" /> : null}
    </>
  );
}
