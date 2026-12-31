I grew up playing games and messing about with game engines and simulations. That's me in the photograph above.

If you're going to end up in computing, games aren't a bad place to start. A game holds a renderer, a physics simulation, characters that have to decide what to do, and hardware working flat out to keep all of it on time. Over the years I got more interested in the things inside the games: graphics cards, physics, machine learning. Somewhere along the way, making things took over from playing them. I once put it as "building is the next gaming", and I still think that's about right.

## Teaching myself

I studied at KIIT in Bhubaneswar, and a lot of what I learnt there I learnt in my own time, by trying things.

In 2022 I wrote my [first preprint](/work/hopfield-networks-and-tsp), on whether a Hopfield network, an idea from the 1980s, could find short routes for a travelling salesman. The experiments were small. Around the same time I was training a simulated racing car in AWS DeepRacer, where the way it drove came down to [the reward I wrote for it](/work/aws-ai-ml-scholar). I also took Hugging Face's reinforcement learning course, and trained agents to [survive Doom and play football](/work/deep-rl-and-hugging-face).

In the spring of 2023 Hugging Face and Google lent TPUs to anyone with a reasonable idea for steering a diffusion model. A teammate and I built [CatCon](/work/jax-diffusers-sprint), and trained it in JAX. My [Hugging Face page](https://huggingface.co/Ryukijano) from that year is a mixed bag: speech, music genres, satellite photographs, anime.

## Research at Leeds

For my [master's thesis](/work/msc-thesis-surgical-video-prediction) I trained a model to predict what happens next in a clip of robotic surgery. For [Dalton Mills](/work/dalton-mills-vr-reconstruction), a Victorian mill in Keighley that burnt out in 2022, I worked with Alex Neish, Yuan Gao, Simon Popple and Alex Butterworth on bringing the building back in virtual reality. Our 3D model had to come from ten photographs, and it was meant for people who care about what was really there. A generative model always gives an answer, so much of the work was deciding when not to use it.

After that I worked on [surgical video](/work/aims-surgical-phase-detection), as a research intern with the AIMS group. Expert labels are scarce there, so we trained a model on unlabelled recordings first, to see how far that would carry it. That became a paper at IEEE ISBI 2026, with Aya Hammad, Thomas Archer, Qi Dou, Noor Mohammed and Sharib Ali. It left me wondering how much a model can learn about the way an operation unfolds before anyone labels it.

## Quantum computing

My interest in quantum computing didn't come from games. I like the mathematics, and I like asking what a different kind of computer would be good for.

Sid Iliyasu, Dat Chi Le and I started [Quantum Buddies](/work/quantum-buddies) in 2025, mostly to have a home for what we made at hackathons, from [market simulation](/work/city-of-london-quantum-hackathon) to [genomics](/work/bradford-quantum-hackathon-2025). The largest project was [H-cGQE](/work/h-cgqe-conditional-gqe), a Transformer that reads a molecule and proposes a circuit for it. It gets hydrogen right, which is the smallest molecule there is, and doesn't reliably improve on its starting point for anything bigger. On the side I wrote [a quantum-circuit simulator in Rust](/work/quantumforge), which on my benchmark beats Qiskit Aer up to eighteen qubits and loses from nineteen.

## GPUs and simulation

I've also kept working on graphics hardware. On an NVIDIA DGX Spark I wrote [twenty-two small CUDA labs](/work/cuda-blackwell-labs), from measuring memory bandwidth down to a single FP4 instruction. Later I trained [a network to simulate cloth](/work/warpphysics). It was accurate for one frame, and after half a second it had drifted too far to use.

## What I'm building now

Mostly [Xraybot](/work/xraybot), an open-source tool for looking inside a robot policy while it decides. I'm also writing [GPU code to make it cheaper for a robot to imagine many futures](/work/branchrt) before it picks one, and I'm still working on quantum computing, where the machines themselves aren't finished.

In the long run I'd like to help design computers that can predict and act, and quantum ones too. I want to work on the whole system, from the model down to the hardware, and find out whether it works. And I'd like to do it in the open, so other people can take it apart and mess about with it too.
