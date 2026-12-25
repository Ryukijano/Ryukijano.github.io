import Atmosphere from '../components/Atmosphere';
import PinnedFigure from '../components/PinnedFigure';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { GALLERY_CASE_STUDIES, GALLERY_STUDIES } from '../data/figures';
import { findProject, projectFigures } from '../data/portfolio';
import Link from '../lib/Link';

function caseCard([slug, n]) {
  const project = findProject(slug);
  const figure = projectFigures(project)[n - 1];
  // A recorded loop is held still here: only the drawings move, one at a time.
  const { poster, ...rest } = figure;
  return {
    figure: poster ? { ...rest, src: poster } : figure,
    from: { href: `/work/${slug}`, label: project.title },
  };
}

const CARDS = [...GALLERY_CASE_STUDIES.map(caseCard), ...GALLERY_STUDIES.map((figure) => ({ figure }))];

export default function FiguresPage() {
  return (
    <div className="print print--wide">
      <Atmosphere variant="quiet" />
      <SiteNav />

      <main id="main" tabIndex={-1} className="route print__body print__body--wide">
        <p className="print__crumb">
          <Link href="/playground">Playground</Link>
        </p>
        <header>
          <h1 className="print__title">Pinned figures</h1>
          <p className="print__lede print__lede--muted">
            Six figures from the projects, gathered on one sheet with the captions they have at home. The drawn ones run,
            and each can be stopped and dragged. The last three are drawing exercises, not results. All thirty-one drawings
            are in the <Link href="/studio">studio</Link>.
          </p>
        </header>

        <div className="gallery">
          {CARDS.map(({ figure, from }, i) => (
            <PinnedFigure key={figure.scene ?? figure.src} figure={figure} index={i + 1} from={from} />
          ))}
        </div>

        <nav className="print__foot" aria-label="Other pages">
          <Link href="/studio">Kinetic Studio</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/work">Work</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/tools">Tools</Link>
          <span aria-hidden="true"> · </span>
          <Link href="/">Home</Link>
        </nav>
      </main>
      <SiteFooter />
    </div>
  );
}
