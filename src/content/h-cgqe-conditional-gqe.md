Finding the ground-state energy of a molecule is one of the jobs quantum computers are meant to be good at. Before you can run anything, though, you have to choose a circuit, and it has to be short enough to survive today's noisy hardware and expressive enough to reach the right state. For the Mitsubishi Chemical Group and AIST track of the 2026 Global Industry Challenge, our team, Quantum Buddies, built H-cGQE to learn that choice from the molecule itself.

It works from end to end, and it finds the right circuit for the smallest molecule. On larger ones it never left the starting line, and the best number we recorded turned out to be a rounding error. This is an account of all three, and of the reason, which was not where I expected it.

## From GQE to a conditioned GQE

The generative quantum eigensolver (GQE; Nakaji et al., arXiv:2401.09253) treats designing a circuit as writing one. A Transformer adds one operator at a time, choosing each from a fixed pool, and it is trained so that circuits with lower energy become more likely. It is the same trick a language model uses, with gates in place of words.

Plain GQE learns one molecule at a time. H-cGQE, the Hamiltonian-conditioned GQE, feeds the molecule's Hamiltonian into the model, so one network can propose circuits for many molecules:

- **An encoder reads the Hamiltonian** as its list of Pauli terms, embedded symbol by symbol.
- **A decoder picks operators** from the pool, attending to that encoding at every step.

The model is small, about 7.7 million parameters (256-dimensional, 8 heads, 4 layers). Its first pool of operators was the Pauli terms of the Hamiltonian itself. Later we rebuilt the pool from UCCSD, the standard set of chemical excitations, mapped to qubits with the Jordan–Wigner transform. That pool grows fast with the molecule, from 192 entries for H₂ on 4 qubits to 11,088 for N₂ on 20.

We also built a chemical graph neural network, three layers of message passing over the molecule's bonds. In the final code it feeds a CUDA-Q GQE baseline, not the H-cGQE model itself.

<!-- figure 1 -->

## Training it

Training has two stages.

1. **Supervised fine-tuning** for 300 epochs teaches the model what reasonable circuits look like.
2. **Reinforcement learning** with DAPO then runs for 24 epochs over 32 molecules, using asymmetric clipping (0.2 below, 0.28 above).

The reward is mostly energy, with smaller terms for entanglement (0.1), circuit depth (0.05), commuting structure (0.05) and diversity (0.2). An optional quality-diversity mode, QD-GRPO, keeps a MAP-Elites archive: a 10 × 10 grid over entanglement density and circuit depth that holds the best circuit found in each cell. It adds a novelty bonus that decays from 1.0 to 0.1 over training, so early exploration gives way to exploitation.

Each proposed circuit still needs its rotation angles. L-BFGS-B tunes them, cheaply during training (three to five iterations) and fully for evaluation (200 iterations, tolerance 10⁻¹⁰). Simulation ran on CUDA-Q, on NVIDIA L40S GPUs on the AIRE cluster and B200s through qBraid, behind a cache of more than 24,000 computed energies.

## Where it works: H₂

Every circuit starts from the Hartree–Fock state, which is the best you can do if each electron only feels the average of the others. So the first thing to ask of any result is how far it has moved from there.

On hydrogen, the smallest molecule there is, the model found something. These are its errors against the exact answer, in mHa, before and after the model's circuit.

| H₂ bond length | Hartree–Fock | H-cGQE |
|---|---|---|
| 0.5 Å | 12.16 | 0.77 |
| 0.74 Å | 20.52 | 0.15 |
| 1.0 Å | 35.04 | 0.00 |
| 1.5 Å | 87.28 | 19.93 |
| 2.0 Å | 164.85 | 66.54 |

Chemical accuracy is usually taken as 1.6 mHa, and three of the five are inside it. Every circuit pairs a word such as `XYYX`, which moves both electrons at once, with a word of `Z`s. (The figure shows the one for 0.74 Å.) The error left at the longer bond lengths belongs to the optimiser and not to the circuits: tune the same five to convergence, in double precision, and every one of them reaches the exact energy.

## Where it stops: anything larger

Here is the same comparison for three larger molecules, again in mHa.

| Molecule | Hartree–Fock | After fine-tuning | After RL |
|---|---|---|---|
| LiH | 1.82 | 1.81 | 1.85 |
| BeH₂ | 33.77 | 33.77 | 34.81 |
| N₂ | 126.60 | 126.56 | 126.77 |

Fine-tuning left these molecules where they started; the hundredths it seems to gain are rounding, which I come to below. Reinforcement learning left them slightly worse.

## The wrong half of the pool

