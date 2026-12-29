import Contact from '../components/Contact';
import Drawing from '../components/Drawing';
import Lamp from '../components/Lamp';
import Optic from '../components/Optic';
import Print from '../components/Print';
import Published from '../components/Published';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import Story from '../components/Story';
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

function Selected({ item, lit }) {
  const project = findProject(item.slug);
  return (
    <li className="pick">
      <div className="pick__figure">
        <PickFigure figure={projectFigures(project)[(item.figure ?? 1) - 1]} />
        {lit ? <Lamp kind="round" /> : null}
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
          <Print id={HERO[theme]} stills={HERO_STILLS} className="hero__print" controls lens lit="foot" />
          <div className="hero__text">
            <h1 className="hero__name">
              Gyanateet Dutta
            </h1>
            <div>
              <p className="hero__lede">{HOME_BIO.statement}</p>
              <p className="hero__first">
                {first.lead} <Link href={first.href}>{first.text}</Link>.
              </p>
            </div>
          </div>
        </section>

        <section className="band" aria-labelledby="now">
          <div className="band__head">
            <h2 id="now">What I work on</h2>
            <Link href="/research">The questions behind it</Link>
          </div>
          <p className="band__lede">{HOME_BIO.role}</p>
          <ul role="list" className="texts texts--wide">
            {DIRECTIONS.map((direction) => (
              <li key={direction.title}>
                <h3 className="texts__title">{direction.title}</h3>
                <p>{direction.line}</p>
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
            {SELECTED.map((item, i) => (
              <Selected key={item.slug} item={item} lit={i === 0} />
            ))}
          </ul>
          <p className="caption">
            Also from 2025: one of four finalists in the{' '}
            <Link href="/work/city-of-london-quantum-hackathon">Lord Mayor’s Quantum Hackathon</Link>, and first prize
            among the virtual participants in the Quantum Rings challenge at{' '}
            <Link href="/work/yquantum-2025-yale">YQuantum</Link>.
          </p>
        </section>

        <section className="band" aria-labelledby="play">
          <div className="band__head">
            <h2 id="play">Watch a small error grow</h2>
            <Link href="/playground">More experiments</Link>
          </div>
          <p className="band__lede">
            A model that predicts the next moment has to start from its own last answer. Here are three copies of one
            cloth. Where they agree it is white, and where they have drifted apart it splits into colour.
          </p>
          <Optic id="cloth" />
          <p className="caption">
            The networks in <Link href="/work/warpphysics">WarpPhysics</Link> have this problem, and so does any model that
            plans from its own predictions. There are more moving drawings in <Link href="/studio">the studio</Link>.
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

        <Optic id="water" strip />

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
