import { useEffect, useRef, useState } from 'react';
import { setMotion, useMotion } from '../lib/motion';

/** A card stands this long, in milliseconds, before anything on it starts. */
const REST = 400;
/** A film longer than this, in seconds, waits to be asked. */
const SHORT = 300;
/** YouTube has this long, in milliseconds, to answer. */
const PATIENCE = 12000;
/** A page that moves this soon, in milliseconds, after the reader last did something was moved by it. */
const HEARD = 700;
/** And this long, in milliseconds, the browser takes to put it back. */
const BACK = 300;
const PLAYER = 'https://www.youtube-nocookie.com';

/** The reader has played a film, and was told that the next ones start by themselves. Stop takes it back, and so does leaving. */
let agreed = false;

const sparing = () => Boolean(navigator.connection?.saveData);
const AWAY = { target: '_blank', rel: 'noopener noreferrer' };

/** YouTube's own player, which is there only while it plays. */
function Player({ film, wide, title, by, step, fail, calm }) {
  const frame = useRef(null);
  const failed = useRef(fail);
  const src = `${PLAYER}/embed/${film}?${new URLSearchParams({
    autoplay: 1,
    mute: 1,
    playsinline: 1,
    rel: 0,
    enablejsapi: 1,
    origin: window.location.origin,
    ...(wide < 1 ? { loop: 1, playlist: film } : null),
  })}`;

  useEffect(() => {
    const player = frame.current;
    const call = setInterval(() => player.contentWindow?.postMessage('{"event":"listening","id":1,"channel":"widget"}', PLAYER), 400);
    const silent = setTimeout(() => failed.current('silent'), PATIENCE);
    const onMessage = ({ origin, source, data }) => {
      if (origin !== PLAYER || source !== player.contentWindow) return;
      clearInterval(call);
      clearTimeout(silent);
      try {
        const { event, info } = JSON.parse(data);
        if (event === 'onError') failed.current(info === 101 || info === 150 ? 'shut' : 'silent');
      } catch {
        // Not for us.
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      clearInterval(call);
      clearTimeout(silent);
      window.removeEventListener('message', onMessage);
    };
  }, []);

  useEffect(() => {
    const player = frame.current;
    const card = player.closest('.reel');
    const box = card.parentElement;
    let heard = -Infinity;
    let tabbed = -Infinity;
    let turn = 0;
    const hear = (event) => {
      heard = event.timeStamp;
      if (event.key === 'Tab') tabbed = event.timeStamp;
    };
    // The player keeps the keys of whoever clicks on it, and the arrows would no longer turn the page.
    const onBlur = () =>
      setTimeout(() => {
        if (document.activeElement === player && performance.now() - tabbed > HEARD) card.focus({ preventScroll: true });
      });
    // It doesn't tell us of a wheel turned over it either. The page moves, and that is how we know.
    const wheeled = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const onScroll = ({ timeStamp }) => {
      const off = box.scrollTop - card.offsetTop;
      if (!wheeled || timeStamp - heard < HEARD || Math.abs(off) < 24 || Math.abs(off) > box.clientHeight / 2) return;
      heard = timeStamp;
      // A page that turns without gliding would be put back from where it has gone.
      turn = setTimeout(() => step.current(Math.sign(off)), calm ? BACK : 0);
    };
    const heeds = ['wheel', 'keydown', 'pointerdown', 'touchmove'];
    for (const name of heeds) window.addEventListener(name, hear, { capture: true, passive: true });
    window.addEventListener('blur', onBlur);
    box.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(turn);
      for (const name of heeds) window.removeEventListener(name, hear, { capture: true });
      window.removeEventListener('blur', onBlur);
      box.removeEventListener('scroll', onScroll);
    };
  }, [step, calm]);

  return (
    <iframe
      ref={frame}
      src={src}
      title={`${title}, by ${by} (YouTube player)`}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      // Without the site's address YouTube plays nothing.
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}

const SAID = {
  shut: 'It can’t be played outside YouTube.',
  silent: 'YouTube didn’t answer here.',
  offline: 'You’re offline, so it won’t play.',
};

/** A film on YouTube: a still from it, and its player once the reader has asked. */
function Film({ find, here, near, step }) {
  const { film, still, title, seconds } = find;
  const moving = useMotion();
  const [on, setOn] = useState(false);
  const [trouble, setTrouble] = useState(null);
  const plays = on && here;
  const lost = trouble && trouble !== 'offline';

  const latest = useRef(null);
  useEffect(() => {
    latest.current = () => agreed && moving && !lost && seconds <= SHORT && !sparing() && setOn(true);
  });
  useEffect(() => {
    if (!here) return undefined;
    const rest = setTimeout(() => latest.current(), REST);
    return () => {
      clearTimeout(rest);
      setOn(false);
    };
  }, [here]);

  const press = () => {
    agreed = !plays;
    setTrouble(navigator.onLine ? null : 'offline');
    setOn(!plays && navigator.onLine);
  };

  return (
    <>
      <div className="reel__show">
        <div className="hung">
          <img src={still} alt="A still from the video." loading={near ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" />
          {plays ? (
            <Player
              {...find}
              step={step}
              calm={!moving}
              fail={(why) => {
                setTrouble(why);
                setOn(false);
              }}
            />
          ) : null}
        </div>
      </div>
      <Words {...find} />
      <div className="reel__ask">
        {lost ? (
          <a className="btn" href={`https://www.youtube.com/watch?v=${film}`} {...AWAY}>
            Watch on YouTube
          </a>
        ) : (
          <button type="button" className="btn" onClick={press} aria-label={`${plays ? 'Stop' : 'Play'}: ${title}`}>
            {plays ? 'Stop' : 'Play'}
          </button>
        )}
        <p>
          {trouble ? (
            SAID[trouble]
          ) : plays ? (
            'It starts without sound. The player can turn it on.'
          ) : agreed ? (
            'It plays here, from YouTube.'
          ) : (
            <>
              This loads{' '}
              <a href="https://www.youtube.com/t/terms" {...AWAY}>
                YouTube
              </a>
              , which{' '}
              <a href="https://policies.google.com/privacy" {...AWAY}>
                stores data on your device
              </a>
              . The next ones start by themselves.
            </>
          )}
        </p>
      </div>
    </>
  );
}

/** A short film from where its makers put it. It goes round from the moment its still shows. */
function Reel({ clip, start, span, here }) {
  const film = useRef(null);
  const moving = useMotion();
  const [lost, setLost] = useState(false);
  const plays = here && moving && !sparing();

  useEffect(() => {
    const video = film.current;
    return () => {
      // Lets go of what it had fetched.
      video.removeAttribute('src');
      video.load();
    };
  }, []);

  useEffect(() => {
    const video = film.current;
    if (!plays) return undefined;
    const rest = setTimeout(() => video.play().catch(() => {}), REST);
    return () => {
      clearTimeout(rest);
      video.pause();
    };
  }, [plays]);

  const round = ({ currentTarget: video }) => {
    if (!video.ended && video.currentTime < start + span) return;
    video.currentTime = start;
    if (plays) video.play().catch(() => {});
  };

  return (
    <>
      <video
        ref={film}
        src={`${clip}#t=${start || 0.01}`}
        aria-label="A clip of the work, without sound."
        muted
        playsInline
        disableRemotePlayback
        preload="metadata"
        onTimeUpdate={round}
        onEnded={round}
        onError={() => setLost(true)}
      />
      {lost ? <p className="caption">The clip didn’t load here.</p> : null}
    </>
  );
}

const Words = ({ by, title, to, facts }) => (
  <div className="reel__words">
    <h2 className="reel__title">{by}</h2>
    <p className="reel__work">
      <a href={to} {...AWAY}>
        {title}
      </a>
    </p>
    {/* “2-minute” stays in one piece. */}
    <p className="reel__scope">{facts.replace(/-/g, '-\u2060')}</p>
  </div>
);

/**
 * Somebody else's work. It says so where the owner's cards count themselves, and the
 * name comes first, where the owner's have the title.
 */
export default function Outside({ find, at, here, near, step }) {
  const moving = useMotion();
  const { id, by, title, wide, film } = find;
  return (
    <article
      className={`reel reel--out${wide > 1 ? ' reel--wide' : ''}`}
      style={{ '--wide': wide }}
      data-card={id}
      aria-label={`Someone else’s work: ${title}, by ${by}`}
      aria-posinset={at}
      aria-setsize={-1}
      tabIndex={-1}
    >
      <p className="reel__bar">
        <span>Someone else’s work</span>
        {film ? null : (
          <button type="button" onClick={() => setMotion(!moving)}>
            {moving ? 'Pause' : 'Play'}
          </button>
        )}
      </p>
      {film ? (
        <Film find={find} here={here} near={near} step={step} />
      ) : (
        <>
          <div className="reel__show">
            <div className="hung">{near ? <Reel {...find} here={here} /> : <span />}</div>
          </div>
          <Words {...find} />
        </>
      )}
    </article>
  );
}
