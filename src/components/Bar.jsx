import { setMusic, useMusic } from '../lib/music';

/**
 * The top of a card: what it is, and its switches. The music's is in the same corner on every
 * card, with or without another beside it, and shows how far the scroll has opened it up.
 */
export default function Bar({ says, children }) {
  const level = useMusic();
  return (
    <p className="reel__bar">
      <span>{says}</span>
      {children}
      <button type="button" className="reel__music" aria-pressed={level > 0} disabled={level === null} onClick={() => setMusic(!level)}>
        Music
        <svg viewBox="0 0 17 12" aria-hidden="true">
          {[5, 8, 12, 7, 10, 6].map((tall, k) => (
            <path key={k} d={`M${k * 3 + 1} 12v-${k < level ? tall : 1}`} />
          ))}
        </svg>
      </button>
    </p>
  );
}
