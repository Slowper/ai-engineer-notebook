/* Deep dives — Deep Learning + PyTorch (parent: pytorch). */
(function(){
const INK="#111111", PINK="#111111", PFILL="#ededf0";

/* ---------- norm axes: rows = tokens / samples, cols = features ---------- */
function normGrid(x0, title, sub, mode){
  const R=4, C=6, c=26, y0=40;
  let s=`<text x="${x0+C*c/2}" y="22" font-size="17" font-weight="700" text-anchor="middle">${title}</text>`;
  for(let i=0;i<R;i++) for(let j=0;j<C;j++){
    const on = mode==='col' ? j===2 : i===1;
    s+=`<rect x="${x0+j*c}" y="${y0+i*c}" width="${c-3}" height="${c-3}" rx="3" fill="${on?PFILL:'#fff'}" stroke="${on?PINK:INK}" stroke-width="${on?2.2:1.3}"/>`;
  }
  s+=`<text x="${x0+C*c/2}" y="${y0+R*c+20}" font-size="14" text-anchor="middle">${sub}</text>`;
  return s;
}
const normSVG = `<svg width="640" height="195" viewBox="0 0 640 195" font-family="Balsamiq Sans, sans-serif" fill="${INK}">
  <text x="14" y="96" font-size="14" transform="rotate(-90 14 96)" text-anchor="middle">batch / tokens</text>
  ${normGrid(40,'BatchNorm','stats per feature, over the batch','col')}
  ${normGrid(250,'LayerNorm','stats per token, over features','row')}
  ${normGrid(460,'RMSNorm','per token, scale only','row')}
  <text x="320" y="186" font-size="14" text-anchor="middle" fill="#52525b">rows = samples or tokens · columns = features (C) · shaded = one shared mean / scale</text>
</svg>`;

window.PAGES = (window.PAGES || []).concat([
{ id:"pt-autograd", parent:"pytorch", title:"Tensors + Autograd",
  blocks:[
    {h:"The key idea :", text:"A tensor is an n-dim array with a shape, a dtype and a device. If a tensor has requires_grad=True, PyTorch records every op on it into a graph. loss.backward() walks that graph backwards with the chain rule."},
    {h:"Same example as the chain-rule page :", code:
`import torch
x = torch.tensor(3.0)
y = torch.tensor(5.0)
w = torch.tensor(2.0, requires_grad=True)   # leaf
b = torch.tensor(1.0, requires_grad=True)   # leaf

L = (w * x + b - y) ** 2      # forward: L = 4
print(L.grad_fn)              # <PowBackward0 ...> = recorded graph
L.backward()                  # backward pass
print(w.grad, b.grad)         # tensor(12.) tensor(4.)`,
     diag:[{t:"what happens", flow:[["leaf w, b","ops build graph","L.backward()","w.grad, b.grad"]], cap:"the graph is freed after backward (unless retain_graph=True)"}]},
    {h:"Three attributes on every tensor :", table:[["Attribute","Examples","Common bug"],
      ["shape","(32, 784)","wrong dims → matmul error or silent broadcast"],
      ["dtype","float32, bfloat16, int64","labels must be int64 (long) for cross_entropy"],
      ["device","cpu, cuda:0, mps","tensors on different devices can't mix"]]},
    {h:"Gotchas :", bullets:[
      [".grad accumulates","calling backward twice gives w.grad = 24. Zero it every step."],
      ["torch.no_grad()","no graph is recorded : use it for eval and inference."],
      [".detach()","cuts a tensor out of the graph (e.g. for logging or targets)."]]},
  ],
  facts:["Only leaf tensors with requires_grad=True keep .grad.","x.item() turns a 1-element tensor into a Python number.","In-place ops (x += 1, x.relu_()) can break autograd — avoid on tensors it needs."]
},
{ id:"pt-module", parent:"pytorch", title:"nn.Module + Counting Parameters",
  blocks:[
    {h:"The key idea :", text:"An nn.Module holds parameters (layers) in __init__ and says how data flows in forward(). Modules nest, so a whole GPT is one module made of smaller ones."},
    {h:"An MLP for MNIST :", code:
`import torch.nn as nn

class MLP(nn.Module):
    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(
            nn.Flatten(),             # (B,1,28,28) -> (B,784)
            nn.Linear(784, 256), nn.ReLU(),
            nn.Linear(256, 128), nn.ReLU(),
            nn.Linear(128, 10),       # logits, no softmax
        )
    def forward(self, x):
        return self.net(x)

model = MLP()
n = sum(p.numel() for p in model.parameters())
print(n)                              # 235146`},
    {h:"Counting by hand : Linear(in, out) = in · out + out", diag:[{t:"layer widths", flow:[["784","256","128","10"]], cap:"each arrow is one Linear layer"}],
     table:[["Layer","Weights","Biases","Total"],
      ["784 → 256","784 · 256 = 200,704","256","200,960"],
      ["256 → 128","256 · 128 = 32,768","128","32,896"],
      ["128 → 10","128 · 10 = 1,280","10","1,290"],
      ["Sum","","","235,146"]],
     rule:"Return raw logits. nn.CrossEntropyLoss applies log-softmax itself."},
  ],
  facts:["model.to('cuda') moves every registered parameter at once.","Tensors kept as plain attributes aren't parameters — use nn.Parameter or register_buffer.","model.state_dict() is the dict of weights you save and load."]
},
{ id:"pt-loop", parent:"pytorch", title:"The Full Training Loop",
  blocks:[
    {h:"Train + eval, the version you actually use :", code:
`device = "cuda" if torch.cuda.is_available() else "cpu"
model = MLP().to(device)
opt = torch.optim.AdamW(model.parameters(), lr=3e-4,
                        weight_decay=0.01)
loss_fn = nn.CrossEntropyLoss()
best = float("inf")

for epoch in range(10):
    model.train()                     # dropout on
    for x, y in train_loader:
        x, y = x.to(device), y.to(device)
        logits = model(x)             # forward
        loss = loss_fn(logits, y)
        opt.zero_grad(set_to_none=True)
        loss.backward()               # gradients
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()                    # update

    model.eval()                      # dropout off
    total, n = 0.0, 0
    with torch.no_grad():             # no graph
        for x, y in val_loader:
            x, y = x.to(device), y.to(device)
            total += loss_fn(model(x), y).item() * len(y)
            n += len(y)
    val = total / n
    print(f"epoch {epoch} val_loss {val:.4f}")
    if val < best:                    # keep best checkpoint
        best = val
        torch.save({"model": model.state_dict(),
                    "opt": opt.state_dict(),
                    "epoch": epoch}, "best.pt")`},
    {h:"Why each line is there :", bullets:[
      ["zero_grad","grads accumulate by default ; set_to_none saves memory."],
      ["clip_grad_norm_","rescales all grads if their total norm > 1.0 : stops rare spikes."],
      ["train() / eval()","switch dropout and BatchNorm behavior."],
      ["Save opt state","AdamW's m and v are needed to resume training exactly."]],
     rule:"Order every step : zero_grad → forward → loss → backward → (clip) → step."},
  ],
  facts:["Weight the val loss by batch size, or a small last batch skews the mean.","Add a scheduler.step() after opt.step() if you use an lr schedule.","Resume with model.load_state_dict(ckpt['model']) and opt.load_state_dict(ckpt['opt'])."]
},
{ id:"pt-norm", parent:"pytorch", title:"Initialization, Activations + Normalization",
  blocks:[
    {h:"Activations (values computed at x = −1 and x = 1) :", table:[["Name","Formula","f(−1)","f(1)","Used in"],
      ["ReLU","max(0, x)","0","1","CNNs, classic MLPs"],
      ["GELU","x · Φ(x)","−0.159","0.841","GPT-2, BERT"],
      ["SiLU / Swish","x · σ(x)","−0.269","0.731","Llama (inside SwiGLU)"]],
     after:"Φ = standard normal CDF, σ = sigmoid. GELU and SiLU are smooth and let small negatives through."},
    {h:"Normalization : which numbers share a mean ?", svg: normSVG,
     table:[["","Formula (per group)","Learned params"],
      ["LayerNorm","γ · (x − μ) / √(σ² + ε) + β","γ, β : 2·C"],
      ["RMSNorm","γ · x / √(mean(x²) + ε)","γ : C"],
      ["BatchNorm","like LayerNorm, but μ, σ over the batch","γ, β + running stats"]],
     rule:"Transformers use LayerNorm or RMSNorm : they don't depend on batch size, so training and generation behave the same."},
    {h:"Initialization :", bullets:[
      ["Goal","keep activation variance roughly constant layer to layer — no vanishing, no exploding."],
      ["Kaiming (He)","std = √(2 / fan_in) for ReLU nets."],
      ["Xavier","std = √(2 / (fan_in + fan_out)) for tanh / linear."],
      ["GPT-2","normal(0, 0.02) ; residual output layers scaled by 1/√(2·n_layers)."]]},
  ],
  facts:["nn.Linear's default init is uniform in ±1/√fan_in (for weight and bias).","Dead ReLU: a unit whose input is always negative gets zero gradient forever.","RMSNorm skips mean-subtraction: cheaper, works as well in LLMs."]
},
{ id:"pt-debug", parent:"pytorch", title:"Debugging + Regularization Checklist",
  blocks:[
    {h:"Before the real run :", bullets:[
      ["1. Check init loss","10 classes → loss should start near ln 10 ≈ 2.30. Much higher = bad init or bug."],
      ["2. Overfit one batch","32 examples, 200+ steps → loss near 0. If not, the pipeline is broken."],
      ["3. LR range test","raise lr exponentially from 1e-7 to 1 over ~100 steps ; pick ~10× below where loss blows up."],
      ["4. Look at data","decode / plot a batch right before model(x) : labels, masks, normalization."]]},
    {h:"Read the loss curve :", table:[["Symptom","Likely cause","Try"],
      ["loss NaN / inf","lr too high, log(0), fp16 overflow","lower lr, clip grads, bf16, check data"],
      ["loss flat from step 0","no grads flowing, lr tiny, labels wrong","check .grad norms, zero_grad, label dtype"],
      ["loss spikes then recovers","bad batch, lr too high for warmup","longer warmup, grad clipping"],
      ["train ↓, val ↑","overfitting","more data, dropout, weight decay, stop early"],
      ["train ≈ val, both high","underfitting","bigger model, train longer, higher lr"]]},
    {h:"Regularization toolbox :", bullets:[
      ["Dropout","zero each activation with prob p at train time (outputs scaled by 1/(1−p)). Off in eval()."],
      ["Weight decay","shrink weights a bit each step. AdamW: 0.01 – 0.1."],
      ["Early stopping","keep the checkpoint with the best val loss ; stop after N epochs without improvement."],
      ["Data augmentation","more varied inputs = the cheapest regularizer."]],
     rule:"Debug order : shapes → init loss → overfit 1 batch → small run → full run."},
  ],
  facts:["torch.manual_seed(0) makes runs comparable.","Log the gradient norm every step : it spikes before most blow-ups.","Change one thing at a time and write down the result."]
},
]);
})();
