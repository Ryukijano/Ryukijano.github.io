import { useEffect, useRef, useState } from 'react';
import { INKS } from '../data/inks';
import { PRINTS, printSrc } from '../data/prints';
import { cropShare } from '../lib/ink';
import { audition, useMotion } from '../lib/motion';
import { reel, roll } from '../lib/reel';
import { useDrag } from '../lib/useDrag';
import { useSketch } from '../lib/useSketch';

const memory = () => import('../lib/memory').then((lib) => lib.memory);

/** The print itself, over the small copy the memory holds, and moving as it does everywhere else. */
function Found({ id }) {
  const host = useRef(null);
  const motion = useMotion();
  const objectPosition = `50% ${cropShare(PRINTS[id].focus) * 100}%`;
  useEffect(() => {
    if (!motion) return undefined;
    let film = null;
    const stop = () => {
      film?.remove();
      // Lets go of what it had fetched. A phone allows a page only so many films.
      film?.replaceChildren();
      film?.load();
      film = null;
    };
    const leave = audition(host.current, (seen) => {
      if (!seen) stop();
      else if (!film) {
        film = reel(id);
        film.style.objectPosition = objectPosition;
        host.current.append(film);
        roll(film, stop, true);
      }
    });
    return () => {
      leave();
      stop();
    };
  }, [id, motion, objectPosition]);
  return (
    <div ref={host} className="toy__found">
      <img src={printSrc(id)} alt="" style={{ objectPosition }} onLoad={(event) => motion && event.currentTarget.animate({ opacity: [0, 1] }, 400)} />
    </div>
  );
}

export default function Memory() {
  const motion = useMotion();
  const [ink, setInk] = useState('Blue');
  const [{ text, found }, setNow] = useState({});
  const [canvas, sketch] = useSketch(memory, motion, setNow);
  const drag = useDrag({
    start: (place) => sketch.current?.start(place, INKS[ink]),
    move: (place) => sketch.current?.move(place),
    end: () => sketch.current?.end(),
  });
  const pick = (name, byKey) => {
    setInk(name);
    if (byKey) sketch.current?.band(INKS[name]);
    else sketch.current?.pick();
  };
  return (
    <div className="toy">
      <div className="toy__sheet">
        <canvas ref={canvas} role="img" aria-label="A sheet to wipe colour on." {...drag} />
        {found ? <Found key={found} id={found} /> : null}
      </div>
      <div className="toy__panel">
        <div className="toy__inks" role="group" aria-label="Colour">
          {Object.entries(INKS).map(([name, colour]) => (
            <button key={name} type="button" aria-label={name} title={name} aria-pressed={name === ink} style={{ background: colour }} onClick={({ detail }) => pick(name, !detail)} />
          ))}
        </div>
        <p className="toy__verdict" role="status">
          {text}
        </p>
        <div className="toy__buttons">
          <button type="button" className="btn" onClick={() => sketch.current?.example()}>Wipe one for me</button>
          <button type="button" className="btn" onClick={() => sketch.current?.clear()}>Clean sheet</button>
        </div>
      </div>
    </div>
  );
}
