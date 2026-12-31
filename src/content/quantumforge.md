I wrote QuantumForge from scratch in Rust, as a holiday exercise. It simulates quantum circuits by keeping the full statevector, and a Python bridge lets it run circuits written for Qiskit. Two small variational algorithms sit on top.

## Inside the simulator

The code is a Rust workspace of four crates: `tensor_core`, `rust_kernels`, `vqe` and `gqe`. The simulator lives in `rust_kernels`. It's exposed to Python through PyO3 and built with maturin as the package `qhybrid-kernels`.

The state of an *n*-qubit register is a column of 2ⁿ complex amplitudes. QuantumForge stores it as a 2ⁿ × 2 array of 64-bit floats, one column for the real parts and one for the imaginary parts, which is also the shape it hands back to NumPy. To apply a gate, it walks that array and mixes the pairs of amplitudes the gate touches.

The gate set covers what most textbook circuits need:

- single-qubit: I, X, Y, Z, H, S, S†, T, T†;
- rotations and phases: RX, RY, RZ, P and the general U3;
- controlled: CX, CY, CZ and the Toffoli (CCX).

Each gate kernel is a straight loop over the state. It releases Python's global interpreter lock while it runs, so Rust doesn't block the Python side. The loops themselves are serial. I use rayon elsewhere in the workspace, but not on the statevector path yet.

There's also a small noise module: Pauli channels simulated with Monte Carlo trajectories, general Kraus operators on a density matrix, and correlated Pauli noise. The amplitude-damping channel is tested against Qiskit's own implementation.

## How it compares

The benchmark harness builds one circuit at every size from 4 to 26 qubits, a Hadamard on every qubit followed by a chain of CNOTs, and times it once on each of three simulators:

- a naive NumPy simulator, dropped once a single run takes more than 15 seconds;
- Qiskit Aer on the CPU, with transpilation included in its time;
- QuantumForge.

At 16 qubits, QuantumForge was about 4,000 times faster than the NumPy simulator. Against Aer, it was faster up to 18 qubits and slower from 19 onwards, where Aer's optimised, multithreaded kernels take over. The largest state, at 26 qubits, is 2²⁶ amplitudes, which in this layout is 1 GiB.

<!-- figure 1 -->

On small circuits most of the time goes on overhead, so a simple single-threaded Rust loop wins. On large ones nearly all of it goes on updating the state, and there my loop needs the parallelism and vectorisation that Aer already has.

<!-- figure 2 -->

These are single runs from my own harness, on one consumer machine with 48 GB of memory. The crossover could fall somewhere else on another machine.

## VQE and GQE on the smallest molecule

To check that the answers are right, I ran two ways of finding a ground-state energy on a two-qubit model of H₂, whose exact ground energy is about −1.857275 hartree.

- **VQE**, the variational quantum eigensolver: a four-parameter hardware-efficient circuit whose angles are tuned by Nelder–Mead. The Rust version reached −1.857274, within 1.07 × 10⁻⁶ hartree of exact.
- **GQE**, the generative quantum eigensolver, which here is an evolutionary search over circuits: a population of 50 candidates evolved for 200 generations by tournament selection, mutation and angle tuning. It reached −1.857275030, within 5.15 × 10⁻¹⁴.

In the same comparison, the Qiskit Aer VQE stopped at −1.848820, 8.45 × 10⁻³ hartree away. I haven't worked out why the two disagree by that much on a two-qubit problem, so I wouldn't read it as a ranking.

Two qubits is a tiny test. It checks that the simulator and the optimisers are right, but it can't tell me how they scale.

## What I would do next

- Parallelise gate application across the state, with rayon, which is already a dependency.
- Store amplitudes as interleaved complex numbers and vectorise the inner loops.
- Repeat every benchmark point and record the machine, so the curves come with error bars.
- Add Rust tests for the simulator itself. So far only the tensor and GQE crates have them.
