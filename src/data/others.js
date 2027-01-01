/**
 * The cards of the feed that stand for no project here: who this is, things to play
 * with, notes and articles, and work that lives on another site. They are written as
 * feed.js says, and feed.js gives each its place. A `clip` here carries its own picture
 * and line of scope, since no project holds them.
 */
const clip = (src, width, height, alt, scope) => ({ src, poster: src.replace('.webp', '-poster.webp'), width, height, alt, scope });

export const OTHERS = [
  { id: 'start', print: 'tower', to: '/about', title: 'Gyanateet Dutta', line: 'I build machine learning systems, GPU code and quantum circuits, and then I find out whether they work. Scroll down to see them.' },
  {
    id: 'research',
    print: 'orbit',
    to: '/research',
    title: 'Can a robot act on its own predictions?',
    line: 'That’s what I’m trying to find out, along with how far a model’s predictions of the physical world hold and what they cost to compute.',
  },
  {
    id: 'beige-pc',
    show: 'portrait',
    to: '/notes/beige-pc',
    title: 'Me, some time ago',
    line: 'I grew up on games, and over the years I got more interested in what was inside them.',
  },
  {
    id: 'essay',
    print: 'meadow',
    to: '/notes/beige-pc',
    title: 'How I ended up doing all this',
    line: 'The long version: video games, then graphics cards, machine learning and robots. I came to quantum computing by a different route.',
  },
  {
    id: 'wave',
    show: 'burgers',
    to: '/playground#burgers',
    title: 'Break a wave',
    line: 'Tap it for a push. The tall parts move faster than the short ones, so it leans over until it becomes a cliff.',
  },
  {
    id: 'decoder',
    show: 'surface',
    to: '/playground#surface',
    title: 'Fool the decoder',
    line: 'Each circle is a qubit, and a tap flips it. The decoder sees only what lights up, and can always repair two flips. Try three side by side in one row.',
  },
  {
    id: 'tour',
    show: 'tour',
    to: '/playground#tour',
    title: 'Untangle a route',
    line: 'Visit every city once and come home. Add a few of your own, then press Untangle to see how much shorter the route gets.',
  },
  {
    id: 'memory',
    show: 'memory',
    to: '/playground#memory',
    title: 'Paint a memory',
    line: 'Wipe a colour or two across the sheet and wait. A small network that remembers 36 of these pictures settles on one of them.',
  },
  {
    id: 'driver',
    show: 'driver',
    to: '/playground#driver',
    title: 'Pay a driver',
    line: 'I paid this car to stay near the middle of the road, so it parked there. Tap to change what it’s paid for.',
  },
  {
    id: 'factor',
    show: 'factor',
    to: '/playground#factor',
    title: 'Factor 143',
    line: 'Drag the edge until the red hangs straight, and you have both factors. For a huge number you’d need a quantum computer.',
  },
  {
    id: 'water',
    optic: 'water',
    to: '/playground#water',
    title: 'Touch the water',
    line: 'Drag across it, or press to drop a stone.',
  },
  { id: 'kanagawa', show: 'plate', title: 'The Great Wave, three ways', line: 'Hokusai’s Under the Wave off Kanagawa as a woodblock print, as pixels and as a wireframe.' },
  {
    id: 'music',
    print: 'harbour',
    to: 'https://soundcloud.com/user-294342891/know-me-project-1',
    title: 'I also make music',
    line: 'There’s a track called Know Me on SoundCloud.',
  },
  {
    id: 'long-track',
    print: 'dusk',
    to: '/music',
    title: 'From one sunset to the next',
    line: 'One long track, with pictures and not a word. Tap to start, then scroll.',
  },
  {
    id: 'motor-control',
    print: 'river',
    to: 'https://huggingface.co/blog/Ryukijano/from-motor-control-to-agentic-robotics',
    title: 'Tell a robot to “pick up the mug”',
    line: 'I wrote an article on what happens next in every layer of it, from torque to language models.',
  },
  {
    id: 'world-action-models',
    print: 'garden',
    to: 'https://huggingface.co/blog/Ryukijano/worldmodel',
    title: 'How robots went from copying to predicting',
    line: 'An article on robot learning, from imitating actions to predicting their consequences.',
  },
  {
    id: 'butterflies',
    clip: clip(
      '/assets/media/butterflies.webp',
      512,
      512,
      'Sixteen butterflies that start as dark smudges, turn into rough yellow and black shapes, and end as sharp wings in blue, red, violet and orange.',
      'Ten sheets saved while the model trained, in order.',
    ),
    to: 'https://huggingface.co/Ryukijano/ddpm-butterflies-128/tree/main/samples',
    title: 'Learning to draw a butterfly',
    line: 'I trained this diffusion model in 2023. It begins with murk, and the wings come later.',
  },
  {
    id: 'frame-rates',
    show: 'rates',
    to: 'https://medium.com/@gyanateet/debunking-the-24-fps-myth-an-analysis-of-human-visual-perception-and-frame-rate-standards-b2bc1cadfe01',
    title: 'Your eyes don’t stop at 24 frames a second',
    line: 'Film settled on 24 because it was practical. I wrote an article on why that was never a limit of the eye.',
  },
  {
    id: 'reach',
    clip: clip(
      '/assets/media/reach.webp',
      480,
      320,
      'A white robot arm on a table, in a simulator, moving its hand to a green dot that keeps turning up somewhere else.',
      'Recorded from the trained agent, in a simulator.',
    ),
    to: 'https://huggingface.co/Ryukijano/a2c-PandaReachDense-v2',
    title: 'Reaching for the green dot',
    line: 'That’s all this robot arm has to do, and it worked out how by trial and error.',
  },
  {
    id: 'lamps',
    clip: clip(
      '/assets/media/lamps.webp',
      520,
      586,
      'The same living room twice, one above the other, with a yellow robot dog walking across it. When the light changes, the lower room changes at once and the upper one goes on glowing with the old colour.',
      'One simulated room. In a kitchen, mine did worse in one of two tests. Room adapted from Jay-Artist’s, CC BY 3.0. Robot: MuJoCo Menagerie.',
    ),
    to: 'https://ryukijano.github.io/RT_GI/',
    title: 'A room that remembers its lamps',
    line: 'Fast 3D graphics often reuse old light, so the top room is slow to change colour. My version (bottom) remembers each lamp separately, so it lets go sooner.',
  },
  {
    id: 'invaders',
    clip: clip(
      '/assets/media/invaders.webp',
      160,
      210,
      'A game of Space Invaders. A green cannon at the foot of the screen dodges and fires at rows of descending aliens.',
      'Recorded from the trained agent.',
    ),
    to: 'https://huggingface.co/Ryukijano/dqn_SINoFrameSkip-v4',
    title: 'Space Invaders',
    line: 'I trained the agent playing it in January 2023. Over ten games it averaged 584 points.',
  },
];
