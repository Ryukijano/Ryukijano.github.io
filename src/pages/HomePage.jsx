import Contact, { Reach } from '../components/Contact';
import Drawing from '../components/Drawing';
import Lamp from '../components/Lamp';
import Optic from '../components/Optic';
import Print from '../components/Print';
import Published from '../components/Published';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import Story from '../components/Story';
import { ABOUT } from '../data/about';
import { ACADEMIC_PROFILES, HOME_BIO, HOME_STORY } from '../data/bio';
import { DIRECTIONS } from '../data/directions';
import { KINDS, findProject, projectFigures, projectYear } from '../data/portfolio';
import { HERO, HERO_ALT } from '../data/prints';
import { ALSO, SELECTED } from '../data/selected';
import Link from '../lib/Link';
import { useChoice, useTheme } from '../lib/motion';
import { unbroken } from '../lib/unbroken';

const HERO_STILLS = Object.entries(HERO).map(([stock, id]) => ({ stock, id, alt: HERO_ALT[stock] }));

const PROFILES = [
  { label: 'GitHub', href: ACADEMIC_PROFILES.github },
  { label: 'Hugging Face', href: ACADEMIC_PROFILES.huggingface },
  { label: 'Google Scholar', href: ACADEMIC_PROFILES.googleScholar },
  { label: 'ORCID', href: ACADEMIC_PROFILES.orcid },
];

/** A project's figure at the size of a pick: a live drawing, or something recorded, moving if it was. */
function PickFigure({ figure }) {
  const playing = useChoice();
  if (figure.kind === 'drawing') return <Drawing figure={figure} />;
  const { src, poster, phone, ground, width, height, alt } = figure;
  return (
    <picture>
      {poster && !playing ? <source media="(prefers-reduced-motion: reduce)" srcSet={poster} /> : null}
      {phone ? <source media="(max-width: 720px)" srcSet={phone.src} width={phone.width} height={phone.height} /> : null}
      <img
        className={ground ? 'is-letterboxed' : undefined}
        style={ground ? { backgroundColor: ground } : undefined}
        src={poster && playing === false ? poster : src}
        alt={phone?.alt ?? alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
      />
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
          <Link href={`/work/${item.slug}`}>{unbroken(item.title)}</Link>
        </h3>
        <span className="catalog__lane">{KINDS[project.kind]}</span>
        <p>{item.text}</p>
        <p className="pick__part">
          <span>My part:</span> {project.role}
        </p>
        <p className="pick__links">
          {project.links.slice(0, 2).map(({ href, label }) => (
            <a key={href} href={href} aria-label={`${label}, ${project.title}`} target="_blank" rel="noopener noreferrer">
              {label}
            </a>
          ))}
        </p>
      </div>
      <p className="pick__result">
        <strong>{item.number}</strong> {item.scope}
      </p>
    </li>
  );
}

export default function HomePage() {
  const theme = useTheme();
  const { person } = HOME_BIO;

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
                {person.lead} <Link href={person.href}>{person.text}</Link>
                {person.end}
              </p>
              <p className="hero__first">
                You can write to me <Reach />.
              </p>
            </div>
          </div>
        </section>

        <section className="band" aria-labelledby="now">
          <div className="band__head">
            <h2 id="now">What I work on</h2>
            <Link href="/research">The questions behind it</Link>
          </div>
          <ul role="list" className="texts texts--wide">
            {DIRECTIONS.map((direction) => (
              <li key={direction.title}>
                <h3 className="texts__title">{direction.title}</h3>
                <p>{direction.line}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="band" aria-labelledby="selected">
          <div className="band__head">
            <h2 id="selected">Selected work</h2>
            <Link href="/work">All projects</Link>
          </div>
          <p className="band__lede">{HOME_BIO.common}</p>
          <ul role="list" className="picks">
            {SELECTED.map((item, i) => (
              <Selected key={item.slug} item={item} lit={i === 0} />
            ))}
          </ul>
          <ul role="list" className="texts">
            {ALSO.map(({ slug, title, text }) => {
              const project = findProject(slug);
              return (
                <li key={slug}>
                  <Link href={`/work/${slug}`} className="texts__title">
                    {unbroken(title)}
                  </Link>
                  <p>{text}</p>
                  <span className="catalog__lane">
                    {KINDS[project.kind]}, {projectYear(project)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="band" aria-labelledby="story">
          <div className="band__head">
            <h2 id="story">How I got here</h2>
            <Link href="/about">About me</Link>
          </div>
          <Story>
            {[...HOME_STORY, ...ABOUT.outside].map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <p>
              <Link href="/notes/beige-pc">Read the long version</Link>
            </p>
          </Story>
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
            plans from its own predictions.
          </p>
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
          <h2 id="contact">Where to find me</h2>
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
