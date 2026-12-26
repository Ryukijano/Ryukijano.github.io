import PageHead from '../components/PageHead';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import Workbench from '../components/Workbench';
import { allProjects, byYearDescWhenPresent } from '../data/portfolio';
import { TOOLS } from '../data/tools';
import Link from '../lib/Link';

const GUIDE = 'https://github.com/Ryukijano/ryukijano.github.io/tree/main/src/kinetic';

const MINE = allProjects()
  .filter(({ kind }) => kind === 'software')
  .sort(byYearDescWhenPresent);

const list = (items) => `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

export default function ToolsPage() {
  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route">
        <PageHead title="Tools" print="signal">
          <p className="head__lede">
            Software I have written, a drawing program to take apart in the page, and other people’s tools that I use.
          </p>
        </PageHead>

        <section className="band" aria-labelledby="mine">
          <div className="band__head">
            <h2 id="mine">Software I’ve written</h2>
            <Link href="/work">All projects</Link>
          </div>
          <ul role="list" className="texts">
            {MINE.map((project) => (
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

        <section className="band" aria-labelledby="own">
          <div className="band__head">
            <h2 id="own">A drawing is a small program</h2>
            <Link href="/studio">All the drawings</Link>
          </div>
          <p className="band__lede">
            It is handed a sheet of paper and a time, and it draws that moment. That is the whole contract, and it is
            why one program can play on a page, be dragged backwards, print its own still and be rendered as a film.
            This is all of the shortest one. Change a number and the sea will follow.
          </p>
          <Workbench />
          <p className="caption">
            <code>s</code> is the sheet, 640 by 400, and <code>t</code> is the time in seconds. There are five inks,{' '}
            <code>paper</code>, <code>ink</code>, <code>muted</code>, <code>faint</code> and <code>seal</code>, so that
            a drawing works on light paper and on dark. The rest is in{' '}
            <a href={GUIDE} target="_blank" rel="noopener noreferrer">
              the guide beside the code
            </a>
            .
          </p>
        </section>

        <section className="band" aria-labelledby="others">
          <h2 id="others">Other people’s software</h2>
          <ul role="list" className="texts">
            {TOOLS.map((tool) => (
              <li key={tool.name}>
                <a href={tool.href} target="_blank" rel="noopener noreferrer" className="texts__title">
                  {tool.name}
                </a>
                <p>
                  {tool.what} It needs {list(tool.needs)}. {tool.scope}
                </p>
                <span className="catalog__lane">{tool.needs[0]}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
