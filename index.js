const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const iso=d=>d.toISOString().slice(0,10),addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return iso(x)};

const T={en:{tag:"Check a spray before you do it. Keep a record no one can quietly edit. Give every harvest lot a QR passport.",diary:"Spray diary",lot:"Lot passport",audit:"Audit",newSpray:"Plan a spray",save:"Save to diary",saveNote:"Saving a flagged spray still records it. The diary keeps the truth; the audit shows the flag.",entries:"Diary entries",makeLot:"Create a lot passport",integrity:"Log integrity",risk:"Risk by plot",green:"Safe to spray",amber:"Spray with caution",red:"Do not spray",safe:"Safe harvest date"},
or:{tag:"ସ୍ପ୍ରେ କରିବା ପୂର୍ବରୁ ଯାଞ୍ଚ କରନ୍ତୁ। ଏମିତି ରେକର୍ଡ ରଖନ୍ତୁ ଯାହାକୁ କେହି ଚୁପ୍‌ଚାପ୍ ବଦଳାଇ ପାରିବେ ନାହିଁ।",diary:"ସ୍ପ୍ରେ ଡାଏରି",lot:"ଲଟ୍ ପାସପୋର୍ଟ",audit:"ଅଡିଟ୍",newSpray:"ସ୍ପ୍ରେ ଯୋଜନା",save:"ଡାଏରିରେ ସାଇତନ୍ତୁ",entries:"ଡାଏରି ତାଲିକା",makeLot:"ଲଟ୍ ପାସପୋର୍ଟ ତିଆରି",integrity:"ରେକର୍ଡ ଯାଞ୍ଚ",risk:"ପ୍ଲଟ୍ ଅନୁସାରେ ବିପଦ",green:"ସ୍ପ୍ରେ କରିପାରିବେ",amber:"ସାବଧାନରେ ସ୍ପ୍ରେ କରନ୍ତୁ",red:"ସ୍ପ୍ରେ କରନ୍ତୁ ନାହିଁ",safe:"ନିରାପଦ ଅମଳ ତାରିଖ"}};

let L="en";const t=k=>T[L][k]||T.en[k]||k;

// Sample rules: status per market (ok / warn = lab test needed / ban), pre-harvest interval in days, max dose per litre
const P={azoxystrobin:{n:"Azoxystrobin",phi:7,max:1,EU:"ok",UAE:"ok",IN:"ok"},emamectin:{n:"Emamectin benzoate",phi:5,max:.4,EU:"ok",UAE:"ok",IN:"ok"},imidacloprid:{n:"Imidacloprid",phi:14,max:.5,EU:"warn",UAE:"ok",IN:"ok"},carbendazim:{n:"Carbendazim",phi:14,max:1,EU:"ban",UAE:"warn",IN:"warn"},mancozeb:{n:"Mancozeb",phi:10,max:2.5,EU:"ban",UAE:"ok",IN:"ok"},chlorpyrifos:{n:"Chlorpyrifos",phi:21,max:2,EU:"ban",UAE:"ok",IN:"ok"},monocrotophos:{n:"Monocrotophos",phi:30,max:1,EU:"ban",UAE:"ban",IN:"ban"}};
const MN={EU:"the EU",UAE:"the UAE",IN:"India"};

function verdict(e){const p=P[e.pest],s=p[e.mkt];
 if(s==="ban")return{c:"red",m:`${p.n} is not allowed for ${MN[e.mkt]}.`};
 if(+e.dose>p.max)return{c:"red",m:`Overdose. Sample limit for ${p.n} is ${p.max} per litre.`};
 if(s==="warn")return{c:"amber",m:`${p.n} is restricted for ${MN[e.mkt]}. Plan a residue test before export.`};
 return{c:"green",m:`${p.n} is within sample limits for ${MN[e.mkt]}.`}}

const safeDate=e=>addD(e.date,P[e.pest].phi);

