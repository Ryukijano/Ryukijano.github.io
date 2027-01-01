import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { fetchScene } from '../kinetic';
import Bar from '../components/Bar';
import Drawing from '../components/Drawing';
import Driver from '../components/Driver';
import Factor from '../components/Factor';
import Lamp from '../components/Lamp';
import Memory from '../components/Memory';
import Optic from '../components/Optic';
import Plate from '../components/Plate';
import Portrait from '../components/Portrait';
import Rates from '../components/Rates';
import SiteNav from '../components/SiteNav';
import { SurfaceCode } from '../components/SurfaceCode';
import { Burgers, Tour } from '../components/Toys';
import { ACADEMIC_PROFILES } from '../data/bio';
import { drawing } from '../data/drawings';
import { OPTICS, opticSrc } from '../data/optics';
import { findProject, projectFigures } from '../data/portfolio';
import { PRINTS, maskSrc, printSrc, smallSrc } from '../data/prints';
import { ENDS, RESTS } from '../data/rests';
import Link from '../lib/Link';
import { cropShare } from '../lib/ink';
import { lap } from '../lib/lap';
import { audition, setMotion, useMotion } from '../lib/motion';
import { setMusic, turned } from '../lib/music';
import { normalizePath } from '../lib/navigation';
import { passing } from '../lib/passing';
import { reel, roll } from '../lib/reel';
import { wheel } from '../lib/wheel';

/** With nothing flipped yet, so that three in a row is all it takes. */
const Board = () => <SurfaceCode start={[]} />;
const Wave = () => <Plate whole />;
const SHOWS = { portrait: Portrait, plate: Wave, surface: Board, burgers: Burgers, tour: Tour, rates: Rates, memory: Memory, driver: Driver, factor: Factor };

/** These wait for the reader, so on a phone there is nothing on them to pause. */
const STILL = ['portrait', 'surface', 'tour', 'factor'];

/** A finished drawing stands this long, in milliseconds, before it is wiped and drawn again. Most people read first. */
const HOLD = 4000;

/** Another time round is laid down when this few cards are left. */
const AHEAD = 12;

/** A print over the whole card. Its film is fetched a card ahead, so that it moves as it arrives. */
function Reel({ id, alt, near }) {
  const host = useRef(null);
  const [refused, setRefused] = useState(false);
  const moving = useMotion() && near;
  const { w, h, focus, whole } = PRINTS[id];
  const objectPosition = `50% ${whole ? 50 : cropShare(focus) * 100}%`;

  useEffect(() => {
    if (!moving) return undefined;
    const film = reel(id);
    film.className = 'ink__reel';
    film.style.objectPosition = objectPosition;
    host.current.append(film);
    const leave = audition(host.current, (seen) => (seen ? roll(film, () => film.isConnected && setRefused(true)) : film.pause()));
    return () => {
      leave();
      film.remove();
      // Lets go of what it had fetched. A phone allows a page only so many films.
      film.replaceChildren();
      film.load();
    };
  }, [id, moving, objectPosition]);

  return (
    <div ref={host} className="reel__sheet">
      <img
        className="ink__still"
        src={printSrc(id)}
        data-motion-src={maskSrc(id)}
        alt={alt ?? PRINTS[id].alt ?? ''}
        width={w}
        height={h}
        style={{ objectPosition }}
        loading={near ? 'eager' : 'lazy'}
        decoding="async"
      />
      {refused && moving ? <img className="ink__reel" src={smallSrc(id)} alt="" style={{ objectPosition }} /> : null}
    </div>
  );
}

function Clip({ figure: { src, poster, alt, width, height }, near }) {
  const playing = useMotion() && near;
  const style = width < 300 ? { imageRendering: 'pixelated' } : undefined;
  return (
    <div className="reel__sheet">
      <img className="ink__still" src={poster} data-motion-src={src} alt={alt} width={width} height={height} loading={near ? 'eager' : 'lazy'} style={style} />
      {/* Nothing of a loop is painted until all of it is here, so it is laid over its still. */}
      {playing ? <img className="ink__reel" src={src} alt="" style={style} /> : null}
    </div>
  );
}

/** What a card shows, and the line that says what it may claim. */
function look(card, near, first) {
  if (card.print) return [<Reel key="look" id={card.print} alt={RESTS[card.id]} near={near} />];
  if (card.drawing) {
    const figure = drawing(card.drawing);
    return [<Drawing key="look" figure={figure} controls hold={HOLD} />, figure.scope];
  }
  if (card.clip !== undefined) {
    const figure = card.clip.src ? card.clip : projectFigures(findProject(card.id))[card.clip];
    return [<Clip key="look" figure={figure} near={near} />, figure.scope];
  }
  if (card.optic) {
    const { alt, scope } = OPTICS[card.optic];
    // Only the ones at hand hold a graphics context.
    return [near ? <Optic key="look" id={card.optic} /> : <img key="look" src={opticSrc(card.optic)} alt={alt} width={1600} height={900} loading="lazy" />, scope];
  }
  const Show = SHOWS[card.show];
  return [near || first ? <Show key="look" near={near} /> : null];
}

