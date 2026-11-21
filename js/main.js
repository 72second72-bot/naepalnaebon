import {$, esc, manAge} from "./util.js";
import {computeChart, analyze, gzName, gzKr, ANIMALS, ELS, EL_HANJA, STEMS, STEM_KR} from "./engine.js";
import {personFormHTML, initPerson, readPerson, fillPerson, chartInput, periodMonths, pastMonths, encodeShare, decodeShare, shareLink} from "./person.js";
import {initTheme} from "./theme.js";
import {showLoading} from "./loading.js";
import {track, trackVisit, personInfo} from "./stats.js";
import {PLACES} from "./person.js";
import {saveSaju, renderHistory, lastMe} from "./history.js";

// 첫 화면 빠르게 (2026-11-21 민수님 '첫 화면 빠르게 하자'): 결과를 그리는 파일(풀이 문장·그래프 등 약 30개)은 첫 화면에서 받지 않고
// '사주 보기'를 누를 때(분석 중 화면이 도는 동안) 또는 첫 화면이 다 뜬 뒤 쉬는 틈에 미리 받음. 입력칸이 뜨는 데 필요한 파일만 먼저.
let render,shareCardHTML,wireShareCard,scrollToResult,buildNav,markTerms,glossarySection,initTermTips,emphasize,myDayHTML,myDay,ILJU,matchHTML,yearHTML,wireYear,targetYear,charHTML,wireChar,sinsalHTML;
let resultMods=null;
function loadResult(){
  return resultMods||(resultMods=Promise.all([import("./render.js"),import("./share.js"),import("./resultnav.js"),import("./glossary.js"),import("./emph.js"),import("./myday.js"),import("./ilju.js"),import("./match.js"),import("./year.js"),import("./character.js"),import("./sinsal.js")])
    .then(([r,sh,nav,gl,em,md,il,mt,yr,cr,ss])=>{
      ({render}=r); ({shareCardHTML,wireShareCard,scrollToResult}=sh); ({buildNav}=nav); ({markTerms,glossarySection,initTermTips}=gl); ({emphasize}=em);
      ({myDayHTML,myDay}=md); ILJU=il.default; ({matchHTML}=mt); ({yearHTML,wireYear,targetYear}=yr); ({charHTML,wireChar}=cr); ({sinsalHTML}=ss);
    }).catch(e=>{ resultMods=null; throw e; }));
}
const form=$("#person");

