import { useEffect, useState } from 'react';
import { FUTURES, SHELVES } from '../data/cat';
import { MIND, putOut } from '../lib/mind';
import { setMotion, useMotion } from '../lib/motion';

const belief = (pull) => {
  if (Math.abs(pull - 1) < 0.02) return 'It knows how fast things fall.';
  const [much, way] = [Math.abs(Math.round(100 * (1 - pull))), pull < 1 ? 'weaker' : 'stronger'];
  return `It thinks gravity is ${much}% ${way} than it is.`;
};

/** The cat's own shelves, and what it can be told. What it makes of that is in src/cat. */
export default function Shelves() {
  const motion = useMotion();
  const [pull, setPull] = useState(1);
  const [many, setMany] = useState(FUTURES.indexOf(150));
  const [learns, setLearns] = useState(false);
  const [tally, setTally] = useState({ hit: 0, all: 0 });

  useEffect(() => {
    MIND.heard = (hit) => {
      setPull(MIND.pull);
      setTally((was) => ({ hit: was.hit + hit, all: was.all + 1 }));
    };
    return () => Object.assign(MIND, { heard: null, pull: 1, many: 150, learns: false });
  }, []);

  const fresh = () => setTally({ hit: 0, all: 0 });
  return (
    <div className="toy toy--wide">
      <div className="toy__shelves">
        {SHELVES.map(([left, top, width]) => (
          <i key={left} style={{ left: `${100 * left}%`, top: `${100 * top}%`, width: `${100 * width}%` }} />
        ))}
      </div>
      <div className="toy__bar">
        <label className="toy__range">
          <span>Gravity, as the cat understands it, {Math.round(100 * pull)}%</span>
          <input
            type="range"
            min="50"
            max="150"
            value={Math.round(100 * pull)}
            onChange={(event) => {
              MIND.pull = Number(event.target.value) / 100;
              setPull(MIND.pull);
              fresh();
            }}
          />
        </label>
        <label className="toy__range">
          <span>Jumps it tries from where it is, {FUTURES[many]}</span>
          <input
            type="range"
            min="0"
            max={FUTURES.length - 1}
            value={many}
            aria-valuetext={`${FUTURES[many]}`}
            onChange={(event) => {
              setMany(Number(event.target.value));
              MIND.many = FUTURES[Number(event.target.value)];
              fresh();
            }}
          />
        </label>
        <div className="toy__buttons">
          <button type="button" className="btn" onClick={() => {
            putOut(false);
            if (!motion) setMotion(true);
            MIND.call?.();
          }}>
            Call the cat
          </button>
          <button type="button" className="btn" aria-pressed={learns} onClick={() => {
            MIND.learns = !learns;
            setLearns(!learns);
            fresh();
          }}>
            Let it learn
          </button>
        </div>
      </div>
      <p className="toy__result" role="status">
        {belief(pull)}{' '}
        {tally.all ? `${tally.hit} of ${tally.all} ${tally.all === 1 ? 'jump' : 'jumps'} came down where it meant to.` : ''}
      </p>
    </div>
  );
}
