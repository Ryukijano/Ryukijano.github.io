import Contact from '../components/Contact';
import Drawing from '../components/Drawing';
import Print from '../components/Print';
import Published from '../components/Published';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import Story from '../components/Story';
import { SurfaceCode } from '../components/SurfaceCode';
import { ACADEMIC_PROFILES, HOME_BIO, HOME_STORY } from '../data/bio';
import { DIRECTIONS, FOUNDATION } from '../data/directions';
import { KINDS, findProject, projectFigures } from '../data/portfolio';
import { HERO, HERO_ALT } from '../data/prints';
import { SELECTED } from '../data/selected';
import Link from '../lib/Link';
import { useHeld, useMotion, useTheme } from '../lib/motion';

const HERO_STILLS = Object.entries(HERO).map(([stock, id]) => ({ stock, id, alt: HERO_ALT[stock] }));

const PROFILES = [
  { label: 'GitHub', href: ACADEMIC_PROFILES.github },
  { label: 'Hugging Face', href: ACADEMIC_PROFILES.huggingface },
  { label: 'Google Scholar', href: ACADEMIC_PROFILES.googleScholar },
  { label: 'ORCID', href: ACADEMIC_PROFILES.orcid },
];

/** A project's figure at the size of a pick: a live drawing, or something recorded, moving if it was. */
function PickFigure({ figure }) {
  const playing = useMotion();
  const held = useHeld();
  if (figure.kind === 'drawing') return <Drawing figure={figure} />;
  const { src, poster, width, height, alt } = figure;
  return (
    <picture>
      {poster && !playing ? <source media="(prefers-reduced-motion: reduce)" srcSet={poster} /> : null}
      <img src={held && poster ? poster : src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
    </picture>
  );
}

function Selected({ item }) {
  const project = findProject(item.slug);
  return (
    <li className="pick">
      <div className="pick__figure">
        <PickFigure figure={projectFigures(project)[(item.figure ?? 1) - 1]} />
      </div>
      <div className="pick__text">
        <h3 className="pick__title">
          <Link href={`/work/${item.slug}`}>{item.title}</Link>
        </h3>
        <span className="catalog__lane">{KINDS[project.kind]}</span>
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

        <section className="band" aria-labelledby="now">
          <div className="band__head">
            <h2 id="now">What I work on</h2>
            <Link href="/research">The questions behind it</Link>
          </div>
          <p className="band__lede">{HOME_BIO.role}</p>
          <ul role="list" className="direction-grid">
            {DIRECTIONS.map((direction) => (
              <li key={direction.title}>
                <h3 className="texts__title">{direction.title}</h3>
                <p>{direction.line}</p>
                <img className="direction-plate" src={direction.opticalPlate} alt="" width="1120" height="480" loading="lazy" decoding="async" />
              </li>
            ))}
          </ul>
          <p className="caption">{FOUNDATION.line}</p>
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
          <p className="caption">
            Also from 2025: one of four finalists in the{' '}
            <Link href="/work/city-of-london-quantum-hackathon">Lord Mayor’s Quantum Hackathon</Link>, and first prize
            among the virtual participants in the Quantum Rings challenge at{' '}
            <Link href="/work/yquantum-2025-yale">YQuantum</Link>.
          </p>
        </section>

        <section className="band" aria-labelledby="story">
          <div className="band__head">
            <h2 id="story">How I got here</h2>
            <Link href="/about">About me</Link>
          </div>
          <Story>
            {HOME_STORY.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <p>
              <Link href="/notes/beige-pc">Read the long version</Link>
            </p>
          </Story>
        </section>

        <section className="band" aria-labelledby="writing">
          <div className="band__head">
            <h2 id="writing">Recent writing</h2>
            <Link href="/writing">All writing</Link>
          </div>
          <Published />
        </section>

        <Print id="savanna" className="strip" lens />

        <section className="band" aria-labelledby="play">
          <div className="band__head">
            <h2 id="play">Try to fool the decoder</h2>
            <Link href="/playground">More experiments</Link>
          </div>
          <p className="band__lede">
            Quantum computers fix errors they are not allowed to look at. Each circle is a qubit. Flip a few, and a
            decoder will guess what you did from the parity checks that light up. Two flips never beat it. Three can.
          </p>
          <SurfaceCode />
          <p className="caption">
            A distance-five surface code with bit-flip errors only and perfect checks, decoded by exact minimum-weight matching.
            Real devices have noisy checks. My{' '}
            <Link href="/work/quantum-error-correction">error-correction work</Link> uses Stim. Every drawn figure can be
            taken apart in <Link href="/studio">the studio</Link>.
          </p>
        </section>

        <section className="band" aria-labelledby="contact">
          <h2 id="contact">Get in touch</h2>
          <Contact />
          <p className="band__lede">
            My code and models are on{' '}
            {PROFILES.map(({ label, href }, index) => (
              <span key={label}>
                {['', ' and ', ', and my papers on ', ' and '][index]}
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              </span>
            ))}
            .
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
