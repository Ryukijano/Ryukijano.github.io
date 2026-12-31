For my MSc I trained a model to predict the next frames of an operation. To do that well, it has to learn something about how the operation moves. A VAE compresses each frame into three things: its content, its motion and the gesture being made. A Transformer then predicts how those change over time.

I tested it on JIGSAWS, a dataset of surgical training tasks done with a robot. It came out 2.36 dB PSNR ahead of the baselines I compared it with, and ran at 22 frames a second in FP16.
