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
  { href: '/work', label: 'Work', also: ['/persona/'] },
  { href: '/research', label: 'Research', also: ['/academic'] },
  { href: '/writing', label: 'Writing', also: ['/notes/'] },
  { href: '/playground', label: 'Playground', also: ['/studio', '/tools', '/figures'] },
  { href: '/about', label: 'About', also: [] },
];

const isActive = (path, { href, also }) =>
  path === href || path.startsWith(`${href}/`) || also.some((prefix) => path.startsWith(prefix));

export default function SiteNav() {
  const path = usePath();
  const [theme, setTheme] = useState('light');
  const [expression, setExpression] = useState('calm');

  useEffect(() => {
    const sync = () => {
      let saved;
      try { saved = localStorage.getItem('site-expression'); } catch { /* still works for this visit */ }
      const next = saved === 'vibrant' || saved === 'still' ? saved : 'calm';
      document.documentElement.dataset.expression = next;
      setExpression(next);
    };
    sync();
  }, []);

  function changeExpression(event) {
    const next = event.target.value;
    document.documentElement.dataset.expression = next;
    setExpression(next);
    try { localStorage.setItem('site-expression', next); } catch { /* still works for this visit */ }
  }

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
        <Link href="/" className="site-nav__wordmark">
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
          <select className="site-nav__expression" aria-label="Background expression" value={expression} onChange={changeExpression}>
            <option value="calm">Calm</option>
            <option value="vibrant">Vibrant</option>
            <option value="still">Still</option>
          </select>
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
