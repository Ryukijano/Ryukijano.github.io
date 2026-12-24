// --- Content Data ---
export const DATA = {
  graphics: {
    id: 'graphics',
    title: "Graphics & Systems",
    desc: "GPU code, rendering and reconstruction: a burnt mill rebuilt in VR, twenty-two CUDA labs, and a quantum simulator in Rust.",
    projects: [
      { 
        title: "Dalton Mills VR Reconstruction", 
        desc: "A Keighley mill gutted by fire in 2022, rebuilt in virtual reality from ten photographs, for the Science Museum Group’s Congruence Engine.",
        fullDesc: "Dalton Mills in Keighley was gutted by fire in March 2022. Over the winter of 2024–25 I worked with Alex Neish, Yuan Gao and Simon Popple at HELIX, the University of Leeds XR lab, to bring it back in virtual reality for the Science Museum Group’s Congruence Engine. We had ten still photographs to go on. My part was the sparse-view pipeline, which used MASt3R, Spann3R and Gaussian splatting to get as much shape as possible out of so few views. The finished mill runs in Unreal Engine 5 as a PC VR experience: you move around it, pick things up with your own hands, and listen to voiceovers in a synthesised Yorkshire accent. AI will fill a gap with something plausible and wrong, so we kept going back to the historical records.",
        link: "https://digitaleducation.leeds.ac.uk/2025/01/08/reconstructing-dalton-mills-vr-and-ai-in-cultural-preservation/",
        links: [
          { href: "https://digitaleducation.leeds.ac.uk/2025/01/08/reconstructing-dalton-mills-vr-and-ai-in-cultural-preservation/", label: "Leeds case study" },
          { href: "https://www.sciencemuseumgroup.org.uk/projects/the-congruence-engine", label: "Congruence Engine" },
          { href: "https://github.com/congruence-engine/Aesthetics-of-AI-Reconstruction", label: "Study repo" },
        ], 
        year: 2024,
        featured: true,
        featuredOrder: 5,
        role: "Research assistant, HELIX XR, University of Leeds",
        note: "The geometry is only as good as ten photographs can make it, and no laser scan from before the fire exists to check it against.",
        figure: {
          kind: 'image',
          src: '/assets/media/dalton-mills.gif',
          poster: '/assets/media/dalton-mills-poster.webp',
          width: 1280,
          height: 800,
          alt: 'A line drawing of a five-storey mill. Ten small cameras stand in front of it; the walls they face are solid ink, and the roof and the far end are dashed in red.',
          caption: 'Solid lines are what the photographs could show. The dashed ones had to be guessed.',
          scope: 'A schematic of a mill, not a survey of this one. The camera positions are illustrative.',
        },
        tags: ["Unreal Engine 5", "MASt3R", "Spann3R", "Gaussian Splatting", "NeRF", "VR"]
      },
      { 
        title: "AWS AI/ML Scholar", 
        desc: "A PPO agent learning to hold a racing line in AWS DeepRacer. Top 15% of the 2022–23 scholarship league.",
        fullDesc: "DeepRacer gives you a simulated car, a track and an empty reward function. What the car learns depends almost entirely on what you write there. I spent July 2022 to June 2023 on the AWS AI & ML Scholarship doing exactly that with PPO agents, and finished in the top 15% of its league. Scope: The league runs in the AWS simulator, not on a physical car.",
        link: "https://www.linkedin.com/in/gyanateet-dutta-386215192/", 
        year: 2023,
        figure: {
          kind: 'image',
          src: '/assets/media/deepracer-method.gif',
          poster: '/assets/media/deepracer-method-poster.webp',
          width: 400,
          height: 225,
          alt: 'An ink oval track on warm paper with a small dark mark on the line.',
          caption: 'The same oval, lap after lap, until the line runs smooth.',
          scope: 'Generated illustration, not a capture.',
        },
        tags: ["AWS", "DeepRacer", "PPO", "Reinforcement Learning"]
      },
      { 
        title: "Physics-Informed Neural Networks", 
        desc: "Neural networks that learn a flow by being marked down whenever they break the equation. Navier–Stokes and Burgers, in PyTorch and CUDA C++.",
        fullDesc: "A physics-informed network carries the equation in its loss: every time it breaks the physics, it pays. These notebooks try that on Navier–Stokes, Burgers’ equation and a few nonlinear relatives, in PyTorch and CUDA C++. Burgers is the good one to start with, because it has an exact solution and you can see precisely where a network goes wrong. Scope: Notebooks for learning the method, not yet checked against a CFD solver.",
        link: "https://github.com/Ryukijano/Physics-Based-DeepLearning",
        figure: {
          kind: 'image',
          src: '/assets/media/burgers-shock.gif',
          poster: '/assets/media/burgers-shock-poster.webp',
          width: 640,
          height: 360,
          alt: 'Forty-four stacked ink curves of Burgers’ equation, from a smooth sine wave at t = 0 to a sharp shock at x = 0 by t = 1.',
          caption: 'Burgers’ equation with ν = 0.01/π, drawn one time slice at a time: the sine wave steepens into a shock at x = 0.',
          scope: 'The exact solution, by the Cole–Hopf transform, computed for this figure. It is what the networks aim for, not their output.',
        },
        tags: ["CUDA", "PINNs", "CFD", "Scientific Computing"]
      },
      {
        title: "B3tt3r: 3D Reconstruction",
        desc: "Two photographs in, one mesh out: MASt3R and Spann3R joined into a single pipeline.",
        fullDesc: "Give B3tt3r a stereo pair and it looks for one surface that both photographs can agree on. MASt3R and Spann3R share the work of matching the views and estimating depth, and a mesh comes out at the end. Scope: The two models run together. I have not benchmarked the result against either paper.",
        link: "https://github.com/Ryukijano/B3tt3r",
        figures: [
          {
            kind: 'image',
            src: '/assets/media/b3tt3r-illustration.webp',
            width: 480,
            height: 270,
            alt: 'Two photographs of a brick mill beside a small grey paper model of a building on a white table.',
            caption: 'Two photographs and a paper model: what goes in, and what should come out.',
            scope: 'Generated illustration, not output from B3tt3r.',
          },
          {
            kind: 'image',
            src: '/assets/media/b3tt3r-turntable.gif',
            poster: '/assets/media/b3tt3r-turntable-poster.webp',
            width: 720,
            height: 460,
            alt: 'Two ink drawings of the same mill, seen from opposite sides, cycling through matched corners, a hatched depth, and a mesh.',
            caption: 'One stereo pair, taken through three steps: matched corners, then depth, then a mesh.',
            scope: 'Drawn to show the method: not a capture from B3tt3r, and not a measured reconstruction.',
          },
        ],
        tags: ["3D Vision", "Stereo Matching", "Python", "Deep Learning"]
      },
      {
        title: "Agentic structure-from-motion",
        desc: "A small model trained to choose the right matching tool for each hard pair of photographs. So far it loses to simply running LoFTR, 62% to 88%.",
        note: "The idea is Gabriele Berton’s; the implementation is mine. The comparison is on 50 hard validation pairs, training stopped early, and a held-out evaluation has not been run.",
        link: "https://github.com/Ryukijano/agentic-sfm",
        year: 2026,
        links: [
          { href: "https://github.com/Ryukijano/agentic-sfm", label: "Code" },
          { href: "https://huggingface.co/Ryukijano/agentic-sfm-qwen35-2b", label: "Model card and results" },
        ],
        figure: {
          kind: 'image',
          src: '/assets/media/agentic-sfm.gif',
          poster: '/assets/media/agentic-sfm-poster.webp',
          width: 640,
          height: 320,
          alt: 'Two photographs of a square with coloured lines marking matched points, shown at three saved training steps.',
          caption: 'The agent’s matches at training steps 10, 20 and 30. Green lines passed the geometric check; red ones failed it.',
          scope: 'Three single training episodes, saved in Ryukijano/agentic-sfm. They show what the agent does, not how good it is.',
        },
        tags: ["SfM", "COLMAP", "LoFTR", "Reinforcement Learning"]
      },
      {
        title: "CUDA Blackwell Labs",
        desc: "Twenty-two small labs on one DGX Spark, each built around a question and a number, from the memory system down to a hand-written FP4 instruction.",
        fullDesc: "Twenty-two small CUDA projects on an NVIDIA DGX Spark, from a hardware probe to an FP4 tensor-core instruction written by hand. Reads ran at about 980 GB/s inside the L2 cache and about 200 GB/s outside it.",
        link: "https://github.com/Ryukijano/cuda-blackwell-labs",
        year: 2026,
        featured: true,
        featuredOrder: 3,
        role: "Author, public repository",
        note: "Every number is my own microbenchmark, on one DGX Spark with CUDA 13, and most are single runs. The large matrix-multiply figures come from NVIDIA’s cuBLAS and cuBLASLt; my own naive tensor-core kernel reached about 14 TFLOP/s.",
        links: [
          { href: "https://github.com/Ryukijano/cuda-blackwell-labs", label: "Code" },
        ],
        figures: [
          {
            kind: 'image',
            src: '/assets/media/cuda-blackwell-bandwidth.webp',
            width: 1120,
            height: 687,
            alt: 'A line chart of effective bandwidth against working-set size, rising to about 980 GB/s at 4 MB, then falling to about 200 GB/s beyond the L2 cache, with a dashed line at the 273 GB/s peak.',
            caption: 'Bandwidth against working-set size on the GB10, for sequential reads, writes and copies.',
            scope: 'From Project 02 of Ryukijano/cuda-blackwell-labs, one run on one machine. Everything above the dashed line comes from the L2 cache; the two zero points are sizes the run did not record.',
          },
          {
            kind: 'image',
            src: '/assets/media/blackwell-cliff.gif',
            poster: '/assets/media/blackwell-cliff-poster.webp',
            width: 720,
            height: 460,
            alt: 'Ink bars of bandwidth against working-set size on a DGX Spark. 978.15 GB/s at 4 MB and 1,219.3 GB/s at 8 MB stand above a seal-red line at 273 GB/s; the bars then fall to 275.98, 211.56 and 201.70 GB/s.',
            caption: 'The same cliff with its numbers on: fast while the data fits in cache, slow once it does not.',
            scope: 'A drawing of the write-up’s figures, not a capture. The 8 MB bar is from a separate, deeper run; the other four are sequential reads. The line is the rated memory peak, 273 GB/s.',
          },
        ],
        tags: ["CUDA 13", "Blackwell", "PTX", "Tensor Cores"]
      },
      {
        title: "PCOS edge agent",
        desc: "Sends each request to the smallest model that can answer it, across Chrome, Android, iOS and a Pixel Watch, with the cloud as a last resort.",
        fullDesc: "Most assistants start in the cloud. PCOS, the Personal Context Operating System, starts at the other end. A deterministic broker gathers context from the browser, the phone, the watch and PiecesOS memory, then hands each task to the smallest model that can manage it: Gemini Nano in Chrome, Gemma 4 through LiteRT-LM on Android and iOS, FunctionGemma 270M for tool calls, a 12B model on the desktop. Only what none of them can do goes to the cloud, after personal details are stripped and the payload is checked. On Qualcomm phones it downloads the NPU build for that chip, and falls back to the GPU and then the CPU. Version 1.0.0 shipped in July 2026.",
        link: "https://github.com/Ryukijano/pcos-edge-agent",
        year: 2026,
        role: "Author, public repository",
        note: "Tested by its own suite of 235 Python regression tests and by Playwright specs. There is no public CI run and no user study yet, and the quantised models are Google’s checkpoints, not mine.",
        links: [
          { href: "https://github.com/Ryukijano/pcos-edge-agent", label: "Code" },
          { href: "https://github.com/Ryukijano/pcos-edge-agent/releases/tag/v1.0.0", label: "Release 1.0.0" },
        ],
        tags: ["LiteRT-LM", "Gemma 4", "Android", "Chrome Built-in AI"]
      },
      {
        title: "CUDA Kernel Development",
        desc: "My CUDA practice log: one small C++ kernel, one question at a time, with CUDA-Q and cuQuantum exercises alongside.",
        fullDesc: "I learn CUDA by writing small kernels that each do one thing, and this repository is the log. CUDA-Q and cuQuantum exercises sit beside the C++. A quantum state doubles in size with every qubit, so the two subjects run into each other quickly. Scope: Practice, not benchmarks. The measured work is in CUDA Blackwell Labs.",
        link: "https://github.com/Ryukijano/QuantumVice-M25-CUDAQuest",
        figure: {
          kind: 'image',
          src: '/assets/media/cuda-method.gif',
          poster: '/assets/media/cuda-method-poster.webp',
          width: 400,
          height: 225,
          alt: 'An ink grid of squares on warm paper, with a dark wave crossing the cells.',
          caption: 'One kernel, run by every cell of the grid at once.',
          scope: 'Generated illustration, not a capture.',
        },
        tags: ["CUDA", "cuQuantum", "GPU Computing", "C++"]
      }
    ]
  },
  ai: {
    id: 'ai',
    title: "AI & Robotics",
    desc: "Mostly surgical video: naming the phase of an operation, guessing its next frames, keeping track of the tools. Also robot policies, world models and a little genomics.",
    projects: [
      { 
        title: "AIMS: Surgical Phase Detection", 
        desc: "Naming the phase of an endoscopic operation from its video, with a self-supervised DINOv2 model. My first-author paper at ISBI 2026.",
        fullDesc: "An endoscopic submucosal dissection moves through a series of phases, and the line between one and the next is not always clean. Labelling it takes someone who knows the procedure, so labels are scarce. As a research intern with AIMS at Leeds, from March to November 2025, I trained a model that learns as much as it can before it sees one: DINOv2, adapted first on unannotated porcine video and then on human endoscopy, with a light temporal model on top. It reached 89.5% accuracy on the patient test set and 90.0% on the porcine one, with fourteen times fewer parameters than foundation models such as V-JEPA 2. I also got the pipeline running in real time on an NVIDIA Jetson AGX Orin. The work became my first-author paper at IEEE ISBI 2026.",
        link: "https://github.com/Ryukijano/DINOEndo", 
        year: 2025,
        featured: true,
        featuredOrder: 3,
        role: "Research intern, AIMS (AI in Medicine and Surgery), University of Leeds",
        note: "These are accuracies on the paper’s own patient and porcine test sets, for one procedure. They say nothing yet about an operating theatre.",
        links: [
          { href: 'https://doi.org/10.1109/isbi61048.2026.11515812', label: 'Paper' },
          { href: 'https://github.com/Ryukijano/DINOEndo', label: 'Code' },
        ],
        figure: {
          kind: 'image',
          src: '/assets/media/esd-comparison.gif',
          poster: '/assets/media/esd-comparison-poster.webp',
          width: 640,
          height: 481,
          alt: 'Endoscopic frames beside DINOv2 patch-norm and centre-similarity maps through an ESD sequence.',
          caption: 'Frames from one dissection, beside two views of DINOv2’s features: how strongly each patch responds, and how alike it is to the centre.',
          scope: 'Selected frames from one sequence. A diagnostic, not a measure of accuracy.',
        },
        tags: ["DINOv2", "V-JEPA", "Medical AI", "Self-Supervised Learning"]
      },
      {
        title: "GOT-JEPA surgical tool tracking",
        desc: "Keeping hold of each surgical tool while the camera moves: a frozen DINOv2 encoder and one small predictor per track, on CholecTrack20.",
        fullDesc: "In keyhole surgery the camera moves as much as the instruments do, and a tool that leaves the frame is liable to come back as a stranger. This tracker tries to stop that. A frozen DINOv2 encoder describes the scene, a separate predictor follows each track, DETR finds the tools, and re-identification decides which one has just come back. It runs on CholecTrack20, and it is separate work from the ISBI paper.",
        link: "https://github.com/Ryukijano/Gyanateet_tracking",
        year: 2026,
        role: "Author, public repository",
        note: "Code only so far. There is no tracking clip or benchmark score to show yet.",
        figure: {
          kind: 'image',
          src: '/assets/media/got-jepa-method.gif',
          poster: '/assets/media/got-jepa-method-poster.webp',
          width: 400,
          height: 225,
          alt: 'Three empty ink boxes inside a rectangle on warm paper, with short trails.',
          caption: 'Three boxes adrift, each of which has to keep its own identity.',
          scope: 'Generated illustration, not a capture. No clinical frames.',
        },
        tags: ["GOT-JEPA", "CholecTrack20", "Tracking", "DINOv2"]
      },
      {
        title: "MVA Rare Disease Hackathon 2026",
        desc: "Finding the gene variants behind one child’s rare disease, from a whole genome. My answer got a full score, and so did 223 other teams.",
        fullDesc: "Every team in this hackathon got the same case: the genome of a real child with mosaic variegated aneuploidy, whose cells gain and lose chromosomes as they divide. Fewer than 50 people in the world have it. Track 1 asked which genotype is to blame. I annotated the genome with Ensembl VEP 116, AlphaMissense and SpliceAI, then searched a panel of 17 mitotic-checkpoint genes for rare, functional variants. Only one gene carried two of them, and that pair scored 100 out of 100 on my first submission. Most teams got there in the end: 224 of 233 reached the full score, Track 1 was left unranked, and all 224 are invited to be authors on the consortium paper. The child’s genome never left the University of Leeds cluster.",
        link: "https://huggingface.co/spaces/SageBio/rare-disease-real-kid-mva-hackathon-2026",
        year: 2026,
        featured: true,
        featuredOrder: 2,
        role: "Entrant, Track 1",
        note: "A full score means my answer matched the organisers’. It is not a diagnosis, and I have left out the gene and the variants because the genome was shared under controlled access.",
        links: [
          { href: "https://huggingface.co/spaces/SageBio/rare-disease-real-kid-mva-hackathon-2026", label: "Hackathon" },
          { href: "https://huggingface.co/spaces/SageBio/rare-disease-real-kid-mva-hackathon-2026/discussions/37", label: "Results" },
        ],
        tags: ["Genomics", "Ensembl VEP", "AlphaMissense", "Rare disease"]
      },
      {
        title: "Causal-JEPA reproduction",
        desc: "I re-ran the main claims of a world-model paper. The theory held up. The headline gains did not reproduce on my setup.",
        fullDesc: "Causal-JEPA trains a world model by hiding whole objects instead of patches of the image (Nam, Le Lidec, Maes, LeCun and Balestriero, 2026). I took five of its claims into Hugging Face’s open challenge to reproduce ICML 2026 papers with coding agents, and logged every run in public. The theory held on synthetic data: take away the neighbours that matter and the error rises by hundreds of times. The gains did not hold. Hiding objects lowered counterfactual accuracy on CLEVRER from about 70% to 44%, where the paper reports a rise of 21 points. With the authors’ own Push-T checkpoint, planning worked 49.3% of the time against their 88.7%. It also took about twice as long as the patch-based baseline, where the paper has it eight times faster. The fifth claim, a comparison with other baselines, I only checked on paper.",
        link: "https://huggingface.co/spaces/Ryukijano/repro-causal-jepa-learning-world-models-through-object-level-latent-masking",
        year: 2026,
        role: "Independent reproduction",
        note: "Not reproducing is not the same as being wrong. My encoder checkpoint, rollouts and settings may differ from the authors’, and the two planners ran in different codebases. It is their paper, and the checkpoints I host are copies of theirs.",
        figure: {
          kind: 'image',
          src: '/assets/media/causal-jepa-method.gif',
          poster: '/assets/media/causal-jepa-method-poster.webp',
          width: 400,
          height: 225,
          alt: 'Five ink squares on warm paper, two of them covered by a darker block.',
          caption: 'Cover two objects, then ask the model to draw them in from the rest.',
          scope: 'Generated illustration, not a capture.',
        },
        links: [
          { href: "https://huggingface.co/spaces/Ryukijano/repro-causal-jepa-learning-world-models-through-object-level-latent-masking", label: "Logbook" },
          { href: "https://arxiv.org/abs/2602.11389", label: "Paper" },
          { href: "https://huggingface.co/Ryukijano/cjepa-pusht-videosaur-planning", label: "Checkpoints (copies)" },
        ],
        tags: ["JEPA", "World models", "Reproduction"]
      },
      { 
        title: "Gemma-Le: VLA Policy", 
        desc: "A compact robot policy built from open parts: SigLIP sees, Gemma 3 reads the instruction, and a diffusion transformer chooses the motion.",
        fullDesc: "Gemma-Le is a swap: it takes NVIDIA’s Eagle model out of a vision-language-action policy and puts standard open parts in its place. SigLIP looks through a single camera, Gemma 3 4B reads the instruction, and ScaleDP, a diffusion transformer, turns noise into the next eight actions over 50 steps. It lives in a LeRobot fork and trained on simulated pick-and-place, on three L40 GPUs, with LoRA on the language model. The checkpoints are on Hugging Face. Scope: Simulation only, with no success rate published yet.",
        year: 2025,
        link: "https://huggingface.co/Ryukijano/gemma-groot", 
        figure: {
          kind: 'image',
          src: '/assets/media/vla-diffusion.gif',
          poster: '/assets/media/vla-diffusion-poster.webp',
          width: 1280,
          height: 800,
          alt: 'A camera view and the words “put the cube in the bin” feed a stack of twelve layers. Eight scattered points settle into a path, and a robot arm follows it to the cube.',
          caption: 'Gemma-Le from end to end: one camera and one sentence go in, and fifty passes turn noise into eight steps for the arm.',
          scope: 'A schematic. The scene and the path are drawn, not a logged rollout.',
        },
        tags: ["Robotics", "VLA", "Gemma 3", "Diffusion Policy"]
      },
      { 
        title: "MSc Thesis: Surgical Video Prediction", 
        desc: "My MSc thesis: guessing the next frames of a surgical video, 2.36 dB ahead of the baselines I chose and at 22 frames a second.",
        fullDesc: "To guess the next frames of an operation, a model has to have learnt something about how the operation moves. That was the bet in my MSc thesis. A VAE squeezes each frame down to its content, its motion and the gesture being made, and a Transformer rolls that forward in time. On JIGSAWS, a dataset of surgical training tasks done with a robot, it beat the baselines I chose by 2.36 dB PSNR and ran at 22 frames a second in FP16.",
        link: "https://github.com/Ryukijano/vae-surgical-prediction", 
        year: 2025,
        featured: true,
        featuredOrder: 4,
        role: 'MSc student, University of Leeds',
        note: "My own measurements, on the JIGSAWS test set. How far the predictions drift over longer clips, and whether they would help anyone in theatre, are outside the study. The code is public; the thesis itself is not deposited.",
        figure: {
          kind: 'image',
          src: '/assets/media/fetvae-prediction.gif',
          poster: '/assets/media/fetvae-prediction-poster.webp',
          width: 1280,
          height: 800,
          alt: 'Three drawn frames of a needle passing through tissue become short codes for content, motion and gesture. A Transformer continues the codes, and three more frames are drawn from them in red.',
          caption: 'FET-VAE, the model in the thesis. Each frame becomes a code, the Transformer continues the code, and a decoder turns it back into frames.',
          scope: 'A schematic: the stitch and the values are drawn. The proportions follow the model, with 128 numbers for content, 64 for motion and 3 for gesture.',
        },
        tags: ["VAE", "Transformer", "Video Prediction", "Medical AI"]
      },
      { 
        title: "JAX Diffusers Sprint", 
        desc: "Three weeks, borrowed TPUs and one ControlNet: my entry to the 2023 JAX Diffusers sprint from Hugging Face and Google.",
        fullDesc: "In spring 2023 Hugging Face and Google lent TPUs to teams with an idea for a ControlNet: pick a way to steer a diffusion model, train it in JAX, and ship a demo before access ended on 1 May. Mine was CatCon, trained on TPU v4 to steer images towards anime-style realism.",
        link: "https://github.com/Ryukijano/CatCon-Controlnet-WD-1-5-b2", 
        year: 2023,
        featured: true,
        featuredOrder: 6,
        role: "Entrant",
        note: "I recorded an eighth-place finish. The sprint’s leaderboard ranks demos by likes and has moved since, so it no longer shows that. The model was not scored with FID.",
        figure: {
          kind: 'image',
          src: '/assets/media/jax-method.gif',
          poster: '/assets/media/jax-method-poster.webp',
          width: 400,
          height: 225,
          alt: 'An ink outline of an arch on the left of a warm paper sheet, with strokes moving toward a second arch.',
          caption: 'What a ControlNet does: you give it the edges, and it fills in the picture.',
          scope: 'Generated illustration, not a capture.',
        },
        tags: ["JAX", "TPU v4", "ControlNet", "Diffusion Models"]
      },
      {
        title: "Multiview diffusion 3D",
        desc: "One prompt in, four views of the same object out. My copy of a demo from Hugging Face’s course on machine learning for 3D.",
        fullDesc: "Before you can lift a picture into 3D you have to decide what the back looks like. Multi-view diffusion does that first: one prompt or photograph in, the same object from four sides out. This is my copy of the demo from Hugging Face’s Machine Learning for 3D course. It is offline for now, because it pins a version of PyTorch that Hugging Face’s shared GPUs no longer support. Scope: The app is Dylan Ebert’s, written for the course. The statue below was made in Google Flow, not by the demo.",
        link: "https://huggingface.co/spaces/Ryukijano/Multiview_diffusion_3d",
        year: 2024,
        links: [
          { href: "https://huggingface.co/spaces/Ryukijano/Multiview_diffusion_3d", label: "Demo (offline)" },
        ],
        figure: {
          kind: 'image',
          src: '/assets/media/multiview-illustration.gif',
          poster: '/assets/media/multiview-illustration-poster.webp',
          width: 480,
          height: 270,
          alt: 'A small grey clay cat statue on a plain white surface, turning so another side comes into view.',
          caption: 'A clay cat, turned to show the sides that one photograph would miss.',
          scope: 'Generated illustration, not output from the demo.',
        },
        tags: ["Diffusion", "Multiview", "Hugging Face", "Gradio"]
      },
      {
        title: "Pothole Detection (arXiv)",
        desc: "Sharpen a cheap dashcam’s picture first, then look for potholes. 94.7% precision and 82.6% recall with ESRGAN and YOLOv7.",
        fullDesc: "A cheap dashcam blurs exactly what you want it to see. This preprint upscales each frame with ESRGAN before YOLOv7 looks for potholes, and measures what the extra sharpness buys. On the PNW dashcam set, YOLOv7-tiny with ESRGAN reached 0.947 precision and 0.826 recall (Table 3).",
        link: "https://arxiv.org/abs/2401.08588",
        links: [
          { href: 'https://arxiv.org/abs/2401.08588', label: 'Paper' },
          { href: 'https://github.com/Ryukijano/ESRGAN_AND_YOLOV7', label: 'Code' },
        ],
        year: 2024,
        featured: true,
        featuredOrder: 7,
        role: "Second author of six",
        note: "An unreviewed preprint, submitted in November 2023. The numbers are for labelled PNW dashcam frames only.",
        figures: [
          {
            kind: 'image',
            src: '/assets/media/pothole-samples.webp',
            width: 640,
            height: 538,
            alt: 'Four PNW dashcam frames with red boxes drawn on labelled potholes, from the paper’s Figure 1.',
            caption: 'Dashcam frames from the PNW set, with the labelled potholes marked.',
            scope: 'Figure 1 of Rout et al., arXiv:2401.08588. The boxes are the dataset labels, not model output.',
          },
          {
            kind: 'image',
            src: '/assets/media/pothole-pipeline.webp',
            width: 726,
            height: 418,
            alt: 'ESRGAN upscales a low-resolution pothole crop, then YOLOv7 detects it against ground truth.',
            caption: 'The paper’s pipeline: upscale with ESRGAN, then detect with YOLOv7.',
            scope: 'Figure 2 of Rout et al., arXiv:2401.08588.',
          },
          {
            kind: 'image',
            src: '/assets/media/pothole-detect.webp',
            width: 758,
            height: 914,
            alt: 'Three dashcam scenes, each shown low-resolution on the left and ESRGAN-upscaled on the right, with detector boxes.',
            caption: 'The detector on low-resolution frames (left) and on the same frames after ESRGAN (right).',
            scope: 'Figure 4 of Rout et al., arXiv:2401.08588. Frames from the PNW dashcam set.',
          },
          {
            kind: 'image',
            src: '/assets/media/pothole-blink.gif',
            poster: '/assets/media/pothole-blink-poster.webp',
            width: 400,
            height: 340,
            alt: 'Three dashcam frames, each shown at low resolution and then after ESRGAN in the same place, with the detector’s boxes changing.',
            caption: 'The same comparison in place: each frame before ESRGAN, then after it.',
            scope: 'Frames and boxes from Figure 4 of Rout et al., arXiv:2401.08588.',
          },
        ],
        tags: ["YOLOv7", "ESRGAN", "Computer Vision", "Published"]
      },
      {
        title: "Hopfield Networks & TSP",
        desc: "My first preprint: asking a Hopfield network, with and without simulated annealing, to solve the travelling salesman problem.",
        fullDesc: "A Hopfield network always rolls downhill to a low-energy state. Write the length of a route into that energy and, with luck, rolling downhill means finding a shorter route. I wrote this preprint as an undergraduate in 2022, trying a plain Hopfield network and then one with simulated annealing, which lets it climb back out of a bad route. Scope: Student experiments on a few chosen instances, in an unreviewed preprint.",
        link: "https://arxiv.org/abs/2202.13746",
        year: 2022,
        figure: {
          kind: 'image',
          src: '/assets/media/hopfield-method.gif',
          poster: '/assets/media/hopfield-method-poster.webp',
          width: 480,
          height: 270,
          alt: 'Eleven ink dots on warm paper joined by a tangled closed path, which untangles step by step into a short loop through every dot.',
          caption: 'A tangled tour through eleven dots shortens, one swap at a time, into the shortest loop.',
          scope: 'Untangled by a 2-opt search over these eleven points, not by the paper’s Hopfield network. The last loop is the shortest there is.',
        },
        tags: ["Hopfield Networks", "Optimisation", "TSP", "Published"]
      },
      {
        title: "LGM: 3D Model Generation",
        desc: "From one photograph to a Gaussian splat you can orbit, with the open LGM model. A course exercise.",
        fullDesc: "LGM, the Large Multi-View Gaussian Model, imagines an object from several sides and turns those views into a cloud of 3D Gaussians you can orbit. I hosted a copy of the whole pipeline, photograph in and splat out, from Hugging Face’s Machine Learning for 3D course. The demo page is no longer public, but the pipeline is still on the Hub. Scope: The model belongs to its authors and the pipeline to the course; I ran it and hosted it.",
        year: 2025,
        link: "https://huggingface.co/Ryukijano/LGM",
        figure: {
          kind: 'image',
          src: '/assets/media/lgm-method.gif',
          poster: '/assets/media/lgm-method-poster.webp',
          width: 480,
          height: 270,
          alt: 'Four small ink sketches of a cup around one larger ink cup on warm paper.',
          caption: 'Four views of a cup, brought together into one object.',
          scope: 'Generated illustration, not a capture.',
        },
        tags: ["3D Generation", "Gaussian Splatting", "Hugging Face", "Image-to-3D"]
      },
      {
        title: "Deep RL & Hugging Face",
        desc: "A player in Doom and an ant that learns to walk, from Hugging Face’s deep reinforcement learning course.",
        fullDesc: "The quickest way to find out what an agent has learnt is to watch it. These are my exercises from the Hugging Face deep reinforcement learning course, working up from Q-learning and DQN through REINFORCE to A2C and PPO. The two clips below are the agents themselves: one in ViZDoom, and one finding out what four legs are for in PyBullet. Scope: Course exercises with established algorithms.",
        year: 2023,
        link: "https://github.com/Ryukijano/Deep-Reinforcement-Learning-and-Hugging-Face",
        figures: [
          {
            kind: 'image',
            src: '/assets/media/doom-ppo.gif',
            poster: '/assets/media/doom-ppo-poster.avif',
            width: 240,
            height: 180,
            alt: 'A PPO agent playing Doom: the view swings across a canyon while the HUD tracks health and ammunition.',
            caption: 'A PPO agent in ViZDoom, eight seconds of one run.',
            scope: 'One recorded rollout from a course exercise.',
          },
          {
            kind: 'image',
            src: '/assets/media/ant-pybullet.gif',
            poster: '/assets/media/ant-pybullet-poster.webp',
            width: 252,
            height: 180,
            alt: 'A PyBullet Ant robot with four coloured legs walking across a blue and white checkered floor.',
            caption: 'The PyBullet ant, five seconds of one run.',
            scope: 'One recorded rollout from a course exercise, cropped and slowed to 8 frames a second.',
          },
        ],
        tags: ["Deep RL", "DQN", "A2C", "PPO", "Hugging Face"]
      },
    ]
  },
  quantum: {
    id: 'quantum',
    title: "Quantum Computing",
    desc: "Circuits for chemistry, finance and DNA, most of them built against a hackathon clock with Quantum Buddies, plus a simulator written from scratch.",
    projects: [
      {
        title: "H-cGQE: Conditional GQE",
        desc: "A Transformer that reads a molecule’s Hamiltonian and writes a quantum circuit for it. Built with Quantum Buddies for the 2026 Global Industry Challenge.",
        link: "https://github.com/Quantum-Buddies/Conditional_GQE",
        links: [
          { href: "https://github.com/Quantum-Buddies/Conditional_GQE", label: "Code" },
          { href: "https://huggingface.co/Ryukijano/h-cgqe-gic2026", label: "Models" },
        ],
        year: 2026,
        featured: true,
        featuredOrder: 1,
        role: "Team member, Quantum Buddies",
        note: "The 0.15 mHa on the home page is H₂ at its usual bond length. On larger molecules the runs have not beaten the Hartree–Fock state they start from, and how the model does on molecules it has never seen is still open.",
        figure: {
          kind: "image",
          src: "/assets/media/h-cgqe-gic2026.gif",
          poster: "/assets/media/h-cgqe-gic2026-poster.webp",
          width: 1280,
          height: 800,
          alt: "The fifteen Pauli terms of H₂ feed a Transformer, which writes four operators onto four wires. Below, a ball rolls down an energy curve from Hartree–Fock to the exact value, and a reward returns to the Transformer.",
          caption: "H₂ at 0.74 Å, start to finish: fifteen terms in, four operators out, and the energy sliding from Hartree–Fock to the floor as the angles are tuned.",
          scope: "The terms, the operators and the curve are the real ones, recomputed from the public archive. The order in which they light up is a schematic.",
        },
        tags: ["GIC 2026", "CUDA-Q", "GNN", "Transformer", "QD-GRPO"],
      },
      {
        title: "QuantumForge",
        desc: "A quantum-circuit simulator written from scratch in Rust. It outruns Qiskit Aer up to 18 qubits and falls behind from 19.",
        link: "https://github.com/Ryukijano/quantumforge",
        year: 2026,
        role: "Author, public repository",
        note: "Single runs, on one CPU machine, of one family of circuits. H₂ is the smallest molecule there is, so the energies show that the simulator is right, not that it scales.",
        links: [
          { href: "https://github.com/Ryukijano/quantumforge", label: "Code" },
        ],
        figures: [
          {
            kind: 'image',
            src: '/assets/media/quantumforge-stress.webp',
            width: 1120,
            height: 708,
            alt: 'A log-scale chart of execution time against qubit count for NumPy, Qiskit Aer and the Rust simulator. The Rust line starts lowest and crosses above Aer at about 19 qubits.',
            caption: 'Time to run one circuit at 4 to 26 qubits, on a naive NumPy simulator, Qiskit Aer and QuantumForge. Lower is faster.',
            scope: 'Chart from Ryukijano/quantumforge, one run of the stress test on a local CPU.',
          },
          {
            kind: 'image',
            src: '/assets/media/quantumforge-spiral.gif',
            poster: '/assets/media/quantumforge-spiral-poster.webp',
            width: 880,
            height: 500,
            alt: 'A Prussian-ink wireframe spiral on a qubit scale, crossing a vermilion line marked Aer at 19.',
            caption: 'The spiral widens as qubits are added. At the red line, Qiskit Aer takes the lead.',
            scope: 'A drawing, not a capture. The line is at 19 qubits, where the two simulators cross in the chart above.',
          },
        ],
        tags: ["Rust", "rayon", "Qiskit", "VQE", "GQE"]
      },
      {
        title: "iQuHACK 2026 NVIDIA LABS",
        desc: "Guiding Team Cubits through a brutal sequence-search problem from NVIDIA at MIT’s iQuHACK 2026, with a quantum circuit giving a classical search its head start.",
        fullDesc: "NVIDIA’s challenge at iQuHACK 2026, MIT’s quantum hackathon, was low-autocorrelation binary sequences: strings of +1 and −1 that look as little as possible like shifted copies of themselves. They are useful in radar and brutal to search for, because every extra bit doubles the number of candidates. I guided Team Cubits through it. Their entry samples promising sequences with CUDA-Q and hands them to a classical search as a head start.",
        link: "https://github.com/Ryukijano/2026-NVIDIA",
        year: 2026,
        role: "Guide, Team Cubits",
        note: "My role was guiding the team. I am not claiming a prize or a placing.",
        links: [
          { href: "https://github.com/Ryukijano/2026-NVIDIA", label: "Code" },
          { href: "https://iquhack.mit.edu/", label: "iQuHACK" },
        ],
        figure: {
          kind: 'image',
          src: '/assets/media/labs-barker.gif',
          poster: '/assets/media/labs-barker-poster.webp',
          width: 640,
          height: 360,
          alt: 'Thirteen ink squares flip one at a time while twelve autocorrelation bars shrink, ending at the Barker sequence with every bar within ±1.',
          caption: 'A tabu search on the 13-bit problem, one flip at a time, from energy 302 down to 6: the Barker sequence.',
          scope: 'Computed for this figure from a random start. In the team’s workflow, samples from CUDA-Q provide the start instead.',
        },
        tags: ["iQuHACK", "CUDA-Q", "LABS", "NVIDIA"]
      },
      {
        title: "Quantum Buddies",
        desc: "The team behind most of my quantum work: Sid Iliyasu, Dat Chi Le and me, since 2025.",
        fullDesc: "Hackathon projects tend to die on Sunday night. Sid Iliyasu, Dat Chi Le and I started Quantum Buddies in 2025 so that ours would have somewhere to live. We share repositories for quantum machine learning, error correction, genomics and market simulation. Scope: Three people, independent of any lab.",
        link: "https://quantum-buddies.github.io",
        isBanner: true,
        year: 2025,
        figure: {
          kind: 'image',
          src: '/assets/media/quantum-buddies-patch.gif',
          poster: '/assets/media/quantum-buddies-patch-poster.webp',
          width: 640,
          height: 360,
          alt: 'A square patch lettered Gyanateet Dutta, Sid Iliyasu and Dat Chi Le, joined by one circuit line.',
          caption: 'Three names on one patch, joined by a circuit.',
          scope: 'A banner for the three of us, not a result.',
        },
        tags: ["Quantum ML", "Research", "Open Source", "Collaboration"]
      },
      { 
        title: "Bradford Quantum Hackathon 2025", 
        desc: "Is this stretch of DNA a promoter? We asked two quantum tools built for language, and took first place in the healthcare track.",
        fullDesc: "A promoter is the stretch of DNA where a gene gets switched on. Telling promoters from ordinary sequence is a kind of reading, so we tried quantum tools made for reading: lambeq, which turns sentences into circuits, and Quixer, a quantum Transformer. The sequences came from GRCh38, the human reference genome. Quantum Buddies built it for the Bradford Quantum Hackathon in November 2025 and took first place in the healthcare track.",
        link: "https://quantumbradford2025.com/", 
        year: 2025,
        featured: true,
        featuredOrder: 1,
        role: 'Competitor, Quantum Buddies',
        note: "Built and evaluated during the hackathon. My teammates reported a Grand Prix win as well.",
        figure: {
          kind: 'image',
          src: '/assets/media/bradford-method.gif',
          poster: '/assets/media/bradford-method-poster.webp',
          width: 400,
          height: 225,
          alt: 'Two groups of short ink ticks on warm paper, with a circle drawn around one group.',
          caption: 'Sort the sequences into two groups, then ring the promoters.',
          scope: 'Generated illustration, not a capture.',
        },
        tags: ["Genomics", "lambeq", "Quixer"]
      },
      { 
        title: "YQuantum 2025 (Yale)", 
        desc: "A general version of Shor’s algorithm, written with Alisa Petrusinskaia. First place in the Quantum Rings virtual challenge at YQuantum 2025.",
        fullDesc: "Small demonstrations of Shor’s algorithm are often built around the number they factor. Alisa Petrusinskaia and I, as team Quantum Bits, wrote a general one for YQuantum 2025: modular exponentiation, quantum phase estimation and the inverse quantum Fourier transform, start to finish. It split 15 into 3 and 5 on 21 qubits. Factoring 143 would have taken 41, and that run hit the backend’s limits before it could finish. The entry won the Quantum Rings virtual challenge.",
        link: "https://github.com/Ryukijano/Quantum-bits-YQuantum-2025", 
        year: 2025,
        featured: true,
        featuredOrder: 2,
        role: 'Competitor, team Quantum Bits',
        note: "First among the virtual participants in the Quantum Rings challenge, which is separate from the Yale Grand Prize.",
        figure: {
          kind: 'image',
          src: '/assets/media/shor-algorithm.gif',
          poster: '/assets/media/shor-algorithm-poster.webp',
          width: 1280,
          height: 800,
          alt: 'Powers of seven modulo fifteen repeat every four steps. After the Fourier transform four equal bars stand at 0, 1/4, 1/2 and 3/4, and two greatest common divisors give 15 = 3 × 5.',
          caption: 'How Shor’s algorithm splits 15. The powers of 7 repeat every four steps, the Fourier transform makes that rhythm readable, and the factors follow.',
          scope: 'Worked out exactly for 15 and 7. These are not the counts from our run.',
        },
        tags: ["Quantum Rings", "Shor's Algorithm", "Yale"]
      },
      { 
        title: "NQCC UK Quantum Hackathon", 
        desc: "How strongly does hydrogen hold on to nickel? Three days on a Rolls-Royce problem, with two quantum algorithms, at the 2025 UK Quantum Hackathon.",
        fullDesc: "Rolls-Royce brought the question: how strongly does hydrogen stick to a nickel surface? Team Superposition Impossible spent three days in Edinburgh on it in July 2025. We tried the variational quantum eigensolver, and sample-based quantum diagonalisation, where the quantum computer only picks which configurations matter and a classical one does the rest. We also worked out how deep each circuit would get on today’s noisy hardware.",
        link: "https://github.com/Ryukijano/Team_15_NQCC_UK_Quantum_Hackathon_2025_new", 
        year: 2025,
        featured: true,
        featuredOrder: 8,
        role: 'Competitor, Rolls-Royce challenge',
        note: "Hackathon work on a four-qubit model, as one of the teams on the Rolls-Royce challenge.",
        figure: {
          kind: 'image',
          src: '/assets/media/sqd-krylov.gif',
          poster: '/assets/media/sqd-krylov-poster.webp',
          width: 1280,
          height: 800,
          alt: 'Bars for sixteen four-bit strings. Four of them survive, lines carry those into a four-by-four matrix, and the matrix opens into four energy levels with the lowest in red.',
          caption: 'Sample-based diagonalisation: keep the samples that have the right electrons, then let a classical computer solve the small matrix they leave.',
          scope: 'Computed for a toy model of one atom on a metal. None of this is our hackathon data.',
        },
        tags: ["NQCC", "VQE", "SQD", "Rolls-Royce", "Materials Science"]
      },
      { 
        title: "City of London Quantum Hackathon", 
        desc: "Imagining what a market might do next with a quantum walk. Quantum Buddies was one of four finalists at the Lord Mayor’s hackathon in 2025.",
        fullDesc: "Pricing risk means imagining thousands of ways a market could go. We tried doing the imagining with quantum circuits: a circuit Born machine that learns the shape of the data, and a quantum-walk version of MCMC that samples from it. It took Quantum Buddies to Mansion House in autumn 2025, as one of four finalists in the hackathon the City of London Corporation ran with IBM. Scope: A hackathon prototype, run in simulation.",
        link: "https://news.cityoflondon.gov.uk/quantum-meets-finance-hackathon-sparks-next-generation-solutions-in-the-city/", 
        year: 2025,
        figure: {
          kind: 'image',
          src: '/assets/media/city-method.gif',
          poster: '/assets/media/city-method-poster.webp',
          width: 400,
          height: 225,
          alt: 'An ink graph of nodes and edges on warm paper, with one dark dot on a node.',
          caption: 'A walker on a graph, choosing where to step next.',
          scope: 'Generated illustration, not a capture.',
        },
        tags: ["Finalist", "QCBM", "Finance", "Quantum Walk MCMC"]
      },
      {
        title: "Quantum Continuous Thought Machines",
        desc: "A quantum circuit with a memory: each step hands its state to the next, the way a recurrent network does.",
        fullDesc: "Most quantum machine-learning circuits answer in one pass. This one works in steps. A parameterised circuit sits inside a loop that carries a continuous state forward, so each pass starts from where the last one stopped, as in a recurrent network. Scope: An early prototype, with no benchmark yet.",
        link: "https://github.com/Ryukijano/quantum-continuous-thought-machines",
        figure: {
          kind: 'image',
          src: '/assets/media/qctm-method.gif',
          poster: '/assets/media/qctm-method-poster.webp',
          width: 400,
          height: 225,
          alt: 'A loop of ink squares on warm paper, some darker than the rest.',
          caption: 'The state goes round the loop and comes back as the start of the next step.',
          scope: 'Generated illustration, not a capture.',
        },
        tags: ["QCTM", "Hybrid Quantum", "Recurrent Networks", "Reasoning"]
      },
      {
        title: "Quantum Error Correction",
        desc: "Catching errors you are not allowed to look at: repetition and surface codes, simulated in Stim.",
        fullDesc: "Look directly at a qubit and you destroy what it holds, so an error-correcting code watches the parity checks around it and works backwards. These experiments build repetition and surface codes in Stim, add noise, and decode what the checks report. You can play against a small decoder in the Playground. Scope: Simulator experiments with established codes.",
        link: "https://github.com/Ryukijano/quantum-error-correction",
        figure: {
          kind: 'image',
          src: '/assets/media/surface-code-decode.gif',
          poster: '/assets/media/surface-code-decode-poster.webp',
          width: 640,
          height: 360,
          alt: 'A distance-5 surface code: three X errors light four checks, a matching joins them, and the errors and the correction together form a stabiliser.',
          caption: 'The decoder sees only the four lit checks. Its correction is not the same as the errors, and still cancels them.',
          scope: 'An illustrative error pattern on a distance-5 surface code, paired by exhaustive search for this figure. Not output from Stim or PyMatching.',
        },
        tags: ["QEC", "Surface Code", "Stim", "Error Correction"]
      },
      {
        title: "Qiskit on Qubit",
        desc: "The notebooks I still open when I want a circuit in front of me: textbook algorithms, variational methods and a little quantum machine learning.",
        fullDesc: "Everyone who learns quantum computing ends up with a folder like this one. Mine is in Qiskit, and covers the textbook algorithms, variational methods and a little quantum machine learning. I still go back to it when I want to see a circuit rather than think about one. Scope: Personal study notes and tutorials.",
        link: "https://github.com/Ryukijano/Qiskit_on_Qubit",
        figure: {
          kind: 'image',
          src: '/assets/media/qiskit-method.gif',
          poster: '/assets/media/qiskit-method-poster.webp',
          width: 400,
          height: 225,
          alt: 'Three ink circuit lines on warm paper with a box on the middle line, and a grey wash that sweeps down across their ends.',
          caption: 'Three wires, one gate, and a measurement at the end.',
          scope: 'Generated illustration, not a capture.',
        },
        tags: ["Qiskit", "Quantum Algorithms", "IBM Quantum", "Tutorials"]
      },
    ]
  }
};

