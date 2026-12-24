That is me in the small picture on the home page, sitting at a beige desktop computer.

What stuck from those years was wanting to know how the picture gets made. Photogrammetry in Unreal, a CUDA kernel and a differential equation on the GPU are the same habit in different clothes. Games never quite left, either. When I took Hugging Face's deep reinforcement learning course, the way I found out whether an [agent had learnt anything](/work/deep-rl-and-hugging-face) was to watch it play Doom.

## Pictures as data

The wave on the home page is that habit in one image. Read it from left to right and it is the same wave three times: painted, then turned into RGB pixels, then drawn as a wireframe.

[Dalton Mills](/work/dalton-mills-vr-reconstruction) was a picture I had to build back from very little. The mill, in Keighley, was gutted by fire in March 2022. Over the winter of 2024–25 I worked on a VR reconstruction of it with the Science Museum Group's Congruence Engine and HELIX, the XR lab at Leeds, alongside Alex Neish, Yuan Gao and Simon Popple. We had [ten photo stills](https://digitaleducation.leeds.ac.uk/2025/01/08/reconstructing-dalton-mills-vr-and-ai-in-cultural-preservation/) to work from, and no laser scan from before the fire to check ourselves against.

AI is good at this and dangerous at it for the same reason: it will fill any gap you leave with something plausible. So we stuck closely to the historical records. Even then, the model can only be as faithful as those ten photographs allow.

The same problem keeps coming back in smaller forms. [B3tt3r](/work/b3tt3r-3d-reconstruction) is two photographs and a surface that has to agree with both. My [agentic structure-from-motion](/work/agentic-structure-from-motion) project trains a small model to choose the right tool for each hard pair of photographs, following an idea of Gabriele Berton's. So far it loses to the plainest tool in its own box.

## What comes next in a clip

A photograph is one moment. A clip has an order, and what I keep asking of one is what comes next.

My [MSc thesis](/work/msc-thesis-surgical-video-prediction) at Leeds asked it literally: here is the start of a surgical clip, so draw the next frames. The model, a VAE and a Transformer, beat the baselines I chose by 2.36 dB PSNR on the JIGSAWS test set. That is my own measurement, and it says nothing about longer clips or about whether a prediction like that would help anyone.

Then, from March to November 2025, I was a research intern with [AIMS](/work/aims-surgical-phase-detection), the AI in Medicine and Surgery group at Leeds. There the question became which phase of an operation a clip shows. Sharib Ali supervised me, and I worked with clinicians from Leeds Teaching Hospitals NHS Trust on video of endoscopic submucosal dissection.

It became an ISBI 2026 paper, [Self-Supervised Vision Transformer for Surgical Phase Recognition in Endoscopic Submucosal Dissection](https://doi.org/10.1109/isbi61048.2026.11515812), with Aya Hammad, Thomas Archer, Qi Dou, Noor Mohammed and Sharib Ali. We took DINOv2, adapted it to unannotated porcine video and then to human endoscopy, and put a light temporal model on top. It reaches 89.5% accuracy on the patient test set and 90.0% on the porcine one. Those are the paper's own test sets, for one procedure, and a long way from an operating theatre.

The scores matter less to me than the question behind them. Phase recognition is usually treated as classification, and I find it more interesting as a question about learning:

> Can a model learn how a procedure evolves over time without depending entirely on dense labels and supervised temporal decoders?

Surgical video is expensive to annotate, phase boundaries are not always clean, and a decoder trained on labels can end up tied to one protocol, one dataset or one surgeon's style. Starting from self-supervised features takes some of that weight off the labels.

I also tried V-JEPA 2 and other world-model representations, to see whether they would pick up the order of events by themselves. The results were interesting, but the big pretrained models are slow to run. By the paper's count, our DINOv2 model has fourteen times fewer parameters than they do.

Two smaller threads hang off the same question. [GOT-JEPA tool tracking](/work/got-jepa-surgical-tool-tracking) tries to keep each surgical tool identified as the camera moves. And in the summer of 2026 I tried to [reproduce Causal-JEPA](/work/causal-jepa-reproduction), a world-model paper by other people. Its theory held up in my tests. Its headline gains did not, at least not on my setup.

## The hands-on side

I still like building things close to the metal: CUDA kernels, simulators, quantum circuits.

On an NVIDIA DGX Spark I worked through [twenty-two small CUDA labs](/work/cuda-blackwell-labs), each built around one question and a number that answers it. The line I would keep from that write-up is a warning about the memory its CPU and GPU share: the 128 GB is not HBM. It is a great deal of memory for a desktop, but most CUDA advice is written for data-centre cards with several times its bandwidth, and some of that advice does not survive the trip.

With Quantum Buddies, which I co-founded with Sid Iliyasu and Dat Chi Le, I worked on [H-cGQE](/work/h-cgqe-conditional-gqe): a Transformer that reads a molecule's Hamiltonian and proposes a quantum circuit for it. The part of that write-up I would point you to is where it did not work. It finds the right circuit for H₂, the smallest molecule there is. On anything larger it never moved off its starting point, because we had given it the wrong half of the operators, and the best number we had turned out to be a rounding error.

## What I keep coming back to

Two questions, mostly.

The first is about labels. What does a model learn from surgical video when only some of the frames are labelled, and does that help it recognise a phase or predict what comes next? I would like surgical AI to learn from how a procedure unfolds, and not only from what someone has written beside it.

The second is whether a model can design a quantum circuit worth running. H-cGQE has not answered that. The test that would, on molecules it has never seen, is still to be done. In the meantime I like writing a circuit by hand.

These days I am a research technician at the University of Leeds. The habit is still the one from the beige PC: show me a picture, and I want to know how to build it.
