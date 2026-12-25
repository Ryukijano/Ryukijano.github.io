import { useEffect, useRef, useState } from 'react';
import { PLATE, PLATE_ASPECT } from '../data/plate';
import { audition, useMotion } from '../lib/motion';
import { beatAt, mark } from '../lib/useDrawing';
import Transport from './Transport';

const { build } = PLATE;
/** Longer than this for a frame, in milliseconds, and the still is better. */
const TOO_SLOW = 60;

/**
 * The Kanagawa plate, which makes itself once, the first time it is well on
 * screen, and then stays finished. After that it is the reader's to play or
 * drag. The picture is an ordinary <img>; the canvas over it is only there
 * once it has been built.
 */
export default function Plate() {
  const box = useRef(null);
  const still = useRef(null);
  const rail = useRef(null);
  const press = useRef(null);
  const now = useRef({ t: build.still, frame: 0, last: 0, slow: 0 });
  const [beat, setBeat] = useState(build.beats.length - 1);
  const [playing, setPlaying] = useState(false);
  const [able, setAble] = useState(true);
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
    const made = await createPress(canvas, still.current, PLATE.plan).catch(() => null);
    if (!made) setAble(false);
    if (!made || !box.current || press.current) {
      made?.destroy();
      canvas.remove();
      return press.current;
    }
    // A phone may take the context back. The finished picture is underneath.
    canvas.addEventListener('webglcontextlost', () => {
      canvas.remove();
      press.current = null;
      setPlaying(false);
    });
    press.current = made;
    made.draw(now.current.t);
    canvas.style.visibility = '';
    return made;
  };

  useEffect(() => {
    const clock = now.current;
    if (!playing) return undefined;
    let gone = false;
    const step = (time) => {
      const gap = time - (clock.last || time);
      clock.last = time;
      // Without a graphics card it would stutter, so it is left as it was.
      clock.slow = gap > TOO_SLOW ? clock.slow + 1 : 0;
      const t = clock.slow > 5 && clock.first ? build.seconds : clock.t + (clock.rate(clock.t) * Math.min(100, gap)) / 1000;
      show(Math.min(build.seconds, t));
      if (t >= build.seconds) setPlaying(false);
      else clock.frame = requestAnimationFrame(step);
    };
    ready().then((made) => {
      if (gone) return;
      if (!made) setPlaying(false);
      else clock.frame = requestAnimationFrame(step);
    });
    return () => {
      gone = true;
      cancelAnimationFrame(clock.frame);
      Object.assign(clock, { last: 0, slow: 0 });
    };
  }, [playing]);

  const play = async (next) => {
    now.current.first = false;
    if (next && !(await ready())) return;
    if (next && now.current.t >= build.seconds) show(0);
    setPlaying(next);
  };

  // Once, by itself, when most of it can be seen, and again from where it was if
  // the reader stopped every picture and then let them go on. Finished if they
  // leave before it is.
  const started = useRef(false);
  useEffect(() => {
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio > 0.6 && motion && !started.current) {
          started.current = true;
          ready().then((made) => {
            if (!made || !box.current) return;
            now.current.first = true;
            show(0);
            setPlaying(true);
          });
        } else if (entry.intersectionRatio > 0.6 && motion && now.current.first && now.current.t < build.seconds) {
          setPlaying(true);
        } else if (!entry.isIntersecting && now.current.first && now.current.t < build.seconds) {
          setPlaying(false);
          show(build.seconds);
        }
      },
      { threshold: [0, 0.65] },
    );
    seen.observe(box.current);
    return () => seen.disconnect();
  }, [motion]);

  // While it is the most visible picture on the page, the others hold still.
  useEffect(() => audition(box.current, () => {}), []);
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
            alt={PLATE.alt}
            width={PLATE.width}
            height={PLATE.height}
            loading="lazy"
            decoding="async"
          />
        </picture>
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
          ready().then((made) => made && show(t));
        }}
      />
      <figcaption className="caption">{PLATE.caption}</figcaption>
    </figure>
  );
}
