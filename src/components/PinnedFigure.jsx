import { useState } from 'react';
import Link from '../lib/Link';
import { useHeld } from '../lib/motion';
import Drawing from './Drawing';

/** Something recorded: a photograph, a chart, or a loop with its still. */
function Capture({ figure, index }) {
  const { src, poster, width, height, alt } = figure;
  const [playing, setPlaying] = useState(false);
  const held = useHeld();
  return (
    <div
      className={poster ? 'plate__sheet plate__sheet--loop' : 'plate__sheet'}
      style={{ aspectRatio: `${width} / ${height}`, ...(poster ? { '--plate-poster': `url(${poster})` } : {}) }}
    >
      <picture>
        {/* Reduced motion swaps the loop for its still inside the same <img>,
            which keeps the alt text in the accessibility tree and never fetches
            the loop until the reader asks for it, which drops the source. */}
        {poster && !playing ? <source media="(prefers-reduced-motion: reduce)" srcSet={poster} /> : null}
        <img
          src={held && poster ? poster : src}
          alt={alt}
          width={width}
          height={height}
          decoding="async"
          loading="lazy"
          // Small screen captures stay in hard pixels; everything else is smoothed.
          style={width < 300 ? { imageRendering: 'pixelated' } : undefined}
        />
      </picture>
      {/* The still is the default under reduced motion, not the only option: a
          square play chip, visible only there, asks for the loop. */}
      {poster ? (
        <button
          type="button"
          className="plate__play"
          hidden={playing}
          aria-label={`Play the figure ${index} loop`}
          onClick={() => setPlaying(true)}
        >
          Play
        </button>
      ) : null}
    </div>
  );
}

/**
 * A figure pinned to the sheet: the same block, sheet, caption slip and
 * scope line as a hung plate, plus a tilt and one fastener on its top edge.
 * Odd figures lean left under tape, even figures lean right under a pin.
 */
export default function PinnedFigure({ figure, index, from }) {
  const flip = index % 2 === 0;
  const { kind, caption, scope } = figure;

  return (
    <figure className={`plate plate--pinned${flip ? ' plate--flip' : ''}${kind === 'drawing' ? ' plate--live' : ''}`}>
      {flip ? (
        <span className="plate__pin" aria-hidden="true" />
      ) : (
        <span className="plate__tape" aria-hidden="true" />
      )}
      {kind === 'drawing' ? <Drawing figure={figure} controls /> : <Capture figure={figure} index={index} />}
      <figcaption className="plate__slip">
        <span className="plate__slug">Fig. {index}</span>
        <span>
          {caption}
          {scope ? <em className="plate__scope"> {scope}</em> : null}
          {from ? (
            <>
              {' '}
              From <Link href={from.href}>{from.label}</Link>.
            </>
          ) : null}
        </span>
      </figcaption>
      <span className="plate__kento" aria-hidden="true" />
    </figure>
  );
}