let busy=false;
async function run(fromLink){
  if(busy) return;
  const r=readPerson(form);
  $("#err").textContent=r.error||"";
  if(r.error) return;
  busy=true; $("#go").disabled=true;
  const f=r.f;
  const ch=computeChart(chartInput(f));
  const data={...f,ch,an:analyze(ch),months:periodMonths(),past:pastMonths(3)};
  if(!fromLink) track("saju",{page:"index",...personInfo(f,ch,data.an,f.consent,PLACES)}); // 공유 링크로 연 결과는 실행으로 세지 않음
  const ready=loadResult(), shown=showLoading(fromLink?3000:6000);   // 결과 파일은 분석 중 화면이 도는 동안 받음 (공유 링크로 들어온 경우는 짧게)
  try{ await ready; }catch(e){ await shown; $("#err").textContent="결과를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."; busy=false; $("#go").disabled=false; return; }
  await shown;
  render(data);
  if(!/[&#]adm=1/.test(location.hash)){ saveSaju(f.raw); renderHistory($("#hist")); }   // 최근 본 결과 (이 기기에만)
  decorate(f);
  busy=false; $("#go").disabled=false;
}

// 결과 화면 꾸미기: 공유 카드(위·아래)와 항목 바로가기 탭
function decorate(f){
  const res=$("#result"), hero=res.querySelector(".r-hero"); if(!hero) return;
  // 공유: '이름·생년월일 가리고 공유하기'가 기본 (2026-10-20). 링크는 결과를 다시 계산해야 해서 생년월일은 담기고 이름만 빠짐
  const priv={hide:true,note:()=>priv.hide?"링크엔 이름이 빠지고 생년월일만 담겨요. 이미지·스토리엔 이름·생년월일이 안 보여요.":`링크·이미지에 ${f.name?"이름과 ":""}생년월일이 담겨요.`};
  const url=()=>location.origin+location.pathname+"#"+encodeShare({s:priv.hide?{...f.raw,n:""}:f.raw});
  const title=()=>`${f.name&&!priv.hide?f.name+"님의 ":""}사주 풀이`;
  const note=priv.note();
  hero.querySelector(".wrap").insertAdjacentHTML("beforeend",shareCardHTML("shareTop",note,{priv:true}));
  // 순서 (2026-11-08 운영자 요청): 원국 → 30초 요약 → 사주 캐릭터 → 이번 달 운세 그래프 → 능력치 … 대운 → 2027 신년운세 → 월별 표·흐름 → 오늘의 내 운세 → 종합 정리 (큰 흐름에서 작은 흐름으로)
  { const ch=computeChart(chartInput(f)), an=analyze(ch), who=f.name?esc(f.name)+"님":"당신";
    const secBy=t=>[...res.querySelectorAll(":scope > section")].find(s=>s.querySelector("h2")?.textContent.trim()===t);
    hero.insertAdjacentHTML("afterend",summaryHTML(f,ch,an,res)); wireSummary(res);
    const sum=res.querySelector("section.summary");
    sum?.insertAdjacentHTML("afterend",charHTML(ch,an,"나")); wireChar(res,url,title);   // 사주 캐릭터 카드 (js/character.js)
    const g=hero.querySelector(".gauges-wrap"), chSec=res.querySelector("section.char");
    if(g&&chSec){ const m=document.createElement("section"); m.className="month-now"; m.innerHTML='<div class="wrap"></div>'; m.firstChild.appendChild(g); chSec.after(m); }
    secBy("타고난 성향")?.insertAdjacentHTML("afterend",sinsalHTML(ch,f.gender,who));   // 🔮 나의 신살 (js/sinsal.js, 2026-11-12)
    const before=secBy("한눈에 보는 월별 운")||secBy("종합 정리");
    if(before){ before.insertAdjacentHTML("beforebegin",yearHTML(f,ch,an,who)); } else hero.insertAdjacentHTML("afterend",yearHTML(f,ch,an,who));
    wireYear(res);
    const after=secBy("월별 흐름");
    if(after) after.insertAdjacentHTML("afterend",myDayHTML(ch,an,f.gender,who)); else hero.insertAdjacentHTML("afterend",myDayHTML(ch,an,f.gender,who)); }
  { const ch=computeChart(chartInput(f)); res.insertAdjacentHTML("beforeend",matchHTML(f,ch,analyze(ch))); }   // 나와 찰떡인 사람 (js/match.js)
  res.insertAdjacentHTML("beforeend",`<section class="share-end"><div class="wrap">${shareCardHTML("shareEnd",note,{priv:true})}</div></section>`);
  // 인스타 스토리 카드 (2026-11-13 운영자 '난잡해 보임' → 결과 첫 카드처럼 정리: 캐릭터·제목·키워드 4·여덟 글자·이번 달 운세만)
  const storyEl=()=>{
    const top=hero.querySelector(".top-card"), q=sel=>top?.querySelector(sel), cl=sel=>q(sel)?.outerHTML||"";
    const chips=q(".chips")?.cloneNode(true); if(chips) [...chips.children].forEach((c,i)=>{ if(i>=4) c.remove(); });
    const box=document.createElement("div"); box.className="story-card v2"+(priv.hide?" pv-off":"");
    box.innerHTML=`<div class="st-head"><span class="st-logo">내팔<b>내본</b></span><span class="st-tag">나의 사주 카드</span></div>
      <div class="st-body">
        ${cl(".tc-char")}
        <p class="st-who">${q(".who")?.innerHTML||""}</p>
        <h2 class="st-h">${q("h2.big")?.innerHTML||""}</h2>
        ${chips?chips.outerHTML:""}
        <div class="st-box tc-pil"><p class="st-cap">사주 여덟 글자</p>${cl(".pillars")}</div>
        <div class="st-box"><p class="st-cap">${q(".tc-month .tc-cap")?.textContent||"이번 달 운세"}</p>${cl(".mf")}</div>
      </div>
      <div class="st-foot"><p class="st-ask">태그하고 올리면 스토리에서 소개해 드려요 💕</p><span class="st-ig">@naepalnaebon_official</span><p class="st-url">나도 내 사주 보기 · naepalnaebon.vercel.app</p></div>`;
    document.body.appendChild(box); return box;
  };
  const opts={storyEl,url,get title(){return title();},priv,get kakaoDesc(){ const h=hero.querySelector("h2.big")?.cloneNode(true); if(h&&priv.hide) h.querySelector(".pv-name")?.remove(); return (h?.textContent||"").replace(/\s+/g," ").trim(); },imageEl:hero,get fileName(){ return "saju_"+(priv.hide?"result":(f.name||"result")); },onShare:m=>track("share",{page:"index·"+m})};
  wireShareCard($("#shareTop"),opts); wireShareCard($("#shareEnd"),opts);
  // 용어 풀이: 본문 용어에 밑줄 + 맨 아래 용어 사전
  emphasize(res);   // 긴 문단 요점 굵게·할 일 형광펜
  const terms=markTerms(res);
  if(terms.length) res.querySelector(".share-end").insertAdjacentHTML("beforebegin",glossarySection(terms));
  initTermTips();
  addAskAI(res,f);
  addInvite(res,f);
  buildNav(res,organize(res));
  scrollToResult(res);
}

form.innerHTML=personFormHTML("p-",{consent:true});
initPerson(form,()=>run());
$("#go").onclick=()=>run();
initTheme();
trackVisit("index");

// 공유 링크로 들어온 경우: 폼을 채우고 바로 결과 보여주기
const shared=decodeShare(location.hash);
if(shared){ fillPerson(form,shared); run(true); }
else { const me=lastMe(); if(me) fillPerson(form,me); }   // 지난번에 넣은 정보 미리 채우기
renderHistory($("#hist"));
// 첫 화면이 다 뜬 뒤 쉬는 틈에 결과 파일을 미리 받아 둠 (누르면 바로 결과)
(window.requestIdleCallback||(f=>setTimeout(f,1200)))(()=>loadResult().catch(()=>{}),{timeout:4000});

// 30초 요약 (2026-10-20): 나를 설명하는 한 문장 · 돋보이는 능력 두 가지 · 오늘 해 볼 일 하나 + 관심 분야로 바로 가기
const firstSentence=t=>(t||"").split(/(?<=[.!?])\s+/)[0]||"";
function summaryHTML(f,ch,an,res){
  const line=firstSentence(ILJU[gzName(ch.dayP)]?.n);
  const bs=[...(res.querySelectorAll("section.ability .ab-grid p:first-child b")||[])].map(b=>b.textContent).slice(0,2);
  const md=myDay(ch,an,f.gender), sens=(md.text||"").split(/(?<=[.!?])\s+/);
  const todo=sens.find(x=>/세요[.!]?$/.test(x))||sens[0]||"";
  const GO=[["🎍",`${targetYear()} 신년운세`,`🎍 ${targetYear()} 나의 신년운세`],["💞","연애","연애 성향"],["💼","일·돈","평생 지니고 갈 운의 열쇠"],["🧭","성향","타고난 성향"],["📈","앞으로 흐름","일평생 대운 흐름"],["💑","찰떡 상대","💞 나와 찰떡인 사람"]];
  return `<section class="summary"><div class="wrap"><div class="sum-card">
    <p class="sum-k">⏱ 30초 요약</p>
    <p class="sum-line">${esc(line)}</p>
    <dl class="sum-dl">
      ${bs.length?`<div><dt>돋보이는 능력</dt><dd>${bs.map(b=>`<span class="sum-chip">${esc(b)}</span>`).join("")}</dd></div>`:""}
      ${todo?`<div><dt>오늘 해 볼 일</dt><dd>${esc(todo)}</dd></div>`:""}
    </dl>
    <p class="sum-go-t">궁금한 것부터 보기</p>
    <div class="sum-go">${GO.map(([ic,l,h])=>`<button type="button" data-h="${h}">${ic} ${l}</button>`).join("")}</div>
  </div></div></section>`;
}
function wireSummary(res){
  res.querySelectorAll(".sum-go button").forEach(b=>b.onclick=()=>{
    const sec=[...res.querySelectorAll("section")].find(x=>x.querySelector("h2")?.textContent.trim()===b.dataset.h);
    if(sec) window.scrollTo({top:sec.getBoundingClientRect().top+window.scrollY-60,behavior:"smooth"});
  });
}

// ===== 결과를 다섯 장으로 정리 (2026-11-11 운영자 승인: 같은 이야기가 여러 번 나와 길었음) =====
// ① 한눈에 ② 나는 어떤 사람 ③ 연애와 사람 ④ 일·돈·건강 ⑤ 운의 흐름 + 마무리. 상세 풀이 문단은 각 장의 '더 읽기'로 나눠 넣고, 종합 정리는 30초 요약과 겹쳐 뺌
const CHAPTERS=[
  {id:"ch-top",nav:"한눈에"},
  {id:"ch-me",nav:"나",no:1,t:"나는 어떤 사람",d:"능력치 · 타고난 성향 · 나의 신살"},
  {id:"ch-love",nav:"연애",no:2,t:"연애와 사람",d:"연애 성향 · 나와 찰떡인 사람"},
  {id:"ch-work",nav:"일·돈·건강",no:3,t:"일 · 돈 · 건강",d:"운의 열쇠 · 일과 재물 · 건강 관리"},
  {id:"ch-flow",nav:"흐름",no:4,t:"운의 흐름",d:"10년 대운 → 신년운세 → 월별 → 오늘"},
  {id:"ch-end",nav:"조언"}
];
const S0=(res,c)=>res.querySelector(":scope > section."+c);
// ===== 첫 화면 한 장 (2026-11-11 운영자 요청: 30초 요약·사주 캐릭터·원국이 겹쳐 길었음) =====
// 원국 상자(.r-hero) 안에 캐릭터 머리 + 제목·키워드 + 상자 세 개(여덟 글자 / 이번 달 운세 / 돋보이는 능력·오늘 해 볼 일) + 바로 가기를 모으고, 요약·캐릭터 섹션은 없앰
// 첫 카드 꾸미기 (2026-11-11 운영자 '여덟 글자·이번 달·나의 포인트가 밋밋'): 글자 카드에 오행 그림 배지, 이번 달은 아이콘+막대 카드, 포인트는 아이콘 카드
const EL_IMG={목:"wood",화:"fire",토:"earth",금:"metal",수:"water"};
const AB_IC={자립심:"💪",표현력:"🎤","재물 감각":"💰",책임감:"🛡️",배움:"📚",매력:"✨"};
const MF={연애:["💞","love"],"일·재물":["💼","work"],건강:["🍀","health"]};
const VERDICT=["","쉬어 가요","살살 가요","무난해요","좋아요","최고예요"];
function dressTop(top){
  top.querySelectorAll(".tc-pil .glyph").forEach(g=>{
    const el=[...g.classList].find(c=>c.startsWith("el-"))?.slice(3); if(!el||!EL_IMG[el]) return;
    g.insertAdjacentHTML("beforeend",`<img class="g-ic" src="img/el/${EL_IMG[el]}.png" alt="" width="20" height="20">`);
  });
  // '나' 표시는 한 곳만 (2026-11-11 운영자 '애매'): 위 '일주 (나)'→'일주', 아래 '일간 (나)'→ 빨간 '나 · 일간' 알약
  top.querySelectorAll(".tc-pil .pillar .cap").forEach(c=>{ c.textContent=c.textContent.replace(/\s*\(나\)/,""); });
  top.querySelectorAll(".tc-pil .pillar.me .god-l").forEach((l,i)=>{ if(i===0){ l.textContent="나 · 일간"; l.classList.add("me-l"); } });
  const gw=top.querySelector(".tc-month .gauges-wrap");
  if(gw){
    const cards=[...gw.querySelectorAll(".gauge")].map(x=>{
      const t=x.querySelector(".gg-t")?.textContent.trim()||"", v=parseInt(x.querySelector(".gg-v")?.textContent)||3, [ic,c]=MF[t]||["⭐","love"];
      return `<div class="mf-c mf-${c}${v>=4?" hi":v<=2?" lo":""}"><span class="mf-ic">${ic}</span><b class="mf-t">${t}</b><span class="mf-v">${v}<small>/5</small></span><span class="mf-bar">${[1,2,3,4,5].map(i=>`<i class="${i<=v?"on":""}"></i>`).join("")}</span><em>${VERDICT[v]||""}</em></div>`;
    }).join("");
    gw.insertAdjacentHTML("afterend",`<div class="mf">${cards}</div>`);
  }
  const sb=top.querySelector(".tc-sum");
  if(sb){
    const abs=[...sb.querySelectorAll(".sum-chip")].map(x=>x.textContent.trim());
    const todo=[...sb.querySelectorAll("dt")].find(d=>d.textContent.includes("오늘"))?.nextElementSibling?.textContent.trim()||"";
    sb.querySelector(".sum-dl")?.remove();
    sb.insertAdjacentHTML("beforeend",`${abs.length?`<div class="pt-abs">${abs.map((a,i)=>`<div class="pt-ab"><span class="pt-ic">${AB_IC[a]||"⭐"}</span><span><small>돋보이는 능력 ${i+1}</small><b>${esc(a)}</b></span></div>`).join("")}</div>`:""}
      ${todo?`<div class="pt-todo"><span class="pt-check">✓</span><span><small>오늘 해 볼 일</small><b>${esc(todo)}</b></span></div>`:""}`);
  }
}
function buildTop(res){
  const hero=S0(res,"r-hero"), w=hero?.querySelector(".wrap"); if(!w) return;
  const sum=S0(res,"summary"), chs=S0(res,"char"), mn=S0(res,"month-now");
  const q=(r,sel)=>r?.querySelector(sel);
  const top=document.createElement("div"); top.className="top-card";
  // 캐릭터 머리
  if(chs){
    const head=document.createElement("div"); head.className="tc-char";
    const tile=q(chs,".ch-tile"); if(tile) head.appendChild(tile);
    head.insertAdjacentHTML("beforeend",`<div class="tc-ch-tx"><p class="tc-k">🎭 나의 사주 캐릭터</p><p class="tc-name">${q(chs,".ch-name")?.innerHTML||""}</p><p class="tc-one">${q(chs,".ch-one")?.innerHTML||""}</p></div>`);
    top.appendChild(head);
  }
  ["p.who","h2.big",".chips"].forEach(sel=>{ const e=q(w,sel); if(e) top.appendChild(e); });
  // 캐릭터 키워드를 키워드 칩에 합침 (겹치는 말은 한 번만)
  const chips=q(top,".chips");
  if(chips&&chs){ const have=new Set([...chips.querySelectorAll(".chip")].map(c=>c.textContent.replace("#","").trim()));
    chips.querySelectorAll(".chip").forEach((c,i)=>{ if(i>=4) c.remove(); });   // 키워드는 4개 + 캐릭터 2개까지
    [...chs.querySelectorAll(".ch-kw span")].slice(0,2).forEach(k=>{ const t=k.textContent.replace("#","").trim(); if(!have.has(t)) chips.insertAdjacentHTML("beforeend",`<span class="chip ck">#${t}</span>`); }); }
  // 상자 세 개
  const grid=document.createElement("div"); grid.className="tc-grid";
  const box=(cls,cap)=>{ const b=document.createElement("div"); b.className="tc-box "+cls; b.innerHTML=`<p class="tc-cap">${cap}</p>`; grid.appendChild(b); return b; };
  const pil=q(w,".pillars"); if(pil){ const b=box("tc-pil","사주 여덟 글자"); b.appendChild(pil); const note=q(w,"p.note"); if(note){ note.classList.add("tc-note"); b.appendChild(note);} }
  const g=res.querySelector(".gauges-wrap"); if(g){ const cap=q(g,".gg-title")?.textContent||"이번 달 운세"; q(g,".gg-title")?.remove(); const b=box("tc-month",cap); b.appendChild(g); }
  const dl=q(sum,".sum-dl"); if(dl){ const b=box("tc-sum","나의 포인트"); b.appendChild(dl); }
  top.appendChild(grid);
  dressTop(top);
  // 캐릭터 자세히 (연애할 때·한마디·찰떡 캐릭터)
  if(chs){ const d=document.createElement("details"); d.className="more tc-more"; d.innerHTML=`<summary>🎭 캐릭터 자세히 · 찰떡 캐릭터 <i>더 보기</i></summary><div class="more-in"></div>`;
    [".ch-dl",".ch-pair",".ch-why"].forEach(sel=>{ const e=q(chs,sel); if(e) d.lastChild.appendChild(e); }); top.appendChild(d); }
  // 바로 가기
  [".sum-go-t",".sum-go"].forEach(sel=>{ const e=q(sum,sel); if(e) top.appendChild(e); });
  w.prepend(top);
  sum?.remove(); chs?.remove(); mn?.remove();
}
function organize(res){
  const all=[...res.querySelectorAll(":scope > section")];
  const byH=t=>all.find(x=>x.querySelector("h2")?.textContent.trim()===t);
  const byC=c=>all.find(x=>x.classList.contains(c));
  const det=byC("detail"), blocks=det?[...det.querySelectorAll(".dt-block")]:[];
  const blk=k=>blocks.find(b=>b.querySelector("h3")?.textContent.includes(k));
  // '더 읽기': 상세 풀이 문단을 접어서 해당 섹션 끝에 붙임
  const more=(sec,label,keys)=>{
    const bs=keys.map(blk).filter(Boolean); if(!sec||!bs.length) return;
    const d=document.createElement("details"); d.className="more";
    d.innerHTML=`<summary>📖 ${label} <i>더 읽기</i></summary><div class="more-in"></div>`;
    bs.forEach(b=>d.lastChild.appendChild(b)); sec.querySelector(".wrap").appendChild(d);
  };
  const life=byC("life"), trait=byH("타고난 성향"), love=byH("연애 성향"), daeun=byH("일평생 대운 흐름");
  const heat=byH("한눈에 보는 월별 운"), flow=byH("월별 흐름");
  more(trait,"성격과 강점 · 사주 짜임새",["성격과 강점","짜임새"]);
  more(love,"연애와 인연",["연애와 인연"]);
  more(life,"일과 재물 · 건강 관리",["일과 재물","건강 관리"]);
  more(daeun,"어린 시절과 말년 · 올해와 지금의 대운",["어린 시절","올해와 내년"]);
  // 월별: 표 아래에 달마다 풀이를 접어서 (첫 화면엔 표 하나)
  if(heat&&flow){
    const d=document.createElement("details"); d.className="more"; d.id="monthMore";
    d.innerHTML=`<summary>📅 달마다 자세히 보기 <i>펼치기</i></summary><div class="more-in"></div>`;
    [...flow.querySelector(".wrap").children].filter(x=>x.tagName!=="H2").forEach(x=>d.lastChild.appendChild(x));
    heat.querySelector(".wrap").appendChild(d); flow.remove();
  }
  // 대운: 지금 대운 앞뒤만 보이고 나머지는 '전체 보기'로
  const dl=daeun?.querySelector("ol.dlist");
  if(dl){
    const li=[...dl.children], ci=Math.max(0,li.findIndex(x=>x.classList.contains("cur"))), lo=Math.max(0,ci-1), hi=Math.min(li.length-1,ci+2);
    const hid=li.filter((x,i)=>i<lo||i>hi);
    if(hid.length>1){ hid.forEach(x=>x.hidden=true);
      dl.insertAdjacentHTML("afterend",`<button type="button" class="more-btn">📜 일평생 대운 ${li.length}개 모두 보기</button>`);
      const b=dl.nextElementSibling; b.onclick=()=>{ hid.forEach(x=>x.hidden=false); b.remove(); }; }
  }
  // 찰떡인 사람: TOP 5만 보이고 띠·특징·힌트는 접기
  const mw=S0(res,"match")?.querySelector(".wrap"), h3s=mw?[...mw.querySelectorAll(":scope > h3")]:[];
  if(h3s.length>1){
    const d=document.createElement("details"); d.className="more";
    d.innerHTML=`<summary>💞 잘 맞는 띠 · 찰떡인 사람 특징 · 인연 힌트 <i>더 보기</i></summary><div class="more-in"></div>`;
    let n=h3s[1]; const move=[]; while(n){ move.push(n); n=n.nextElementSibling; }
    mw.appendChild(d); move.forEach(x=>d.lastChild.appendChild(x));
  }
  // 조언은 마무리 장의 작은 섹션으로
  const adv=blk("조언"); let advSec=null;
  if(adv){ advSec=document.createElement("section"); advSec.className="advice"; advSec.innerHTML=`<div class="wrap"><h2>💌 ${adv.querySelector("h3").textContent.replace(/드리는 조언/,"드리는 한마디")}</h2></div>`; adv.querySelector("h3").remove(); advSec.firstChild.appendChild(adv); }
  det?.remove(); byH("종합 정리")?.remove();
  // 용어 사전은 접어 둠 (본문 밑줄 말풍선은 그대로)
  const gl=byC("glossary");
  if(gl){ const w=gl.querySelector(".wrap"), d=document.createElement("details"); d.className="more gl-more"; d.innerHTML=`<summary>📚 풀이에 나온 용어 <i>펼치기</i></summary>`; [...w.children].filter(x=>x.tagName!=="H2").forEach(x=>d.appendChild(x)); w.appendChild(d); }
  const S=c=>res.querySelector(":scope > section."+c);
  buildTop(res);
  const groups={
    "ch-top":[S("r-hero"),S("summary"),S("char"),S("month-now")],
    "ch-me":[S("ability"),trait,S("sinsal")],
    "ch-love":[love,S("match"),S("invite")],
    "ch-work":[life],
    "ch-flow":[daeun,S("ny"),heat,S("myday")],
    "ch-end":[advSec,S("ask-ai"),gl,S("share-end")]
  };
  const used=new Set(Object.values(groups).flat().filter(Boolean));
  const rest=[...res.querySelectorAll(":scope > section")].filter(x=>!used.has(x));   // 혹시 빠진 섹션은 마무리 앞에
  groups["ch-end"].unshift(...rest);
  addEventListener("beforeprint",()=>res.querySelectorAll("details.more").forEach(d=>d.open=true));   // PDF로 저장할 땐 다 펼침
  const items=[];
  CHAPTERS.forEach(c=>{
    const secs=groups[c.id].filter(Boolean); if(!secs.length) return;
    const box=document.createElement("div"); box.className="chap "+c.id; box.id=c.id;
    if(c.t) box.innerHTML=`<header class="chap-head"><div class="wrap"><span class="chap-no">${c.no}</span><div><h2 class="chap-t">${c.t}</h2><p>${c.d}</p></div></div></header>`;
    res.appendChild(box); secs.forEach(x=>box.appendChild(x));
    items.push({el:box,label:c.nav});
  });
  return items;
}

// AI에게 더 물어보기: 정확히 계산된 사주를 질문 문장과 함께 복사 (챗GPT 등에 붙여 넣기)
function addAskAI(res,f){
  const ch=computeChart(chartInput(f)), an=analyze(ch);
  const P=[["년주",ch.yearP],["월주",ch.monthP],["일주",ch.dayP],["시주",ch.hourP]].filter(x=>x[1]).map(([k,p])=>`${k} ${gzName(p)}(${gzKr(p)})`).join(", ");
  const sd=f.solarDate;
  const cur=ch.daeun.filter(d=>manAge(sd)>=d.age).pop();
  const text=`아래는 '내팔내본(naepalnaebon.vercel.app)'에서 절기와 진태양시를 반영해 정확히 계산한 내 사주야. 이 계산 결과는 그대로 믿고, 다시 계산하지 말고 풀이만 해 줘.
- 성별: ${f.gender==="M"?"남성":"여성"} / 양력 ${sd.y}년 ${sd.m}월 ${sd.d}일${f.unknownTime?" (태어난 시간 모름)":` ${String(f.hh).padStart(2,"0")}:${String(f.mi).padStart(2,"0")}`} / ${ANIMALS[ch.yearP.b]}띠
- 사주: ${P}
- 일간(나): ${STEMS[ch.dayP.s]}(${STEM_KR[ch.dayP.s]})
- 오행 개수: ${ELS.map(e=>`${e}(${EL_HANJA[e]}) ${an.count[e]}`).join(", ")} / 강약: ${an.strength}
- 대운: ${ch.daeun.slice(0,8).map(d=>`${d.age}세 ${gzName(d.p)}`).join(", ")}${cur?` (지금은 ${cur.age}세 ${gzName(cur.p)} 대운)`:""}

질문: `;
  const sec=document.createElement("section"); sec.className="ask-ai";
  sec.innerHTML=`<div class="wrap"><h2>🤖 AI에게 더 물어보기</h2>
    <p>궁금한 게 더 있다면, 여기서 정확히 계산한 사주를 복사해 챗GPT 같은 AI에게 물어보세요. AI는 사주 계산을 자주 틀리지만, 계산된 결과를 주면 풀이는 잘해요.</p>
    <div class="ask-q">${["올해 이직해도 될까?","내 연애 스타일과 잘 맞는 사람은?","돈을 모으려면 뭘 조심해야 해?","내 사주로 맞는 직업은?"].map(q=>`<button type="button" data-q="${q}">${q}</button>`).join("")}</div>
    <button type="button" class="ask-copy">📋 내 사주 복사하기</button>
    <p class="ask-msg small" role="status"></p>
    <p class="small">복사한 글을 AI 대화창에 붙여 넣고 마지막 '질문:' 뒤에 궁금한 걸 적으면 돼요. 위 예시를 누르면 질문까지 함께 복사돼요.</p></div>`;
  res.querySelector(".share-end")?.before(sec);
  const msg=sec.querySelector(".ask-msg");
  const copy=async q=>{ const t=text+(q||""); try{ await navigator.clipboard.writeText(t); msg.textContent="복사했어요! AI 대화창에 붙여 넣어 보세요."; }catch(e){ const ta=document.createElement("textarea"); ta.value=t; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); msg.textContent="복사했어요! AI 대화창에 붙여 넣어 보세요."; } track("share",{page:"index·ai"}); };
  sec.querySelector(".ask-copy").onclick=()=>copy("");
  sec.querySelectorAll(".ask-q button").forEach(b=>b.onclick=()=>copy(b.dataset.q));
}

// 궁합 초대: 내 정보가 담긴 궁합 링크를 친구에게 보내면, 친구는 자기 정보만 넣으면 됨
function addInvite(res,f){
  const url=location.origin+location.pathname.replace(/[^/]*$/,"")+"gunghap.html#"+encodeShare({i:f.raw});
  const nm=f.name?f.name+"님":"친구";
  const msg=`${nm}이 궁합을 보자고 해요 💞 생년월일만 넣으면 우리 둘 궁합 점수가 바로 나와요!`;
  const sec=document.createElement("section"); sec.className="invite";
  sec.innerHTML=`<div class="wrap"><h2>💌 친구와 궁합 보기</h2>
    <p>내 정보가 담긴 궁합 초대 링크를 보내 보세요. 친구가 자기 생년월일만 넣으면 우리 둘의 궁합 점수와 케미가 바로 나와요.</p>
    <button type="button" class="inv-btn">💌 궁합 초대 링크 보내기</button>
    <p class="inv-msg small" role="status"></p>
    <p class="small">링크에는 내가 입력한 ${f.name?"이름과 ":""}생년월일시가 담겨요.</p></div>`;
  res.querySelector(".ask-ai")?.before(sec);
  const out=sec.querySelector(".inv-msg");
  sec.querySelector(".inv-btn").onclick=async()=>{
    track("share",{page:"index·invite"});
    if(navigator.share&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)){ try{ await navigator.share({title:"우리 궁합 볼래?",text:msg,url}); return; }catch(e){ return; } }
    try{ await navigator.clipboard.writeText(msg+" "+url); out.textContent="초대 문구와 링크를 복사했어요. 카톡이나 DM에 붙여 넣어 보내세요."; }
    catch(e){ window.prompt("아래 링크를 복사해 보내세요.",url); }
  };
}
