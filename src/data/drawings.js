/**
 * The words that go with each live drawing: what it is called, what it shows to
 * someone who cannot see it, and what it may claim. The programs themselves are
 * in `src/kinetic/scenes`, under the same names. `turns` says how many numbers
 * in it the reader can turn, so the page can keep room for them.
 */
export const DRAWINGS = {
  // Graphics & Systems
  mill: {
    name: 'Ten photographs',
    alt: 'A five-storey mill with a tower and a tall chimney stands under a graded sky, with ten cameras on tripods in the yard in front of it. The sides that face them are drawn in ink with every window filled in, while the roof, the end wall and the other side of the tower and the chimney are only dashed in red.',
    caption: 'The solid parts are in one of ten photographs. The parts dashed in red had to come from old records or be guessed.',
    scope: 'An illustration, not a survey of Dalton Mills.',
  },
  'racing-line': {
    name: 'The racing line',
    alt: 'A race track seen from above, a bold loop of ink lying like a stone in raked gravel, with one small car on it. Fine lines from the early laps wobble across the road, and over them a smooth red line runs wide on the straight and close in at the corners.',
    caption: 'Each point of the line is only told to bend as little as it can. The wobble goes first. Then the line starts cutting the corners, though nothing told it to.',
    scope: 'An illustration. The agent’s own line isn’t shown.',
  },
  burgers: {
    name: 'Swell to wall',
    alt: 'A long swell in solid ink leans further and further in towards the middle, until crest and trough meet in a sheer red wall with a rowing boat at the brink. Fine lines keep the earlier shapes of the wave, and lettering beside the wall says it is 48 times steeper.',
    caption: 'In Burgers’ equation the height of the water is also its speed. The crest and the trough run towards each other until the smooth swell becomes a wall.',
    scope: 'The exact solution, not the output of a network.',
  },
  stereo: {
    name: 'Pictures to mesh',
    alt: 'Two framed pictures of one small house, taken from two places, hang above it. Red threads run from the same five corners in each and meet in the middle, where the house stands again as a net of triangles, and turns.',
    caption: 'If a corner shows up in two photographs, it lies where the two lines of sight cross. With enough corners you can rebuild everything that both photographs show.',
    scope: 'An illustration.',
  },
  branches: {
    name: 'One past, many futures',
    turns: 1,
    alt: 'A thick cane of bamboo in solid ink, in six segments, bends in from the lower left. Eight thin shoots fan out from its tip, each in three lengths with a small leaf at the joints and a cube at the end. One, in red, ends beside a dashed square; the others have faded. Beside them: 30 blocks, not 64; 8 once one is kept.',
    caption: 'The cane is what the model remembers, one block per segment, and each shoot is a future it imagines. All the futures share the cane, and a block is only copied when one of them writes to it.',
    scope: 'An illustration of the method. The block counts are for this drawing, and the futures are invented.',
  },
  'cache-cliff': {
    name: 'The cache cliff',
    alt: 'A sea cliff in solid ink, with a small traveller at the brink. Over 4 and 8 megabytes the land stands at 978 and 1,219. By 10 it has dropped sheer to less than half that, and by 4 gigabytes it lies at 202, well under a red waterline marked 273 GB/s.',
    caption: 'While the data fits in the cache, a DGX Spark copies it at about 1,000 GB/s, reads and writes counted together. Once it doesn’t, the rate falls off a cliff.',
    scope: 'My own microbenchmarks on one DGX Spark, mostly single runs. The coast between readings is a guess.',
  },
  warps: {
    name: 'Thirty-two in step',
    turns: 1,
    alt: 'A loom of fine threads, in ink where a thread is working and in red where it waits. The weave builds up a Mandelbrot set standing on end, group by group, with the share of the time spent at work, 56%, cut into the middle of it.',
    caption: 'A GPU runs its threads in groups of 32, called warps after the threads on a loom. All 32 take every step together, so the quick ones, in red, have to wait for the slowest.',
    scope: 'A worked example, not measured on a GPU.',
  },
  'smallest-model': {
    name: 'Smallest that fits',
    alt: 'A plank of solid ink seen from above, its engraved grain running round four holes that grow from left to right, with tools, browser, phone and desktop cut into its front edge. Speckled stones, each stamped with a small portrait, roll into the first hole that is wide enough, and the one that fits none leaves its portrait on the plank, in red, and rolls on bare into a cloud.',
    caption: 'Every request goes to the smallest model that can take it. If none can, it goes to the cloud, after the code removes the personal details it can recognise.',
    scope: 'An illustration, with invented sizes.',
  },
  // AI & Robotics
  phases: {
    name: 'Where a phase ends',
    alt: 'A picture scroll stretched between two rollers, with the stomach wall running across it like a coast. The same small domed growth appears again and again along it: marked, lifted on a swell, cut round, undercut, and held by one end as the knife draws back. A round window like a full moon passes over each, and under it a ribbon is woven in dots, waves, slashes and lozenges for marking, injection, dissection and idle, with one stretch in red where the last two tangle.',
    caption: 'An operation from start to finish, with a different pattern on the ribbon for each phase. In the red stretch, dissection runs into idle, a pause between steps, and the boundary isn’t clear.',
    scope: 'An illustration, not a real operation or the model’s output.',
  },
  'tool-tracks': {
    name: 'The lost tool',
    alt: 'The round view of an endoscope, cut into a field of solid ink, with three tools in silhouette over an engraved ground: a grasper marked with a circle, a hook with a triangle, scissors with a square. The ground slides, the grasper leaves the view, and a dashed outline keeps its place outside until it comes back.',
    caption: 'A tool that leaves the view is still somewhere. If you keep moving its outline along with the ground, a tool that comes back near it is probably the same one.',
    scope: 'An illustration of the idea.',
  },
  'next-frames': {
    name: 'The next ten frames',
    alt: 'Six tall frames of a robot’s needle driver turning a curved needle through layered tissue, the first three in ink and the last three, the guesses, in red. Under each frame its code is a small woven patch of squares, and fine threads run from the earlier codes to every new one.',
    caption: 'The model in my thesis sees ten frames of a stitch and predicts the next ten. It compresses each frame to a code, a Transformer predicts the codes that follow, and a decoder turns them back into pictures.',
    scope: 'An illustration, not frames from JIGSAWS or from the model.',
  },
  'hidden-object': {
    name: 'The hidden ball',
    alt: 'Four solid ink balls roll and knock, leaving trails like stacked rings, and a bank of hatched mist covers one of them, so that two others seem to turn at nothing. Lines run from the point where all four balance to the three in view and, in red, to a ring where the fourth must be; the mist lifts and it is there.',
    caption: 'You can work out where the hidden ball is from the other three. The four balance about a point that moves in a straight line, so three positions give you the fourth.',
    scope: 'An illustration of the idea, not the paper’s model or one of my runs.',
  },
  'noise-to-motion': {
    name: 'Noise to motion',
    alt: 'A robot arm arches over a table with the words “pick up the cube” cut into its edge, while a camera looks on. Eight red dots, scattered at first, drift along dotted trails into a curve, and the arm’s hand follows it down to a cube and lifts it.',
    caption: 'The policy gets one camera view and one sentence. Over several passes it turns eight random points into eight steps, and the arm follows them to the cube.',
    scope: 'An illustration.',
  },
  'same-hand': {
    name: 'By the same hand',
    alt: 'A small square framed in red holds a breaking wave, cut in curving lines that wind into a spiral. Beside it short strokes of ink, scattered at every angle, settle from the top down into a cat sitting in front of a full moon, its haunch wound in the same spiral. A square of the cat is then lifted out and laid under the wave, and the lines match.',
    caption: 'CatCon follows a patch of another picture by the same artist, so that the new one matches its style.',
    scope: 'An illustration, not a picture CatCon made.',
  },
  'four-views': {
    name: 'Four cats agree',
    alt: 'A folding screen of four panels stands above the words “a cat in a red collar”. Every panel starts as scattered squares of static, and all four clear together to show one sitting cat from its right side, the front, its left side and the back.',
    caption: 'If you generate four pictures one at a time, you may get four different cats. If you remove the noise from all four together, you get one cat from four sides.',
    scope: 'An illustration.',
  },
  splats: {
    name: 'The splat cat',
    alt: 'A sitting cat in a red collar, made of about a thousand soft blobs of ink, turns slowly on a plain floor. Four framed pictures of the same cat, from the front, the back and either side, hang round it and fade as their ink flies over to make it.',
    caption: 'Each blob has a position, a size and a tilt in 3D. Drawn from the farthest to the nearest, they make a cat you can walk round.',
    scope: 'An illustration, not a model LGM made.',
  },
  'hopfield-tour': {
    name: 'The shortest loop',
    alt: 'A sea chart of eleven islands, some mountains and some rocks with pines, and between them a tangled red route that is unpicked into one short loop for a small boat to sail. Below the chart the same route is pulled out straight, and gets shorter with every change.',
    caption: 'A travelling salesman problem with a boat, which has to call at eleven islands and come home. The search swaps two legs at a time, always the pair that saves the most, and ends on the shortest of all 1,814,400 routes.',
    scope: 'Found by 2-opt, not by the Hopfield network in the paper.',
  },
  'uneven-split': {
    name: 'An uneven split',
    alt: 'A cell strung like a lantern with fine threads between two poles, and across its middle four copied chromosomes in a row, each two strands joined at the waist. It pinches in two, first evenly, then with both strands of a red one on the left and an empty place on the right.',
    caption: 'Before a cell divides it copies each chromosome, and a checkpoint waits until every pair of copies is held from both sides. If the checkpoint lets go too early, one new cell gets one chromosome too many and the other gets one too few.',
    scope: 'General cell biology. It doesn’t show the child’s cells or data, or any finding of mine.',
  },
  // Quantum Computing
  'molecule-to-circuit': {
    name: 'Molecule to circuit',
    alt: 'A valley in solid ink, cut by an energy curve, with fifteen strips hanging from a rope across it and four wires carrying four operators. A ball has rolled from a ring marked Hartree–Fock down to 0.147 mHa above the red line along the bottom, marked exact.',
    caption: 'Fifteen numbers describe a hydrogen molecule. The model reads them and writes a short circuit. Turning the circuit’s first angle brings the energy down almost to the exact answer.',
    scope: 'Hydrogen only, from the training set. “Exact” means exact in STO-3G, a minimal basis.',
  },
  crossover: {
    name: 'The nineteenth sheet',
    alt: 'Sheets of paper shaded in ink wind round one another, each twice the size of the last, as the view pulls back. The nineteenth is red and marked 19, and a slip in the corner reads 524,288.',
    caption: 'Every extra qubit doubles the list of numbers a simulator has to keep. Mine is faster than Qiskit Aer up to eighteen qubits. At nineteen, the red sheet, Aer takes the lead.',
    scope: 'One run on a local CPU. Aer’s time includes compiling the circuit, which weighs most on the small ones.',
  },
  labs: {
    name: 'Six loose stitches',
    alt: 'A doorway curtain of thirteen hanging strips, the first short and the last long, woven in blocks of ink and bare cloth. As strips are turned over one at a time, the stitches left sticking out at the right-hand edge dwindle, and a large number in the corner falls from 302 to 6.',
    caption: 'Slide thirteen signs past a copy of themselves and count where the two agree and where they differ. The search flips one sign at a time until the two counts nearly cancel, and the score falls from 302 to 6.',
    scope: 'A worked example from a deliberately poor start, not the team’s own run.',
  },
  grover: {
    name: 'Grover’s search',
    turns: 1,
    alt: 'A pier of eight posts over water, one of them red. The red post stands at 33.0%, under a faint trace of the 94.5% it reached a round earlier, while the other seven hang down into the water.',
    caption: 'Grover’s search over eight items, with the right answer in red. Each round flips the marked post, then reflects all eight in the water, which stands at their average. After two rounds the right answer is nearly certain. A third makes it much less likely.',
    scope: 'For a perfect quantum computer, not run on a machine.',
  },
  period: {
    name: 'Factoring fifteen',
    turns: 1,
    alt: 'A viaduct in two tiers, whose upper windows are 1, 7, 4 and 13 units tall, over and over. Below, four solid piers stand at 0, 1/4, 1/2 and 3/4, and the far end rests on fifteen red stones, three across and five up.',
    caption: 'Count powers of 7 round a clock with fifteen hours and they repeat every four steps. Shor’s algorithm turns that repeat into four evenly spaced peaks. The spacing gives you the period, and the period gives you the factors, 3 and 5.',
    scope: 'For a perfect quantum computer, not the counts from our run.',
  },
  'quantum-walk': {
    name: 'Two walkers',
    turns: 1,
    alt: 'Two ridges of ink run down the sheet, each a stack of forty-odd fine lines. Under “coin toss” the ridge stays a narrow heap in the middle. Under “quantum” it splits and runs out to both sides, thin in the middle but not empty. A red line marks how far each has spread: 6.6 steps against 23.8.',
    caption: 'If you toss a coin at every step, you wander about near where you started. With a quantum coin the paths cancel in the middle, so the walk spreads quickly in both directions.',
    scope: 'An illustration of the idea, not the project’s circuit. There is no market data in it.',
  },
  'surface-code': {
    name: 'A mended cloth',
    alt: 'A cloth of ink and paper tiles lies in slow folds, stitched in white, with a small knot at every corner. Three knots darken, four paper tiles around them ring with nested lines, three knots are circled, and one tile between them turns red.',
    caption: 'The knots are physical qubits and the tiles are checks. The decoder can’t see which knots slipped, only the four tiles that light up. It gets one of the three right. The two it missed and the two it flipped by mistake make a ring round a single tile, and a ring like that does nothing to the stored qubit, so nothing is lost.',
    scope: 'An illustrative set of errors: bit flips only, with every check read correctly.',
  },
  'samples-to-levels': {
    name: 'Samples to levels',
    alt: 'A mountain of grain on a card with sixteen columns of punched holes, where grain marked misread is stuck at either side. Four columns in the middle are open, and grain falls through them, past three energy levels, to a second heap on a red line marked ground state.',
    caption: 'Each grain is one reading from a noisy quantum computer. A sieve holds back the ones whose electrons don’t add up, and the rest make a problem small enough for an ordinary computer.',
    scope: 'A toy model of one atom on a metal, not our hackathon data.',
  },
  'state-loop': {
    name: 'A remembered state',
    turns: 1,
    alt: 'A large ball of solid ink wound with a net of fine threads, the path of a qubit’s state, with a red dot back almost where it began. Beside it a small pencilled ball carries one short hook, the path when the state is wiped before every step.',
    caption: 'Each ball shows the state of one qubit, given the same two turns twelve times. On the large ball each step starts where the last one stopped, so the path keeps covering new ground. On the small ball the state is wiped each time, so it repeats one short path.',
    scope: 'An illustration of the idea on a single qubit, not the prototype’s circuit or output.',
  },
  promoter: {
    name: 'Reading the switch',
    alt: 'A broad ribbon of DNA, a right-handed double helix, crosses the sheet. A window with a small quantum circuit hanging under it slides along, flattening the twist so that six pairs of letters show at a time, and comes to rest where they read TATAAA, in red.',
    caption: 'The window reads the helix six letters at a time, then goes back to the stretch that looks like a promoter.',
    scope: 'An illustration, not output from our model. The sequence is invented.',
  },
  'three-names': {
    name: 'Three strands',
    alt: 'Three broad sashes lettered Gyanateet Dutta, Sid Iliyasu and Dat Chi Le run in from the left. A small red circuit ties them together, and they go on as one plait in front of a moon. Then the third is drawn out, and the other two fall apart.',
    caption: 'Our three names on three wires, tied by a circuit that puts three qubits into one shared state. If you take one strand out of the plait, the other two come apart. The state works the same way: lose one qubit and the other two are no longer entangled.',
    scope: 'A banner for the three of us.',
  },
};

/** A project's figure, drawn live. */
export const drawing = (scene) => ({ kind: 'drawing', scene, width: 640, height: 400, ...DRAWINGS[scene] });
