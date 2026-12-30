I grew up playing games and messing about with game engines and simulations. That is me in the photograph above.

If you are going to end up in computing, games are not a bad place to start. A game holds a renderer, a physics simulation, characters that have to decide what to do, and hardware working flat out to keep all of it on time. Over the years my interest moved from the games to the things inside them: graphics cards, physics, machine learning. Somewhere along the way, making things became the better game. I once put it as "building is the next gaming", and I still think that is about right.

## Teaching myself

I studied at KIIT in Bhubaneswar, and a lot of what I learnt there I learnt on my own time, by trying things.

In 2022 I wrote my [first preprint](/work/hopfield-networks-and-tsp), on whether a Hopfield network, an idea from the 1980s, could find short routes for a travelling salesman. The experiments were small. Around the same time came a simulated racing car whose whole character depended on [the reward I wrote for it](/work/aws-ai-ml-scholar), and Hugging Face's reinforcement learning course, where I trained agents to [survive Doom and play football](/work/deep-rl-and-hugging-face).

In the spring of 2023 Hugging Face and Google lent TPUs to anyone with a reasonable idea for steering a diffusion model. A teammate and I built [CatCon](/work/jax-diffusers-sprint), and trained it in JAX. My [Hugging Face page](https://huggingface.co/Ryukijano) from that year is a mixed bag: speech, music genres, satellite photographs, anime.

## Research at Leeds

For my [master's thesis](/work/msc-thesis-surgical-video-prediction) I trained a model to predict what happens next in a clip of robotic surgery. For [Dalton Mills](/work/dalton-mills-vr-reconstruction), a Victorian mill in Keighley that burnt out in 2022, I worked with Alex Neish, Yuan Gao, Simon Popple and Alex Butterworth on bringing the building back in virtual reality. Our 3D model had to come from ten photographs, and it was meant for people who care about what was really there. A generative model always gives an answer, so much of the work was deciding when not to use it.

After that came [surgical video](/work/aims-surgical-phase-detection), as a research intern with the AIMS group. Expert labels are scarce there, so we taught a model from unlabelled recordings first and asked how far that would carry it. The result was a paper at IEEE ISBI 2026, with Aya Hammad, Thomas Archer, Qi Dou, Noor Mohammed and Sharib Ali. The question I took from it is this one:

> Can a model learn how a procedure evolves over time without depending entirely on dense labels and supervised temporal decoders?

## Quantum computing

My interest in quantum computing did not come from games. I like the mathematics, and the question of what a different kind of computer would be good for.

Sid Iliyasu, Dat Chi Le and I started [Quantum Buddies](/work/quantum-buddies) in 2025, mostly to have a home for what we made at hackathons, from [market simulation](/work/city-of-london-quantum-hackathon) to [genomics](/work/bradford-quantum-hackathon-2025). The largest project was [H-cGQE](/work/h-cgqe-conditional-gqe), a Transformer that reads a molecule and proposes a circuit for it. It gets the smallest molecule there is right, and does not reliably improve on its starting point for anything bigger. On the side I wrote [a simulator in Rust](/work/quantumforge), which showed me roughly where a simple program stops keeping up with a clever one: nineteen qubits.

## GPUs and simulation

I have also kept working on graphics hardware. On an NVIDIA DGX Spark I went through [twenty-two small CUDA labs](/work/cuda-blackwell-labs), each a question with a number for an answer. Later I trained [a network to step simulated cloth](/work/warpphysics). It was accurate for one frame, and after half a second it had drifted too far to use.

## What I am building now

I build systems, and I care about every layer of them. At the moment that means world models, which let a machine imagine many futures before it chooses one, [GPU code to make the imagining cheaper](/work/branchrt), and [Xraybot](/work/xraybot), an open-source tool for looking inside a model while it decides. It also means quantum computing, where the machine itself is still being invented.

The computers I grew up with did what they were told. The next ones will predict, act, and in some cases compute with quantum physics. I want to help design them as whole systems: the architecture, the hardware underneath, and the evidence that any of it works. And I want to do it in the open, so that someone else can take it apart and build what I did not think of.
