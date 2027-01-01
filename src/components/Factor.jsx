import { useRef, useState } from 'react';
import { LEAST, MOST, START } from '../data/factor';
import { useDrag } from '../lib/useDrag';
import { useLive, useSketch } from '../lib/useSketch';

const weave = () => import('../lib/weave').then((lib) => lib.weave);

export default function Factor() {
  const [width, setWidth] = useState(START);
  const [text, setText] = useState('');
  const [role, live] = useLive();
  const wanted = useRef(START);
  const [canvas, sketch] = useSketch(weave, true, setText, wanted);
  const set = (next) => {
    const w = Math.min(MOST, Math.max(LEAST, next));
    wanted.current = w;
    setWidth(w);
    sketch.current?.set(w);
  };
  const pull = ([x]) => set(Math.round(x * MOST));
  const drag = useDrag({ start: pull, move: pull });
  return (
    <div className="toy toy--wide" {...live}>
      <canvas ref={canvas} className="toy__canvas toy__canvas--cloth" role="img" aria-label="A cloth woven from the list, with every 1 in red." {...drag} />
      <div className="toy__bar">
        <label className="toy__range">
          <span>Width, {width}</span>
          <input type="range" min={LEAST} max={MOST} value={width} onChange={(event) => set(Number(event.target.value))} />
        </label>
        <p className="toy__result" role={role}>{text}</p>
      </div>
    </div>
  );
}
