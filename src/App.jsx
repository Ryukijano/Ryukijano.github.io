import { useEffect, useRef } from 'react';
import Cat from './components/Cat';
import Lamp from './components/Lamp';
import { findNote } from './data/notes';
import { findProject } from './data/portfolio';
import { PROJECT_PRINTS } from './data/prints';
import { resolveRoute } from './lib/navigation';
import { FETCHED } from './lib/pages';
import { routeMeta } from './lib/routeMeta';
import { PathContext, usePath } from './lib/usePath';
import CaseStudyPage from './pages/CaseStudyPage';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';

/** Opens on plain paper. Every other page has a picture, the wrong address too, and takes its light from that. */
function plain({ kind, slug }) {
  if (kind === 'case-study') return Boolean(findProject(slug)) && !Object.hasOwn(PROJECT_PRINTS, slug);
  return kind === 'note' && Boolean(findNote(slug));
}

function Page({ route }) {
  const Fetched = FETCHED[route.kind];
  if (Fetched) return <Fetched id={route.slug ?? route.subject} />;
  switch (route.kind) {
    case 'case-study':
      return <CaseStudyPage project={findProject(route.slug)} />;
    case 'home':
      return <HomePage />;
    default:
      return <NotFoundPage />;
  }
}

function Routed() {
  const path = usePath();
  const route = resolveRoute(path);

  useEffect(() => {
    // Browsers restore the previous offset on a history entry; we place the
    // reader ourselves so a client-side hop doesn't land mid-document.
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  const firstRender = useRef(true);
  useEffect(() => {
    // Only on an actual navigation, never on first load. The tree remounts per
    // path, so without this the scroll position carries over from the previous
    // page and focus falls to <body> — a keyboard user activates a link and
    // hears nothing. #main carries tabIndex={-1} so it can receive focus.
    //
    // Skipping the first render matters: on load the reader is already at the
    // top, and stealing focus into #main would put the "Skip to content" link
    // behind the content it skips, out of reach of the first Tab.
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // Back returns to where the reader was; a link starts at the top, or at the part it names.
    const { hash } = window.location;
    const part = window.history.state?.y === undefined && hash && document.getElementById(hash.slice(1));
    if (part) part.scrollIntoView();
    else window.scrollTo(0, window.history.state?.y ?? 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [path]);

  // Set here rather than in each page, so the tab and the prerendered <head>
  // read from the same routeMeta().
  useEffect(() => {
    document.title = routeMeta(path).title;
  }, [path]);

  return (
    <>
      {plain(route) ? <Lamp kind="top" /> : null}
      <Page key={path} route={route} />
      {route.kind === 'doomscroll' ? null : <Cat path={path} />}
    </>
  );
}

/** `path` is supplied at build time by the prerender step; in the browser it
 *  is undefined and usePath reads window.location instead. */
export default function Portfolio({ path }) {
  return (
    <PathContext.Provider value={path ?? null}>
      <Routed />
    </PathContext.Provider>
  );
}
