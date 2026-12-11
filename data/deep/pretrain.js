/* Deep dives — Tokenizers + Pre-training (parent: pretrain). */
(function(){
const INK="#111111", PINK="#111111";
const box=(x,y,w,h,t,sub,hl)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${hl?'#ededf0':'#fff'}" stroke="${hl?PINK:INK}" stroke-width="2.2"/>`+
  `<text x="${x+w/2}" y="${y+(sub?h/2-2:h/2+6)}" font-size="16" text-anchor="middle" font-weight="700">${t}</text>`+
  (sub?`<text x="${x+w/2}" y="${y+h/2+16}" font-size="12.5" text-anchor="middle">${sub}</text>`:'');

/* data pipeline: snake, row 1 left→right, row 2 right→left */
const pipeSVG = (()=>{
  const W=135, G=30, X0=15, H=56;
  const r1=[["Crawl","Common Crawl WARCs"],["URL filter","adult / spam blocklists"],["Extract text","HTML → text"],["Language ID","fastText, keep en"]];
  const r2=[["Quality filter","rules + classifier"],["MinHash dedup","near-duplicates out"],["PII removal","emails, IPs masked"],["Mix + tokenize","domain weights"]];
  let s=`<svg width="660" height="200" viewBox="0 0 660 200" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">
  <defs><marker id="ah-pre1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>`;
  r1.forEach((b,i)=>{ s+=box(X0+i*(W+G),15,W,H,b[0],b[1]); });
  r2.forEach((b,i)=>{ const x=X0+(3-i)*(W+G); s+=box(x,125,W,H,b[0],b[1],i===3); });
  s+=`<g stroke="${INK}" stroke-width="2" fill="none" marker-end="url(#ah-pre1)">`;
  for(let i=0;i<3;i++){ const x=X0+i*(W+G)+W; s+=`<path d="M${x+2} 43 L${x+G-3} 43"/>`; s+=`<path d="M${x+G-2} 153 L${x+3} 153"/>`; }
  s+=`<path d="M${X0+3*(W+G)+W/2} 73 L${X0+3*(W+G)+W/2} 122"/></g></svg>`;
  return s;
})();

/* tokens per parameter, log scale */
const tppSVG = (()=>{
  const x0=190, dec=118, rows=[["GPT-3 175B","300B tok",1.7],["Chinchilla 70B","1.4T tok",20],["Llama 2 7B","2T tok",286],["Llama 3 8B","15T tok",1875]];
  let s=`<svg width="660" height="205" viewBox="0 0 660 205" font-family="Balsamiq Sans, sans-serif" fill="${INK}">`;
  [1,10,100,1000].forEach((v,i)=>{ const x=x0+i*dec; s+=`<line x1="${x}" y1="10" x2="${x}" y2="168" stroke="#d4d4d8" stroke-width="1"/><text x="${x}" y="186" font-size="13" text-anchor="middle">${v}</text>`; });
  rows.forEach((r,i)=>{ const y=18+i*38, w=dec*Math.log10(r[2]);
    s+=`<text x="${x0-12}" y="${y+12}" font-size="14.5" text-anchor="end" font-weight="700">${r[0]}</text><text x="${x0-12}" y="${y+27}" font-size="12" text-anchor="end">${r[1]}</text>`;
    s+=`<rect x="${x0}" y="${y+2}" width="${w}" height="24" rx="5" fill="${i===1?'#ededf0':'#fff'}" stroke="${i===1?PINK:INK}" stroke-width="2"/>`;
    s+=`<text x="${x0+w+8}" y="${y+20}" font-size="14">${r[2].toLocaleString('en-US')}</text>`; });
  const xc=x0+dec*Math.log10(20);
  s+=`<line x1="${xc}" y1="8" x2="${xc}" y2="168" stroke="${PINK}" stroke-width="2" stroke-dasharray="5 4"/>`;
  s+=`<text x="${x0+1.5*dec}" y="202" font-size="13" text-anchor="middle">tokens per parameter (log scale) · dashed line = Chinchilla 20</text></svg>`;
  return s;
})();

/* warmup + cosine LR schedule */
const lrSVG = (()=>{
  const X=60, Y=20, W=560, H=130, T=100, Tw=8, mn=0.1;
  const lr=t=> t<Tw ? t/Tw : mn+0.5*(1-mn)*(1+Math.cos(Math.PI*(t-Tw)/(T-Tw)));
  let d=""; for(let t=0;t<=T;t+=0.5){ d+=(t?" L":"M")+(X+W*t/T).toFixed(1)+" "+(Y+H*(1-lr(t))).toFixed(1); }
  return `<svg width="660" height="200" viewBox="0 0 660 200" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">
  <line x1="${X}" y1="${Y+H}" x2="${X+W+10}" y2="${Y+H}" stroke="${INK}" stroke-width="2"/><line x1="${X}" y1="${Y-8}" x2="${X}" y2="${Y+H}" stroke="${INK}" stroke-width="2"/>
  <text x="${X-8}" y="${Y+5}" font-size="13" text-anchor="end">max</text><text x="${X-8}" y="${Y+H*(1-mn)+5}" font-size="13" text-anchor="end">min</text>
  <line x1="${X}" y1="${Y+H*(1-mn)}" x2="${X+W}" y2="${Y+H*(1-mn)}" stroke="#d4d4d8" stroke-width="1.5" stroke-dasharray="4 4"/>
  <path d="${d}" fill="none" stroke="${PINK}" stroke-width="2.6"/>
  <text x="${X+W*Tw/T+8}" y="${Y+H*0.6}" font-size="13">warmup</text>
  <text x="${X+W*0.56}" y="${Y+H*0.24}" font-size="14">cosine decay</text>
  <text x="${X+W*0.22}" y="${Y+H*(1-mn)-6}" font-size="13">min = 10 % of max</text>
  <text x="${X+W/2}" y="${Y+H+24}" font-size="13" text-anchor="middle">training step →   (warmup stretched here so it's visible)</text>
  <text x="18" y="${Y+H/2}" font-size="13" transform="rotate(-90 18 ${Y+H/2})" text-anchor="middle">LR</text></svg>`;
})();

window.PAGES = (window.PAGES || []).concat([
{ id:"pre-bpe", parent:"pretrain", title:"BPE — Step by Step",
  blocks:[
    {h:"The key idea :", text:"Start from single characters (bytes). Count every adjacent pair in the corpus, merge the most frequent pair into a new token, repeat. The list of merges IS the tokenizer."},
    {h:"Worked example : low ×5, lower ×2, lowest ×3", table:[["Merge","Pair counts before the merge","Winner","\"lowest\" becomes"],
      ["start","—","—","l o w e s t"],
      ["1","l o 10 · o w 10 · w e 5 · e s 3 · s t 3 · e r 2","l + o → lo (tie, take first)","lo w e s t"],
      ["2","lo w 10 · w e 5 · e s 3 · s t 3 · e r 2","lo + w → low","low e s t"],
      ["3","low e 5 · e s 3 · s t 3 · e r 2","low + e → lowe","lowe s t"]],
     after:"Counts are weighted by word frequency: \"l o\" appears in all 10 words. To encode new text, replay the merges in the same order."},
    {h:"Byte-level BPE (GPT-2, Llama 3) :", bullets:[
      ["Base vocab","the 256 possible bytes. Any string is encodable — no <unk> token ever."],
      ["UTF-8","\"é\" = 2 bytes (C3 A9), most emoji = 4 bytes. Rare scripts cost more tokens."],
      ["Pre-split","a regex first cuts text into words / numbers / punctuation, so merges never cross those borders."]]},
    {h:"Vocab size trade-off :", table:[["Tokenizer","Vocab","Note"],
      ["Llama 2","32,000","SentencePiece BPE"],
      ["GPT-2","50,257","256 bytes + 50,000 merges + <|endoftext|>"],
      ["Llama 3","128,256","128K tokens + 256 special ; 3.17 → 3.94 chars/token on English vs Llama 2"]],
     rule:"Bigger vocab = shorter sequences, but a bigger V × d embedding. GPT-2 124M : 50,257 × 768 ≈ 38.6M params (~31 % of the model!). Llama 3 8B : 128,256 × 4096 ≈ 525M per matrix."},
  ],
  facts:["English averages roughly 4 characters per token with GPT-style tokenizers.","Numbers, code indentation and non-English text are where tokenizers hurt most.","Train a tokenizer once, before pre-training — changing it later means re-learning embeddings."]
},
{ id:"pre-data", parent:"pretrain", title:"The Pre-training Data Pipeline",
  blocks:[
    {h:"From crawl to training tokens :", svg:pipeSVG, after:"Each stage throws data away. Most of the raw crawl never reaches the model."},
    {h:"MinHash dedup — the math :", text:"Turn each document into a set of word 5-grams (shingles). Similarity = Jaccard J = |A ∩ B| / |A ∪ B|. A MinHash signature has the property P[minhash(A) = minhash(B)] = J, so we compare short signatures instead of whole documents.",
     formula:"P(flagged) = 1 − (1 − J^r)^b",
     table:[["Jaccard J","b = 14 bands, r = 8 rows (112 hashes)"],["0.50","≈ 5 % flagged"],["0.75","≈ 77 % flagged"],["0.90","≈ 99.96 % flagged"]],
     after:"Banding turns a smooth similarity into a sharp threshold : near-copies get caught, merely similar pages survive."},
    {h:"Quality classifiers (the FineWeb-Edu idea) :", bullets:[
      "An LLM (Llama-3-70B-Instruct) scored ~450K web pages 0–5 for educational value.",
      "A small, cheap classifier was trained on those labels and run over all of FineWeb.",
      "Keeping score ≥ 3 left ~1.3T tokens that beat the full 15T set on knowledge and reasoning benchmarks."]},
    {h:"Mixing — Llama 3's final data mix :", table:[["Domain","Share of tokens"],["General knowledge","~50 %"],["Math + reasoning","~25 %"],["Code","~17 %"],["Multilingual","~8 %"]]},
  ],
  facts:["Dedup also stops benchmark test sets leaking into training (decontamination).","Heuristic filters (Gopher / C4 rules) drop pages with too few words, too many symbols, or repeated lines.","High-quality data is often upweighted again at the end of training (annealing)."]
},
{ id:"pre-scaling", parent:"pretrain", title:"Scaling Laws + Chinchilla Math",
  blocks:[
    {h:"The key idea :", text:"Training compute is almost fully decided by two numbers : parameters N and tokens D. Each token costs ~2N FLOPs forward and ~4N backward.",
     formula:"C ≈ 6 · N · D   FLOPs"},
    {h:"Worked example :", bullets:[
      ["1B params × 20B tokens","6 × 10⁹ × 2·10¹⁰ = 1.2·10²⁰ FLOPs."],
      ["On one H100","~989 TFLOPS dense bf16 (approx.) at 40 % utilization ≈ 4·10¹⁴ FLOP/s → ~84 GPU-hours."],
      ["Compute-optimal (Chinchilla)","D ≈ 20 N. Put in C = 6·N·20N = 120 N² → N ≈ √(C / 120). For C = 1.2·10²⁰ : N = 10⁹, D = 2·10¹⁰. ✓"]]},
    {h:"The loss law (Chinchilla fit) :", formula:"L(N, D) = E + A / N^α + B / D^β",
     after:"Paper's fit : E = 1.69 (irreducible), A = 406.4, B = 410.7, α = 0.34, β = 0.28. Both terms shrink as a power law — doubling either helps, but with diminishing returns."},
    {h:"Real models vs the 20× rule :", svg:tppSVG,
     table:[["Model","N × D","C = 6ND"],["Chinchilla","70B × 1.4T","≈ 5.9·10²³"],["Llama 3 8B","8B × 15T","≈ 7.2·10²³"],["Llama 3 405B","405B × 15.6T","≈ 3.8·10²⁵"]],
     rule:"Modern models over-train on purpose : a small model trained far past 20 tokens/param is cheaper to serve forever. Chinchilla optimizes training compute, not inference cost."},
  ],
  facts:["Same compute, very different models : Llama 3 8B used more FLOPs than Chinchilla 70B.","Scaling laws predict loss well; they predict specific downstream skills much less reliably.","Fit your own law on small runs (e.g. 10M–300M params) before spending big compute."]
},
{ id:"pre-stability", parent:"pretrain", title:"Training Stability",
  blocks:[
    {h:"The LR schedule : warmup + cosine", svg:lrSVG,
     formula:"lr = lr_min + ½ (lr_max − lr_min)(1 + cos πp)",
     after:"p = (t − T_w) / (T − T_w) = share of post-warmup steps done. Warmup (a few hundred to a few thousand steps) lets Adam's moment estimates settle before big updates. GPT-2-small-style runs use lr_max ≈ 6e-4."},
    {h:"The standard safety belts :", bullets:[
      ["Grad clipping","if ‖g‖ > 1.0, rescale g ← g · 1.0 / ‖g‖. One bad batch can't throw the weights far."],
      ["AdamW","β₁ = 0.9, β₂ = 0.95 (lower β₂ reacts faster to gradient changes), weight decay 0.1."],
      ["bf16","same 8 exponent bits as fp32 → same range, no loss scaling needed."],
      ["fp16","max value 65,504 → small grads underflow, so the loss is multiplied by a scale factor S before backward, and grads divided by S after."],
      ["z-loss","adds 1e-4 · (log Z)² (PaLM) to keep softmax logits from drifting huge."]]},
    {h:"Loss-spike playbook :", table:[["Symptom","Likely cause","Fix"],
      ["Spike, then recovers","bad / weird batch","log batch ids, skip those batches"],
      ["Spike, doesn't recover","LR too high, instability","roll back to checkpoint, lower LR, skip data"],
      ["Grad norm creeping up","logits / attention growing","z-loss, QK-norm, lower LR"],
      ["NaN / inf","fp16 overflow, divide by 0","bf16, check loss scale, check data"],
      ["Loss flat from start","LR too low, bug","overfit one batch first"]]},
  ],
  facts:["Always log grad norm next to loss — it usually warns you before the spike.","Save checkpoints often enough that a rollback costs hours, not days.","WSD (warmup-stable-decay) is a popular alternative : constant LR, then a short final decay."]
},
{ id:"pre-code", parent:"pretrain", title:"Pre-training in Code (GPT-2 124M)",
  blocks:[
    {h:"The training loop :", code:
`torch.set_float32_matmul_precision("high")   # TF32 matmuls
B, T = 16, 1024                # micro-batch : 16 seqs × 1024 tok
total = 524_288                # 2**19 ≈ 0.5M tokens per step
accum = total // (B * T * world)   # 1 GPU → 32 ; 8 GPUs → 4
model = GPT(GPTConfig(vocab_size=50304)).cuda()   # 50257 padded
model = torch.compile(model)
opt = torch.optim.AdamW(model.parameters(), lr=6e-4,
        betas=(0.9, 0.95), weight_decay=0.1, fused=True)
for step in range(max_steps):
    for micro in range(accum):
        x, y = loader.next_batch()             # (B, T) token ids
        with torch.autocast("cuda", dtype=torch.bfloat16):
            logits, loss = model(x, y)
        (loss / accum).backward()   # mean over micro-steps
    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    for g in opt.param_groups: g["lr"] = get_lr(step)
    opt.step(); opt.zero_grad(set_to_none=True)`,
     after:"With DDP, wrap in model.no_sync() for all but the last micro-step so gradients are all-reduced once per step."},
    {h:"Worked numbers : 10B tokens of FineWeb-Edu", table:[["Quantity","Math","Value"],
      ["Grad accumulation (1 GPU)","524,288 / (16 × 1024)","32 micro-steps"],
      ["Optimizer steps","10¹⁰ / 524,288","≈ 19,073"],
      ["FLOPs per token","6N = 6 × 124M","≈ 7.4·10⁸ (+ ~1.1·10⁸ attention at T = 1024)"],
      ["Total compute","7.44·10⁸ × 10¹⁰","≈ 7.4·10¹⁸ FLOPs"],
      ["8 × A100 at 40 % MFU","8 × 312 TFLOPS × 0.4","≈ 1.0·10¹⁵ FLOP/s"],
      ["Throughput","1.0·10¹⁵ / 7.44·10⁸","≈ 1.3M tokens/s"],
      ["Wall-clock","7.4·10¹⁸ / 1.0·10¹⁵","≈ 2.1 hours"],
      ["Cost (assume $2 / GPU-hour)","8 × 2.1 × $2","≈ $33"]],
     rule:"tokens/sec ≈ (GPUs × peak FLOPS × MFU) / (6N). Measure tokens/sec in your logs and you get MFU for free."},
  ],
  facts:["Padding the vocab to 50,304 (a multiple of 128) makes matmuls hit faster kernels.","Gradient accumulation gives the same gradient as one big batch — just slower.","torch.compile + bf16 + flash attention typically give several-× speedups over naive fp32 eager."]
},
]);
})();
