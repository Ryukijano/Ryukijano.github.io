import { ACADEMIC_BIO } from '../data/bio';
import { DRAWINGS } from '../data/drawings';
import { NOTES, findNote } from '../data/notes';
import { DATA, SUBJECTS, SUBJECT_BY_OLD_SLUG, allProjects, projectSubject, projectYear } from '../data/portfolio';
import { resolveRoute } from './navigation';

export const SITE_NAME = 'Gyanateet Dutta';
export const ORIGIN = 'https://ryukijano.github.io';
export const OG_IMAGE = '/assets/images/og-plate.jpg';
export const OG_IMAGE_ALT =
  'Kanagawa plate in three states, left to right: the painted wave, its RGB encoding, a neon wireframe.';

const HOME_DESCRIPTION =
  'Gyanateet Dutta works on surgical video and robot learning at the University of Leeds, with CUDA, graphics and quantum circuits on the side.';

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
          : 'Projects by Gyanateet Dutta in graphics and systems, AI and robotics, and quantum computing.',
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
          'Three things to poke at in the browser: a quantum error-correcting code, a wave breaking into a shock, and a travelling-salesman route.',
        canonical: '/playground',
      };

    case 'writing':
      return {
        title: `Writing · ${SITE_NAME}`,
        description: 'Long write-ups by Gyanateet Dutta on CUDA, quantum circuits and 3D reconstruction, and a note on how a beige PC led to surgical video.',
        canonical: '/writing',
      };

    case 'about':
      return {
        title: `About · ${SITE_NAME}`,
        description: 'How Gyanateet Dutta got from games and graphics to surgical video, and where else to find the work.',
        canonical: '/about',
      };

    case 'tools':
      return {
        title: `Tools · ${SITE_NAME}`,
        description:
          'How a drawing on this site is made, with the whole of one to edit in the page, and the video software by other people that Gyanateet Dutta uses.',
        canonical: '/tools',
      };

    case 'figures':
      return {
        title: `Pinned figures · ${SITE_NAME}`,
        description:
          'Six figures from Gyanateet Dutta’s projects, most of them drawing themselves, with their captions, and three drawing exercises.',
        canonical: '/figures',
      };

    case 'studio': {
      if (!route.drawing) {
        return {
          title: `Kinetic Studio · ${SITE_NAME}`,
          description:
            'Thirty-one drawings that draw themselves, from Gyanateet Dutta’s projects. Stop one, turn it, and take a frame or a film away with its caption attached.',
          canonical: '/studio',
        };
      }
      const words = Object.hasOwn(DRAWINGS, route.drawing) && DRAWINGS[route.drawing];
      if (!words) return notFoundMeta(pathname);
      return {
        title: `${words.name} · Kinetic Studio · ${SITE_NAME}`,
        description: clamp(words.caption),
        canonical: `/studio/${route.drawing}`,
      };
    }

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

    case 'home':
      return { title: SITE_NAME, description: HOME_DESCRIPTION, canonical: '/' };

    default:
      return notFoundMeta(pathname);
  }
}

function notFoundMeta() {
  return {
    title: `Not found · ${SITE_NAME}`,
    description: HOME_DESCRIPTION,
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
    '/work',
    '/research',
    '/playground',
    '/writing',
    '/about',
    '/tools',
    '/figures',
    '/studio',
    ...Object.keys(DRAWINGS).map((id) => `/studio/${id}`),
    // Old addresses, kept as real files because Pages cannot redirect.
    '/academic',
    ...Object.keys(SUBJECT_BY_OLD_SLUG).map((slug) => `/persona/${slug}`),
    ...allProjects().map((project) => `/work/${project.slug}`),
    ...NOTES.map((note) => `/notes/${note.slug}`),
  ];
}
