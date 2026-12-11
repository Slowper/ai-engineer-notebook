/* Deep dives — Math for AI (parent: math). */
(function(){
const INK="#111111", PINK="#111111", PFILL="#ededf0";
const mk = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker><marker id="${id}p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${PINK}"/></marker></defs>`;

/* ---------- 1. vectors: a=(3,4), b=(4,3), c=(-4,3); origin (150,190), 30 px / unit ---------- */
const vecSVG = `<svg width="650" height="225" viewBox="0 0 650 225" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-math1')}
  <g stroke="#9aa3cf" stroke-width="1.5"><path d="M20 190 H300"/><path d="M150 205 V15"/></g>
  <g stroke-width="2.5" fill="none">
    <path d="M150 190 L238 72" stroke="${INK}" marker-end="url(#ah-math1)"/>
    <path d="M150 190 L268 102" stroke="${PINK}" marker-end="url(#ah-math1p)"/>
    <path d="M150 190 L32 102" stroke="${INK}" stroke-dasharray="6 5" marker-end="url(#ah-math1)"/>
  </g>
  <text x="244" y="66" font-size="17">a = (3, 4)</text>
  <text x="262" y="126" font-size="17" fill="${PINK}">b = (4, 3)</text>
  <text x="18" y="92" font-size="17">c = (−4, 3)</text>
  <path d="M186 163 A45 45 0 0 0 177 154" fill="none" stroke="${PINK}" stroke-width="2"/>
  <text x="191" y="157" font-size="15" fill="${PINK}">θ</text>
  <path d="M157.2 180.4 L147.6 173.2 L140.4 182.8" fill="none" stroke="${INK}" stroke-width="1.5"/>
  <text x="365" y="40" font-size="16">a · b = 3·4 + 4·3 = 24</text>
  <text x="365" y="68" font-size="16">|a| = √(9+16) = 5 ,  |b| = 5</text>
  <text x="365" y="96" font-size="16" fill="${PINK}" font-weight="700">cos θ = 24 / (5·5) = 0.96 → θ ≈ 16°</text>
  <text x="365" y="132" font-size="16">a · c = 3·(−4) + 4·3 = 0</text>
  <text x="365" y="160" font-size="16">cos = 0 → 90°, unrelated</text>
  <text x="365" y="196" font-size="14" fill="#52525b">opposite direction → cos = −1</text>
</svg>`;

/* ---------- 2. matmul (2x3)@(3x2) ---------- */
function mat(x0,y0,vals,hlRow,hlCol,hlCell){
  let s=''; const c=36;
  vals.forEach((row,i)=>row.forEach((v,j)=>{
    const on = (i===hlRow) || (j===hlCol) || (hlCell && i===hlCell[0] && j===hlCell[1]);
    s+=`<rect x="${x0+j*c}" y="${y0+i*c}" width="${c}" height="${c}" fill="${on?PFILL:'#fff'}" stroke="${on?PINK:INK}" stroke-width="${on?2.2:1.5}"/>`+
       `<text x="${x0+j*c+c/2}" y="${y0+i*c+24}" font-size="17" text-anchor="middle">${v}</text>`;
  }));
  return s;
}
const matSVG = `<svg width="650" height="175" viewBox="0 0 650 175" font-family="Balsamiq Sans, sans-serif" fill="${INK}">
  ${mat(20,40,[[1,2,3],[4,5,6]],0,-1)}
  <text x="74" y="140" font-size="15" text-anchor="middle">A : 2 × 3</text>
  <text x="152" y="84" font-size="22" text-anchor="middle">@</text>
  ${mat(180,22,[[1,0],[0,1],[1,1]],-1,0)}
  <text x="216" y="152" font-size="15" text-anchor="middle">B : 3 × 2</text>
  <text x="280" y="84" font-size="24" text-anchor="middle">=</text>
  ${mat(310,40,[[4,5],[10,11]],-1,-1,[0,0])}
  <text x="346" y="140" font-size="15" text-anchor="middle">C : 2 × 2</text>
  <text x="410" y="56" font-size="16">C₁₁ = row 1 · col 1</text>
  <text x="410" y="82" font-size="16" fill="${PINK}" font-weight="700">= 1·1 + 2·0 + 3·1 = 4</text>
  <text x="410" y="116" font-size="16">(2×3) @ (3×2) → (2×2)</text>
  <text x="410" y="140" font-size="14" fill="#52525b">inner dims must match, outer dims stay</text>
</svg>`;

/* ---------- 3. computational graph  L = (w·x + b − y)² ---------- */
const box = (x,y,w,label) => `<rect x="${x}" y="${y}" width="${w}" height="34" rx="8" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="${x+w/2}" y="${y+23}" font-size="16" text-anchor="middle">${label}</text>`;
const op = (cx,cy,s) => `<circle cx="${cx}" cy="${cy}" r="20" fill="#fff" stroke="${INK}" stroke-width="2.2"/><text x="${cx}" y="${cy+7}" font-size="19" text-anchor="middle">${s}</text>`;
const g = (x,y,s,anchor) => `<text x="${x}" y="${y}" font-size="14" fill="${PINK}" font-weight="700" text-anchor="${anchor||'middle'}">${s}</text>`;
const cgSVG = `<svg width="660" height="235" viewBox="0 0 660 235" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-math3')}
  ${box(10,48,74,'w = 2')}${box(10,158,74,'x = 3')}
  ${op(160,130,'×')}${op(300,130,'+')}${op(440,130,'−')}${op(560,130,'□²')}
  ${box(258,20,84,'b = 1')}${box(398,20,84,'y = 5')}
  <rect x="604" y="113" width="50" height="34" rx="8" fill="${PFILL}" stroke="${PINK}" stroke-width="2.5"/><text x="629" y="136" font-size="16" text-anchor="middle">L=4</text>
  <g stroke="${INK}" stroke-width="2" fill="none" marker-end="url(#ah-math3)">
    <path d="M84 70 L142 118"/><path d="M84 170 L142 142"/>
    <path d="M180 130 L278 130"/><path d="M320 130 L418 130"/><path d="M460 130 L538 130"/>
    <path d="M300 54 L300 108"/><path d="M440 54 L440 108"/><path d="M580 130 L602 130"/>
  </g>
  <text x="229" y="122" font-size="15" text-anchor="middle">z = 6</text>${g(229,152,'∂L/∂z = 4')}
  <text x="369" y="122" font-size="15" text-anchor="middle">u = 7</text>${g(369,152,'∂L/∂u = 4')}
  <text x="499" y="122" font-size="15" text-anchor="middle">e = 2</text>${g(499,152,'∂L/∂e = 4')}
  ${g(10,38,'∂L/∂w = 3·4 = 12','start')}${g(10,212,'∂L/∂x = 2·4 = 8','start')}
  ${g(308,84,'∂L/∂b = 4','start')}${g(448,84,'∂L/∂y = −4','start')}
  <text x="330" y="230" font-size="13" text-anchor="middle" fill="#52525b">black = forward values (left → right) · bold = gradients (right → left)</text>
</svg>`;

/* ---------- 4. LR schedule: linear warmup + cosine decay to 10% ---------- */
let lrPath = '';
{ const X0=60, X1=620, Y0=170, H=130, W=0.08, MIN=0.1, N=200;
  for(let i=0;i<=N;i++){ const t=i/N; let lr;
    if(t<W) lr=t/W; else lr=MIN+0.5*(1-MIN)*(1+Math.cos(Math.PI*(t-W)/(1-W)));
    lrPath += (i?' L':'M')+(X0+t*(X1-X0)).toFixed(1)+' '+(Y0-lr*H).toFixed(1); } }
const lrSVG = `<svg width="650" height="210" viewBox="0 0 650 210" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">
  <g stroke="#9aa3cf" stroke-width="1.5"><path d="M60 175 V25"/><path d="M55 170 H625"/></g>
  <path d="M60 40 H625" stroke="#9aa3cf" stroke-dasharray="4 5"/><path d="M60 157 H625" stroke="#9aa3cf" stroke-dasharray="4 5"/>
  <path d="M104.8 30 V172" stroke="${PINK}" stroke-dasharray="5 4" stroke-width="1.5"/>
  <path d="${lrPath}" fill="none" stroke="${INK}" stroke-width="2.6"/>
  <text x="50" y="45" font-size="14" text-anchor="end">max</text>
  <text x="50" y="161" font-size="14" text-anchor="end">10%</text>
  <text x="82" y="195" font-size="14" text-anchor="middle" fill="${PINK}">warmup</text>
  <text x="360" y="195" font-size="14" text-anchor="middle">cosine decay</text>
  <text x="620" y="195" font-size="14" text-anchor="end">steps →</text>
  <text x="20" y="100" font-size="15" transform="rotate(-90 20 100)" text-anchor="middle">lr</text>
</svg>`;

/* ---------- 5. softmax bars at 3 temperatures, logits [2, 1, 0.1] ---------- */
const temps=[["T = 0.5",[0.864,0.117,0.019]],["T = 1",[0.659,0.242,0.099]],["T = 2",[0.502,0.304,0.194]]];
let barSVG = `<svg width="650" height="190" viewBox="0 0 650 190" font-family="Balsamiq Sans, sans-serif" fill="${INK}">`;
temps.forEach(([lab,ps],k)=>{ const x0=30+k*210;
  barSVG += `<path d="M${x0} 150 H${x0+170}" stroke="${INK}" stroke-width="2"/>`;
  ps.forEach((p,j)=>{ const h=p*120, x=x0+12+j*54;
    barSVG += `<rect x="${x}" y="${150-h}" width="40" height="${h}" rx="3" fill="${j===0?PFILL:'#fff'}" stroke="${j===0?PINK:INK}" stroke-width="2"/>`+
      `<text x="${x+20}" y="${144-h}" font-size="13" text-anchor="middle">${p.toFixed(2)}</text>`+
      `<text x="${x+20}" y="167" font-size="13" text-anchor="middle">${['cat','dog','car'][j]}</text>`; });
  barSVG += `<text x="${x0+85}" y="186" font-size="16" font-weight="700" text-anchor="middle">${lab}</text>`; });
barSVG += `</svg>`;

window.PAGES = (window.PAGES || []).concat([
{ id:"math-vectors", parent:"math", title:"Vectors, Dot Product + Cosine Similarity",
  blocks:[
    {h:"The key idea :", text:"A vector is a list of numbers = a point or an arrow. The dot product multiplies matching entries and adds them up. It is big when two arrows point the same way.",
     formula:"a · b = Σ aᵢ bᵢ = |a| |b| cos θ"},
    {h:"Worked example in 2D :", svg: vecSVG},
    {h:"Worked example in 3D :", table:[["Step","u = (1, 2, 2) ,  v = (2, 0, 1)"],
      ["dot","1·2 + 2·0 + 2·1 = 4"],
      ["lengths","|u| = √(1+4+4) = 3 ,  |v| = √(4+0+1) = √5 ≈ 2.236"],
      ["cosine","4 / (3 · 2.236) ≈ 0.596  →  θ ≈ 53°"]],
     rule:"Normalize first (divide by length) and the dot product IS the cosine. That's why vector DBs store unit vectors."},
    {h:"Why it matters for LLMs :", bullets:[
      ["Embeddings","similar meaning → cosine near 1. Search = find the largest dot products."],
      ["Attention","the score q · k is a dot product: how well a query matches a key."],
      ["Matmul","every output of A @ B is one dot product (row of A · column of B)."]]},
  ],
  facts:["cos ranges from −1 (opposite) through 0 (orthogonal) to 1 (same direction).","Length |a| = √(a · a), also called the L2 norm.","Dot product cost for d dims: d multiplies + d−1 adds."]
},
{ id:"math-matrices", parent:"math", title:"Matrices + Shapes",
  blocks:[
    {h:"The matmul rule :", text:"(m × k) @ (k × n) → (m × n). Each output cell is the dot product of one row and one column. It costs about 2·m·k·n FLOPs.",
     svg: matSVG},
    {h:"Broadcasting :", bullets:[
      "Compare shapes from the right. Two dims fit if they are equal or one of them is 1.",
      ["(4, 1) + (1, 3)","gives (4, 3) — each side is stretched."],
      ["(B, T, C) + (C,)","gives (B, T, C) — one bias added to every token."],
      ["(B, T, C) @ (C, V)","gives (B, T, V) — matmul uses the last 2 dims, B is batched."]]},
    {h:"Shapes inside a GPT (B = batch, T = tokens, C = width, V = vocab, h = heads) :", table:[["Tensor","Shape","GPT-2 small"],
      ["token ids","(B, T)","(8, 1024)"],
      ["embedding table","(V, C)","(50257, 768)"],
      ["hidden states","(B, T, C)","(8, 1024, 768)"],
      ["Q, K, V per head","(B, h, T, C/h)","(8, 12, 1024, 64)"],
      ["attention scores","(B, h, T, T)","(8, 12, 1024, 1024)"],
      ["logits","(B, T, V)","(8, 1024, 50257)"]],
     after:"The logits alone: 8 · 1024 · 50257 floats × 4 bytes ≈ 1.65 GB in fp32.",
     rule:"Write the shape next to every line of model code. Most bugs are shape bugs."},
  ],
  facts:["Aᵀ swaps rows and columns: (m × k) → (k × m).","(AB)ᵀ = BᵀAᵀ, and AB ≠ BA in general.","A linear layer y = x Wᵀ + b with W of shape (out, in) — PyTorch's convention."]
},
{ id:"math-chain", parent:"math", title:"Derivatives + the Chain Rule",
  blocks:[
    {h:"The key idea :", text:"A derivative says how much the output moves if you nudge an input. The chain rule multiplies these local slopes along the path from the loss back to each weight. That is all backprop is.",
     formula:"∂L/∂w = ∂L/∂e · ∂e/∂u · ∂u/∂z · ∂z/∂w"},
    {h:"Worked graph : L = (w·x + b − y)²", svg: cgSVG},
    {h:"Each node : upstream gradient × local derivative :", table:[["Node","Local derivative","Gradient"],
      ["L = e²","∂L/∂e = 2e","2 · 2 = 4"],
      ["e = u − y","∂e/∂u = 1 , ∂e/∂y = −1","4 , −4"],
      ["u = z + b","∂u/∂z = 1 , ∂u/∂b = 1","4 , 4"],
      ["z = w · x","∂z/∂w = x , ∂z/∂x = w","4·3 = 12 , 4·2 = 8"]],
     rule:"'+' copies the gradient to both inputs. '×' sends each input the OTHER input times the gradient."},
    {h:"Use it + check it :", bullets:[
      ["Update","w ← 2 − 0.01 · 12 = 1.88 (lr = 0.01)."],
      ["Numeric check","(L(2.001) − L(1.999)) / 0.002 = (4.012009 − 3.988009) / 0.002 = 12.0 ✓"]]},
  ],
  facts:["If a value feeds several nodes, its gradients from each path are added.","Backward costs about 2× the forward pass in FLOPs.","Useful derivatives: (x²)' = 2x, (eˣ)' = eˣ, (ln x)' = 1/x, σ' = σ(1−σ)."]
},
{ id:"math-optim", parent:"math", title:"Gradient Descent + Optimizers",
  blocks:[
    {h:"The update rules (g = gradient, η = learning rate) :", table:[["Optimizer","Update","State / param"],
      ["SGD","θ ← θ − η g","0"],
      ["Momentum","v ← β v + g ;  θ ← θ − η v","1 (v)"],
      ["Adam","m ← β₁m + (1−β₁)g ;  v ← β₂v + (1−β₂)g²","2 (m, v)"],
      ["","m̂ = m/(1−β₁ᵗ) , v̂ = v/(1−β₂ᵗ) ;  θ ← θ − η m̂ / (√v̂ + ε)",""],
      ["AdamW","Adam step, plus θ ← θ − η λ θ (decoupled decay)","2 (m, v)"]]},
    {h:"Worked : Adam's first step (t = 1, g = 0.5, β₁ = 0.9, β₂ = 0.999) :", bullets:[
      ["Moments","m = 0.1 · 0.5 = 0.05 ;  v = 0.001 · 0.25 = 0.00025"],
      ["Bias fix","m̂ = 0.05 / 0.1 = 0.5 ;  v̂ = 0.00025 / 0.001 = 0.25"],
      ["Step","η · 0.5 / √0.25 = η · 1. Any gradient size → step ≈ η."]],
     rule:"Adam normalizes each parameter's step by its own gradient scale. That is why one lr works across very different layers."},
    {h:"Learning-rate schedule : warmup + cosine", svg: lrSVG,
     formula:"lr = lr_min + ½ (lr_max − lr_min)(1 + cos πp)",
     after:"Warmup avoids huge early steps while Adam's v estimate is still noisy. p = progress after warmup, 0 → 1. Decay lets the model settle into a minimum."},
  ],
  facts:["LLM defaults: AdamW, β = (0.9, 0.95), weight decay 0.1, grad clip 1.0.","Adam's m and v in fp32 = 8 extra bytes per parameter.","Too high lr → loss spikes or NaN. Too low → slow, flat loss curve."]
},
{ id:"math-prob", parent:"math", title:"Probability for LLMs",
  blocks:[
    {h:"Softmax : logits → probabilities", formula:"pᵢ = exp(zᵢ / T) / Σⱼ exp(zⱼ / T)",
     table:[["","cat","dog","car","sum"],
      ["logit z","2.0","1.0","0.1",""],
      ["exp(z)","7.389","2.718","1.105","11.213"],
      ["p = exp / sum","0.659","0.242","0.099","1.000"]]},
    {h:"Temperature : divide logits by T before softmax", svg: barSVG,
     after:"T < 1 sharpens (more greedy) · T > 1 flattens (more random) · T → 0 = argmax."},
    {h:"Loss and friends :", bullets:[
      ["Cross-entropy","−log p(correct). If the answer is cat: −ln 0.659 = 0.417. If it was car: −ln 0.099 = 2.317."],
      ["Entropy","H(p) = −Σ p log p = 0.847 nats here. How unsure the model is."],
      ["KL divergence","KL(p||q) = Σ p log(p/q) ≥ 0. Extra cost of using q when truth is p."],
      ["Perplexity","exp(loss). exp(0.417) ≈ 1.52 : like choosing between ~1.5 options."]],
     rule:"Sanity check : a fresh model guesses uniformly, so loss ≈ ln V. For V = 50257 that is ≈ 10.82."},
  ],
  facts:["Cross-entropy = entropy + KL : H(p, q) = H(p) + KL(p||q).","Gradient of softmax + cross-entropy w.r.t. logits = p − one_hot.","Stable softmax: subtract max(z) first — the result is identical."]
},
]);
})();
