Xraybot shows you what a robot policy is doing while it does it. You type a task, a policy drives a robot in a simulator, and a web page shows each decision as it's made.

A success rate leaves a lot out. Suppose a policy hands over seven cubes out of ten. The score doesn't tell you what it was looking at when it dropped one, or what it was trying to do. Policies are getting larger, and some plan a second or two of motion from a single look at the scene, so there's plenty going on behind each score.

<!-- figure 0 -->

## What the page shows

One step is one decision. For each, the page keeps:

- the camera frames the policy was given;
- any text it wrote, and any object it boxed in a frame;
- the actions it chose, drawn over time;
- how far each gripper moved, and whether the task was solved;
- how strongly each part of the network responded.

You can also take over. Orbit the camera, move an object, or nudge the arm where the simulator allows it, then hand the scene back to the policy.

<!-- figure 1 -->

The policy above is ACT, by Tony Zhao and colleagues, using a checkpoint published by Hugging Face's LeRobot project. It looks at one camera, then commits to 100 steps for two arms, 14 values a step. This episode took three looks.

## Drawing the network

Xraybot also draws the network. If you print a model of nine billion parameters layer by layer, most of the list repeats, so Xraybot finds the repeats and folds them together.

To do that it gives every block a signature: a hash of its class, the shapes of its weights and the signatures of everything inside it. If the signatures in a stack repeat with some period, the stack folds into a formula. Qwen3.5-9B's 32 language layers become `8 × [GatedDeltaNet ×3, Attention]`, which means three recurrent layers and then one of attention, eight times over. It doesn't use a table of model families. A few odd layers in a long stack don't stop the fold, and each one is named.

None of this needs the weights. The model is built on PyTorch's meta device, where tensors have shapes and no contents, so the only download is a configuration file.

The next figure shows Ora, Amazon FAR's 9.4-billion-parameter vision-language-action model, folded this way.

<!-- figure 2 -->

## Where the readings come from

They come from ordinary forward hooks, the callbacks PyTorch runs after each module. Keeping every activation of a model this size would fill the memory quickly, so I keep one number per module per step: the largest root-mean-square of its output over the calls in that step. Each reading is stored with the frames, actions and outcome of the same decision, which a bare hook doesn't give you.

This is cheap and works on any network. It tells you which parts are responding strongly. It doesn't tell you why, and Xraybot doesn't test for causes.

## Policy, robot adapter, station

Xraybot has three parts, and you can replace any of them:

- a **policy**, a Python class with three methods;
- a **robot adapter**, which translates between the policy's numbers and the robot's joints;
- a **station**, which is the simulator.

Each declares what it reads and produces. If the cameras, state or actions don't match, the app refuses the pairing and gives every reason before anything moves.

The parts often can't share a Python environment, so they can run as separate processes or on separate machines. Messages are JSON and raw array bytes, never pickled objects, because unpickling a message can run whatever code is in it. Both ends prove that they hold a shared key without sending it.

Physics only advances while actions are being played, unless you let it run. If the model is slow, the simulation waits for it and the scene doesn't drift in the meantime.

## Does it change the policy?

A viewer is no use if the policy behaves differently inside it. A script in the repository runs the same checkpoint, tasks and seeds through LeRobot's own evaluator and through Xraybot, counts the successes, and checks that the first input the policy receives is identical.

By the README's count, SmolVLA, from the LeRobot team, solved 10 of 10 LIBERO-Object tasks both ways, and ACT solved 7 of 10 cube transfers both ways. I was only checking that the two counts agree, and ten episodes are far too few to rank a policy by.

Ora also runs, driving two YAM arms in Isaac Sim. I haven't measured how often it succeeds.

## Limits

- Everything here is simulation. Pausing for a slow policy is convenient for study, but a real robot won't wait.
- LeRobot policies that read several past observations, such as Diffusion Policy, or that blend a new plan at every step, are refused.
- The web page has no login, and traffic between machines isn't encrypted after the handshake. Keep it on a network you trust.
- It's version 0.2, an early research tool, installed from GitHub.