async function sha(s){try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}catch(_){let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return h.toString(16).padStart(64,"0")}}
const pl=e=>[e.id,e.plot,e.crop,e.pest,e.dose,e.mkt,e.date,e.v].join("|");

let log=[];

try{log=JSON.parse(localStorage.getItem("kt1")||"[]")}catch(_){}
const persist=()=>{try{localStorage.setItem("kt1",JSON.stringify(log))}catch(_){}};

async function push(e){e.v=verdict(e).c;e.id=log.length+1;e.prev=log.length?log[log.length-1].hash:"GENESIS";e.hash=await sha(e.prev+pl(e));log.push(e);persist()}

async function verify(){let p="GENESIS";for(let i=0;i<log.length;i++){const e=log[i];if(e.prev!==p||await sha(p+pl(e))!==e.hash)return i;p=e.hash}return -1}

async function seed(){log=[];const d=new Date(),c="Plot A – Khordha";
 await push({plot:c,crop:"Mango",pest:"azoxystrobin",dose:.8,mkt:"EU",date:addD(d,-10)});
 await push({plot:c,crop:"Mango",pest:"emamectin",dose:.3,mkt:"EU",date:addD(d,-6)});
 await push({plot:"Plot B – Nayagarh",crop:"Chilli",pest:"chlorpyrifos",dose:1.5,mkt:"EU",date:addD(d,-3)});
 await push({plot:"Plot B – Nayagarh",crop:"Chilli",pest:"imidacloprid",dose:.4,mkt:"EU",date:addD(d,-9)})}

const cur=()=>({crop:$("#crop").value,plot:$("#plot").value.trim()||"Plot A",pest:$("#pest").value,dose:+$("#dose").value||0,mkt:$("#mkt").value,date:$("#date").value||iso(new Date())});

function renderCheck(){const e=cur(),v=verdict(e);const b=$("#verdict");b.className="verdict "+v.c;b.innerHTML=`<b>${t(v.c)}</b><p>${esc(v.m)}</p><p>${t("safe")}: <b>${safeDate(e)}</b></p>`}
const pill=c=>`<span class="pill ${c}">${t(c)}</span>`;
function renderLog(){$("#logT").innerHTML="<tr><th>#</th><th>Date</th><th>Plot</th><th>Pesticide</th><th>Dose</th><th>Market</th><th>Result</th></tr>"+(log.length?log.slice().reverse().map(e=>`<tr><td>${e.id}</td><td>${e.date}</td><td>${esc(e.plot)}<br><span class="note">${esc(e.crop)}</span></td><td>${P[e.pest].n}</td><td>${e.dose}</td><td>${e.mkt}</td><td>${pill(e.v)}</td></tr>`).join(""):"<tr><td colspan=7>No sprays logged yet. Plan one above and save it.</td></tr>");
 const ps=[...new Set(log.map(e=>e.plot))];$("#plots").innerHTML=ps.map(p=>`<option value="${esc(p)}">`).join("");
 const lp=$("#lp"),old=lp.value;lp.innerHTML=ps.map(p=>`<option>${esc(p)}</option>`).join("");if(ps.includes(old))lp.value=old}

