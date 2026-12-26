import PageHead from '../components/PageHead';
import Published from '../components/Published';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { ARTICLES } from '../content/index.js';
import { NOTES } from '../data/notes';
import { findProject } from '../data/portfolio';
import Link from '../lib/Link';

export default function WritingPage() {
  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route">
        <PageHead title="Writing" print="garden">
          <p className="head__lede">Articles on robot learning and world models, long write-ups of my projects, and one personal essay.</p>
        </PageHead>

        <section className="band" aria-labelledby="published">
          <h2 id="published">Articles</h2>
          <Published />
        </section>

        <section className="band" aria-labelledby="long">
          <h2 id="long">Project write-ups</h2>
          <ul role="list" className="texts">
            {ARTICLES.map(findProject).map((project) => (
              <li key={project.slug}>
                <Link href={`/work/${project.slug}`} className="texts__title">
                  {project.title}
                </Link>
                <p>{project.desc}</p>
                <span className="catalog__lane">{project.year}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="band" aria-labelledby="notes">
          <h2 id="notes">Personal</h2>
          <ul role="list" className="texts">
            {NOTES.map((note) => (
              <li key={note.slug}>
                <Link href={`/notes/${note.slug}`} className="texts__title">
                  {note.title}
                </Link>
                <p>{note.standfirst}</p>
                <span className="catalog__lane">{note.date}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
