/* Deep dives — LLM Evaluations (parent: evals). */
(function(){
const INK="#111111", PINK="#111111";
const mk = id=>`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>`;
/* box helper: label may be an array of lines */
function box(x,y,w,h,label,o={}){
  const lines = Array.isArray(label)?label:[label], fs=o.fs||14, lh=fs+3;
  const y0 = y + h/2 - (lines.length-1)*lh/2 + fs*0.35;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${o.hl?'#ededf0':'#fff'}" stroke="${o.hl?PINK:INK}" stroke-width="${o.hl?2.5:2}"${o.dash?' stroke-dasharray="6 5"':''}/>`+
    lines.map((t,i)=>`<text x="${x+w/2}" y="${y0+i*lh}" font-size="${fs}" text-anchor="middle">${t}</text>`).join('');
}

/* error analysis: tally bar chart (illustrative) */
const tally = [["Stale / wrong doc retrieved",14],["Invented a policy detail",9],["Ignored the JSON format",6],["No hand-off to a human",5],["Wrong tone",3]];
let tallySVG = `<svg width="640" height="${tally.length*34+40}" viewBox="0 0 640 ${tally.length*34+40}" font-family="Balsamiq Sans, sans-serif" fill="${INK}">`;
tally.forEach(([lab,n],i)=>{
  const y=10+i*34;
  tallySVG += `<text x="230" y="${y+19}" font-size="15" text-anchor="end">${lab}</text>`+
    `<rect x="242" y="${y}" width="${n*24}" height="24" rx="5" fill="${i===0?'#ededf0':'#fff'}" stroke="${i===0?PINK:INK}" stroke-width="2"/>`+
    `<text x="${250+n*24}" y="${y+18}" font-size="15">${n}</text>`;
});
tallySVG += `<text x="320" y="${tally.length*34+32}" font-size="13" text-anchor="middle">100 traces read · 34 failed · one trace can carry 2 tags</text></svg>`;

/* CI gate */
const ciSVG = `<svg width="620" height="210" viewBox="0 0 620 210" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-ev4')}
  ${box(5,60,95,50,"PR opened",{fs:15})}
  ${box(125,60,100,50,"run evals",{fs:15})}
  ${box(250,60,105,50,["compare to","baseline"],{fs:15})}
  <polygon points="445,30 515,85 445,140 375,85" fill="#fff" stroke="${INK}" stroke-width="2"/>
  <text x="445" y="80" font-size="15" text-anchor="middle">drop &gt;</text><text x="445" y="99" font-size="15" text-anchor="middle">threshold ?</text>
  ${box(530,12,85,44,"block ✗",{hl:true,fs:16})}
  ${box(530,114,85,44,"merge ✓",{fs:16})}
  <text x="508" y="40" font-size="14" text-anchor="end">yes</text><text x="508" y="140" font-size="14" text-anchor="end">no</text>
  <g stroke="${INK}" stroke-width="2" fill="none" marker-end="url(#ah-ev4)">
    <path d="M100 85 L123 85"/><path d="M225 85 L248 85"/><path d="M355 85 L373 85"/>
    <path d="M497 70 L528 40"/><path d="M497 100 L528 130"/>
    <path d="M572 158 C 572 200, 302 200, 302 112"/>
  </g>
  <text x="440" y="205" font-size="14" text-anchor="middle">new scores become the baseline</text>
</svg>`;

window.PAGES = (window.PAGES || []).concat([
{ id:"ev-error", parent:"evals", title:"Error Analysis Comes First",
  blocks:[
    {h:"The key idea :", text:"Don't start with metrics. Read real outputs, name what goes wrong in your own words, group those notes into failure categories, then count. The counts tell you what to fix and which evals to write."},
    {h:"The workflow :", diag:[{t:"from raw traces to a priority list", flow:[["Sample 50–100 traces","Open coding","Axial coding"],["Count per category","Fix the top one","Write an eval for it"]], cap:"repeat until new traces stop revealing new categories (saturation)"}]},
    {h:"Open → axial coding :", table:[["Open code (free note on one trace)","Axial category (grouped)"],
      ["\"quoted the 2023 refund policy\"","Stale / wrong doc retrieved"],
      ["\"promised free shipping, not in the docs\"","Invented a policy detail"],
      ["\"returned prose, not JSON\"","Ignored the JSON format"],
      ["\"user asked for a person 3 times\"","No hand-off to a human"]],
     after:"Write each open code at the first thing that went wrong in the trace. Later errors are often caused by it."},
    {h:"Worked tally (illustrative) :", svg: tallySVG,
     rule:"Fix order = frequency × severity. Here retrieval is the #1 problem, so a better prompt alone won't fix the top issue."},
  ],
  facts:["One domain expert reading traces beats a committee — keep a single \"benevolent dictator\" for labels.","Look at the full trace (retrieval, tool calls), not just the final answer.","Each category becomes either a code check (format) or an LLM judge (invented detail)."]
},
{ id:"ev-judge", parent:"evals", title:"LLM-as-Judge Done Right",
  blocks:[
    {h:"The key idea :", text:"A judge is a classifier you built with a prompt. Make it judge one failure category at a time, with a binary answer, and measure it against human labels before you trust it."},
    {h:"Scoring formats :", table:[["Format","Good for","Watch out"],
      ["Binary PASS / FAIL","one specific criterion","forces a clear definition — that's a feature"],
      ["1–5 scale","rough quality trends","mid-points are vague ; judges drift and cluster at 3–4"],
      ["Pairwise A vs B","comparing two versions","position bias ; run both orders"]]},
    {h:"Known judge biases :", table:[["Bias","What happens","Mitigation"],
      ["Position","prefers the first (or second) answer","swap order, keep only consistent verdicts"],
      ["Verbosity","prefers longer answers","rubric says length ≠ quality ; length-controlled comparisons"],
      ["Self-preference","prefers its own model family's outputs","judge with a different model family"]]},
    {h:"Agreement with humans (100 labels) :", table:[["","Judge PASS","Judge FAIL"],["Human PASS (60)","54  (TP)","6  (FN)"],["Human FAIL (40)","10  (FP)","30  (TN)"]]},
    {formula:"TPR = 54 / 60 = 90 %   ·   TNR = 30 / 40 = 75 %",
     after:"Raw accuracy is 84 %, but TNR matters most: this judge misses 1 in 4 real failures. Iterate on the prompt with a dev split, report on a held-out test split."},
    {h:"Judge prompt sketch :", code:
`JUDGE = """Grade the support bot's answer.
Criterion: it uses ONLY facts found in <docs>.
Reply as JSON: {{"critique": "...", "result": "PASS" or "FAIL"}}
Write the critique first, then the result.
<docs>{docs}</docs>
<question>{q}</question>
<answer>{a}</answer>"""

def judge(q, a, docs):
    r = client.chat.completions.create(
        model="gpt-4.1", temperature=0,
        response_format={"type": "json_object"},
        messages=[{"role": "user",
                   "content": JUDGE.format(docs=docs, q=q, a=a)}])
    out = json.loads(r.choices[0].message.content)
    return out["result"] == "PASS"`,
     after:"{{ }} = literal braces inside str.format. Few-shot examples of borderline PASS / FAIL cases help a lot."},
  ],
  facts:["Correct the judge's raw pass rate p : true rate ≈ (p + TNR − 1) / (TPR + TNR − 1). With p = 70 % above → 69 %.","Critique-before-verdict gives you a readable reason for every FAIL.","Re-check agreement whenever you change the judge prompt or model."]
},
{ id:"ev-metrics", parent:"evals", title:"Metrics That Matter",
  blocks:[
    {h:"Precision, recall, F1 — worked :", text:"A retriever returns 8 chunks ; 6 are relevant ; 10 relevant chunks exist in total.",
     table:[["Metric","Formula","Value","Asks"],
       ["Precision","TP / (TP + FP) = 6 / 8","0.75","of what I returned, how much is right ?"],
       ["Recall","TP / (TP + FN) = 6 / 10","0.60","of what exists, how much did I find ?"],
       ["F1","2·P·R / (P + R) = 0.9 / 1.35","0.667","harmonic mean — low if either is low"]]},
    {h:"pass@k — the unbiased estimator :", text:"Generate n ≥ k samples per problem, count c that pass the unit tests:",
     formula:"pass@k = 1 − C(n − c, k) / C(n, k)",
     code:
`from math import comb
def pass_at_k(n, c, k):
    if n - c < k:
        return 1.0            # every k-subset has a pass
    return 1 - comb(n - c, k) / comb(n, k)

pass_at_k(10, 3, 1)   # 1 - 7/10   = 0.30
pass_at_k(10, 3, 5)   # 1 - 21/252 = 0.917`,
     after:"Average over all problems. Plugging the sample rate into 1 − (1 − c/n)^k is biased — that's why the Codex paper used this form."},
    {h:"Why BLEU / ROUGE are weak for LLM output :", bullets:[
      ["They count n-gram overlap with one reference","but a correct answer can be phrased in many ways."],
      ["Example","ref \"The refund takes 5 days\" : \"You'll get your money back within five days\" scores low, \"The refund takes 50 days\" scores high."]]},
    {h:"Metric → use when :", table:[["Metric","Use when"],
      ["Exact match / regex / JSON schema","closed answers, formats, tool-call arguments"],
      ["Precision / recall / F1","classification, extraction, retrieval"],
      ["pass@k","code with executable unit tests"],
      ["Binary LLM judge","open-ended quality, faithfulness, tone"],
      ["Embedding similarity","rough semantic closeness — not correctness"],
      ["p95 latency + cost per task","always, next to quality"]]},
  ],
  facts:["Report recall@k for retrievers: is the right chunk in the top k at all ?","pass@1 with temperature 0 ≠ pass@1 estimated from n samples at temperature 0.8 — say which.","A metric you can't explain to the product owner is a metric nobody will act on."]
},
{ id:"ev-bench", parent:"evals", title:"Benchmarks + CI Eval Gates",
  blocks:[
    {h:"Benchmarks you'll see quoted :", table:[["Benchmark","Measures","Format"],
      ["MMLU","broad knowledge, 57 subjects","4-choice questions (~14k test)"],
      ["GSM8K","grade-school multi-step math","8.5k word problems, numeric answer"],
      ["HumanEval","writing a Python function from a docstring","164 problems, unit tests, pass@k"],
      ["SWE-bench Verified","fixing real GitHub issues (agentic coding)","500 human-validated tasks ; patch must pass tests"],
      ["GPQA","graduate-level \"Google-proof\" science","448 multiple-choice ; Diamond subset = 198"]],
     after:"Benchmarks rank models. They don't tell you if your app works — only your own eval set does."},
    {h:"Two ways benchmarks stop meaning much :", bullets:[
      ["Contamination","test questions leak into pre-training data (web copies, GitHub). Scores rise without real skill. Checks : n-gram overlap, canary strings, fresh rewritten versions of the test."],
      ["Saturation","top models all score ~90 %+ (MMLU, GSM8K, HumanEval), so differences are noise. Harder successors : MMLU-Pro, GPQA, SWE-bench."]]},
    {h:"The CI gate :", svg: ciSVG},
    {h:"pytest-style gate :", code:
`# evals/test_quality.py — runs on every PR
import json
from app import answer
from evals.lib import load_cases, judge

BASE = json.load(open("evals/baseline.json"))  # {"pass_rate": .86}
MAX_DROP = 0.02                                # 2 points

def test_no_regression():
    cases = load_cases("evals/golden.jsonl")
    ok = sum(judge(c, answer(c["input"])) for c in cases)
    rate = ok / len(cases)
    base = BASE["pass_rate"]
    assert rate >= base - MAX_DROP, f"{rate:.1%} vs {base:.1%}"`,
     rule:"Pick the threshold above run-to-run noise : run the suite 3× on main and look at the spread first."},
  ],
  facts:["Keep fast code checks on every PR ; run expensive judge suites nightly or on labeled PRs.","Also gate on latency and cost, not only quality.","Never let golden eval cases leak into prompts' few-shot examples or fine-tuning data."]
},
]);
})();
