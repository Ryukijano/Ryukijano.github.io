import { useEffect, useRef, useState } from 'react';
import { fetchScene } from '../kinetic';
import { audition, useMotion, useTheme } from './motion';

/** Puts the playhead at `t` without asking React, sixty times a second. */
export function mark(rail, t) {
  if (!rail) return;
  rail.value = t;
  rail.style.setProperty('--at', t / rail.max);
}

/** The last step that has begun by `t`. */
export const beatAt = ({ beats }, t) => beats.reduce((found, { at }, k) => (at <= t ? k : found), 0);

/**
 * One live drawing and what the reader has asked of it.
 *
 * It plays while it can be seen well, unless the reader wants stillness or has
 * stopped it. Stopping or starting one drawing is about that drawing; the switch
 * in the footer is about all of them, and takes back whatever was said before it.
 *
 * It starts from its still, which is the finished picture. `hold` is how many
 * milliseconds that stands before it is wiped and drawn again.
 */
export function useDrawing(id, hold = 0) {
  const box = useRef(null);
  const rail = useRef(null);
  const player = useRef(null);
  const [scene, setScene] = useState(null);
  const [beat, setBeat] = useState(0);
  const [knobs, setKnobs] = useState({});
  const [lead, setLead] = useState(false);

  const motion = useMotion();
  const [asked, setAsked] = useState({ motion, playing: null });
  if (asked.motion !== motion) setAsked({ motion, playing: null });
  const playing = lead && (asked.playing ?? motion);
  const onPlay = (next) => setAsked({ motion, playing: next });

  const stock = useTheme();
  const latest = useRef(stock);
  useEffect(() => {
    latest.current = stock;
    player.current?.set({ stock });
  }, [stock]);

  // The program is fetched a screen ahead of the reader, so its steps are on
  // the page by the time they get here.
  useEffect(() => {
    const host = box.current;
    let gone = false;
    async function start() {
      const [found, { perform, settings }] = await Promise.all([fetchScene(id), import('../kinetic/player')]);
      if (gone) return;
      player.current = perform(host, found, {
        stock: latest.current,
        onTime(t) {
          mark(rail.current, t);
          setBeat(beatAt(found, t));
        },
      });
      setKnobs(settings(found));
      setBeat(beatAt(found, found.still));
      setScene(found);
    }
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        start().catch(() => {}); // The still is the picture.
      },
      { rootMargin: '100% 0px' },
    );
    near.observe(host);
    return () => {
      gone = true;
      near.disconnect();
      player.current?.destroy();
      player.current = null;
    };
  }, [id]);

  useEffect(() => audition(box.current, setLead), []);

  useEffect(() => {
    if (playing && hold) {
      const wait = setTimeout(() => player.current?.play(), hold);
      return () => clearTimeout(wait);
    }
    if (playing) player.current?.play();
    else player.current?.stop();
    return undefined;
  }, [playing, scene, hold]);

  return {
    box,
    /** Everything the transport under it needs. */
    controls: {
      rail,
      scene,
      beat,
      playing,
      onPlay,
      onSeek(t) {
        onPlay(false);
        player.current?.set({ t });
      },
      knobs,
      onTurn(next) {
        setKnobs(next);
        player.current?.set({ knobs: next });
      },
    },
  };
}
