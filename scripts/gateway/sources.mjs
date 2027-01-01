/**
 * Where other people's work may come from, and nowhere else. To add a channel, or to take any
 * place out, change this file. Another kind of place needs a reader in find.mjs as well, and
 * its address in src/lib/list.js if it sends its own clips. `old` marks a library: what is in
 * it doesn't go out of date, so it is offered a piece at a time, in no order, and the others
 * only with what is new.
 *
 * A YouTube channel's list is its id with UU in place of UC, and with UUSH for its Shorts.
 */
export const CHANNELS = [
  { from: 'rai', by: 'RAI Institute', list: 'UUoDHD54yRJR8o4YQMz3G6wg', on: 'robots', most: 480 },
  { from: 'jansen', by: 'Theo Jansen', list: 'UUw4BFxLFguznor-MnYNwGTg', on: 'machines', most: 600, not: /sofia|\bsong\b|the art of us/i },
  { from: 'rsl', by: 'Robotic Systems Lab, ETH Zurich', list: 'UUHjP785620I8LFjSxf_CJCw', on: 'robots', most: 600, not: /boom de yada/i },
  { from: 'berkeley', by: 'Hybrid Robotics, UC Berkeley', list: 'UUF18oH66MtrfUT3lpFc1xig', on: 'robots', most: 480 },
  { from: 'disney', by: 'Disney Research', list: 'UUM42XWqRoruK6bNkgbgoJMw', on: 'robots', most: 600, only: /robot|humanoid|locomotion|rigid|gaussian|lighting/i },
  { from: 'berglund', by: 'Nils Berglund', list: 'UUqO9j1kihaQzlTpxJriVWMQ', on: 'maths', most: 600, not: /eccentricity|orientation|area and|representation|3D view|flash/i },
  { from: 'quilez', by: 'Inigo Quilez', list: 'UUSHdmAhiG8HQDlz8uyekw4ENw', on: 'maths', old: true, not: /quadratic|triangles|multiplication|slope average/i },
  { from: 'lague', by: 'Sebastian Lague', list: 'UUmtyQOKKmrMVaKuRXz02jbQ', on: 'graphics', old: true, most: 3600, not: /\bjam\b/i },
];

/** Every source by name, for the list of finds, which also names one that didn't answer. Without a name it isn't asked. */
export const NAMES = {
  ...Object.fromEntries(CHANNELS.map(({ from, by }) => [from, by])),
  papers: 'Hugging Face Daily Papers',
  gallery: 'Gallery of Fluid Motion',
  demo: 'Pouët',
  nasa: 'NASA Scientific Visualization Studio',
};

/** In a title from anywhere, these leave it out. The first are whole words. */
const WORDS =
  /(?<![\p{L}\p{N}])(seminar|keynote|tutorial|lecture|talk|interview|podcast|documentary|webinar|holiday|christmas|halloween|trailer|teaser|recap|full footage|supplementary|war|AGI|sex|porn|nude|nazi|hitler|shit|tits|bitch|fuck\w*|kill\w*|rape|suicid\w*|trump|putin|gaza|ukrain\w*)(?![\p{L}\p{N}])/iu;
const PARTS = /weapon|militar|missile|warfare|combat|pursuit|defen[cs]e|sponsor|giveaway|now available|launch|is coming/i;
const PAPERS = /superintell|\bagents?\b|\bGTA\b|surveil|deepfake|jailbreak|attack|adversar|politic|election|patient|cadaver|talking|avatar|try-on/i;

export const barred = (title, from) => WORDS.test(title) || PARTS.test(title) || (from === 'papers' && PAPERS.test(title));

/** What a paper has to be about, looked for in its title, its keywords and its summary. The subject is what the feed keeps apart. */
const SUBJECTS = [
  ['robots', /\brobot|vision[- ]language[- ]action|\bVLAs?\b|humanoid|dexterous|quadruped|bimanual|legged|locomotion|visuomotor|whole-body control|world[- ]action/gi],
  ['worlds', /world[- ]models?\b|\bJEPA\b|latent dynamics|world simulat|world generation|playable (?:world|game)|interactive (?:world|video game)|neural game engine|\bDoom\b|\bAtari\b|minecraft|self-play/gi],
  ['3d', /gaussian splat|\b[34]DGS\b|radiance field|\bNeRF|novel view|[34]D reconstruction|\bSLAM\b|structure[- ]from[- ]motion|bundle adjust|mesh generation|scene reconstruction|inverse rendering|relight|360°|dynamic scene/gi],
  ['physics', /physics simulat|differentiable (?:physics|simulat)|partial differential|neural operator|\bfluid|physics-informed|soft[- ]body|\bcloth\b|turbulen|rigid[- ]body|weather forecast|molecul|interatomic|protein (?:structure|design|folding)|\bquantum\b|\bqubit/gi],
  ['graphics', /rasteriz|shader|ray[- ]trac|path[- ]trac|\bCUDA\b|GPU-accelerated|computer graphics|neural render|character animation|global illumination|procedural (?:gen|content|model)/gi],
];
const DULL =
  /\bsurvey\b|\bbenchmark(?:s|ing)?\b|\w*Bench\b|\bdataset\b|technical report|position:|\breview\b|challenge report|\bevaluat(?:ion|ing)\b|taxonomy|leaderboard|recommend|customer|financial|\bRAG\b|chatbot|speech|\bOCR\b/i;

export function subject({ title, ai_keywords: keywords, summary }) {
  if (DULL.test(title)) return null;
  const marks = SUBJECTS.map(([name, about]) => {
    const found = (text) => new Set((text ?? '').match(about)?.map((m) => m.toLowerCase())).size;
    return [name, 3 * Math.min(1, found(title)) + Math.min(2, found(keywords?.join(' ; '))) + Math.min(2, found(summary))];
  });
  const [name, mark] = marks.reduce((best, next) => (next[1] > best[1] ? next : best));
  return mark >= 3 ? name : null;
}
