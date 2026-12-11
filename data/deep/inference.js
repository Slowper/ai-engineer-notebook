/* Deep dives — Inference, Quantization + Serving (parent: inference). Hardware numbers are approximate. */
(function(){
const INK="#111111", PINK="#111111";
const mk=id=>`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>`;
const rbox=(x,y,w,h,t,hl,fs)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${hl?'#ededf0':'#fff'}" stroke="${hl?PINK:INK}" stroke-width="2"/><text x="${x+w/2}" y="${y+h/2+5}" font-size="${fs||14}" text-anchor="middle">${t}</text>`;

/* timeline: queue → prefill → decode ticks */
const timeSVG = (()=>{
  let s=`<svg width="660" height="175" viewBox="0 0 660 175" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-inf1')}
  <line x1="20" y1="110" x2="640" y2="110" stroke="${INK}" stroke-width="2" marker-end="url(#ah-inf1)"/>
  <text x="630" y="132" font-size="13" text-anchor="end">time</text>
  <text x="22" y="40" font-size="13">request</text><path d="M30 46 L30 104" stroke="${INK}" stroke-width="2" marker-end="url(#ah-inf1)"/>
  <rect x="34" y="78" width="46" height="28" rx="5" fill="#f4f4f5" stroke="#d4d4d8" stroke-dasharray="3 3"/><text x="57" y="97" font-size="12.5" text-anchor="middle">queue</text>
  ${rbox(84,62,170,44,"prefill : whole prompt",true)}
  <text x="169" y="54" font-size="12.5" text-anchor="middle">compute-bound</text>`;
  for(let i=0;i<9;i++){ const x=262+i*38; s+=rbox(x,78,30,28,"t"+(i+1),false,12.5); }
  s+=`<text x="430" y="68" font-size="12.5" text-anchor="middle">decode : 1 token per step · memory-bound</text>`;
  s+=`<path d="M30 140 L290 140" stroke="${PINK}" stroke-width="2"/><path d="M30 134 L30 146 M290 134 L290 146" stroke="${PINK}" stroke-width="2"/>`;
  s+=`<text x="160" y="162" font-size="14" text-anchor="middle" fill="${PINK}">TTFT (queue + prefill + 1st token)</text>`;
  s+=`<path d="M300 140 L330 140" stroke="${INK}" stroke-width="2"/><path d="M300 134 L300 146 M330 134 L330 146" stroke="${INK}" stroke-width="2"/>`;
  s+=`<text x="345" y="162" font-size="14">TPOT = gap between tokens</text></svg>`;
  return s;
})();

/* static vs continuous batching : 4 slots × 12 steps */
const batchSVG = (()=>{
  const C=21, R=24, cols=12;
  const panel=(ox,title,rows)=>{
    let s=`<text x="${ox+cols*C/2+20}" y="16" font-size="14.5" font-weight="700" text-anchor="middle">${title}</text>`;
    rows.forEach((segs,r)=>{ const y=26+r*R; s+=`<text x="${ox+10}" y="${y+16}" font-size="12" text-anchor="middle">${r+1}</text>`;
      for(let t=0;t<cols;t++){ const seg=segs.find(g=>t>=g[1]&&t<g[1]+g[2]);
        s+=`<rect x="${ox+22+t*C}" y="${y}" width="${C-3}" height="${R-4}" rx="3" fill="${seg?(seg[3]?'#ededf0':'#fff'):'#f4f4f5'}" stroke="${seg?(seg[3]?PINK:INK):'#d4d4d8'}" stroke-width="${seg?1.6:1}"${seg?'':' stroke-dasharray="3 3"'}/>`;
        if(seg&&t===seg[1]) s+=`<text x="${ox+22+t*C+(C-3)/2}" y="${y+15}" font-size="12" text-anchor="middle">${seg[0]}</text>`; } });
    return s; };
  let s=`<svg width="660" height="170" viewBox="0 0 660 170" font-family="Balsamiq Sans, sans-serif" fill="${INK}">`;
  s+=panel(0,"static batching",[[["A",0,3]],[["B",0,8]],[["C",0,5]],[["D",0,2]]]);
  s+=panel(330,"continuous batching",[[["A",0,3],["E",3,6,1]],[["B",0,8],["H",8,4,1]],[["C",0,5],["G",5,7,1]],[["D",0,2],["F",2,9,1]]]);
  s+=`<text x="150" y="146" font-size="12.5" text-anchor="middle">E, F, G, H wait until B finishes at step 8</text>`;
  s+=`<text x="480" y="146" font-size="12.5" text-anchor="middle">a new request joins the moment a slot frees</text>`;
  s+=`<text x="330" y="166" font-size="12.5" text-anchor="middle">grey dashed = idle slot (wasted GPU) · shaded = requests admitted mid-flight</text></svg>`;
  return s;
})();

/* PagedAttention block table */
const pageSVG = (()=>{
  let s=`<svg width="660" height="185" viewBox="0 0 660 185" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-inf4')}
  <text x="80" y="18" font-size="14" font-weight="700" text-anchor="middle">sequence A (logical)</text>`;
  ["blk 0","blk 1","blk 2"].forEach((b,i)=>{ s+=rbox(30,30+i*46,100,36,b+(i===2?" (part full)":""),false,12.5); });
  s+=`<text x="270" y="18" font-size="14" font-weight="700" text-anchor="middle">block table</text>`;
  [["0 → 7"],["1 → 2"],["2 → 11"]].forEach((b,i)=>{ s+=rbox(215,30+i*46,110,36,b[0],false,14); });
  s+=`<text x="510" y="18" font-size="14" font-weight="700" text-anchor="middle">GPU KV memory (physical blocks)</text>`;
  const used={7:1,2:1,11:1}, other={0:1,4:1,5:1,9:1,13:1};
  for(let i=0;i<16;i++){ const x=390+(i%4)*60, y=30+Math.floor(i/4)*36;
    s+=`<rect x="${x}" y="${y}" width="52" height="30" rx="4" fill="${used[i]?'#ededf0':other[i]?'#fff':'#f4f4f5'}" stroke="${used[i]?PINK:other[i]?INK:'#d4d4d8'}" stroke-width="${used[i]||other[i]?1.8:1}"/>`;
    s+=`<text x="${x+26}" y="${y+20}" font-size="12.5" text-anchor="middle">${i}</text>`; }
  s+=`<g stroke="${INK}" stroke-width="1.8" fill="none" marker-end="url(#ah-inf4)"><path d="M130 48 L213 48"/><path d="M130 94 L213 94"/><path d="M130 140 L213 140"/>
    <path d="M325 48 C 400 30, 520 150, 568 82"/><path d="M325 94 C 360 80, 470 0, 498 30"/><path d="M325 140 C 400 165, 560 160, 598 136"/></g>
  <text x="510" y="182" font-size="12.5" text-anchor="middle">shaded = A's blocks · white = other sequences · grey = free</text></svg>`;
  return s;
})();

/* speculative decoding : draft 4, verify in one pass */
const specSVG = (()=>{
  const draft=["the","cat","sat","on"], ok=[1,1,1,0];
  let s=`<svg width="660" height="180" viewBox="0 0 660 180" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-inf5')}
  <text x="10" y="40" font-size="14" font-weight="700">small draft</text><text x="10" y="56" font-size="12.5">4 fast steps</text>`;
  draft.forEach((w,i)=>{ s+=rbox(120+i*80,22,68,34,w,false,15); if(i) s+=`<path d="M${120+i*80-11} 39 L${120+i*80-2} 39" stroke="${INK}" stroke-width="1.6" marker-end="url(#ah-inf5)"/>`; });
  s+=rbox(120,82,308,34,"big target model : ONE forward pass over all 4",true,14);
  s+=`<path d="M274 58 L274 80" stroke="${INK}" stroke-width="2" marker-end="url(#ah-inf5)"/>`;
  s+=`<text x="10" y="150" font-size="14" font-weight="700">result</text>`;
  draft.forEach((w,i)=>{ s+=rbox(120+i*80,130,68,34,w+(ok[i]?" ✓":" ✗"),!ok[i],15); });
  s+=rbox(440,130,92,34,"down (fix)",true,14);
  s+=`<text x="545" y="40" font-size="13">3 accepted +</text><text x="545" y="58" font-size="13">1 from target</text><text x="545" y="76" font-size="13">= 4 tokens for</text><text x="545" y="94" font-size="13">1 big pass</text>`;
  return s+`</svg>`;
})();

window.PAGES = (window.PAGES || []).concat([
{ id:"inf-prefill", parent:"inference", title:"Prefill vs Decode",
  blocks:[
    {h:"The key idea :", text:"Generation has two phases with opposite bottlenecks. Prefill pushes the whole prompt through in parallel — big matmuls, compute-bound. Decode makes one token per step and must read every weight to do it — memory-bound.",
     svg:timeSVG},
    {h:"Side by side :", table:[["","Prefill","Decode"],
      ["Tokens per forward pass","the whole prompt (e.g. 2,000)","1 per sequence"],
      ["FLOPs per weight byte","≈ prompt length","≈ 1 at batch 1"],
      ["Bottleneck","compute (TFLOPS)","memory bandwidth (TB/s)"],
      ["User feels it as","TTFT","TPOT (streaming speed)"]]},
    {h:"Worked : Llama-class 8B in bf16 on one H100 (approx.)", bullets:[
      ["Decode ceiling","each token reads all 16 GB of weights : 3.35 TB/s ÷ 16 GB ≈ 209 → at most ~200 tokens/s (~5 ms/token) for batch 1. Real numbers are lower."],
      ["Prefill","2,000 tokens × 2 × 8·10⁹ FLOPs = 3.2·10¹³ FLOPs ÷ 989 TFLOPS ≈ 32 ms ideal ; ~65 ms at 50 % utilization."],
      ["Batching","32 sequences decoding together share one weight read → up to ~32× the throughput, nearly the same TPOT, until KV-cache reads and compute catch up."]],
     formula:"end-to-end latency ≈ TTFT + TPOT × (output tokens − 1)"},
  ],
  facts:["Long prompts hurt TTFT; long outputs hurt total latency — optimize the one your users feel.","Chunked prefill splits long prompts so they don't stall other users' decode steps.","Some systems run prefill and decode on different GPUs (disaggregated serving)."]
},
{ id:"inf-kv", parent:"inference", title:"KV Cache Math",
  blocks:[
    {h:"The key idea :", text:"Every past token's keys and values are needed for every new token. Recomputing them would make each step cost the whole sequence again, so they're cached — and the cache is often bigger than the weights.",
     formula:"KV bytes per token = 2 (K and V) · L layers · H_kv heads · d_head · bytes per value"},
    {h:"Worked : Llama 3 8B (L = 32, H_kv = 8, d_head = 128, bf16)", bullets:[
      ["Per token","2 · 32 · 8 · 128 · 2 B = 131,072 B = 128 KiB"],
      ["8K context","128 KiB × 8,192 = 1 GiB per sequence"]],
     table:[["Model","L","H_kv","Per token","At 8K tokens"],
      ["Llama 3 8B (GQA)","32","8","128 KiB","1 GiB"],
      ["same, no GQA (32 KV heads)","32","32","512 KiB","4 GiB"],
      ["Llama 3 70B (GQA)","80","8","320 KiB","2.5 GiB"]]},
    {h:"Batch size vs memory (8B model, 8K context, bf16) :", table:[["Concurrent sequences","KV cache","+ ~15 GiB weights"],
      ["1","1 GiB","~16 GiB"],["8","8 GiB","~23 GiB"],["32","32 GiB","~47 GiB"],["64","64 GiB","~79 GiB → too much for an 80 GB GPU"]],
     rule:"At long context, the KV cache — not the weights — caps how many users fit on a GPU."},
    {h:"Ways to shrink it :", bullets:[
      ["GQA / MQA","share K and V across query heads (Llama 3 8B : 32 query heads, 8 KV heads → 4× smaller)."],
      ["FP8 KV cache","1 byte per value → half of bf16."],
      ["Sliding window / MLA","cap the window, or store a compressed latent instead of full K, V."]]},
  ],
  facts:["The cache grows linearly with tokens; attention compute per new token does too.","Weights are shared by all users; the KV cache is per user.","Evicting or offloading KV blocks to CPU lets servers survive bursts."]
},
{ id:"inf-quant", parent:"inference", title:"Quantization",
  blocks:[
    {h:"The key idea :", text:"Store weights in fewer bits with a scale factor, multiply back on the fly. Decode is memory-bound, so 4× fewer bytes ≈ up to 4× faster tokens, not just less memory.",
     formula:"s = max|w| / (2^(b−1) − 1)     q = round(w / s)     ŵ = q · s"},
    {h:"Worked : w = [0.12, −0.50, 0.33, 0.04]", table:[["","Scale s","q (integers)","ŵ = q · s","Max error"],
      ["int8 (±127)","0.50 / 127 = 0.00394","[30, −127, 84, 10]","[0.118, −0.500, 0.331, 0.039]","0.002"],
      ["int4 (±7)","0.50 / 7 = 0.0714","[2, −7, 5, 1]","[0.143, −0.500, 0.357, 0.071]","0.031"]],
     after:"One big weight sets the scale for everyone. That's why scales are per channel or per group (e.g. 128 weights) : a 16-bit scale per 128 weights adds only 16/128 = 0.125 bits per weight."},
    {h:"The methods :", table:[["Method","How","Typical use"],
      ["GPTQ","layer by layer, fixes rounding error using 2nd-order (Hessian) info ; calibration data","4-bit GPU serving"],
      ["AWQ","finds the weight channels that big activations hit and scales them to protect them","4-bit GPU serving (vLLM)"],
      ["GGUF (llama.cpp)","file format with k-quants (Q4_K_M, Q8_0, …)","CPU, Mac, laptops"],
      ["bitsandbytes","on-the-fly int8 (LLM.int8) and NF4, no calibration","QLoRA training, quick tests"],
      ["FP8 (W8A8)","weights + activations in 8-bit float","H100-class serving"]]},
    {h:"Memory : an 8B model", table:[["Format","Weights","Decode ceiling on 3.35 TB/s (approx.)"],
      ["bf16","~16 GB","~200 tok/s"],["int8","~8 GB","~400 tok/s"],["int4 (g128)","~4.1 GB + extras (files ~4.5–5.5 GB)","~800 tok/s"]],
     rule:"Always re-run your eval after quantizing. 8-bit is usually near-lossless; 4-bit costs a little, more on small models and math / code."},
  ],
  facts:["Weight-only quantization speeds decode; W8A8 / FP8 also speeds compute-bound prefill.","A few activation channels carry huge outliers — the main reason naive int8 activations fail.","Quantizing the KV cache is separate from quantizing the weights."]
},
{ id:"inf-batch", parent:"inference", title:"Batching + PagedAttention",
  blocks:[
    {h:"Static vs continuous batching :", svg:batchSVG,
     text:"Requests finish at different lengths. Static batching waits for the slowest one. Continuous (in-flight) batching re-forms the batch at every decode step, so finished slots are refilled immediately."},
    {h:"PagedAttention : virtual memory for the KV cache", svg:pageSVG,
     text:"The KV cache is cut into fixed blocks (vLLM default : 16 tokens). A per-sequence block table maps logical blocks to any free physical block — exactly like OS pages. No big contiguous reservation needed."},
    {h:"Worked : a 1,000-token sequence", table:[["Approach","Slots reserved","Wasted"],
      ["Pre-reserve max length 8,192","8,192","7,192 (88 %)"],
      ["Paged, 16-token blocks","⌈1000 / 16⌉ = 63 blocks = 1,008","8 (< 1 %)"]],
     after:"The vLLM paper measured older systems using only ~20–40 % of reserved KV memory for real tokens. Less waste = bigger batches = more throughput."},
    {h:"Prefix caching :", bullets:[
      "Requests sharing a prefix (system prompt, few-shot examples, a long document) point to the same KV blocks — computed once.",
      "Blocks are ref-counted; copy-on-write when a sequence diverges (also used for parallel sampling).",
      "Put stable content first in prompts so the shared prefix is as long as possible."]},
  ],
  facts:["Continuous batching is the single biggest throughput win over naive serving.","Prefix caching cuts TTFT for repeated long prompts (RAG, agents, chat history).","vLLM, SGLang and TensorRT-LLM all implement paged KV + continuous batching."]
},
{ id:"inf-spec", parent:"inference", title:"Speculative Decoding + Serving Metrics",
  blocks:[
    {h:"Draft, then verify :", svg:specSVG,
     text:"Decode is memory-bound, so checking 4 tokens in one big-model pass costs about the same as generating 1. A cheap draft (small model, n-gram lookup, or extra heads) guesses ahead; the target verifies all guesses at once."},
    {h:"Why the output is exact :", bullets:[
      ["Accept","draft token x with probability min(1, p(x) / q(x)) — p = target, q = draft."],
      ["Reject","resample from the leftover max(0, p − q), normalized. The result is distributed exactly as the target's own samples."],
      ["Speed-up","with acceptance rate α and k drafts, expected tokens per target pass = (1 − α^(k+1)) / (1 − α). α = 0.8, k = 4 → 3.36 ; α = 0.6 → 2.31."]]},
    {h:"Serving metrics :", table:[["Metric","Definition","Why"],
      ["TTFT","arrival → first token (queue + prefill)","chat feels responsive"],
      ["TPOT / ITL","time between output tokens","streaming speed"],
      ["E2E latency","TTFT + TPOT × (n − 1)","agents, batch jobs"],
      ["Throughput","output tokens/s over all requests","cost per token"],
      ["p50 / p95 / p99","latency percentiles","the tail is what users remember"],
      ["Goodput","requests/s that meet the SLO (e.g. TTFT < 1 s and TPOT < 50 ms)","real usable capacity"]]},
    {h:"Serve + measure :", code:
`vllm serve meta-llama/Llama-3.1-8B-Instruct \\
  --max-model-len 8192 --gpu-memory-utilization 0.90 \\
  --enable-prefix-caching \\
  --speculative-config '{"model": "meta-llama/Llama-3.2-1B-Instruct",
                         "num_speculative_tokens": 4}'

import time
from openai import OpenAI
client = OpenAI(base_url="http://localhost:8000/v1", api_key="x")
t0, first, n = time.perf_counter(), None, 0
stream = client.chat.completions.create(
    model="meta-llama/Llama-3.1-8B-Instruct", max_tokens=256,
    messages=[{"role": "user", "content": "Explain KV caching."}],
    stream=True)
for chunk in stream:
    if chunk.choices and chunk.choices[0].delta.content:
        first = first or time.perf_counter()
        n += 1                          # ≈ 1 token per chunk
tpot = (time.perf_counter() - first) / max(n - 1, 1)
print(f"TTFT {first - t0:.3f} s · TPOT {tpot * 1000:.1f} ms")`},
  ],
  facts:["Speculative decoding helps most at low batch sizes, where the GPU has spare compute.","Draft and target must share a tokenizer.","Benchmark at realistic concurrency — single-request numbers hide queueing."]
},
]);
})();
