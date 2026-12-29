import { drawing } from './drawings.js';

// --- Content Data ---
export const DATA = {
  graphics: {
    id: 'graphics',
    title: "Graphics & Systems",
    desc: "Simulation, reconstruction and the hardware underneath: learned cloth physics, twenty-two CUDA labs, a burnt mill in VR and software for running models on a phone.",
    projects: [
      {
        title: "WarpPhysics",
        kind: 'research',
        desc: "Neural networks trained to step simulated cloth, with the original solver as a referee that shows where their error comes from.",
        link: "https://github.com/Ryukijano/warpphysics-a100-ops",
        year: 2026,
        featured: true,
        featuredOrder: 4,
        role: 'My own study, from the solver to the checks.',
        found: 'After one frame the best networks are about 1 mm out. After 32 they are about 80 mm out, because every step starts from the last one’s mistakes.',
        note: "One simulator, three random seeds and no real cloth. I have not timed the networks against the solver, so there is no claim that they are faster.",
        links: [
          { href: "https://github.com/Ryukijano/warpphysics-a100-ops", label: "Code and results" },
          { href: "https://github.com/Ryukijano/warpphysics-a100-ops/blob/main/isambard/RESULTS_2026-12-15_gh200_physics_check.md", label: "Solver check" },
        ],
        figures: [
          {
            kind: 'image',
            src: '/assets/media/warpphysics-rollout.webp',
            poster: '/assets/media/warpphysics-rollout-poster.webp',
            ground: '#0d1114', // its own, so that Home can give it the shape of the others
            width: 900,
            height: 352,
            alt: 'Three square cloths swing past a sphere side by side: the solver’s in blue, and two from networks, coloured by error. The networks’ cloths brighten from purple to yellow as the clip runs, and by the last frame both hang in a different shape from the solver’s.',
            caption: 'The same half second of cloth, three times: from the solver, and from the convolutional network after training one step ahead and four steps ahead. The brighter the colour, the further that frame’s step was from the one the solver would have taken.',
            scope: 'One test clip and one random seed. Its errors are well above the median.',
          },
          {
            kind: 'image',
            src: '/assets/media/warpphysics-drift.webp',
            width: 1146,
            height: 772,
            alt: 'A log-scale chart of the error of one step against frames into the rollout. From true states the network stays flat at about 0.4 mm. From its own states the error climbs from about 0.3 mm to between 26 and 44 mm at frame 32, lowest for the version trained four steps ahead.',
            caption: 'How far one step of the network is from one step of the solver. Started from the true cloth (dashed) it stays below half a millimetre. Started from its own last state (solid) it climbs all the way.',
            scope: 'The convolutional network only. Medians over 190 test clips, averaged over three seeds.',
          },
        ],
        tags: ["PyTorch", "XPBD", "Cloth simulation", "Transformer"],
      },
      { 
        title: "Dalton Mills VR Reconstruction",
        kind: 'research',
        desc: "A Keighley mill gutted by fire in 2022, rebuilt in virtual reality with a 3D model made from ten photographs, for the Science Museum Group’s Congruence Engine.",
        link: "https://digitaleducation.leeds.ac.uk/2025/01/08/reconstructing-dalton-mills-vr-and-ai-in-cultural-preservation/",
        links: [
          { href: "https://digitaleducation.leeds.ac.uk/2025/01/08/reconstructing-dalton-mills-vr-and-ai-in-cultural-preservation/", label: "Leeds case study" },
          { href: "https://zenodo.org/records/14770779", label: "Final report" },
          { href: "https://www.sciencemuseumgroup.org.uk/projects/the-congruence-engine", label: "Congruence Engine" },
          { href: "https://github.com/congruence-engine/Aesthetics-of-AI-Reconstruction", label: "Study repo" },
        ], 
        year: 2024,
        featured: true,
        featuredOrder: 5,
        role: 'Research assistant with HELIX, the XR lab at Leeds, as one of three students on the study. I built the pipeline that finds shape from very few photographs.',
        found: 'Ten photographs were enough for a mill you can move around in. They were not enough to say how accurate it is.',
        note: "The geometry is only as good as ten photographs can make it, and we had no laser scan from before the fire to check it against.",
        figure: drawing('mill'),
        tags: ["Unreal Engine", "MASt3R", "Spann3R", "Gaussian splatting"]
      },
      { 
        title: "AWS AI/ML Scholar",
        kind: 'learning',
        desc: "A PPO agent learning to hold a racing line in AWS DeepRacer. Top 15% of the 2022–23 scholarship league.",
        note: "The league runs in the AWS simulator, not on a physical car.",
        link: "https://www.linkedin.com/in/gyanateet-dutta-386215192/", 
        links: [{ href: "https://www.linkedin.com/in/gyanateet-dutta-386215192/", label: "LinkedIn" }],
        year: 2023,
        figure: drawing('racing-line'),
        tags: ["AWS DeepRacer", "PPO"]
      },
      { 
        title: "Physics-Informed Neural Networks",
        kind: 'learning',
        desc: "Teaching a network to respect an equation: Burgers’ equation and flow around airfoils, worked through from the open textbook Physics-based Deep Learning.",
        note: "Course work. The notebooks are by Nils Thuerey and colleagues; the repository holds my copies.",
        year: 2024,
        link: "https://github.com/Ryukijano/Physics-Based-DeepLearning",
        figure: drawing('burgers'),
        tags: ["TensorFlow", "PyTorch", "PhiFlow"]
      },
      {
        title: "B3tt3r: 3D Reconstruction",
        kind: 'prototype',
        desc: "A sketch of a model that gives MASt3R, which reads depth from a pair of photographs, a memory in the style of Spann3R.",
        note: "Unfinished. The memory module is written, and it has not been trained or tested.",
        year: 2024,
        link: "https://github.com/Ryukijano/B3tt3r",
        figure: drawing('stereo'),
        tags: ["MASt3R", "Spann3R", "PyTorch"]
      },
      {
        title: "Agentic structure-from-motion",
        role: 'The implementation. The idea is Gabriele Berton’s.',
        found: 'The trained agent solved 62% of 50 hard pairs. One matcher, run directly, solved 88%.',
        kind: 'research',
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
        tags: ["Qwen3.5-2B", "GRPO", "LoFTR", "MASt3R", "LightGlue", "COLMAP"]
      },
      {
        title: "BranchRT",
        kind: 'research',
        desc: "A world model imagines many futures from one past. BranchRT lets those futures share one copy of that past, and moves it with CUDA kernels raced against PyTorch’s own compiler.",
        link: "https://github.com/Ryukijano/branchrt",
        year: 2026,
        featured: true,
        featuredOrder: 5,
        role: 'My own project.',
        found: 'Fixing the Python made a step 2.3 times faster before I wrote a kernel. Against PyTorch’s compiler, the kernels had two small wins, a draw and a loss.',
        note: "Early research code. The kernels are checked and timed on their own, on three GPUs. The Rust runtime that shares the memory is tested without a GPU, and no real robot model has run on the two together yet.",
        links: [
          { href: "https://github.com/Ryukijano/branchrt", label: "Code" },
        ],
        figure: drawing('branches'),
        tags: ["CUDA", "Rust", "PyTorch", "KV cache", "World models"]
      },
      {
        title: "CUDA Blackwell Labs",
        kind: 'research',
        desc: "Twenty-two small labs on one DGX Spark, each built around a question and a number, from the memory system down to one FP4 instruction in raw PTX.",
        link: "https://github.com/Ryukijano/cuda-blackwell-labs",
        year: 2026,
        role: 'I wrote the labs and took every measurement. The largest matrix-multiply figures run on NVIDIA’s own libraries.',
        found: 'A copy runs at about 980 GB/s while the data fits in the L2 cache, and about 200 GB/s once it does not.',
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
          drawing('cache-cliff'),
        ],
        tags: ["DGX Spark", "CUDA 13", "PTX", "cuBLASLt", "CUTLASS"]
      },
      {
        title: "PCOS edge agent",
        kind: 'software',
        desc: "Sends each request to the smallest model that can answer it, across Chrome, Android, iOS and a Pixel Watch, with the cloud as a last resort.",
        link: "https://github.com/Ryukijano/pcos-edge-agent",
        year: 2026,
        role: "All of it is mine except the quantised models, which are Google’s.",
        note: "Tested by its own suite of 235 Python regression tests and by Playwright specs. There is no public CI run and no user study yet, and the quantised models are Google’s checkpoints, not mine.",
        links: [
          { href: "https://github.com/Ryukijano/pcos-edge-agent", label: "Code" },
          { href: "https://github.com/Ryukijano/pcos-edge-agent/releases/tag/v1.0.0", label: "Release 1.0.0" },
        ],
        figure: drawing('smallest-model'),
        tags: ["LiteRT-LM", "Gemini Nano", "Gemma 4", "FunctionGemma 270M"]
      },
      {
        title: "CUDA Kernel Development",
        kind: 'learning',
        desc: "My first two CUDA kernels, a convolution and a matrix transpose, and two small CUDA-Q circuits.",
        year: 2025,
        note: "Practice, not benchmarks. The measured work is in CUDA Blackwell Labs.",
        link: "https://github.com/Ryukijano/QuantumVice-M25-CUDAQuest",
        figure: drawing('warps'),
        tags: ["C++", "CUDA", "CUDA-Q"]
      }
    ]
  },
  ai: {
    id: 'ai',
    title: "AI & Robotics",
    desc: "Robot policies and world models, learning from surgical video, reconstruction from photographs, and earlier work in generative models and reinforcement learning.",
    projects: [
      {
        title: "Xraybot",
        kind: 'software',
        desc: "A tool for watching a robot policy decide: what it saw, what it did and how its network responded, step by step, where a success rate gives only the total.",
        link: "https://github.com/Ryukijano/xraybot",
        year: 2026,
        featured: true,
        featuredOrder: 1,
        role: 'I built it. The policies it runs are other people’s.',
        found: 'Two policies solved exactly as many tasks inside it as in their own evaluator: 10 of 10 and 7 of 10.',
        note: "An early research tool, and everything in it runs in simulation. The policies are other people’s: ACT and SmolVLA from LeRobot, Ora from Amazon FAR. It shows how strongly each module responds, not why.",
        links: [
          { href: "https://github.com/Ryukijano/xraybot", label: "Code" },
          { href: "https://huggingface.co/spaces/Ryukijano/xraybot", label: "Demo with Ora" },
        ],
        figures: [
          {
            kind: 'image',
            src: '/assets/media/xraybot-app.webp',
            width: 844,
            height: 574,
            // The scene and what the policy saw of it, for a column too narrow for the whole
            // page. Where the two may change places the words have to be true of both.
            phone: {
              src: '/assets/media/xraybot-app-phone.webp',
              width: 472,
              height: 560,
              alt: 'The Xraybot page during a cube transfer. Two simulated robot arms meet over a dark table with a red cube between them, and below is the overhead camera frame the policy saw.',
            },
            alt: 'The Xraybot page during a cube transfer. Two simulated robot arms meet over a dark table with a red cube between them; below is the overhead camera frame the policy saw, and on the right its 14 action values are plotted over 100 steps, marked “task solved”.',
            caption: 'ACT handing a cube from one arm to the other in the ALOHA simulator: the scene, the camera frame the policy was given, and the 100 actions it chose from it.',
            scope: 'The checkpoint and simulator are LeRobot’s.',
          },
          {
            kind: 'image',
            src: '/assets/media/xraybot-architecture.webp',
            width: 1116,
            height: 498,
            alt: 'A diagram of the Ora model folded into two rows of numbered layers: 27 identical vision blocks, and 32 language layers in eight groups of three recurrent layers and one attention layer. The later layers are shaded darkest.',
            caption: 'Ora’s 792 modules, folded: 27 vision blocks, then eight groups of three recurrent layers and one of attention. Deeper colour is a stronger response on this step.',
            scope: 'One step, log scale, each module relative to its neighbours. Ora is Amazon FAR’s model.',
          },
        ],
        tags: ["PyTorch", "LeRobot", "MuJoCo", "Isaac Sim"],
      },
      { 
        title: "AIMS: Surgical Phase Detection",
        kind: 'paper',
        desc: "Naming the phase of an endoscopic operation from its video, with a model that learns from unlabelled recordings first. My first-author paper at ISBI 2026.",
        link: 'https://doi.org/10.1109/isbi61048.2026.11515812', 
        year: 2026,
        featured: true,
        featuredOrder: 3,
        role: 'First author. I trained both halves of the model, as a research intern with the AIMS group at Leeds.',
        found: '89.5% accuracy on patient video of one procedure, as the paper reports, with about fourteen times fewer parameters than models such as V-JEPA 2.',
        note: "Accuracies on the paper’s own patient and porcine datasets, for one procedure. They say nothing yet about an operating theatre.",
        links: [
          { href: 'https://doi.org/10.1109/isbi61048.2026.11515812', label: 'Paper' },
        ],
        figures: [
          drawing('phases'),
          {
            kind: 'image',
            src: '/assets/media/esd-comparison.webp',
            poster: '/assets/media/esd-comparison-poster.webp',
            width: 640,
            height: 481,
            alt: 'One endoscopic frame in four rows, each beside three heat maps: patch norm, similarity to the centre, and change since the frame before.',
            caption: 'Frames from one dissection. Each row is a different set of features for the same frame: how strongly each patch responds, how alike it is to the centre, and how much it has changed since the frame before.',
            scope: 'Selected frames from one sequence. A diagnostic, not a measure of accuracy.',
          },
        ],
        tags: ["DINOv2", "PyTorch", "self-supervised learning", "Jetson AGX Orin"]
      },
      {
        title: "GOT-JEPA surgical tool tracking",
        kind: 'research',
        desc: "Keeping hold of each surgical tool while the camera moves: a frozen DINOv2 encoder and one small predictor per track, on CholecTrack20.",
        link: "https://github.com/Ryukijano/Gyanateet_tracking",
        year: 2026,
        role: "My own project. The DINOv2 encoder it builds on is somebody else’s, and stays frozen.",
        note: "Code only so far. There is no tracking clip or benchmark score to show yet.",
        figure: drawing('tool-tracks'),
        tags: ["DINOv2", "DETR", "CholecTrack20"]
      },
      {
        title: "MVA Rare Disease Hackathon 2026",
        kind: 'hackathon',
        desc: "Finding the gene variants behind one child’s rare disease, from a whole genome. My answer got a full score, and so did 223 other teams.",
        link: "https://huggingface.co/spaces/SageBio/rare-disease-real-kid-mva-hackathon-2026",
        year: 2026,
        featured: true,
        featuredOrder: 7,
        role: "Entrant, Track 1",
        note: "A full score means my answer matched the organisers’. It is not a diagnosis, and I have left out the gene and the variants because the genome was shared under controlled access.",
        links: [
          { href: "https://huggingface.co/spaces/SageBio/rare-disease-real-kid-mva-hackathon-2026", label: "Hackathon" },
          { href: "https://huggingface.co/spaces/SageBio/rare-disease-real-kid-mva-hackathon-2026/discussions/37", label: "Results" },
        ],
        figure: drawing('uneven-split'),
        tags: ["Ensembl VEP 116", "AlphaMissense", "SpliceAI"]
      },
      {
        title: "Causal-JEPA reproduction",
        kind: 'reproduction',
        desc: "An independent re-run of a world-model paper, claim by claim, logged in the open. The theory held; the gains the paper reports did not appear on my setup.",
        link: "https://huggingface.co/spaces/Ryukijano/repro-causal-jepa-learning-world-models-through-object-level-latent-masking",
        year: 2026,
        role: 'An independent reproduction. I re-ran four of the paper’s claims and logged every run. The paper and its checkpoint are the authors’.',
        note: "Not reproducing is not the same as being wrong. My encoder checkpoint, rollouts and settings may differ from the authors’, and the two planners ran in different codebases. It is their paper, and the checkpoints I host are copies of theirs.",
        figure: drawing('hidden-object'),
        links: [
          { href: "https://huggingface.co/spaces/Ryukijano/repro-causal-jepa-learning-world-models-through-object-level-latent-masking", label: "Logbook" },
          { href: "https://huggingface.co/blog/Ryukijano/causal-jepa-icml2026-agent-repro", label: "My article" },
          { href: "https://arxiv.org/abs/2602.11389", label: "Paper" },
          { href: "https://huggingface.co/Ryukijano/cjepa-pusht-videosaur-planning", label: "Checkpoints (copies)" },
        ],
        tags: ["C-JEPA", "CLEVRER", "Push-T"]
      },
      { 
        title: "Gemma-Le: VLA Policy",
        kind: 'research',
        desc: "A compact robot policy built from open parts: SigLIP sees, Gemma 3 reads the instruction, and a diffusion transformer chooses the motion.",
        note: "Simulation only, with no success rate published yet.",
        year: 2025,
        link: "https://huggingface.co/Ryukijano/gemma-groot", 
        figure: drawing('noise-to-motion'),
        tags: ["LeRobot", "SigLIP", "Gemma 3 4B", "ScaleDP", "LoRA"]
      },
      { 
        title: "MSc Thesis: Surgical Video Prediction",
        kind: 'research',
        desc: "A model that watches part of a robot-surgery exercise and predicts the frames that come next, at 22 a second.",
        link: "https://github.com/Ryukijano/vae-surgical-prediction", 
        year: 2024,
        featured: true,
        featuredOrder: 4,
        role: 'MSc student, University of Leeds',
        note: "My own measurements, on the JIGSAWS test set. How far the predictions drift over longer clips, and whether they would help anyone in theatre, are outside the study. The code is public; the thesis itself is not deposited.",
        figure: drawing('next-frames'),
        tags: ["VAE", "Transformer", "JIGSAWS"]
      },
      { 
        title: "JAX Diffusers Sprint",
        kind: 'hackathon',
        desc: "Three weeks, borrowed TPUs and one ControlNet: a team entry to the 2023 JAX Diffusers sprint from Hugging Face and Google.",
        link: "https://github.com/Ryukijano/CatCon-Controlnet-WD-1-5-b2", 
        year: 2023,
        featured: true,
        featuredOrder: 6,
        role: "Entrant, with Cognomen",
        note: "I recorded an eighth-place finish. The sprint’s leaderboard ranks demos by likes and has moved since, so it cannot confirm that. The model was not scored with FID.",
        figure: drawing('same-hand'),
        tags: ["JAX", "ControlNet", "TPU v4"]
      },
      {
        title: "Multiview diffusion 3D",
        kind: 'learning',
        desc: "One prompt in, four views of the same object out. My copy of a demo from Hugging Face’s course on machine learning for 3D.",
        note: "The app is Dylan Ebert’s, written for the course. The drawing above shows the idea, not the demo’s output.",
        link: "https://huggingface.co/spaces/Ryukijano/Multiview_diffusion_3d",
        year: 2024,
        links: [
          { href: "https://huggingface.co/spaces/Ryukijano/Multiview_diffusion_3d", label: "Demo (offline)" },
        ],
        figure: drawing('four-views'),
        tags: ["PyTorch", "Gradio"]
      },
      {
        title: "Pothole Detection (arXiv)",
        kind: 'preprint',
        desc: "Sharpen a cheap dashcam’s picture first, then look for potholes. 94.7% precision and 82.6% recall with ESRGAN and YOLOv7.",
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
        tags: ["YOLOv7-tiny", "ESRGAN", "PNW dashcam set"]
      },
      {
        title: "Hopfield Networks & TSP",
        kind: 'preprint',
        desc: "My first preprint: asking a Hopfield network, with and without simulated annealing, to solve the travelling salesman problem.",
        note: "Student experiments on a few chosen instances, in an unreviewed preprint.",
        link: "https://arxiv.org/abs/2202.13746",
        year: 2022,
        figure: drawing('hopfield-tour'),
        tags: ["Hopfield network", "simulated annealing"]
      },
      {
        title: "LGM: 3D Model Generation",
        kind: 'learning',
        desc: "From one photograph to a Gaussian splat you can orbit, with the open LGM model. A course exercise.",
        note: "The model belongs to its authors and the pipeline to the course; I ran it and hosted it.",
        year: 2025,
        link: "https://huggingface.co/Ryukijano/LGM",
        figure: drawing('splats'),
        tags: ["LGM", "Gaussian splatting"]
      },
      {
        title: "Deep RL & Hugging Face",
        kind: 'learning',
        desc: "Agents for Doom, Lunar Lander, a walking ant and a two-a-side football match, from Hugging Face’s deep reinforcement learning course.",
        note: "Course exercises with established algorithms.",
        year: 2023,
        link: "https://github.com/Ryukijano/Deep-Reinforcement-Learning-and-Hugging-Face",
        links: [
          { href: "https://github.com/Ryukijano/Deep-Reinforcement-Learning-and-Hugging-Face", label: "Code" },
          { href: "https://huggingface.co/spaces/Ryukijano/ML-Agents-SoccerTwos", label: "Football demo" },
        ],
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
            scope: 'One recorded rollout from a course exercise.',
          },
        ],
        tags: ["DQN", "REINFORCE", "A2C", "PPO", "ViZDoom", "PyBullet", "Unity ML-Agents"]
      },
    ]
  },
  quantum: {
    id: 'quantum',
    title: "Quantum Computing",
    desc: "Circuits for chemistry, error correction and optimisation, a simulator written from scratch in Rust, and hackathon work with Quantum Buddies.",
    projects: [
      {
        title: "H-cGQE: Conditional GQE",
        kind: 'research',
        desc: "A Transformer that reads a molecule’s Hamiltonian and writes a quantum circuit for it. Built with Quantum Buddies for the 2026 Global Industry Challenge.",
        link: "https://github.com/Quantum-Buddies/Conditional_GQE",
        links: [
          { href: "https://github.com/Quantum-Buddies/Conditional_GQE", label: "Code" },
          { href: "https://huggingface.co/Ryukijano/h-cgqe-gic2026", label: "Models" },
        ],
        year: 2026,
        featured: true,
        featuredOrder: 6,
        role: 'Team member, Quantum Buddies',
        found: 'It finds the right circuit for hydrogen. On larger molecules it does not reliably beat the state it starts from.',
        note: "The 0.15 mHa quoted elsewhere is H₂ at its usual bond length. On larger molecules the model’s circuits, in simulation, do not yet reliably beat the Hartree–Fock state they start from, and how it does on molecules it has never seen is still open.",
        figure: drawing('molecule-to-circuit'),
        tags: ["CUDA-Q", "qBraid", "DAPO", "QD-GRPO"],
      },
      {
        title: "QuantumForge",
        kind: 'software',
        desc: "A quantum-circuit simulator written from scratch in Rust. It takes circuits written for Qiskit, and two small quantum-chemistry solvers sit on top.",
        link: "https://github.com/Ryukijano/quantumforge",
        year: 2026,
        role: 'I wrote it.',
        found: 'On one machine it is faster than Qiskit Aer up to 18 qubits, and slower from 19.',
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
            caption: 'Time to run one circuit at 4 to 26 qubits, on a naive NumPy simulator (blue, stopped at 16), Qiskit Aer (orange) and QuantumForge (green, labelled qhybrid in the chart). Lower is faster, and each step up the scale is ten times slower.',
            scope: 'Chart from Ryukijano/quantumforge, one run of the stress test on a local CPU.',
          },
          drawing('crossover'),
        ],
        tags: ["Rust", "PyO3", "rayon"]
      },
      {
        title: "iQuHACK 2026 NVIDIA LABS",
        kind: 'hackathon',
        desc: "Guiding Team Cubits through a hard sequence-search problem from NVIDIA at MIT’s iQuHACK 2026, with a quantum circuit giving a classical search its head start.",
        link: "https://github.com/Ryukijano/2026-NVIDIA",
        year: 2026,
        role: "Guide, Team Cubits",
        note: "My role was guiding the team. I am not claiming a prize or a placing.",
        links: [
          { href: "https://github.com/Ryukijano/2026-NVIDIA", label: "Code" },
          { href: "https://iquhack.mit.edu/", label: "iQuHACK" },
        ],
        figure: drawing('labs'),
        tags: ["CUDA-Q", "tabu search"]
      },
      {
        title: "Quantum Buddies",
        kind: 'group',
        desc: "The team behind most of my quantum work: Sid Iliyasu, Dat Chi Le and me, since 2025.",
        note: "Three people, independent of any lab.",
        link: "https://quantum-buddies.github.io",
        links: [{ href: "https://quantum-buddies.github.io", label: "Website" }],
        year: 2025,
        figure: drawing('three-names'),
      },
      { 
        title: "Bradford Quantum Hackathon 2025",
        kind: 'hackathon',
        desc: "Can a quantum Transformer tell a promoter from ordinary DNA? Quixer and lambeq pointed at a genomics problem, and a careful account of why the classifier did not learn.",
        link: "https://quantumbradford2025.com/",
        links: [
          { href: "https://quantumbradford2025.com/", label: "Hackathon" },
          { href: "https://github.com/Quantum-Buddies/bradford_hackathon_gene_sequencing", label: "Code" },
          { href: "https://arxiv.org/abs/2406.04305", label: "Quixer paper" },
        ],
        year: 2025,
        featured: true,
        featuredOrder: 1,
        role: 'Competitor, Quantum Buddies. I wrote the lambeq encoder, the preprocessing and the Quixer training pipeline.',
        found: 'The model scored 52.2% on its test set, where guessing gives 50%, and 99.99% on the data it was trained on. A logistic regression on the whole sequence reached 61.5%.',
        note: "The sequences were generated at random with promoter motifs injected, not taken from a genome, and the labels followed those motifs. The placing was for the entry as a whole and does not mean the classifier works.",
        figure: drawing('promoter'),
        tags: ["lambeq", "Quixer", "torchquantum"]
      },
      { 
        title: "YQuantum 2025 (Yale)",
        kind: 'hackathon',
        desc: "A general version of Shor’s algorithm, written with Alisa Petrusinskaia. First prize among the virtual participants in its challenge at YQuantum 2025.",
        link: "https://github.com/Ryukijano/Quantum-bits-YQuantum-2025", 
        year: 2025,
        featured: true,
        featuredOrder: 2,
        role: 'Competitor, team Quantum Bits',
        note: "The prize is as our repository records it. The event’s pages do not name its virtual winners.",
        figure: drawing('period'),
        tags: ["Quantum Rings"]
      },
      { 
        title: "NQCC UK Quantum Hackathon",
        kind: 'hackathon',
        desc: "How strongly does hydrogen hold on to nickel? Three days on a Rolls-Royce problem, with two quantum algorithms, at the 2025 UK Quantum Hackathon.",
        link: "https://github.com/Ryukijano/Team_15_NQCC_UK_Quantum_Hackathon_2025_new", 
        year: 2025,
        featured: true,
        featuredOrder: 8,
        role: 'Competitor, Rolls-Royce challenge',
        note: "Hackathon work on a four-qubit model, as one of the teams on the Rolls-Royce challenge.",
        figure: drawing('samples-to-levels'),
        tags: ["VQE", "SQD"]
      },
      { 
        title: "City of London Quantum Hackathon",
        kind: 'hackathon',
        desc: "Imagining what a market might do next with a quantum walk. Quantum Buddies was one of four finalists at the Lord Mayor’s hackathon in 2025.",
        note: "A hackathon prototype, run in simulation.",
        link: "https://news.cityoflondon.gov.uk/quantum-meets-finance-hackathon-sparks-next-generation-solutions-in-the-city/", 
        links: [{ href: "https://news.cityoflondon.gov.uk/quantum-meets-finance-hackathon-sparks-next-generation-solutions-in-the-city/", label: "City of London report" }],
        year: 2025,
        figure: drawing('quantum-walk'),
        tags: ["Quantum circuit Born machine", "quantum-walk MCMC"]
      },
      {
        title: "Quantum Continuous Thought Machines",
        kind: 'prototype',
        desc: "A quantum circuit placed inside Sakana AI’s Continuous Thought Machine, a network that thinks in steps before it answers.",
        year: 2025,
        note: "An early prototype, with no benchmark yet.",
        link: "https://github.com/Ryukijano/quantum-continuous-thought-machines",
        figure: drawing('state-loop'),
      },
      {
        title: "Quantum Error Correction",
        kind: 'software',
        desc: "Syndrome-Net: build an error-correcting code, run its noise through Stim, and set the decoders that have to clean up after it against each other.",
        note: "Simulator work with established codes. I have not published a trained decoder or a benchmark from it.",
        link: "https://github.com/Ryukijano/syndrome-net",
        year: 2026,
        role: "I wrote the harness. The codes and the decoders inside it are the established ones.",
        links: [
          { href: "https://github.com/Ryukijano/syndrome-net", label: "Syndrome-Net" },
          { href: "https://github.com/Ryukijano/quantum-error-correction", label: "Earlier experiments" },
        ],
        figure: drawing('surface-code'),
        tags: ["Stim", "PyMatching", "Gymnasium", "Qiskit"]
      },
      {
        title: "Qiskit on Qubit",
        kind: 'learning',
        desc: "The notebooks I still open when I want a circuit in front of me: textbook algorithms, variational methods and a little quantum machine learning.",
        note: "Personal study notes and tutorials.",
        year: 2022,
        link: "https://github.com/Ryukijano/Qiskit_on_Qubit",
        figure: drawing('grover'),
        tags: ["Qiskit"]
      },
    ]
  }
};

export const CV_URL = '/resume/Gyanateet_Dutta_Resume_updated.pdf';

/** What sort of thing a project is, so that an exercise is never taken for a paper. */
export const KINDS = {
  paper: 'Peer-reviewed paper',
  preprint: 'Preprint',
  research: 'Research project',
  software: 'Software',
  reproduction: 'Reproduction',
  prototype: 'Prototype',
  hackathon: 'Hackathon',
  learning: 'Learning exercise',
  group: 'Group',
};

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
  warpphysics: ['ai'],
  xraybot: ['graphics'],
  branchrt: ['ai'],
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
