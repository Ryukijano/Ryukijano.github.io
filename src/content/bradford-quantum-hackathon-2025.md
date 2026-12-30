A promoter is the stretch of DNA where a gene gets switched on. Finding one in a long run of letters is a kind of reading, and reading is the one thing quantum machine learning has a proper theory for. So for the Bradford Quantum Hackathon in November 2025, Quantum Buddies asked whether tools built for language could be pointed at a genome instead.

The answer we came away with was not the one we went looking for. The classifier barely learnt anything. Finding out why it did not is the part of the work I would defend.

<!-- figure 1 -->

## Sentences made of DNA

Cut a sequence into overlapping six-letter pieces and it starts to look like a sentence: `ATCGAT`, `TCGATC`, `CGATCG`, four thousand odd possible words. That is the standard trick in genomics, and it is also what lets a language model touch the problem at all.

We tried two ways of reading those sentences.

The first went through [lambeq](https://docs.quantinuum.com/lambeq/), Quantinuum's library for compositional language. It parses a sentence into a diagram of how its words combine, then turns the diagram into a quantum circuit, so that grammar becomes structure in the circuit rather than another weight in a matrix. Each six-letter word came out as a 64-dimensional embedding. Those were clustered into 512 groups with k-means, and the cluster a word fell into became its token.

The tokens then went into [Quixer](https://arxiv.org/abs/2406.04305), a quantum Transformer by Khatri, Matos, Coopmans and Clark. Quixer does not approximate attention; it builds a superposition of all the tokens in its window with a linear combination of unitaries, and applies a trainable polynomial to that superposition through the quantum singular value transformation. We ran it as a classical simulation on six qubits, which is how the authors released it.

The second way dropped lambeq and fed the six-letter tokens to Quixer directly, as the Quixer authors feed it English. I wrote that pipeline after the hackathon weekend, with the model split into a package anybody can import, and a classical Transformer of the same shape beside it to compare against.

## The number

The recorded run is 394,498 parameters, fifty epochs, and 52.2% accuracy on the test split, where guessing gives 50%. Training accuracy reached 99.99% in the same run. That gap is the whole story: the model had memorised its training set and learnt nothing that transferred.

## Why it could not have worked

Two faults, and only one of them is the model's.

The first is the data. Our sequences were not real genome; they were generated at random, with a known promoter motif such as `TATAAA` or `TTGACA` dropped into the positive ones at a random position. The GRCh38 reference was used to decide which records counted as promoter-like, by keyword, not to supply the letters. Random DNA has none of the structure real DNA has, so the only signal in the set was the injected motif.

The second is that the model could not see it. A 512-base window is about 507 six-letter words, and the simulation read the first 32 of them. We counted: the motif fell inside those first 32 words in 11% of the positive examples. Meanwhile 57% of the negatives contained one of the four motifs by chance, because in a random sequence a six-letter string turns up often. Nearly nine in ten positives were, as far as the model could see, identical to a negative, and more than half the negatives were mislabelled by our own definition.

A logistic regression over the counts of all 507 words reached 61.5% on the same test set, and the three features it leant on hardest were `TTGACA`, `TATAAA` and `GGGCGG`: the motifs we had injected. So the task was learnable, the labels were noisy, and the quantum model was reading the wrong end of the sequence.

## What it was worth

The entry took first place in the healthcare track, as our team records it; the hackathon's own pages do not list track winners. That was for the pipeline, which did run end to end, from sequence to circuit to prediction, and not for the classifier, which did not work.

What I took from it is a rule I now apply earlier. Before asking whether a quantum model beats a classical one, check that the signal is inside the window the quantum model can afford to read. Simulating a quantum Transformer is expensive, so that window is short, and a short window is a strong assumption about where the information lives. On language it is a fair one. On a genome it was not, and no amount of circuit design would have rescued it.

The repository still holds both pipelines, the diagnosis and the baseline that beat the quantum model, which seems to me the more useful thing to publish.
