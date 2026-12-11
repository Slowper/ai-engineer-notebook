/* Deep dives — System Design, LLMOps + Platforms (parent: prod). */
(function(){
const INK="#111111", PINK="#111111";
const mk = id=>`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>`;
function box(x,y,w,h,label,o={}){
  const lines = Array.isArray(label)?label:[label], fs=o.fs||14, lh=fs+3;
  const y0 = y + h/2 - (lines.length-1)*lh/2 + fs*0.35;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${o.hl?'#ededf0':'#fff'}" stroke="${o.hl?PINK:INK}" stroke-width="${o.hl?2.5:2}"${o.dash?' stroke-dasharray="6 5"':''}/>`+
    lines.map((t,i)=>`<text x="${x+w/2}" y="${y0+i*lh}" font-size="${fs}" text-anchor="middle"${o.bold&&i===0?' font-weight="700"':''}>${t}</text>`).join('');
}

/* 1. typical LLM app architecture */
const archSVG = `<svg width="660" height="322" viewBox="0 0 660 322" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-prod1')}
  ${box(5,118,70,48,"Client",{fs:15})}
  ${box(95,105,115,74,["API gateway","auth ·","rate limit"],{fs:15,bold:true})}
  ${box(230,95,135,94,["Orchestrator","prompt","guardrails"],{fs:15,bold:true})}
  ${box(395,5,140,52,["Cache","exact / semantic"],{fs:15})}
  ${box(395,67,140,52,["Retrieval","vector DB"],{fs:15})}
  ${box(395,145,140,68,["Model router","+ fallbacks"],{hl:true,fs:15,bold:true})}
  ${box(560,115,95,42,"Provider A",{fs:14})}
  ${box(560,165,95,42,"Provider B",{fs:14})}
  ${box(560,215,95,42,"self-hosted",{fs:14,dash:true})}
  ${box(5,280,650,36,"tracing · tokens · cost · feedback  →  dashboards + new eval cases",{dash:true,fs:15})}
  <g stroke="${INK}" stroke-width="2" fill="none" marker-end="url(#ah-prod1)">
    <path d="M75 142 L93 142"/><path d="M210 142 L228 142"/>
    <path d="M365 110 L393 34"/><path d="M365 125 L393 95"/><path d="M365 165 L393 179"/>
    <path d="M535 168 L558 138"/><path d="M535 180 L558 186"/><path d="M535 194 L558 234"/>
  </g>
  <g stroke="${INK}" stroke-width="1.5" stroke-dasharray="3 5" fill="none">
    <path d="M152 179 L152 278"/><path d="M297 189 L297 278"/><path d="M465 213 L465 278"/><path d="M607 257 L607 278"/>
  </g>
</svg>`;

/* 3. trace waterfall: 0–2.1 s mapped to x 220..640 */
const X = t=>220+t*200;
const spans = [["POST /chat",0,2.10,0],["input guardrail",0,0.06,1],["retrieve",0.06,0.30,1],["embed query",0.06,0.12,2],["vector search",0.12,0.30,2],["llm.chat  (model X)",0.30,2.00,1,1],["output check",2.00,2.10,1]];
const RH=34;
let traceSVG = `<svg width="660" height="${spans.length*RH+50}" viewBox="0 0 660 ${spans.length*RH+50}" font-family="Balsamiq Sans, sans-serif" fill="${INK}">`;
spans.forEach(([n,a,b,d,hl],i)=>{
  const y=8+i*RH;
  traceSVG += `<text x="${5+d*18}" y="${y+17}" font-size="16">${n}</text>`+
    `<rect x="${X(a)}" y="${y}" width="${Math.max(X(b)-X(a),5)}" height="23" rx="4" fill="${hl?'#ededf0':'#fff'}" stroke="${hl?PINK:INK}" stroke-width="2"/>`;
});
const ttfY = 8+5*RH;
traceSVG += `<line x1="${X(0.7)}" y1="${ttfY-4}" x2="${X(0.7)}" y2="${ttfY+27}" stroke="${PINK}" stroke-width="2.5"/><text x="${X(0.7)+7}" y="${ttfY+17}" font-size="15" fill="${PINK}">first token (TTFT 0.7 s)</text>`;
const axY = spans.length*RH+18;
traceSVG += `<line x1="${X(0)}" y1="${axY}" x2="${X(2.1)}" y2="${axY}" stroke="${INK}" stroke-width="1.5"/>`;
[0,0.5,1,1.5,2].forEach(t=>{ traceSVG += `<line x1="${X(t)}" y1="${axY}" x2="${X(t)}" y2="${axY+5}" stroke="${INK}"/><text x="${X(t)}" y="${axY+22}" font-size="15" text-anchor="middle">${t} s</text>`; });
traceSVG += `</svg>`;

/* 4. deploy pipeline with rollback */
const pipeSVG = `<svg width="660" height="285" viewBox="0 0 660 285" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-prod4')}
  ${box(5,25,180,60,["change :","prompt / model / code"],{fs:16})}
  ${box(240,25,170,60,["eval gate","offline, in CI"],{hl:true,fs:16,bold:true})}
  ${box(470,25,185,60,["build image","tag = git sha"],{fs:16})}
  ${box(5,135,180,60,["shadow","copy of real traffic"],{fs:16})}
  ${box(240,135,170,60,["canary","5 % of users"],{fs:16,bold:true})}
  ${box(470,135,185,60,"100 % rollout",{fs:16})}
  ${box(240,228,170,50,"previous version",{hl:true,fs:16})}
  <g stroke="${INK}" stroke-width="2" fill="none" marker-end="url(#ah-prod4)">
    <path d="M185 55 L238 55"/><path d="M410 55 L468 55"/>
    <path d="M562 85 L562 110 L95 110 L95 133"/>
    <path d="M185 165 L238 165"/><path d="M410 165 L468 165"/>
    <path d="M325 195 L325 226" stroke="${PINK}"/>
  </g>
  <text x="439" y="157" font-size="14" text-anchor="middle">ok</text>
  <text x="335" y="216" font-size="14" fill="${PINK}">metrics worse → roll back</text>
</svg>`;

/* 5a. ViT patches */
let vit = `<svg width="660" height="180" viewBox="0 0 660 180" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-prod5')}`;
vit += `<rect x="10" y="12" width="126" height="126" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`;
for(let i=1;i<14;i++) vit += `<line x1="${10+i*9}" y1="12" x2="${10+i*9}" y2="138" stroke="${INK}" stroke-width="0.6"/><line x1="10" y1="${12+i*9}" x2="136" y2="${12+i*9}" stroke="${INK}" stroke-width="0.6"/>`;
vit += `<rect x="10" y="12" width="9" height="9" fill="${PINK}"/>`;
vit += `<text x="73" y="162" font-size="15" text-anchor="middle">14 × 14 grid</text>`;
vit += `<path d="M144 75 L176 75" stroke="${INK}" stroke-width="2" marker-end="url(#ah-prod5)"/>`;
vit += box(180,47,118,56,["linear proj.","768 → d"],{fs:15});
vit += `<path d="M298 75 L322 75" stroke="${INK}" stroke-width="2" marker-end="url(#ah-prod5)"/>`;
["CLS","p1","p2","p3","…","p196"].forEach((t,i)=>{ vit += box(327+i*54,55,48,40,t,{fs:14,hl:i===1}); });
vit += `<text x="489" y="44" font-size="15" text-anchor="middle">197 tokens</text>`;
vit += `<path d="M489 95 L489 123" stroke="${INK}" stroke-width="2" marker-end="url(#ah-prod5)"/>`;
vit += box(359,126,260,40,"Transformer encoder",{fs:15});
vit += `</svg>`;

/* 5b. CLIP similarity matrix + notes */
let clip = `<svg width="660" height="225" viewBox="0 0 660 225" font-family="Balsamiq Sans, sans-serif" fill="${INK}">`;
for(let r=0;r<4;r++){
  clip += `<text x="22" y="${66+r*44}" font-size="16" text-anchor="middle">I${r+1}</text>`;
  for(let c=0;c<4;c++){
    if(r===0) clip += `<text x="${62+c*44}" y="28" font-size="16" text-anchor="middle">T${c+1}</text>`;
    const d=r===c;
    clip += `<rect x="${42+c*44}" y="${40+r*44}" width="40" height="40" rx="5" fill="${d?'#ededf0':'#fff'}" stroke="${d?PINK:INK}" stroke-width="${d?2.5:1.5}"/>`;
    if(d) clip += `<text x="${62+c*44}" y="${66+r*44}" font-size="17" text-anchor="middle" fill="${PINK}">✓</text>`;
  }
}
[["image encoder → I₁ … I_N",0],["text encoder → T₁ … T_N",0],["cell = cosine similarity",0],["pull the diagonal (true pairs) up",1],["push every other cell down",0],["loss : symmetric cross-entropy",0],["over rows + columns · 400M pairs",0]].forEach(([t,h],i)=>{
  clip += `<text x="250" y="${48+i*27}" font-size="16"${h?` fill="${PINK}" font-weight="700"`:''}>${t}</text>`;
});
clip += `</svg>`;

window.PAGES = (window.PAGES || []).concat([
{ id:"prod-design", parent:"prod", title:"The AI System Design Template",
  blocks:[
    {h:"The key idea :", text:"Answer every AI design question in the same order. Numbers first (budgets), boxes second — and finish with how you'll know it works and how it breaks."},
    {h:"The 7 steps :", diag:[{plain:true, flow:[["1 Requirements","2 Budgets : latency · cost · quality"],["3 Architecture","4 Data + retrieval"],["5 Evals","6 Failure modes","7 Monitoring"]], cap:"e.g. p95 < 3 s · < $0.01 per request · ≥ 90 % pass on the eval set"}]},
    {h:"A typical LLM app :", svg: archSVG},
    {h:"Interview-ready checklist :", bullets:[
      ["Requirements","users, volume (req/day), input size, offline vs real-time, streaming ?"],
      ["Budgets","p95 latency, $ per request and per month, minimum quality bar."],
      ["Architecture","why this model ? RAG vs fine-tune ? where are cache, router, fallbacks ?"],
      ["Evals","offline set + online signals ; who labels ; what blocks a release."],
      ["Failure modes","provider outage, hallucination, injection, cost spike — and the mitigation for each."],
      ["Monitoring","traces, dashboards, alerts, feedback loop into the eval set."]]},
  ],
  facts:["Do back-of-envelope math out loud : 1M req/day ≈ 12 req/s average, peaks 3–5× higher.","Always name one fallback : second provider, smaller model, or a cached / canned answer.","State trade-offs explicitly : \"I chose X, which costs Y, because Z.\""]
},
{ id:"prod-cache", parent:"prod", title:"Caching + Routing Math",
  blocks:[
    {h:"Three different caches :", table:[["Cache","Key","Returns","Risk"],
      ["Exact cache","hash of the full request","stored response","low ; few exact repeats"],
      ["Prompt / prefix cache (provider)","identical prompt prefix","a fresh answer, cheaper + faster input","none to quality ; prefix must match exactly"],
      ["Semantic cache","embedding similarity ≥ threshold","stored answer to a similar question","\"cancel my order\" ≈ \"don't cancel my order\""]],
     rule:"Prefix caching : put static parts first (system prompt, tools, docs) and the user's message last."},
    {h:"Worked example (illustrative prices) :", bullets:[
      "1,000,000 requests / day. Big model ≈ $0.01 per request ; small model 10× cheaper = $0.001.",
      "Cache hit rate 20 % (hits cost ≈ $0). Router sends 40 % of the remaining requests to the small model."]},
    {table:[["Step","Requests","Cost / day"],
      ["Baseline : all on the big model","1,000,000 × $0.01","$10,000"],
      ["Cache hits (20 %)","200,000 × $0","$0"],
      ["Small model (40 % of 800,000)","320,000 × $0.001","$320"],
      ["Big model (60 % of 800,000)","480,000 × $0.01","$4,800"],
      ["Total after cache + routing","","$5,120"]]},
    {formula:"cost factor = (1 − 0.2) × (0.6 + 0.4 × 0.1) = 0.512",
     after:"Savings = 48.8 % ≈ $4,880 / day ≈ $146k per 30 days. Ignores router, embedding and cache-lookup costs.",
     rule:"Savings multiply, they don't add : routing alone saves 36 %, cache alone 20 %, together 48.8 % — not 56 %."},
  ],
  facts:["Provider prompt caching : Anthropic bills cache reads at 0.1× the input price (writes 1.25×) ; OpenAI caches prompts ≥ 1,024 tokens automatically.","Semantic caches need their own eval set of near-miss pairs to pick the threshold.","Route on cheap signals first (task type, length) ; an LLM router adds its own latency and cost."]
},
{ id:"prod-obs", parent:"prod", title:"Observability + Tracing",
  blocks:[
    {h:"The key idea :", text:"A trace is one request ; spans are the steps inside it (retrieval, each LLM call, each tool call). When an answer is wrong or slow, the trace shows exactly which step did it."},
    {h:"One trace :", svg: traceSVG, after:"The LLM call is 81 % of the 2.1 s — optimize there first (smaller model, shorter prompt, streaming)."},
    {h:"Log on every LLM span :", table:[["Field","Why"],
      ["prompt version + model snapshot","tie quality changes to a release"],
      ["input / output tokens, cost","cost per user, per feature"],
      ["latency + TTFT","streaming UX, provider issues"],
      ["user / session id","debug one user's complaint"],
      ["user feedback + eval scores","find bad traces → new eval cases"]],
     after:"OpenTelemetry GenAI conventions name these attributes, e.g. gen_ai.request.model, gen_ai.usage.input_tokens, gen_ai.usage.output_tokens — so any backend can read them."},
    {h:"Dashboard + alerts (example thresholds) :", table:[["Metric","Alert when"],
      ["p95 end-to-end latency","> budget (e.g. 4 s) for 10 min"],
      ["Error + timeout rate","> 2 % over 5 min"],
      ["Cost per day","> 120 % of budget"],
      ["Thumbs-down rate","+50 % vs 7-day average"],
      ["Guardrail block rate","2× baseline (attack or bad deploy)"]]},
    {h:"Langfuse sketch (Python SDK v3+) :", code:
`from langfuse import observe, get_client, propagate_attributes
langfuse = get_client()

@observe(as_type="generation")
def call_llm(messages):
    r = client.chat.completions.create(
        model=MODEL, messages=messages)
    langfuse.update_current_generation(
        model=MODEL, metadata={"prompt_version": "support-v7"},
        usage_details={"input": r.usage.prompt_tokens,
                       "output": r.usage.completion_tokens})
    return r.choices[0].message.content

@observe()                         # root span = the trace
def handle(user_id, question):
    with propagate_attributes(user_id=user_id):
        docs = retrieve(question)  # also @observe-d -> child span
        return call_llm(build_prompt(question, docs))`},
  ],
  facts:["Alert on p95 / p99, not averages — the slow tail is what users feel.","Prompt and output text can contain PII : redact or sample before storing.","The Langfuse OpenAI drop-in (from langfuse.openai import openai) captures generations automatically."]
},
{ id:"prod-cicd", parent:"prod", title:"LLMOps CI/CD",
  blocks:[
    {h:"The key idea :", text:"Prompts and model choices are code. Version them, test them with evals on every change, ship them gradually, and keep the last good version one switch away."},
    {h:"The pipeline :", svg: pipeSVG, after:"Every trace logs app version · prompt version · model snapshot, so any metric change can be tied to a release."},
    {h:"Versioning :", bullets:[
      ["Prompts","in git or a prompt registry with labels (production / staging) — never edited live without a version."],
      ["Models","pin dated snapshots, not moving aliases ; an alias can change behavior under you."],
      ["Eval sets","versioned too, so scores stay comparable over time."]]},
    {h:"Shadow vs canary :", table:[["","Shadow","Canary"],
      ["Users see new output ?","no — runs in parallel","yes, a small slice (1–10 %)"],
      ["Extra cost","≈ 2× calls on mirrored traffic","≈ none"],
      ["Measures","latency, diffs, judge scores","real feedback + business metrics"]],
     rule:"Rollback = flip the prompt label or config back. Seconds, no rebuild."},
    {h:"Dockerfile :", code:
`FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0"]`},
    {h:"GitHub Actions eval gate :", code:[
      "# .github/workflows/evals.yml",
      "name: evals",
      "on: pull_request",
      "jobs:",
      "  evals:",
      "    runs-on: ubuntu-latest",
      "    steps:",
      "      - uses: actions/checkout@v4",
      "      - uses: actions/setup-python@v5",
      "        with: { python-version: \"3.12\" }",
      "      - run: pip install -r requirements.txt",
      "      - run: pytest evals/ -q     # red X blocks the merge",
      "        env:",
      "          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}"].join("\n"),
     after:"Make the job a required status check in branch protection, or it only warns."},
  ],
  facts:["Never bake API keys into the image — inject them at runtime from a secret store.","Canary needs a decision rule up front : which metric, how much worse, over how many requests.","Re-run the eval gate when the provider updates a model, not only when you change code."]
},
{ id:"prod-mm", parent:"prod", title:"Multimodal 101",
  blocks:[
    {h:"Images → tokens (ViT) :", svg: vit,
     formula:"224 / 16 = 14  →  14 × 14 = 196 patches",
     after:"Each patch = 16 × 16 × 3 = 768 numbers. It is flattened and linearly projected to a d-dim token (ViT-B/16 : d = 768), plus a position embedding and a [CLS] token."},
    {h:"CLIP : contrastive image-text training :", svg: clip,
     after:"A batch of N (image, caption) pairs gives an N × N grid ; only the diagonal matches. The result : images and text in one shared embedding space."},
    {h:"Vision-language model + audio :", diag:[
      {t:"VLM (LLaVA-style)", flow:[["image","vision encoder","projector (MLP)","LLM"]], cap:"336 px / 14 = 24 → 24 × 24 = 576 image tokens (LLaVA-1.5)"},
      {t:"speech (Whisper)", flow:[["audio","log-Mel spectrogram","encoder","decoder"]], cap:"16 kHz audio · 30 s windows · 80 mel bins (128 in large-v3) → text"}]},
    {h:"How they fail :", table:[["Failure","Example","Mitigation"],
      ["OCR errors","8 ↔ B, small print, handwriting","higher resolution / tiling ; dedicated OCR"],
      ["Counting","\"how many people ?\" off in crowds","detector model ; count per tile"],
      ["Spatial reasoning","left ↔ right, above ↔ below","grounding with boxes ; per-skill evals"],
      ["Hallucinated details","describes text or objects not there","verify with targeted yes/no checks"],
      ["Lost detail","image downscaled before encoding","crop the region of interest"]]},
  ],
  facts:["Image tokens cost money : a big image can be hundreds to thousands of tokens.","Eval multimodal features with their own test set — text evals won't catch these failures.","Video = frames sampled over time → many image tokens ; sampling rate trades cost vs detail."]
},
]);
})();
