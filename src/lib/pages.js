/**
 * Pages whose script is fetched when they are first wanted, so that the ones
 * people land on (the home page and the case studies) do not carry
 * them. A page has to be here before it is rendered: the build, the first load
 * and every change of address wait for `fetchPage`.
 */
const LATE = {
  about: () => import('../pages/AboutPage'),
  figures: () => import('../pages/FiguresPage'),
  note: () => import('../pages/NotePage'),
  playground: () => import('../pages/PlaygroundPage'),
  research: () => import('../pages/ResearchPage'),
  studio: () => import('../pages/StudioPage'),
  tools: () => import('../pages/ToolsPage'),
  work: () => import('../pages/WorkPage'),
  writing: () => import('../pages/WritingPage'),
};

/** The ones that have come, by the kind of route they are for. */
export const FETCHED = {};

export async function fetchPage(kind) {
  if (LATE[kind]) FETCHED[kind] ??= (await LATE[kind]()).default;
}

/** For the build, which renders them all. */
export const fetchEveryPage = () => Promise.all(Object.keys(LATE).map(fetchPage));