Going back through the runs for this article, I found out why, and it was not the Transformer.

To move two electrons at once, you turn the state by four-letter words of `X` and `Y`. There are sixteen of them. Eight have an odd number of `Y`s and eight an even number, and the excitations chemists use are made only of the odd ones. Every word in our recorded circuits is even.

The first pool could not have held anything else, because every term of a real Hamiltonian has an even number of `Y`s. The second pool was meant to cure the first, but the code that builds its double excitations picks the wrong eight of the sixteen. It has no word in common with the textbook list.

That matters because an even word is a real matrix, and so is the Hamiltonian. Turn a real state by a real word and the part you add is imaginary, where the energy cannot feel it. [Tang and colleagues](https://arxiv.org/abs/1911.10205) say it in one line: the even strings "have no effect on the energy". From the Hartree–Fock state, every direction in our pool is flat. The training signal was flat for the same reason. It held the angles small and fixed, and it hardly tracked the energy after tuning (Spearman 0.23, p = 0.42).

H₂ got away with it because of that second word. The `Z`s turn the phase of the new part until it is real, and then the energy can feel it. It is a neat trick, and nobody designed it.

There is another slip on top. For a larger molecule the code pads the four letters with identities, which puts them on the first four orbitals. With four or more active electrons those are already full, so the operator can only take electrons out.

The good news is how well the right half does. I gave the odd words to a plain greedy search, with no neural network in it: add the word with the steepest slope, retune every angle, repeat. These are its errors, in mHa.

| Molecule | Hartree–Fock | One word | Two words |
|---|---|---|---|
| LiH, 1.6 Å | 1.82 | 0.99 | 0.21 |
| Methyl iodide | 1.04 | 0.51 | 0.01 |
| Iodobenzene | 3.10 | 0.77 | 0.03 |

So short, accurate circuits for these molecules exist. Our model was never given the words to write them.

## The 0.63 mHa that was not there

For a while our best number was 0.63 mHa, for methyl iodide in an 8-qubit active space (four electrons in four orbitals, STO-3G basis). That is well inside chemical accuracy. It is also a rounding error.

The circuit is one operator, `XYYX`, and its optimised angle is 0.000244. That is 2⁻¹², near enough, and it gives the game away. It is about the largest angle whose cosine still rounds to exactly 1 in single precision, so the simulated state comes out very slightly too long: its squared norm is 1 + 2⁻²⁴. The total energy of methyl iodide is about −6,890 hartree, which makes that sliver of extra state worth 0.41 mHa. The optimiser had found the one direction in which rounding pays.

Run the same circuit in double precision and its error is 1.04 mHa, which is where Hartree–Fock already was. Put the rounding back and the recorded energy returns, digit for digit.

The baselines beside it do not hold up either. The CUDA-Q GQE run was recorded 2.65 mHa *below* the exact ground state, where no real state can be, and single precision is the likely reason there too. The generic VQE circuit was 987.8 mHa out, but it starts from an empty register instead of from Hartree–Fock, so that gap measures the starting point.

The cure is cheap. Of those −6,890 hartree, −6,888 is a constant that no circuit can change. Take it out before simulating, or simulate in double precision, and compare every result with Hartree–Fock before celebrating.

## On real quantum hardware

We ran selected circuits on real machines, through qBraid.

- **IQM Emerald** prepared the 8-qubit Hartree–Fock state with a fidelity of 0.875: 896 of 1,024 shots came back exactly right. That tests state preparation, not energy.
- **Rigetti Cepheus** ran 12 molecules with sample-based quantum diagonalisation, where the device samples configurations and a classical computer diagonalises among them. That took N₂ 27.6 mHa below Hartree–Fock and phenol 23.5 mHa below. The smallest error was 13.95 mHa, for methyl iodide on 12 qubits, and none reached chemical accuracy.
- **IonQ**: a job was submitted, but no result is recorded.

We also tried fragmenting a molecule so a 12-qubit problem could be solved with circuits of at most 8 qubits. In simulation the fragmentation cost 11.3 mHa. On hardware the error was about a hartree.

## What it adds up to

The engineering held up. A molecule goes in at one end, and a circuit comes out at the other, simulated on GPUs and tried on hardware from two vendors.

The learning worked on H₂, and nowhere else had it been given a fair chance. The next version is clear enough: swap the pool for the odd words, put each one on the orbitals it is meant for, and train again. After that we can ask what we set out to ask, which is whether one model can write circuits for molecules it has never seen.

The Hartree–Fock columns, the greedy search and the double-precision figures are recomputed from the Hamiltonians in the project's public archive. Everything else is a recorded run.
