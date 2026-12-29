[Dalton Mills](https://en.wikipedia.org/wiki/Dalton_Mills) in Keighley, West Yorkshire, was built as a worsted mill in 1869, and is said to have employed more than two thousand people. In March 2022 a fire destroyed the interior and the roof. The walls stood, but the rooms where the work had been done were gone.

The question for us was how much of such a place you can bring back when you can no longer go in and measure it, and what you owe the people who will stand inside the result. The reconstruction was made for the Congruence Engine, a Science Museum Group research project on connecting industrial collections, and built at HELIX, the University of Leeds XR lab.

## Ten photographs

The established way to copy a building is to visit it. You scan it with a laser, or you take hundreds of overlapping photographs and let photogrammetry find the same points in many of them. Each point seen from several places can be fixed in space.

We had no laser scan from before the fire, and the 3D model had to come from [ten photo stills](https://digitaleducation.leeds.ac.uk/2025/01/08/reconstructing-dalton-mills-vr-and-ai-in-cultural-preservation/). Other material existed, and the study drew on it: drone footage, photographs found online, and an old sales catalogue from Hattersley's, the Keighley loom makers. None of it was a survey.

<!-- figure 1 -->

With ten views, ordinary photogrammetry has little to hold on to. Neighbouring pictures share too few points, some surfaces appear once, and some never appear.

A photograph fixes the direction of a point and says nothing about how far away it is. It takes a second one, from somewhere else, to settle that.

<!-- optic -->

## Shape from very few views

My part was the sparse-view pipeline. It leans on a recent family of networks that bring something photogrammetry does not have: experience of what buildings look like.

- **MASt3R** takes two photographs, with no information about the cameras, and predicts a 3D position for every pixel in both, along with the matches between them.
- **Spann3R** follows the same idea across a sequence. It keeps a memory of what it has already seen, and places each new picture in the same space.
- **Gaussian splatting** then represents a scene as a cloud of soft, coloured blobs, adjusted until they reproduce the photographs. It draws quickly, and it handles surfaces that make poor meshes.

The first two can give a usable shape from views that would defeat the older method. They do it by guessing well, which is the strength of the approach and also its danger.

The study tried more than this. The project's final report also lists PERF, which builds a scene from a panorama, DUSt3R and Splatt3R, and InstantMesh, which makes an object from a single picture. Not everything was generated: a Holdsworth moquette loom at Calderdale Industrial Museum was scanned with photogrammetry, the ordinary way.

## What was built

The result runs in Unreal Engine as a virtual-reality experience on a PC headset. You move around the mill and pick objects up with your own hands, which the headset tracks. Voiceovers in a Yorkshire accent, synthesised with Coqui XTTS, tell you about the place.

It was teamwork. Alex Neish, Yuan Gao and I were the three current or recent students on the study, over about two months. Simon Popple and Alex Butterworth, both co-investigators on the Congruence Engine, guided it, and it was meant to inform their work on the aesthetics and ethics of using AI to bring the past back. HELIX gave us the machines and advice. The [final report](https://zenodo.org/records/14770779) names the five of us under investigation 32, and the [study's repository](https://github.com/congruence-engine/Aesthetics-of-AI-Reconstruction) lists the others who contributed.

## The trouble with a good guess

A laser scan with a hole in it has a visible hole. A learned model fills the hole with a wall that looks right, lit like its neighbours, and nothing on its surface says that nobody ever photographed it. In a headset this is stronger still, because you are standing next to it.

For a game, that would be fine. For a real mill, where people worked and which others still remember, a convincing invention is a false record. As I put it to the university at the time, AI can be inaccurate, so we had to stick closely to the records. When I was making 3D objects, that meant weighing creative freedom against what the sources would support.

A synthetic voice raises the same question. It carries the sound of a region, and it belongs to nobody who worked there.

I do not think the answer is to refuse the tools. Without them there would be a good deal less to stand in. But a visitor should be able to ask of any surface whether it was photographed or filled in, and get an answer.

## Limits

- The geometry is only as good as ten photographs can make it. With no earlier scan to compare against, I cannot give an error in centimetres.
- The published material does not record, surface by surface, what came from a photograph and what was filled in.
- It needs a headset connected to a PC. People who tried it were mostly positive, and asked for a standalone version and more accessible controls.
- Using it to teach younger visitors about the building raises ethical questions of its own, which we noted and did not settle.

The study's report expects reconstruction of this kind to replace photogrammetry for quick jobs. That may be so. If it is, keeping the photographs beside the model matters all the more, so that the next person can see what we had to go on.
