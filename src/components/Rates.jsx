import { useMotion } from '../lib/motion';

const RATES = [
  ['12 a second', 12],
  ['24 a second', 24],
  ['As many as your screen draws'],
];

/** The same square at three frame rates. Each crossing takes a second and a half. */
export default function Rates({ near }) {
  const moving = useMotion() && near;
  return (
    <div
      className={moving ? 'rates' : 'rates is-still'}
      role="img"
      aria-label="Three squares cross the card, one above the other. One moves 12 times a second, one 24 times, and one as often as this screen can draw it."
    >
      {RATES.map(([name, rate]) => (
        <p key={name} aria-hidden="true">
          <i style={rate ? { animationTimingFunction: `steps(${rate * 1.5})` } : undefined} />
          {name}
        </p>
      ))}
    </div>
  );
}
