/* Deep dives — LLM APIs + Prompt Engineering (parent: llm101). */
(function(){
const INK="#111111", PINK="#111111", PFILL="#ededf0";
const box=(x,y,w,h,t,hl,fs)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${hl?PFILL:'#fff'}" stroke="${hl?PINK:INK}" stroke-width="${hl?2.5:2}"/><text x="${x+w/2}" y="${y+h/2+5}" font-size="${fs||15}" text-anchor="middle">${t}</text>`;

/* context window budget: 128k stacked bar */
const SEG=[["system + tools",6,false],["retrieved docs",40,false],["chat history",50,false],["user msg",2,false],["output reserve",8,true],["free",22,false]];
let budget=`<svg width="650" height="175" viewBox="0 0 650 175" font-family="Balsamiq Sans, sans-serif" fill="${INK}">`;
{ let x=20; const S=600/128;
  SEG.forEach(([n,k,hl],i)=>{
    const w=k*S;
    budget+=`<rect x="${x}" y="60" width="${w}" height="46" fill="${hl?PFILL:(n==='free'?'#fff':(i%2?'#f4f4f5':'#fff'))}" stroke="${hl?PINK:INK}" stroke-width="2" ${n==='free'?'stroke-dasharray="6 4"':''}/>`;
    if(w>90) budget+=`<text x="${x+w/2}" y="80" font-size="16" text-anchor="middle">${n}</text><text x="${x+w/2}" y="99" font-size="16" text-anchor="middle">${k}k</text>`;
    else { const up=i%2===0, cx=x+w/2;
      const anchor = cx<120?'start':(cx>520?'end':'middle'), tx = anchor==='start'?20:(anchor==='end'?630:cx);
      budget+=`<path d="M${cx} ${up?58:108} L${cx} ${up?44:122}" stroke="${hl?PINK:INK}" stroke-width="1.5"/><text x="${tx}" y="${up?38:140}" font-size="16" text-anchor="${anchor}" ${hl?`fill="${PINK}" font-weight="700"`:''}>${n} ${k}k</text>`; }
    x+=w; });
  budget+=`<text x="20" y="168" font-size="15">0</text><text x="620" y="168" font-size="15" text-anchor="end">128k tokens</text></svg>`;
}

/* function-calling loop as a 3-lane sequence */
const ah='marker-end="url(#ah-api3)"';
const lanes=[["Your app",90],["LLM API",330],["Your tool code",560]];
let fc=`<svg width="650" height="300" viewBox="0 0 650 300" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">
<defs><marker id="ah-api3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>`;
lanes.forEach(([n,x],i)=>{ fc+=box(x-70,8,140,36,n,i===1)+`<path d="M${x} 44 L${x} 292" stroke="${INK}" stroke-width="1.5" stroke-dasharray="5 5"/>`; });
const msg=(y,x1,x2,t,hl,tx)=>`<path d="M${x1} ${y} L${x2} ${y}" stroke="${hl?PINK:INK}" stroke-width="2.2" fill="none" ${ah}/><text x="${tx||(x1+x2)/2}" y="${y-8}" font-size="16" text-anchor="middle" ${hl?`fill="${PINK}" font-weight="700"`:''}>${t}</text>`;
fc+=msg(80,92,328,"① messages + tool schemas");
fc+=msg(120,328,92,"② tool_call : get_order(\"A17\")",true);
fc+=msg(160,92,558,"③ you run the function",false,445);
fc+=msg(200,558,92,"④ {status: shipped}",false,445);
fc+=msg(240,92,328,"⑤ result as role=\"tool\"");
fc+=msg(280,328,92,"⑥ final text answer",true);
fc+=`</svg>`;

window.PAGES = (window.PAGES || []).concat([
{ id:"api-tokens", parent:"llm101", title:"Tokens, Context Windows + Cost Math",
  blocks:[
    {h:"The key idea :", text:"Models don't read characters or words — they read tokens: sub-word pieces from a fixed vocabulary (BPE). You are billed per token, limited per token, and slowed down per token."},
    {h:"Real splits (OpenAI o200k_base tokenizer) :", table:[["Text","Tokens","Pieces"],
      ["The cat sat on the mat.","7","The | ␣cat | ␣sat | ␣on | ␣the | ␣mat | ."],
      ["strawberry","3","st | raw | berry"],
      ["Unbelievable tokenization!","6","Un | bel | ievable | ␣token | ization | !"],
      ["2026-12-10","6","202 | 6 | - | 12 | - | 10"]],
     after:"Common English words = 1 token. Rare words, numbers and code split into many. Each tokenizer splits differently."},
    {h:"The context window is a budget :", svg:budget,
     text:"Everything shares one window: system prompt, tool schemas, retrieved docs, history, the new message — and the answer. Input + output must fit."},
    {h:"Worked example : cost of one call", table:[["","Tokens","Example price","Cost"],
      ["Input","2,000","$3 / 1M","2,000 × 3 / 1M = $0.0060"],
      ["Output","500","$15 / 1M","500 × 15 / 1M = $0.0075"],
      ["Per call","","","$0.0135"],
      ["× 100k calls / day","","","$1,350 / day ≈ $40,500 / 30 days"]],
     formula:"cost = in_tokens × in_price + out_tokens × out_price",
     rule:"Prices here are examples only — check your provider's pricing page. Output tokens usually cost several times more than input (4–5× is common)."},
  ],
  facts:["Rule of thumb for English: 1 token ≈ 4 characters ≈ ¾ of a word.","Count tokens with the real tokenizer (tiktoken, or the provider's token-count endpoint), not by guessing.","Prompt caching bills a repeated prefix at a discount — put the stable parts (system, tools) first."]
},
{ id:"api-sampling", parent:"llm101", title:"Sampling Parameters",
  blocks:[
    {h:"The key idea :", text:"The model outputs a probability for every token in the vocabulary. Sampling settings decide which tokens are allowed and how flat the odds are before one is picked.",
     formula:"pᵢ = softmax(zᵢ / T)   ·   T = temperature"},
    {h:"Worked example : \"The cat sat on the ___\"", table:[["Token","p (T = 1)","T = 0.5","T = 1.5","top-k = 3","top-p = 0.85"],
      ["mat","0.50","0.795","0.369","0.610","0.556"],
      ["floor","0.20","0.127","0.200","0.244","0.222"],
      ["sofa","0.12","0.046","0.143","0.146","0.133"],
      ["bed","0.08","0.020","0.109","✗","0.089"],
      ["roof","0.05","0.008","0.080","✗","✗"],
      ["moon","0.03","0.003","0.057","✗","✗"],
      ["banana","0.02","0.001","0.043","✗","✗"]],
     after:"Top-k keeps the 3 likeliest and renormalizes (÷ 0.82). Top-p keeps the smallest set whose total reaches 0.85: 0.50 + 0.20 + 0.12 = 0.82 is not enough, so bed joins (0.90), renormalized ÷ 0.90."},
    {h:"What each knob does :", bullets:[
      ["Temperature","T < 1 sharpens toward the top token ; T > 1 flattens. T → 0 ≈ greedy (always the top token)."],
      ["Top-k","hard cap on how many tokens can be picked. Blind to the shape of the distribution."],
      ["Top-p (nucleus)","adaptive cut-off : few candidates when the model is confident, many when it isn't."]]},
    {h:"When to use what :", table:[["Task","Setting"],
      ["Extraction, classification, code","T = 0 – 0.2"],
      ["General assistant / chat","T ≈ 0.7, top-p ≈ 0.9 – 1"],
      ["Brainstorming, creative writing","T = 0.9 – 1.2"]],
     rule:"Tune temperature OR top-p, not both. T = 0 is still not guaranteed to be deterministic on hosted APIs."},
  ],
  facts:["Some reasoning models ignore or reject temperature / top-p — check the model's docs.","Higher temperature raises the chance of rare, wrong tokens — and errors compound over long outputs.","Want variety AND quality? Sample several answers at T ≈ 0.8 and pick or vote."]
},
{ id:"api-tools", parent:"llm101", title:"Structured Outputs + Function Calling",
  blocks:[
    {h:"The key idea :", text:"The model never runs your code. It returns a structured request (\"call get_order with id A17\"); your code runs it and sends back the result."},
    {h:"The loop :", svg:fc},
    {h:"1 · Describe a tool (OpenAI Chat Completions) :", code:
`tools = [{
  "type": "function",
  "function": {
    "name": "get_order",
    "description": "Look up an order by its id.",
    "strict": True,
    "parameters": {
      "type": "object",
      "properties": {"order_id": {"type": "string"}},
      "required": ["order_id"],
      "additionalProperties": False}}}]`},
    {h:"2 · Force a typed answer (Pydantic + Responses API) :", code:
`class Invoice(BaseModel):
    vendor: str
    total: float
    currency: str

resp = client.responses.parse(
    model=MODEL,
    input=[{"role": "user", "content": invoice_text}],
    text_format=Invoice)
inv = resp.output_parsed          # an Invoice object`},
    {h:"3 · Validate + retry (when there's no strict mode) :", code:
`for attempt in range(3):
    raw = call_llm(messages)
    try:
        return Invoice.model_validate_json(raw)
    except ValidationError as e:
        fix = f"Invalid: {e}. Return fixed JSON."
        messages += [{"role": "assistant", "content": raw},
                     {"role": "user", "content": fix}]
raise RuntimeError("no valid output after 3 tries")`,
     rule:"Strict schemas guarantee shape, not truth. Still check business rules (total > 0, id exists) and handle refusals."},
  ],
  facts:["Tool arguments arrive as a JSON string — json.loads() them and validate before running anything.","Several tool_calls can come back in one turn ; answer each with its own tool_call_id.","Tool descriptions are prompts : name and describe tools as you would for a new teammate."]
},
{ id:"api-prompting", parent:"llm101", title:"Prompt Engineering Patterns",
  blocks:[
    {h:"The key idea :", text:"A prompt is a spec for a smart new hire with zero context. Say who they are, what they have, what to do, and exactly what to hand back."},
    {h:"Anatomy of a good prompt :", diag:[{plain:true, flow:[["Role","Context","Task"],["Format","Examples"]], cap:"role → context → task → format → examples (few-shot)"}]},
    {h:"A reusable template (XML tags separate the parts) :", code:
`PROMPT = """You are a senior support agent for Acme.

<policy>
{policy}
</policy>

<ticket>
{ticket}
</ticket>

Classify the ticket as one of: billing, bug, how_to.
Think it through inside <thinking> tags, then answer
inside <answer> tags with only the label.

<example>
Ticket: "I was charged twice" -> <answer>billing</answer>
</example>"""
msg = PROMPT.format(policy=policy, ticket=ticket)`},
    {h:"Patterns :", bullets:[
      ["Few-shot","2–5 diverse examples. The model copies their format, length and style — including their flaws."],
      ["Chain-of-thought","ask for reasoning before the answer on non-reasoning models. Parse only the final tag."],
      ["Reasoning models","they already think internally : give the goal and constraints, not step-by-step instructions."],
      ["Long docs","put documents first, the question last."]]},
    {h:"Anti-patterns → fixes :", table:[["Anti-pattern","Fix"],
      ["\"Be concise\" (vague)","\"Max 3 bullets, ≤ 15 words each\""],
      ["Only saying what NOT to do","say what to do instead"],
      ["Instructions mixed into data","wrap data in tags ; instructions outside"],
      ["One example only","several varied examples"],
      ["Prompt edits judged by vibes","a fixed test set + diff the scores"]]},
  ],
  facts:["Explain WHY a rule exists — models generalize better from reasons than from bare commands.","Prefilling or a strict schema beats \"please output JSON\".","Version prompts in files and review changes like code."]
},
{ id:"api-reliability", parent:"llm101", title:"Reliability in Production",
  blocks:[
    {h:"The key idea :", text:"LLM APIs are slow, rate-limited and sometimes down. Treat every call as a network call that will fail: stream it, time it out, retry it carefully, and have a plan B."},
    {h:"Streaming (Server-Sent Events) :", text:"Tokens arrive as data: lines while they are generated — the user sees text in ~1 s instead of waiting for the whole answer.",
     code:
`# wire:  data: {"choices":[{"delta":{"content":"Hel"}}]}
#        data: ...            (one event per small text delta)
#        data: [DONE]
stream = client.chat.completions.create(
    model=MODEL, messages=messages, stream=True)
for chunk in stream:
    if chunk.choices and chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="")`},
    {h:"Exponential backoff + full jitter :", table:[["Retry #","Max wait = min(30 s, 2ⁿ⁻¹ s)","Actual sleep"],
      ["1","1 s","random 0 – 1 s"],["2","2 s","random 0 – 2 s"],["3","4 s","random 0 – 4 s"],["4","8 s","random 0 – 8 s"],["5","16 s","random 0 – 16 s"]],
     after:"Worst case 1 + 2 + 4 + 8 + 16 = 31 s. Jitter spreads clients out so they don't all retry at the same instant."},
    {h:"A retry + fallback loop :", code:
`RETRYABLE = (RateLimitError, APITimeoutError,
             APIConnectionError, InternalServerError)
client = OpenAI(timeout=30, max_retries=0)  # we retry ourselves

def call(messages, models=(PRIMARY, FALLBACK), tries=5):
    for model in models:
        for n in range(tries):
            try:
                return client.chat.completions.create(
                    model=model, messages=messages)
            except RETRYABLE:
                time.sleep(random.uniform(0, min(30, 2 ** n)))
    raise RuntimeError("all models failed")`,
     rule:"Retry 429 / 5xx / timeouts. Never retry 400s — fix the request. Honor a Retry-After header if one is sent."},
    {h:"The rest of the checklist :", bullets:[
      ["Rate limits","providers cap requests AND tokens per minute. Queue + throttle before you hit 429."],
      ["Idempotency","retries can repeat side effects. Give tool actions an idempotency key so a retry can't email or charge twice."],
      ["Fallbacks","a second model or provider ; test it regularly, not only during the outage."]]},
  ],
  facts:["The OpenAI Python SDK already retries some errors (2 times by default) — know it so you don't double-retry.","Set a timeout on every call ; a hung request blocks a worker forever.","Library option : tenacity's wait_random_exponential gives the same backoff + jitter as a decorator."]
},
]);
})();
