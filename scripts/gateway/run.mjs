/**
 * Runs the owner's desk (.github/workflows/gateway.yml).
 *
 *   node scripts/gateway/run.mjs find   looks for new things and puts them on the desk
 *   node scripts/gateway/run.mjs tick   the owner has ticked something: the list follows
 *   node scripts/gateway/run.mjs dry    looks, prints what it would offer, and touches nothing
 *
 * The desk is an issue, where the owner can tick boxes from a phone. The list the site reads
 * is `gateway.json` on the branch `gateway`, which holds one commit and no history. The site
 * itself is neither built nor deployed here, so nothing a run does can break it.
 */
import { readFileSync } from 'node:fs';
import { films, look, part } from './find.mjs';
import { call, clear, first, heed, knows, list, offer, page, renew, ticks } from './desk.mjs';

const { GH_TOKEN, GITHUB_REPOSITORY: repo, GITHUB_REPOSITORY_OWNER: owner, YOUTUBE_API_KEY: key } = process.env;
const BRANCH = 'gateway';
const LABEL = 'gateway';
const BOT = 'github-actions[bot]';
const [mode] = process.argv.slice(2);
const now = Date.now();
const built = JSON.parse(readFileSync(new URL('../../public/gateway.json', import.meta.url), 'utf8'));

if (mode === 'dry') {
  const desk = first(built);
  const { finds, quiet } = await look({ key, known: knows(desk), now });
  console.log(page(offer(desk, finds, now).desk, { quiet, key: Boolean(key) }));
  process.exit();
}

/** GitHub, or null where there is nothing. Asked again if it stumbles, except for what would then be there twice. */
async function github(method, path, body, tries = method === 'POST' && path.startsWith('issues') ? 1 : 3) {
  const answer = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
    method,
    headers: { authorization: `Bearer ${GH_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  }).catch((error) => {
    if (tries > 1) return { status: 500 };
    throw error;
  });
  if (tries > 1 && (answer.status >= 500 || answer.status === 429)) {
    await new Promise((done) => setTimeout(done, 3000));
    return github(method, path, body, tries - 1);
  }
  if (answer.status === 404 && ['GET', 'DELETE'].includes(method)) return null;
  if (!answer.ok) throw new Error(`${method} ${path}: HTTP ${answer.status}`);
  return answer.status === 204 ? null : answer.json();
}

const held = await github('GET', `contents/desk.json?ref=${BRANCH}`);
// Over a megabyte GitHub sends no contents, and a desk that can't be read must not be taken for an empty one.
if (held && !held.content) throw new Error('the desk can’t be read');
let desk = held ? JSON.parse(Buffer.from(held.content, 'base64').toString()) : first(built);

/** The one issue, and the desk with what its boxes say by now. */
async function read() {
  const [issue] = await github('GET', `issues?labels=${LABEL}&creator=${encodeURIComponent(BOT)}&state=all&per_page=1`);
  if (issue) desk = heed(desk, ticks(issue.body), now);
  return issue;
}

/** The list and the desk, as the only commit of their branch. */
async function write() {
  const file = (path, content) => ({ path, mode: '100644', type: 'blob', content });
  const { sha: tree } = await github('POST', 'git/trees', {
    tree: [
      file('gateway.json', `${JSON.stringify(list(desk, now))}\n`),
      file('desk.json', `${JSON.stringify(desk)}\n`),
      file('README.md', 'What the doomscroll shows of other people’s work. `scripts/gateway/run.mjs` on `main` writes this branch, and edits made here are lost.\n'),
    ],
  });
  const { sha } = await github('POST', 'git/commits', { message: 'The list as it stands', tree, parents: [] });
  if (await github('GET', `git/ref/heads/${BRANCH}`)) await github('PATCH', `git/refs/heads/${BRANCH}`, { sha, force: true });
  else await github('POST', 'git/refs', { ref: `refs/heads/${BRANCH}`, sha });
  console.log(`${list(desk, now).finds.length} in the doomscroll`);
}

/** Lays the new finds on the desk, and tells the owner. */
async function find() {
  const { finds, quiet } = await look({ key, known: knows(desk), now });
  // That took a minute, in which the owner may have ticked more.
  const issue = await read();
  const { desk: laid, fresh } = offer(clear(desk, now), finds, now);
  desk = laid;
  await write();
  // The new page would undo a tick made since.
  const before = JSON.stringify(desk);
  await read();
  if (JSON.stringify(desk) !== before) await write();

  const body = page(desk, { quiet, key: Boolean(key) });
  let number = issue?.number;
  if (issue) await github('PATCH', `issues/${number}`, { body });
  else {
    await github('POST', 'labels', { name: LABEL, color: '2b4c7e', description: 'New things for the doomscroll' }).catch(() => {});
    ({ number } = await github('POST', 'issues', { title: 'New for the doomscroll', body, labels: [LABEL], assignees: [owner] }));
  }
  console.log(`${fresh.length} new, ${quiet.length ? `no answer from ${quiet.join(', ')}` : 'everybody answered'}`);
  if (!fresh.length) return;
  // A new comment is what makes the phone buzz. Only the newest stays.
  const said = await github('GET', `issues/${number}/comments?per_page=100`);
  for (const { id, user } of said) if (user.login === BOT) await github('DELETE', `issues/comments/${id}`);
  await github('POST', `issues/${number}/comments`, { body: call(fresh, owner) });
}

const issue = await read();
// Starting again from nothing would bring back all that was refused.
if (issue && !held) throw new Error(`the branch ${BRANCH} is gone: restore it, or take the label off the issue to start afresh`);
if (mode === 'find' && key) {
  const ids = desk.finds.map(({ film }) => film).filter(Boolean);
  // If YouTube doesn't answer, nothing is known, and nothing is taken down.
  desk = await films(ids, key).then((all) => (all.size ? renew(desk, all) : desk), () => desk);
}
// What still waits shows the part that would be chosen today. What is up stays as the owner saw it.
if (mode === 'find') for (const find of desk.finds) if (find.was === 'waiting' && find.clip) Object.assign(find, await part(find.clip));
// Closed, the owner has had enough of looking, and what is up stays up.
if (mode === 'find' && issue?.state !== 'closed') await find();
else await write();