function renderLot(){const out=$("#lotOut"),plot=$("#lp").value,mk=$("#lm").value,h=$("#lh").value;
 if(!plot){out.innerHTML='<p class="note">Log a spray first. Lots are built from a plot\u2019s diary.</p>';return}
 const es=log.filter(e=>e.plot===plot).map(e=>({...e,mkt:mk}));const vs=es.map(verdict);
 const bad=vs.filter(v=>v.c==="red").length,warn=vs.filter(v=>v.c==="amber").length;
 const last=es.reduce((m,e)=>{const s=safeDate(e);return s>m?s:m},"0000");
 let c,msg;

 if(bad){c="red";msg=`Blocked for ${MN[mk]}: ${bad} spray${bad>1?"s":""} not allowed or over dose. Choose another market or a different plot.`}
 else if(h<last){c="amber";msg=`Hold the harvest. The earliest safe date is ${last}.`}
 else{c="green";msg=warn?`Ready, but ${warn} restricted spray${warn>1?"s":""} need a residue test before shipping.`:`Ready for ${MN[mk]}. All sprays are inside the waiting period.`}
 const head=log.length?log[log.length-1].hash.slice(0,12):"-";

 const id="OD-"+plot.replace(/[^A-Za-z0-9]/g,"").slice(0,6).toUpperCase()+"-"+h.replace(/-/g,"");
 
 let qr="";if(c!=="red"){try{const q=qrcode(0,"M");q.addData(`KT|${id}|${mk}|${head}`);q.make();qr=`<div class="qr">${q.createSvgTag(4,0)}</div>`}catch(_){qr='<p class="note">QR library did not load. Check your connection.</p>'}}
 out.innerHTML=`<div class="verdict ${c}"><b>${c==="green"?"Export ready":c==="amber"?"On hold":"Not export ready"}</b><p>${esc(msg)}</p></div>
 <div class="pass">${qr}<div><p><b>Lot ${esc(id)}</b><br><span class="note">Plot: ${esc(plot)} · Market: ${mk} · Chain head: <span class="hash">${head}</span></span></p>
 <table>${es.map((e,i)=>`<tr><td>${e.date}</td><td>${P[e.pest].n} ${e.dose}</td><td>${pill(vs[i].c)}</td></tr>`).join("")}</table></div></div>`}
async function renderAudit(){const i=await verify();
 $("#chain").innerHTML=log.length?(i<0?`<span class="pill green">Intact</span> All ${log.length} entries match their hash chain.`:`<span class="pill red">Tampered</span> Entry #${log[i].id} no longer matches its recorded hash.`):"No entries yet.";
 const ps=[...new Set(log.map(e=>e.plot))];
 $("#riskT").innerHTML="<tr><th>Plot</th><th>Sprays</th><th>Flagged</th><th>Risk</th></tr>"+ps.map(p=>{const es=log.filter(e=>e.plot===p),r=es.filter(e=>e.v==="red").length,a=es.filter(e=>e.v==="amber").length,s=Math.min(100,r*45+a*15);
 return`<tr><td>${esc(p)}</td><td>${es.length}</td><td>${r} not allowed, ${a} restricted</td><td><div class="bar"><i style="width:${s}%"></i></div>${s}/100</td></tr>`}).join("")}
const renderAll=()=>{renderCheck();renderLog();renderLot();renderAudit()};
function applyLang(){$$("[data-i]").forEach(n=>n.textContent=t(n.dataset.i));$("#lang").textContent=L==="en"?"ଓଡ଼ିଆ":"English";document.documentElement.lang=L==="en"?"en":"or";renderCheck()}
$("#pest").innerHTML=Object.entries(P).map(([k,v])=>`<option value="${k}">${v.n}</option>`).join("");
$("#date").value=iso(new Date());$("#lh").value=addD(new Date(),7);
$$(".tab").forEach(b=>b.onclick=()=>{$$(".tab").forEach(x=>x.setAttribute("aria-selected",x===b));["diary","lot","audit"].forEach(s=>$("#"+s).hidden=s!==b.dataset.t);renderAll()});
["crop","plot","pest","dose","date","mkt"].forEach(i=>$("#"+i).addEventListener("input",renderCheck));
["lp","lh","lm"].forEach(i=>$("#"+i).addEventListener("input",renderLot));
$("#save").onclick=async()=>{await push(cur());renderAll()};
$("#lang").onclick=()=>{L=L==="en"?"or":"en";applyLang()};
$("#tamper").onclick=()=>{if(log.length){log[0].dose=99;persist();renderAudit()}};
$("#reset").onclick=async()=>{await seed();renderAll()};
(async()=>{if(!log.length)await seed();renderAll()})();
