import { drawing } from './drawings.js';

// --- Content Data ---
export const DATA = {
  graphics: {
    id: 'graphics',
    title: "Graphics & Systems",
    desc: "Simulated cloth, 3D reconstruction and GPU code, including twenty-two CUDA labs, a burnt mill rebuilt in VR and software for running models on a phone.",
    projects: [
      {
        title: "WarpPhysics",
        kind: 'research',
        desc: "Neural networks trained to simulate cloth one frame at a time, and a check against the original solver that shows where their error builds up.",
        link: "https://github.com/Ryukijano/warpphysics-a100-ops",
        year: 2026,
        featured: true,
        featuredOrder: 4,
        role: 'My own study: the solver, the networks and the checks.',
        found: 'After one frame the best networks are about 1 mm out. After 32 frames they’re about 80 mm out, because each step starts from the last one’s mistakes.',
        note: "One simulator, three random seeds and no real cloth.",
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
        desc: "A mill in Keighley, gutted by fire in 2022 and rebuilt in virtual reality with a 3D model made from ten photographs. Made for the Science Museum Group’s Congruence Engine.",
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
        role: 'Research assistant with HELIX, the XR lab at Leeds, as one of three students on the study. I built the pipeline that gets 3D shape from very few photographs.',
        found: 'A VR mill you can move around in, with a 3D model made from ten photographs. There was no earlier scan to measure its accuracy against.',
        note: "The shape is a best guess from ten photographs. It isn’t a survey.",
        figure: drawing('mill'),
        tags: ["Unreal Engine", "MASt3R", "Spann3R", "Gaussian splatting"]
      },
      { 
        title: "AWS AI/ML Scholar",
        kind: 'learning',
        desc: "Reward functions I wrote for PPO agents driving a simulated racing car in AWS DeepRacer. I finished in the top 15% of the 2022–23 scholarship league.",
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
        desc: "Networks trained to obey an equation. I worked through Burgers’ equation and flow around airfoils from the open textbook Physics-based Deep Learning.",
        note: "Course work. The notebooks are by Nils Thuerey and colleagues; the repository holds my copies.",
        year: 2024,
        link: "https://github.com/Ryukijano/Physics-Based-DeepLearning",
        figure: drawing('burgers'),
        tags: ["TensorFlow", "PyTorch", "PhiFlow"]
      },
      {
        title: "B3tt3r: 3D Reconstruction",
        kind: 'prototype',
        desc: "An attempt to give MASt3R, which gets 3D shape from a pair of photographs, a memory like the one in Spann3R.",
        year: 2024,
        link: "https://github.com/Ryukijano/B3tt3r",
        figure: drawing('stereo'),
        tags: ["MASt3R", "Spann3R", "PyTorch"]
      },
      {
        title: "Agentic structure-from-motion",
        role: 'The implementation. The idea is Gabriele Berton’s.',
        found: 'The trained agent solved 62% of 50 hard pairs. LoFTR, a matcher run directly, solved 88%.',
        kind: 'research',
        desc: "A small model trained to choose the right matching tool for each hard pair of photographs. So far it loses to just running LoFTR, 62% to 88%.",
        note: "The comparison is on 50 hard validation pairs, training stopped early, and I haven’t run a held-out evaluation.",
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
        desc: "A robot that plans by imagining many futures starts them all from the same past. This is my attempt to let them share one copy of it, with CUDA kernels raced against PyTorch’s own compiler.",
        link: "https://github.com/Ryukijano/branchrt",
        year: 2026,
        featured: true,
        featuredOrder: 5,
        role: 'My own project.',
        found: 'On a synthetic rollout, fixing the Python made each step 2.3 times faster before I wrote a kernel. Against PyTorch’s compiler, my kernels had two small wins, a draw and a loss.',
        note: "Early research code. The kernels are checked and timed on their own, on three GPUs, and no real robot model has run on it yet.",
        links: [
          { href: "https://github.com/Ryukijano/branchrt", label: "Code" },
        ],
        figure: drawing('branches'),
        tags: ["CUDA", "Rust", "PyTorch", "KV cache", "World models"]
      },
      {
        title: "CUDA Blackwell Labs",
        kind: 'research',
        desc: "Twenty-two small CUDA projects on one DGX Spark, from measuring memory bandwidth down to a single FP4 instruction in raw PTX.",
        link: "https://github.com/Ryukijano/cuda-blackwell-labs",
        year: 2026,
        role: 'I wrote the labs and took every measurement. The largest matrix-multiply figures come from NVIDIA’s own libraries.',
        found: 'On a DGX Spark, copying an array runs at about 980 GB/s while it fits in the L2 cache, and at about 200 GB/s once it doesn’t.',
        note: "Every number is my own microbenchmark, on one DGX Spark with CUDA 13, and most are single runs.",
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
        desc: "An assistant that sends each request to the smallest model that can answer it, on Chrome, Android, iOS and a Pixel Watch. It tries the cloud last.",
        link: "https://github.com/Ryukijano/pcos-edge-agent",
        year: 2026,
        role: "All of it is mine except the quantised models, which are Google’s.",
        note: "It’s tested by 235 Python regression tests and by Playwright specs. There’s no public CI run and no user study yet.",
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
        desc: "My first two CUDA kernels, a convolution and a matrix transpose, plus two small CUDA-Q circuits.",
        year: 2025,
        note: "This was practice, and I didn’t benchmark it.",
        link: "https://github.com/Ryukijano/QuantumVice-M25-CUDAQuest",
        figure: drawing('warps'),
        tags: ["C++", "CUDA", "CUDA-Q"]
      }
    ]
  },
  ai: {
    id: 'ai',
    title: "AI & Robotics",
    desc: "Robot policies, world models, surgical video and 3D reconstruction from photographs, plus earlier work on generative models and reinforcement learning.",
    projects: [
      {
        title: "Xraybot",
        kind: 'software',
        desc: "An open-source tool for looking inside a robot policy while it runs in a simulator. It records the camera frames, the actions and the network’s activity at every step.",
        link: "https://github.com/Ryukijano/xraybot",
        year: 2026,
        featured: true,
        featuredOrder: 1,
        role: 'I built it. The policies it runs are other people’s.',
        found: 'SmolVLA solved 10 of 10 tasks and ACT 7 of 10, the same counts inside Xraybot as in LeRobot’s own evaluator.',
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
            scope: 'One step, log scale, each module relative to its neighbours.',
          },
        ],
        tags: ["PyTorch", "LeRobot", "MuJoCo", "Isaac Sim"],
      },
      { 
        title: "AIMS: Surgical Phase Detection",
        kind: 'paper',
        desc: "My first-author paper at ISBI 2026: a model that watches an endoscopic operation and names the phase it’s in. It learns from unlabelled recordings first, then from labels.",
        link: 'https://doi.org/10.1109/isbi61048.2026.11515812', 
        year: 2026,
        featured: true,
        featuredOrder: 3,
        role: 'First author. I trained both parts of the model, the image encoder and the temporal model on top of it, as a research intern with the AIMS group at Leeds.',
        found: '89.5% accuracy on patient video of one procedure, as the paper reports, with about fourteen times fewer parameters than models such as V-JEPA 2.',
        note: "These accuracies are for one procedure, on the paper’s own patient and porcine datasets. The model hasn’t been tried in an operating theatre.",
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
            caption: 'Frames from one dissection. Each row is a different set of features for the same frame. Its three maps show how strongly each patch responds, how alike it is to the centre, and how much it has changed since the frame before.',
            scope: 'Selected frames from one sequence. A diagnostic, not a measure of accuracy.',
          },
        ],
        tags: ["DINOv2", "PyTorch", "self-supervised learning", "Jetson AGX Orin"]
      },
      {
        title: "GOT-JEPA surgical tool tracking",
        kind: 'research',
        desc: "A tracker for surgical tools that leave the camera’s view and come back. It uses a frozen DINOv2 encoder and one small predictor per tool, on CholecTrack20.",
        link: "https://github.com/Ryukijano/Gyanateet_tracking",
        year: 2026,
        role: "My own project, built on a frozen DINOv2 encoder that isn’t mine.",
        note: "There’s only code so far. I don’t have a tracking clip or a benchmark score to show yet.",
        figure: drawing('tool-tracks'),
        tags: ["DINOv2", "DETR", "CholecTrack20"]
      },
      {
        title: "MVA Rare Disease Hackathon 2026",
        kind: 'hackathon',
        desc: "Finding the gene variants behind one child’s rare disease, starting from a whole genome. My answer got a full score, and so did 223 other teams.",
        link: "https://huggingface.co/spaces/SageBio/rare-disease-real-kid-mva-hackathon-2026",
        year: 2026,
        featured: true,
        featuredOrder: 7,
        role: "Entrant, Track 1",
        note: "A full score means my answer matched the organisers’. It isn’t a diagnosis. I’ve left out the gene and the variants because the genome was shared under controlled access.",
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
        desc: "I re-ran four of a world-model paper’s claims and logged every run in public. The theorem held up on synthetic data. The gains the paper reports didn’t show up on my setup.",
        link: "https://huggingface.co/spaces/Ryukijano/repro-causal-jepa-learning-world-models-through-object-level-latent-masking",
        year: 2026,
        role: 'The runs and the logbook. The paper and its checkpoint are the authors’.',
        note: "This doesn’t mean the paper is wrong. My encoder checkpoint, rollouts and settings may differ from the authors’, and the two planners ran in different codebases. The checkpoints I host are copies of theirs.",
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
        desc: "A compact robot policy built from open models. SigLIP handles the camera, Gemma 3 reads the instruction and a diffusion transformer produces the motion.",
        note: "It has only run in simulation, and I haven’t published a success rate yet.",
        year: 2025,
        link: "https://huggingface.co/Ryukijano/gemma-groot", 
        figure: drawing('noise-to-motion'),
        tags: ["LeRobot", "SigLIP", "Gemma 3 4B", "ScaleDP", "LoRA"]
      },
      { 
        title: "MSc Thesis: Surgical Video Prediction",
        kind: 'research',
        desc: "A model that watches part of a robot-surgery exercise and predicts the next frames, at 22 frames a second.",
        link: "https://github.com/Ryukijano/vae-surgical-prediction", 
        year: 2024,
        featured: true,
        featuredOrder: 4,
        role: 'MSc student, University of Leeds',
        note: "These are my own measurements on the JIGSAWS test set. I didn’t study how far the predictions drift over longer clips, or whether they’d help anyone in theatre. The code is public, but the thesis isn’t deposited anywhere.",
        figure: drawing('next-frames'),
        tags: ["VAE", "Transformer", "JIGSAWS"]
      },
      { 
        title: "JAX Diffusers Sprint",
        kind: 'hackathon',
        desc: "A ControlNet that steers new images towards the style of a reference. A teammate and I had three weeks and borrowed TPUs to make it, for the 2023 JAX Diffusers sprint from Hugging Face and Google.",
        link: "https://github.com/Ryukijano/CatCon-Controlnet-WD-1-5-b2", 
        year: 2023,
        featured: true,
        featuredOrder: 6,
        role: "Entrant, with Cognomen",
        note: "I recorded an eighth-place finish. The sprint’s leaderboard ranks demos by likes and has moved since, so it can’t confirm that. We didn’t score the model with FID.",
        figure: drawing('same-hand'),
        tags: ["JAX", "ControlNet", "TPU v4"]
      },
      {
        title: "Multiview diffusion 3D",
        kind: 'learning',
        desc: "Turns one prompt into four views of the same object. It’s my copy of a demo from Hugging Face’s course on machine learning for 3D.",
        note: "Dylan Ebert wrote the app for the course.",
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
        desc: "A preprint on finding potholes in cheap dashcam video by sharpening each frame first. 94.7% precision and 82.6% recall with ESRGAN and YOLOv7.",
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
        desc: "My first preprint, on solving the travelling salesman problem with a Hopfield network, with and without simulated annealing.",
        note: "These were student experiments on a few chosen instances, and the preprint wasn’t reviewed.",
        link: "https://arxiv.org/abs/2202.13746",
        year: 2022,
        figure: drawing('hopfield-tour'),
        tags: ["Hopfield network", "simulated annealing"]
      },
      {
        title: "LGM: 3D Model Generation",
        kind: 'learning',
        desc: "A course exercise that turns one photograph into a 3D Gaussian splat you can orbit, using the open LGM model.",
        note: "The model is its authors’ and the pipeline is the course’s. I ran it and hosted it.",
        year: 2025,
        link: "https://huggingface.co/Ryukijano/LGM",
        figure: drawing('splats'),
        tags: ["LGM", "Gaussian splatting"]
      },
      {
        title: "Deep RL & Hugging Face",
        kind: 'learning',
        desc: "Agents I trained on Doom, Lunar Lander, a walking ant and two-a-side football, for Hugging Face’s deep reinforcement learning course.",
        note: "These are course exercises with established algorithms.",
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
        found: 'It finds the right circuit for hydrogen. On larger molecules it doesn’t reliably beat the state it starts from yet.',
        note: "The energies in both tables, including the 0.15 mHa for H₂ at its usual bond length, are from simulation.",
        figure: drawing('molecule-to-circuit'),
        tags: ["CUDA-Q", "qBraid", "DAPO", "QD-GRPO"],
      },
      {
        title: "QuantumForge",
        kind: 'software',
        desc: "A quantum-circuit simulator I wrote from scratch in Rust. It runs circuits written for Qiskit, and comes with two small quantum-chemistry solvers.",
        link: "https://github.com/Ryukijano/quantumforge",
        year: 2026,
        role: 'I wrote it.',
        found: 'On my machine QuantumForge is faster than Qiskit Aer up to 18 qubits, and slower from 19.',
        note: "Single runs of one family of circuits, on one CPU. H₂ is the smallest molecule there is, so the energies check that the simulator is right and don’t say how it scales.",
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
        desc: "I guided Team Cubits through NVIDIA’s challenge at MIT’s iQuHACK 2026, a hard sequence-search problem where a quantum circuit gives a classical search its starting points.",
        link: "https://github.com/Ryukijano/2026-NVIDIA",
        year: 2026,
        role: "Guide, Team Cubits",
        note: "I was the guide. The entry is the team’s.",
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
        note: "It’s three of us, independent of any lab.",
        link: "https://quantum-buddies.github.io",
        links: [{ href: "https://quantum-buddies.github.io", label: "Website" }],
        year: 2025,
        figure: drawing('three-names'),
      },
      { 
        title: "Bradford Quantum Hackathon 2025",
        kind: 'hackathon',
        desc: "We used two quantum language tools, Quixer and lambeq, to look for gene promoters in DNA. The pipeline ran end to end, but the classifier barely learnt, partly because it could only read the start of each sequence.",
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
        found: 'The quantum Transformer scored 52.2% on its test set, where guessing gives 50%, and 99.99% on the data it was trained on. A logistic regression on the whole sequence reached 61.5%.',
        note: "The sequences were generated at random with promoter motifs injected. They weren’t taken from a genome, and the labels followed those motifs. The placing was for the entry as a whole and doesn’t mean the classifier works.",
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
        note: "The event’s own pages don’t name its virtual winners.",
        figure: drawing('period'),
        tags: ["Quantum Rings"]
      },
      { 
        title: "NQCC UK Quantum Hackathon",
        kind: 'hackathon',
        desc: "Three days on a Rolls-Royce problem at the 2025 UK Quantum Hackathon: working out how strongly hydrogen sticks to nickel, with two quantum algorithms.",
        link: "https://github.com/Ryukijano/Team_15_NQCC_UK_Quantum_Hackathon_2025_new", 
        year: 2025,
        featured: true,
        featuredOrder: 8,
        role: 'Competitor, Rolls-Royce challenge',
        note: "This was hackathon work on a four-qubit model. Other teams took on the same challenge.",
        figure: drawing('samples-to-levels'),
        tags: ["VQE", "SQD"]
      },
      { 
        title: "City of London Quantum Hackathon",
        kind: 'hackathon',
        desc: "Simulating what a market might do next with a quantum walk. Quantum Buddies was one of four finalists at the Lord Mayor’s hackathon in 2025.",
        note: "This was a hackathon prototype, run in simulation.",
        link: "https://news.cityoflondon.gov.uk/quantum-meets-finance-hackathon-sparks-next-generation-solutions-in-the-city/", 
        links: [{ href: "https://news.cityoflondon.gov.uk/quantum-meets-finance-hackathon-sparks-next-generation-solutions-in-the-city/", label: "City of London report" }],
        year: 2025,
        figure: drawing('quantum-walk'),
        tags: ["Quantum circuit Born machine", "quantum-walk MCMC"]
      },
      {
        title: "Quantum Continuous Thought Machines",
        kind: 'prototype',
        desc: "Small quantum circuits placed inside Sakana AI’s Continuous Thought Machine, a network that takes several steps before it answers.",
        year: 2025,
        note: "It’s an early prototype, and I haven’t benchmarked it yet.",
        link: "https://github.com/Ryukijano/quantum-continuous-thought-machines",
        figure: drawing('state-loop'),
      },
      {
        title: "Quantum Error Correction",
        kind: 'software',
        desc: "Syndrome-Net, a workbench where you build an error-correcting code, simulate its noise in Stim and compare the decoders that have to fix it.",
        note: "It’s all simulated, with established codes. I haven’t published a trained decoder or a benchmark from it.",
        link: "https://github.com/Ryukijano/syndrome-net",
        year: 2026,
        role: "I wrote the workbench. The codes and decoders in it are established ones.",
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
        desc: "My Qiskit notebooks on the textbook algorithms, variational methods and a little quantum machine learning.",
        note: "These are personal study notes and tutorials.",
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
