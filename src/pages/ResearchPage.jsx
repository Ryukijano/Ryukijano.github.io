import { useState } from 'react';
import PageHead from '../components/PageHead';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { ACADEMIC_BIO, ACADEMIC_PROFILES } from '../data/bio';
import { CV_URL } from '../data/portfolio';
import { EDUCATION, PUBLICATIONS, RESEARCH_INTERESTS, RESEARCH_TIMELINE } from '../data/publications';

function CopyBibtex({ text }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" onClick={copy} className="print__ghost">
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function PublicationEntry({ pub }) {
  const doiHref = pub.doi ? `https://doi.org/${pub.doi}` : null;

  return (
    <li className="print__pub">
      {pub.authors.join(', ')}. {pub.title}. <em>{pub.venue}</em>, {pub.year}.
      {pub.pdfUrl ? (
        <>
          {' '}
          <a href={pub.pdfUrl} target="_blank" rel="noopener noreferrer">
            [pdf]
          </a>
        </>
      ) : null}
      {doiHref ? (
        <>
          {' '}
          <a href={doiHref} target="_blank" rel="noopener noreferrer">
            [doi]
          </a>
        </>
      ) : null}
      {pub.codeUrl ? (
        <>
          {' '}
          <a href={pub.codeUrl} target="_blank" rel="noopener noreferrer">
            [code]
          </a>
        </>
      ) : null}
      {pub.note ? <div className="print__pub-note">{pub.note}</div> : null}
      <div className="print__pub-note">
        <details>
          <summary>BibTeX</summary>
          <pre>{pub.bibtex}</pre>
          <CopyBibtex text={pub.bibtex} />
        </details>
      </div>
    </li>
  );
}

const HEADER_LINKS = [
  { href: CV_URL, label: 'CV' },
  { href: ACADEMIC_PROFILES.orcid, label: 'ORCID' },
  { href: ACADEMIC_PROFILES.googleScholar, label: 'Google Scholar' },
  { href: ACADEMIC_PROFILES.github, label: 'GitHub' },
].filter((item) => item.href);

export default function ResearchPage() {
  return (
    <div className="home">
      <SiteNav />

      <main id="main" tabIndex={-1} className="route">
        <PageHead title="Research" print="cloud">
          <p className="head__lede">{ACADEMIC_BIO.statement}</p>
          <p className="print__role">{ACADEMIC_BIO.role}</p>
          <p className="print__links">
            {HEADER_LINKS.map((item, index) => (
              <span key={item.label}>
                {index > 0 ? <span aria-hidden="true"> · </span> : null}
                <a href={item.href} target="_blank" rel="noopener noreferrer">
                  {item.label}
                </a>
              </span>
            ))}
          </p>
        </PageHead>
        <div className="band sheet">

        <section className="print__section">
          <h2>Papers</h2>
          <ul role="list" className="print__pubs">
            {PUBLICATIONS.map((pub) => (
              <PublicationEntry key={pub.title} pub={pub} />
            ))}
          </ul>
        </section>

        <section className="print__section">
          <h2>Research interests</h2>
          <p>{RESEARCH_INTERESTS.join(', ')}.</p>
        </section>

        <section className="print__section">
          <h2>Education</h2>
          <ul role="list" className="print__stack">
            {EDUCATION.map((entry) => (
              <li key={entry.title}>
                <div>{entry.title}</div>
                <div>{entry.org}</div>
                <div>{entry.years}</div>
                {entry.note ? <div className="print__note">{entry.note}</div> : null}
              </li>
            ))}
          </ul>
        </section>

        <section className="print__section">
          <h2>Timeline</h2>
          <ul role="list" className="print__timeline">
            {RESEARCH_TIMELINE.map((entry) => (
              <li key={`${entry.year}-${entry.title}`}>
                <span>{entry.year}</span>
                <span>
                  {entry.title}
                  {entry.org ? <>, {entry.org}</> : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