/** How far that is, in whole metres. A pixel is smaller on a phone. */
const metres = (pixels) => Math.max(1, Math.round((pixels / (matchMedia('(pointer: coarse)').matches ? 155 : 96)) * 0.0254));

const ending = (round) => ENDS[Math.min(round, ENDS.length - 1)];

function End({ round, far, open }) {
  const { title, line, reach, mixed } = ending(round);
  return (
    <>
      <h2 className="reel__title">{title}</h2>
      <p>
        {far ? `From the top, that’s about ${far} metres. ` : ''}
        {(open && mixed) || line}
        {reach ? (
          <>
            {' '}
            <a href={`mailto:${ACADEMIC_PROFILES.email}`}>write to me</a>.
          </>
        ) : null}
      </p>
    </>
  );
}

const Card = memo(function Card({ card, at, of, all, round, near, far, open }) {
  const moving = useMotion();
  const { id, print, clip, title, line, to, end, show, drawing: scene } = card;
  const [picture, scope] = look(card, near, !round);
  // Something recorded, and a picture whose sides are never cut, stand whole on black.
  const whole = clip !== undefined || PRINTS[print]?.whole;
  const over = print && !whole;
  const out = to?.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : null;

  // A drawing's program, so that its steps are there when it is.
  useEffect(() => {
    if (near && scene) Promise.all([fetchScene(scene), import('../kinetic/player')]).catch(() => {});
  }, [near, scene]);

  return (
    <article
      className={['reel', over && 'reel--over', whole && 'reel--whole', STILL.includes(show) && 'reel--still'].filter(Boolean).join(' ')}
      data-card={id}
      aria-label={end ? ending(round).title : (title ?? RESTS[id])}
      aria-posinset={at}
      aria-setsize={-1}
      tabIndex={-1}
    >
      <Bar says={`${of} / ${all}`}>
        <button type="button" onClick={() => setMotion(!moving)}>
          {moving ? 'Pause' : 'Play'}
        </button>
      </Bar>
      {over ? picture : <div className="reel__show">{picture}</div>}
      {end || title ? (
        <div className="reel__words">
          {end ? (
            <End round={round} far={far} open={open} />
          ) : (
            <>
              <h2 className="reel__title">
                {to ? (
                  <Link href={to} {...out}>
                    {title}
                  </Link>
                ) : (
                  title
                )}
              </h2>
              <p>{line}</p>
              {scope ? <p className="reel__scope">{scope}</p> : null}
            </>
          )}
        </div>
      ) : null}
    </article>
  );
});

const Arrow = ({ down = false }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d={down ? 'M3 5.5l5 5 5-5' : 'M3 10.5l5-5 5 5'} />
  </svg>
);

