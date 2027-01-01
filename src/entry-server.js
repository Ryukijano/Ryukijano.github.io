import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App.jsx';
import { ArticleContext, LONG_FORM } from './lib/article.js';
import { HERO, printSrc } from './data/prints.js';
import { OWN_PAGES } from './lib/navigation.js';
import { fetchEveryPage } from './lib/pages.js';
import {
  allRoutes,
  routeMeta,
  ORIGIN,
  OG_IMAGE,
  OG_IMAGE_ALT,
  OG_OWN,
  SITE_NAME,
} from './lib/routeMeta.js';

/**
 * Build-time entry. `scripts/prerender.mjs` waits for fetchEveryPage(), then
 * calls render() once per route.
 *
 * This goes through Vite's SSR build rather than plain Node: the modules under
 * src/ use extensionless imports and JSX, neither of which bare Node ESM can
 * resolve. Plain createElement here so the file needs no JSX transform of its
 * own and stays out of fast refresh.
 */
export function render(path, { articles = {}, notes = {} } = {}) {
  const texts = { work: articles, notes };
  return {
    html: renderToString(createElement(ArticleContext.Provider, { value: texts }, createElement(App, { path }))),
    meta: routeMeta(path),
  };
}

export { fetchEveryPage, allRoutes, routeMeta, LONG_FORM, HERO, printSrc, ORIGIN, OG_IMAGE, OG_IMAGE_ALT, OG_OWN, OWN_PAGES, SITE_NAME };
