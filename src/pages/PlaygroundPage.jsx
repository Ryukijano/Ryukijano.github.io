import Optic from '../components/Optic';
import PageHead from '../components/PageHead';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { SurfaceCode } from '../components/SurfaceCode';
import { Burgers, Tour } from '../components/Toys';
import Link from '../lib/Link';

export default function PlaygroundPage() {
  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route">
        <PageHead title="Playground" print="harbour">
          <p className="head__lede">
            Water to touch, and three ideas from my projects, small enough to run in your browser and simple enough to
            break.
          </p>
        </PageHead>

        <section className="band" aria-labelledby="water">
          <h2 id="water">Touch the water</h2>
          <p className="band__lede">
            Three prints stand at the far end of a dark pool. Drag across the water, or press to drop a stone.
          </p>
          <Optic id="water" />
        </section>

        <section className="band" aria-labelledby="surface">
          <h2 id="surface">Fool the decoder</h2>
          <p className="band__lede">
            Flip a qubit and its neighbouring checks light up. The decoder sees only the lights and picks the shortest
            explanation. Distance five means any two flips are always repaired, so try three side by side in one row.
          </p>
          <SurfaceCode />
          <p className="caption">
            Bit-flip errors only, perfect checks, exact minimum-weight matching. Real devices have noisy checks. My{' '}
            <Link href="/work/quantum-error-correction">error-correction experiments</Link> use Stim.
          </p>
        </section>

        <section className="band" aria-labelledby="burgers">
          <h2 id="burgers">Break a wave</h2>
          <p className="band__lede">
            Tall parts of this wave move faster than short ones, so it leans over until it becomes a cliff. Viscosity
            decides how sheer. Tap the water to push it.
          </p>
          <Burgers />
          <p className="caption">
            Burgers’ equation on a ring, solved by finite volumes at 320 points. It is the first test problem in the{' '}
            <Link href="/work/physics-informed-neural-networks">physics-informed network notebooks</Link> I learnt from.
            No network runs here.
          </p>
        </section>

        <section className="band" aria-labelledby="tour">
          <h2 id="tour">Untangle a route</h2>
          <p className="band__lede">
            Visit every city once and come home. Reversing one stretch at a time removes each crossing, and it usually
            stops close to the best route without ever proving it.
          </p>
          <Tour />
          <p className="caption">
            Best-improvement 2-opt. My 2022 preprint tried{' '}
            <Link href="/work/hopfield-networks-and-tsp">Hopfield networks</Link> on the same problem. This is the simple
            method, not that one.
          </p>
        </section>

        <section className="band" aria-labelledby="more">
          <h2 id="more">Also here</h2>
          <ul role="list" className="lines">
            <li>
              <Link href="/work/cuda-blackwell-labs">A corridor of memory</Link>
              <span>How fast a GPU copies data, as light that falls off a cliff</span>
            </li>
            <li>
              <Link href="/work/dalton-mills-vr-reconstruction">A mill from ten photographs</Link>
              <span>Take the photographs one at a time and watch it come into focus</span>
            </li>
            <li>
              <Link href="/studio">Kinetic Studio</Link>
              <span>Thirty-one drawings that draw themselves, to stop, turn and take away</span>
            </li>
            <li>
              <Link href="/figures">Pinned figures</Link>
              <span>Six figures from the projects, and three drawing exercises</span>
            </li>
            <li>
              <Link href="/tools">Tools</Link>
              <span>Software I have written, and a drawing whose program you can change</span>
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
