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
        <PageHead title="About" print="shore">
          <div>
            {ABOUT.opening.map((paragraph, k) => (
              <p key={paragraph} className={k ? undefined : 'head__lede'}>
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

        <section className="band facts" aria-labelledby="privacy">
          <div>
            <h2 id="privacy">Privacy</h2>
            <p>
              This site has no analytics and sets no cookies. Your browser remembers whether you picked the light or the dark version, and nothing else. The{' '}
              <Link href="/doomscroll">Doomscroll</Link> also fetches stills from YouTube and clips from Hugging Face and NASA. They see your IP address when it does, as GitHub does for every page here. YouTube’s player loads only if
              you press Play. It may store data on your device, and then <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube’s terms</a> and <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google’s privacy policy</a> apply.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
