import { SUBJECT_BY_OLD_SLUG } from '../data/portfolio';

const PAGES = ['work', 'research', 'playground', 'writing', 'about', 'tools', 'figures', 'studio'];

export function normalizePath(pathname) {
  if (!pathname) return '/';
  // GitHub Pages serves each prerendered file at <path> and <path>.html
  // alike. Both spellings must land on the same route — a slug that keeps
  // the suffix resolves to nothing and hydration swaps the page for the
  // 404, taking every figure with it.
  const trimmed = pathname
    .replace(/\/+$/, '')
    .replace(/\.html$/, '')
    .replace(/\/index$/, '');
  return trimmed === '' ? '/' : trimmed;
}

export function resolveRoute(pathname) {
  const path = normalizePath(pathname);
  if (path === '/') return { kind: 'home' };
  // The research page lived at /academic until the redesign.
  if (path === '/academic') return { kind: 'research' };
  if (PAGES.includes(path.slice(1))) return { kind: path.slice(1) };
  if (path.startsWith('/work/')) {
    const slug = path.split('/')[2] || '';
    return { kind: 'case-study', slug };
  }
  if (path.startsWith('/notes/')) {
    const slug = path.split('/')[2] || '';
    return { kind: 'note', slug };
  }
  if (path.startsWith('/studio/')) {
    return { kind: 'studio', drawing: path.split('/')[2] };
  }
  if (path.startsWith('/persona/')) {
    const slug = path.split('/')[2] || '';
    const subject = SUBJECT_BY_OLD_SLUG[slug];
    // The three profile pages are now the work page with a filter on.
    return subject ? { kind: 'work', subject } : { kind: 'unknown' };
  }
  return { kind: 'unknown' };
}

export function navigate(to) {
  const [pathname, search] = to.split('?');
  const next = normalizePath(pathname) + (search ? `?${search}` : '');
  if (normalizePath(window.location.pathname) + window.location.search === next) return;
  // Leave a mark on the page being left, so Back returns to the same place.
  window.history.replaceState({ y: window.scrollY }, '');
  window.history.pushState({}, '', next);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
