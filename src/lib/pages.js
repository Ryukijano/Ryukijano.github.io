/**
 * Pages whose script is fetched when they are first wanted, so that the ones
 * people land on (the home page and the case studies) do not carry
 * them. A page has to be here before it is rendered: the build, the first load
 * and every change of address wait for `fetchPage`. A case study goes by its slug,
 * and only the one with a robot of its own has anything to fetch.
 */
const LATE = {
  about: () => import('../pages/AboutPage'),
  doomscroll: () => import('../pages/FeedPage'),
  note: () => import('../pages/NotePage'),
  playground: () => import('../pages/PlaygroundPage'),
  research: () => import('../pages/ResearchPage'),
  tools: () => import('../pages/ToolsPage'),
  work: () => import('../pages/WorkPage'),
  writing: () => import('../pages/WritingPage'),
  xraybot: () => import('../components/XRay'),
};

const nameOf = ({ kind, slug }) => (kind === 'case-study' ? slug : kind);

/** The ones that have come, by the same names. */
export const FETCHED = {};

export async function fetchPage(route) {
  const name = nameOf(route);
  if (Object.hasOwn(LATE, name)) FETCHED[name] ??= (await LATE[name]()).default;
}

/** For the build, which renders them all. */
export const fetchEveryPage = () => Promise.all(Object.keys(LATE).map((kind) => fetchPage({ kind })));
