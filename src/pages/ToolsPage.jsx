import PageHead from '../components/PageHead';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { allProjects, byYearDescWhenPresent } from '../data/portfolio';
import { TOOLS } from '../data/tools';
import Link from '../lib/Link';

const MINE = allProjects()
  .filter(({ kind }) => kind === 'software')
  .sort(byYearDescWhenPresent);

const list = (items) => `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

export default function ToolsPage() {
  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route">
        <PageHead title="Tools" print="agate">
          <p className="head__lede">Software I’ve written that you can run yourself, and two tools by other people for making video from code.</p>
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
