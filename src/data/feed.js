/**
 * The feed at /doomscroll, in the order it is first scrolled. A card is one thing
 * to look at and what there is to say about it, if anything:
 *
 *   print    a moving print, over the whole card. With no title it is only that,
 *            and rests.js says what it is to a reader who can’t see it.
 *   drawing  a figure that draws itself, with its steps in words
 *   clip     something recorded for a project
 *   optic    a live picture the reader can change
 *   show     one of the components FeedPage knows by name
 *
 * `to` is where its title leads, and its id if that is a project. A drawing, a
 * clip and an optic bring their own line of scope. Someone's rare disease is
 * left out: it has no place between Doom and a sunset.
 *
 * Nothing is imported here, so that these words stay out of the first download.
 */
const work = (slug, card) => ({ id: slug, to: `/work/${slug}`, ...card });
const rest = (print) => ({ id: print, print });

export const FEED = [
  { id: 'start', print: 'tower', to: '/about', title: 'Gyanateet Dutta', line: 'I build machine learning systems, GPU code and quantum circuits, and then I find out whether they work. Scroll down to see them.' },
  work('deep-rl-and-hugging-face', {
    clip: 0,
    title: 'Doom',
    line: 'I trained this agent to survive in it, on Hugging Face’s deep reinforcement learning course. It had to be in here somewhere.',
  }),
  work('xraybot', {
    print: 'frames',
    title: 'See inside a robot’s network while it runs',
    line: 'My open-source tool, Xraybot, runs a robot policy in a simulator. At every step it records what the robot saw, what it did and what its network was doing.',
  }),
  work('warpphysics', {
    optic: 'cloth',
    title: 'Watch a small error grow',
    line: 'Three copies of one cloth, and two of them land slightly off at every step. It’s white where they agree and splits into colour where they’ve drifted apart.',
  }),
  rest('blossom'),
  work('aims-surgical-phase-detection', {
    drawing: 'phases',
    title: 'This model follows an operation',
    line: 'It watches the video and names the phase. Expert labels are scarce, so it learns from unlabelled video first. It’s my paper at IEEE ISBI 2026.',
  }),
  work('h-cgqe-conditional-gqe', {
    print: 'isoline',
    title: 'A Transformer that writes quantum circuits',
    line: 'Give our model a molecule and it writes a circuit for finding its lowest energy. It gets hydrogen right. On anything larger it doesn’t reliably beat its starting point yet.',
  }),
  {
    id: 'beige-pc',
    show: 'portrait',
    to: '/notes/beige-pc',
    title: 'Me, some time ago',
    line: 'I grew up on games, and over the years I got more interested in what was inside them.',
  },
  work('branchrt', {
    print: 'canopy',
    title: 'Some robots imagine before they move',
    line: 'They play out many futures, all from the same past. BranchRT is my attempt to let them share one copy of it. No real robot model has run on it yet.',
  }),
  work('causal-jepa-reproduction', {
    print: 'cloud',
    title: 'I checked a paper’s claims in public',
    line: 'It’s about world models, and I re-ran four of its claims. The theorem held up on synthetic data, but the headline gains didn’t reproduce on my setup.',
  }),
  rest('cove'),
  work('dalton-mills-vr-reconstruction', {
    optic: 'mill',
    title: 'A burnt mill, from ten photographs',
    line: 'Dalton Mills in Keighley was gutted by fire in 2022. We made a 3D model from the photographs and rebuilt the mill in VR.',
  }),
  {
    id: 'wave',
    show: 'burgers',
    to: '/playground',
    title: 'Break a wave',
    line: 'Tap it for a push. The tall parts move faster than the short ones, so it leans over until it becomes a cliff.',
  },
  work('aws-ai-ml-scholar', {
    print: 'torii',
    title: 'Teaching a car to race',
    line: 'The car is simulated, and it learns from the rewards I write for it. I finished in the top 15% of the 2022–23 AWS scholarship league.',
  }),
  work('yquantum-2025-yale', {
    print: 'savanna',
    title: 'Factoring 15 took us 21 qubits',
    line: 'Alisa Petrusinskaia and I wrote a general version of Shor’s algorithm at YQuantum 2025. By our own record, it won first prize among the virtual participants in its challenge.',
  }),
  {
    id: 'decoder',
    show: 'surface',
    to: '/playground',
    title: 'Fool the decoder',
    line: 'Each circle is a qubit, and a tap flips it. The decoder sees only what lights up, and can always repair two flips. Try three side by side in one row.',
  },
  rest('pine'),
  work('agentic-structure-from-motion', {
    print: 'crossing',
    title: 'My model loses to one of its own tools',
    line: 'I trained it to pick the right matching tool for each hard pair of photographs. On 50 pairs it manages 62%, and just running LoFTR every time gets 88%.',
  }),
  {
    id: 'motor-control',
    print: 'river',
    to: 'https://huggingface.co/blog/Ryukijano/from-motor-control-to-agentic-robotics',
    title: 'Tell a robot to “pick up the mug”',
    line: 'I wrote an article on what happens next in every layer of it, from torque to language models.',
  },
  work('city-of-london-quantum-hackathon', {
    drawing: 'quantum-walk',
    title: 'Simulating a market with a quantum walk',
    line: 'My team, Quantum Buddies, took a prototype of this to Mansion House in 2025, as one of four finalists in the Lord Mayor’s hackathon.',
  }),
  work('gemma-le-vla-policy', {
    print: 'contact',
    title: 'Robot control from parts anyone can download',
    line: 'SigLIP handles the camera, Gemma 3 reads the instruction and a diffusion transformer produces the motion. So far it has only run in simulation.',
  }),
  {
    id: 'music',
    print: 'harbour',
    to: 'https://soundcloud.com/user-294342891/know-me-project-1',
    title: 'I also make music',
    line: 'There’s a track called Know Me on SoundCloud.',
  },
  { id: 'kanagawa', show: 'plate', title: 'The Great Wave, three ways', line: 'Hokusai’s Under the Wave off Kanagawa as a woodblock print, as pixels and as a wireframe.' },
  work('cuda-blackwell-labs', {
    optic: 'corridor',
    title: 'Where a GPU suddenly slows down',
    line: 'Each gate is more data to copy than the last, and a brighter gate was copied faster. Past 8 MB the light drops. The red gate only marks the memory’s rated speed.',
  }),
  rest('shore'),
  work('bradford-quantum-hackathon-2025', {
    print: 'canal',
    title: 'Training a quantum Transformer on made-up DNA',
    line: 'It memorised its training data and scored 52.2% on the test set, where guessing gets 50%. That’s partly because it could only read the start of each sequence.',
  }),
  work('got-jepa-surgical-tool-tracking', {
    drawing: 'tool-tracks',
    title: 'Finding a tool that left the picture',
    line: 'In keyhole surgery the instruments leave the frame and come back. My tracker has to know it’s the same one. There’s only code so far, and no score to show.',
  }),
  {
    id: 'essay',
    print: 'meadow',
    to: '/notes/beige-pc',
    title: 'How I ended up doing all this',
    line: 'The long version: video games, then graphics cards, machine learning and robots. I came to quantum computing by a different route.',
  },
  work('quantumforge', {
    drawing: 'crossover',
    title: 'My quantum simulator wins up to 18 qubits',
    line: 'From 19, Qiskit Aer is faster on my machine. I wrote mine from scratch in Rust.',
  }),
  rest('moon'),
  {
    id: 'research',
    print: 'orbit',
    to: '/research',
    title: 'Can a robot act on its own predictions?',
    line: 'That’s what I’m trying to find out, along with how far a model’s predictions of the physical world hold and what they cost to compute.',
  },
  work('multiview-diffusion-3d', {
    drawing: 'four-views',
    title: 'Four cats agree',
    line: 'Generate four pictures one at a time and you may get four different cats. Clear the noise from all four together and you get one. That’s the trick behind a demo I copied from a Hugging Face course.',
  }),
  work('b3tt3r-3d-reconstruction', {
    print: 'street',
    title: '3D from photographs, two at a time',
    line: 'MASt3R works out the shape of a scene from a pair, then starts from scratch with the next. B3tt3r is my unfinished attempt to give it a memory like Spann3R’s. I haven’t trained it.',
  }),
  rest('board'),
  work('msc-thesis-surgical-video-prediction', {
    drawing: 'next-frames',
    title: 'Robot surgery, a few frames ahead',
    line: 'For my MSc thesis I trained a model that watches part of a surgical exercise and predicts what comes next, at 22 frames a second.',
  }),
  work('pcos-edge-agent', {
    print: 'signal',
    title: 'An assistant that tries your own devices first',
    line: 'Each request goes to the smallest model that can answer it, in your browser, on your phone or on your desktop. The cloud comes last.',
  }),
  work('physics-informed-neural-networks', {
    print: 'reeds',
    title: 'Networks trained to obey an equation',
    line: 'They’re penalised every time they break the physics. I learnt how from the open textbook Physics-based Deep Learning.',
  }),
  work('cuda-kernel-development', {
    drawing: 'warps',
    title: 'A GPU’s threads wait for the slowest',
    line: 'They run in groups of 32 and take every step together. I’ve been an NVIDIA GeForce Student Ambassador since 2023, and I run CUDA and AI workshops.',
  }),
  {
    id: 'world-action-models',
    print: 'garden',
    to: 'https://huggingface.co/blog/Ryukijano/worldmodel',
    title: 'How robots went from copying to predicting',
    line: 'An article on robot learning, from imitating actions to predicting their consequences.',
  },
  rest('rail'),
  work('iquhack-2026-nvidia-labs', {
    drawing: 'labs',
    title: 'Every extra bit doubles the search',
    line: 'So a quantum circuit picks where an ordinary search starts. I guided Team Cubits through this one, NVIDIA’s challenge at MIT’s iQuHACK 2026, and the entry is theirs.',
  }),
  work('quantum-buddies', {
    print: 'palms',
    title: 'Quantum Buddies',
    line: 'Sid Iliyasu, Dat Chi Le and me. Hackathon projects tend to die on Sunday night, so we gave ours somewhere to live.',
  }),
  {
    id: 'tour',
    show: 'tour',
    to: '/playground',
    title: 'Untangle a route',
    line: 'Visit every city once and come home. Add a few of your own, then press Untangle to see how much shorter the route gets.',
  },
  work('hopfield-networks-and-tsp', {
    print: 'wires',
    title: 'A 1980s idea for a travelling salesman',
    line: 'My first preprint, in 2022, asked whether a Hopfield network could find him short routes.',
  }),
  rest('dusk'),
  work('nqcc-uk-quantum-hackathon', {
    drawing: 'samples-to-levels',
    title: 'How strongly hydrogen sticks to nickel',
    line: 'Rolls-Royce wanted to know. At the 2025 UK Quantum Hackathon we had three days, two quantum algorithms and a four-qubit model.',
  }),
  work('quantum-continuous-thought-machines', {
    print: 'hall',
    title: 'A network that takes its time',
    line: 'Sakana AI’s Continuous Thought Machine takes several steps before it answers. My early prototype puts small quantum circuits in its memory.',
  }),
  {
    id: 'water',
    optic: 'water',
    to: '/playground',
    title: 'Touch the water',
    line: 'Drag across it, or press to drop a stone.',
  },
  work('lgm-3d-model-generation', {
    drawing: 'splats',
    title: 'One photo in, a 3D model out',
    line: 'LGM turns the photo into a cloud of 3D Gaussians you can orbit. The model is its authors’. I ran the pipeline and hosted it, for a course.',
  }),
  rest('ridges'),
  work('quantum-error-correction', {
    print: 'tiles',
    title: 'Making quantum errors on purpose',
    line: 'In my workbench you build an error-correcting code, simulate its noise and compare the decoders that have to fix it.',
  }),
  work('jax-diffusers-sprint', {
    drawing: 'same-hand',
    title: 'Three weeks and some borrowed TPUs',
    line: 'That’s what a teammate and I had for the 2023 JAX Diffusers sprint. We built a ControlNet, an add-on that steers new images towards the style of one you show it.',
  }),
  rest('shrine'),
  work('qiskit-on-qubit', {
    drawing: 'grover',
    title: 'This search gets worse if you keep going',
    line: 'With eight items, Grover’s search is nearly certain after two rounds and much less so after a third. I learnt quantum computing in a folder of notebooks, and I still open it.',
  }),
  work('pothole-detection-arxiv', {
    clip: 3,
    title: 'Finding potholes in cheap dashcam video',
    line: 'We upscaled each blurry frame before looking for them. It’s a preprint by six of us, and I’m the second author.',
  }),
  rest('paint'),
  { id: 'end', print: 'offline', end: true },
];
