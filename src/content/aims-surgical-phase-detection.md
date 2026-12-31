This model watches endoscope video and says which part of the operation is under way. It's my paper at IEEE ISBI 2026, written with five co-authors, and I worked on it as a research intern with AIMS, the AI in Medicine and Surgery group at Leeds.

The operation is endoscopic submucosal dissection, or ESD. It removes an early cancer from the lining of the gut through a flexible endoscope, in one piece and without opening the patient up. The camera that guides it can also record it. If a computer can follow the phases, it could find a moment in a long recording for you, or let you compare how two cases went.

## The four phases

The classes are the four used by [AI-Endo](https://pmc.ncbi.nlm.nih.gov/articles/PMC10590425/), an earlier system for the same procedure:

- **Marking.** The edge of the growth is found, and a ring of small burns is placed just outside it.
- **Injection.** Fluid goes in under the lining, which lifts the growth away from the muscle beneath.
- **Dissection.** The lining is cut around the marks, then the layer below is cut through until the growth comes free.
- **Idle.** The instrument is being changed, or the endoscope moved.

In a recording they don't come neatly in order. The AI-Endo authors describe frequent switches between dissection and idle, and point out that marking and injection can look alike, since in both a tool touches the lining and draws back. Their rules also cover cases the names don't settle: a second or two of flushing through the knife counts as dissection, not injection.

<!-- figure 1 -->

That makes two problems. Every frame needs a label from someone who knows the procedure, which is slow and expensive. And the line between one phase and the next is partly a convention, which a model trained only on labels will learn along with the surgery.

## Unlabelled video first, labels second

Unlabelled video is much easier to come by than labelled video, so the paper's approach, which we call DINO-Endo, trains on that first.

It starts from DINOv2, a Vision Transformer that learns from images without labels, by having to describe different crops of one picture in the same way. We used the small version, ViT-S/14. It was trained further on unannotated video of procedures in pigs, then adapted to human endoscopy.

The labels only come in after that. A light temporal model reads the features in order and names the phase. If the features already separate what matters in the picture, the part that needs labels can be small.

## What the paper reports

The abstract gives 89.5% accuracy on a patient dataset and 90.0% on a porcine one, with about fourteen times fewer parameters than foundation models such as V-JEPA 2. It also reports that simple temporal decoders are enough once the features are strong, and that which decoder works best depends on the dataset.

The size matters because this would run beside a patient, on whatever computer fits there. I also got the pipeline running in real time on an NVIDIA Jetson AGX Orin, a small computer made for that kind of job. That was my own engineering and isn't one of the paper's results.

<!-- figure 2 -->

## Limits

Those numbers are for one procedure. They don't say how the model would do in another hospital, with another endoscope or in other hands.

Accuracy over frames also hides things. A long phase counts for more than a short one, and a prediction that flickers at every boundary can score nearly as well as one that changes once, in the right place. Nothing here has been tried in an operating theatre.

## What I'd like to know next

Phase recognition is usually treated as classification. I'm more interested in whether a model can learn how a procedure evolves over time without depending entirely on dense labels and a supervised temporal decoder. This paper answers only part of that. In our model the self-supervised part learns from still pictures, and anything about order in time is learned afterwards, from the labels.

## The other authors

My co-authors are Aya Hammad, Thomas Archer, Qi Dou, Noor Mohammed and Sharib Ali, who supervised me. On the paper, Thomas and Noor are listed at Leeds Teaching Hospitals NHS Trust, Aya at the University of York, and Qi at the Chinese University of Hong Kong.
