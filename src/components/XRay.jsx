import { useEffect, useRef, useState } from 'react';
import { XRAY, xraySrc } from '../xray/words';
import { audition, useMotion, useTheme } from '../lib/motion';
import { drawStrip, kept } from '../xray/strip';
import '../xray/xray.css';

/** Pixels a finger goes sideways before it means the lens and not the page, and how long it rests to mean the same. */
const SLACK = 6;
const REST = 350;
/** How long a mouse may be off the picture, to read what is under it, before the lens goes back. */
const AWAY = 1200;

/**
 * The robot, its lens, and the three things Xraybot keeps of every step, for this robot. The stills are ordinary
 * pictures taken from the same program, so the robot is there before the script and without it. What is measured
 * goes straight into the page with every picture drawn, past React.
 */
export default function XRay() {
  const box = useRef(null);
  const caption = useRef(null);
  const out = useRef({});
  const live = useRef({ figure: null, lead: false, wish: null, held: null });
  const motion = useMotion();
  const theme = useTheme();
  const [ask, setAsk] = useState(null);
  // Someone who prefers stillness gets the canvas when they move the lens, and it holds.
  const [asked, setAsked] = useState(false);
  const [dead, setDead] = useState(false);

  useEffect(() => {
    live.current.motion = motion;
    if (motion) live.current.figure?.run(live.current.lead);
    else live.current.figure?.hold();
  }, [motion]);

  useEffect(() => {
    const own = live.current;
    own.theme = theme;
    const css = getComputedStyle(document.documentElement);
    const [ink, muted, accent, rule, face] = ['color-ink', 'color-ink-muted', 'color-seal-bright', 'color-rule', 'font-sans'].map((name) => css.getPropertyValue(`--${name}`));
    own.inks = { ink, muted, accent, rule, face };
    own.figure?.dress(theme === 'dark');
    // Until the robot comes the strip shows what came with the page, at whatever size it has.
    const { strip } = out.current;
    if (!strip) return undefined;
    const size = new ResizeObserver(() => own.figure || drawStrip(strip, kept(XRAY.start), own.inks));
    size.observe(strip);
    return () => size.disconnect();
  }, [theme]);

  const needed = (motion || asked) && !dead;
  // Whoever had just pressed a button that is now gone goes on reading from here.
  useEffect(() => {
    if (dead && live.current.pressed && document.activeElement === document.body) caption.current.focus({ preventScroll: true });
  }, [dead]);

  useEffect(() => {
    if (!needed) return undefined;
    const own = live.current;
    const host = box.current;
    let gone = false;
    let starting = false;

    async function start() {
      starting = true;
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      let figure = null;
      try {
        const { create } = await import('../xray/figure');
        if (gone) return;
        host.append(canvas);
        figure = create(canvas, {
          dark: own.theme === 'dark',
          onReading(reading) {
            if (gone || !out.current.strip) return; // React has taken the page down, and this has yet to hear of it.
            write(out.current, reading, Boolean(own.wish));
            drawStrip(out.current.strip, reading, own.inks);
          },
        });
      } catch {
        figure = null; // The graphics card is not up to it, or a script did not come.
      }
      if (!figure) {
        canvas.remove();
        if (!gone) setDead(true);
        return;
      }
      // A phone may take the context back in the background. The still is underneath.
      canvas.addEventListener('webglcontextlost', () => {
        if (gone) return;
        figure.destroy();
        canvas.remove();
        own.figure = null;
        setTimeout(() => {
          if (gone) return;
          starting = false;
          if (own.lead || own.wish) start();
        }, 1000);
      });
      own.figure = figure;
      setAsked(true); // From now on motion only stops and starts it.
      figure.draw();
      canvas.className = 'is-drawn';
      figure.run(own.motion && own.lead);
      own.wish?.(figure);
      tour();
    }
    /** Once, when the whole of it is there to be seen and nobody has touched it. */
    function tour() {
      if (!own.whole || own.wish || own.toured || !own.figure || !own.motion || !own.lead) return;
      own.toured = true;
      own.figure.tour();
    }

    own.start = () => starting || start();
    const leave = audition(host, (lead) => {
      own.lead = lead;
      if (own.figure) own.figure.run(own.motion && lead);
      else if (lead || own.wish) own.start();
    });
    const resize = new ResizeObserver(() => own.figure?.draw());
    resize.observe(host);
    const whole = new IntersectionObserver(([entry]) => {
      own.whole = entry.isIntersecting;
      tour();
    }, { threshold: 0.9 });
    whole.observe(host);
    // Once a finger has the lens, the page stays where it is.
    const hold = (event) => own.held?.taken && event.cancelable && event.preventDefault();
    host.addEventListener('touchmove', hold, { passive: false });
    return () => {
      gone = true;
      own.start = null;
      leave();
      resize.disconnect();
      whole.disconnect();
      clearTimeout(own.away);
      clearTimeout(own.held?.timer);
      own.held = null;
      host.removeEventListener('touchmove', hold);
      own.figure?.destroy();
      own.figure = null;
      host.querySelectorAll('canvas').forEach((canvas) => canvas.remove());
    };
  }, [needed]);

  /** Done now if the robot is there, and when it comes if it isn't yet. */
  const want = (wish) => {
    clearTimeout(live.current.away);
    live.current.wish = wish;
    setAsked(true);
    if (live.current.figure) wish(live.current.figure);
    else live.current.start?.();
  };
  const point = ({ clientX, clientY }, finger = false) => {
    const { left, top } = box.current.getBoundingClientRect();
    setAsk(null);
    live.current.pressed = false;
    want((figure) => figure.point(clientX - left, clientY - top, finger));
  };
  const look = (name) => {
    const next = name === ask ? null : name;
    setAsk(next);
    live.current.pressed = true;
    want((figure) => (next ? figure.look(next) : figure.leave()));
  };

  const take = (event) => {
    const { held } = live.current;
    held.taken = true;
    clearTimeout(held.timer);
    point(event, true);
  };
  const handlers = {
    onPointerDown(event) {
      const own = live.current;
      if (event.pointerType !== 'touch') return;
      if (own.held) {
        // Two fingers mean to enlarge the page.
        clearTimeout(own.held.timer);
        own.held = null;
        return;
      }
      const at = { clientX: event.clientX, clientY: event.clientY };
      own.held = { id: event.pointerId, ...at, taken: false, timer: setTimeout(() => take(at), REST) };
    },
    onPointerMove(event) {
      if (event.pointerType !== 'touch') {
        live.current.over = true;
        point(event);
        return;
      }
      const { held } = live.current;
      if (held?.id !== event.pointerId) return;
      if (held.taken) {
        point(event, true);
        return;
      }
      const [across, along] = [Math.abs(event.clientX - held.clientX), Math.abs(event.clientY - held.clientY)];
      if (across >= SLACK && across >= along) take(event);
      else if (along > SLACK) clearTimeout(held.timer);
    },
    onPointerUp(event) {
      const own = live.current;
      if (own.held?.id !== event.pointerId) return;
      clearTimeout(own.held.timer);
      const moved = Math.hypot(event.clientX - own.held.clientX, event.clientY - own.held.clientY);
      if (!own.held.taken && moved < 2 * SLACK) point(event);
      own.held = null;
    },
    onPointerCancel(event) {
      const own = live.current;
      if (own.held?.id !== event.pointerId) return;
      clearTimeout(own.held.timer);
      own.held = null;
    },
    onPointerLeave() {
      // Also sent when the page scrolls away under a mouse that never had the lens.
      const own = live.current;
      if (own.over) own.away = setTimeout(() => want((figure) => figure.leave()), AWAY);
      own.over = false;
    },
  };

  const part = (name) => (element) => {
    out.current[name] = element;
  };
  const { start } = XRAY;
  const spoken = angles(start.angles);
  return (
    <div className={dead ? 'optic xray' : 'optic xray is-live'}>
      <div ref={box} className="xray__sheet" {...handlers}>
        {['light', 'dark'].map((stock) => (
          <picture key={stock} className={`ink__still--${stock}`}>
            <source media="(max-width: 640px)" srcSet={xraySrc(stock, '-phone')} width={780} height={975} />
            <img src={xraySrc(stock, '')} alt={XRAY.alt} width={1568} height={980} loading="lazy" decoding="async" />
          </picture>
        ))}
      </div>
      {dead ? null : (
        <>
          <div className="xray__row">
            <p ref={part('says')} className="xray__says">
              {XRAY.says[start.part](start.value)}
            </p>
            <p id="xray-act" className="xray__act">{XRAY.act}</p>
            <div className="filters" role="group" aria-labelledby="xray-act">
              {Object.entries(XRAY.asks).map(([name, word]) => (
                <button key={name} type="button" aria-pressed={ask === name} onClick={() => look(name)}>
                  {word}
                </button>
              ))}
            </div>
          </div>
          <p ref={part('status')} role="status" className="xray__unseen" />
          <dl className="xray__reads">
            <div>
              <dt>{XRAY.heads[0]}</dt>
              <dd ref={part('told')} className="xray__told">
                {XRAY.told(start.told).map(([n, way], k) => (
                  <span key={k}>
                    <b>{n}</b> <i>{way}</i>
                  </span>
                ))}
              </dd>
              <dd ref={part('whence')}>{XRAY.whence(start.arm, start.mode)}</dd>
            </div>
            <div>
              <dt>{XRAY.heads[1]}</dt>
              <dd ref={part('heard')} className="xray__heard">
                {start.heard.map((v, k) => (
                  <span key={k}>
                    <i style={{ '--v': v }} /> <b>{v.toFixed(2)}</b>
                  </span>
                ))}
              </dd>
              <dd>root mean square of each layer</dd>
            </div>
            <div>
              <dt>{XRAY.heads[2]}</dt>
              <dd>
                <canvas ref={part('strip')} className="xray__strip" aria-hidden="true" />
              </dd>
              <dd ref={part('lines')}>{XRAY.lines()}</dd>
              <dd ref={part('angles')} className="xray__unseen">{spoken}</dd>
            </div>
          </dl>
        </>
      )}
      <p ref={caption} tabIndex={-1} className="caption">
        {XRAY.caption} {dead ? null : XRAY.kinds} <em>{XRAY.scope}</em>
      </p>
    </div>
  );
}

/** What the strip ends on, for whoever can't see it. */
const angles = (list) => `now at ${list.map(Math.round).join(', ')} degrees`;

/** Writes a reading into the page, touching only what has changed. */
function write({ says, status, told, whence, heard, lines, angles: list }, { part, value, arm, lit, mode, leapt, told: at, heard: loud, angles: now, still }, asked) {
  const put = (element, text) => {
    if (element.textContent !== text) element.textContent = text;
  };
  const words = part ? XRAY.says[part](value) : XRAY.nothing;
  put(says, words);
  if (still) put(list, angles(now));
  if (still && asked) put(status, words);
  XRAY.told(at).forEach(([n, way], k) => {
    put(told.children[k].firstElementChild, n);
    put(told.children[k].lastElementChild, way);
  });
  put(whence, XRAY.whence(arm, mode));
  put(lines, XRAY.lines(lit && part, leapt));
  heard.classList.toggle('is-on', part === 'network');
  loud.forEach((v, k) => {
    heard.children[k].firstElementChild.style.setProperty('--v', v.toFixed(3));
    put(heard.children[k].lastElementChild, v.toFixed(2));
  });
}
