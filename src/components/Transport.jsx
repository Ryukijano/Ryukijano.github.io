/** How far an arrow key moves the playhead, in seconds. */
const NUDGE = 0.25;

/**
 * Play, stop and drag. The rule is the paper margin with a tick where each step
 * begins, and the playhead is a pin. Under it, in words, is what the drawing is
 * doing, which is also what carries it for anyone who cannot see it.
 *
 * It takes its full size before the drawing has arrived, so nothing moves on the
 * page when it does: `turns` is how many numbers the drawing will let the reader
 * turn. `scene` is the drawing, or the plate: anything with
 * `seconds`, `still` and `beats`.
 */
export default function Transport({ rail, name, scene, beat, playing, onPlay, onSeek, knobs, onTurn, turns = 0, disabled = false, children }) {
  const { seconds = 1, still = 0, beats = [] } = scene ?? {};
  return (
    <div className="run">
      <div className="run__rule">
        {beats.slice(1).map(({ at }) => (
          <i key={at} style={{ '--at': at / seconds }} />
        ))}
        <input
          key={seconds}
          ref={rail}
          type="range"
          min="0"
          max={seconds}
          step="0.01"
          defaultValue={still}
          style={{ '--at': still / seconds }}
          disabled={!scene || disabled}
          aria-label={`Drag through: ${name}`}
          aria-valuetext={beats[beat]?.say}
          onChange={(event) => onSeek(Number(event.target.value))}
          onKeyDown={(event) => {
            const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
            if (!way) return;
            event.preventDefault();
            onSeek(Math.min(seconds, Math.max(0, Number(event.target.value) + way * NUDGE)));
          }}
        />
      </div>
      <p className="run__say">
        <span>{beats[beat]?.say}</span>
      </p>
      <p className="run__do">
        <button type="button" disabled={disabled} onClick={() => onPlay(!playing)} aria-label={`${playing ? 'Pause' : 'Play'}: ${name}`}>
          {playing ? 'Pause' : 'Play'}
        </button>
        {children}
      </p>
      {scene ? null : Array.from({ length: turns }, (_, k) => <span key={k} className="run__knob" />)}
      {scene?.knobs?.map((knob) => (
        <Knob key={knob.id} knob={knob} value={knobs[knob.id]} onTurn={(value) => onTurn({ ...knobs, [knob.id]: value })} />
      ))}
    </div>
  );
}

/** A number in a drawing that the reader may turn. */
function Knob({ knob: { label, min, max, step, unit = '' }, value, onTurn }) {
  return (
    <label className="run__knob">
      <span>
        {label}, <b>{`${value}${unit}`}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--at': (value - min) / (max - min) }}
        aria-valuetext={`${value}${unit}`}
        onChange={(event) => onTurn(Number(event.target.value))}
      />
    </label>
  );
}
