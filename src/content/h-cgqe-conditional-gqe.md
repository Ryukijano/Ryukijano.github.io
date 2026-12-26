Finding the ground-state energy of a molecule is one of the jobs quantum computers are meant to be good at. Before you can run anything, though, you have to choose a circuit, and it has to be short enough to survive today's noisy hardware and expressive enough to reach the right state. For the Mitsubishi Chemical Group and AIST track of the 2026 Global Industry Challenge, our team, Quantum Buddies, built H-cGQE to learn that choice from the molecule itself.

It works from end to end, and it finds the right circuit for the smallest molecule. On larger ones it does not yet reliably move off the starting line. This is how it was built, what it has managed, and what is still open.

## From GQE to a conditioned GQE

The generative quantum eigensolver (GQE; Nakaji et al., arXiv:2401.09253) treats designing a circuit as writing one. A Transformer adds one operator at a time, choosing each from a fixed pool, and it is trained so that circuits with lower energy become more likely. It is the same trick a language model uses, with gates in place of words.

Plain GQE learns one molecule at a time. H-cGQE, the Hamiltonian-conditioned GQE, feeds the molecule's Hamiltonian into the model, so one network can propose circuits for many molecules:

- **An encoder reads the Hamiltonian** as its list of Pauli terms, embedded symbol by symbol.
- **A decoder picks operators** from the pool, attending to that encoding at every step.

The model is small, about 7.7 million parameters (256-dimensional, 8 heads, 4 layers). Its first pool of operators was the Pauli terms of the Hamiltonian itself. Later we built a second pool modelled on UCCSD, a standard set of chemical excitations, and mapped it to qubits with the Jordan–Wigner transform. That pool grows fast with the molecule, from 192 entries for H₂ on 4 qubits to 11,088 for N₂ on 20.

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

Chemical accuracy is usually taken as 1.6 mHa, and three of the five are inside it. Every circuit pairs a word such as `XYYX`, which moves both electrons at once, with a word of `Z`s. (The figure shows the one for 0.74 Å.) The error left at the longer bond lengths belongs to the optimiser and not to the circuits: tune the same five to convergence, and every one of them reaches the exact energy.

## Where it stops for now: anything larger

Here is the same comparison for three larger molecules, again in mHa.

| Molecule | Hartree–Fock | After fine-tuning | After RL |
|---|---|---|---|
| LiH | 1.82 | 1.81 | 1.85 |
| BeH₂ | 33.77 | 33.77 | 34.81 |
| N₂ | 126.60 | 126.56 | 126.77 |

Fine-tuning moved these molecules by 0.04 mHa at the most, which is as good as nowhere. Reinforcement learning left them slightly worse.

## On real quantum hardware

We ran selected circuits on real machines, through qBraid.

- **IQM Emerald** prepared the 8-qubit Hartree–Fock state with a fidelity of 0.875: 896 of 1,024 shots came back exactly right. That tests state preparation, not energy.
- **Rigetti Cepheus** ran 12 molecules with sample-based quantum diagonalisation, where the device samples configurations and a classical computer diagonalises among them. Six of the twelve circuits simply prepared the Hartree–Fock state, and the other six came from the model. The method took N₂ 27.6 mHa below Hartree–Fock and phenol 23.5 mHa below. The smallest error in that batch was 13.95 mHa, for methyl iodide on 12 qubits, and none reached chemical accuracy.
- **IonQ**: a job was submitted, but no result is recorded.

We also tried fragmenting a molecule so a 12-qubit problem could be solved with circuits of at most 8 qubits. In simulation the fragmentation cost 11.3 mHa. On hardware the error was about a hartree.

## What it adds up to

The engineering held up. A molecule goes in at one end, and a circuit comes out at the other, simulated on GPUs and tried on hardware from two vendors.

The learning worked on H₂, which was among the molecules it trained on. On anything larger it does not yet reliably beat the state it starts from, so that comes next. After that we can ask what we set out to ask, which is whether one model can write circuits for molecules it has never seen.

The Hartree–Fock columns and the converged H₂ angles are recomputed from the Hamiltonians in the project's public archive. Everything else is a recorded run.
