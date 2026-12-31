Causal-JEPA trains a world model by hiding whole objects instead of patches of the image (Nam, Le Lidec, Maes, LeCun and Balestriero, 2026). I took five of its claims into Hugging Face's open challenge to reproduce ICML 2026 papers, re-ran four of them and logged every run in public. The fifth, a comparison with other baselines, I only checked on paper.

The paper's theorem held on synthetic data. It says that the best prediction of an object depends only on the objects that influence it, so a model that ignores those can't predict it as well. When I took them away, the error went up by hundreds of times.

The gains in accuracy and planning didn't show up:

- On CLEVRER, hiding objects lowered counterfactual accuracy from about 70% to 44%. The paper reports a rise of 21 points.
- On Push-T, planning with the authors' own checkpoint worked 49.3% of the time. The paper has 88.7%.
- That planning took about twice as long as the patch-based baseline. The paper has it eight times faster.
