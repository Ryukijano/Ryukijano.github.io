I grew up in Tezpur, in Assam, and for a good while a computer was a thing I played games on. The photograph above is from around then.

If you are going to end up in computing, games are not a bad place to start. A game holds a renderer, a physics simulation, characters that have to decide what to do, and hardware working flat out to keep all of it on time. I won't pretend that I saw it that way as a child. What I can say is that, over the years, the interest moved from the games to the things inside them: graphics cards, physics, machine learning. Somewhere along the way, making things became the better game. I once put it as "building is the next gaming", and I still think that is about right.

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

At the moment I work mostly on world models and robot policies. In [one study](/work/world-model-action-ranking), larger world models kept predicting better, but past a certain size they did not choose better actions. I am also building [Xraybot](/work/xraybot), an open-source tool that shows what a robot policy saw, what it did and which parts of the network responded. I write up what I learn as I go, [starting with motor control](https://huggingface.co/blog/Ryukijano/from-motor-control-to-agentic-robotics).

Next, I want to design model architectures of my own. I want to keep releasing open-source tools that cover a whole system, from the GPU code to what the robot does. And I want to do research on world models and physical systems whose results still hold when the actions are really carried out. I am a research technician at the University of Leeds, and I still play games.
