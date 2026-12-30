import { useEffect, useRef, useState } from 'react';
import { useMotion } from '../lib/motion';

/** Shared by the two canvas toys: size, ink colour, one frame loop. */
function useSketch(make, running) {
  const canvas = useRef(null);
  const sketch = useRef(null);
  const active = useRef(running);

  useEffect(() => {
    active.current = running;
    sketch.current?.run(running);
  }, [running]);

  useEffect(() => {
    let gone = false;
    let observer;
    import('../lib/sims').then((sims) => {
      if (gone) return;
      const made = sims[make](canvas.current);
      sketch.current = made;
      made.run(active.current);
      observer = new IntersectionObserver(([entry]) => made.run(active.current && entry.isIntersecting));
      observer.observe(canvas.current);
    });
    return () => {
      gone = true;
      observer?.disconnect();
      sketch.current?.destroy();
      sketch.current = null;
    };
  }, [make]);

  return [canvas, sketch];
}

export function Burgers() {
  const motion = useMotion();
  const [choice, setChoice] = useState(null);
  const running = choice ?? motion;
  const [nu, setNu] = useState(5);
  const [canvas, sketch] = useSketch('burgers', running);
  return (
    <div className="toy toy--wide">
      <canvas
        ref={canvas}
        className="toy__canvas"
        role="img"
        aria-label="Stacked curves of a wave steepening into a shock, the newest at the front."
        onClick={(event) => sketch.current?.push(event)}
      />
      <div className="toy__bar">
        <label className="toy__range" htmlFor="nu">
          <span>Viscosity, {(nu / 1000).toFixed(3)}</span>
          <input
            id="nu"
            type="range"
            min="2"
            max="80"
            value={nu}
            onChange={(e) => {
              setNu(Number(e.target.value));
              sketch.current?.set(Number(e.target.value) / 1000);
            }}
          />
        </label>
        <div className="toy__buttons">
          <button type="button" className="btn" onClick={() => setChoice(!running)}>{running ? 'Pause' : 'Run'}</button>
          <button type="button" className="btn" onClick={() => sketch.current?.push()}>Push the wave</button>
          <button type="button" className="btn" onClick={() => sketch.current?.reset()}>Start again</button>
        </div>
      </div>
    </div>
  );
}

export function Tour() {
  const [text, setText] = useState('');
  const motion = useMotion();
  const [canvas, sketch] = useSketch('tour', true);
  return (
    <div className="toy toy--wide">
      <canvas
        ref={canvas}
        className="toy__canvas"
        role="img"
        aria-label="Cities joined by one closed route."
        onClick={(event) => setText(sketch.current?.add(event) ?? '')}
      />
      <div className="toy__bar">
        <p className="toy__result" role="status">{text || 'Tap the paper to add a city.'}</p>
        <div className="toy__buttons">
          <button type="button" className="btn" onClick={() => sketch.current?.solve(setText, !motion)}>Untangle</button>
          <button type="button" className="btn" onClick={() => setText(sketch.current?.shuffle() ?? '')}>New cities</button>
        </div>
      </div>
    </div>
  );
}
