import { useCallback, useRef, useState } from 'react';
import { setMotion, useMotion } from '../lib/motion';
import { useLive, useSketch } from '../lib/useSketch';

const driver = () => import('../lib/driver').then((lib) => lib.driver);
const FIRST = { mid: 1, road: 0, fast: 0, lap: 0 };
const PAY = { mid: 'Stay near the middle', road: 'Stay on the road', fast: 'Go fast', lap: 'Get round the track' };

export default function Driver() {
  const motion = useMotion();
  const [pay, setPay] = useState(FIRST);
  const [text, setText] = useState('');
  const [round, setRound] = useState(0);
  const report = useCallback((verdict, lesson = 0) => {
    if (verdict) setText(verdict);
    setRound(lesson);
  }, []);
  const [role, live] = useLive();
  const wanted = useRef(FIRST);
  const [canvas, sketch] = useSketch(driver, motion, report, wanted);
  const turn = (what) => {
    const next = { ...pay, [what]: 1 - pay[what] };
    wanted.current = next;
    setPay(next);
    sketch.current?.pay(next);
  };
  return (
    <div className="toy toy--track" {...live}>
      <canvas ref={canvas} className="toy__track" role="img" aria-label="A race track from above, with the line the car drove." />
      <div className="toy__panel">
        <div className="toy__asks" role="group" aria-label="Pay it to">
          {Object.entries(PAY).map(([what, label]) => (
            <button key={what} type="button" className="btn" aria-pressed={Boolean(pay[what])} onClick={() => turn(what)}>
              {label}
            </button>
          ))}
        </div>
        {/* Only how it ends is read out, and not each of the eighteen rounds. */}
        <p className="toy__verdict" role={role} aria-busy={round > 0}>
          {round ? `Learning, round ${round} of 18` : text}
        </p>
        <div className="toy__buttons">
          <button type="button" className="btn" onClick={() => sketch.current?.again()}>Train it again</button>
          <button type="button" className="btn" onClick={() => setMotion(!motion)}>{motion ? 'Pause' : 'Play'}</button>
        </div>
      </div>
    </div>
  );
}
