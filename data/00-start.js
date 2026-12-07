/* Start Here — pages 1–2 */
window.PAGES = (window.PAGES || []).concat([
{ id:"start", grp:"Start Here", phase:"Read me first", title:"The Complete Path — AI Engineer + Model Builder",
  what:["Two Tracks ?","Track A builds AI apps. Track B builds the models. The best people in AI do both."],
  rule:"Rule #1 : a page is mastered only when you built its project and can explain it without notes.",
  blocks:[
    {h:"Track A — AI Engineering (the CampusX roadmap) :", diag:[{t:"16 levels · 7 phases", flow:[
      ["SWE Basics","LLM 101","LLM APIs","Prompting"],["RAG","Agents","Context Eng.","Evals"],["Security","System Design","LLMOps","Platforms"],["Multimodal","Fine-tuning","Projects","Interview"]], cap:"ship real AI products"}]},
    {h:"Track B — Model Building (added for your goal) :", diag:[{t:"go deep", hl:true, flow:[
      ["Math","PyTorch","Transformers","Pre-training"],["SFT + LoRA","DPO / GRPO","GPUs + Scale","Inference"]], cap:"train, tune and serve your own models"}]},
  ],
  facts:[["How to move","interleave: one Track A page, one Track B page. Depth over speed."],["Proof","every page ends in a build. The builds become your portfolio."],["Daily habit","1 paper or chapter, real code, 1 idea explained in your own words."]],
  resources:[
    ["roadmap","CampusX AI Engineering Roadmap","https://ai-engineer-roadmap-2026.vercel.app/","the 16-level spine for Track A."],
    ["course","Karpathy — Neural Networks: Zero to Hero","https://karpathy.ai/zero-to-hero.html","the spine for Track B. Code along, never just watch."],
    ["video","Karpathy — Deep Dive into LLMs like ChatGPT","https://www.youtube.com/watch?v=7xTGNNLPyMI","the full picture of how LLMs are built, in one sitting."],
    ["book","Chip Huyen — AI Engineering (O'Reilly)","https://www.oreilly.com/library/view/ai-engineering/9781098166298/","the best single book on building with foundation models."],
  ],
  project:{ name:"Set up your proof stack",
    steps:[
      "Create a public GitHub repo called ai-journey with a README that links to every project you will build.",
      "Set up Python with uv, PyTorch, and Jupyter locally.",
      "Get a GPU you can use: Google Colab or Kaggle (free), RunPod / Lambda / Modal (paid, for bigger runs).",
      "Create Hugging Face and Weights & Biases accounts — you'll push models and log every training run.",
      "Start LOG.md: one entry per page — what you built, what broke, what you learned.",
      "Read the last page (Capstones) so you know where all of this is heading.",
    ],
    done:"repo is public, a notebook prints torch.cuda.is_available() → True on a GPU, and LOG.md has its first entry.",
    stretch:"write a short public post: \"Why I'm learning to build models, not just call APIs.\""},
  quiz:[
    ["What is the difference between Track A and Track B ?","Track A = building products on top of models (APIs, RAG, agents, evals, LLMOps). Track B = building the models themselves (training, fine-tuning, alignment, scaling, serving)."],
    ["When is a page actually done ?","When you've built its project, hit the \"Done when\" test, and can explain every idea on the page out loud without looking."],
    ["Why interleave the two tracks instead of finishing one first ?","Each makes the other click: training a model explains why prompts and RAG behave the way they do, and shipping apps shows which model skills actually matter."],
  ]
},
{ id:"review", grp:"Start Here", phase:"Roadmap review", title:"Roadmap Review — What's Great, What I Added",
  what:["Verdict ?","The CampusX roadmap is excellent for AI Engineering (apps, RAG, agents, evals, LLMOps). It is light on building models."],
  rule:"Your goal is \"best in AI\" — so you need both: ship products AND understand the weights.",
  blocks:[
    {h:"Already Great :", bullets:[["Order","software → LLMs → RAG → agents → evals → production. Correct."],["Projects","almost every level ends with a build. Keep that."],["Evals + Security","most roadmaps skip these. This one doesn't."],["Fine-tuning L13","\"a LoRA that beats a prompted baseline\" — exactly the right mindset."]]},
    {h:"Gaps I Added (Track B) :", bullets:[["Math + PyTorch","backprop, autograd, training loops from scratch."],["Transformers","build GPT yourself, not just call an API."],["Pre-training","tokenizers, data pipelines, scaling laws."],["Post-training","SFT, DPO, RLHF, GRPO / reasoning RL."],["GPUs + Scale","memory math, FSDP, DeepSpeed, FlashAttention."],["Inference","KV cache, quantization, vLLM, speculative decoding."],["Research habit","read papers, reproduce results, write them up."]]},
  ],
  facts:[["Keep","all 16 CampusX levels as your Track A spine."],["Add","Track B pages 3–10 alongside them."],["Skip nothing","evals and security are what make you senior."]],
  resources:[
    ["video","Karpathy — Intro to Large Language Models (1 hr)","https://www.youtube.com/watch?v=zjkBMFhNj_g","the mental model everything else hangs on."],
    ["course","Hugging Face LLM Course","https://huggingface.co/learn/llm-course","free, hands-on: transformers, fine-tuning, the HF ecosystem."],
    ["feed","Hugging Face Daily Papers","https://huggingface.co/papers","where new research shows up first. Skim titles daily."],
  ],
  project:{ name:"Your honest gap audit",
    steps:[
      "List all 16 pages of this notebook in LOG.md.",
      "Score yourself 0–3 on each: 0 = never heard of it, 1 = can define it, 2 = have used it, 3 = could teach it.",
      "For every score of 2 or more, write one sentence proving it (a link to code you wrote, or an explanation).",
      "Circle your weakest Track A page and weakest Track B page — those are your next two pages.",
      "Re-score yourself after every 4 mastered pages and keep the history.",
    ],
    done:"a scored table in LOG.md, with your next two pages picked.",
  },
  quiz:[
    ["What does the CampusX roadmap do best ?","Turns you into a production AI engineer: APIs, RAG, agents, context engineering, evals, security, system design and LLMOps — each with a project."],
    ["What does it not cover deeply, given your goal ?","Building models: the math, PyTorch internals, Transformer implementation, pre-training, post-training (DPO/GRPO), distributed training and inference engines."],
    ["Why is \"evals\" a senior skill ?","Without measurement you can't prove any change helped. Seniors decide with numbers, juniors decide with vibes."],
  ]
},
]);
