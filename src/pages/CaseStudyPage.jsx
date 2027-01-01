import Optic from '../components/Optic';
import Figure from '../components/Figure';
import Print from '../components/Print';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { KINDS, allProjects, projectSubject, projectYear, projectFigures, relatedProjects } from '../data/portfolio';
import { OPTIC_FOR } from '../data/optics';
import { PROJECT_PRINTS } from '../data/prints';
import Link from '../lib/Link';
import { useArticle } from '../lib/article';
import { FETCHED } from '../lib/pages';
import { unbroken } from '../lib/unbroken';
import NotFoundPage from './NotFoundPage';

function labelFromHref(href) {
  try {
    const host = new URL(href).hostname.replace(/^www\./, '');
    if (host === 'github.com' || host === 'gist.github.com') return 'Code';
    if (host === 'arxiv.org') return 'Paper';
    if (host === 'huggingface.co') return 'Hugging Face';
    return host;
  } catch {
    return 'Link';
  }
}

function collectLinks(project) {
  const seen = new Set();
  const links = [];

  const add = (href, label) => {
    if (!href || href === '#') return;
    if (seen.has(href)) return;
    seen.add(href);
    links.push({ href, label: label || labelFromHref(href) });
  };

  if (Array.isArray(project.links)) {
    for (const item of project.links) {
      if (typeof item === 'string') {
        add(item);
      } else if (item && typeof item === 'object') {
        add(item.href || item.url || item.link, item.label || item.title);
      }
    }
  }

  add(project.liveUrl, 'Live');
  add(project.link);
  return links;
}

/**
 * What the project's page says: the compiled Markdown in chunks, with the project's
 * figures placed where the text calls for them (<!-- figure N -->). Figures
 * the text never places follow it. Figure 0 is the project's optic, or `own`, a figure
 * that only this project has.
 */
function Article({ article, plates, optic, own }) {
  const placed = new Set(article.figures);
  return (
    <>
      {article.chunks.map((html, i) => {
        const n = article.figures[i];
        const figure = n ? plates[n - 1] : null;
        return (
          <div key={i}>
            <div className="print__body-copy article" dangerouslySetInnerHTML={{ __html: html }} />
            {figure ? <Figure figure={figure} index={n} /> : null}
            {n === 0 && optic ? <Optic id={optic} /> : null}
            {n === 0 ? own : null}
          </div>
        );
      })}
      {plates.map((figure, index) =>
        placed.has(index + 1) ? null : <Figure key={index} figure={figure} index={index + 1} />,
      )}
    </>
  );
}

export default function CaseStudyPage({ project }) {
  const article = useArticle(project?.slug);
  const Own = FETCHED[project?.slug];

  if (!project) return <NotFoundPage />;

  const year = projectYear(project);
  const subject = projectSubject(project);
  const tags = Array.isArray(project.tags) ? project.tags.filter(Boolean) : [];
  const links = collectLinks(project);
  const print = PROJECT_PRINTS[project.slug];
  const related = relatedProjects(project);
  const plates = projectFigures(project);
  const all = allProjects();
  const index = all.findIndex((item) => item.slug === project.slug);
  const next = all[(index + 1) % all.length];

  return (
    <div className="print">
      <SiteNav />
      {print ? <Print id={print} className="opening" lens lit="foot" /> : null}

      <article id="main" tabIndex={-1} className="route print__body print__body--narrow">
        <p className="print__crumb">
          <Link href="/work">Work</Link>
        </p>

        <h1 className="print__title">{project.title}</h1>
        <p className="byline">
          {[KINDS[project.kind], year].filter(Boolean).join(', ')},{' '}
          <Link href={`/work?subject=${project.subject}`}>{subject}</Link>
          {article && !article.short ? `, ${article.minutes}\u00a0min\u00a0read` : null}
        </p>

        {/* What came of it, whose work it was and where to check, before the long read. */}
        {project.found || project.role || links.length > 0 ? (
          <dl className="print__meta print__meta--first">
            {project.found ? (
              <div>
                <dt>Result</dt>
                <dd>{unbroken(project.found)}</dd>
              </div>
            ) : null}
            {project.role ? (
              <div>
                <dt>My part</dt>
                <dd>{unbroken(project.role)}</dd>
              </div>
            ) : null}
            {links.length > 0 ? (
              <div>
                <dt>Links</dt>
                <dd>
                  {links.map((item, index) => (
                    <span key={item.href}>
                      {index > 0 ? ', ' : null}
                      <a href={item.href} target="_blank" rel="noopener noreferrer">
                        {item.label}
                      </a>
                    </span>
                  ))}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        {article ? <Article article={article} plates={plates} optic={OPTIC_FOR[project.slug]} own={Own ? <Own /> : null} /> : null}

        {/* Nothing while the text is on its way, so that the page never shows
            one text and then swaps it for another. If it will not come, the
            line from the catalogue stands in. */}
        {article === null ? <Article article={{ chunks: [project.desc], figures: [] }} plates={plates} /> : null}

        {project.note ? (
          <aside className="scope">
            <span className="scope__label">Scope</span>
            <p>{project.note}</p>
          </aside>
        ) : null}

        {tags.length > 0 ? (
          <dl className="print__meta">
            <div>
              <dt>Built with</dt>
              <dd>{tags.join(', ')}</dd>
            </div>
          </dl>
        ) : null}

        {related.length > 0 ? (
          <section className="print__section">
            <h2>Related work</h2>
            <ul role="list" className="work-also">
              {related.map((item) => {
                const itemYear = projectYear(item);
                return (
                  <li key={item.slug}>
                    <span>{itemYear != null ? itemYear : ''}</span>
                    <Link href={`/work/${item.slug}`}>{item.title}</Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </article>
      <nav className="next" aria-label="Next project">
        <Link href={`/work/${next.slug}`}>
          <span>Next project</span>
          <strong>{next.title}</strong>
        </Link>
      </nav>
      <SiteFooter />
    </div>
  );
}
