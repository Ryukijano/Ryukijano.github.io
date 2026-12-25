/**
 * The words that go with each live drawing: what it is called, what it shows to
 * someone who cannot see it, and what it may claim. The programs themselves are
 * in `src/kinetic/scenes`, under the same names.
 *
 * Kept in the order the studio hangs them.
 */
export const DRAWINGS = {
  // Graphics & Systems
  mill: {
    name: 'Ten photographs',
    alt: 'A five-storey mill with a tower and a tall chimney stands under a graded sky, with ten cameras on tripods in the yard in front of it. The sides that face them are drawn in ink with every window filled in, while the roof, the far end and the other side of the tower and the chimney are only dashed in red.',
    caption: 'Everything in ink is in one of ten photographs. Everything dashed in red had to be guessed.',
    scope: 'A schematic of a mill, not a survey of Dalton Mills, and the cameras stand where I put them. The perspective is true: every inked surface is in one of these ten pictures, and nothing dashed is in any of them.',
  },
  'racing-line': {
    name: 'The racing line',
    alt: 'A race track seen from above, a bold loop of ink lying like a stone in raked gravel, with one small car on it. Pale lines from the early laps wobble across the road, and over them a smooth red line runs wide on the straight and close in at the corners.',
    caption: 'Ask each point of the line only to bend as little as it can. The wobble goes first, and then, with no word about corners, the line begins to cut them.',
    scope: 'Smoothed by a few lines of arithmetic in the page, not by the DeepRacer agent, and the track is made up. The last line is the one that bends least within the edges I allowed, which is not the same as the fastest.',
  },
  burgers: {
    name: 'Swell to wall',
    alt: 'A long swell in solid ink leans further and further in towards the middle, until crest and trough meet in a sheer red wall with a rowing boat at the brink. Fine lines keep the earlier shapes of the wave, and lettering beside the wall says it is 48 times steeper.',
    caption: 'In Burgers’ equation the height of the water is also its speed. The crest runs one way, the trough runs the other, and a smooth swell becomes a wall.',
    scope: 'The exact solution, by the Cole–Hopf transform, for the viscosity that networks are usually tested at. It is worked out in the page and drawn to scale, and the boat is carried by the same flow. This is what a network aims for, not what one of mine produced.',
  },
  stereo: {
    name: 'Pictures to mesh',
    alt: 'Two framed pictures of one small house, taken from different sides, hang above it. Red threads run from the same five corners in each and meet in the middle, where the house stands again as a net of triangles, and turns.',
    caption: 'A corner seen in two photographs lies where the two lines of sight cross. Find enough corners and the building can be pulled back out of the paper.',
    scope: 'A schematic, not output from B3tt3r and not a measured reconstruction. Both pictures, the shading for depth and the mesh come from one model of a house in true perspective, so the matched corners really are the same corners.',
  },
  'cache-cliff': {
    name: 'The cache cliff',
    alt: 'A sea cliff in solid ink, with a small traveller at the brink. Over 4 and 8 megabytes the land stands at 978 and 1,219; before 16 it drops sheer, and by 4 gigabytes it lies at 202, just under a red waterline marked 273 GB/s.',
    caption: 'While the data fits in the cache, a DGX Spark reads it at about 1,000 GB/s. Outgrow the cache and the rate falls off a cliff, to between 200 and 280.',
    scope: 'Heights are to scale, with a line in the rock every 50 GB/s. Only five sizes were measured: my own microbenchmarks on one DGX Spark, mostly single runs, with the 8 MB reading from a separate, deeper run. The sizes are spaced evenly, the sea is the rated memory peak, and the coast between the readings is drawn.',
  },
  warps: {
    name: 'Thirty-two in step',
    alt: 'A loom of fine threads, in ink where a thread is working and in red where it waits. The weave builds up a Mandelbrot set standing on end, group by group, with the share of the time spent at work, 56%, cut into the middle of it.',
    caption: 'On a loom the warp is the set of threads held side by side. On a GPU it is 32 threads that take every step together, so the quick ones wait, in red, for the slowest.',
    scope: 'Worked out in the page for this picture, not measured on a GPU: 128 by 80 threads, each counting Mandelbrot steps up to 24. Rows of 32 spend 56% of their steps at work and blocks of 8 by 4 spend 77%. The order they go in, twenty groups at a time, is mine.',
  },
  'smallest-model': {
    name: 'Smallest that fits',
    alt: 'A dark plank seen from above, its engraved grain running round four holes that grow from left to right, with watch, browser, phone and desktop cut into its front edge. Pale stones, each stamped with a small portrait, roll into the first hole that is wide enough, and the one that fits none leaves its portrait on the plank, in red, and rolls on bare into a cloud.',
    caption: 'Every request goes to the smallest model that can take it. Only what fits nowhere goes to the cloud, and it goes without anything personal on it.',
    scope: 'A schematic, not a measurement. The sizes of the stones and the holes are invented and stand for no particular model. In the project the choice is made by a fixed set of rules in code, and what is about to leave is checked as well as stripped.',
  },
  // AI & Robotics
  'tool-tracks': {
    name: 'The lost tool',
    alt: 'The round view of an endoscope, cut into a field of solid ink, with three tools in silhouette over an engraved ground: a grasper marked with a circle, a hook with a triangle, scissors with a square. The ground slides, the grasper leaves the view, and a dashed outline keeps its place outside until it comes back.',
    caption: 'A tool that leaves the picture is still somewhere. Keep moving its outline as the ground moves, and when a tool comes back near it you know which one it is.',
    scope: 'A schematic. Nothing here comes from an operation, and it is not output from the tracker, which uses a learned predictor for each tool and also compares how they look. The tools, the ground and the camera’s path are drawn; the outline’s place is worked out from how far the ground has moved.',
  },
  'next-frames': {
    name: 'Three frames ahead',
    alt: 'Six tall frames of a robot’s needle driver turning a curved needle through layered tissue, the first three in ink and the last three, the guesses, in red. Under each frame its code is a small woven patch of squares, and fine threads run from the earlier codes to every new one.',
    caption: 'The model in my thesis is shown three frames of a stitch and guesses the next three. Each frame shrinks to a code, a Transformer carries the code on, and a decoder turns it back into a picture.',
    scope: 'A schematic. The stitch and the values in the codes are drawn, not taken from JIGSAWS or from the model. The sizes are the model’s: 128 numbers for content, 64 for motion and 3 for gesture, one square each.',
  },
  'hidden-object': {
    name: 'The hidden ball',
    alt: 'Four solid ink balls roll and knock, leaving trails like stacked rings, and a bank of hatched mist covers one of them, so that two others seem to turn at nothing. Lines run from the point where all four balance to the three in view and, in red, to a ring where the fourth must be; the mist lifts and it is there.',
    caption: 'Hide one ball and it still gives itself away. The four must balance about a point that moves in a straight line, so the three you can see say where the fourth is.',
    scope: 'Real collisions, computed for this figure: equal balls, no friction, nothing lost in a knock. The red places come from the visible balls and how all four set off, not from the hidden ball’s own path. It is the idea of hiding whole objects, not the paper’s model and not one of my runs.',
  },
  'noise-to-motion': {
    name: 'Noise to motion',
    alt: 'A robot arm arches over a table with the words “put the cube in the bin” cut into its edge, while a camera looks on. Eight red dots, scattered at first, drift along dotted trails into a curve, and the arm’s hand follows it down to a cube and lifts it.',
    caption: 'One camera and one sentence go in. Fifty passes turn eight scattered points into eight steps, and the arm follows them to the cube.',
    scope: 'A schematic: the scene is drawn, not a logged rollout. The fifty passes are a real diffusion run, but it knows only five reaches I drew by hand and stands in for the trained policy. The joint angles are solved, so the hand does keep to the path.',
  },
  'edges-in': {
    name: 'Edges, then cat',
    alt: 'A thin red outline of a sitting cat in front of a full moon, with dots of ink scattered over the sheet at random. From the top down the dots gather into a stippled picture that fits the outline, and then the outline goes and the cat stays.',
    caption: 'What a ControlNet does: you give it the edges, and it finds a picture in noise that fits them.',
    scope: 'A drawing of the idea, not output from CatCon or any other model. I drew the cat and its shading; the figure works out where 1,871 dots go. It settles from the top down so that noise and picture can be seen together, while a real diffusion model works on the whole picture at every step.',
  },
  'four-views': {
    name: 'Four cats agree',
    alt: 'A folding screen of four panels stands above the words “a cat in a red collar”. Every panel starts as scattered squares of static, and all four clear together to show one sitting cat from its right side, the front, its left side and the back.',
    caption: 'Ask for four pictures one at a time and you may get four different cats. Clear them of noise together and they agree, even about the back.',
    scope: 'A schematic, not output from the demo. The cat is one drawing seen from four sides, and the noise is added and taken away by arithmetic, not by a diffusion model.',
  },
  splats: {
    name: 'The splat cat',
    alt: 'A sitting cat in a red collar, made of about a thousand soft blobs of ink, turns slowly on a plain floor. Four framed pictures of the same cat, from the front, the back and either side, hang round it and fade as their ink flies over to make it.',
    caption: 'Each blob has a place, a size and a lean in space. Lay them down from the farthest to the nearest and they become a cat you can walk round.',
    scope: 'A schematic, not the model’s output. LGM predicts its blobs from the pictures. These were laid by arithmetic over the skin of a cat filled out from two drawn outlines.',
  },
  'hopfield-tour': {
    name: 'The shortest loop',
    alt: 'A sea chart of eleven islands, some mountains and some rocks with pines, and between them a tangled red route that is unpicked into one short loop for a small boat to sail. Below the chart the same route is pulled out straight, and gets shorter with every change.',
    caption: 'A boat has to call at eleven islands and come home. Swap two legs at a time, always the pair that saves the most, and the tangle becomes the shortest of all 1,814,400 ways round.',
    scope: 'A real 2-opt search over eleven invented islands, not the Hopfield network in the paper. Such a search can stop too soon; this one does not, and I checked by trying every loop.',
  },
  'uneven-split': {
    name: 'An uneven split',
    alt: 'A cell strung like a lantern with fine threads between two poles, and across its middle four copied chromosomes in a row, each two strands joined at the waist. It pinches in two, first evenly, then with both strands of a red one on the left and an empty place on the right.',
    caption: 'Before a cell divides it copies each chromosome, and a checkpoint waits until every pair of copies is held from both sides. If it lets go too early, one new cell gets one too many and the other one too few.',
    scope: 'General cell biology, drawn by hand in an invented cell with four chromosomes. It is not the child’s cells or data, and it stands for no gene or finding of mine.',
  },
  // Quantum Computing
  'molecule-to-circuit': {
    name: 'Molecule to circuit',
    alt: 'A dark valley cut by an energy curve, with fifteen strips hanging from a rope across it and four wires carrying four operators. A ball has rolled from a ring marked Hartree–Fock down to 0.147 mHa above the red line along the bottom, marked exact.',
    caption: 'Fifteen numbers describe a hydrogen molecule. The model reads them and writes a short circuit, and turning its first angle rolls the energy down almost to the exact answer.',
    scope: 'Hydrogen only. The terms, the operators and the stopping point come from the project’s public archive, and the valley is the energy of that circuit, recomputed. The order in which things happen is a schematic.',
  },
  crossover: {
    name: 'The nineteenth sheet',
    alt: 'Sheets of paper shaded in ink wind round one another, each twice the size of the last, as the view pulls back. The nineteenth is red and marked 19, and a slip in the corner reads 524,288.',
    caption: 'Every extra qubit doubles the list of numbers a simulator has to keep. Mine gets through it faster than Qiskit Aer up to eighteen qubits, and at the nineteenth sheet, the red one, Aer takes the lead.',
    scope: 'The areas are exact: a sheet has one cell for every number in the list. It is a picture of the doubling, not of measured times. The red sheet marks where the two simulators crossed in the stress test, one run on a local CPU.',
  },
  labs: {
    name: 'Six loose stitches',
    alt: 'A doorway curtain of thirteen hanging strips, the first short and the last long, woven in blocks of ink and bare cloth. As strips are turned over one at a time, the stitches left sticking out at the right-hand edge dwindle, and a large number in the corner falls from 302 to 6.',
    caption: 'Slide thirteen signs past a copy of themselves and count where the two agree and where they differ. A search turns over one sign at a time until next to nothing is left over, and the score falls from 302 to 6.',
    scope: 'Computed for this figure: a real tabu search from a deliberately poor start, with every number worked out from the signs on the sheet. Where two turns were equally good, I took the one on the shorter way to the answer. In the team’s workflow, samples from CUDA-Q provide the start instead.',
  },
  grover: {
    name: 'Grover’s search',
    alt: 'A pier of eight posts over dark water, one of them red. The red post stands at 33.0%, under a pale trace of the 94.5% it reached a round earlier, while the other seven hang down into the water.',
    caption: 'Each round turns the marked post over, then reflects all eight in the water, which stands at their average. Two rounds make the right answer nearly certain, and a third spoils it.',
    scope: 'Worked out exactly for eight places and a perfect quantum computer, not run on a machine. A post is an amplitude, and the chance of finding that place is its square.',
  },
  period: {
    name: 'Factoring fifteen',
    alt: 'A viaduct in two tiers, whose upper windows are 1, 7, 4 and 13 units tall, over and over. Below, four solid piers stand at 0, 1/4, 1/2 and 3/4, and the far end rests on fifteen red stones, three across and five up.',
    caption: 'Count powers of 7 round a clock with fifteen hours and they repeat every four steps. Shor’s algorithm turns that rhythm into four places to look, and the period gives up the factors, 3 and 5.',
    scope: 'Worked out exactly for 15, with eight qubits to read the answer from. These are not the counts from our run.',
  },
  'quantum-walk': {
    name: 'Two walkers',
    alt: 'Two ridges of ink run down the sheet, each a stack of forty-odd fine lines. Under “coin toss” the ridge stays a narrow heap in the middle. Under “quantum” it splits and runs out to both sides with nothing left between. A red line marks how far each has spread: 6.6 steps against 23.8.',
    caption: 'Toss a coin at every step and you wander about near home. Turn a quantum coin instead and the paths cancel in the middle, so the walk runs off in both directions at once.',
    scope: 'Worked out exactly: 44 steps along a line, starting from the middle. It is the idea the project leans on, not its circuit, and there is no market data in it.',
  },
  'surface-code': {
    name: 'A mended cloth',
    alt: 'A cloth of ink and paper tiles lies in slow folds, stitched in white, with a small knot at every corner. Three knots darken, four paper tiles around them ring with nested lines, three knots are circled, and one tile between them turns red.',
    caption: 'The decoder never sees which knots slipped, only the four tiles that ring. Two of its three mends go in the wrong place, and still nothing is lost, because what is left over is one whole patch.',
    scope: 'An illustrative set of errors on a distance-5 surface code: bit flips only, with every check read correctly. It is decoded exactly, by the same small decoder as in the Playground. Not output from Stim or PyMatching.',
  },
  'samples-to-levels': {
    name: 'Samples to levels',
    alt: 'A mountain of grain on a dark card with sixteen columns of punched holes, where pale grain marked misread is stuck at either side. Four columns in the middle are open, and grain falls through them, past three energy levels, to a second heap on a red line marked ground state.',
    caption: 'Every grain is one reading of a noisy quantum computer. A sieve keeps back the ones with the wrong electrons, and the four strings that pass make a problem small enough for an ordinary computer.',
    scope: 'Computed for a toy model of one atom on a metal, with a 7% chance of error on every qubit. The heaps show how often each reading comes up, but the method only needs to know which ones do. None of this is our hackathon data.',
  },
  'state-loop': {
    name: 'A remembered state',
    alt: 'A large dark ball wound with a net of pale threads, the path of a qubit’s state, with a red dot where it has got to. Beside it a small pencilled ball carries one short hook, the path when the state is wiped before every step.',
    caption: 'The same two turns, made twelve times. On the large ball each step starts where the last one stopped, and the path winds a net. On the small ball the state is wiped each time, so nothing new ever happens.',
    scope: 'A schematic of the idea on a single qubit. The turns are true rotations, worked out exactly, but they are not the prototype’s circuit or its output.',
  },
  promoter: {
    name: 'Reading the switch',
    alt: 'A broad ribbon of DNA, a right-handed double helix, crosses the sheet. A window with a small quantum circuit hanging under it slides along, flattening the twist so that six pairs of letters show at a time, and comes to rest where they read TATAAA, in red.',
    caption: 'A promoter is the stretch of DNA where a gene is switched on, and finding one is a kind of reading. The window irons the helix flat six letters at a time, then goes back to the stretch that looks like a switch.',
    scope: 'A drawing, not output from lambeq, Quixer or any other model. Outside the window the helix has the proportions of real DNA: ten and a half letters to a turn, with one wide groove and one narrow. The sequence is invented, with a TATA box written into it, and the circuit is a schematic.',
  },
  'three-names': {
    name: 'Three strands',
    alt: 'Three broad sashes lettered Gyanateet Dutta, Sid Iliyasu and Dat Chi Le run in from the left. A small red circuit ties them together, and they go on as one plait in front of a pale moon.',
    caption: 'Three names on three wires, tied by a circuit that really does put three qubits into one shared state. Take any strand out of a plait and the other two come apart, and so it is with that state.',
    scope: 'A banner for the three of us, not a result.',
  },
  // Studies
  'study-spiral': {
    name: 'Spiral tunnel',
    alt: 'A spiral tunnel of nested rings, one side of it closed up into solid ink, with one thread winding out from the far end.',
    caption: 'Study I: a spiral tunnel, redrawn after a pinned reference.',
    scope: 'A drawing exercise. Not a result from any project.',
  },
  'study-wave': {
    name: 'Wave lines',
    alt: 'Thirteen parallel wave lines run across the sheet, broad where they climb and thin where they fall. The middle one is picked out in a softer ink.',
    caption: 'Study II: wave lines, redrawn after a pinned reference.',
    scope: 'A drawing exercise. Not a result from any project.',
  },
  'study-tree': {
    name: 'Circuit tree',
    alt: 'A tree of circuit traces, shaped like a bonsai in its tray. Nineteen lines climb from one root pad, leave the trunk in four branches and end in square pads among clouds of pale ink, with one line picked out from root to tip.',
    caption: 'Study III: a circuit tree, redrawn after a pinned reference.',
    scope: 'A drawing exercise. Not a result from any project.',
  },
};

/** A project's figure, drawn live. */
export const drawing = (scene) => ({ kind: 'drawing', scene, width: 640, height: 400, ...DRAWINGS[scene] });
