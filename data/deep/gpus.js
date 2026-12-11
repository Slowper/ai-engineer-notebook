/* Deep dives — GPUs + Distributed Training (parent: gpus). Hardware numbers are approximate. */
(function(){
const INK="#111111", PINK="#111111", LIGHT="#dfe3f5";
const mk=id=>`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>`;

/* roofline, log-log : x = FLOPs/byte 0.1 … 10⁴, y = TFLOPS 0.1 … 2000 */
const roofSVG = (()=>{
  const X=80, Y=15, W=520, H=170, PEAK=989, BW=3.35;
  const lx=v=>X+W*(Math.log10(v)+1)/5, ly=v=>Y+H*(1-(Math.log10(v)+1)/4.3);
  const ridge=PEAK/BW;
  let s=`<svg width="660" height="240" viewBox="0 0 660 240" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">`;
  [0.1,1,10,100,1000,10000].forEach(v=>{ s+=`<line x1="${lx(v)}" y1="${Y}" x2="${lx(v)}" y2="${Y+H}" stroke="#e1e4f2" stroke-width="1"/><text x="${lx(v)}" y="${Y+H+18}" font-size="12.5" text-anchor="middle">${v>=1000?v/1000+'K':v}</text>`; });
  [0.1,1,10,100,1000].forEach(v=>{ s+=`<text x="${X-8}" y="${ly(v)+4}" font-size="12.5" text-anchor="end">${v}</text>`; });
  s+=`<line x1="${X}" y1="${Y+H}" x2="${X+W}" y2="${Y+H}" stroke="${INK}" stroke-width="2"/><line x1="${X}" y1="${Y}" x2="${X}" y2="${Y+H}" stroke="${INK}" stroke-width="2"/>`;
  const x0=0.1/BW*1; // perf = 0.1 TF at AI = 0.1/3.35
  s+=`<path d="M${lx(Math.max(0.1,0.1/BW))} ${ly(0.1*BW>0.1?0.1*BW:0.1)} L${lx(ridge)} ${ly(PEAK)} L${lx(10000)} ${ly(PEAK)}" fill="none" stroke="${PINK}" stroke-width="2.8"/>`;
  s+=`<line x1="${lx(ridge)}" y1="${ly(PEAK)}" x2="${lx(ridge)}" y2="${Y+H}" stroke="${PINK}" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  s+=`<text x="${lx(ridge)+6}" y="${Y+H-8}" font-size="13" fill="${PINK}">ridge ≈ 295</text>`;
  s+=`<text x="${lx(1500)}" y="${ly(PEAK)-8}" font-size="13.5" text-anchor="middle">compute-bound : 989 TFLOPS</text>`;
  s+=`<text x="${lx(1.2)}" y="${ly(30)}" font-size="13.5" transform="rotate(-25 ${lx(1.2)} ${ly(30)})" text-anchor="middle">memory-bound : AI × 3.35 TB/s</text>`;
  [[0.17,"vector add"],[1,"decode b = 1"],[64,"batch 64"],[1365,"4096³ matmul"]].forEach(([ai,l],i)=>{
    const p=Math.min(PEAK,ai*BW), cx=lx(ai), cy=ly(p);
    s+=`<circle cx="${cx}" cy="${cy}" r="5.5" fill="#fff" stroke="${INK}" stroke-width="2.2"/>`;
    s+=`<text x="${cx+(i===3?0:8)}" y="${cy+(i===3?22:18)}" font-size="12.5" text-anchor="${i===3?'middle':'start'}">${l}</text>`; });
  s+=`<text x="${X+W/2}" y="${Y+H+36}" font-size="13" text-anchor="middle">arithmetic intensity (FLOPs / byte, log)</text>`;
  s+=`<text x="22" y="${Y+H/2}" font-size="13" text-anchor="middle" transform="rotate(-90 22 ${Y+H/2})">TFLOPS (log)</text></svg>`;
  return s;
})();

/* 16 bytes per param stacked bar */
const bytesSVG = (()=>{
  const parts=[["bf16 weights",2,0],["bf16 grads",2,0],["fp32 master weights",4,1],["Adam m (fp32)",4,1],["Adam v (fp32)",4,1]];
  let x=20, s=`<svg width="660" height="110" viewBox="0 0 660 110" font-family="Balsamiq Sans, sans-serif" fill="${INK}">`;
  parts.forEach(([l,b,opt])=>{ const w=b*38;
    s+=`<rect x="${x}" y="20" width="${w}" height="44" rx="6" fill="${opt?'#ededf0':'#fff'}" stroke="${opt?PINK:INK}" stroke-width="2.2"/>`;
    s+=`<text x="${x+w/2}" y="${b===2?40:47}" font-size="${b===2?13:14}" text-anchor="middle" font-weight="700">${b} B</text>`;
    if(b===2) s+=`<text x="${x+w/2}" y="56" font-size="11" text-anchor="middle">${l.split(' ')[1]}</text>`;
    else s+=`<text x="${x+w/2}" y="84" font-size="12.5" text-anchor="middle">${l}</text>`;
    x+=w; });
  s+=`<text x="96" y="84" font-size="12.5" text-anchor="middle">bf16 (4 B)</text>`;
  s+=`<text x="${20+10*38}" y="104" font-size="13" text-anchor="middle" fill="${PINK}">optimizer side = 12 B / param (shaded)</text></svg>`;
  return s;
})();

/* bit layouts */
const bitsSVG = (()=>{
  const fm=[["fp32",8,23],["bf16",8,7],["fp16",5,10],["fp8 E4M3",4,3],["fp8 E5M2",5,2]], P=17, X0=96;
  let s=`<svg width="660" height="200" viewBox="0 0 660 200" font-family="Balsamiq Sans, sans-serif" fill="${INK}">`;
  fm.forEach(([n,e,m],r)=>{ const y=10+r*36; let x=X0;
    s+=`<text x="${X0-10}" y="${y+18}" font-size="14.5" text-anchor="end" font-weight="700">${n}</text>`;
    const cell=(c,stroke)=>{ s+=`<rect x="${x}" y="${y}" width="${P-2}" height="24" rx="3" fill="${c}" stroke="${stroke}" stroke-width="1.4"/>`; x+=P; };
    cell('#ededf0',PINK); for(let i=0;i<e;i++) cell(LIGHT,INK); for(let i=0;i<m;i++) cell('#fff',INK);
    s+=`<text x="${x+6}" y="${y+18}" font-size="12.5">1 + ${e} + ${m}</text>`; });
  s+=`<rect x="${X0}" y="188" width="12" height="10" fill="#ededf0" stroke="${PINK}"/><text x="${X0+18}" y="197" font-size="12.5">sign</text>`;
  s+=`<rect x="${X0+70}" y="188" width="12" height="10" fill="${LIGHT}" stroke="${INK}"/><text x="${X0+88}" y="197" font-size="12.5">exponent = range</text>`;
  s+=`<rect x="${X0+215}" y="188" width="12" height="10" fill="#fff" stroke="${INK}"/><text x="${X0+233}" y="197" font-size="12.5">mantissa = precision</text></svg>`;
  return s;
})();

/* GPipe schedule : p = 4 stages, m = 4 micro-batches */
const pipeSVG = (()=>{
  const p=4, m=4, C=34, X0=80, Y0=12, R=30;
  let s=`<svg width="660" height="175" viewBox="0 0 660 175" font-family="Balsamiq Sans, sans-serif" fill="${INK}">`;
  const T=2*(m+p-1);
  for(let st=0;st<p;st++){ const y=Y0+st*R;
    s+=`<text x="${X0-10}" y="${y+18}" font-size="13.5" text-anchor="end">GPU ${st+1}</text>`;
    for(let t=0;t<T;t++){ let lab='', kind=0;
      const f=t-st; if(f>=0&&f<m){lab='F'+(f+1);kind=1;}
      const tb=t-(m+p-1), b=tb-(p-1-st); if(tb>=0&&b>=0&&b<m){lab='B'+(m-b);kind=2;}
      s+=`<rect x="${X0+t*C}" y="${y}" width="${C-3}" height="${R-5}" rx="4" fill="${kind===1?'#fff':kind===2?'#ededf0':'#f4f4f5'}" stroke="${kind===2?PINK:kind?INK:'#d4d4d8'}" stroke-width="${kind?1.8:1}"${kind?'':' stroke-dasharray="3 3"'}/>`;
      if(lab) s+=`<text x="${X0+t*C+(C-3)/2}" y="${y+17}" font-size="12.5" text-anchor="middle">${lab}</text>`; } }
  s+=`<text x="${X0}" y="${Y0+p*R+18}" font-size="13">grey dashed = bubble (idle GPU) · F = forward, B = backward of micro-batch i</text>`;
  s+=`<text x="${X0}" y="${Y0+p*R+38}" font-size="13">p = 4 stages, m = 4 micro-batches → idle fraction 3 / 7 ≈ 43 %</text></svg>`;
  return s;
})();

/* FlashAttention : tiles move HBM → SRAM */
const flashSVG = `<svg width="660" height="215" viewBox="0 0 660 215" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-gpu5')}
  <rect x="10" y="20" width="260" height="175" rx="10" fill="#fff" stroke="${INK}" stroke-width="2.4"/>
  <text x="140" y="44" font-size="16" font-weight="700" text-anchor="middle">HBM — big, slow (~80 GB)</text>
  ${["Q","K","V","O"].map((t,i)=>`<rect x="${28+i*60}" y="62" width="48" height="110" rx="6" fill="${i===3?'#ededf0':'#fff'}" stroke="${i===3?PINK:INK}" stroke-width="2"/><text x="${52+i*60}" y="122" font-size="18" text-anchor="middle">${t}</text>`).join('')}
  ${[0,1,2].map(j=>`<rect x="88" y="${62+j*37}" width="48" height="36" rx="0" fill="none" stroke="${INK}" stroke-width="1" stroke-dasharray="3 3"/><rect x="148" y="${62+j*37}" width="48" height="36" fill="none" stroke="${INK}" stroke-width="1" stroke-dasharray="3 3"/>`).join('')}
  <rect x="400" y="40" width="250" height="135" rx="10" fill="#ededf0" stroke="${PINK}" stroke-width="2.4"/>
  <text x="525" y="64" font-size="16" font-weight="700" text-anchor="middle">SRAM — tiny, fast (per SM)</text>
  <text x="525" y="92" font-size="14" text-anchor="middle">tile Qᵢ · tile Kⱼ · tile Vⱼ</text>
  <text x="525" y="116" font-size="14" text-anchor="middle">Sᵢⱼ = Qᵢ Kⱼᵀ / √d  (small block)</text>
  <text x="525" y="140" font-size="14" text-anchor="middle">update running max m, sum ℓ, Oᵢ</text>
  <text x="525" y="162" font-size="13" text-anchor="middle">N × N never leaves the chip</text>
  <g stroke="${INK}" stroke-width="2" fill="none" marker-end="url(#ah-gpu5)">
    <path d="M272 85 L397 85"/><path d="M397 150 L272 150" stroke="${PINK}"/></g>
  <text x="335" y="76" font-size="13" text-anchor="middle">load tiles</text>
  <text x="335" y="170" font-size="13" text-anchor="middle" fill="${PINK}">write Oᵢ once</text></svg>`;

window.PAGES = (window.PAGES || []).concat([
{ id:"gpu-roofline", parent:"gpus", title:"GPU Anatomy + the Roofline",
  blocks:[
    {h:"The key idea :", text:"A GPU has a huge amount of math and comparatively little memory bandwidth. Whether a kernel is fast depends on how many FLOPs it does per byte it moves."},
    {h:"H100 SXM in numbers (approximate) :", table:[["Part","Size","Why it matters"],
      ["SMs","132, each with 4 tensor cores","tensor cores do the matmuls"],
      ["Registers + SRAM (shared mem / L1)","~256 KB + ~256 KB per SM","fastest memory — where tiles live"],
      ["L2 cache","~50 MB","shared by all SMs"],
      ["HBM3","~80 GB at ~3.35 TB/s","where weights + activations live"],
      ["Peak math","~989 TFLOPS dense bf16","only with big matmuls"]]},
    {h:"Arithmetic intensity + the roofline :", formula:"AI = FLOPs / bytes moved      attainable = min( peak FLOPS ,  AI × bandwidth )",
     svg:roofSVG},
    {h:"Worked : where do real ops land ?", table:[["Op (bf16)","FLOPs","Bytes","AI","Bound"],
      ["vector add, n elements","n","6n (read 2, write 1)","0.17","memory"],
      ["decode : d×d weights × 1 token","2d²","≈ 2d²","≈ 1","memory"],
      ["d×d weights × b tokens (b ≪ d)","2bd²","≈ 2d²","≈ b","memory if b < ~295"],
      ["4096 × 4096 × 4096 matmul","2·4096³","3 · 2·4096²","≈ 1365","compute"]],
     rule:"Ridge point = 989 / 3.35 ≈ 295 FLOPs/byte. At AI = 1 you get at most ~3.35 TFLOPS — about 0.3 % of peak."},
  ],
  facts:["That's why batching helps : more tokens per weight read = higher AI.","Fusing elementwise ops (torch.compile) cuts bytes moved, not FLOPs.","MFU = achieved FLOPs ÷ peak ; 40–50 % is good for big LLM training."]
},
{ id:"gpu-memory", parent:"gpus", title:"Memory Math, Worked",
  blocks:[
    {h:"Mixed-precision Adam : 16 bytes per parameter", svg:bytesSVG,
     after:"7B × 16 B = 112 GB before a single activation — more than one 80 GB GPU."},
    {h:"Weights, by model size :", table:[["Model","Inference bf16 (2 B)","Inference int4 (~0.5 B)","Full FT (16 B)"],
      ["1B","2 GB","~0.5 GB","16 GB"],
      ["7B","14 GB","~3.5 GB","112 GB"],
      ["70B","140 GB","~35 GB","1,120 GB"]],
     after:"Inference adds the KV cache (see the Inference deep dives); int4 adds a little for scales."},
    {h:"Activations — the part that grows :", text:"Rough rule for a GPT-style layer in 16-bit, no recomputation (Korthikanti et al.) : ≈ 34 · s · b · h bytes per layer, plus 5 · a · s² · b if attention scores are materialized (FlashAttention removes that term). s = seq length, b = batch, h = hidden size, a = heads.",
     table:[["Example : h = 4096, L = 32 layers, s = 4096, b = 1","Memory"],
      ["Store all activations : 34 · 4096 · 4096 · 32","≈ 18 GB"],
      ["Full checkpointing : keep only layer inputs, 2 · s · b · h · L","≈ 1.1 GB (+ one layer recomputed at a time)"]],
     rule:"Checkpointing trades ~one extra forward pass (~30 % slower) for most of the activation memory."},
  ],
  facts:["Activations scale with batch × sequence; weights and optimizer states don't.","8-bit Adam cuts the 8 B of moments to ~2 B per param.","Always add 10–20 % headroom for CUDA context, fragmentation and temporary buffers."]
},
{ id:"gpu-formats", parent:"gpus", title:"Number Formats",
  blocks:[
    {h:"The key idea :", text:"Every float is sign × 2^exponent × 1.mantissa. Exponent bits buy range (how big / small), mantissa bits buy precision (how fine the steps are).",
     svg:bitsSVG},
    {h:"The table :", table:[["Format","s / e / m","Max value","Step at 1.0","Typical use"],
      ["fp32","1 / 8 / 23","~3.4·10³⁸","1.2·10⁻⁷","master weights, optimizer"],
      ["tf32","1 / 8 / 10","~3.4·10³⁸","9.8·10⁻⁴","tensor-core matmul mode for fp32"],
      ["bf16","1 / 8 / 7","~3.4·10³⁸","7.8·10⁻³","training default"],
      ["fp16","1 / 5 / 10","65,504","9.8·10⁻⁴","inference ; training needs loss scaling"],
      ["fp8 E4M3","1 / 4 / 3","448","0.125","forward : weights, activations"],
      ["fp8 E5M2","1 / 5 / 2","57,344","0.25","backward : gradients"]]},
    {h:"Worked : why bf16 for compute, fp32 for master weights", bullets:[
      ["Range","bf16 has fp32's 8 exponent bits → no overflow / underflow headaches, no loss scaling."],
      ["Precision","near 1.0 bf16 steps by 2⁻⁷ = 0.0078. So 1.0 + 0.001 rounds back to 1.0 — a small update vanishes. Keeping an fp32 copy of the weights keeps it."],
      ["fp16 underflow","smallest fp16 value ≈ 6·10⁻⁸ ; a gradient of 10⁻⁸ becomes 0. Multiply the loss by 1024 first → 10⁻⁵, safe ; divide back after."]]},
  ],
  facts:["FP8 training needs per-tensor (or finer) scale factors — the format alone has too little range.","Tensor cores accumulate bf16 / fp8 products in higher precision (fp32).","H100 doubles dense throughput again going from bf16 to fp8 (approx. 989 → 1,979 TFLOPS)."]
},
{ id:"gpu-parallel", parent:"gpus", title:"Parallelism : DDP, ZeRO / FSDP, TP, PP",
  blocks:[
    {h:"ZeRO = shard what DDP copies :", text:"Ψ = parameters, N = GPUs, mixed-precision Adam (2 B weights + 2 B grads + 12 B optimizer).",
     table:[["Strategy","What is sharded","Bytes per GPU","7B on 8 GPUs"],
      ["DDP","nothing","16Ψ","112 GB"],
      ["ZeRO-1","optimizer states","4Ψ + 12Ψ / N","38.5 GB"],
      ["ZeRO-2","+ gradients","2Ψ + 14Ψ / N","26.25 GB"],
      ["ZeRO-3 = FSDP","+ weights","16Ψ / N","14 GB"]],
     after:"ZeRO-3 gathers each layer's weights just in time, then frees them : ~1.5× DDP's communication for N× less memory. Activations not included."},
    {h:"Tensor parallel (TP) :", text:"Split each matmul across GPUs. Megatron-style MLP : the first weight is split by columns, the second by rows, so only one all-reduce is needed per MLP (and one per attention block). Very chatty → keep TP inside one NVLink node (≤ 8 GPUs)."},
    {h:"Pipeline parallel (PP) and its bubble :", svg:pipeSVG,
     formula:"bubble fraction = (p − 1) / (m + p − 1)",
     after:"p = 4 stages : m = 8 micro-batches → 3/11 ≈ 27 % idle ; m = 32 → 3/35 ≈ 8.6 %. More micro-batches, smaller bubble."},
    {h:"3D parallelism :", diag:[{t:"combine all three", plain:true, flow:[["TP = 8 (inside a node)","×","PP = 4 (across nodes)","×","DP = 16"]], cap:"8 × 4 × 16 = 512 GPUs · fast links for TP, slow links for DP"}]},
  ],
  facts:["Start with DDP; move to FSDP when the model + optimizer don't fit on one GPU.","Sequence / context parallel splits long sequences; expert parallel spreads MoE experts.","Run with torchrun --nproc_per_node=8 train.py ; each process owns one GPU."]
},
{ id:"gpu-flash", parent:"gpus", title:"FlashAttention + Kernels",
  blocks:[
    {h:"The problem :", text:"Standard attention writes S = QKᵀ / √d (N × N) to HBM, reads it back for softmax, writes P, reads P again for P·V. For long N that traffic, not the math, is the cost.",
     bullets:[["Worked","N = 8192, bf16 : one head's S = 8192² × 2 B ≈ 134 MB ; 32 heads ≈ 4.3 GB per layer, per sequence."]]},
    {h:"The fix : tile in SRAM", svg:flashSVG,
     after:"For reference, the FlashAttention paper quotes the A100 at ~1.5–2 TB/s HBM vs ~19 TB/s on-chip SRAM. Extra memory for the attention matrix : O(N²) → O(N) (just m and ℓ per row)."},
    {h:"Online softmax, worked : scores [1, 2] then [3]", table:[["Step","Running max m","Running sum ℓ = Σ e^(s − m)"],
      ["block 1 : [1, 2]","2","e⁻¹ + e⁰ = 1.368"],
      ["block 2 : [3]","3","1.368 · e^(2−3) + e⁰ = 1.503"],
      ["check : all at once","3","e⁻² + e⁻¹ + e⁰ = 1.503 ✓"]],
     after:"When the max grows, rescale the old sum (and the old output Oᵢ) by e^(m_old − m_new). Exact — not an approximation. The backward pass recomputes S from Q and K instead of storing it."},
    {h:"In code :", code:
`import torch.nn.functional as F
# q, k, v : (batch, heads, seq, head_dim), bf16 on GPU
out = F.scaled_dot_product_attention(q, k, v, is_causal=True)
# picks a FlashAttention / memory-efficient kernel when it can

# Triton : write block-level kernels in Python
@triton.jit
def add(x_ptr, y_ptr, o_ptr, n, BLOCK: tl.constexpr):
    offs = tl.program_id(0) * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n
    x = tl.load(x_ptr + offs, mask=mask)
    y = tl.load(y_ptr + offs, mask=mask)
    tl.store(o_ptr + offs, x + y, mask=mask)`},
  ],
  facts:["Same FLOPs (slightly more, due to recompute), far fewer HBM bytes → faster.","FlashAttention-2 improved work partitioning; FlashAttention-3 targets Hopper (H100) features.","torch.compile generates Triton kernels that fuse elementwise ops for you."]
},
]);
})();
