A promoter is the stretch of DNA where a gene gets switched on. At the Bradford Quantum Hackathon in November 2025 our team, Quantum Buddies, tried to find promoters with quantum tools built for language, because spotting one in a long run of letters is a bit like reading.

The pipeline ran from end to end, but the classifier barely learnt anything.

<!-- figure 1 -->

## Turning DNA into sentences

If you cut a sequence into overlapping six-letter pieces, it starts to look like a sentence: `ATCGAT`, `TCGATC`, `CGATCG`, with about four thousand possible words. This is a standard trick in genomics, and it lets you use a language model on DNA.

We tried two ways of reading those sentences.

The first went through [lambeq](https://docs.quantinuum.com/lambeq/), Quantinuum's library for compositional language. It parses a sentence into a diagram of how its words combine, then turns the diagram into a quantum circuit, so the grammar becomes part of the circuit's structure. Each six-letter word came out as a 64-dimensional embedding. We clustered those into 512 groups with k-means, and used the cluster number of each word as its token.

The tokens then went into [Quixer](https://arxiv.org/abs/2406.04305), a quantum Transformer by Khatri, Matos, Coopmans and Clark. Where an ordinary Transformer uses attention, Quixer builds a superposition of all the tokens in its window with a linear combination of unitaries, then applies a trainable polynomial to it through the quantum singular value transformation. We ran it as a classical simulation on six qubits, which is how the authors released it.

The second way skipped lambeq and fed the six-letter tokens straight to Quixer, the way its authors feed it English. I wrote that pipeline after the hackathon weekend. I split the model into a package anybody can import, and added a classical Transformer of the same shape to compare against.

## The result

The recorded run trained a model with 394,498 parameters for fifty epochs. It reached 52.2% accuracy on the test split, where guessing gives 50%, and 99.99% on its training data. So it had memorised the training set and learnt nothing that carried over.

## Why it failed

There were two problems, one in the data and one in the model.

Our sequences weren't real genome. They were generated at random, and the positive ones had a known promoter motif, such as `TATAAA` or `TTGACA`, dropped in at a random position. All we took from the GRCh38 reference was which records counted as promoter-like, chosen by keyword. None of its letters are in our sequences. Random DNA has none of the structure real DNA has, so the only signal in the set was the injected motif.

The model usually couldn't see that motif. A 512-base sequence is about 507 six-letter words, and the simulation only read the first 32 of them. We counted: the motif fell inside those 32 words in 11% of the positive examples. Meanwhile 57% of the negatives contained one of the four motifs by chance, because strings that short turn up often in a random sequence. So in nearly nine out of ten positives the model had nothing in view to tell them from a negative, and by our own definition more than half the negatives were mislabelled.

A logistic regression over the counts of all 507 words reached 61.5% on the same test set. The three features it relied on most were `TTGACA`, `TATAAA` and `GGGCGG`, all motifs we had injected. The labels were noisy, but there was something to learn, and the quantum model was looking at too little of the sequence to learn it.

## First place, and what I'd check next time

The entry took first place in the healthcare track, as our team records it. The hackathon's own pages don't list track winners. The prize was for the pipeline, which went all the way from sequence to circuit to prediction.

Now, before I ask whether a quantum model beats a classical one, I check that the signal is inside the window the quantum model can afford to read. Simulating a quantum Transformer is expensive, so that window is short. For language, betting on a short window is fair enough. For these sequences it wasn't, and changing the circuit wouldn't have fixed it.

The repository has both pipelines, the diagnosis and the logistic regression that beat the quantum model.
