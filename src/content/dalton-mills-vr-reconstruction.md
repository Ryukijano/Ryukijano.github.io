[Dalton Mills](https://en.wikipedia.org/wiki/Dalton_Mills) in Keighley, West Yorkshire, was built as a worsted mill in 1869, and is said to have employed more than two thousand people. In March 2022 a fire destroyed the interior and the roof. The walls stood, but the rooms where people had worked were gone.

We rebuilt it in virtual reality. Nobody could go in and measure it any more, so we had to work out how much of the building we could bring back, and how to be honest with visitors about the rest. The reconstruction was made for the Congruence Engine, a Science Museum Group research project on connecting industrial collections, and built at HELIX, the University of Leeds XR lab.

## Ten photographs

The usual way to copy a building is to visit it. You scan it with a laser, or you take hundreds of overlapping photographs and let photogrammetry find the same points in many of them. Each point seen from several places can be fixed in space.

We had no laser scan from before the fire, and the 3D model had to come from [ten photo stills](https://digitaleducation.leeds.ac.uk/2025/01/08/reconstructing-dalton-mills-vr-and-ai-in-cultural-preservation/). The study also drew on drone footage, photographs found online, and an old sales catalogue from Hattersley's, the Keighley loom makers. None of it was a survey.

<!-- figure 1 -->

With ten views like these, ordinary photogrammetry has very little to work with. Neighbouring pictures share too few points, some surfaces appear once, and some never appear.

A photograph gives you the direction of a point but not how far away it is. For that you need a second one, taken from somewhere else.

<!-- optic -->

## Shape from very few views

My part was the sparse-view pipeline. It uses a recent family of neural networks which, unlike photogrammetry, have already learnt what buildings tend to look like.

- **MASt3R** takes two photographs, with no information about the cameras, and predicts a 3D position for every pixel in both, along with the matches between them.
- **Spann3R** follows the same idea across a sequence. It keeps a memory of what it has already seen, and places each new picture in the same space.
- **Gaussian splatting** then represents a scene as a cloud of soft, coloured blobs, adjusted until they reproduce the photographs. It draws quickly, and it handles surfaces that make poor meshes.

The first two can give a usable shape from views that would defeat photogrammetry. They do it by guessing, and the guesses are good enough that it's hard to tell which parts were made up.

The study tried more than this. The project's final report also lists PERF, which builds a scene from a panorama, DUSt3R and Splatt3R, and InstantMesh, which makes an object from a single picture. Not everything was generated: a Holdsworth moquette loom at Calderdale Industrial Museum was scanned with ordinary photogrammetry.

## In the headset

The result runs in Unreal Engine as a virtual-reality experience on a PC headset. You move around the mill and pick objects up with your own hands, which the headset tracks. Voiceovers in a Yorkshire accent, synthesised with Coqui XTTS, tell you about the place.

It was teamwork. Alex Neish, Yuan Gao and I were the three current or recent students on the study, over about two months. Simon Popple and Alex Butterworth, both co-investigators on the Congruence Engine, guided it, and it was meant to inform their work on the aesthetics and ethics of using AI to bring the past back. HELIX gave us the machines and advice. The [final report](https://zenodo.org/records/14770779) names the five of us under investigation 32, and the [study's repository](https://github.com/congruence-engine/Aesthetics-of-AI-Reconstruction) lists the others who contributed.

## The trouble with a good guess

If a laser scan has a hole in it, you can see the hole. A learned model fills it with a wall that looks right, lit like its neighbours, and nothing tells you that nobody ever photographed that wall. It's more convincing still in a headset, because you're standing next to it.

For a game, that would be fine. This is a real mill, though. People worked there and others still remember it, so if we make something up convincingly we've left a false record. As I put it to the university at the time, AI can be inaccurate, so we had to stick closely to the records. When I was making 3D objects, that meant weighing creative freedom against what the sources would support.

The synthetic voice has the same problem. It has a Yorkshire accent, but it isn't the voice of anyone who worked there.

I'd still use these tools, because without them there would be much less to stand in. But a visitor should be able to point at any surface and find out whether it was photographed or filled in.

## Limits

- The geometry comes from ten photographs. With no earlier scan to compare against, I can't give an error in centimetres.
- The published material doesn't record, surface by surface, what came from a photograph and what was filled in.
- It needs a headset connected to a PC. People who tried it were mostly positive, and asked for a standalone version and more accessible controls.
- Using it to teach younger visitors about the building raises ethical questions of its own, which we noted and did not settle.

The study's report expects this kind of reconstruction to replace photogrammetry for quick jobs. If it does, it will matter even more to keep the photographs with the model, so that people can see what we had to go on.
