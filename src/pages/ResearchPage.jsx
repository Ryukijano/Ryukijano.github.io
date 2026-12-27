import { useState } from 'react';
import PageHead from '../components/PageHead';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { ACADEMIC_BIO, ACADEMIC_PROFILES } from '../data/bio';
import { DIRECTIONS, FOUNDATION } from '../data/directions';
import { CV_URL, findProject } from '../data/portfolio';
import { MILESTONES, PUBLICATIONS } from '../data/publications';
import Link from '../lib/Link';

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

const Projects = ({ label, slugs }) => (
  <p className="print__pub-note">
    {label}:{' '}
    {slugs.map((slug, index) => (
      <span key={slug}>
        {index > 0 ? ', ' : null}
        <Link href={`/work/${slug}`}>{findProject(slug).title}</Link>
      </span>
    ))}
  </p>
);

const PAPERS = [
  { heading: 'Peer-reviewed paper', type: 'conference' },
  { heading: 'Preprints', type: 'preprint' },
];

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
            <h2>Questions I work on</h2>
            <ul role="list" className="texts texts--wide">
              {DIRECTIONS.map((direction) => (
                <li key={direction.title}>
                  <div>
                    <h3 className="texts__title">{direction.question}</h3>
                    <img className="direction-plate" src={direction.opticalPlate} alt="" width="1120" height="480" loading="lazy" decoding="async" />
                  </div>
                  <div>
                    <p>{direction.detail}</p>
                    <Projects label="Now" slugs={direction.now} />
                    <Projects label="Earlier" slugs={direction.earlier} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="print__section">
            <h2>{FOUNDATION.title}</h2>
            <p>{FOUNDATION.detail}</p>
            <Projects label="Projects" slugs={FOUNDATION.projects} />
          </section>

          {PAPERS.map(({ heading, type }) => (
            <section key={type} className="print__section">
              <h2>{heading}</h2>
              <ul role="list" className="print__pubs">
                {PUBLICATIONS.filter((pub) => pub.type === type).map((pub) => (
                  <PublicationEntry key={pub.title} pub={pub} />
                ))}
              </ul>
            </section>
          ))}

          <section className="print__section">
            <h2>Milestones</h2>
            <ul role="list" className="print__timeline">
              {MILESTONES.map((entry) => (
                <li key={entry.title}>
                  <span>{entry.year}</span>
                  <Link href={`/work/${entry.slug}`}>{entry.title}</Link>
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
