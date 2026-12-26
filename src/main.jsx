import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { resolveRoute } from './lib/navigation'
import { fetchPage } from './lib/pages'

// The markup is prerendered per route by scripts/prerender.mjs, so hydrate it
// rather than throwing it away and rendering from scratch. If the page's own
// script does not come, the page is still there to read, and its links work.
fetchPage(resolveRoute(window.location.pathname).kind).then(() =>
  hydrateRoot(
    document.getElementById('root'),
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
