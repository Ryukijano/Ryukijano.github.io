import { useMemo, useState } from 'react';
import { CHECKS, D, decode, disturb, isLogicalError, syndrome, toggle } from '../lib/surface';

const STEP = 84;
const PAD = 58;
const SIDE = PAD * 2 + STEP * (D - 1);
const at = (n) => PAD + n * STEP;

/** Click a qubit to flip it; the decoder sees only the checks that light. */
export function SurfaceCode() {
  const [errors, set] = useState(() => new Set([6, 11, 18]));
  const [touched, setTouched] = useState(false);
  const setErrors = (next) => {
    setTouched(true);
    set(next);
  };
  // One stop for the Tab key, and the arrow keys go from qubit to qubit.
  const [here, setHere] = useState(0);
  const step = (event) => {
    const [dr, dc] = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key] ?? [];
    if (dr === undefined) return;
    event.preventDefault();
    const [r, c] = [Math.floor(here / D) + dr, (here % D) + dc];
    if (Math.min(r, c) < 0 || Math.max(r, c) >= D) return;
    setHere(r * D + c);
    event.currentTarget.parentNode.querySelector(`[data-qubit="${r * D + c}"]`).focus();
  };
  const [rate, setRate] = useState(5);
  const [trial, setTrial] = useState(null);
  const lit = useMemo(() => syndrome(errors), [errors]);
  const fix = useMemo(() => decode(lit), [lit]);
  const fooled = isLogicalError(errors, fix);

  const verdict = !touched
    ? 'Three qubits are flipped, and the decoder has found a repair that works. Flip some more to beat it.'
    : !errors.size
    ? 'No errors. Flip a qubit to start.'
    : fooled
      ? lit.length
        ? 'Fooled. The correction would quiet every check, but it completes a chain from side to side and flips the stored bit.'
        : 'Fooled. Your chain already runs from side to side, so no check is lit, the decoder does nothing, and the stored bit is flipped.'
      : lit.length
        ? 'Corrected. The decoder never saw your errors, only the lit checks, and the stored bit survived.'
        : 'No check is lit, so the decoder does nothing, and the stored bit is intact.';

  function run() {
    let lost = 0;
    for (let i = 0; i < 2000; i += 1) {
      const sample = disturb(rate / 100);
      if (isLogicalError(sample, decode(syndrome(sample)))) lost += 1;
    }
    const share = lost / 20;
    // Two thousand trials are a sample, so a gap within two standard errors says nothing.
    const close = Math.abs(share - rate) < 2 * Math.sqrt((share * (100 - share)) / 2000);
    setTrial({ rate, share, close });
  }

  return (
    <div className="toy">
      <svg className="toy__board" viewBox={`0 0 ${SIDE} ${SIDE}`} role="group" aria-label="A distance-five surface code. Each of the 25 qubits is a switch. The arrow keys go from one to the next.">
        {CHECKS.map((check, i) => {
          const on = lit.includes(i);
          const [r, c] = check.at;
          const edge = r < 0 || r > D - 2;
          const top = r < 0;
          return edge ? (
            <path
              key={i}
              className={on ? 'check is-on' : 'check'}
              d={`M${at(c)} ${at(top ? 0 : D - 1)}A${STEP / 2} ${STEP / 2} 0 0 ${top ? 1 : 0} ${at(c + 1)} ${at(top ? 0 : D - 1)}Z`}
            />
          ) : (
            <rect key={i} className={on ? 'check is-on' : 'check'} x={at(c)} y={at(r)} width={STEP} height={STEP} />
          );
        })}
        {[...Array(D)].map((_, i) => (
          <path key={i} className="wire" d={`M${at(0)} ${at(i)}H${at(D - 1)}M${at(i)} ${at(0)}V${at(D - 1)}`} />
        ))}
        {[...Array(D * D)].map((_, q) => {
          const x = at(q % D);
          const y = at(Math.floor(q / D));
          const flipped = errors.has(q);
          return (
            <g
              key={q}
              className={`qubit${flipped ? ' is-flipped' : ''}${fix.has(q) ? ' is-fixed' : ''}`}
              role="switch"
              tabIndex={q === here ? 0 : -1}
              data-qubit={q}
              onFocus={() => setHere(q)}
              aria-checked={flipped}
              aria-label={`Qubit row ${Math.floor(q / D) + 1}, column ${(q % D) + 1}${fix.has(q) ? ', corrected' : ''}`}
              onClick={() => setErrors(toggle(errors, q))}
              onKeyDown={(event) => {
                step(event);
                if (event.key !== ' ' && event.key !== 'Enter') return;
                event.preventDefault();
                setErrors(toggle(errors, q));
              }}
            >
              <circle className="qubit__hit" cx={x} cy={y} r={STEP / 2 - 4} />
              <circle className="qubit__ring" cx={x} cy={y} r="21" />
              <circle className="qubit__dot" cx={x} cy={y} r="12" />
              {flipped ? <path className="qubit__x" d={`M${x - 5} ${y - 5}l10 10m0-10l-10 10`} /> : null}
            </g>
          );
        })}
      </svg>
      <div className="toy__panel">
        <p className="toy__verdict" role="status">
          {verdict}
        </p>
        <ul role="list" className="toy__key">
          <li><i className="key-error" />your error</li>
          <li><i className="key-check is-on" />lit check</li>
          <li><i className="key-fix" />the decoder’s correction</li>
        </ul>
        <label className="toy__range" htmlFor="noise">
          <span>Noise, {rate}% per qubit</span>
          <input id="noise" type="range" min="1" max="30" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
        </label>
        <div className="toy__buttons">
          <button type="button" className="btn" onClick={() => setErrors(disturb(rate / 100))}>Add noise</button>
          <button type="button" className="btn" onClick={run}>Run 2,000 trials</button>
          <button type="button" className="btn" onClick={() => setErrors(new Set())}>Clear</button>
        </div>
        <p className="toy__result" role="status">
          {trial
            ? `At ${trial.rate}% noise the stored bit was lost in ${trial.share.toFixed(1)}% of trials. ${
                trial.close
                  ? 'Too close to call against one bare qubit.'
                  : trial.share < trial.rate
                    ? 'Better than one bare qubit.'
                    : 'Worse than one bare qubit.'
              }`
            : ''}
        </p>
      </div>
    </div>
  );
}
