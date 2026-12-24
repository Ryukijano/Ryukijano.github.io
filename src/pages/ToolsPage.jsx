import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { TOOLS } from '../data/tools';

const list = (items) => `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

export default function ToolsPage() {
  return (
    <div className="home">
      <SiteNav />
      <main id="main" tabIndex={-1} className="route">
        <header className="head__text">
          <h1 className="head__title">Tools</h1>
          <p className="head__lede">
            Other people’s software that I point my coding agents at, with what each one needs to run.
          </p>
        </header>

        <section className="band">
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
