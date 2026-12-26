Endoscopic submucosal dissection, ESD for short, removes an early cancer from the lining of the gut through a flexible endoscope, in one piece and without opening the patient up. The camera that guides it can also record it. If a computer could follow along and say which part of the operation is under way, that would be a start for a good deal else: finding a moment in a long recording, comparing how two cases went, or giving help that suits the step in hand.

As a research intern with AIMS, the AI in Medicine and Surgery group at Leeds, I worked on that first step. The result is a paper at IEEE ISBI 2026.

## Four names for an operation

The classes are the four used by [AI-Endo](https://pmc.ncbi.nlm.nih.gov/articles/PMC10590425/), an earlier system for the same procedure:

- **Marking.** The edge of the growth is found, and a ring of small burns is placed just outside it.
- **Injection.** Fluid goes in under the lining, which lifts the growth away from the muscle beneath.
- **Dissection.** The lining is cut around the marks, then the layer below is cut through until the growth comes free.
- **Idle.** The instrument is being changed, or the endoscope moved.

It sounds like a list to be ticked off in order. A recording is less tidy. The AI-Endo authors describe frequent switches between dissection and idle, and point out that marking and injection can look alike, since in both a tool touches the lining and draws back. Their rules also have to settle cases that a name does not: a second or two of flushing through the knife counts as dissection, not injection.

<!-- figure 1 -->

So there are two difficulties. Each frame needs a label from someone who knows the procedure, and that is slow and expensive. And the line between one phase and the next is partly a convention, so a model trained only on labels learns the convention along with the surgery.

## Learn to look first, name things later

Unlabelled video is much easier to come by than labelled video. The paper's approach, which we call DINO-Endo, spends that first.

It starts from DINOv2, a Vision Transformer that learns from images without labels, by having to describe different crops of one picture in the same way. We used the small version, ViT-S/14. It was trained further on unannotated video of procedures in pigs, then adapted to human endoscopy, so that it nears its real use in two stages.

Only then do the labels come in. A light temporal model reads the features in order and names the phase. The idea is that if the features already separate what matters in the picture, the part that needs labels can be small.

I am the first author. Aya Hammad, Thomas Archer, Qi Dou, Noor Mohammed and Sharib Ali are my co-authors, and Sharib supervised me. The paper gives Leeds Teaching Hospitals NHS Trust for Thomas and Noor, the University of York for Aya, and the Chinese University of Hong Kong for Qi. I trained the model: first the encoder on unlabelled video, then the temporal model on top of it.

## What the paper reports

The abstract gives 89.5% accuracy on a patient dataset and 90.0% on a porcine one, with about fourteen times fewer parameters than foundation models such as V-JEPA 2. It also reports that simple temporal decoders are enough once the features are strong, and that which decoder works best depends on the dataset.

The size matters because the place this would be used is beside a patient, with whatever computer fits there. Outside what the abstract covers, I also got the pipeline running in real time on an NVIDIA Jetson AGX Orin, a small computer made for that kind of job. That was my own engineering, and it is not one of the paper's results.

<!-- figure 2 -->

This is a diagnostic from the same work. It shows what different sets of features respond to in one frame, which an accuracy cannot tell you.

## What those numbers do not show

They are for one procedure. They do not say how the model would do in another hospital, with another endoscope or in other hands.

Accuracy over frames also hides things. A long phase counts for more than a short one, and a prediction that flickers at every boundary can score nearly as well as one that changes once, in the right place. Nothing here has been tried in an operating theatre.

## The question that stayed

Phase recognition is usually treated as classification. I find it more interesting as a question about learning:

> Can a model learn how a procedure evolves over time without depending entirely on dense labels and supervised temporal decoders?

I also tried V-JEPA 2 and other world-model representations, to see whether they would pick up the order of events by themselves. The results were interesting, but the big pretrained models are slow to run.

In our model, the self-supervised part learns from pictures, and time arrives only with the labels. It could be the other way round. The order of an operation is there in every unlabelled recording, and a model that had to predict what comes next would have a reason to notice it. Whether that gives cleaner boundaries, and whether it needs fewer labels to get there, I do not know yet.
