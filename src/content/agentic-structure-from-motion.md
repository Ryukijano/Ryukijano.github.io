Structure-from-motion rebuilds a scene in 3D from ordinary photographs. It finds the same points in pairs of images and works out where the cameras must have been standing. On easy pairs a modern matcher does this almost perfectly. On hard ones it can fall apart: two photos that barely overlap, a big change of viewpoint, a façade whose windows all look the same, or two different buildings that happen to look alike.

The usual answer is a better matcher. This project tries something else: a small multimodal model that decides *how* to handle each pair. Which tool should it call, on which part of the picture, and when should it give up on a match that looks wrong? The idea is Gabriele Berton's, posted publicly on LinkedIn on 3 July 2026 as number 11 of his research ideas. The implementation is mine.

So far the agent loses. On 50 hard validation pairs it succeeds on 62%, and running LoFTR directly, with no agent at all, succeeds on 88%.

## What the agent can do

The agent talks to a small tool server over HTTP. It can:

- **crop** a region of either image, to zoom in on the part that overlaps;
- **match** two images or crops, with LoFTR, MASt3R or LightGlue;
- **check for doppelgangers**, places that look alike and are not the same;
- **retrieve** related images;
- **run SfM** with COLMAP; and
- **inspect** the result.

Each attempt is capped at 10 tool calls and 15 turns, so it cannot grind its way to an answer.

## How it is rewarded

The reward follows what structure-from-motion cares about, which is getting the camera pose right. The main term asks whether the recovered pose is within 5°, 10° and 20° of the truth, and averages the three answers. That is a coarse stand-in for pose AUC, the standard measure. Smaller terms reward the number of inliers and correctly formatted tool calls, and a penalty discourages invalid ones.

My first design charged a small cost for every call. The current one uses an accumulative tool coefficient instead, taken from PyVision-RL, which shapes tool use over the whole attempt.

## How it was trained

The policy is `Qwen/Qwen3.5-2B` with a LoRA adapter (rank 32, α 64). It warms up on worked examples, then trains with GRPO in groups of eight. Three NVIDIA L40S GPUs on the University of Leeds cluster share the work:

- one serves the attempts through vLLM;
- one trains the adapter under FSDP;
- one runs the matchers the agent calls.

The training set is 1,535 hard pairs from MegaDepth, and all of them come from two places: 402 from St Peter's Basilica and 1,133 from the Brandenburg Gate. The agent has seen a great deal of both and nothing of anywhere else. Those are also the two scenes that make up [MegaDepth-1500](https://arxiv.org/abs/2305.15404), the test set most matching papers report, so an agent trained on them cannot be tested there.

The run reached its two-day limit at about step 200, before it had converged.

## Before training: tools left in the box

Before training anything, I checked whether a capable model could simply be prompted to use the tools well. On a small synthetic set of hard pairs it could not. The zero-shot agent averaged 8.9 inliers, against 12.4 for calling a matcher directly.

A second check, on 12 real MegaDepth pairs, showed why. The untrained model asked for full-frame crops every time, so its matches were identical to direct matching. It had been given tools and was not using them. That is why I went to reinforcement learning and not to a longer prompt.

## After training: still behind

The reward did rise. Over the first 30 logged steps the mean went from 0.374 to 0.496. These are the best matches the agent produced at steps 10, 20 and 30, with 432 inliers (85%), 540 inliers (93%) and 295 inliers (67%).

<!-- figure 1 -->

A rising reward turned out to be a poor guide. The training reward includes a bonus of 0.5 for a valid first call, so an agent can score better by filling in the form correctly. On geometry alone, over the same 50 hard validation pairs, it comes last of three:

| Method | Success | Geometric reward |
|---|---|---|
| Trained agent | 62% | 0.595 |
| LoFTR, run directly | 88% | 0.965 |
| Oracle crop, then match | 90% | 1.111 |

The last row is the one I keep looking at. Even when an oracle chooses the crop, success only moves from 88% to 90%, which is one pair in fifty. Better cropping was never going to win much here, so a fair test needs pairs that plain matching cannot already solve.

## What would count as a result

I have also run the agent on whole scenes, where it builds a reconstruction from a set of images. I am not quoting that number. Two of the ten scenes had been used in training, the other eight had shaped my design decisions, and the baselines did not get the same budget.

A result would be scenes the agent has never seen, the same budget for every method, and plain LoFTR as the thing to beat. I have not run that yet.

One measurement does point somewhere useful. On 30 ScanNet scenes, VGGT's own pose head was a much stronger source of camera poses than LoFTR with RANSAC: a pose AUC at 20° of 0.772 against 0.353. That is provisional, because VGGT was trained partly on ScanNet and I cannot rule out that it has seen some of these scenes. If it holds up, it belongs in the agent's toolbox.

The adapters and all of these numbers are on the [model card](https://huggingface.co/Ryukijano/agentic-sfm-qwen35-2b).
