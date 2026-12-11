/* Deep dives — RAG (parent: rag). */
(function(){
const INK="#111111", PINK="#111111", PFILL="#ededf0";
const box=(x,y,w,h,t,hl,fs)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${hl?PFILL:'#fff'}" stroke="${hl?PINK:INK}" stroke-width="${hl?2.5:2}"/><text x="${x+w/2}" y="${y+h/2+5}" font-size="${fs||16}" text-anchor="middle">${t}</text>`;
const mk=id=>`<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>`;
const arr=(id,d)=>`<path d="${d}" stroke="${INK}" stroke-width="2" fill="none" marker-end="url(#${id})"/>`;

/* chunks with overlap: 500-token chunks, 50-token overlap (150px = 500 tok) */
let chunkSVG=`<svg width="650" height="200" viewBox="0 0 650 200" font-family="Balsamiq Sans, sans-serif" fill="${INK}">
<rect x="20" y="14" width="610" height="30" rx="6" fill="#fff" stroke="${INK}" stroke-width="2"/>
<text x="325" y="35" font-size="17" text-anchor="middle">document : 10,000 tokens</text>`;
for(let i=0;i<4;i++){
  const x=20+i*135, y=62+i*28;
  chunkSVG+=`<rect x="${x}" y="${y}" width="150" height="24" rx="5" fill="#fff" stroke="${INK}" stroke-width="2"/><text x="${x+75}" y="${y+18}" font-size="16" text-anchor="middle">chunk ${i+1}</text>`;
  if(i<3) chunkSVG+=`<rect x="${x+135}" y="${y}" width="15" height="52" fill="${PFILL}" stroke="${PINK}" stroke-width="2"/>`;
}
chunkSVG+=`<text x="605" y="160" font-size="24" text-anchor="middle">…</text>
<text x="20" y="165" font-size="16">500 tokens each</text>
<text x="325" y="192" font-size="16" text-anchor="middle" fill="${PINK}" font-weight="700">pink = 50-token overlap, shared by neighbours</text></svg>`;

/* bi-encoder vs cross-encoder */
let encSVG=`<svg width="650" height="210" viewBox="0 0 650 210" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-rag4')}
<text x="150" y="18" font-size="17" font-weight="700" text-anchor="middle">Bi-encoder (retrieval)</text>
${box(20,34,110,34,"query")}${box(170,34,110,34,"chunk")}
${box(20,100,110,34,"encoder")}${box(170,100,110,34,"encoder")}
${box(85,166,130,34,"cosine(q, c)")}
${arr('ah-rag4','M75 68 L75 98')}${arr('ah-rag4','M225 68 L225 98')}${arr('ah-rag4','M75 134 L120 164')}${arr('ah-rag4','M225 134 L180 164')}
<path d="M325 20 L325 200" stroke="${INK}" stroke-width="1.5" stroke-dasharray="5 5"/>
<text x="490" y="18" font-size="17" font-weight="700" text-anchor="middle">Cross-encoder (reranker)</text>
${box(395,34,190,34,"[ query ; chunk ]")}
${box(395,100,190,34,"one transformer",true)}
${box(425,166,130,34,"relevance 0.93")}
${arr('ah-rag4','M490 68 L490 98')}${arr('ah-rag4','M490 134 L490 164')}
</svg>`;

/* failure diagnosis tree */
let diagSVG=`<svg width="650" height="250" viewBox="0 0 650 250" font-family="Balsamiq Sans, sans-serif" fill="${INK}" stroke-linecap="round">${mk('ah-rag5')}
${box(215,6,220,38,"Answer is wrong",false,17)}
${box(115,74,420,38,"Is the gold chunk in the retrieved context ?",false,17)}
${arr('ah-rag5','M325 44 L325 72')}${arr('ah-rag5','M220 112 L160 146')}${arr('ah-rag5','M430 112 L490 146')}
<text x="160" y="134" font-size="16" font-weight="700" text-anchor="end">NO</text><text x="490" y="134" font-size="16" font-weight="700">YES</text>
${box(20,148,280,38,"RETRIEVAL problem",true,17)}${box(350,148,280,38,"GENERATION problem",true,17)}
<text x="160" y="212" font-size="15" text-anchor="middle">fix chunking, embeddings, hybrid,</text>
<text x="160" y="232" font-size="15" text-anchor="middle">k, reranker, query rewriting</text>
<text x="490" y="212" font-size="15" text-anchor="middle">fix prompt, context order / noise,</text>
<text x="490" y="232" font-size="15" text-anchor="middle">citations, a stronger model</text>
</svg>`;

window.PAGES = (window.PAGES || []).concat([
{ id:"rag-chunking", parent:"rag", title:"Chunking Strategies",
  blocks:[
    {h:"The key idea :", text:"You retrieve chunks, not documents. A chunk should hold one complete idea: small enough to match a query precisely, big enough to make sense on its own."},
    {h:"Overlap keeps ideas from being cut in half :", svg:chunkSVG,
     formula:"⌈(10,000 − 50) / (500 − 50)⌉ = ⌈22.1⌉ = 23 chunks"},
    {h:"The 4 strategies :", table:[["Strategy","How it splits","Good","Bad"],
      ["Fixed-size","every N tokens","simple, predictable","cuts mid-sentence"],
      ["Recursive","try ¶ → line → space until it fits","good default","ignores doc structure"],
      ["Structure-aware","by headings, sections, tables, code","keeps sections whole","needs a parser per format"],
      ["Semantic","split where embedding similarity drops","topic-coherent chunks","slower ; gains vary"]]},
    {h:"Recursive splitting in code (LangChain) :", code:
`from langchain_text_splitters import RecursiveCharacterTextSplitter

splitter = RecursiveCharacterTextSplitter(
    chunk_size=2000,       # characters by default (≈ 500 tokens)
    chunk_overlap=200,     # ~10 %
    separators=["\\n\\n", "\\n", " ", ""])
chunks = splitter.split_text(doc_text)`,
     after:"Use RecursiveCharacterTextSplitter.from_tiktoken_encoder(...) to measure size in tokens instead of characters."},
    {h:"Always attach metadata :", bullets:["source file, page, section heading, date, access group — used for citations, filters and permissions."]},
  ],
  facts:["Common starting point : 300–800 tokens with 10–20 % overlap — then tune on your eval set.","Tables and code blocks should never be split in the middle.","Re-chunking means re-embedding everything — store the raw text so you can redo it."]
},
{ id:"rag-embeddings", parent:"rag", title:"Embeddings + Vector Indexes",
  blocks:[
    {h:"The key idea :", text:"An embedding model maps text to a fixed-length vector. Texts with similar meaning land close together, so search = \"find the nearest vectors\". Cosine : 1 = same direction, 0 = unrelated.",
     formula:"cos(a, b) = (a · b) / (‖a‖ · ‖b‖)"},
    {h:"Worked example (3-d toy vectors) :", table:[["Pair","Dot product","Norms","Cosine"],
      ["a = (1, 2, 2) · b = (2, 1, 2)","2 + 2 + 4 = 8","3 × 3 = 9","8 / 9 ≈ 0.89 → similar"],
      ["a = (1, 2, 2) · c = (−2, 1, 0)","−2 + 2 + 0 = 0","3 × √5","0 → unrelated"]],
     after:"Real models : all-MiniLM-L6-v2 = 384 dims · BGE-base = 768 · OpenAI text-embedding-3-small = 1536 · -3-large = 3072."},
    {h:"Index types :", table:[["Index","How it searches","Recall","Speed","Memory"],
      ["Flat","compare against every vector","100 % (exact)","slow at scale, O(N)","raw vectors"],
      ["IVF","k-means clusters ; scan the nprobe closest","tunable (nprobe)","fast","raw + centroids ; needs training"],
      ["HNSW","greedy walk on a layered neighbour graph","high (tune ef)","very fast","raw + graph links"],
      ["IVF-PQ","IVF + compressed vector codes","lower","very fast","a fraction of raw"]]},
    {h:"Worked example : memory for 1M chunks", table:[["Storage","Bytes per vector","1M vectors"],
      ["float32 × 1536 dims","1536 × 4 = 6,144","≈ 6.1 GB"],
      ["int8 quantized","1,536","≈ 1.5 GB"],
      ["binary (1 bit / dim)","192","≈ 0.19 GB"]],
     rule:"1M × 1536 × 4 bytes = 6.144 × 10⁹ B ≈ 6.1 GB (5.7 GiB) — before index overhead, which HNSW adds on top."},
  ],
  facts:["Embed queries and documents with the SAME model — vectors from different models are not comparable.","With normalized vectors, cosine similarity = dot product (cheaper).","Under ~1M vectors, pgvector + HNSW in your existing Postgres is often enough."]
},
{ id:"rag-hybrid", parent:"rag", title:"Hybrid Search + Reciprocal Rank Fusion",
  blocks:[
    {h:"The key idea :", text:"Vector search finds meaning (\"refund\" ≈ \"money back\"); keyword search (BM25) finds exact strings (\"ERR-4031\", names, SKUs). Run both, then fuse the two ranked lists."},
    {h:"BM25 in 3 rules :", bullets:[
      ["Rare words matter","IDF : a match on \"ERR-4031\" counts far more than a match on \"the\"."],
      ["Repeats saturate","the 10th occurrence of a word adds little (controlled by k₁ ≈ 1.2–2)."],
      ["Long docs are penalized","length normalization (b ≈ 0.75) so long docs don't win just by size."]]},
    {h:"Reciprocal Rank Fusion :", formula:"RRF(d) = Σ over lists  1 / (k + rank(d))   ·   k = 60",
     text:"Only ranks are used, never raw scores — so BM25 scores and cosine scores never need to be on the same scale."},
    {h:"Worked example : fuse 2 top-4 lists", table:[["Doc","BM25 rank","Vector rank","Calculation","RRF score"],
      ["D1","2","1","1/62 + 1/61","0.03252"],
      ["D3","1","3","1/61 + 1/63","0.03227"],
      ["D5","—","2","1/62","0.01613"],
      ["D7","3","—","1/63","0.01587"],
      ["D4","4","—","1/64","0.01563"],
      ["D2","—","4","1/64","0.01563"]],
     rule:"Fused order : D1, D3, D5, D7, D4 = D2. D1 wins without being #1 in BM25 — being high in BOTH lists beats being top in one."},
  ],
  facts:["k = 60 comes from the original RRF paper (Cormack et al., 2009) ; a larger k flattens the rank differences.","Many vector DBs (Qdrant, Weaviate, Elasticsearch, OpenSearch) offer hybrid search + RRF built in.","Weighted score fusion is an alternative, but it needs score normalization and tuning."]
},
{ id:"rag-rerank", parent:"rag", title:"Reranking + Advanced Retrieval",
  blocks:[
    {h:"The key idea :", text:"Embeddings compare two vectors computed separately — fast but shallow. A cross-encoder reads query and chunk together — accurate but too slow for millions. So: retrieve wide and cheap, then rerank narrow and smart."},
    {h:"Bi-encoder vs cross-encoder :", svg:encSVG},
    {h:"The two-stage pipeline :", diag:[{flow:[["1M chunks","hybrid top-50","rerank","top-5 → LLM"]], cap:"fast recall first, precise ordering second"}]},
    {h:"Advanced retrieval tricks :", table:[["Technique","What it does","Fixes"],
      ["Query rewriting","LLM turns a chat turn into a standalone query","\"what about its price?\" follow-ups"],
      ["Multi-query","3–5 paraphrases, retrieve each, fuse with RRF","wording mismatch"],
      ["HyDE","embed an LLM-written hypothetical answer","question vs document style gap"],
      ["Contextual retrieval","prepend a 50–100 token LLM summary of where the chunk sits in its doc, then embed + BM25","chunks that lose meaning alone"],
      ["Parent-child","match small child chunks, return the parent section","precision AND context"]]},
  ],
  facts:["Anthropic's contextual retrieval post : contextual embeddings + contextual BM25 cut top-20 retrieval failures by 49 % ; adding reranking, by 67 %.","Rerankers : Cohere Rerank, BGE-reranker, Jina reranker, or an LLM as judge.","Each trick adds latency and cost — keep it only if your eval numbers improve."]
},
{ id:"rag-eval", parent:"rag", title:"Evaluating RAG",
  blocks:[
    {h:"The key idea :", text:"Score the two halves separately. Retrieval : did the right chunks come back? Generation : did the answer use them faithfully?"},
    {h:"Retrieval metrics :", bullets:[
      ["recall@k","relevant chunks in the top k ÷ all relevant chunks."],
      ["precision@k","relevant chunks in the top k ÷ k."],
      ["MRR","mean over queries of 1 / rank of the first relevant chunk."]]},
    {h:"Worked example : 3 queries, k = 5", table:[["Query","Gold chunks","Retrieved top-5","recall@5","prec@5","1 / rank"],
      ["Q1","C2, C9","C4, C2, C7, C1, C3","1/2 = 0.5","1/5 = 0.2","1/2"],
      ["Q2","C5","C5, C8, C6, C2, C9","1/1 = 1","1/5 = 0.2","1/1"],
      ["Q3","C8","C1, C3, C4, C6, C7","0","0","0"],
      ["Mean","","","0.50","0.13","MRR = 0.50"]]},
    {h:"Generation metrics (LLM-as-judge) :", bullets:[
      ["Faithfulness","supported claims ÷ all claims in the answer. 3 of 4 supported → 0.75."],
      ["Answer relevance","does the answer actually address the question?"],
      ["Context precision","are the relevant chunks ranked near the top of the context?"]]},
    {h:"Diagnose before you fix :", svg:diagSVG},
    {h:"Ragas sketch :", code:
`from ragas import evaluate, EvaluationDataset
from ragas.metrics import (Faithfulness, ResponseRelevancy,
    LLMContextPrecisionWithReference, LLMContextRecall)

ds = EvaluationDataset.from_list([{
    "user_input": "What is the refund window?",
    "retrieved_contexts": ["Refunds within 30 days of ..."],
    "response": "You can get a refund within 30 days.",
    "reference": "30 days from delivery."}])
metrics = [Faithfulness(), ResponseRelevancy(),
           LLMContextPrecisionWithReference(),
           LLMContextRecall()]
result = evaluate(dataset=ds, metrics=metrics,
                  llm=judge_llm, embeddings=emb)
print(result)`,
     after:"Ragas metric names have changed between versions — check the docs for the version you install."},
  ],
  facts:["Build the eval set first : 50+ real questions with gold answers and gold chunk ids.","Spot-check LLM-judge scores against your own labels before trusting them.","Track every metric per pipeline version — a fix to one half can break the other."]
},
]);
})();
