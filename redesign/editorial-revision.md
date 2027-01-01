# Editorial revision

A working record of the change from "a site about how its pictures are made" to
"a site about the person and the work". The visual design and the engineering
stay as they are; the words, the order and the catalogue change.

**The rule in one line:** the work is the subject, the artwork is the
expression, the website is the medium.

## 1. Audit

What the site said before this revision, read against the public record.

| Finding | Where | Decision |
|---|---|---|
| The opening line, the story heading, the note and the meta description all said the author's interest is pictures. | `bio.js`, `HomePage.jsx`, `notes.js`, `beige-pc.md`, `routeMeta.js` | Rewritten around building and studying computational systems. |
| The largest section on the home page after the projects was a wall of the site's own thirty-one drawings. | `HomePage.jsx` | Moved out, to `/studio`. Both went on 29 December 2026 (`DESIGN.md`, Figures). |
| The first link on the page was one paper. | `bio.js` | Now current work. The paper is still among the first projects. |
| Nothing said what is being worked on now, as opposed to what is finished. | Home, Research | New section, "What I work on", from `src/data/directions.js`. Research lists the projects under each line as Now and Earlier. |
| Quantum computing and GPU work were explained through pictures. | note, About | They stand on their own. |
| Papers, software, hackathon entries and course exercises looked alike in the catalogue. | `portfolio.js`, Work | Every project has a `kind`, shown in the list and on its page. |
| Published articles on Hugging Face were missing. | Writing | Listed first, from `src/data/writing.js`. |
| Missing public work: Xraybot, WarpPhysics, Syndrome-Net. | `portfolio.js` | Added, with write-ups for the first two. |
| The surgical drawing used four made-up names for the phases. | `phases.js`, `drawings.js` | Now the four classes in the project's public code: marking, injection, dissection, idle. |

## 2. Facts checked, and what changed

