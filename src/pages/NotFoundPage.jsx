import Atmosphere from '../components/Atmosphere';
import Drawing from '../components/Drawing';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { drawing } from '../data/drawings';
import Link from '../lib/Link';

const WAVES = drawing('study-wave');

/**
 * The one not-found sheet. 404.html is prerendered from it, and a missing
 * project slug renders it too, so what GitHub Pages serves for /work/<typo>
 * is the same markup React hydrates.
 */
export default function NotFoundPage() {
  return (
    <div className="print">
      <Atmosphere variant="quiet" />
      <SiteNav />
      <main id="main" tabIndex={-1} className="route print__body print__body--narrow">
        <p className="print__kicker">404</p>
        <h1 className="print__title" style={{ marginTop: '0.75rem' }}>
          This path isn’t on the site.
        </h1>
        <figure className="plate">
          <Drawing figure={WAVES} />
          <figcaption className="plate__slip">
            <span className="plate__slug">Drawn</span>
            <span>
              Thirteen lines of water, and no page under them.
              <em className="plate__scope"> Decoration, not a result.</em>
            </span>
          </figcaption>
          <span className="plate__kento" aria-hidden="true" />
        </figure>
        <nav className="print__foot" aria-label="Other pages">
          <Link href="/">Home</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/work">Work</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/research">Research</Link>
        </nav>
      </main>
      <SiteFooter />
    </div>
  );
}
