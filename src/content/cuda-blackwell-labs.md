CUDA Blackwell Labs is twenty-two small projects I wrote to learn CUDA 13.0 on one DGX Spark. Each one asks a question about the machine and measures the answer.

It's an unusual machine to learn on. Its GB10 chip puts a Blackwell GPU and a Grace CPU in one package, and both use the same 128 GB of LPDDR5X. That's a lot of memory for a desktop box, but it's slower than the HBM on a data-centre card: the peak bandwidth is 273 GB/s. Most CUDA advice is written for cards with several times that, so some of it is wrong here, and I wanted to know which parts.

## The machine

The first project is a hardware probe. Everything after it builds on these figures.

| | GB10 (DGX Spark) |
|---|---|
| Compute capability | 12.1 (SM121) |
| Streaming multiprocessors | 48 |
| CUDA cores | 6,144 (128 per SM) |
| L2 cache | 24 MB |
| Memory | 128 GB LPDDR5X, shared by CPU and GPU |
| Peak memory bandwidth | 273 GB/s |
| Toolkit | CUDA 13.0 |

This chip has no TMEM, no WGMMA and no DSMEM, which are the features most recent kernel write-ups are built on. The tensor-core labs use the warp-level `mma.sync` instructions that SM121 does have.

## Memory before compute

Project 02 measures bandwidth, and most of the later labs depend on it. I swept the working set from 1 KB up to gigabytes, for sequential reads, writes and copies.

While the data fits in cache, the GPU moves it far faster than the memory's rated peak. The kernel copies an array, and I count the bytes it reads and the bytes it writes together. At a 4 MB working set, sequential access ran at 978.15 GB/s and coalesced access at 980.34 GB/s. A deeper run reached 1,219.3 GB/s at 8 MB. Those numbers come from the L2 cache, not from LPDDR5X.

At 16 MB, sequential access fell to 275.98 GB/s. By 64 MB it had settled at 211.56 GB/s, and at 4 GB it was 201.70 GB/s, about three-quarters of the 273 GB/s peak. The deeper run puts the drop between 8 MB and 10 MB. By 10 MB the copy has already lost more than half its speed, although the spec sheet gives 24 MB for L2. I haven't worked out why it happens so early.

<!-- figure 1 -->

Here are the same readings as a corridor of gates.

<!-- optic -->

The order of the reads matters as much as the size of the data. Random reads at a 256 MB working set managed 30.45 GB/s, under a sixth of the sequential rate. Across the labs, the order in which a kernel went through memory made a sixfold difference on its own. Changing how many threads I kept in flight made less.

## Unified memory is not free

With 128 GB shared by the CPU and the GPU, it's tempting to stop thinking about where data lives. Projects 18 to 20 test whether you can. They measure bandwidth through unified memory, atomics shared between CPU and GPU, and the cost of a page fault.

You can't, quite. In my deep-dive run, memory from `cudaMalloc` read at 241.5 GB/s, and managed memory with no hints at 164.9 GB/s. Adding `cudaMemAdvise` and prefetching only brought it to 165.5 GB/s.

Two practical notes from this part:

- `cudaMemGetInfo()` under-reports on this system. Cross-check free memory against `/proc/meminfo` before trusting it.
- Prefetching managed memory with `cudaMemPrefetchAsync` was 25 times faster than an explicit `cudaMemcpy` in my measurement.

## The toolchain in between

Several labs are about seeing what the compiler and the runtime actually do:

- **CUDA to PTX to SASS** (Project 03): the same kernel followed down through each representation.
- **Occupancy and stalls** (Project 04).
- **Streams, events and asynchronous allocation** (Project 07). The version with pinned memory and non-blocking streams finished in 2.87 ms, which the lab records as 165 times faster than its baseline.
- **CUDA Graphs** (Project 08), where capturing the same work as a graph made it 1.86 times faster (44.9 ms), and **conditional and while graphs** (Project 12).
- **CUPTI tracing** (Project 13). Hardware counter sampling is blocked on this system with `ERR_NVGPUCTRPERM`, so I used CUPTI tracing to see inside a run.
- **An NVDEC decode pipeline** (Project 09) and **a PSI stall monitor** (Project 21) for the system around the GPU.

## Tensor cores, from FP32 to FP4

The compute labs go down through the number formats, from 32 bits to 4.

Project 05 races five ways of doing a matrix multiply. At 4096 × 4096, cuBLAS reached 17.9 TFLOP/s against 1.22 for the naive kernel, 14.7 times faster. Project 10 writes an FP16 tensor-core multiply without cuBLAS. My naive WMMA kernel reached about 14 TFLOP/s at 2048³, against about 83 for cuBLAS. The difference is the library's tiling and pipelining.

Project 06 goes through the precisions cuBLASLt offers on this chip. FP8 (E4M3) reached about 150 TFLOP/s at 4096², and NVFP4 (E2M1) about 350 TFLOP/s. Those numbers are the library's work, not mine.

Project 16 is the smallest lab and the lowest level. A single warp issues one block-scaled FP4 matrix instruction written directly in PTX:

`mma.sync.aligned.m16n8k64.row.col.kind::mxf4nvf4.block_scale.scale_vec::4X.f32.e2m1.e2m1.f32.ue4m3`

The accumulators come back with the expected values (64.0 in lane 0), so the instruction runs, scale factors and all, without a library. To get there I had to compile for `sm_121a` rather than `sm_121`, because the default target's assembler rejects the `.kind::mxf4nvf4` modifier. It's only a probe, and a long way from a tiled FP4 GEMM.

The later projects put the pieces together: a TMA 2D tile copy (11), a tiny transformer (14), a CUTLASS 3.8 GEMM (15), an online-softmax attention kernel in the FlashAttention style (17), and a CuTe GEMM (22).

## If you're starting on a Spark

The 128 GB is LPDDR5X, not HBM, so plan every kernel around 273 GB/s.

<!-- figure 2 -->

Treat the L2 as the fast memory, and remember that it runs out before its nominal 24 MB. Don't trust `cudaMemGetInfo()` on its own. Expect profiler counters to be locked, and use CUPTI tracing instead. For the FP4 instructions, target `sm_121a`. And look at the access pattern before you tune occupancy, because on this machine it made the bigger difference.
