A cloth simulator does the same small job over and over. Given where every point of the cloth is and how fast it is moving, it works out where they will all be one sixtieth of a second later, then does it again. Suppose a neural network could learn that one step. It would be a simulator made of matrix multiplications, which GPUs are good at, and one you could differentiate through, which helps when you want to plan or fit parameters.

The hard part is the "again". Left to run, the network soon stops seeing true states. It sees its own last answers, with small errors in them, and has to carry on from there.

WarpPhysics is my study of that problem: train networks to step simulated cloth, measure how far they drift, then find out where the drift comes from.

## The cloth

Each cloth is a square metre, held as a grid of 32 × 32 points. It hangs, falls or blows in the wind, and in many of the runs it meets a still or moving sphere.

The motion comes from a solver written for this project. It uses XPBD, extended position-based dynamics, which moves the points and then corrects them until the threads are close to their proper length. It is PyTorch with a small C kernel. Despite the project's name, it does not use NVIDIA Warp.

The networks do not start from nothing. If you ignore the threads and let each point carry on under gravity, one step from a true state lands about 1.5 mm from the solver's answer. The two networks below learn only the correction to that guess, from the last four frames, the wind, the material and the path of the sphere.

D0 is a convolutional network that works on the grid itself. D3 is a Transformer that works in a compressed space, learned by a variational autoencoder. Two other designs were about ten times worse on the first frame, so I dropped them.

## Good for a frame, lost within half a second

After one frame, D0 and D3 are both about a millimetre from the solver. After 32 frames, about half a second, neither is usable.

<!-- figure 1 -->

The usual remedy is to train through several steps at once, so that the network answers for errors it causes later. It helped D0 on every seed. At 32 frames, the error was 127 to 154 mm after training one step ahead, and 85 to 87 mm after training four steps ahead with a little noise on the input. The best D3 runs, with more training data, averaged 79 mm. On a cloth a metre across, that is still a different shape.

These are position errors over the test clips, from three random seeds. When the material, wind, sphere or pinning falls outside the training range, they are larger.

Here is the same trouble with nothing learned in it. Take one cloth and one solver, spoil every step by about a millimetre, and look half a second later.

<!-- optic -->

## The model that was not there

One row of my first results table, for D3 trained four steps ahead, had exactly the numbers of the two-step version. The hashes showed why: they were the same weights.

The training script scored the starting weights before it began, and saved a new checkpoint only if an epoch beat them. No epoch did, so it saved the starting weights under the new name.

The row stays in the table, marked as a duplicate, and [the note explaining it](https://github.com/Ryukijano/warpphysics-a100-ops/blob/main/INVALIDATED.md) is in the repository. Later runs also save the last epoch, and record whether the chosen weights are only the ones they started with. Behind the mistake was a real question: why would training on longer rollouts make D3 worse?

## Asking the solver

A position error at frame 32 says the cloth is in the wrong place. It does not say which step put it there. So I used the solver as a referee. Take any state, let the network and the solver each move it on by one frame, and measure the gap.

Do that from true states and every network is good throughout. The median gap is between 0.3 and 0.5 mm, and about the same at frame 32 as at frame 2. Do it from the network's own states and the gap grows with every frame. For D0 trained one step ahead, it goes from 0.8 mm at frame 2 to 44 mm at frame 32. Training four steps ahead brings that down to 26 mm.

<!-- figure 2 -->

So the step itself was learned. What was not learned is what to do with a cloth that is already slightly wrong, and in one-step training the network never meets one. The largest gaps are in the clips where the cloth touches something.

As for D3, longer training did help it in two of the three setups I checked this way. In the third, with 180 training clips, going from two steps to four made its own-state steps worse on two seeds out of three. The check places the problem in that stage of training. It does not explain it.

## What this does not settle

- Every test clip comes from the same solver as the training data. There is no real cloth here, and three seeds give only a rough spread.
- The referee's number mixes two faults. Late in a rollout the cloth can be badly stretched, so part of the solver's correction is pulling it back into shape.
- I have not timed the networks against the solver, so I cannot say that they are faster.
