import { useEffect, useRef } from 'react';
import { DRAWINGS } from '../data/drawings';
import { fetchScene, stillSrc } from '../kinetic';
import Link from '../lib/Link';
import { useDrawing } from '../lib/useDrawing';
import Transport from './Transport';

/** The stills, one for each stock. CSS shows one, and the browser fetches no other. */
export function Stills({ id, alt, small = false }) {
  return ['light', 'dark'].map((stock) => (
    <img
      key={stock}
      className={`drawing__still ink__still--${stock}`}
      src={stillSrc(id, stock, small)}
      alt={alt}
      width={640}
      height={400}
      loading="lazy"
      decoding="async"
    />
  ));
}

/**
 * A figure that draws itself. The stills are ordinary pictures, printed by the
 * build from the same program, so the figure is there before the script and
 * without it; a canvas takes over from them when it moves.
 */
export default function Drawing({ figure: { scene: id, name, alt, turns }, controls = false }) {
  const { box, controls: handles } = useDrawing(id, { pointed: !controls });
  return (
    <>
      <div ref={box} className="drawing" data-drawing={id}>
        <Stills id={id} alt={alt} />
      </div>
      {controls ? (
        <Transport {...handles} name={name} turns={turns}>
          <Link href={`/studio/${id}`}>Open in the studio</Link>
        </Transport>
      ) : null}
    </>
  );
}

/**
 * A small drawing that runs under the pointer, like the corner of a flick book:
 * the left edge is where it starts, the right edge is where it ends.
 */
function FlickBook({ id }) {
  const box = useRef(null);
  const live = useRef({ player: null, at: 0, frame: 0, over: false });

  useEffect(() => {
    const now = live.current;
    return () => {
      now.over = false;
      now.player?.destroy();
      now.player = null;
    };
  }, [id]);

  const flick = (event) => {
    if (event.pointerType !== 'mouse') return;
    const now = live.current;
    const { left, width } = box.current.getBoundingClientRect();
    now.at = Math.min(0.999, Math.max(0, (event.clientX - left) / width));
    // One drawing for each frame of the screen, however fast the pointer talks.
    now.frame ||= requestAnimationFrame(() => {
      now.frame = 0;
      if (now.over) now.player?.set({ t: now.at * now.player.moment.scene.seconds });
    });
  };

  const enter = async (event) => {
    if (event.pointerType !== 'mouse') return;
    const now = live.current;
    now.over = true;
    if (!now.player) {
      const [scene, { perform }] = await Promise.all([fetchScene(id), import('../kinetic/player')]);
      if (!now.over || now.player) return;
      const stock = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      now.player = perform(box.current, scene, { stock, small: true });
    }
    now.player.set({ t: now.at * now.player.moment.scene.seconds });
  };

  const leave = () => {
    const now = live.current;
    now.over = false;
    now.player?.destroy();
    now.player = null;
  };

  return (
    <div ref={box} className="drawing" onPointerEnter={enter} onPointerMove={flick} onPointerLeave={leave}>
      <Stills id={id} alt="" small />
    </div>
  );
}

/** Every drawing at once, each a link to the studio. `close` hangs them closer on a phone, without their names. */
export function Wall({ current, close = false }) {
  return (
    <ul role="list" className={close ? 'wall wall--close' : 'wall'}>
      {Object.entries(DRAWINGS).map(([id, { name }]) => (
        <li key={id}>
          <Link href={`/studio/${id}`} aria-current={id === current ? 'page' : undefined}>
            <FlickBook id={id} />
            <span>{name}</span>
          </Link>
        </li>
      ))}
      <li className="wall__own">
        <p>
          The next one could be yours. <Link href="/tools">Change a drawing’s program</Link> and it redraws as you type.
        </p>
      </li>
    </ul>
  );
}