export const CV_URL = '/resume/Gyanateet_Dutta_Resume_updated.pdf';

/** The three subjects, which are also the filters on /work. */
export const SUBJECTS = [
  { id: 'graphics', label: 'Graphics & Systems' },
  { id: 'ai', label: 'AI & Robotics' },
  { id: 'quantum', label: 'Quantum Computing' },
];

/** Links from when the subjects were three profile pages. They still open. */
export const SUBJECT_BY_OLD_SLUG = {
  ryukijano: 'graphics',
  gyanateet: 'ai',
  yana: 'ai',
  ryoushi: 'quantum',
};

/** Work that belongs to more than the subject it is filed under. */
const ALSO_IN = {
  'dalton-mills-vr-reconstruction': ['ai'],
  'aws-ai-ml-scholar': ['ai'],
  'physics-informed-neural-networks': ['ai'],
  'b3tt3r-3d-reconstruction': ['ai'],
  'agentic-structure-from-motion': ['ai'],
  'pcos-edge-agent': ['ai'],
  'cuda-kernel-development': ['quantum'],
  'multiview-diffusion-3d': ['graphics'],
  'lgm-3d-model-generation': ['graphics'],
  'h-cgqe-conditional-gqe': ['ai'],
  'quantumforge': ['graphics'],
  'iquhack-2026-nvidia-labs': ['graphics'],
  'bradford-quantum-hackathon-2025': ['ai'],
  'quantum-continuous-thought-machines': ['ai'],
};

