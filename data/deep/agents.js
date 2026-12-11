/* Deep dives — AI Agents + Context Engineering (parent: agents). */
(function(){
const INK="#111111", PINK="#111111", PFILL="#ededf0";
const box=(x,y,w,h,t,hl,fs)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${hl?PFILL:'#fff'}" stroke="${hl?PINK:INK}" stroke-width="${hl?2.5:2}"/><text x="${x+w/2}" y="${y+h/2+6}" font-size="${fs||16}" text-anchor="middle">${t}</text>`;
const mk=id=>`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>`;
const arr=(id,d,dash)=>`<path d="${d}" stroke="${INK}" stroke-width="2" fill="none" ${dash?'stroke-dasharray="6 5"':''} marker-end="url(#${id})"/>`;
const lbl=(x,y,t,anchor,hl)=>`<text x="${x}" y="${y}" font-size="15" text-anchor="${anchor||'middle'}" ${hl?`fill="${PINK}" font-weight="700"`:''}>${t}</text>`;

/* agent loop */
const loopSVG=`<svg width="650" height="250" viewBox="0 0 650 250" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-ag1')}
${box(10,70,130,46,"messages")}${box(185,70,120,46,"LLM call")}${box(350,70,140,46,"tool_calls ?",true)}${box(530,70,110,46,"answer")}
${box(350,170,140,46,"run each tool")}${box(185,170,120,46,"append results")}
${arr('ah-ag1','M140 93 L183 93')}${arr('ah-ag1','M305 93 L348 93')}${arr('ah-ag1','M490 93 L528 93')}
${arr('ah-ag1','M420 116 L420 168')}${arr('ah-ag1','M350 193 L307 193')}${arr('ah-ag1','M245 170 L245 118')}
${lbl(509,84,"no")}${lbl(432,148,"yes","start")}
${lbl(75,60,"system + user task")}
${lbl(245,240,"↺ step += 1 · hard stop at max_steps",'middle',true)}
</svg>`;

/* MCP architecture */
const mcpSVG=`<svg width="650" height="260" viewBox="0 0 650 260" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-ag2')}
<rect x="10" y="10" width="270" height="240" rx="10" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-dasharray="7 5"/>
${lbl(145,34,"HOST (IDE, chat app, your agent)")}
${box(40,50,210,40,"LLM",true)}
${box(40,120,210,40,"MCP client 1")}${box(40,190,210,40,"MCP client 2")}
${box(410,110,230,48,"server : files (local)")}${box(410,190,230,48,"server : orders API (remote)")}
<path d="M250 140 L408 134" stroke="${INK}" stroke-width="2.2" fill="none" marker-end="url(#ah-ag2)"/>
<path d="M250 210 L408 214" stroke="${INK}" stroke-width="2.2" fill="none" marker-end="url(#ah-ag2)"/>
${lbl(330,126,"stdio")}${lbl(345,202,"Streamable HTTP")}
${lbl(525,40,"each client ↔ one server",'middle',true)}${lbl(525,62,"JSON-RPC 2.0 messages")}${lbl(525,84,"tools · resources · prompts")}
</svg>`;

/* memory map */
const memSVG=`<svg width="650" height="252" viewBox="0 0 650 252" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-ag3')}
<rect x="10" y="10" width="290" height="230" rx="10" fill="${PFILL}" stroke="${PINK}" stroke-width="2.5"/>
${lbl(155,36,"CONTEXT WINDOW (short-term)",'middle',true)}
${box(30,50,250,36,"system prompt + rules")}${box(30,94,250,36,"retrieved memories")}
${box(30,138,250,36,"running summary of old turns")}${box(30,182,250,36,"last N turns, verbatim")}
${box(400,30,240,56,"long-term facts")}${lbl(520,104,"vector DB / key-value")}
${box(400,140,240,56,"episodic log")}${lbl(520,214,"past runs, outcomes")}
${arr('ah-ag3','M282 200 L398 176')}${arr('ah-ag3','M398 66 L282 108')}${arr('ah-ag3','M282 192 L398 72',true)}
${lbl(362,238,"write after a turn")}${lbl(345,70,"read top-k")}
</svg>`;

window.PAGES = (window.PAGES || []).concat([
{ id:"ag-loop", parent:"agents", title:"The Tool-Calling Loop in Code",
  blocks:[
    {h:"The key idea :", text:"An agent is a while-loop around an LLM call. Each turn the model either asks for tools (you run them and append the results) or answers (you stop)."},
    {h:"The loop :", svg:loopSVG},
    {h:"A complete minimal agent (OpenAI Chat Completions) :", code:
`FUNCS = {"get_order": get_order, "search_docs": search_docs}

def run_agent(task, max_steps=10):
    messages = [{"role": "system", "content": SYSTEM},
                {"role": "user", "content": task}]
    for step in range(max_steps):
        resp = client.chat.completions.create(
            model=MODEL, messages=messages, tools=TOOLS)
        msg = resp.choices[0].message
        messages.append(msg)
        if not msg.tool_calls:
            return msg.content                # done
        for call in msg.tool_calls:
            try:
                args = json.loads(call.function.arguments)
                result = FUNCS[call.function.name](**args)
            except Exception as e:
                result = f"ERROR: {e}"        # model can recover
            messages.append({"role": "tool",
                             "tool_call_id": call.id,
                             "content": str(result)})
    return "Stopped: hit max_steps"`},
    {h:"What makes it production-grade :", bullets:[
      ["Errors as results","return tool errors to the model instead of crashing — it often fixes its own arguments."],
      ["Limits","max_steps, a token / cost budget and a wall-clock timeout per run."],
      ["Approval","pause for a human before destructive tools (delete, pay, send)."],
      ["Tracing","log every step : messages, tool args, results, tokens, latency."]]},
  ],
  facts:["Frameworks (LangGraph, OpenAI Agents SDK) wrap this same loop with state, retries and tracing.","Unknown tool names and bad JSON are normal — validate before dispatching.","Truncate huge tool outputs before appending ; they eat the context fast."]
},
{ id:"ag-mcp", parent:"agents", title:"MCP Architecture",
  blocks:[
    {h:"The key idea :", text:"The Model Context Protocol is a standard plug between AI apps and tools. Write a server once ; any MCP host (IDEs, chat apps, agents) can use it."},
    {h:"Host · client · server :", svg:mcpSVG},
    {h:"The 3 server primitives :", table:[["Primitive","Controlled by","Example"],
      ["Tools","the model — it decides to call them","get_order(id), run_query(sql)"],
      ["Resources","the app — attached as context","a file, a DB row, a doc page"],
      ["Prompts","the user — picked like slash commands","\"/review-refund\" template"]]},
    {h:"Transports :", table:[["Transport","Runs as","Use for"],
      ["stdio","subprocess of the host, talks over stdin / stdout","local tools, dev"],
      ["Streamable HTTP","an HTTP endpoint (optional SSE streaming)","remote, shared, multi-user servers"]]},
    {h:"A tiny server (official Python SDK, FastMCP) :", code:
`from mcp.server.fastmcp import FastMCP

mcp = FastMCP("orders")

@mcp.tool()
def get_order(order_id: str) -> dict:
    """Look up an order by its id."""   # = tool description
    return db.fetch(order_id)

@mcp.resource("orders://{order_id}")
def order_record(order_id: str) -> str:
    return db.dump(order_id)

@mcp.prompt()
def review_refund(order_id: str) -> str:
    return f"Review order {order_id} for a refund."

if __name__ == "__main__":
    mcp.run()   # stdio by default
    # remote: mcp.run(transport="streamable-http")`,
     after:"Type hints + docstring are turned into the tool's JSON schema. Clients discover it via tools/list and call it via tools/call."},
  ],
  facts:["Streamable HTTP replaced the older HTTP + SSE transport in the 2025-03-26 spec.","Remote servers need real auth (the spec uses OAuth 2.1) — a tool server is an attack surface.","Test servers with the MCP Inspector before wiring them into an agent."]
},
{ id:"ag-memory", parent:"agents", title:"Agent Memory",
  blocks:[
    {h:"The key idea :", text:"The model itself remembers nothing between calls. \"Memory\" is whatever your code chooses to put back into the context window — from the current chat, or from stores outside it."},
    {h:"What goes where :", svg:memSVG},
    {h:"The memory types :", table:[["Type","Lives in","Lifetime","Example"],
      ["Short-term","the context window","this session","the last 10 turns"],
      ["Summary","context (compressed)","this session","\"User is debugging a 401 on /login…\""],
      ["Long-term facts","vector DB / key-value","across sessions","\"prefers TypeScript\", \"plan = Pro\""],
      ["Episodic","log of past runs","across sessions","\"last time, fix X worked for error Y\""],
      ["Procedural","system prompt, rules files","until edited","\"always run tests before commit\""]]},
    {h:"How it runs each turn :", bullets:[
      ["Read","embed the new message, retrieve the top-k relevant memories, insert them into the prompt."],
      ["Trim","when history passes a threshold (say 70 % of the window), summarize the oldest turns."],
      ["Write","after the turn, an LLM extracts durable facts → upsert them (update, don't duplicate)."]],
     rule:"Store less, retrieve better. A wrong or stale memory is worse than none — let users see and delete what's stored."},
  ],
  facts:["Long-term memory is RAG over your own past — the same chunk / embed / retrieve tools apply.","Tools : LangGraph checkpointers + stores, Mem0, Letta, or plain Postgres + pgvector.","Memories can carry prompt injections — treat stored text as untrusted input."]
},
{ id:"ag-patterns", parent:"agents", title:"Agent Workflow Patterns",
  blocks:[
    {h:"The key idea :", text:"In \"Building effective agents\", Anthropic splits agentic systems into workflows (code decides the path) and agents (the model decides). Start with the simplest pattern that works."},
    {h:"The 6 building blocks :", diag:[
      {t:"1 · Prompt chaining", flow:[["LLM 1","check","LLM 2"]], cap:"fixed steps, a gate in between"},
      {t:"2 · Routing", flow:[["input","router","handler A / B / C"]], cap:"classify, then specialize"},
      {t:"3 · Parallelization", flow:[["input","N LLM calls at once","merge"]], cap:"sectioning or voting"},
      {t:"4 · Orchestrator-workers", flow:[["orchestrator","workers","synthesize"]], cap:"subtasks decided at runtime"},
      {t:"5 · Evaluator-optimizer", flow:[["generator","evaluator"]], loop:"↺ feedback until it passes"},
      {t:"6 · Autonomous agent", hl:true, flow:[["LLM","tools","environment"]], loop:"↺ until done or stopped"}]},
    {h:"When to use which :", table:[["Pattern","Use when","Example from the article"],
      ["Chaining","task splits into fixed steps","write copy → translate it"],
      ["Routing","inputs fall into distinct types","support queries ; easy ones → small model"],
      ["Parallelization","independent parts, or you want votes","guardrail check beside the answer"],
      ["Orchestrator-workers","subtasks can't be known up front","code changes across many files"],
      ["Evaluator-optimizer","clear criteria + feedback helps","literary translation"],
      ["Agent","open-ended, steps unpredictable","SWE-bench style coding tasks"]],
     rule:"Patterns 1–5 are workflows : cheaper, faster, testable. Pay for autonomy (6) only when evals prove the workflow falls short."},
  ],
  facts:["The article's advice : simple, composable patterns beat heavy frameworks.","Agents need ground truth from the environment each step (tool results, test output).","Design tool interfaces with the same care as prompts."]
},
{ id:"ag-context", parent:"agents", title:"Context Engineering",
  blocks:[
    {h:"The key idea :", text:"The context window is a budget, not a bucket. Every token costs money and latency, and too much noise makes the model worse. Context engineering = choosing the smallest set of high-signal tokens for each step."},
    {h:"Context rot :", text:"Model accuracy tends to fall as the input gets longer, even when the answer is in there — e.g. Chroma's 2025 \"Context Rot\" report found this across many models on simple tasks. A bigger window does not mean you should fill it."},
    {h:"The 4 techniques :", table:[["Technique","What you do","Example"],
      ["Select","only pull in what this step needs","retrieve 3 relevant docs / tools, not 40"],
      ["Compress","summarize or trim old content","compact turns 1–40 ; clear old tool outputs"],
      ["Offload","write state outside the window","NOTES.md, todo list, files on disk"],
      ["Isolate","give subtasks a fresh window","sub-agent explores, returns a 1k summary"]]},
    {h:"Worked example : 200k window, 50-step agent, ~4k new tokens / step", table:[["Item","Naive (step 50)","Managed (step 50)"],
      ["System prompt + tool defs","8k","8k"],
      ["Notes / plan file","—","2k"],
      ["Summary of steps 1–40","—","3k"],
      ["Raw history","50 × 4k = 200k","last 10 steps = 40k"],
      ["Total","208k → overflow","53k ✓"]],
     after:"Cost too : each step re-sends the whole history. Naive input over 50 steps = Σ (8k + 4k·i) = 400k + 4k × 1,275 = 5.5M tokens ≈ $16.50 per run at an example $3 / 1M."},
  ],
  facts:["Keep the stable prefix (system, tools) unchanged so prompt caching can kick in.","Compaction : near the limit, summarize the conversation and restart from the summary.","Sub-agents trade more total tokens for a cleaner context in each one."]
},
]);
})();
