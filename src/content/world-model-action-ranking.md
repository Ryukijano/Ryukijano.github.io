A robot with a world model can plan by imagination. It takes a list of possible actions, predicts what the world would look like after each, and picks the one that ends closest to a picture of the goal.

Planning uses that prediction only to put the actions in order, so a model could imagine the future rather well and still put the wrong action first. This study measures the order directly: when the model picks an action, is it the one that works?

## The test

The models are RoboJEPA, a family of eight released by Meta, from 22 million to 8 billion parameters. They predict in the feature space of an image encoder, V-JEPA 2.1, and score an action by the distance between the imagined features and those of the goal image.

The robot is a simulated Panda arm in RoboCasa, the kitchen simulator by Soroush Nasiriany and colleagues. The task is to reach a point, in a single step of at most 18 cm.

- There are 3,499 starting states: 3,000 across 30 kitchens, and 499 across 10 kitchens held out from RoboCasa's pretraining set.
- Each state has the same 64 candidate actions for every model, 32 random and 32 aimed roughly at the goal.
- Every candidate is replayed in the MuJoCo physics engine from a saved state, which gives its true end position. Playing the same action twice agrees to within 0.2 mm.

That gives two orderings of the same 64 actions, the model's and the simulator's. I compare them with the Spearman rank correlation, where 1 is a perfect match and 0 is no relation. I built the bank of actions, the scoring and the evaluator, set rules in the design note for which results would end the study and which would continue it, and published the data so that other models can be scored on it.

## Better imagination, the same choices

<!-- figure 1 -->

These are the results on the 3,000 states:

| Size | Ranking, all 64 | Ranking, aimed 32 | Distance lost | Imagination error |
|---|---:|---:|---:|---:|
| 22M | 0.746 | 0.359 | 5.7 cm | 0.273 |
| 300M | 0.783 | 0.411 | 5.1 cm | 0.240 |
| 1B | 0.789 | 0.418 | 5.0 cm | 0.223 |
| 8B | 0.788 | 0.409 | 5.0 cm | 0.218 |

"Distance lost" is how much further from the goal the model's pick ends than the best action on offer.

Ranking improves up to somewhere between 300 million and a billion parameters, then stops. Imagination error keeps falling, though slowly after a billion. Past that point, a model eight times the size imagines slightly better and chooses no better. The held-out kitchens show the same plateau. The dip in the chart at 50 million parameters is real in the data, and I have no explanation for it.

The aimed actions are the harder test, because all of them are plausible. There the correlation never gets far above 0.4. Out of all 64, even the largest model puts the single best action first only about 5% of the time.

## Where the choices go wrong

When the true outcomes of two actions differ by less than 5 mm, every size orders them correctly 51 to 53% of the time, barely better than tossing a coin. When they differ by more than 8 cm, it is 88 to 93%. (Both are counted on every third state.) The models know which way to go and lose track of how far.

The failures are also shared. In 19% of the states, all eight models pick an action that ends more than 5 cm worse than the best one.

One possible cause is that the static background drowns out the arm. To test that, I scored only the parts of the image that change. At each of the three sizes I tried, the more tightly I restricted the score, the worse the ranking got.

## Training for the order

If the order matters, one can train for it. I fine-tuned the 22-million-parameter model with an extra loss that rewards agreeing with the replayed order, and compared it with the same fine-tuning without that loss. Both were run with three seeds and tested on the held-out kitchens.

| 22M model, held-out kitchens | Ranking, aimed 32 | Imagination error | Best action first |
|---|---:|---:|---:|
| As released | 0.357 | 0.266 | 2.6% |
| Fine-tuned, no ranking loss | 0.407 | 0.242 | 4.5% |
| Fine-tuned, with ranking loss | 0.492 | 0.268 | 3.9% |

The ranking loss gave a better order than the released billion-parameter model manages on the same states (0.426), and lost the gain in imagination that ordinary fine-tuning brings. It did little for the one choice a planner acts on, the top one: the pick ended 3.6 cm short of the best on average, against 3.8 cm without it, and was the best action no more often.

## Limits and open questions

This is one task, one step ahead, in one simulator, with one way of scoring. The fine-tuning used candidates built the same way as the test's, so it shows that the gain carries to new kitchens and says nothing about new tasks. No physical robot was involved, and the work has not been peer reviewed.

The idea of testing the order is not mine. [Zhengshu Zhang and Zhiyuan Li](https://arxiv.org/abs/2609.05461) did it for two other world models, and [AD-WM](https://arxiv.org/abs/2609.30264) trains one to tell actions apart. What this adds is the comparison across model sizes.

A real planner also has help that this test leaves out: it searches for better candidates and looks again after every move. Zhang and Li found that this can carry a planner past a poor ranking. How much of the error survives it here, over longer tasks with objects to push and avoid, is still open.
