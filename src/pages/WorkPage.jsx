import { useEffect, useRef, useState } from 'react';
import Print from '../components/Print';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { DATA, KINDS, SUBJECTS, allProjects, isFeatured, projectYear, withinYear } from '../data/portfolio';
import { YEAR_PRINTS } from '../data/prints';
import Link from '../lib/Link';

const PROJECTS = allProjects();
const FILTERS = [{ id: null, label: 'Everything' }, ...SUBJECTS].map((filter) => ({
  ...filter,
  count: filter.id ? PROJECTS.filter((p) => p.subjects.includes(filter.id)).length : PROJECTS.length,
}));

const fromAddress = () => {
  const asked = new URLSearchParams(window.location.search).get('subject');
  return SUBJECTS.some(({ id }) => id === asked) ? asked : null;
};

function byYear(projects) {
  const groups = new Map();
  for (const project of projects) {
    const year = projectYear(project) ?? 'undated';
    groups.set(year, [...(groups.get(year) ?? []), project]);
  }
  const rank = (year) => (year === 'undated' ? 0 : year);
  return [...groups].sort(([a], [b]) => rank(b) - rank(a)).map(([year, rows]) => [year, rows.sort(withinYear)]);
}

export default function WorkPage({ id: initial = null }) {
  const [subject, setSubject] = useState(initial);
  const [year, setYear] = useState(null);
  const list = useRef(null);
  const groups = byYear(PROJECTS.filter((p) => !subject || p.subjects.includes(subject)));
  const shown = groups.some(([y]) => String(y) === year) ? year : String(groups[0][0]);

  // The address can ask for a subject (/work?subject=quantum), and so can Back.
  useEffect(() => {
    const read = () => {
      if (window.location.pathname.startsWith('/work')) setSubject(fromAddress());
    };
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);

  function choose(next) {
    setSubject(next);
    window.history.replaceState(null, '', next ? `/work?subject=${next}` : '/work');
  }

  // Whichever year crosses the middle of the window chooses the print.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setYear(entry.target.dataset.year)),
      { rootMargin: '-45% 0px -54% 0px' },
    );
    list.current.querySelectorAll('[data-year]').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [subject]);

  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route work">
        <Print id={YEAR_PRINTS[shown]} className="work__print" lens />
        <div className="work__list" ref={list}>
          <h1 className="head__title">Work</h1>
          <div className="filters" role="group" aria-label="Show projects in">
            {FILTERS.map(({ id, label, count }) => (
              <button key={label} type="button" aria-pressed={subject === id} onClick={() => choose(id)}>
                {label} <span>{count}</span>
              </button>
            ))}
          </div>
          <p className="work__about" role="status">
            {subject ? DATA[subject].desc : 'Papers, software, experiments, hackathon entries and exercises, each marked as what it is. By year, with the larger projects first.'}
          </p>

          {groups.map(([y, rows]) => (
            <section key={y} data-year={y} aria-label={y === 'undated' ? 'Undated work' : `Work from ${y}`}>
              <h2 className="work__year">{y === 'undated' ? 'Undated' : y}</h2>
              <ul role="list" className="catalog__rows">
                {rows.map((project) => (
                  <li key={project.slug} className={`catalog__row${isFeatured(project) ? ' is-featured' : ''}`}>
                    <Link href={`/work/${project.slug}`} className="catalog__title">
                      {project.title}
                    </Link>
                    <span className="catalog__lane">{KINDS[project.kind]}</span>
                    <p className="catalog__desc">{project.desc}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