export default function FeedPage() {
  const scroller = useRef(null);
  /** The card in view, and the one asked for by key or button while the page is on its way there. */
  const place = useRef(0);
  const aim = useRef(null);
  const moving = useMotion();
  const [rounds, setRounds] = useState(1);
  const [now, setNow] = useState(0);
  const [tall, setTall] = useState(0);
  /** Other people's work, from where the reader was when the list of it came. */
  const [doors, setDoors] = useState(null);

  const cards = useMemo(() => {
    const laps = Array.from({ length: rounds }, (_, round) => lap(round).map((card, k, all) => ({ card, round, of: k + 1, all: all.length })));
    return doors ? doors.weave(laps, doors) : laps.flat();
  }, [rounds, doors]);
  const last = cards.length - 1;
  const { Outside } = doors ?? {};

  // Opens on the card the address names, which is also where Back returns to, unless
  // the reader has gone on without waiting for this script.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('at');
    const at = lap(0).findIndex(({ id }) => id === asked);
    const box = scroller.current;
    if (box.scrollTop) box.dispatchEvent(new Event('scroll'));
    else if (at > 0) box.scrollTop = at * box.clientHeight;
    const sizes = new ResizeObserver(() => setTall(box.clientHeight));
    sizes.observe(box);
    return () => sizes.disconnect();
  }, []);

  // Somebody else's goes by the address of the owner's card before it.
  const { card: here, find: out } = cards[now];
  const settled = useRef(false);
  useEffect(() => {
    // The address is still the one the reader came by.
    if (!settled.current) {
      settled.current = true;
      return;
    }
    // A link has been followed and its page is on the way: the address is that page's now.
    if (normalizePath(window.location.pathname) !== '/doomscroll') return;
    try {
      window.history.replaceState(window.history.state, '', now ? `/doomscroll?at=${here.id}` : '/doomscroll');
    } catch {
      // Safari allows a hundred of these in half a minute, and some people are fast.
    }
  }, [now, here.id]);

  // A slider on a card that has gone by would go on taking the keys.
  useEffect(() => {
    turned(now);
    const [held, box] = [document.activeElement, scroller.current];
    if ((aim.current ?? now) !== now || held === box || !box.contains(held) || box.children[now].contains(held)) return;
    box.children[now].focus({ preventScroll: true });
  }, [now]);

  // Laid in below the reader, and only while the page stands still.
  const wait = useRef(null);
  const rest = useRef(0);
  const settle = () => {
    aim.current = null;
    const box = scroller.current;
    if (!wait.current || !box) return;
    setDoors({ ...wait.current, from: Math.round(box.scrollTop / box.clientHeight) || 0 });
    wait.current = null;
  };
  useEffect(() => {
    import('../lib/doors')
      .then(async ({ finds, weave, Outside }) => {
        const list = await finds();
        if (!list.length) return;
        wait.current = { list, weave, Outside, day: Math.floor(Date.now() / 864e5) };
        if (!rest.current) settle();
      })
      // Without it the feed is the owner's alone.
      .catch(() => {});
  }, []);
  const onScroll = () => {
    const { scrollTop, clientHeight } = scroller.current;
    if (!clientHeight) return;
    const at = Math.min(last, Math.round(scrollTop / clientHeight));
    setNow((place.current = at));
    clearTimeout(rest.current);
    rest.current = setTimeout(() => {
      rest.current = 0;
      settle();
      // Only at rest: more cards laid down on the way would send the page back to where it set off.
      if (at > last - AHEAD) setRounds((n) => n + 1);
    }, 250);
  };

  const go = (step) => {
    const box = scroller.current;
    // Zoomed in on so far that the words don't fit, a card is read to its end first.
    const card = box.children[place.current];
    if (getComputedStyle(card).overflowY === 'auto' && (step > 0 ? card.scrollTop + card.clientHeight < card.scrollHeight - 1 : card.scrollTop > 0)) {
      card.scrollBy({ top: step * 0.8 * card.clientHeight });
      return card;
    }
    // Counted on the page: another time round may have been laid down since this was made.
    const to = Math.min(box.children.length - 1, Math.max(0, (aim.current ?? place.current) + step));
    aim.current = to === place.current ? null : to;
    box.scrollTo({ top: to * box.clientHeight, behavior: moving ? 'smooth' : 'auto' });
    return box.children[to];
  };

  const latest = useRef(go);
  useEffect(() => {
    latest.current = go;
  });
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Tab' && !event.shiftKey) {
        // Out of the header it would come to the first card, however far the reader has got.
        const steps = scroller.current.previousElementSibling;
        const before = steps.offsetHeight ? steps.lastElementChild : scroller.current.parentElement;
        if (event.target === before || (!steps.offsetHeight && event.target.matches('.site-nav__theme'))) scroller.current.children[place.current].focus({ preventScroll: true });
        return;
      }
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.target.closest('input, select, textarea')) return;
      const step = { ArrowDown: 1, PageDown: 1, j: 1, ' ': event.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1, k: -1 }[event.key];
      if (!step || (event.key === ' ' && event.target.closest('a, button, [role="switch"]'))) return;
      event.preventDefault();
      // The reader's place moves with the page, for Tab and for a screen reader.
      latest.current(step)?.focus({ preventScroll: true });
    };
    const onWheel = wheel((step) => latest.current(step));
    const leave = passing(scroller.current);
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      leave();
      setMusic(false);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  return (
    <div className="feed">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route feed__stage">
        <h1 className="feed__name">Doomscroll</h1>
        <div className="feed__frame" data-out={out ? '' : undefined}>
          <Lamp kind="room" print={here.print} />
        </div>
        {/* Before the cards, which have no end to come after. */}
        <div className="feed__steps">
          <button
            type="button"
            aria-label="Previous"
            disabled={!now}
            onClick={() => {
              const card = go(-1);
              // It goes from under the reader's finger on the first card.
              if (place.current < 2) card.focus({ preventScroll: true });
            }}
          >
            <Arrow />
          </button>
          <button type="button" aria-label="Next" onClick={() => go(1)}>
            <Arrow down />
          </button>
        </div>
        <div ref={scroller} className="feed__scroll" role="feed" aria-label="Doomscroll" onScroll={onScroll} onTouchStart={() => (aim.current = null)}>
          {cards.map(({ card, round, of, all, find }, k) => {
            const near = Math.abs(k - now) < 2;
            if (find) return <Outside key={find.id} find={find} at={k + 1} here={k === now} near={near} />;
            return (
              <Card key={`${round}-${card.id}`} card={card} at={k + 1} of={of} all={all} round={round} near={near} far={card.end && tall ? metres((k + 1) * tall) : 0} open={Boolean(doors)} />
            );
          })}
        </div>
      </main>
    </div>
  );
}
