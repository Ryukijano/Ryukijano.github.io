import { useEffect, useState } from 'react';
import PageHead from '../components/PageHead';
import Print from '../components/Print';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { DATA, KINDS, SUBJECTS, allProjects, isFeatured, projectYear, withinYear } from '../data/portfolio';
import { YEAR_PRINTS } from '../data/prints';
import Link from '../lib/Link';
import { unbroken } from '../lib/unbroken';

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
  const groups = byYear(PROJECTS.filter((p) => !subject || p.subjects.includes(subject)));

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

  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route work">
        <PageHead title="Work" print={YEAR_PRINTS[groups[0][0]]}>
          <p className="head__lede" role="status">
            {subject ? DATA[subject].desc : 'Every project worth keeping: papers, software, experiments, hackathon entries and exercises, newest first, with the larger ones at the head of each year.'}
          </p>
          {subject ? null : (
            <p>
              If you only read three, start with <Link href="/work/xraybot">Xraybot</Link>,{' '}
              <Link href="/work/aims-surgical-phase-detection">the ISBI paper</Link> and{' '}
              <Link href="/work/warpphysics">WarpPhysics</Link>.
            </p>
          )}
        </PageHead>
        <div className="work__list">
          <div className="filters" role="group" aria-label="Show projects in">
            {FILTERS.map(({ id, label, count }) => (
              <button key={label} type="button" aria-pressed={subject === id} onClick={() => choose(id)}>
                {label} <span>{count}</span>
              </button>
            ))}
          </div>

          {groups.map(([y, rows], i) => (
            <section key={y} aria-label={y === 'undated' ? 'Undated work' : `Work from ${y}`}>
              {i > 0 ? <Print id={YEAR_PRINTS[y]} className="work__strip" lens lit="foot" /> : null}
              <h2 className="work__year">{y === 'undated' ? 'Undated' : y}</h2>
              <ul role="list" className="catalog__rows">
                {rows.map((project) => (
                  <li key={project.slug} className={`catalog__row${isFeatured(project) ? ' is-featured' : ''}`}>
                    <Link href={`/work/${project.slug}`} className="catalog__title">
                      {project.title}
                    </Link>
                    <span className="catalog__lane">{KINDS[project.kind]}</span>
                    <p className="catalog__desc">{unbroken(project.desc)}</p>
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
