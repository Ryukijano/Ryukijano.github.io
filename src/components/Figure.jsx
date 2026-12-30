import { useState } from 'react';
import { useChoice } from '../lib/motion';
import Drawing from './Drawing';

/** Something recorded: a photograph, a chart, or a loop with its still. */
function Capture({ figure, index }) {
  const { src, poster, width, height, alt } = figure;
  // As with a drawing, a word about this one holds until the switch in the footer
  // speaks for all of them. Neither said, the reader's system decides.
  const choice = useChoice();
  const [asked, setAsked] = useState({ choice, playing: null });
  if (asked.choice !== choice) setAsked({ choice, playing: null });
  const playing = asked.playing ?? choice;
  return (
    <>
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
            src={poster && playing === false ? poster : src}
            alt={alt}
            width={width}
            height={height}
            decoding="async"
            loading="lazy"
            // Small screen captures stay in hard pixels; everything else is smoothed.
            style={width < 300 ? { imageRendering: 'pixelated' } : undefined}
          />
        </picture>
      </div>
      {/* The still is the default under reduced motion, not the only option. The
          button shows only there, under the picture, where a drawing has its own. */}
      {poster ? (
        <p className="plate__play run__do">
          <button type="button" aria-label={`${playing ? 'Pause' : 'Play'} the figure ${index} loop`} onClick={() => setAsked({ choice, playing: !playing })}>
            {playing ? 'Pause' : 'Play'}
          </button>
        </p>
      ) : null}
    </>
  );
}

/** Recordings at least this wide have the pixels to take some of the margin, as a drawing does. */
const WIDE = 800;

/** A figure in the text: the picture, and under it what it shows and what it may claim. */
export default function Figure({ figure, index }) {
  const { kind, caption, scope, width } = figure;
  const drawn = kind === 'drawing';
  return (
    <figure className={`plate${drawn || width >= WIDE ? ' plate--wide' : ''}`}>
      {drawn ? <Drawing figure={figure} controls /> : <Capture figure={figure} index={index} />}
      <figcaption className="plate__slip">
        <span className="plate__slug">Fig. {index}</span> {caption}
        {scope ? <em className="plate__scope"> {scope}</em> : null}
      </figcaption>
    </figure>
  );
}
