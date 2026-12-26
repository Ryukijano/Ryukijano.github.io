Run a robot policy in a simulator and you get a score: seven cubes out of ten handed over, say. The score does not tell you what the policy had in front of it when it dropped the eighth, or what it was trying to do. Policies are getting larger, and some plan a second or two of motion from a single look at the scene, so there is a good deal behind each number.

Xraybot is a tool for looking behind it. You type a task, a policy drives a robot in a simulator, and a web page shows each decision as it is made.

## What the page shows

One step is one decision. For each, the page keeps:

- the camera frames the policy was given;
- any text it wrote, and any object it boxed in a frame;
- the actions it chose, drawn over time;
- how far each gripper moved, and whether the task was solved;
- how strongly each part of the network responded.

You can also take over: orbit the camera, move an object, or nudge the arm where the simulator allows it, then hand the scene back to the policy.

<!-- figure 1 -->

The policy above is ACT, by Tony Zhao and colleagues, using a checkpoint published by Hugging Face's LeRobot project. It looks at one camera, then commits to 100 steps for two arms, 14 values a step. This episode took three looks.

## Folding a model down to its pattern

The second half of Xraybot reads the network itself. Print a model of nine billion parameters layer by layer and most of the list repeats.

So every block gets a signature, a hash of its class, the shapes of its weights and the signatures of everything inside it. If the signatures in a stack repeat with some period, the stack folds into a formula. Qwen3.5-9B's 32 language layers become `8 × [GatedDeltaNet ×3, Attention]`: three recurrent layers, then one of attention, eight times. No table of model families is involved. In a long stack, a few odd layers do not stop the fold, and each one is named.

This needs no weights. The model is built on PyTorch's meta device, where tensors have shapes and no contents, so the only download is a configuration file.

<!-- figure 2 -->

This is the view for Ora, Amazon FAR's 9.4-billion-parameter vision-language-action model, during one step. The depth of colour is the activation reading.

## What the readings are

They come from ordinary forward hooks, the callbacks PyTorch runs after each module. Keeping every activation of a model this size would fill the memory quickly, so I keep one number per module per step: the largest root-mean-square of its output over the calls in that step. Each reading is tied to the frames, actions and outcome of the same decision, and that link is what a bare hook does not give you.

It is a thermometer. It tells you which parts of the network are responding strongly, and nothing about why.

## Three parts that can live apart

I built Xraybot around three replaceable parts:

- a **policy**, a Python class with three methods;
- a **robot adapter**, which translates between the policy's numbers and the robot's joints;
- a **station**, which is the simulator.

Each declares what it reads and produces. If the cameras, state or actions do not match, the app refuses the pairing and gives every reason before anything moves.

The parts often cannot share a Python environment, so they can run as separate processes or on separate machines. Messages are JSON and raw array bytes, never pickled objects, because unpickling a message can run whatever code is in it. Both ends prove that they hold a shared key without sending it.

Time also needed care. Physics advances only while actions are being played, unless you let it run, so a slow model pauses the world and the scene does not drift while it thinks.

## Does it change the policy?

A viewer is no use if the policy behaves differently inside it. A script in the repository runs the same checkpoint, tasks and seeds through LeRobot's own evaluator and through Xraybot, counts the successes, and checks that the first input the policy receives is identical.

By the README's count, SmolVLA, from the LeRobot team, solved 10 of 10 LIBERO-Object tasks both ways, and ACT solved 7 of 10 cube transfers both ways. The credit for those scores belongs to the people who made the models. What matters for Xraybot is that the counts agree. Ten episodes are far too few to rank a policy by.

Ora also runs, driving two YAM arms in Isaac Sim. I have not measured how often it succeeds.

## Limits and open questions

- Everything here is simulation. Pausing the world for a slow policy is convenient for study, and no real robot will be so patient.
- LeRobot policies that read several past observations, such as Diffusion Policy, or that blend a new plan at every step, are refused.
- The web page has no login, and traffic between machines is not encrypted after the handshake. It belongs on a network you trust.
- It is version 0.2, an early research tool, installed from GitHub.

The open question is what to measure next. Response strength is cheap and works on any network, but a strong response is not a cause. Finding out which frame, or which part of one, changed the action means altering the input and running the same moment again. Xraybot already saves the frames and the robot's state at every step, which is a place to begin.
