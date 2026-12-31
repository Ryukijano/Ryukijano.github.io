import { useEffect, useRef, useState } from 'react';
import { PLATE, PLATE_ASPECT } from '../data/plate';
import { audition, useMotion } from '../lib/motion';
import { beatAt, mark } from '../lib/useDrawing';
import Transport from './Transport';

const { build } = PLATE;

/** Whether it has been made in front of this reader, right through or as far as they let it. */
let seen = false;

/**
 * The Kanagawa plate. The first time it is seen it is made, block by block, and
 * then its sea rolls. After that it only rolls, and Play makes it again.
 * The picture is an ordinary <img>. The making ends on it, pixel for pixel, and
 * the film of the sea starts on it, so one runs into the other. With `whole` it is
 * never made unasked, for a place where nobody stays long enough to see it done.
 */
export default function Plate({ whole = false }) {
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
  const ready = () => {
    now.current.press ??= (async () => {
      const canvas = document.createElement('canvas');
      canvas.className = 'drawing__live';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.visibility = 'hidden';
      box.current.append(canvas);
      const [{ createPress }, { pace }] = await Promise.all([import('../lib/press'), import('../kinetic/pace')]);
      now.current.rate = pace(build);
      const working = await createPress(canvas, still.current, PLATE.plan).catch(() => null);
      if (!working) setAble(false);
      if (!working || !box.current) {
        working?.destroy();
        canvas.remove();
        return null;
      }
      // A phone may take the context back. The finished picture is underneath.
      canvas.addEventListener('webglcontextlost', () => {
        canvas.remove();
        press.current = null;
        now.current.press = null;
        now.current.t = build.seconds;
        setMade(true);
        setPlaying(false);
      });
      press.current = working;
      working.draw(now.current.t);
      canvas.style.visibility = '';
      return working;
    })();
    return now.current.press;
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
      if (t >= build.seconds) {
        seen = true;
        setPlaying(false);
      } else clock.frame = requestAnimationFrame(step);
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

  /** From where it is, or from bare paper, which comes up over the finished picture. */
  const go = (working) => {
    if (working && now.current.t >= build.seconds) {
      now.current.t = 0;
      working.draw(0);
      box.current.querySelector('canvas').animate({ opacity: [0, 1] }, 600);
    }
    setMade(!working);
    setPlaying(!!working);
  };
  const play = async (next) => {
    seen = true;
    if (next) go(await ready());
    else setPlaying(false);
  };

  useEffect(() => audition(box.current, setLead), []);
  // Its first showing. The paper is laid a screen ahead, where nobody is looking.
  useEffect(() => {
    if (seen || whole || !motion) return undefined;
    const ahead = new IntersectionObserver(
      async ([{ isIntersecting }]) => {
        if (!isIntersecting) return;
        ahead.disconnect();
        const working = await ready();
        const { top, bottom } = box.current?.getBoundingClientRect() ?? {};
        if (working && !seen && (top > innerHeight || bottom < 0)) show(0);
      },
      { rootMargin: '100% 0px' },
    );
    ahead.observe(box.current);
    return () => ahead.disconnect();
  }, [motion, whole]);
  useEffect(() => {
    if (seen || whole || !lead || !motion) return undefined;
    let gone = false;
    setMade(false);
    // They may have taken hold of it meanwhile.
    ready().then((working) => gone || (seen && working) || go(working));
    return () => {
      gone = true;
    };
  }, [lead, motion, whole]);
  // Left half made, it is whole and rolling again by the time they come back.
  useEffect(() => {
    if (lead || !motion || now.current.t >= build.seconds) return;
    // The next frame is already asked for, and would take this for the end.
    cancelAnimationFrame(now.current.frame);
    setPlaying(false);
    show(build.seconds);
  }, [lead, motion]);

  // The film, fetched while the picture is being made and started once it is whole.
  const moves = motion && lead;
  useEffect(() => {
    if (!moves) return undefined;
    let gone = false;
    import('../lib/reel').then(({ reel, roll }) => {
      if (gone) return;
      if (!film.current) {
        film.current = reel(PLATE.loop);
        film.current.className = 'ink__reel';
        film.current.hidden = !made;
        box.current.append(film.current);
      }
      if (made) roll(film.current, () => setRefused(true), true);
    });
    return () => {
      gone = true;
      film.current?.pause();
    };
  }, [moves, made]);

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
