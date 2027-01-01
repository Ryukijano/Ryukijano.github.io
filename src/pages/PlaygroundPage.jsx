import Driver from '../components/Driver';
import Factor from '../components/Factor';
import Memory from '../components/Memory';
import Optic from '../components/Optic';
import PageHead from '../components/PageHead';
import Shelves from '../components/Shelves';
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
            A pool to disturb, a cat to mislead, and six ideas from my projects to play with and break.
          </p>
        </PageHead>

        <section className="band" aria-labelledby="water">
          <h2 id="water">Touch the water</h2>
          <p className="band__lede">
            Three prints stand at the far end of a dark pool. Drag across the water, or press to drop a stone. Leave it
            alone and others take their place.
          </p>
          <Optic id="water" />
        </section>

        <section className="band" aria-labelledby="cat">
          <h2 id="cat">Mislead the cat</h2>
          <p className="band__lede">
            The cat knows where every ledge on the page is, and how fast things fall. Before each jump it tries 150 of
            them in its head, and more from wherever the best of those land. The red one is the one it makes. Point at a
            shelf and it’ll come. Then tell it gravity is weaker than it is.
          </p>
          <Shelves />
          <p className="caption">
            There’s no neural network in this cat. It was handed a model of its world that is exactly right, so it gets
            there. A robot has to learn one, and plan with whatever it got wrong: in my{' '}
            <Link href="/work/causal-jepa-reproduction">Causal-JEPA reproduction</Link>, 49.3% of Push-T plans made with a learned
            model worked. Trying many futures that share one past is also what <Link href="/work/branchrt">BranchRT</Link> is
            for.
          </p>
        </section>

        <section className="band" aria-labelledby="memory">
          <h2 id="memory">Paint a memory</h2>
          <p className="band__lede">
            Wipe a colour across the sheet, and add another if you like. When you stop, a small memory that holds 36 of
            the pictures on this site settles on one of them. It can’t say it doesn’t know.
          </p>
          <Memory />
          <p className="caption">
            It’s a modern Hopfield network (Ramsauer and others, 2020). My{' '}
            <Link href="/work/hopfield-networks-and-tsp">2022 preprint</Link> used the 1980s kind. Each step compares the
            sheet with every picture it holds and moves towards the best matches, which is the same sum as attention in a
            Transformer. It goes only by colour and place.
          </p>
        </section>

        <section className="band" aria-labelledby="surface">
          <h2 id="surface">Fool the decoder</h2>
          <p className="band__lede">
            Flip a qubit and its neighbouring checks light up. The decoder sees only the lights and picks the shortest
            explanation. Distance five means any two flips are always repaired, so try three side by side in one row.
          </p>
          <SurfaceCode />
          <p className="caption">
            Bit flips only, with every check read correctly. Real devices are noisier, and there is more about them in my{' '}
            <Link href="/work/quantum-error-correction">error-correction experiments</Link>.
          </p>
        </section>

        <section className="band" aria-labelledby="driver">
          <h2 id="driver">Pay a driver</h2>
          <p className="band__lede">
            This car learns to do whatever it’s paid for. Pay it only to stay near the middle of the road and it parks
            there. Choose what you’d pay it for and see what you get.
          </p>
          <Driver />
          <p className="caption">
            I spent a year writing rewards for simulated cars in{' '}
            <Link href="/work/aws-ai-ml-scholar">AWS DeepRacer</Link>. Those learnt with PPO. This one is simpler: 48 cars
            set off, the next 48 are modelled on the eight that earned most, and after 18 rounds you see the best.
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
            This is Burgers’ equation, the first test problem in the{' '}
            <Link href="/work/physics-informed-neural-networks">physics-informed network notebooks</Link> I learnt from.
          </p>
        </section>

        <section className="band" aria-labelledby="factor">
          <h2 id="factor">Factor 143</h2>
          <p className="band__lede">
            Keep doubling from 1, and write down only what’s left after dividing by 143. The list repeats. Here it’s woven
            in rows, with every 1 in red. Drag the edge until the red hangs straight, and you have both factors.
          </p>
          <Factor />
          <p className="caption">
            Finding that repeat is the part of Shor’s algorithm that needs a quantum computer. Here the list was written
            out first, which nobody could do for the numbers that guard a bank.{' '}
            <Link href="/work/yquantum-2025-yale">Our version</Link> at YQuantum 2025 split 15. For 143 it would have
            needed 41 qubits, more than we could use.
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
            My 2022 preprint tried <Link href="/work/hopfield-networks-and-tsp">Hopfield networks</Link> on the same
            problem. This is a simpler method.
          </p>
        </section>

        <section className="band" aria-labelledby="more">
          <h2 id="more">Also here</h2>
          <ul role="list" className="texts texts--wide">
            <li>
              <Link href="/work/cuda-blackwell-labs" className="texts__title">
                A corridor of memory
              </Link>
              <p>How fast a GPU copies data, as light that falls off a cliff.</p>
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
              <p>My own software, and the two tools I use to make things move.</p>
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
