I wrote this preprint as an undergraduate in 2022. It asks whether a Hopfield network can solve the travelling salesman problem, which means finding the shortest route that visits every city once and comes home.

A Hopfield network always moves towards a state of lower energy. If you write the length of a route into that energy, then with luck the network settles on a shorter route. It can also get stuck on a bad one. I tried a plain network, then one with simulated annealing, which lets it climb back out.

There’s a modern Hopfield network in the [Playground](/playground). It remembers pictures.
