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
            Four things to play with. The last three come from my projects.
          </p>
        </PageHead>

        <section className="band" aria-labelledby="water">
          <h2 id="water">Touch the water</h2>
          <p className="band__lede">
            Three prints stand at the far end of a dark pool. Drag across the water, or press to drop a stone. If you
            leave it alone, the prints change.
          </p>
          <Optic id="water" />
        </section>

        <section className="band" aria-labelledby="surface">
          <h2 id="surface">Fool the decoder</h2>
          <p className="band__lede">
            Flip a qubit and its neighbouring checks light up. The decoder sees only the lights and picks the shortest
            explanation. This code has distance five, which means it always repairs any two flips, so try three side by side in
            one row.
          </p>
          <SurfaceCode />
          <p className="caption">
            Bit flips only, with every check read correctly. Real devices are noisier, and there is more about them in my{' '}
            <Link href="/work/quantum-error-correction">error-correction experiments</Link>.
          </p>
        </section>

        <section className="band" aria-labelledby="burgers">
          <h2 id="burgers">Break a wave</h2>
          <p className="band__lede">
            Tall parts of this wave move faster than short ones, so it leans over until it becomes a cliff. The
            viscosity decides how steep. Tap the water to push it.
          </p>
          <Burgers />
          <p className="caption">
            This is Burgers’ equation, the first test problem in the{' '}
            <Link href="/work/physics-informed-neural-networks">physics-informed network notebooks</Link> I learnt from.
          </p>
        </section>

        <section className="band" aria-labelledby="tour">
          <h2 id="tour">Untangle a route</h2>
          <p className="band__lede">
            Visit every city once and come home. The solver reverses one stretch of the route at a time, which takes out
            the crossings. It usually stops close to the best route, but it can’t prove how close.
          </p>
          <Tour />
          <p className="caption">
            My 2022 preprint tried <Link href="/work/hopfield-networks-and-tsp">Hopfield networks</Link> on the same
            problem. This is a simpler method.
          </p>
        </section>

        <section className="band" aria-labelledby="more">
          <h2 id="more">Also here</h2>
          <ul role="list" className="texts texts--wide">
            <li>
              <Link href="/work/cuda-blackwell-labs" className="texts__title">
                GPU copy speed
              </Link>
              <p>How fast a DGX Spark copies data, and where it slows down once the data outgrows the cache.</p>
            </li>
            <li>
              <Link href="/work/dalton-mills-vr-reconstruction" className="texts__title">
                A mill from ten photographs
              </Link>
              <p>Take the photographs one at a time and watch it come into focus.</p>
            </li>
            <li>
              <Link href="/tools" className="texts__title">
                Tools
              </Link>
              <p>Software I’ve written, and two tools by other people for making video from code.</p>
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
