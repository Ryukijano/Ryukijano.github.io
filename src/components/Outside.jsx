import { useEffect, useRef, useState } from 'react';
import { met } from '../lib/met';
import { hush } from '../lib/music';
import { setMotion, useChoice, useMotion } from '../lib/motion';
import { PUSH, follow } from '../lib/wheel';
import Bar from './Bar';

/** A card stands this long, in milliseconds, before anything on it starts. */
const REST = 400;
/** A film longer than this, in seconds, waits to be asked. */
const SHORT = 300;
/** A finger this long, in milliseconds, behind a film that started by itself was on its way to Play. */
const LATE = 500;
/** YouTube has this long, in milliseconds, to answer before the card says that it hasn’t. */
const PATIENCE = 12000;
/** A page that moves this soon, in milliseconds, after the reader last did something was moved by it. */
const HEARD = 700;
/** And this long, in milliseconds, after a push the browser would still put it back. */
const BACK = 600;
const PLAYER = 'https://www.youtube-nocookie.com';

/** The reader has played a film, and was told that short ones start by themselves after it. Stop takes it back, and so does loading the page again. */
let agreed = false;

const sparing = () => Boolean(navigator.connection?.saveData);
const AWAY = { target: '_blank', rel: 'noopener noreferrer' };

/** YouTube's own player, which is there only while it plays. */
function Player({ film, start, wide, title, by, tell, calm }) {
  const frame = useRef(null);
  const told = useRef(tell);
  const src = `${PLAYER}/embed/${film}?${new URLSearchParams({
    autoplay: 1,
    mute: 1,
    playsinline: 1,
    rel: 0,
    enablejsapi: 1,
    origin: window.location.origin,
    ...(start ? { start } : null),
    ...(wide < 1 ? { loop: 1, playlist: film } : null),
  })}`;

  useEffect(() => {
    const player = frame.current;
    const call = setInterval(() => player.contentWindow?.postMessage('{"event":"listening","id":1,"channel":"widget"}', PLAYER), 400);
    const silent = setTimeout(() => told.current('silent'), PATIENCE);
    /** What the player has said about itself. It only ever says what is new. */
    const state = {};
    const onMessage = ({ origin, source, data }) => {
      if (origin !== PLAYER || source !== player.contentWindow) return;
      clearInterval(call);
      clearTimeout(silent);
      try {
        const { event, info } = JSON.parse(data);
        told.current(event === 'onError' ? (info === 101 || info === 150 ? 'shut' : 'gone') : null);
        // While it is heard, the feed's music isn't. 1 is playing and 3 is waiting for more of it.
        Object.assign(state, info);
        hush('film', state.muted === false && state.volume > 0 && [1, 3].includes(state.playerState));
      } catch {
        // Not for us.
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      clearInterval(call);
      clearTimeout(silent);
      window.removeEventListener('message', onMessage);
      hush('film', false);
    };
  }, []);

  useEffect(() => {
    const player = frame.current;
    const card = player.closest('.reel');
    const box = card.parentElement;
    let heard = -Infinity;
    let tabbed = -Infinity;
    let pushed = 0;
    const hear = (event) => {
      heard = Math.max(heard, event.timeStamp);
      if (event.key === 'Tab') tabbed = event.timeStamp;
    };
    // The player keeps the keys of whoever clicks on it, and the arrows would no longer turn the page.
    const onBlur = () =>
      setTimeout(() => {
        if (document.activeElement === player && !document.fullscreenElement && performance.now() - tabbed > HEARD) card.focus({ preventScroll: true });
      });
    // Over the whole screen there is no page to turn, and they are the player's.
    const onFull = () => (document.fullscreenElement === player ? player : card).focus({ preventScroll: true });
    // It doesn't tell us of a wheel turned over it either. The page moves, and that is how we
    // know. The feed hears of the push from here, once.
    const wheeled = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const onScroll = ({ timeStamp }) => {
      const off = box.scrollTop - card.offsetTop;
      if (!wheeled || timeStamp - heard < HEARD || Math.abs(off) < 24 || Math.abs(off) > box.clientHeight / 2) return;
      heard = timeStamp + HEARD;
      pushed = Math.sign(off);
      if (calm) {
        // The browser would put back a page that turns without gliding.
        box.style.scrollSnapType = 'none';
        setTimeout(() => (box.style.scrollSnapType = ''), BACK);
      }
      window.dispatchEvent(new WheelEvent('wheel', { deltaY: pushed * PUSH }));
    };
    const heeds = ['wheel', 'keydown', 'pointerdown', 'touchmove'];
    for (const name of heeds) window.addEventListener(name, hear, { capture: true, passive: true });
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFull);
    box.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      for (const name of heeds) window.removeEventListener(name, hear, { capture: true });
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFull);
      box.removeEventListener('scroll', onScroll);
      // With the player gone the page hears the rest of the push.
      if (pushed) follow(pushed);
    };
  }, [calm]);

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
  gone: 'It didn’t play here.',
  silent: 'YouTube hasn’t answered yet.',
  offline: 'You’re offline, so it won’t play.',
};

