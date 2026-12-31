Gemma-Le is a robot policy built from parts anyone can download. NVIDIA's vision-language-action policy is built around its own Eagle model. Mine swaps that out. SigLIP handles the view from a single camera, Gemma 3 4B reads the instruction, and ScaleDP, a diffusion transformer, turns noise into the next few actions.

The code is in a fork of LeRobot. I trained the policy on simulated pick-and-place, on three L40 GPUs, with LoRA on the language model. The checkpoints are on Hugging Face.
