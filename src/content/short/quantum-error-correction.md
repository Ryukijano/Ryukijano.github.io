Syndrome-Net is a workbench for quantum error correction. Measuring a qubit directly destroys what it holds, so an error-correcting code measures the parity checks around it and works out from those what went wrong. I started with small repetition and surface codes in Stim, and the exercises grew into this.

It builds surface, colour and several newer families of code as Stim circuits, and passes the results to matching, union-find and other decoders. It also wraps the decoding problem as a Gym environment, so you can train an agent on it.

A web app shows the circuits and sweeps the error rate. You can play against a decoder yourself in the [Playground](/playground).
