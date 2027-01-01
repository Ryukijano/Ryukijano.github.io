import { useEffect, useState } from 'react';
import { CV_URL } from '../data/portfolio';
import Link from '../lib/Link';
import { usePath } from '../lib/usePath';

function savedTheme() {
  try { return localStorage.getItem('site-theme'); } catch { return null; }
}

function storeTheme(theme) {
  try { localStorage.setItem('site-theme', theme); } catch { return; }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#101b2b' : '#f4f2ed');
}

const LINKS = [
  { href: '/work', label: 'Work', also: ['/persona/', '/figures', '/studio'] },
  { href: '/research', label: 'Research', also: ['/academic'] },
  { href: '/writing', label: 'Writing', also: ['/notes/'] },
  { href: '/playground', label: 'Playground', also: ['/tools'] },
  { href: '/about', label: 'About', also: [] },
];

const isActive = (path, { href, also }) =>
  path === href || path.startsWith(`${href}/`) || also.some((prefix) => path.startsWith(prefix));

const FEED = '/doomscroll';
/** The page the feed was switched on from, which is where switching it off goes. */
let before = '/home';

/**
 * Turns the site into one long feed, and back. It is a link, so that it works
 * without a script and opens in another tab. From a project it opens on that project.
 */
function Doomscroll({ path }) {
  const on = path === FEED;
  useEffect(() => {
    if (!on) before = path;
  }, [on, path]);
  const [, kind, slug] = path.split('/');
  return (
    <Link
      href={on ? before : kind === 'work' && slug ? `${FEED}?at=${slug}` : FEED}
      className={on ? 'site-nav__doom is-on' : 'site-nav__doom'}
      role="switch"
      aria-checked={on}
      onClickCapture={() => {
        // The filter on Work lives in the query, and changes without a change of page.
        if (!on) before = path + window.location.search;
      }}
      onKeyDown={(event) => {
        if (event.key !== ' ') return;
        event.preventDefault();
        event.currentTarget.click();
      }}
    >
      Doomscroll
    </Link>
  );
}

export default function SiteNav() {
  const path = usePath();
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    const preference = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      const saved = savedTheme();
      const next = saved === 'dark' || saved === 'light' ? saved : preference.matches ? 'dark' : 'light';
      applyTheme(next);
      setTheme(next);
    };
    sync();
    preference.addEventListener('change', sync);
    return () => preference.removeEventListener('change', sync);
  }, []);

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    storeTheme(next);
    setTheme(next);
  }

  return (
    <nav aria-label="Site" className="site-nav">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="site-nav__bar">
        {/* The name leads to the main page, and from there to the front one. */}
        <Link href={path === '/home' ? '/' : '/home'} className="site-nav__wordmark">
          Gyanateet Dutta
          <span className="seal" aria-hidden="true">
            G
          </span>
        </Link>
        <div className="site-nav__links">
          {LINKS.map((link) => {
            const active = isActive(path, link);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={active ? 'is-active' : ''}
              >
                {link.label}
              </Link>
            );
          })}
          <a href={CV_URL}>CV</a>
        </div>
        <div className="site-nav__tools">
          <Doomscroll path={path} />
          <button
            type="button"
            className="site-nav__theme"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>
    </nav>
  );
}
