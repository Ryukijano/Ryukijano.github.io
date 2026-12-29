import { useEffect, useRef } from 'react';
import { useMotion, useTheme } from '../lib/motion';

/** This near the top, in pixels, the bar lets the light through. */
const TOP = 8;

/**
 * Light on the paper, below the picture called `print`, or through the top edge
 * of a page that opens without one. There it outlives the page, so it does not
 * start again at each link: it flares, and settles. The site bar is clear while
 * such a page stands at its top, and paper once text goes under it.
 */
export default function Lamp({ print, path }) {
  const canvas = useRef(null);
  const lamp = useRef(null);
  const wants = useRef({});
  const moving = useMotion();
  const dark = useTheme() === 'dark';
  const edge = !print;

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
        const made = gone ? null : light(element);
        if (!made) return;
        lamp.current = made;
        element.lamp = made;
        made.look(wants.current);
        made.flare();
        element.dataset.lit = '';
        if (!edge) return;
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
  }, [edge]);

  return <canvas ref={canvas} className={edge ? 'lamp' : 'lamp lamp--spill'} aria-hidden="true" />;
}
