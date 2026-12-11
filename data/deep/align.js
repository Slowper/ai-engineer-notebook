/* Deep dives — Alignment (parent: align). */
(function(){
const INK="#111111", PINK="#111111";
const rbox=(x,y,w,h,t,sub,hl,dash)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${hl?'#ededf0':'#fff'}" stroke="${hl?PINK:INK}" stroke-width="2.2"${dash?' stroke-dasharray="6 5"':''}/>`+
  `<text x="${x+w/2}" y="${y+(sub?h/2-2:h/2+6)}" font-size="15.5" text-anchor="middle" font-weight="700">${t}</text>`+
  (sub?`<text x="${x+w/2}" y="${y+h/2+15}" font-size="12.5" text-anchor="middle">${sub}</text>`:'');
const mk=id=>`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>`;

/* reward model training pair */
const rmSVG = `<svg width="660" height="170" viewBox="0 0 660 170" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-al1')}
  ${rbox(10,60,90,46,"prompt x")}
  ${rbox(140,15,130,46,"y chosen","human preferred",true)}
  ${rbox(140,105,130,46,"y rejected")}
  ${rbox(310,55,140,56,"Reward model","LLM + scalar head")}
  <text x="490" y="40" font-size="16" font-weight="700" fill="${PINK}">r = 2.0</text>
  <text x="490" y="140" font-size="16" font-weight="700">r = 0.5</text>
  <text x="555" y="80" font-size="14">σ(2.0 − 0.5)</text><text x="555" y="100" font-size="14">= 0.82</text>
  <g stroke="${INK}" stroke-width="2" fill="none" marker-end="url(#ah-al1)">
    <path d="M100 75 L138 42"/><path d="M100 92 L138 124"/><path d="M270 38 L308 70"/><path d="M270 128 L308 98"/>
    <path d="M450 72 L486 44"/><path d="M450 94 L486 128"/></g></svg>`;

/* PPO: four models */
const ppoSVG = `<svg width="660" height="268" viewBox="0 0 660 268" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-al2')}
  ${rbox(10,92,80,46,"prompt")}
  ${rbox(125,85,130,60,"Policy πθ","trained",true)}
  ${rbox(290,92,95,46,"answer y")}
  ${rbox(430,10,215,52,"Reference πref","frozen SFT copy → KL")}
  ${rbox(430,88,215,52,"Reward model","frozen → score r")}
  ${rbox(430,166,215,52,"Value model V","trained critic → baseline")}
  <g stroke="${INK}" stroke-width="2" fill="none" marker-end="url(#ah-al2)">
    <path d="M90 115 L123 115"/><path d="M255 115 L288 115"/>
    <path d="M385 105 L428 40"/><path d="M385 115 L428 114"/><path d="M385 125 L428 190"/>
    <path d="M430 210 C 330 248, 220 248, 190 148" stroke="${PINK}" stroke-dasharray="6 5"/></g>
  <text x="310" y="262" font-size="13.5" fill="${PINK}" text-anchor="middle">advantages (GAE) → PPO update of policy + value</text></svg>`;

/* GRPO group: 4 samples, rewards [1,0,0,1] */
const grpoSVG = (()=>{
  const r=[1,0,0,1], A=[0.87,-0.87,-0.87,0.87];
  let s=`<svg width="660" height="215" viewBox="0 0 660 215" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-al3')}
  ${rbox(10,80,95,46,"prompt q")}
  <text x="300" y="16" font-size="13.5" text-anchor="middle">G = 4 samples</text>
  <text x="400" y="16" font-size="13.5" text-anchor="middle">reward</text>
  <text x="520" y="16" font-size="13.5" text-anchor="middle">advantage A = (r − 0.5) / 0.577</text>
  <line x1="520" y1="24" x2="520" y2="205" stroke="#d4d4d8" stroke-width="1.5"/>`;
  r.forEach((v,i)=>{ const y=26+i*46;
    s+=rbox(240,y,120,36,"answer "+(i+1)+(v?" ✓":" ✗"),null,v===1);
    s+=`<text x="400" y="${y+24}" font-size="16" text-anchor="middle" font-weight="700">${v}</text>`;
    const w=Math.abs(A[i])*70;
    s+=`<rect x="${A[i]>0?520:520-w}" y="${y+8}" width="${w}" height="20" rx="4" fill="${A[i]>0?'#ededf0':'#fff'}" stroke="${A[i]>0?PINK:INK}" stroke-width="2"/>`;
    s+=`<text x="${A[i]>0?520+w+6:520-w-6}" y="${y+23}" font-size="14" text-anchor="${A[i]>0?'start':'end'}">${A[i]>0?'+':'−'}0.87</text>`;
    s+=`<path d="M105 103 L237 ${y+18}" stroke="${INK}" stroke-width="1.8" fill="none" marker-end="url(#ah-al3)"/>`; });
  return s+`</svg>`;
})();

window.PAGES = (window.PAGES || []).concat([
{ id:"al-rm", parent:"align", title:"Reward Models + Bradley–Terry",
  blocks:[
    {h:"The key idea :", text:"Humans can't give answers a reliable score out of 10, but they can say which of two answers is better. A reward model turns those pairwise choices into one number per answer.",
     svg:rmSVG},
    {h:"The Bradley–Terry model :", formula:"P(a ≻ b) = σ(r_a − r_b) = 1 / (1 + e^−(r_a − r_b))",
     text:"Train the reward model to make the human's choice likely. Only the difference of rewards matters, so adding a constant to every reward changes nothing.",
     after:"Loss per pair : L = −log σ(r_chosen − r_rejected)"},
    {h:"Worked example :", table:[["Case","r_chosen","r_rejected","σ(diff)","Loss"],
      ["RM agrees with human","2.0","0.5","σ(1.5) = 0.82","0.20"],
      ["RM undecided","1.0","1.0","σ(0) = 0.50","ln 2 = 0.69"],
      ["RM disagrees","0.5","2.0","σ(−1.5) = 0.18","1.70"]],
     rule:"Pairwise accuracy on a held-out set (how often r_chosen > r_rejected) is the main RM metric. InstructGPT's labelers agreed with each other only ~73 % of the time — a ceiling for any RM."},
    {h:"Architecture :", bullets:[
      "Start from the SFT model, replace the LM head with a linear layer → 1 scalar.",
      "Read the scalar at the last token of (prompt + answer).",
      "Usually 1 epoch : reward models overfit preference data fast."]},
  ],
  facts:["The RM is a proxy. Optimize it too hard and the policy finds its blind spots (reward hacking).","Bradley–Terry is the same model used for Elo-style chess and Chatbot Arena ratings.","DPO uses this exact preference model — it just never trains a separate RM."]
},
{ id:"al-ppo", parent:"align", title:"RLHF with PPO",
  blocks:[
    {h:"Four models in memory :", svg:ppoSVG},
    {h:"The objective :", formula:"maximize  E[ r_RM(x, y) ]  −  β · KL( πθ(·|x) ‖ πref(·|x) )",
     text:"In practice the KL is applied per token : every token earns −β · log(πθ(yₜ) / πref(yₜ)), and the reward-model score is added at the last token. The value model predicts future reward so each token gets an advantage Aₜ."},
    {h:"PPO's clipped update (ε = 0.2) :", text:"ρ = πθ(y) / π_old(y) : how much more likely the updated policy makes a token than the policy that sampled it.", formula:"L = min( ρ · A ,  clip(ρ, 1 − ε, 1 + ε) · A )",
     table:[["Advantage","Ratio ρ","Used term","Gradient?"],
      ["A = +1","1.5","clip → 1.2 · A","none — already pushed enough"],
      ["A = +1","0.9","0.9 · A","yes — push probability up"],
      ["A = −1","0.5","clip → 0.8 · A","none — already pushed down enough"]]},
    {h:"Why it's hard :", bullets:[
      ["Memory","2 trained + 2 frozen LLM-sized models at once."],
      ["Speed","every step must generate answers token by token — usually the slowest part."],
      ["Instability","many knobs (β, ε, GAE λ, value loss weight) and a critic learning from one end-of-answer reward."],
      ["Hacking","the policy exploits a learned, imperfect reward model."]]},
  ],
  facts:["InstructGPT (2022) : a 1.3B RLHF model was preferred over the 175B GPT-3 by labelers.","β too small → drift into weird text that the RM likes; too large → barely changes.","PPO = policy gradient + clipping so one batch can't move the policy too far."]
},
{ id:"al-dpo", parent:"align", title:"DPO — The Math",
  blocks:[
    {h:"The key idea :", text:"The KL-constrained RLHF problem has a closed-form best policy : π*(y|x) ∝ πref(y|x) · exp(r(x,y) / β). Flip it around and the reward is a log-ratio : r = β · log(π*/πref) + const. Plug that into Bradley–Terry, the constant cancels, and you get a loss on the policy directly."},
    {formula:"L = −log σ( β [ log πθ(y_w|x)/πref(y_w|x) − log πθ(y_l|x)/πref(y_l|x) ] )",
     after:"y_w = chosen (winner), y_l = rejected (loser). β · log(πθ/πref) is the 'implicit reward'."},
    {h:"Worked example (β = 0.1, sequence log-probs) :", table:[["","log πθ","log πref","log-ratio","implicit reward"],
      ["chosen y_w","−12.0","−14.0","+2.0","+0.2"],
      ["rejected y_l","−15.0","−13.0","−2.0","−0.2"]],
     after:"Margin = 2.0 − (−2.0) = 4.0 → β · 4.0 = 0.4 → σ(0.4) = 0.60 → loss = 0.51. At step 0 πθ = πref, the margin is 0 and the loss is ln 2 = 0.69. Each pair's gradient is weighted by σ(−0.4) = 0.40 : pairs the model already ranks correctly push less."},
    {h:"Choosing β :", table:[["β","Effect"],["0.01 – 0.05","weak leash : moves far from the SFT model ; more drift / verbosity risk"],["0.1","common default (TRL's default)"],["0.5+","strong leash : stays close to SFT, learns less"]]},
    {h:"Data + code (TRL) :", code:
`{"prompt":   "Explain KV caching in one sentence.",
 "chosen":   "It stores past keys and values so each new ...",
 "rejected": "KV caching is a kind of database index ..."}

args = DPOConfig(output_dir="dpo", beta=0.1, learning_rate=5e-7)
trainer = DPOTrainer(model=model, ref_model=None, args=args,
                     train_dataset=ds, processing_class=tok)
trainer.train()     # ref_model=None → a frozen copy is used`},
  ],
  facts:["Watch rewards/margins and rewards/accuracies in the logs — TRL reports both.","Both log-probs can fall while the margin grows; a sharp drop in chosen log-prob is a warning sign.","DPO is offline : it never samples from the policy during training, which is why it's cheap."]
},
{ id:"al-grpo", parent:"align", title:"GRPO — Group-Relative Advantages",
  blocks:[
    {h:"The key idea :", text:"For each prompt, sample G answers and score them. An answer's advantage is how much better it did than its own group. The group mean replaces PPO's value model — no critic to train or store.",
     svg:grpoSVG},
    {h:"Worked example : rewards [1, 0, 0, 1]", bullets:[
      ["Mean","(1 + 0 + 0 + 1) / 4 = 0.5"],
      ["Std","sample std (n − 1) = 0.577 ; population std = 0.5"],
      ["Advantages","Aᵢ = (rᵢ − mean) / (std + ε) → [+0.87, −0.87, −0.87, +0.87] (or ±1 with population std). Same signs either way."],
      ["Every token","of answer i gets the same Aᵢ — correct answers are pushed up, wrong ones down."],
      ["All-equal group","[1,1,1,1] or [0,0,0,0] → std = 0 → A = 0 → no learning signal. Prompts must be neither too easy nor too hard."]]},
    {h:"The objective :", formula:"J = mean over i, t of  min( ρᵢₜ Aᵢ , clip(ρᵢₜ, 1−ε, 1+ε) Aᵢ )  −  β · KL(πθ ‖ πref)",
     after:"KL estimated per token as πref/πθ − log(πref/πθ) − 1 (always ≥ 0). Some newer recipes (e.g. DAPO) drop the KL term or the std division."},
    {h:"PPO vs GRPO :", table:[["","PPO","GRPO"],["Samples per prompt","1 (typically)","G (e.g. 4 – 64)"],["Baseline","learned value model","group mean reward"],["Models in memory","policy, ref, reward, value","policy, ref (+ reward fn)"],["Best fit","learned reward models","verifiable rewards (math, code)"]]},
  ],
  facts:["Introduced in DeepSeekMath (2024); used to train DeepSeek-R1's reasoning.","Bigger G = better baseline estimate, but G× more generation per prompt.","With a rule-based reward and no critic, the only big model trained is the policy."]
},
{ id:"al-rlvr", parent:"align", title:"Verifiable Rewards + Reasoning RL",
  blocks:[
    {h:"The key idea :", text:"RLVR = RL with rewards computed by a checker, not a learned model : the math answer matches, the code passes tests, the JSON validates. Much harder to game than a reward model, so you can push RL for many more steps."},
    {h:"GRPO on GSM8K with TRL :", code:
`import re
from datasets import load_dataset
from trl import GRPOConfig, GRPOTrainer

SYSTEM = "Reason in <think></think>, then give <answer>N</answer>. "
ds = load_dataset("openai/gsm8k", "main", split="train")
ds = ds.map(lambda x: {"prompt": SYSTEM + x["question"],
          "answer": x["answer"].split("####")[-1].strip()})

def correct(completions, answer, **kw):  # dataset cols → kwargs
    out = []
    for c, a in zip(completions, answer):
        m = re.search(r"<answer>(.*?)</answer>", c, re.S)
        out.append(1.0 if m and m.group(1).strip() == a else 0.0)
    return out

def fmt(completions, **kw):          # small bonus for the format
    pat = r"^<think>.*?</think>\\s*<answer>.*?</answer>$"
    return [0.2 if re.match(pat, c.strip(), re.S) else 0.0
            for c in completions]

cfg = GRPOConfig(output_dir="grpo", num_generations=8,
                 max_completion_length=512, learning_rate=1e-6)
GRPOTrainer(model="Qwen/Qwen2.5-1.5B-Instruct", args=cfg,
            reward_funcs=[correct, fmt], train_dataset=ds).train()`,
     after:"The total reward is the sum of the functions. Keep correctness dominant (1.0 vs 0.2) so format alone can't win."},
    {h:"Reward hacking — seen in practice :", table:[["Reward","Hack","Fix"],
      ["format only","perfect tags, wrong answer","format = small bonus"],
      ["loose answer parsing","lists many answers, one matches","strict : only the final <answer>"],
      ["unit tests","special-cases tests, edits tests","hidden tests, read-only sandbox"],
      ["LLM judge","flattery, \"this is correct\" injections","rubric + spot-check samples"],
      ["length-linked","padding, repetition","length penalty / cap"]]},
    {h:"What to monitor :", table:[["Signal","Healthy","Warning"],
      ["train reward","rises, then plateaus","jumps to max fast → hacking?"],
      ["held-out accuracy","rises with reward","flat while reward rises"],
      ["completion length","often grows on reasoning","hits max length → truncated"],
      ["KL to reference","grows slowly","shoots up → lower LR / raise β"],
      ["zero-std groups","small fraction","large → data too easy / hard"]]},
  ],
  facts:["Read 20 raw samples every few hundred steps — numbers alone hide hacks.","Strip whitespace, normalize numbers (\"1,000\" vs \"1000\") before comparing answers.","Effective batch size must be divisible by num_generations in TRL."]
},
]);
})();
