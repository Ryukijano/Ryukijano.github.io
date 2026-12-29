import { useEffect, useRef, useState } from 'react';
import { PLATE, PLATE_ASPECT } from '../data/plate';
import { audition, useMotion } from '../lib/motion';
import { beatAt, mark } from '../lib/useDrawing';
import Transport from './Transport';

const { build } = PLATE;

/**
 * The Kanagawa plate. Its sea rolls while it is one of the pictures that move,
 * and Play makes the picture from its first block, after which it rolls again.
 * The picture is an ordinary <img>. The film starts on the same frame, and the
 * canvas over it is only there once the reader has asked to see it made.
 */
export default function Plate() {
  const box = useRef(null);
  const still = useRef(null);
  const rail = useRef(null);
  const press = useRef(null);
  const film = useRef(null);
  const now = useRef({ t: build.still, frame: 0, last: 0 });
  const [beat, setBeat] = useState(build.beats.length - 1);
  const [playing, setPlaying] = useState(false);
  const [able, setAble] = useState(true);
  const [made, setMade] = useState(true);
  const [lead, setLead] = useState(false);
  const [refused, setRefused] = useState(false);
  const motion = useMotion();
  // The switch in the footer is about this one as well.
  const [before, setBefore] = useState(motion);
  if (before !== motion) {
    setBefore(motion);
    setPlaying(false);
  }

  const show = (t) => {
    now.current.t = t;
    press.current?.draw(t);
    mark(rail.current, t);
    setBeat(beatAt(build, t));
    setMade(t >= build.seconds);
  };

  /** The press, warmed up on the first call. Null where there is no WebGL2. */
  const ready = async () => {
    if (press.current) return press.current;
    const canvas = document.createElement('canvas');
    canvas.className = 'drawing__live';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.visibility = 'hidden';
    box.current.append(canvas);
    const [{ createPress }, { pace }] = await Promise.all([import('../lib/press'), import('../kinetic/pace')]);
    now.current.rate = pace(build);
    const working = await createPress(canvas, still.current, PLATE.plan).catch(() => null);
    if (!working) setAble(false);
    if (!working || !box.current || press.current) {
      working?.destroy();
      canvas.remove();
      return press.current;
    }
    // A phone may take the context back. The finished picture is underneath.
    canvas.addEventListener('webglcontextlost', () => {
      canvas.remove();
      press.current = null;
      setPlaying(false);
    });
    press.current = working;
    working.draw(now.current.t);
    canvas.style.visibility = '';
    return working;
  };

  useEffect(() => {
    const clock = now.current;
    if (!playing) return undefined;
    let gone = false;
    const step = (time) => {
      const gap = time - (clock.last || time);
      clock.last = time;
      const t = clock.t + (clock.rate(clock.t) * Math.min(100, gap)) / 1000;
      show(Math.min(build.seconds, t));
      if (t >= build.seconds) setPlaying(false);
      else clock.frame = requestAnimationFrame(step);
    };
    ready().then((working) => {
      if (gone) return;
      if (!working) setPlaying(false);
      else clock.frame = requestAnimationFrame(step);
    });
    return () => {
      gone = true;
      cancelAnimationFrame(clock.frame);
      clock.last = 0;
    };
  }, [playing]);

  const play = async (next) => {
    if (next && !(await ready())) return;
    if (next && now.current.t >= build.seconds) show(0);
    setPlaying(next);
  };

  useEffect(() => audition(box.current, setLead), []);
  // Left half made, it is whole and rolling again by the time they come back.
  useEffect(() => {
    if (lead || !motion || now.current.t >= build.seconds) return;
    setPlaying(false);
    show(build.seconds);
  }, [lead, motion]);

  // The film, whenever the picture is whole and it is among those that move.
  const rolls = made && motion && lead;
  useEffect(() => {
    if (!rolls) return undefined;
    let gone = false;
    import('../lib/reel').then(({ reel, roll }) => {
      if (gone) return;
      if (!film.current) {
        film.current = reel(PLATE.loop);
        film.current.className = 'ink__reel';
        box.current.append(film.current);
      }
      roll(film.current, () => setRefused(true));
    });
    return () => {
      gone = true;
      film.current?.pause();
    };
  }, [rolls]);

  // Out of the way while the picture is being made, and back at its first
  // frame, which is the finished picture.
  useEffect(() => {
    if (!film.current) return;
    film.current.hidden = !made;
    if (!made) film.current.currentTime = 0;
  }, [made]);

  useEffect(
    () => () => {
      press.current?.destroy();
      press.current = null;
    },
    [],
  );

  return (
    <figure className="story__plate">
      <div ref={box} className="drawing" style={{ aspectRatio: PLATE_ASPECT.join(' / ') }}>
        <picture>
          {PLATE.sources.map((source) => (
            <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={source.sizes} />
          ))}
          <img
            ref={still}
            src={PLATE.src}
            data-motion-src={PLATE.plan}
            data-loop={PLATE.loop}
            alt={PLATE.alt}
            width={PLATE.width}
            height={PLATE.height}
            loading="lazy"
            decoding="async"
          />
        </picture>
        {refused && motion && made ? <img className="ink__reel" src={`${PLATE.loop}-small.webp`} alt="" /> : null}
      </div>
      <Transport
        rail={rail}
        name="the Kanagawa plate"
        scene={build}
        beat={beat}
        playing={playing}
        disabled={!able}
        onPlay={play}
        onSeek={(t) => {
          play(false);
          now.current.t = t;
          // They may have gone on before the press was warm.
          ready().then((working) => working && show(now.current.t));
        }}
      />
      <figcaption className="caption">{PLATE.caption}</figcaption>
    </figure>
  );
}
