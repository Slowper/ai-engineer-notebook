/* Deep dives — Transformers (parent: transformers). */
(function(){
const INK="#111111", PINK="#111111", PFILL="#ededf0", SOFT="#52525b";
const mk = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>`;
const rbox = (x,y,w,h,label,hl,fs) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${hl?PFILL:'#fff'}" stroke="${hl?PINK:INK}" stroke-width="${hl?2.5:2}"/><text x="${x+w/2}" y="${y+h/2+6}" font-size="${fs||16}" text-anchor="middle">${label}</text>`;

/* ---------- 1. embedding lookup ---------- */
let embSVG = `<svg width="650" height="230" viewBox="0 0 650 230" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-tf1')}`;
const toks=[["\"The\"","id 464"],["\" cat\"","id 3797"],["\" sat\"","id 3332"]], rowsHL=[2,5,8];
toks.forEach(([t,id],i)=>{ embSVG += rbox(10,30+i*60,70,36,t,false,15)+`<text x="92" y="${53+i*60}" font-size="13" fill="${SOFT}">${id}</text>`; });
for(let r=0;r<10;r++){ const on=rowsHL.includes(r);
  embSVG += `<rect x="200" y="${20+r*17}" width="150" height="14" rx="2" fill="${on?PFILL:'#fff'}" stroke="${on?PINK:INK}" stroke-width="${on?2:1.2}"/>`; }
embSVG += `<text x="275" y="208" font-size="14" text-anchor="middle">wte : V × C = 50257 × 768</text>`;
embSVG += `<g stroke="${INK}" stroke-width="1.8" fill="none" marker-end="url(#ah-tf1)">`+
  rowsHL.map((r,i)=>`<path d="M145 ${48+i*60} L197 ${27+r*17}"/>`).join('')+
  `<path d="M355 95 L410 95"/></g>`;
for(let i=0;i<3;i++) embSVG += `<rect x="420" y="${60+i*24}" width="150" height="18" rx="3" fill="${PFILL}" stroke="${PINK}" stroke-width="2"/>`;
embSVG += `<text x="495" y="48" font-size="14" text-anchor="middle">token vectors (T, C)</text>
  <text x="495" y="152" font-size="18" text-anchor="middle">+  position info</text>
  <text x="495" y="178" font-size="14" text-anchor="middle" fill="${SOFT}">= x : (B, T, C) into block 1</text>
  <text x="10" y="222" font-size="12" fill="${SOFT}">ids illustrative</text></svg>`;

/* ---------- 2. attention weights heat grid (causal) ---------- */
const W=[[1,0,0],[0.330,0.670,0],[0.248,0.248,0.503]];
let attSVG = `<svg width="600" height="175" viewBox="0 0 600 175" font-family="Balsamiq Sans, sans-serif" fill="${INK}">
  <text x="160" y="16" font-size="14" text-anchor="middle">attends to (keys) →</text>`;
["t1","t2","t3"].forEach((t,j)=>{ attSVG += `<text x="${100+j*60}" y="36" font-size="14" text-anchor="middle">${t}</text><text x="40" y="${70+j*44}" font-size="14" text-anchor="middle">${t}</text>`; });
W.forEach((row,i)=>row.forEach((v,j)=>{ const masked=j>i;
  attSVG += `<rect x="${70+j*60}" y="${44+i*44}" width="58" height="42" rx="4" fill="${masked?'#e6e8f2':`rgba(212,72,155,${(0.12+0.75*v).toFixed(2)})`}" stroke="${INK}" stroke-width="1.3"/>`+
    `<text x="${99+j*60}" y="${71+i*44}" font-size="15" text-anchor="middle">${masked?'0':(v===1?'1':v.toFixed(3))}</text>`; }));
attSVG += `<text x="300" y="70" font-size="15">row = one query token</text>
  <text x="300" y="96" font-size="15">each row sums to 1</text>
  <text x="300" y="122" font-size="15">grey = future, masked out</text>
  <text x="300" y="158" font-size="15" fill="${PINK}" font-weight="700">t3 output = 0.248·v1 + 0.248·v2 + 0.503·v3</text></svg>`;

/* ---------- 3. causal mask grid ---------- */
const words=["The","cat","sat","on","the"];
let maskSVG = `<svg width="600" height="230" viewBox="0 0 600 230" font-family="Balsamiq Sans, sans-serif" fill="${INK}">`;
words.forEach((w,j)=>{ maskSVG += `<text x="${115+j*40}" y="22" font-size="14" text-anchor="middle">${w}</text><text x="70" y="${50+j*40}" font-size="14" text-anchor="end">${w}</text>`; });
for(let i=0;i<5;i++) for(let j=0;j<5;j++){ const ok=j<=i;
  maskSVG += `<rect x="${96+j*40}" y="${30+i*40}" width="38" height="38" rx="4" fill="${ok?PFILL:'#fff'}" stroke="${ok?PINK:INK}" stroke-width="${ok?2:1.3}"/>`+
    `<text x="${115+j*40}" y="${55+i*40}" font-size="${ok?15:14}" text-anchor="middle">${ok?'0':'−∞'}</text>`; }
maskSVG += `<text x="320" y="70" font-size="15">add this to the scores</text>
  <text x="320" y="96" font-size="15">before softmax :</text>
  <text x="320" y="128" font-size="15" fill="${PINK}" font-weight="700">0 → keep</text>
  <text x="320" y="154" font-size="15">−∞ → exp(−∞) = 0 weight</text>
  <text x="320" y="190" font-size="14" fill="${SOFT}">"sat" sees The, cat, sat — never "on"</text></svg>`;

/* ---------- 4. pre-norm block on the residual stream ---------- */
const blockSVG = `<svg width="660" height="200" viewBox="0 0 660 200" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-tf4')}
  <path d="M20 150 H640" stroke="${PINK}" stroke-width="5" opacity=".55"/>
  <text x="330" y="190" font-size="14" text-anchor="middle" fill="${PINK}">residual stream x : (B, T, C) — flows straight through</text>
  <text x="22" y="140" font-size="15">x</text><text x="619" y="136" font-size="15">out</text>
  ${rbox(60,30,100,36,'RMSNorm')}${rbox(185,30,110,36,'Attention',true)}
  ${rbox(355,30,90,36,'RMSNorm')}${rbox(470,30,100,36,'MLP',true)}
  <circle cx="320" cy="150" r="14" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="320" y="156" font-size="18" text-anchor="middle">+</text>
  <circle cx="600" cy="150" r="14" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="600" y="156" font-size="18" text-anchor="middle">+</text>
  <g stroke="${INK}" stroke-width="2" fill="none" marker-end="url(#ah-tf4)">
    <path d="M45 150 L45 48 L58 48"/><path d="M160 48 L183 48"/><path d="M295 48 L320 48 L320 134"/>
    <path d="M343 150 L343 48 L353 48"/><path d="M445 48 L468 48"/><path d="M570 48 L600 48 L600 134"/>
  </g>
  <text x="240" y="90" font-size="13" text-anchor="middle" fill="${SOFT}">tokens mix</text>
  <text x="520" y="90" font-size="13" text-anchor="middle" fill="${SOFT}">each token alone</text>
</svg>`;

/* ---------- 5. MHA vs GQA vs MQA ---------- */
function heads(x0, nkv, title, sub){
  let s=`<text x="${x0+95}" y="18" font-size="17" font-weight="700" text-anchor="middle">${title}</text>`;
  const qx=j=>x0+5+j*23, kw=(190-10)/nkv;
  for(let j=0;j<8;j++) s+=`<rect x="${qx(j)}" y="30" width="18" height="24" rx="3" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`;
  for(let k=0;k<nkv;k++){ const kx=x0+5+k*kw+kw/2;
    s+=`<rect x="${kx-9}" y="100" width="18" height="24" rx="3" fill="${PFILL}" stroke="${PINK}" stroke-width="2"/>`;
    for(let j=0;j<8;j++) if(Math.floor(j*nkv/8)===k) s+=`<path d="M${qx(j)+9} 54 L${kx} 100" stroke="${INK}" stroke-width="1.3"/>`; }
  s+=`<text x="${x0+95}" y="146" font-size="14" text-anchor="middle">${sub}</text>`;
  return s;
}
const gqaSVG = `<svg width="650" height="175" viewBox="0 0 650 175" font-family="Balsamiq Sans, sans-serif" fill="${INK}">
  ${heads(10,8,'MHA','8 Q · 8 KV heads')}${heads(230,2,'GQA','8 Q · 2 KV (groups of 4)')}${heads(450,1,'MQA','8 Q · 1 KV head')}
  <text x="325" y="170" font-size="13" text-anchor="middle" fill="${SOFT}">white = query heads · shaded = key/value heads (what the KV cache stores)</text></svg>`;

/* ---------- 6. MoE router ---------- */
let moeSVG = `<svg width="650" height="215" viewBox="0 0 650 215" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-tf6')}
  ${rbox(10,80,80,36,'token x')}${rbox(130,80,90,36,'router')}`;
const gates={1:"0.7",6:"0.3"};
for(let e=0;e<8;e++){ const y=8+e*23, on=e in gates;
  moeSVG += `<rect x="290" y="${y}" width="110" height="19" rx="5" fill="${on?PFILL:'#fff'}" stroke="${on?PINK:INK}" stroke-width="${on?2.3:1.4}"/><text x="345" y="${y+15}" font-size="13" text-anchor="middle">expert ${e+1}</text>`;
  if(on) moeSVG += `<path d="M220 98 L287 ${y+10}" stroke="${PINK}" stroke-width="2" fill="none"/><text x="255" y="${y+(e===1?4:22)}" font-size="13" fill="${PINK}">${gates[e]}</text><path d="M400 ${y+10} L478 98" stroke="${PINK}" stroke-width="2" fill="none"/>`;
}
moeSVG += `<circle cx="494" cy="98" r="14" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="494" y="104" font-size="18" text-anchor="middle">+</text>
  <path d="M90 98 L128 98" stroke="${INK}" stroke-width="2" marker-end="url(#ah-tf6)"/><path d="M508 98 L540 98" stroke="${INK}" stroke-width="2" marker-end="url(#ah-tf6)"/>
  <text x="548" y="104" font-size="15">0.7·E2 + 0.3·E7</text>
  <text x="325" y="210" font-size="13" text-anchor="middle" fill="${SOFT}">top-2 of 8 : only 2 expert MLPs run for this token, the other 6 are skipped</text></svg>`;

window.PAGES = (window.PAGES || []).concat([
{ id:"tf-embed", parent:"transformers", title:"Tokens → Embeddings + Positions",
  blocks:[
    {h:"The key idea :", text:"Each token id picks one row of a learned table. That row is the token's starting vector. Attention itself ignores order, so position information must be added somewhere.",
     svg: embSVG},
    {h:"Shapes :", bullets:[
      ["ids","(B, T) integers, e.g. (8, 1024)."],
      ["wte[ids]","a plain row lookup → (B, T, C) = (8, 1024, 768). No matmul."],
      ["Tied head","GPT-2 reuses wte as the output layer : logits = x @ wteᵀ → (B, T, V)."]]},
    {h:"Three ways to encode position :", table:[["Method","How","Used in"],
      ["Sinusoidal","fixed : PE(pos, 2i) = sin(pos / 10000^(2i/C)), cos for 2i+1 ; added to x","original Transformer"],
      ["Learned","a second table wpe of shape (T_max, C) ; added to x","GPT-2 (T_max = 1024)"],
      ["RoPE","rotate each pair of dims of q and k by angle pos · θᵢ inside every attention layer","Llama, Mistral, Qwen"]]},
    {h:"RoPE intuition :", text:"Rotating q by its position m and k by its position n makes their dot product depend only on the distance n − m. Pair i spins at rate θᵢ = 10000^(−2i/d) : low pairs spin fast (local detail), high pairs slowly (long range).",
     formula:"⟨R(m) q, R(n) k⟩ = ⟨q, R(n − m) k⟩"},
  ],
  facts:["Learned positions can't go past T_max ; RoPE can be stretched (e.g. NTK / YaRN scaling).","The embedding table of GPT-2 small is 50257 × 768 ≈ 38.6M params — 31% of the model.","Llama-3 uses RoPE base 500,000 instead of 10,000 for longer context."]
},
{ id:"tf-attn", parent:"transformers", title:"Self-Attention, Worked by Hand",
  blocks:[
    {h:"The key idea :", text:"Each token makes a query (what I look for), a key (what I contain) and a value (what I hand over). Scores = q · k. Softmax turns scores into weights. Output = weighted sum of values.",
     formula:"Attention(Q, K, V) = softmax(QKᵀ / √d + mask) · V"},
    {h:"Setup : 3 tokens, d = 2 (already projected) :", table:[["token","q","k","v"],
      ["t1","(1, 0)","(1, 0)","(1, 0)"],["t2","(0, 1)","(0, 1)","(0, 2)"],["t3","(1, 1)","(1, 1)","(1, 1)"]]},
    {h:"Step by step :", table:[["Step","Row t1","Row t2","Row t3"],
      ["scores q · k","1, 0, 1","0, 1, 1","1, 1, 2"],
      ["÷ √2 ≈ 1.414","0.707, 0, 0.707","0, 0.707, 0.707","0.707, 0.707, 1.414"],
      ["causal mask","0.707, −∞, −∞","0, 0.707, −∞","0.707, 0.707, 1.414"],
      ["softmax","1, 0, 0","0.330, 0.670, 0","0.248, 0.248, 0.503"],
      ["output = Σ w · v","(1, 0)","(0.330, 1.340)","(0.752, 1.000)"]],
     after:"Row t3 : exp(0.707) = 2.028, exp(1.414) = 4.113, sum = 2.028 + 2.028 + 4.113 = 8.169 → 0.248, 0.248, 0.503."},
    {h:"The weights as a grid :", svg: attSVG},
  ],
  facts:["Q = xWq, K = xWk, V = xWv : three learned (C × d) matrices.","√d scaling keeps score variance ≈ 1 so softmax doesn't saturate.","Cost : the T × T score matrix makes attention O(T²) in time and memory."]
},
{ id:"tf-mha", parent:"transformers", title:"Multi-Head Attention + the Causal Mask",
  blocks:[
    {h:"The key idea :", text:"Instead of one big attention, split C into h smaller heads that attend independently — one may track syntax, another the previous token. Concatenate, then mix with Wo.",
     diag:[{t:"head split (GPT-2 small : C = 768, h = 12)", plain:true, flow:[["x (B, T, 768)"],["Q, K, V = x Wqkv → each (B, T, 768)"],["view + transpose → (B, 12, T, 64)"],["scores (B, 12, T, T) → weights · V → (B, 12, T, 64)"],["merge heads → (B, T, 768) → Wo"]], cap:"head_dim = C / h = 768 / 12 = 64"}]},
    {h:"The causal mask :", svg: maskSVG},
    {h:"In code :", code:
`q, k, v = self.qkv(x).split(C, dim=2)        # each (B,T,C)
q = q.view(B, T, h, C // h).transpose(1, 2)   # (B,h,T,hd)
k = k.view(B, T, h, C // h).transpose(1, 2)
v = v.view(B, T, h, C // h).transpose(1, 2)
att = (q @ k.transpose(-2, -1)) / math.sqrt(C // h)
att = att.masked_fill(mask[:T, :T] == 0, float("-inf"))
att = att.softmax(dim=-1)                     # (B,h,T,T)
y = (att @ v).transpose(1, 2).reshape(B, T, C)
y = self.proj(y)                              # Wo`,
     rule:"In practice : F.scaled_dot_product_attention(q, k, v, is_causal=True) — same math, fused kernel (FlashAttention when supported)."},
  ],
  facts:["Multi-head costs the same FLOPs as one head of width C.","Training uses the mask so all T positions learn in parallel from one sequence.","Attention params per layer : Wq, Wk, Wv, Wo = 4 · C² (+ biases)."]
},
{ id:"tf-block", parent:"transformers", title:"The Transformer Block",
  blocks:[
    {h:"The key idea :", text:"A block reads from the residual stream, computes something, and adds it back. Attention moves information between tokens ; the MLP processes each token on its own.",
     svg: blockSVG},
    {h:"Pre-norm, in two lines :", formula:"x = x + Attn(Norm(x)) ;  x = x + MLP(Norm(x))",
     text:"Pre-norm (normalize inside the branch) keeps the residual path an identity, so gradients reach layer 1 directly. The original 2017 model normalized after the add (post-norm) and was harder to train deep."},
    {h:"The MLP :", table:[["","GPT-2","Llama (SwiGLU)"],
      ["Formula","W₂ · GELU(W₁ x)","W₂ · (SiLU(W₁ x) ⊙ W₃ x)"],
      ["Hidden size","4 · C (768 → 3072)","8/3 · C, rounded (Llama-1-7B : 4096 → 11008) ; Llama-3-8B : 14336"],
      ["Matrices","2","3"],
      ["Params","2 · C · 4C = 8C²","3 · C · (8/3)C = 8C² (same budget)"]],
     after:"⊙ = element-wise product. SiLU(W₁x) acts as a learned gate on W₃x. Same parameter budget, better loss."},
  ],
  facts:["GPT-2 small stacks 12 blocks ; Llama-3-8B stacks 32.","A final norm sits after the last block, before the output head.","Modern blocks drop most biases (Llama has none in linear layers)."]
},
{ id:"tf-params", parent:"transformers", title:"Counting Parameters (GPT-2 124M)",
  blocks:[
    {h:"One block of GPT-2 small (C = 768) :", table:[["Piece","Shape","Params"],
      ["attn qkv","768 × 2304 + 2304","1,771,776"],
      ["attn out (Wo)","768 × 768 + 768","590,592"],
      ["mlp up","768 × 3072 + 3072","2,362,368"],
      ["mlp down","3072 × 768 + 768","2,360,064"],
      ["2 LayerNorms","2 × (768 + 768)","3,072"],
      ["Block total","≈ 12 · 768² = 7,077,888","7,087,872"]]},
    {h:"The whole model :", table:[["Piece","Params"],
      ["token embeddings wte : 50257 × 768","38,597,376"],
      ["position embeddings wpe : 1024 × 768","786,432"],
      ["12 blocks × 7,087,872","85,054,464"],
      ["final LayerNorm","1,536"],
      ["output head","0 (tied to wte)"],
      ["Total","124,439,808 ≈ 124M"]],
     rule:"Rule of thumb : params ≈ 12 · L · d² (+ embeddings V · d). Attention gives 4d², the MLP 8d²."},
    {h:"Check the rule on the GPT-2 family :", table:[["Model","Layers","d_model","Heads","12·L·d² + V·d","Official"],
      ["small","12","768","12","85M + 39M = 124M","124M"],
      ["medium","24","1024","16","302M + 51M = 353M","355M"],
      ["large","36","1280","20","708M + 64M = 772M","774M"],
      ["XL","48","1600","25","1475M + 80M = 1556M","1.56B"]],
     after:"The small gap = position embeddings, biases and LayerNorms."},
  ],
  facts:["Training memory with AdamW in mixed precision ≈ 16 bytes / param → 124M ≈ 2 GB before activations.","Training FLOPs ≈ 6 · params · tokens.","Head dim stays 64 across all four GPT-2 sizes (768/12 … 1600/25)."]
},
{ id:"tf-kv", parent:"transformers", title:"KV Cache, GQA + Mixture of Experts",
  blocks:[
    {h:"KV cache :", text:"When generating, old tokens' keys and values never change. Store them, and each new token only computes its own q, k, v and attends to the cache.",
     formula:"bytes / token = 2 · L · n_kv · d_head · b",
     after:"2 = one K and one V · L = layers · n_kv = KV heads · d_head = head dim · b = bytes per value (bf16 = 2)",
     table:[["Llama-3-8B (bf16)","Value"],
      ["per token","2 · 32 · 8 · 128 · 2 = 131,072 B = 128 KiB"],
      ["8,192-token context","8192 · 128 KiB = 1 GiB per sequence"],
      ["same model with 32 KV heads (MHA)","512 KiB / token → 4 GiB per sequence"]]},
    {h:"MHA vs GQA vs MQA :", svg: gqaSVG,
     after:"Llama-3-8B : 32 query heads share 8 KV heads (groups of 4) → 4× smaller cache than MHA, nearly the same quality."},
    {h:"Mixture of Experts :", svg: moeSVG,
     bullets:[["Router","a small linear layer scores the experts per token ; keep top-k, softmax their scores as gates."],
      ["Why","many params (knowledge), few FLOPs per token. Mixtral 8×7B : ≈47B total, ≈13B active."],
      ["Catch","all experts must sit in memory ; needs a load-balancing loss so no expert is ignored."]]},
  ],
  facts:["The KV cache, not the weights, often limits batch size at long context.","MoE replaces the MLP in each block ; attention stays shared.","Prefill (prompt) is compute-bound ; decoding (one token at a time) is memory-bound."]
},
]);
})();
