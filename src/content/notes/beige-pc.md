I grew up in Tezpur, in Assam, and for a good while a computer was a thing I played games on. The photograph above is from around then.

If you are going to end up in computing, games are not a bad place to start. A game holds a renderer, a physics simulation, characters that have to decide what to do, and hardware working flat out to keep all of it on time. I won't pretend that I saw it that way as a child. What I can say is that, over the years, the interest moved from the games to the things inside them: graphics cards, physics, machine learning. Somewhere along the way, making things became the better game. I once put it as "building is the next gaming", and I still think that is about right.

## Teaching myself

I studied at KIIT in Bhubaneswar, and a lot of what I learnt there I learnt on my own time, by trying things.

In 2022 I wrote my [first preprint](/work/hopfield-networks-and-tsp), on whether a Hopfield network, an idea from the 1980s, could find short routes for a travelling salesman. The experiments were small. Around the same time came a simulated racing car whose whole character depended on [the reward I wrote for it](/work/aws-ai-ml-scholar), and Hugging Face's reinforcement learning course, where I trained agents to [survive Doom and play football](/work/deep-rl-and-hugging-face).

In the spring of 2023 Hugging Face and Google lent TPUs to anyone with a reasonable idea for steering a diffusion model. A teammate and I built [CatCon](/work/jax-diffusers-sprint), and trained it in JAX. My [Hugging Face page](https://huggingface.co/Ryukijano) from that year is a mixed bag: speech, music genres, satellite photographs, anime.

## Other people's problems

Then I moved to Leeds, and the problems started to come with other people attached.

For my [master's thesis](/work/msc-thesis-surgical-video-prediction) I trained a model to predict what happens next in a clip of robotic surgery. For [Dalton Mills](/work/dalton-mills-vr-reconstruction), a Victorian mill in Keighley that burnt out in 2022, I worked with Alex Neish, Yuan Gao, Simon Popple and Alex Butterworth on bringing the building back in virtual reality. Our 3D model had to come from ten photographs, and it was meant for people who care about what was really there. A generative model will always give you an answer, and much of the work was in deciding when not to take it.

After that came [surgical video](/work/aims-surgical-phase-detection), as a research intern with the AIMS group. Expert labels are scarce there, so we taught a model from unlabelled recordings first and asked how far that would carry it. It carried it to a paper, at IEEE ISBI 2026, with Aya Hammad, Thomas Archer, Qi Dou, Noor Mohammed and Sharib Ali. What stayed with me is the question under the accuracy figure:

> Can a model learn how a procedure evolves over time without depending entirely on dense labels and supervised temporal decoders?

## Quantum computing, for its own sake

I could draw a line from games to quantum circuits, but it would be made up. What I like is the mathematics, and the question of what a different kind of computer would be good for.

Sid Iliyasu, Dat Chi Le and I started [Quantum Buddies](/work/quantum-buddies) in 2025, mostly to have a home for what we made at hackathons, from [market simulation](/work/city-of-london-quantum-hackathon) to [genomics](/work/bradford-quantum-hackathon-2025). The largest piece so far is [H-cGQE](/work/h-cgqe-conditional-gqe), a Transformer that reads a molecule and proposes a circuit for it. It gets the smallest molecule there is right, and does not yet reliably move past its starting point on anything bigger. On the side I wrote [a simulator in Rust](/work/quantumforge), which showed me roughly where a simple program stops keeping up with a clever one: nineteen qubits.

## Underneath

The older interest, in the machine itself, never left. On an NVIDIA DGX Spark I worked through [twenty-two small CUDA labs](/work/cuda-blackwell-labs), each a question with a number for an answer. Later I taught [a network to step simulated cloth](/work/warpphysics) and watched it drift within half a second. Games solved cloth, to their own satisfaction, a long time ago. Doing it with a learned model is a good way to find out how much they knew.

## Things that act

What I think about most at the moment is machines that have to do something: perceive a scene, imagine what each action would lead to, choose one, and notice whether it worked.

It turns out that a model can imagine well and still [choose badly](/work/world-model-action-ranking), and that making it bigger only helps up to a point. It is also surprisingly hard to see why a robot policy did what it did, so I am building [Xraybot](/work/xraybot) to show it. I have been writing down what I understand as I go, [from motor control upwards](https://huggingface.co/blog/Ryukijano/from-motor-control-to-agentic-robotics).

I am a research technician at the University of Leeds. I would like to go on building things that are more capable than the last ones. I still play games, too.
