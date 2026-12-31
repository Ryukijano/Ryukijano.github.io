WarpPhysics is my study of what happens when you train a neural network to simulate cloth. I measured how far the networks drift from the real simulator, then went looking for where the drift comes from.

A cloth simulator does the same small job over and over. Given where every point of the cloth is and how fast it's moving, it works out where they will all be one sixtieth of a second later, then does it again. If a neural network could learn that one step, you'd have a simulator made of matrix multiplications, which GPUs are good at. You could also differentiate through it, which helps when you want to plan or fit parameters.

The hard part is doing it again and again. After the first few frames the network is working from its own last answers, small errors included, and it has to carry on from there.

## The cloth

Each cloth is a square metre, held as a grid of 32 × 32 points. It hangs, falls or blows in the wind, and in many of the runs it meets a still or moving sphere.

The motion comes from a solver written for this project. It uses XPBD, extended position-based dynamics, which moves the points and then corrects them until the threads are close to their proper length. It is PyTorch with a small C kernel. Despite the project's name, it does not use NVIDIA Warp.

The networks get a head start. If you ignore the threads and let each point carry on under gravity, one step from a true state lands about 1.5 mm from the solver's answer. The two networks below only learn the correction to that guess, from the last four frames, the wind, the material and the path of the sphere.

One is a convolutional network that works on the grid itself. The other is a Transformer that works in a compressed space, learned by a variational autoencoder. (The repository calls them D0 and D3.) Two other designs were about ten times worse on the first frame, so I dropped them.

## How fast the error grows

Both networks start about a millimetre from the solver. After 32 frames, about half a second, neither is usable.

<!-- figure 1 -->

The usual remedy is to train through several steps at once, so that the network is penalised for the errors it causes later. That helped the convolutional network on every seed. At 32 frames, the error was 127 to 154 mm after training one step ahead, and 85 to 87 mm after training four steps ahead with a little noise on the input. The Transformer's best runs, with more training data, averaged 79 mm. On a cloth a metre across, that is still a different shape.

These are position errors over the test clips, from three random seeds. When the material, wind, sphere or pinning falls outside the training range, they are larger.

You can get the same kind of drift without a neural network. These are three copies of one cloth, run by one solver. Two of them are pushed about a millimetre off at every step, and this is where they end up half a second later.

<!-- optic -->

## Two rows with the same numbers

One row of my first results table, for the Transformer trained four steps ahead, had exactly the numbers of the two-step version. The hashes showed why: they were the same weights.

The training script scored the starting weights before it began, and saved a new checkpoint only if an epoch beat them. No epoch did, so it saved the starting weights under the new name.

The row stays in the table, marked as a duplicate, and [the note explaining it](https://github.com/Ryukijano/warpphysics-a100-ops/blob/main/INVALIDATED.md) is in the repository. Later runs also save the last epoch, and record whether the chosen weights are only the ones they started with. It left me with a real question, though. No epoch had beaten the starting weights, so why would training on longer rollouts make the Transformer worse?

## Checking each step against the solver

A position error at frame 32 tells you the cloth is in the wrong place, but not which step put it there. So I used the solver as a referee. Take any state, let the network and the solver each move it on by one frame, and measure the gap.

From true states, every network does well throughout. The median gap is between 0.3 and 0.5 mm, and about the same at frame 32 as at frame 2. From the network's own states, the gap grows with every frame. For the convolutional network trained one step ahead, it goes from 0.8 mm at frame 2 to 44 mm at frame 32. Training four steps ahead brings that down to 26 mm.

<!-- figure 2 -->

So the networks did learn the step. They didn't learn what to do with a cloth that is already slightly wrong, and one-step training never shows them one. The largest gaps are in the clips where the cloth touches something.

As for the Transformer, training on longer rollouts did help in two of the three setups I checked this way. In the third, with 180 training clips, going from two steps to four made things worse on two seeds out of three when the network ran from its own states. That tells me which stage of training to look at, but I don't have an explanation yet.

## Limits

- Every test clip comes from the same solver as the training data. There is no real cloth here, and three seeds give only a rough spread.
- The referee's number mixes two faults. Late in a rollout the cloth can be badly stretched, so part of the solver's correction is pulling it back into shape.
- I haven't timed the networks against the solver, so I can't say that they're faster.
