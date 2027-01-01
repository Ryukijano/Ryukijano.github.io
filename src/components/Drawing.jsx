import { stillSrc } from '../kinetic';
import { useDrawing } from '../lib/useDrawing';
import Transport from './Transport';

/** The stills, one for each stock. CSS shows one, and the browser fetches no other. */
const Stills = ({ id, alt }) =>
  ['light', 'dark'].map((stock) => (
    <img
      key={stock}
      className={`drawing__still ink__still--${stock}`}
      src={stillSrc(id, stock)}
      alt={alt}
      width={640}
      height={400}
      loading="lazy"
      decoding="async"
    />
  ));

/**
 * A figure that draws itself. The stills are ordinary pictures, printed by the
 * build from the same program, so the figure is there before the script and
 * without it; a canvas takes over from them when it moves.
 */
export default function Drawing({ figure: { scene: id, name, alt, turns }, controls = false, hold }) {
  const { box, controls: handles } = useDrawing(id, hold);
  return (
    <>
      <div ref={box} className="drawing" data-drawing={id}>
        <Stills id={id} alt={alt} />
      </div>
      {controls ? <Transport {...handles} name={name} turns={turns} /> : null}
    </>
  );
}
