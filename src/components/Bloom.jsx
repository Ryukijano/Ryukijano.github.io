import { useMotion } from '../lib/motion';

/** The light behind every page. It outlives the page, so it does not start again at each link. */
export default function Bloom() {
  return (
    <div className="bloom" data-still={!useMotion()} aria-hidden="true">
      <i />
      <i />
      <i />
    </div>
  );
}
