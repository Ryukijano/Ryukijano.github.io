A robot with a world model can try things without moving. It takes what it has just seen, imagines a hundred ways the next second could go, scores each one, and acts on the best. Then it looks again and does it all over.

Every one of those futures begins with the same past. In a Transformer that past is a cache: the keys and values the model has worked out for the frames it has already seen. In the workload I profiled, 128 futures with a copy each came to 8.23 GiB. Most of that is one memory, written down 128 times.

BranchRT is my attempt to share that memory, and to find out how much the sharing is worth.

## One past, many futures

The trick is an old one from operating systems, where it is called copy-on-write. Keep the cache in blocks. A new future does not copy anything; it gets a list that points at the blocks it already has. The first time it writes to a block that others are using, it gets its own copy of that one block. When a future is dropped, any block nobody else holds is free again.

<!-- figure 1 -->

Language-model servers already do this when they sample several answers to one prompt; [the vLLM paper](https://arxiv.org/abs/2309.06180) describes it well. A planner branches wider and throws nearly everything away, dozens of times over, so the bookkeeping has to be cheap and it has to be right. That part is written in Rust.

## Measure first

Before writing any CUDA I profiled a step of the rollout on a DGX Spark. It was a synthetic loop with the shape of a 22-million-parameter robot world model, 128 futures at a time.

It took 767 ms, and more than half of that was rotary position encoding. The Python was working out the same tables of sines and cosines again at every layer, and the cache was being joined into a new tensor each time it grew. Computing the tables once and writing the cache in place brought the step to 329 ms. That is 2.3 times faster, with no new kernel at all.

What was left for a kernel was smaller and easier to see: 75 ms a step, 23% of the time, spent rotating keys and appending them to the cache.

The same profile told me where not to bother. Another small world model, for the Push-T task, spent 99.6% of its time in attention and the layers between. Nothing I had planned would have helped it, so I left it alone.

## Three kernels

- **Gather and scatter.** Moves the right blocks of cache for a set of futures in one launch, and can squeeze them to 8 bits on the way.
- **Rotate and append.** Applies the position encoding and writes the result into the cache together. Alone, it does the 75 ms of work in 13 ms. I have not yet timed a whole step with it in place.
- **Trajectory risk.** Scores every imagined future by its distance from the goal, with later steps counting a little less.

Each was checked against a plain PyTorch version on three GPUs: the GB10 in the DGX Spark, an L40S and an H200. All 56 checks pass on each. NVIDIA's memory checker finds nothing on any of them.

## The fair race

Against ordinary PyTorch, the risk kernel is thirteen times faster. That is a true number and a poor comparison, because nobody who cared about speed would run it that way. PyTorch has a compiler, `torch.compile`, so I raced that instead.

| On one L40S | Compiler | My kernel |
|---|---|---|
| Squeeze the cache to 8 bits | 672 to 682 GB/s | 702 to 710 GB/s |
| Expand it again | 651 to 654 GB/s | 670 to 689 GB/s |
| Squeeze it, each layer stored apart | 708 GB/s | 707 GB/s |
| Score the futures | 3.43 ms | 3.82 ms |

Two small wins, a draw and a loss. The compiler scores the futures about 10% faster than my kernel does. My first run had me well ahead there, until I saw that the compiler had been handed numbers twice as wide as mine. I fixed the race and withdrew the claim.

The wins are for one layout, with the cache in one piece and 128 values to a group. On the H200 the same squeeze reaches about 14% of what the memory can do, so there is plenty left to find.

> A kernel is worth writing for what the compiler cannot see.

The compiler is very good at one tidy loop over one tidy array. It does not know that a hundred futures share a past. That is the part I think is worth building, and it is the part that is still unfinished.

## Where it stands

It is early. The Rust runtime keeps its books correctly in its own tests, with a stand-in for the GPU. The piece that joins it to the CUDA kernels is not written yet, and refuses to run rather than pretend. No real robot model has planned with it, so I cannot say what sharing saves from end to end.

That is the next measurement: one real checkpoint, the same plans chosen with and without the shared cache, and the time for the whole step.
