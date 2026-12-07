/* Capstones — page 17. No timeline: move by mastery, not by calendar. */
window.PAGES = (window.PAGES || []).concat([
{ id:"capstone", grp:"Proof", phase:"The finish line", title:"Capstones — Proof You're Top Tier",
  what:["Why Capstones ?","Pages teach you. Capstones prove it. One end-to-end system shows more than 20 small demos."],
  rule:"Rule #1 : no calendar. Move when the \"Done when\" test passes — not before, not later.",
  blocks:[
    {h:"How to Move :", bullets:[["Mastery-based","a page is finished when its build passes, however long that takes."],["Interleave","alternate Track A and Track B pages so each makes the other click."],["Compound","reuse your earlier builds — your RAG app becomes the agent's knowledge, your LoRA gets served by vLLM."],["Public","every build goes on GitHub with numbers in its README."]]},
    {h:"The Full-Stack Model (the big one) :", diag:[{t:"you, end to end", hl:true, flow:[["Pre-train","SFT + LoRA","DPO / GRPO"],["Eval","Quantize","Serve (vLLM)"],["RAG + Agent app","Secured + monitored"]], cap:"every page in this notebook, in one system"}]},
    {h:"Capstone Portfolio :", table:[["Capstone","Proves"],
      ["1. Advanced RAG app, deployed, with an eval dashboard","retrieval, evals, LLMOps"],
      ["2. Secured agent with MCP tools + red-team report","agents, context engineering, security"],
      ["3. GPT pre-trained from scratch + training write-up","Transformers, pre-training, GPUs"],
      ["4. LoRA + DPO/GRPO model that beats its baseline, served on vLLM","post-training, inference"],
      ["5. One paper reproduced and published","research skill — rare and respected"]]},
  ],
  facts:[["Share","GitHub + Hugging Face + a short write-up per capstone."],["Read","1 paper a week from Hugging Face Daily Papers."],["Remember","you're building the rare full stack: apps AND models."]],
  resources:[
    ["roadmap","CampusX — L14 Projects + L15 Interview Prep","https://ai-engineer-roadmap-2026.vercel.app/","scenario questions, system design rounds, mock loops."],
    ["book","Chip Huyen — Machine Learning Interviews (free)","https://huyenchip.com/ml-interviews-book/","how ML interviews actually work, with questions."],
    ["feed","Hugging Face Daily Papers","https://huggingface.co/papers","pick your reproduction paper here."],
    ["code","Karpathy — nanochat","https://github.com/karpathy/nanochat","a full ChatGPT-style pipeline (tokenizer → pre-train → SFT → RL → serve) in one small repo — the perfect capstone 3/4 reference."],
  ],
  project:{ name:"The Full-Stack Model",
    steps:[
      "Pre-train a small GPT (reuse your GPT-2 124M run, or follow nanochat).",
      "SFT it into a chat model, then improve it with DPO or GRPO.",
      "Evaluate it against its base model with lm-eval-harness + your own task eval.",
      "Quantize it and serve it with vLLM behind an OpenAI-compatible API.",
      "Plug it into your RAG + agent app as one of the routed models.",
      "Red-team it, add guardrails, and monitor it in production.",
      "Publish: repo, model on Hugging Face, and a write-up of what broke and how you fixed it.",
    ],
    done:"a live demo running on a model you trained, with eval numbers at every stage and a public write-up.",
    stretch:"reproduce one recent paper's key result on top of your own model."},
  quiz:[
    ["Interview: prompting vs RAG vs fine-tuning — how do you choose ?","Start with prompting + evals. Missing or changing knowledge → RAG. Consistent behavior/format, or a smaller cheaper model → fine-tune. Always justify with eval numbers and cost."],
    ["Interview: your RAG app gives wrong answers. How do you debug it ?","Separate retrieval from generation: check recall@k on gold chunks first. If retrieval is fine, check faithfulness and the prompt. Fix the stage that fails, and add the case to the eval."],
    ["Interview: latency is too high. What are your levers ?","Streaming, a smaller or routed model, prompt caching, shorter context, quantization, speculative decoding, batching, and running steps in parallel."],
    ["Interview: walk me through training a model from scratch.","Data (collect, dedupe, filter) → tokenizer → architecture + memory math → distributed training with monitoring → eval → post-training (SFT, preference/RL) → eval → quantize + serve."],
  ]
},
]);
