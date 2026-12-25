import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import Story from '../components/Story';
import { ACADEMIC_BIO, ELSEWHERE } from '../data/bio';
import { CV_URL } from '../data/portfolio';
import { EDUCATION } from '../data/publications';
import Link from '../lib/Link';

export default function AboutPage() {
  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route">
        <section className="band band--first">
          <h1 className="head__title">About</h1>
          <Story>
            <p>I’m Gyanateet. That’s me at the beige PC, a few years before any of this.</p>
            <p>
              Games and graphics got me into computers, and wanting to know how a picture gets made has kept me there.
              The question I keep coming back to is what a model can learn by watching: whether it can tell what is
              happening in a video, and guess what comes next.
            </p>
            <p>
              Beside that it is CUDA, simulation and quantum circuits, some of them still written by hand. I am a
              research technician at the University of Leeds.
            </p>
            <p>
              <Link href="/notes/beige-pc">The long version</Link> · <a href={CV_URL}>CV</a>
            </p>
          </Story>
        </section>

        <section className="band facts" aria-label="Now and before">
          <div>
            <h2>Now</h2>
            <p>{ACADEMIC_BIO.role}</p>
            <p>Co-founder of Quantum Buddies, with Sid Iliyasu and Dat Chi Le</p>
            <p>NVIDIA GeForce Student Ambassador since 2023, running CUDA and AI workshops</p>
          </div>
          <div>
            <h2>Studied</h2>
            {EDUCATION.map((entry) => (
              <p key={entry.title}>
                {entry.title}, {entry.org}, {entry.years}
              </p>
            ))}
          </div>
        </section>

        <section className="band" aria-labelledby="elsewhere">
          <h2 id="elsewhere">Elsewhere</h2>
          <dl className="elsewhere">
            {ELSEWHERE.map((group) => (
              <div key={group.label}>
                <dt>{group.label}</dt>
                <dd>
                  {group.links.map((link) => (
                    <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                      {link.label}
                    </a>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