export function projectSlug(title) {
  return title
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function allProjects() {
  return SUBJECTS.flatMap((subject) =>
    DATA[subject.id].projects.map((project) => {
      const slug = projectSlug(project.title);
      return {
        ...project,
        slug,
        subject: subject.id,
        subjectLabel: subject.label,
        subjects: [subject.id, ...(ALSO_IN[slug] ?? [])],
      };
    }),
  );
}

export function findProject(slug) {
  return allProjects().find((project) => project.slug === slug) ?? null;
}

export function projectYear(project) {
  return typeof project?.year === 'number' && Number.isFinite(project.year)
    ? project.year
    : null;
}

export const projectSubject = (project) => project?.subjectLabel ?? '';

export function isFeatured(project) {
  return project?.featured === true;
}

export function featuredOrder(project) {
  return typeof project?.featuredOrder === 'number' && Number.isFinite(project.featuredOrder)
    ? project.featuredOrder
    : Number.POSITIVE_INFINITY;
}

export function withinYear(a, b) {
  const rank = Number(isFeatured(b)) - Number(isFeatured(a));
  if (rank !== 0) return rank;
  const order = featuredOrder(a) - featuredOrder(b);
  if (Number.isFinite(order) && order !== 0) return order;
  return String(a.title).localeCompare(String(b.title));
}

export function byYearDescWhenPresent(a, b) {
  const yearA = projectYear(a);
  const yearB = projectYear(b);
  if (yearA == null && yearB == null) return 0;
  if (yearA == null) return 1;
  if (yearB == null) return -1;
  return yearB - yearA;
}

export function relatedProjects(project, limit = 5) {
  return allProjects()
    .filter((item) => item.slug !== project.slug && item.subject === project.subject)
    .sort((a, b) => byYearDescWhenPresent(a, b) || withinYear(a, b))
    .slice(0, limit);
}

export function projectFigures(project) {
  if (Array.isArray(project?.figures) && project.figures.length) return project.figures;
  return project?.figure ? [project.figure] : [];
}
