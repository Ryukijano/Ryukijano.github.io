import { useEffect, useRef } from 'react';
import { useMotion } from '../lib/motion';

/** Decorative, non-interactive surface beneath every route. */
export default function NeuralBackdrop() {
  const field = useRef(null);
  const playing = useMotion();

  useEffect(() => {
    if (!playing) return undefined;
    let stop, gone = false;
    import('../lib/neural-motion').then(({ trackField }) => {
      if (!gone) stop = trackField(field.current);
    }).catch(() => {}); // CSS-only ambient drift remains usable.
    return () => { gone = true; stop?.(); };
  }, [playing]);

  return <div ref={field} className="neural-field" data-playing={playing} aria-hidden="true"><div className="neural-field__motion" /><canvas className="neural-field__canvas" /></div>;
}
