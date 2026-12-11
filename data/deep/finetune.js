/* Deep dives — Fine-Tuning (parent: finetune). Gold-standard template for all concept pages. */
(function(){
const INK="#111111", PINK="#111111";
/* LoRA shapes: ΔW (d×k) = B (d×r) × A (r×k) */
const loraSVG = `<svg width="640" height="210" viewBox="0 0 640 210" font-family="Balsamiq Sans, sans-serif" fill="${INK}">
  <rect x="20" y="15" width="160" height="160" rx="8" fill="#fff" stroke="${INK}" stroke-width="2.5"/>
  <text x="100" y="102" font-size="26" text-anchor="middle">ΔW</text>
  <text x="100" y="200" font-size="15" text-anchor="middle">d × k  (huge)</text>
  <text x="215" y="102" font-size="28" text-anchor="middle">=</text>
  <rect x="250" y="15" width="26" height="160" rx="5" fill="${INK}"/>
  <text x="263" y="200" font-size="15" text-anchor="middle">B : d × r</text>
  <text x="315" y="102" font-size="26" text-anchor="middle">×</text>
  <rect x="345" y="80" width="170" height="24" rx="5" fill="${INK}"/>
  <text x="430" y="130" font-size="15" text-anchor="middle">A : r × k</text>
  <text x="575" y="80" font-size="17" font-weight="700" text-anchor="middle" fill="${PINK}">r is tiny</text>
  <text x="575" y="102" font-size="15" text-anchor="middle">(4 – 64)</text>
</svg>`;
/* 16×16 grid, 1 black square = r=8 LoRA vs full 4096×4096 */
let grid = `<svg width="230" height="230" viewBox="0 0 230 230">`;
for(let r=0;r<16;r++) for(let c=0;c<16;c++)
  grid += `<rect x="${3+c*14}" y="${3+r*14}" width="12" height="12" rx="1.5" fill="${r===0&&c===0?INK:'#fff'}" stroke="${INK}" stroke-width="1"/>`;
grid += `</svg>`;
/* QLoRA forward pass */
const qloraSVG = `<svg width="660" height="200" viewBox="0 0 660 200" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">
  <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>
  <rect x="10" y="80" width="70" height="40" rx="8" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="45" y="106" font-size="17" text-anchor="middle">x</text>
  <rect x="150" y="20" width="160" height="40" rx="8" fill="#fff" stroke="${INK}" stroke-width="2" stroke-dasharray="6 5"/><text x="230" y="46" font-size="15" text-anchor="middle">W in 4-bit NF4</text>
  <rect x="350" y="20" width="140" height="40" rx="8" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="420" y="46" font-size="15" text-anchor="middle">dequant → bf16</text>
  <rect x="150" y="135" width="160" height="40" rx="8" fill="#ededf0" stroke="${PINK}" stroke-width="2.5"/><text x="230" y="161" font-size="15" text-anchor="middle">B A in bf16</text>
  <text x="230" y="195" font-size="13" text-anchor="middle">gradients only flow into A and B</text>
  <circle cx="540" cy="100" r="14" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="540" y="106" font-size="18" text-anchor="middle">+</text>
  <rect x="585" y="80" width="65" height="40" rx="8" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="617" y="106" font-size="17" text-anchor="middle">h</text>
  <g stroke="${INK}" stroke-width="2" fill="none" marker-end="url(#ah)">
    <path d="M80 92 L148 45"/><path d="M80 108 L148 152"/><path d="M310 40 L348 40"/>
    <path d="M490 45 L528 90"/><path d="M310 155 L527 106"/><path d="M554 100 L583 100"/>
  </g>
</svg>`;

window.PAGES = (window.PAGES || []).concat([
{ id:"ft-sft", parent:"finetune", title:"SFT — Data + Chat Templates",
  blocks:[
    {h:"The key idea :", text:"Supervised fine-tuning is just next-token prediction again — but on curated (prompt → ideal answer) conversations instead of raw web text."},
    {h:"One training example :", code:
`{"messages": [
  {"role": "system",    "content": "You extract invoice fields as JSON."},
  {"role": "user",      "content": "Invoice #4411 from Acme, total $1,250 ..."},
  {"role": "assistant", "content": "{\\"id\\": \\"4411\\", \\"vendor\\": \\"Acme\\", \\"total\\": 1250}"}
]}`},
    {h:"What the model actually sees (Llama 3 template) :", code:
`<|begin_of_text|><|start_header_id|>system<|end_header_id|>

You extract invoice fields as JSON.<|eot_id|><|start_header_id|>user<|end_header_id|>

Invoice #4411 from Acme, total $1,250 ...<|eot_id|><|start_header_id|>assistant<|end_header_id|>

{"id": "4411", "vendor": "Acme", "total": 1250}<|eot_id|>`,
     rule:"Always use tokenizer.apply_chat_template(). A hand-written template that's 1 token off silently ruins quality."},
    {h:"What good SFT data looks like :", table:[["Property","Why it matters"],
      ["Correct","the model copies mistakes as faithfully as answers"],
      ["Consistent format","one style per task, or the model blends them"],
      ["Diverse inputs","covers edge cases, not 1,000 near-duplicates"],
      ["Deduplicated","duplicates = memorization + wasted compute"],
      ["Held-out eval split","never train on what you test on"]]},
  ],
  facts:["LIMA (2023): 1,000 carefully chosen examples were enough for strong chat behavior.","Typical recipe: 1–3 epochs. More epochs on small data → overfitting.","Mix in ~5–10% general data if the model starts forgetting other skills."]
},
{ id:"ft-mask", parent:"finetune", title:"Loss Masking + Packing",
  blocks:[
    {h:"The key idea :", text:"In SFT you only want to learn the answers, not to imitate the user. So the loss is computed only on assistant tokens."},
    {h:"Which tokens count :", diag:[{t:"labels per token", plain:true, flow:[["system","user prompt","assistant answer"]], cap:"label = -100 (ignored) for system + user · real token ids for the answer"}],
     code:
`labels = input_ids.clone()
labels[:answer_start] = -100          # PyTorch CrossEntropyLoss ignores -100
loss = F.cross_entropy(logits[:, :-1].flatten(0, 1),
                       labels[:, 1:].flatten(), ignore_index=-100)`},
    {h:"Packing :", text:"Short examples waste GPU time on padding. Packing concatenates several examples into one full-length sequence.",
     table:[["","Padding","Packing"],["GPU utilization","low on short data","high"],["Speed","baseline","often 2–5× faster on short examples"],["Risk","none","cross-example attention unless masked"]],
     rule:"Pack with per-example attention masks (\"padding-free\" / position_ids reset) so examples can't see each other."},
  ],
  facts:["TRL: assistant_only_loss=True (or a completion-only collator) handles the masking.","Shift by one: the logit at position t predicts the token at t+1.","Check a decoded batch with the labels printed — the #1 SFT debugging step."]
},
{ id:"ft-lora-math", parent:"finetune", title:"The Math Behind LoRA",
  blocks:[
    {h:"The key idea :", text:"The change a model needs for a new task (ΔW) has low rank. So instead of learning a full d × k matrix, learn it as the product of two thin ones.",
     svg: loraSVG, formula:"h = W₀ x + (α / r) · B A x"},
    {h:"The details that matter :", bullets:[
      ["W₀","the pretrained weight. Frozen, never updated."],
      ["Init","A is random, B starts at 0. So BA = 0 and training starts from the exact pretrained model."],
      ["α / r","a scale factor. Keeps the update size steady when you change r."],
      ["Merge","after training, W = W₀ + (α / r) · BA. One matrix again, no extra cost at inference."]]},
  ],
  facts:["Each targeted matrix gets its own A and B pair.","In the original paper, ranks as small as 1–4 already worked well on GPT-3.","Unmerged adapters can be kept separate and switched at runtime."]
},
{ id:"ft-lora-savings", parent:"finetune", title:"Counting the Savings",
  blocks:[
    {h:"Worked example : one layer, d = k = 4096", table:[["Method","Trainable params","% of full"],
      ["Full update","4096 × 4096 = 16,777,216","100 %"],
      ["LoRA r = 8","8 × (4096 + 4096) = 65,536","0.39 %"],
      ["LoRA r = 16","16 × 8192 = 131,072","0.78 %"],
      ["LoRA r = 64","64 × 8192 = 524,288","3.1 %"]]},
    {diag:[{svg:grid},{t:"One 4096 × 4096 layer :", flow:[["full update = 256 squares"],["LoRA (r = 8) = the 1 black square"]], plain:true, cap:"256× fewer trainable params"}]},
    {h:"Rough GPU memory for a 7B model :", table:[["Setup","Base weights","Weights + optimizer"],
      ["Full FT (bf16 + Adam)","14 GB","~112 GB"],
      ["LoRA (bf16 base)","14 GB","~15 GB"],
      ["QLoRA (4-bit base)","~3.5 GB","~5 GB"]],
     after:"Activations come on top of this and grow with batch size and sequence length.",
     rule:"Full FT stores ~16 bytes per param. LoRA stores ~2 bytes per frozen param."},
  ]
},
{ id:"ft-lora-where", parent:"finetune", title:"Where LoRA Goes + Settings",
  blocks:[
    {h:"Target modules in a transformer block :", diag:[
      {t:"Attention", plain:true, flow:[["Wq","Wk","Wv","Wo"]], cap:"2021 paper : q and v only · today : usually all four"},
      {t:"MLP", plain:true, flow:[["up","gate","down"]], cap:"adding MLP layers usually closes the gap to full FT"}]},
    {h:"Hyperparameters :", table:[["Setting","Typical","What it does"],
      ["r (rank)","8 – 64","size of the update ; higher = more capacity"],
      ["α (alpha)","r or 2r","scales the update by α / r"],
      ["dropout","0.05 – 0.1","regularizes the adapter"],
      ["learning rate","1e-4 – 2e-4","higher than full fine-tuning"],
      ["targets","all linear","which matrices get A and B"]],
     rule:"Safe start : r = 16, α = 32, all linear layers. Tune from there."},
    {h:"Picking r :", bullets:[["r = 8 – 16","output format, tone, simple classification."],["r = 32 – 64","harder new skills like code or a new domain."],"Bigger r is not always better. Check eval loss before you raise it."]},
  ]
},
{ id:"ft-qlora", parent:"finetune", title:"QLoRA : LoRA on a 4-bit Model",
  blocks:[
    {h:"How one layer runs :", svg: qloraSVG},
    {h:"The 3 tricks :", bullets:[
      ["NF4","a 4-bit data type built for normally distributed weights."],
      ["Double quantization","the quantization constants are quantized too."],
      ["Paged optimizers","optimizer states spill to CPU RAM instead of crashing on OOM."]],
     rule:"2023 : a 65B model fine-tuned on a single 48 GB GPU."},
    {h:"In code (transformers + peft) :", code:
`bnb = BitsAndBytesConfig(load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True,
        bnb_4bit_compute_dtype=torch.bfloat16)
model = AutoModelForCausalLM.from_pretrained(name,
        quantization_config=bnb)
model = prepare_model_for_kbit_training(model)
cfg = LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05,
        target_modules="all-linear", task_type="CAUSAL_LM")
model = get_peft_model(model, cfg)`},
  ]
},
{ id:"ft-lora-vs", parent:"finetune", title:"LoRA vs Full FT + Variants",
  blocks:[
    {h:"Trade-offs :", table:[["","Full fine-tuning","LoRA"],
      ["Trainable params","100 %","~0.1 – 3 %"],
      ["Checkpoint","whole model (GBs)","adapter (MBs)"],
      ["New knowledge","learns more","learns less"],
      ["Forgetting","forgets more","forgets less"],
      ["Inference cost","same","same after merge"]]},
    {h:"Serving many adapters :", diag:[
      {t:"requests", plain:true, flow:[["Request A → support"],["Request B → legal"],["Request C → code"]]},
      {t:"one GPU", hl:true, flow:[["One base model (loaded once)"]], cap:"adapters swap per request (vLLM multi-LoRA, LoRAX)"}]},
    {h:"Variants worth knowing :", bullets:[
      ["QLoRA","4-bit frozen base, LoRA on top."],
      ["DoRA","splits weights into size and direction, trains both."],
      ["LoRA+","a larger learning rate for B than for A."],
      ["rsLoRA","scales by α / √r so high ranks stay stable."]],
     rule:"LoRA is best for style, format and skills. For new facts, prefer RAG."},
  ]
},
]);
})();
