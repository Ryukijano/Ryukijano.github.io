import Atmosphere from '../components/Atmosphere';
import PinnedFigure from '../components/PinnedFigure';
import Print from '../components/Print';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { allProjects, projectSubject, projectYear, projectFigures, relatedProjects } from '../data/portfolio';
import { stripFor } from '../data/prints';
import Link from '../lib/Link';
import { useArticle } from '../lib/article';
import NotFoundPage from './NotFoundPage';

// One margin motif per subject, in the same box, ink and opacity.
const MOTIF = { ai: 'film', quantum: 'lattice' };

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

/** Pull a trailing "Scope: …" sentence out so it is shown once, labelled. */
function splitScope(text) {
  const match = text.match(/\s*Scope:\s*([\s\S]+)$/);
  if (!match) return { body: text.trim(), scope: null };
  return { body: text.slice(0, match.index).trim(), scope: match[1].trim() };
}

function paragraphs(text) {
  const sentences = text.split(/(?<=[a-z0-9)\]”"][.!?])\s+(?=[A-Z“"(])/).filter(Boolean);
  if (sentences.length <= 4) return [text];
  const cut = Math.ceil(sentences.length / 2);
  return [sentences.slice(0, cut).join(' '), sentences.slice(cut).join(' ')];
}

function Figure({ figure, index }) {
  return <PinnedFigure figure={figure} index={index} />;
}

/**
 * A long-form case study: the compiled Markdown in chunks, with the project's
 * figures placed where the text calls for them (<!-- figure N -->). Figures
 * the text never places follow it, as on a short case study.
 */
function Article({ article, plates }) {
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
          </div>
        );
      })}
      {plates.map((figure, index) =>
        placed.has(index + 1) ? null : <Figure key={figure.src} figure={figure} index={index + 1} />,
      )}
    </>
  );
}

export default function CaseStudyPage({ project }) {
  const article = useArticle(project?.slug);

  if (!project) return <NotFoundPage />;

  const year = projectYear(project);
  const subject = projectSubject(project);
  const tags = Array.isArray(project.tags) ? project.tags.filter(Boolean) : [];
  const links = collectLinks(project);
  const { body, scope } = splitScope(project.fullDesc || project.desc || '');
  const aside = project.note || scope;
  const related = relatedProjects(project);
  const plates = projectFigures(project);
  const all = allProjects();
  const index = all.findIndex((item) => item.slug === project.slug);
  const next = all[(index + 1) % all.length];

  return (
    <div className="print">
      <Atmosphere variant="quiet" motif={MOTIF[project.subject]} />
      <SiteNav />

      <article id="main" tabIndex={-1} className="route print__body print__body--narrow">
        <p className="print__crumb">
          <Link href="/work">Work</Link>
        </p>

        {year != null || subject ? (
          <p className="cartouche">
            {year != null ? <span>{year}</span> : null}
            {subject ? (
              <span>
                <Link href={`/work?subject=${project.subject}`}>{subject}</Link>
              </span>
            ) : null}
            {article ? <span>{article.minutes} min read</span> : null}
          </p>
        ) : null}

        <h1 className="print__title">{project.title}</h1>

        {project.role ? <p className="print__role print__role--italic">{project.role}</p> : null}

        {article ? <Article article={article} plates={plates} /> : null}

        {/* No article: the short account. While an article is loading on a
            client-side navigation (undefined), nothing, so the page does not
            show one text and then swap it for another. */}
        {article === null && body ? (
          <div className="print__body-copy">
            {paragraphs(body).map((para, index) => (
              <p key={index}>{para}</p>
            ))}
          </div>
        ) : null}

        {article === null
          ? plates.map((figure, index) => <Figure key={figure.src} figure={figure} index={index + 1} />)
          : null}

        {aside ? (
          <aside className="scope">
            <span className="scope__label">Scope</span>
            <p>{aside}</p>
          </aside>
        ) : null}

        {tags.length > 0 || links.length > 0 ? (
          <dl className="print__meta">
            {tags.length > 0 ? (
              <div>
                <dt>Stack</dt>
                <dd>{tags.join(', ')}</dd>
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

        {related.length > 0 ? (
          <section className="print__section">
            <h2 className="print__also">Also</h2>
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
        <Print id={stripFor(index)} className="strip strip--short" lens />
      </nav>
      <SiteFooter />
    </div>
  );
}
