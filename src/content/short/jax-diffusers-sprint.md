CatCon is a ControlNet, an add-on that gives a diffusion model something to follow. You show it a patch of one image, and it steers the next image towards the same style.

Cognomen and I trained it on a TPU v4 for this sprint in spring 2023. Hugging Face and Google lent TPUs to teams with an idea for a ControlNet, and we had to train ours in JAX and have a demo running before access ended on 1 May. Cognomen published the model.
