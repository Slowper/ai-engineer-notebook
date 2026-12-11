# 📓 AI Engineer Journey

A handwritten-style study system for becoming a top AI engineer **and** model builder.

**Live:** https://slowper.github.io/ai-engineer-notebook/

## What's inside

17 notebook pages, two tracks:

| Track | Pages | Covers |
|---|---|---|
| Start Here | 1–2 | the path, an honest review of the [CampusX roadmap](https://ai-engineer-roadmap-2026.vercel.app/) |
| **B — Model Building** | 3–10 | math, PyTorch, Transformers, pre-training, fine-tuning (SFT/LoRA/QLoRA), alignment (RLHF/DPO/GRPO), GPUs + distributed training, inference + quantization |
| **A — AI Engineering** | 11–16 | LLM APIs + prompting, RAG, agents + context engineering, evals, security, system design + LLMOps |
| Proof | 17 | capstones, ending in the Full-Stack Model |

Every topic page has:

- **The note**: key ideas, a diagram, quick facts
- **Go Deeper**: the exact courses, papers and docs to study, in order (all links are checked)
- **Build It**: a project checklist with a hard **Done when** test
- **Test Yourself**: interview-style questions with answers you reveal by clicking
- **My Notes**: your own explanation, saved as you type

**71 Deep Dive concept pages** (numbered 3.1, 7.4, …) sit under the topics: one concept per page, with the math, worked numbers, diagrams and code. Examples: the math behind LoRA, self-attention worked by hand, the KV-cache formula, GRPO advantages, ZeRO memory, Reciprocal Rank Fusion, and the lethal trifecta.

There's no timeline. A page is mastered when its build passes and you can explain it without notes.

## Your progress

Notes, checklists and mastered pages are saved in your browser (localStorage) on each device.
Use **Export my notes** / **Import** in the sidebar to back them up or move them between devices.

## Structure

```
index.html            shell
style.css             notebook look
app.js                renderer (pages, diagrams, checklists, quizzes, export/import)
data/00-start.js      pages 1–2
data/10-track-b.js    pages 3–10
data/20-track-a.js    pages 11–16
data/90-capstone.js   page 17
data/deep/*.js        deep-dive concept pages (parent: topic id)
scripts/check-links.mjs   verifies every resource link
```

Adding a page means adding one object to a `data/*.js` file (the schema is at the top of `app.js`).

## Run locally

```
python3 -m http.server 4321
# open http://localhost:4321
node scripts/check-links.mjs   # check links
```
