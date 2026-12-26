import Contact from '../components/Contact';
import PageHead from '../components/PageHead';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { ABOUT } from '../data/about';
import { ELSEWHERE } from '../data/bio';
import { CV_URL } from '../data/portfolio';
import Link from '../lib/Link';

const Fact = ({ title, lines }) => (
  <div>
    <h2>{title}</h2>
    {lines.map((line) => (
      <p key={line}>{line}</p>
    ))}
  </div>
);

export default function AboutPage() {
  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route">
        <PageHead title="About" print="shore" tall>
          <div>
            {ABOUT.opening.map((paragraph, index) => (
              <p key={paragraph} className={index ? undefined : 'head__lede'}>
                {paragraph}
              </p>
            ))}
            <p>
              <Link href="/notes/beige-pc">How I got here</Link> · <a href={CV_URL}>CV</a>
            </p>
          </div>
        </PageHead>

        <section className="band facts" aria-label="Now, before and outside work">
          <Fact title="Now" lines={ABOUT.now} />
          <Fact title="Studied" lines={ABOUT.studied} />
          <Fact title="Otherwise" lines={ABOUT.outside} />
        </section>

        <section className="band" aria-labelledby="elsewhere">
          <h2 id="elsewhere">Get in touch</h2>
          <Contact />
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