| Claim | Source | Outcome |
|---|---|---|
| ISBI 2026 paper: title, authors, accuracy, "fourteen times fewer parameters" | [Crossref](https://api.crossref.org/works/10.1109/isbi61048.2026.11515812), [OpenAlex](https://api.openalex.org/works/doi:10.1109/isbi61048.2026.11515812) | Confirmed. The abstract gives accuracy "on" each dataset, so the site no longer says "test set". |
| Phase names | [AI-Endo paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC10590425/), which the ISBI paper cites, and the label list in the [public demo's code](https://huggingface.co/spaces/Ryukijano/CatCon-One-Shot-Controlnet-SD-1-5-b2/blob/main/predictor.py) | Changed to idle, marking, injection, dissection. |
| "Code" link for the ISBI paper | [Ryukijano/DINOEndo](https://github.com/Ryukijano/DINOEndo) holds a licence and a title | Link removed until there is code behind it. |
| Preprints | [2401.08588](https://arxiv.org/abs/2401.08588), [2202.13746](https://arxiv.org/abs/2202.13746) | Confirmed. |
| Dalton Mills | [Leeds](https://digitaleducation.leeds.ac.uk/2025/01/08/reconstructing-dalton-mills-vr-and-ai-in-cultural-preservation/), [Congruence Engine final report](https://zenodo.org/records/14770779) | Alex Butterworth added. "All we had" dropped: other records existed, and the model was made from ten photographs. |
| Bradford hackathon | [team submission](https://github.com/Quantum-Buddies/bradford_hackathon_gene_sequencing) | The labels were synthetic and accuracy was close to chance. The entry now says so. |
| City of London hackathon | [City of London](https://news.cityoflondon.gov.uk/quantum-meets-finance-hackathon-sparks-next-generation-solutions-in-the-city/) | Confirmed: one of four finalists. |
| MVA hackathon | [organisers' results](https://huggingface.co/spaces/SageBio/rare-disease-real-kid-mva-hackathon-2026/discussions/37) | Confirmed: 224 of 233 at full score, unranked. |
| Xraybot | [repository](https://github.com/Ryukijano/xraybot), [Space](https://huggingface.co/spaces/Ryukijano/xraybot) | Described from the code. Success counts are quoted as the README's own. |
| WarpPhysics | [repository](https://github.com/Ryukijano/warpphysics-a100-ops) | Numbers read from the published result files. |

Dates of jobs and names of degrees are left to the CV.

## 3. Three identities, kept apart

- **Personal.** Someone who came to computing through games, taught themselves
  a good deal of it, and likes building things more than anything else.
- **Technical.** World models and robot policies; learning from surgical video;
  simulation, graphics and GPU code. Quantum algorithms are earlier work, shown
  after these and apart from them. The site does not claim that one led to the next.
- **Visual.** Woodblock prints, two stocks, drawings that draw themselves. It is
  here because the author likes it, and it is never the reason for a project.

## 4. Voice

First person, British English, plain technical terms. Say what the problem was,
what was built and what was learnt, and then what it does not show. No picture,
paper, ink, print or frame as a metaphor. No invented memory, no explanation of
why two interests belong together. One wry sentence a page is plenty.

Rewritten on that basis on 31 December 2026, every page. Contractions are normal.
The rules the rewrite worked to:

- Say what the thing is first. A visitor should know by the end of the first
  sentence or two, without the title.
- Put people in the sentences: "I trained", "we ran". Networks don't forget,
  numbers don't invite, kernels don't lean.
- Say a caveat once, where it matters. The Result box, the text and the Scope box
  should not all make the same one.
- Name the thing in every Result line, because it is read first and out of context.
- Headings say what the section holds. No riddles.
- Cut the neat last line that restates the paragraph, the mirrored pair ("not X
  but Y"), the list of three that is there for its rhythm, the colon that holds
  back a surprise, the question answered in the next sentence, and any sentence
  about the writing itself.
- Leave the numbers, the credits and the strength of each claim alone.

The Playground is the exception. It keeps its earlier, more playful words ("A pool
to disturb"), which its author prefers.

## 5. What each page is for

| Page | Job |
|---|---|
| Home | who, what now, the best of the work, where to find the rest |
| Work | every project worth keeping, by year, each with its kind |
| Research | questions, papers, reproductions |
| Writing | articles published elsewhere, write-ups, one personal essay |
| About | the person, and life outside the projects |
| Playground | experiments |
| Tools | software to use: mine first, then other people's |
| Doomscroll | all of it, one card at a time, for someone who won't read a list |

Home runs: identity; what I work on; selected work; how I got here; recent
writing; something to play with; where to find me.

## 6. What moved

**Added.** Projects: Xraybot, WarpPhysics, and Syndrome-Net under Quantum Error
Correction. Long write-ups for the first two, the ISBI paper and Dalton Mills.
Three published articles. Lines of work. A kind
for every project, and a year for every one that lacked it. A new picture, the
shore, which opens About.

**Rewritten.** The opening of the home page, the short story, About, the Research
statement, the personal essay (same address, new title), every page's description,
and the text of all the other projects.

**Relocated.** The wall of drawings, from Home to a studio page, which has since gone. The Kanagawa plate
stays with the story on Home and leaves About. The thesis leaves the home page's
picks for Research and Work. Project text moved from `portfolio.js` to Markdown
in `src/content/short/`.

**Removed.** Job and degree dates. The "code" link to an empty repository. Prose
that explained one interest by another. Claims the public record does not support
(section 2, and the review below).

**Kept.** Every address, both stocks, all the artwork, every drawing, the moving prints, the toys, pause and reduced motion.

## 7. The independent review

A reviewer who had not written any of it read the built pages as a stranger, then
checked 31 claims against the repositories. The headline numbers held. What it
found, and what was done:

| Finding | Outcome |
|---|---|
| "Written by hand" for the FP4 instruction claims an authorship the log does not show | Now "a single FP4 instruction in raw PTX" |
| "Everything runs in simulation" against a section on real hardware; "has not beaten" against runs that did | Both reworded, and the hardware section says which circuits came from the model |
| "Five claims re-run" when one was checked on paper | Corrected |
| B3tt3r described as a working pipeline | Now a prototype, unfinished and untested |
| Physics notebooks presented as original | Credited to the textbook they come from |
| CUDA Kernel Development oversold four files | Says what the four files are |
| Continuous Thought Machines and GOT-JEPA not credited | Credited |
| A success rate, a test count and a backend error misquoted | Corrected or cut |
| Current and past work mixed | "What I work on", with Now and Earlier on Research |
| No award visible on the home page | One line under the selected work |
| "Robot policy" and "mHa" unexplained on the home page | Explained where they appear |
| The wave's caption described its making | It describes the picture at rest |
| The same phrase in two places; too many cards ending on a failure | One kept; cards say what the thing does |
| Undated projects | Dated from their public history |
| The essay mentions a photograph it does not show | The photograph is there |

Left as they are, on purpose: figure scopes that say "a schematic", because each
is read on its own; and links to `src/kinetic` on the main branch, which resolve
when this is merged.

## 8. Still open

- Independent links for the two hackathon first places. Both rest on the teams'
  own pages, and the YQuantum entry says so.
- Credit for the collected pictures, as `DESIGN.md` says. The shore needs none.

A design checklist was applied after this review. What it changed is in
`DESIGN.md`, under *The checklist*.

## 9. The last pass before merging

- Every figure in the WarpPhysics write-up was traced again to its published
  file. The write-up ends on what it measured, without speculation.
- The end of the essay is plain: what I am building, and what I want to build.
- Quantum algorithms moved out of the current lines of work.
- The thesis is filed under 2024, the year the degree ended according to the CV.
  Its code was published in 2025.