/** A film on YouTube: a still from it, and its player once the reader has asked. */
function Film({ find, here, near }) {
  const { film, still, title, seconds } = find;
  const moving = useMotion();
  const [on, setOn] = useState(false);
  const [trouble, setTrouble] = useState(null);
  const plays = on && here;
  const lost = trouble === 'shut' || trouble === 'gone';
  const easy = moving && !sparing();
  const there = `https://www.youtube.com/watch?v=${film}`;

  const latest = useRef(null);
  const began = useRef(-Infinity);
  useEffect(() => {
    latest.current = () => {
      if (!agreed || !easy || lost || seconds > SHORT) return;
      began.current = performance.now();
      setOn(true);
    };
  });
  useEffect(() => {
    if (!here) return undefined;
    const rest = setTimeout(() => latest.current(), REST);
    return () => {
      clearTimeout(rest);
      setOn(false);
      setTrouble((why) => (why === 'silent' ? null : why));
    };
  }, [here]);

  const press = ({ timeStamp }) => {
    if (plays && timeStamp - began.current < LATE) return;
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
              calm={!moving}
              tell={(why) => {
                setTrouble(why);
                if (why && why !== 'silent') setOn(false);
              }}
            />
          ) : null}
        </div>
      </div>
      <Words {...find} />
      <div className="reel__ask">
        {lost ? (
          <a className="btn" href={there} {...AWAY}>
            Watch on YouTube
          </a>
        ) : (
          <button type="button" className="btn" onClick={press} aria-label={`${plays ? 'Stop' : 'Play'}: ${title}`}>
            {plays ? 'Stop' : 'Play'}
          </button>
        )}
        <p role="status">
          {trouble ? (
            <>
              {SAID[trouble]}
              {trouble === 'silent' ? (
                <>
                  {' '}
                  <a href={there} {...AWAY}>
                    Watch it there
                  </a>
                </>
              ) : null}
            </>
          ) : plays ? (
            'It starts without sound. The player can turn it on.'
          ) : agreed ? (
            'It plays here, from YouTube.'
          ) : (
            <>
              This loads YouTube (
              <a href="https://www.youtube.com/t/terms" {...AWAY}>
                terms
              </a>
              ), which stores data on your device (
              <a href="https://policies.google.com/privacy" {...AWAY}>
                privacy
              </a>
              ).{easy ? ' After it, short ones start by themselves.' : ''}
            </>
          )}
        </p>
      </div>
    </>
  );
}

/** A short film from where its makers put it. It goes round from the moment its still shows. */
function Reel({ clip, start, span, plays, refuse }) {
  const film = useRef(null);
  const [lost, setLost] = useState(false);
  const play = useRef(null);
  useEffect(() => {
    // A phone that is saving power waits to be asked. Anything else, such as a card gone by, is no refusal.
    play.current = () => film.current.play().catch(({ name }) => name === 'NotAllowedError' && refuse());
  });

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
    const rest = setTimeout(() => play.current(), REST);
    return () => {
      clearTimeout(rest);
      video.pause();
    };
  }, [plays]);

  const round = ({ currentTarget: video }) => {
    if (!video.ended && video.currentTime < start + span) return;
    video.currentTime = start;
    if (plays) play.current();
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
export default function Outside({ find, at, here, near }) {
  const moving = useMotion();
  const asked = useChoice();
  const [refused, setRefused] = useState(false);
  const { id, by, title, wide, film } = find;
  const runs = moving && !refused && (asked || !sparing());
  useEffect(() => {
    if (here) met.add(id);
  }, [here, id]);

  const press = () => {
    setRefused(false);
    setMotion(!runs);
  };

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
      <Bar says="Someone else’s work">
        {film ? null : (
          <button type="button" onClick={press}>
            {runs ? 'Pause' : 'Play'}
          </button>
        )}
      </Bar>
      {film ? (
        <Film find={find} here={here} near={near} />
      ) : (
        <>
          <div className="reel__show">
            <div className="hung">{near ? <Reel {...find} plays={here && runs} refuse={() => setRefused(true)} /> : <span />}</div>
          </div>
          <Words {...find} />
        </>
      )}
    </article>
  );
}
