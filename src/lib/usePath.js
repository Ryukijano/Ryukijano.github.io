import { createContext, useContext, useEffect, useState } from 'react';
import { navigate, normalizePath, resolveRoute } from './navigation';
import { fetchPage } from './pages';

/**
 * Set by the prerender step so every route renders as itself.
 * `null` in the browser, where location is the source of truth.
 */
export const PathContext = createContext(null);

export function usePath() {
  const serverPath = useContext(PathContext);

  const [path, setPath] = useState(() => {
    if (serverPath != null) return normalizePath(serverPath);
    return typeof window === 'undefined' ? '/' : normalizePath(window.location.pathname);
  });

  useEffect(() => {
    // Links from the pre-React site.
    const hash = window.location.hash.replace('#', '');
    if (hash === 'academic') {
      navigate('/academic');
    } else if (hash === 'builder') {
      navigate('/');
    }

    const here = () => normalizePath(window.location.pathname);
    const onChange = async () => {
      const next = here();
      // A page that will not come is asked for whole, as a link would have.
      await fetchPage(resolveRoute(next).kind).catch(() => window.location.reload());
      // The reader may have gone somewhere else in the meantime.
      if (here() === next) setPath(next);
    };
    window.addEventListener('popstate', onChange);
    return () => window.removeEventListener('popstate', onChange);
  }, []);

  return path;
}
