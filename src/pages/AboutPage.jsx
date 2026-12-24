import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import Story from '../components/Story';
import { CV_URL } from '../data/portfolio';
import { ACADEMIC_BIO, EDUCATION, ELSEWHERE } from '../data/publications';
import Link from '../lib/Link';

export default function AboutPage() {
  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route">
        <section className="band band--first">
          <h1 className="head__title">About</h1>
          <Story>
            <p>
              I’m Gyanateet, a research technician at the University of Leeds. That’s me at the beige PC, a few years
              before any of this.
            </p>
            <p>
              Games and graphics got me into computers. Now I keep coming back to video: whether a model can recognise
              the phase of an operation, or guess what comes next. I still like the hands-on side, which means CUDA,
              simulation and writing a quantum circuit by hand.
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
