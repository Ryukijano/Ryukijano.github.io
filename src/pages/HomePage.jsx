import Drawing, { Wall } from '../components/Drawing';
import Print from '../components/Print';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import Story from '../components/Story';
import { SurfaceCode } from '../components/SurfaceCode';
import { HOME_BIO } from '../data/bio';
import { findProject, projectFigures } from '../data/portfolio';
import { HERO, HERO_ALT } from '../data/prints';
import { SELECTED } from '../data/selected';
import Link from '../lib/Link';
import { useTheme } from '../lib/motion';

const HERO_STILLS = Object.entries(HERO).map(([stock, id]) => ({ stock, id, alt: HERO_ALT[stock] }));

function Selected({ item }) {
  const figure = projectFigures(findProject(item.slug))[(item.figure ?? 1) - 1];
  return (
    <li className="pick">
      <div className="pick__figure">
        {item.still ? (
          <img
            src={item.still}
            alt={figure.alt}
            width={figure.width}
            height={figure.height}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <Drawing figure={figure} />
        )}
      </div>
      <div className="pick__text">
        <h3 className="pick__title">
          <Link href={`/work/${item.slug}`}>{item.title}</Link>
        </h3>
        <p>{item.text}</p>
      </div>
      <p className="pick__result">
        <strong>{item.number}</strong> {item.scope}
      </p>
    </li>
  );
}

export default function HomePage() {
  const theme = useTheme();
  const { first } = HOME_BIO;

  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route">
        <section className="hero">
          <div className="hero__text">
            <h1 className="hero__name">
              Gyanateet <br />
              Dutta
            </h1>
            <p className="hero__lede">{HOME_BIO.statement}</p>
            <p className="hero__first">
              {first.lead} <Link href={first.href}>{first.text}</Link>.
            </p>
          </div>
          <Print id={HERO[theme]} stills={HERO_STILLS} className="hero__print" controls lens />
        </section>

        <section className="band" aria-labelledby="selected">
          <div className="band__head">
            <h2 id="selected">Selected work</h2>
            <Link href="/work">All projects</Link>
          </div>
          <ul role="list" className="picks">
            {SELECTED.map((item) => (
              <Selected key={item.slug} item={item} />
            ))}
          </ul>
        </section>

        <section className="band" aria-labelledby="story">
          <div className="band__head">
            <h2 id="story">A picture is something you build</h2>
          </div>
          <Story>
            <p>
              That’s me at the beige PC, wondering how the picture on the screen gets made. I still do, and the only
              way I have found to answer it is to build one. So far I have tried it from ten photographs of a burnt
              mill, from a CUDA kernel, and from a camera inside a patient.
            </p>
            <p>
              <Link href="/notes/beige-pc">Read the long version</Link>
            </p>
          </Story>
        </section>

        <section className="band" aria-labelledby="wall">
          <div className="band__head">
            <h2 id="wall">Thirty drawings that draw themselves</h2>
            <Link href="/studio">Open the studio</Link>
          </div>
          <p className="band__lede">
            Every method on this site has a picture, and every picture is a small program that can draw any moment of
            itself. <span className="for-pointers">Run the pointer across one and watch.</span> In the studio you can
            turn the numbers inside them, and take a frame or a film away.
          </p>
          <Wall close />
        </section>

        <Print id="savanna" className="strip" lens />

        <section className="band" aria-labelledby="play">
          <div className="band__head">
            <h2 id="play">Try to fool the decoder</h2>
            <Link href="/playground">More in the playground</Link>
          </div>
          <p className="band__lede">
            Quantum computers fix errors they are not allowed to look at. Each circle is a qubit. Flip a few, and a
            decoder will guess what you did from the parity checks that light up. Two flips never beat it. Three can.
          </p>
          <SurfaceCode />
          <p className="caption">
            A distance-five surface code with bit-flip errors only and perfect checks, decoded by exact minimum-weight matching.
            Real devices have noisy checks. My{' '}
            <Link href="/work/quantum-error-correction">error-correction experiments</Link> use Stim.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
