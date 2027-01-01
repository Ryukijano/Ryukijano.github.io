import { ACADEMIC_BIO, TAGLINE } from '../data/bio';
import { NOTES, findNote } from '../data/notes';
import { DATA, SUBJECTS, SUBJECT_BY_OLD_SLUG, allProjects, projectSubject, projectYear } from '../data/portfolio';
import { resolveRoute } from './navigation';

export const SITE_NAME = 'Gyanateet Dutta';
export const ORIGIN = 'https://ryukijano.github.io';
export const OG_IMAGE = '/assets/images/og-plate.jpg';
export const OG_IMAGE_ALT =
  'Kanagawa plate in three states, left to right: the painted wave, its RGB encoding, a neon wireframe.';
/** The pages that have one of their own, from scripts/make-front-card.mjs and make-music-card.mjs. */
export const OG_OWN = {
  '/': ['/assets/images/og-front.jpg', 'Gyanateet Dutta. Two robot arms pass a small computer from one to the other, above a table with six more things on it.'],
  '/music': ['/assets/images/og-music.jpg', 'Eight pictures that melt into each other, from a sunset through a moonlit night to a tower on a green hill by day.'],
};

/** Trim to a length social cards and search results will actually show. */
function clamp(text, max = 200) {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return `${t.slice(0, t.lastIndexOf(' ', max - 1))}…`;
}

/**
 * Title, description and canonical path for a route.
 *
 * One source of truth: the pages read this for document.title and the
 * prerender script reads it for the static <head>, so a shared link and a
 * hydrated tab can never disagree.
 */
export function routeMeta(pathname) {
  const route = resolveRoute(pathname);

  switch (route.kind) {
    case 'work': {
      const subject = SUBJECTS.find(({ id }) => id === route.subject);
      return {
        title: `${subject ? subject.label : 'Work'} · ${SITE_NAME}`,
        description: subject
          ? clamp(DATA[subject.id].desc)
          : 'Papers, software, reproductions and hackathon entries by Gyanateet Dutta, in AI and robotics, graphics and systems, and quantum computing.',
        // The filtered pages are old addresses, so they defer to the whole list.
        canonical: '/work',
      };
    }

    case 'research':
      return {
        title: `Research · ${SITE_NAME}`,
        description: clamp(ACADEMIC_BIO.statement),
        canonical: '/research',
      };

    case 'playground':
      return {
        title: `Playground · ${SITE_NAME}`,
        description:
          'Things to poke at: a memory you paint, a quantum error-correcting code, a car that learns, a breaking wave, a number to factor and a travelling-salesman route.',
        canonical: '/playground',
      };

    case 'writing':
      return {
        title: `Writing · ${SITE_NAME}`,
        description: 'Articles and project write-ups by Gyanateet Dutta on robot learning, world models, GPU computing and quantum circuits.',
        canonical: '/writing',
      };

    case 'about':
      return {
        title: `About · ${SITE_NAME}`,
        description: 'Gyanateet Dutta is a researcher and engineer who came to computing through games. Current work, background and ways to get in touch.',
        canonical: '/about',
      };

    case 'doomscroll':
      return {
        title: `Doomscroll · ${SITE_NAME}`,
        description: 'Gyanateet Dutta’s projects, articles and a few pictures, one full screen at a time, and now and then a video or a paper by someone else. When it runs out, it starts again in a different order.',
        canonical: '/doomscroll',
      };

    case 'music':
      return {
        title: `Music · ${SITE_NAME}`,
        description: 'One long track and moving pictures, from one sunset to the next. Tap to start, then scroll.',
        canonical: '/music',
      };

    case 'tools':
      return {
        title: `Tools · ${SITE_NAME}`,
        description:
          'Open-source software by Gyanateet Dutta, and two tools by other people for making video from code.',
        canonical: '/tools',
      };

    case 'case-study': {
      const project = allProjects().find((p) => p.slug === route.slug);
      if (!project) return notFoundMeta(pathname);
      const year = projectYear(project);
      const subject = projectSubject(project);
      const prefix = [year, subject].filter(Boolean).join(' · ');
      return {
        title: `${project.title} · ${SITE_NAME}`,
        description: clamp(prefix ? `${prefix}. ${project.desc}` : project.desc),
        canonical: `/work/${project.slug}`,
      };
    }

    case 'note': {
      const note = findNote(route.slug);
      if (!note) return notFoundMeta(pathname);
      return {
        title: `${note.title} · ${SITE_NAME}`,
        description: clamp(note.standfirst),
        canonical: `/notes/${note.slug}`,
      };
    }

    case 'front':
      return { title: SITE_NAME, description: TAGLINE, canonical: '/' };

    case 'home':
      return { title: `Home · ${SITE_NAME}`, description: TAGLINE, canonical: '/home' };

    default:
      return notFoundMeta(pathname);
  }
}

function notFoundMeta() {
  return {
    title: `Not found · ${SITE_NAME}`,
    description: TAGLINE,
    canonical: null,
    noindex: true,
  };
}

/**
 * Every route the site actually has, for the prerender step and the sitemap.
 * Derived from the data, so adding a project adds a page with no other edit.
 */
export function allRoutes() {
  return [
    '/',
    '/home',
    '/work',
    '/research',
    '/playground',
    '/writing',
    '/about',
    '/tools',
    '/doomscroll',
    '/music',
    // Old addresses, kept as real files because Pages cannot redirect.
    '/academic',
    '/figures',
    '/studio',
    ...Object.keys(SUBJECT_BY_OLD_SLUG).map((slug) => `/persona/${slug}`),
    ...allProjects().map((project) => `/work/${project.slug}`),
    ...NOTES.map((note) => `/notes/${note.slug}`),
  ];
}
