/* AI Engineer Journey — renderer.
 * Clean monochrome sheet UX (@techwith_ram style).
 * Topic pages have tabs (Sheet, Go Deeper, Build It, Quiz, My Notes) so nothing feels cramped.
 * Deep-dive concept pages are pure, focused visual sheets with an expandable My Notes drawer.
 */
(function(){
const RAW = window.PAGES || [];
const TOPICS = RAW.filter(p=>!p.parent);
const PAGES = [];
TOPICS.forEach((t,ti)=>{
  t._num = String(ti+1); t._topic = t.id;
  t._track = t.grp.includes("Track B") ? "b" : t.grp.includes("Track A") ? "a" : "all";
  PAGES.push(t);
  RAW.filter(c=>c.parent===t.id).forEach((c,ci)=>{
    c._num = `${ti+1}.${ci+1}`; c._topic = t.id; c._track = t._track;
    c.grp = t.grp; c.phase = c.phase || t.title.split(' — ')[0];
    PAGES.push(c);
  });
});
const kids = id => PAGES.filter(p=>p.parent===id);
const byId = id => PAGES.find(p=>p.id===id);

const $ = s=>document.querySelector(s);
const esc = s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const KEY = "aiej:";
const store = {
  get(k,d){try{const v=JSON.parse(localStorage.getItem(KEY+k));return v===null?d:v}catch(e){return d}},
  set(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch(e){}}
};
let done = store.get("done",{});
let steps = store.get("steps",{});
let cur = 0;
let trackFilter = "all";
let activeTab = "sheet";

/* ---------- diagram helpers ---------- */
function flowHTML(rows, hl, plain){
  return rows.map((r,i)=>(i?(plain?'<div style="height:8px"></div>':'<div class="down">↓</div>'):'')+'<div class="row'+(plain?' plain':'')+'">'+
    r.map((b,j)=>{
      if(b==="+"||b==="×"||b==="="||b==="≈") return `<span class="arr">${b}</span>`;
      const prevOp = j && ["+","×","=","≈"].includes(r[j-1]);
      const sep = (j && !prevOp && !plain) ? '<span class="arr">→</span>' : '';
      return sep+`<span class="box${hl?' hl':''}">${esc(b)}</span>`;
    }).join('')+'</div>').join('');
}
const CURVE = `<svg width="200" height="130" viewBox="0 0 200 130" fill="none" stroke="#111111" stroke-width="2.2" stroke-linecap="round" aria-label="loss curve">
<path d="M20 10 C 50 120, 150 120, 180 10"/><circle cx="46" cy="52" r="9" fill="#111111"/>
<path d="M56 66 l12 16 M72 86 l14 10 M92 100 l14 4"/><path d="M100 104 l8 0 l-4 -5"/>
<text x="148" y="122" font-size="13" fill="#52525b" stroke="none" font-family="Balsamiq Sans, sans-serif">min</text></svg>`;

function panelHTML(d){
  let h = `<div class="panel">`+(d.t?`<div class="pt">${esc(d.t)}</div>`:'');
  if(d.svg==="curve") h+=CURVE; else if(d.svg) h+=`<div class="svgwrap">${d.svg}</div>`;
  if(d.flow) h+=flowHTML(d.flow, d.hl, d.plain);
  if(d.vflow) h+=d.vflow.map((b,i)=>(i?'<div class="down">↑</div>':'')+`<div class="row"><span class="box${b.startsWith('+')?' dim':''}">${esc(b)}</span></div>`).reverse().join('');
  if(d.note) h+=`<div class="loopnote">${esc(d.note)}</div>`;
  if(d.formula) h+=`<div class="formula">${esc(d.formula)}</div>`;
  if(d.loop) h+=`<div class="loopnote">${esc(d.loop)}</div>`;
  if(d.cap) h+=`<div class="cap">${esc(d.cap)}</div>`;
  return h+`</div>`;
}
const bulletsHTML = list=>'<ul>'+list.map(x=>Array.isArray(x)?`<li><b>${esc(x[0])}</b> : ${esc(x[1])}</li>`:`<li>${esc(x)}</li>`).join('')+'</ul>';
const tableHTML = t=>`<div class="tblwrap"><table class="tbl"><tr>${t[0].map(c=>`<th>${esc(c)}</th>`).join('')}</tr>${t.slice(1).map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;

function blockHTML(b){
  let h = b.h ? `<h3><u>${esc(b.h)}</u></h3>` : '';
  if(b.text) h+=`<p>${esc(b.text)}</p>`;
  if(b.bullets) h+=bulletsHTML(b.bullets);
  if(b.svg) h+=`<div class="svgblock">${b.svg}</div>`;
  if(b.diag) h+=`<div class="diag">${b.diag.map(panelHTML).join('')}</div>`;
  if(b.formula) h+=`<span class="rule formulabox">${esc(b.formula)}</span>`;
  if(b.table) h+=tableHTML(b.table);
  if(b.code) h+=`<pre class="code">${esc(b.code)}</pre>`;
  if(b.after) h+=`<p class="after">${esc(b.after)}</p>`;
  if(b.rule) h+=`<span class="rule">${esc(b.rule)}</span>`;
  return h;
}

/* ---------- page ---------- */
function stepCount(p){
  if(!p.project) return [0,0];
  const n=p.project.steps.length; let c=0;
  for(let k=0;k<n;k++) if(steps[p.id+":"+k]) c++;
  return [c,n];
}

function pageHTML(p,i,forPrint){
  const concept = !!p.parent;
  const mine = store.get("note:"+p.id,"");
  let h = `<article class="page${concept?' concept':''}" id="pg-${p.id}">
    <div class="sheet-top">
      <span class="sheet-tag">${esc(p.phase)}</span>
      <span class="sheet-num">Page ${esc(p._num)}</span>
    </div>
    <h2 class="title"><u>${esc(p.title)}</u></h2>`;

  if(concept){
    /* Pure focused concept sheet */
    for(const b of p.blocks) h+=blockHTML(b);
    if(p.facts) h+=`<h3><u>Quick Facts :</u></h3>`+bulletsHTML(p.facts);
    if(!forPrint){
      const openNotes = !!mine.trim();
      h+=`<div class="sheet-foot">
        <button class="donebtn ${done[p.id]?'is':''}" data-done="${p.id}">${done[p.id]?'✓ Understood':'Mark understood'}</button>
        <button class="notebtn" data-toggle-notes>${mine.trim()?'My Notes ●':'+ My Notes'}</button>
        <span class="spacer"></span>
        <span class="meta-foot">${esc(p.grp)}</span>
      </div>
      <div class="mine notes-drawer${openNotes?' open':''}">
        <textarea data-id="${p.id}" placeholder="Write this concept in your own words… (auto-saved)">${esc(mine)}</textarea>
      </div>`;
    }
    return h+`</article>`;
  }

  /* Topic hub page: clean tabs so each view stays calm and focused */
  const ks = kids(p.id);
  const [sc,sn] = stepCount(p);
  const tab = forPrint ? "all" : activeTab;
  const tabs = [["sheet","Overview"]];
  if(p.resources) tabs.push(["deeper",`Go Deeper`,p.resources.length]);
  if(p.project) tabs.push(["build",`Build It`,`${sc}/${sn}`]);
  if(p.quiz) tabs.push(["quiz",`Quiz`,p.quiz.length]);
  tabs.push(["notes",`My Notes`,mine.trim()?"●":""]);

  if(!forPrint){
    h+=`<div class="tabs" role="tablist">`+tabs.map(([id,lbl,cnt])=>
      `<button class="tab${tab===id?' on':''}" data-tab="${id}">${esc(lbl)}${cnt!==undefined&&cnt!==""?`<span class="cnt">${esc(cnt)}</span>`:''}</button>`
    ).join('')+`</div>`;
  }

  /* Pane: Overview sheet + Deep Dive cards */
  h+=`<div class="tabpane${tab==="sheet"||forPrint?' on':''}" data-pane="sheet">`;
  if(p.what) h+=`<h3><u>${esc(p.what[0])}</u></h3><p>${esc(p.what[1])}</p>`;
  if(p.rule) h+=`<span class="rule">${esc(p.rule)}</span>`;
  for(const b of p.blocks) h+=blockHTML(b);
  if(p.facts) h+=`<h3><u>Quick Facts :</u></h3>`+bulletsHTML(p.facts);
  if(ks.length){
    h+=`<h3><u>Concept Sheets :</u><span class="tag">${ks.length} deep dives</span></h3><div class="deepgrid">`+
      ks.map(k=>`<a class="deepcard" href="#${k.id}" data-goto="${k.id}">
        <span class="dc-top"><span>Page ${esc(k._num)}</span>${done[k.id]?'<span class="okmark">✓</span>':''}</span>
        <span class="dc-title">${esc(k.title)}</span>
      </a>`).join('')+`</div>`;
  }
  h+=`</div>`;

  /* Pane: Go Deeper */
  if(p.resources){
    h+=`<div class="tabpane${tab==="deeper"||forPrint?' on':''}" data-pane="deeper">
      <h3><u>Go Deeper :</u><span class="tag">study in order</span></h3><ol class="res">`+
      p.resources.map(([kind,label,url,why])=>`<li><span class="kind">${esc(kind)}</span><a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a> <span class="why">— ${esc(why)}</span></li>`).join('')+`</ol></div>`;
  }

  /* Pane: Build It */
  if(p.project){
    h+=`<div class="tabpane${tab==="build"||forPrint?' on':''}" data-pane="build">
      <h3><u>Build It : ${esc(p.project.name)}</u><span class="tag">${sc} / ${sn}</span></h3><ul class="checks">`+
      p.project.steps.map((s,k)=>`<li><input type="checkbox" data-step="${p.id}:${k}" ${steps[p.id+":"+k]?'checked':''} aria-label="step ${k+1}"><span><span class="k">${k+1}.</span> ${esc(s)}</span></li>`).join('')+`</ul>`+
      `<span class="rule pink"><b>Done when :</b> ${esc(p.project.done)}</span>`+
      (p.project.stretch?`<div class="stretch"><b>Stretch :</b> ${esc(p.project.stretch)}</div>`:'')+`</div>`;
  }

  /* Pane: Quiz */
  if(p.quiz){
    h+=`<div class="tabpane${tab==="quiz"||forPrint?' on':''}" data-pane="quiz">
      <h3><u>Test Yourself :</u><button class="revealall" data-reveal>show all</button></h3><ol class="quiz">`+
      p.quiz.map(([q,a])=>`<li><div class="q">${esc(q)}</div><div class="ans">${esc(a)}</div></li>`).join('')+`</ol></div>`;
  }

  /* Pane: My Notes */
  h+=`<div class="tabpane${tab==="notes"||forPrint?' on':''}" data-pane="notes">
    <div class="mine"><h3><u>My Notes :</u></h3>
    <textarea data-id="${p.id}" placeholder="Explain this topic in your own words… (auto-saved)">${esc(mine)}</textarea></div></div>`;

  if(!forPrint){
    h+=`<div class="sheet-foot">
      <button class="donebtn ${done[p.id]?'is':''}" data-done="${p.id}">${done[p.id]?'✓ Mastered':'Mark as mastered'}</button>
      <span class="spacer"></span>
      <span class="meta-foot">${esc(p.grp)}</span>
    </div>`;
  }
  return h+`</article>`;
}

/* ---------- sidebar & breadcrumb ---------- */
function renderCrumb(p){
  if(p.parent){
    const par = byId(p.parent);
    $("#crumb").innerHTML = `<a href="#${par.id}" data-goto="${par.id}">${esc(par._num)}. ${esc(par.title.split(' — ')[0])}</a> › <b>${esc(p._num)} ${esc(p.title)}</b>`;
  } else {
    $("#crumb").innerHTML = `${esc(p.grp)} › <b>${esc(p._num)}. ${esc(p.title.split(' — ')[0])}</b>`;
  }
}
function renderTOC(){
  let g="", h="";
  const openTopic = PAGES[cur]._topic;
  PAGES.forEach((p,i)=>{
    if(p.grp!==g){
      g=p.grp;
      const gTrack = p._track;
      const hideG = trackFilter!=="all" && gTrack!=="all" && gTrack!==trackFilter;
      h+=`<div class="grp${hideG?' hide':''}" data-gtrack="${gTrack}">${esc(g)}</div>`;
    }
    const sub = !!p.parent;
    let badge='';
    if(done[p.id]) badge='✓';
    else if(!sub){
      const ks=kids(p.id); const kd=ks.filter(k=>done[k.id]).length;
      const [c,n]=stepCount(p);
      badge = ks.length ? `${kd}/${ks.length}` : (n&&c?`${c}/${n}`:'');
    }
    const label = sub ? p.title : p.title.split(' — ')[0];
    const more = !sub && kids(p.id).length && p._topic!==openTopic ? ' <span class="more">▸</span>' : '';
    const hideTrack = trackFilter!=="all" && p._track!=="all" && p._track!==trackFilter;
    h+=`<div class="toc${sub?' sub':''}${i===cur?' on':''}${sub&&p._topic!==openTopic?' fold':''}${hideTrack?' hide':''}" data-i="${i}"><span class="n">${esc(p._num)}</span><span>${esc(label)}${more}</span><span class="ck">${badge}</span></div>`;
  });
  $("#toc").innerHTML=h;
  const m=PAGES.filter(p=>done[p.id]).length;
  $("#prog i").style.width=(PAGES.length? m/PAGES.length*100:0)+"%";
  const totalSteps=PAGES.reduce((a,p)=>a+stepCount(p)[1],0), doneSteps=PAGES.reduce((a,p)=>a+stepCount(p)[0],0);
  $("#progt").textContent=`${m}/${PAGES.length} mastered · ${doneSteps}/${totalSteps} build steps`;
  filter();
  const on=document.querySelector(".toc.on"); if(on) on.scrollIntoView({block:"nearest"});
}
function filter(){
  const q=$("#q").value.trim().toLowerCase();
  document.querySelectorAll(".toc").forEach(el=>{
    const p=PAGES[+el.dataset.i];
    const trackOk = trackFilter==="all" || p._track==="all" || p._track===trackFilter;
    const match = trackOk && (!q || JSON.stringify(p).toLowerCase().includes(q));
    el.classList.toggle("hide", !match);
    if(q && match) el.classList.remove("fold");
  });
}
function closeMenu(){ $("#side").classList.remove("open"); $("#backdrop").classList.remove("open"); }
function show(i, keepScroll){
  const prevId = PAGES[cur]?.id;
  cur=Math.max(0,Math.min(PAGES.length-1,i));
  if(PAGES[cur].id !== prevId) activeTab = "sheet";
  $("#pageWrap").innerHTML=pageHTML(PAGES[cur],cur);
  renderCrumb(PAGES[cur]);
  const atStart = cur===0, atEnd = cur===PAGES.length-1;
  $("#prev").disabled = $("#topPrev").disabled = atStart;
  $("#next").disabled = $("#topNext").disabled = atEnd;
  if(location.hash!=="#"+PAGES[cur].id) history.replaceState(null,"","#"+PAGES[cur].id);
  store.set("last",PAGES[cur].id);
  if(!keepScroll) $("#main").scrollTop=0;
  closeMenu();
  renderTOC();
}
const idx = id => PAGES.findIndex(p=>p.id===id);

/* ---------- events ---------- */
$("#menu").onclick=()=>{ $("#side").classList.add("open"); $("#backdrop").classList.add("open"); };
$("#closeSide").onclick=closeMenu;
$("#backdrop").onclick=closeMenu;
$("#toc").addEventListener("click",e=>{const t=e.target.closest(".toc"); if(t) show(+t.dataset.i)});
$("#crumb").addEventListener("click",e=>{const g=e.target.closest("[data-goto]"); if(g){e.preventDefault(); show(idx(g.dataset.goto))}});
$("#prev").onclick=$("#topPrev").onclick=()=>show(cur-1);
$("#next").onclick=$("#topNext").onclick=()=>show(cur+1);
$("#q").addEventListener("input",filter);
document.querySelectorAll(".fbtn").forEach(b=>b.onclick=()=>{
  trackFilter=b.dataset.f;
  document.querySelectorAll(".fbtn").forEach(x=>x.classList.toggle("on",x===b));
  renderTOC();
});
$("#pageWrap").addEventListener("input",e=>{if(e.target.dataset.id) store.set("note:"+e.target.dataset.id,e.target.value)});
$("#pageWrap").addEventListener("change",e=>{
  const s=e.target.dataset.step; if(!s) return;
  steps[s]=e.target.checked; if(!steps[s]) delete steps[s];
  store.set("steps",steps); show(cur,true);
});
$("#pageWrap").addEventListener("click",e=>{
  const t=e.target.closest("[data-tab]");
  if(t){ activeTab=t.dataset.tab; show(cur,true); return; }
  if(e.target.closest("[data-toggle-notes]")){
    const d=document.querySelector(".notes-drawer");
    if(d){ d.classList.toggle("open"); if(d.classList.contains("open")) d.querySelector("textarea").focus(); }
    return;
  }
  const g=e.target.closest("[data-goto]"); if(g){ e.preventDefault(); show(idx(g.dataset.goto)); return; }
  const id=e.target.dataset.done;
  if(id){ done[id]=!done[id]; if(!done[id]) delete done[id]; store.set("done",done); show(cur,true); return; }
  if(e.target.hasAttribute("data-reveal")){
    const lis=[...document.querySelectorAll(".quiz li")]; const allOpen=lis.every(l=>l.classList.contains("open"));
    lis.forEach(l=>l.classList.toggle("open",!allOpen)); e.target.textContent=allOpen?"show all":"hide all"; return;
  }
  const q=e.target.closest(".q"); if(q) q.parentElement.classList.toggle("open");
});
$("#printBtn").onclick=()=>{
  $("#pageWrap").innerHTML=PAGES.map((p,i)=>pageHTML(p,i,true)).join('');
  setTimeout(()=>{window.print(); show(cur)},300);
};
$("#exportBtn").onclick=()=>{
  const data={}; for(let k=0;k<localStorage.length;k++){const key=localStorage.key(k); if(key.startsWith(KEY)) data[key]=localStorage.getItem(key);}
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  a.download="ai-journey-notes.json"; a.click();
};
$("#importFile").onchange=async e=>{
  const f=e.target.files[0]; if(!f) return;
  try{ const data=JSON.parse(await f.text()); Object.entries(data).forEach(([k,v])=>{if(k.startsWith(KEY)) localStorage.setItem(k,v)}); location.reload(); }
  catch(err){ alert("That file isn't a notebook export."); }
};
document.addEventListener("keydown",e=>{
  if(e.target.tagName==="TEXTAREA"||e.target.tagName==="INPUT"){ if(e.key==="Escape") e.target.blur(); return; }
  if(e.key==="ArrowRight") show(cur+1);
  if(e.key==="ArrowLeft") show(cur-1);
  if(e.key==="/"){e.preventDefault(); $("#q").focus()}
});
window.addEventListener("hashchange",()=>{const i=idx(location.hash.slice(1)); if(i>=0&&i!==cur) show(i)});

window.__NOTEBOOK__ = { PAGES };
const last = store.get("last",0);
const start = idx(location.hash.slice(1));
show(start>=0 ? start : (typeof last==="string" ? Math.max(0,idx(last)) : last));
})();
