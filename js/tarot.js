// ===== 타로 (2026-10-15) =====
// (2026-10-15) 오늘의 카드는 하루 한 번, 이번 주 연애·일·재물은 한 주(월~일)에 한 번
// 같은 사람(이름+생년월일)·같은 날(주)·같은 질문이면 어느 기기에서 뽑아도 같은 카드:
//  섞는 순서 = 이름 + 생년월일 + 한국 날짜 + 질문으로 정해진 계산(서버 저장 없음)
//  고르는 재미는 그대로 두되, 뒤집히는 카드는 섞인 덱의 맨 위부터 차례로 (어느 자리를 눌러도 같은 결과)
//  같은 기기에선 고른 자리까지 기억해 "오늘 이 질문은 이미 뽑았어요"로 바로 다시 보여 줌
import {$, esc} from "./util.js";
import {CARDS, TOPICS, POS} from "./tarot_cards.js";
import {MORE} from "./tarot_more.js";
import {jdn, tenGod, STEM_KR, STEM_EL, BR_KR} from "./engine.js";
import {initTheme} from "./theme.js";
import {track, trackVisit, rpc, statsOn} from "./stats.js";
import {shareCardHTML, wireShareCard} from "./share.js";

initTheme();
trackVisit("tarot");

const ls={get:k=>{try{return localStorage.getItem(k);}catch(e){return null;}},set:(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}}};
// 주소 끝에 #reset → 이 기기의 '오늘 뽑음' 기억만 지움 (서버 기록은 관리자가 지워야 다시 뽑힘)
if(location.hash==="#reset"){ try{ Object.keys(localStorage).filter(k=>k.startsWith("tarot2:")).forEach(k=>localStorage.removeItem(k)); }catch(e){} history.replaceState(null,"",location.pathname); }
const kstNow=()=>new Date(Date.now()+9*36e5);
const kstDate=()=>kstNow().toISOString().slice(0,10);
// 이번 주 = 한국 시간 월요일~일요일. 주간 질문은 월요일 날짜로 기록·섞기 (서버 saju._tarot_d와 같은 규칙)
const weekStart=()=>{ const t=kstNow(); t.setUTCDate(t.getUTCDate()-(t.getUTCDay()+6)%7); return t; };
const md=t=>`${t.getUTCMonth()+1}월 ${t.getUTCDate()}일`;
const weekRange=()=>{ const a=weekStart(), b=new Date(a); b.setUTCDate(b.getUTCDate()+6); return `${md(a)}(월) ~ ${md(b)}(일)`; };
const rangeOf=ds=>{ const a=new Date(ds+"T00:00:00Z"), b=new Date(a); b.setUTCDate(b.getUTCDate()+6); return `${md(a)}(월) ~ ${md(b)}(일)`; };
const dayOf=ds=>{ const a=new Date(ds+"T00:00:00Z"); return `${md(a)} ${"일월화수목금토"[a.getUTCDay()]}요일`; };
const nextMon=()=>{ const a=weekStart(); a.setUTCDate(a.getUTCDate()+7); return `${a.getUTCMonth()+1}/${a.getUTCDate()}`; };
const periodOf=t=>TOPICS[t].week?weekStart().toISOString().slice(0,10):kstDate();
// 조언 문장은 오늘의 카드와 같이 씀 → 주간 카드에선 '오늘'을 '이번 주'로
const wk=(t,week)=>week?t.replace(/오늘 하루만/g,"이번 주만").replace(/오늘은/g,"이번 주는").replace(/오늘/g,"이번 주에").replace(/이번 주에 (\d+분)/,"하루 $1"):t;

// ---------- 서버 기록 (Supabase saju.tarot, supabase/saju_update_3.sql) ----------
// 이름 원문은 보내지 않고, 같은 사람인지 확인하는 값(who)만 이름+생년월일을 SHA-256으로 바꿔 보냄 (+ 가린 이름은 서버가 만듦)
async function whoOf(p){
  const txt=`naepalnaebon|${p.name}|${p.y}-${p.m}-${p.d}`;
  try{ const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(txt)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join(""); }catch(e){ return null; }
}
async function server(fn,p){
  if(!statsOn()||!p.who) return null;
  try{ const r=await rpc(fn,{p}); if(!r.ok) return null; const j=await r.json(); return Array.isArray(j)?j:null; }catch(e){ return null; }
}
const toCards=a=>a.map(([i,rev])=>({i:+i,rev:!!rev}));

// ---------- 정해진 섞기 ----------
function hash(s){ let h=1779033703^s.length; for(let i=0;i<s.length;i++){ h=Math.imul(h^s.charCodeAt(i),3432918353); h=h<<13|h>>>19; } return ()=>{ h=Math.imul(h^h>>>16,2246822507); h=Math.imul(h^h>>>13,3266489909); return (h^=h>>>16)>>>0; }; }
function rng(seed){ let a=hash(seed)(); return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function deck(seed){
  const r=rng(seed), d=CARDS.map((c,i)=>({i,rev:false}));
  for(let k=d.length-1;k>0;k--){ const j=Math.floor(r()*(k+1)); [d[k],d[j]]=[d[j],d[k]]; }
  d.forEach(x=>x.rev=r()<0.32);   // 역방향은 약 3장 중 1장
  return d;
}

// ---------- 카드 그림 (꽉 찬 일러스트 카드, 직접 그린 SVG) ----------
const ROMAN=n=>n===0?"0":["","I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX","XXI"][n];
const W="#fff";
function spark(x,y,s,o=.9){ return `<path d="M${x} ${y-s}L${x+s*.28} ${y-s*.28}L${x+s} ${y}L${x+s*.28} ${y+s*.28}L${x} ${y+s}L${x-s*.28} ${y+s*.28}L${x-s} ${y}L${x-s*.28} ${y-s*.28}Z" fill="${W}" opacity="${o}"/>`; }
const MOTIF={
  rays:()=>Array.from({length:16},(_,k)=>{const a=k*Math.PI/8;return `<line x1="${100+Math.cos(a)*62}" y1="${128+Math.sin(a)*62}" x2="${100+Math.cos(a)*150}" y2="${128+Math.sin(a)*150}" stroke="${W}" stroke-width="${k%2?2:5}" opacity=".16"/>`;}).join(""),
  sun:()=>MOTIF.rays()+`<circle cx="100" cy="128" r="74" fill="none" stroke="${W}" stroke-width="1.5" opacity=".35"/>`,
  moon:()=>`<path d="M150 34a30 30 0 1 0 0 56a24 24 0 1 1 0-56z" fill="${W}" opacity=".35"/>`+spark(46,46,6)+spark(62,74,3.5,.7)+spark(160,108,4,.7)+`<path d="M0 230q50-20 100 0t100 0v70H0z" fill="${W}" opacity=".1"/>`,
  star:()=>spark(100,52,26,.45)+spark(44,70,7)+spark(158,80,8)+spark(56,196,5,.6)+spark(150,204,6,.6)+spark(30,140,4,.6)+spark(172,150,4,.6),
  mount:()=>`<path d="M-10 236L52 150L92 198L132 134L212 236Z" fill="${W}" opacity=".16"/><path d="M-10 236L70 176L120 220L170 168L212 236Z" fill="${W}" opacity=".12"/>`+spark(150,52,5)+spark(48,64,3.5,.7),
  pillar:()=>`<rect x="20" y="44" width="22" height="196" rx="3" fill="${W}" opacity=".18"/><rect x="158" y="44" width="22" height="196" rx="3" fill="${W}" opacity=".18"/><rect x="14" y="38" width="34" height="10" rx="2" fill="${W}" opacity=".25"/><rect x="152" y="38" width="34" height="10" rx="2" fill="${W}" opacity=".25"/>`,
  wheel:()=>`<circle cx="100" cy="128" r="80" fill="none" stroke="${W}" stroke-width="2" opacity=".3"/><circle cx="100" cy="128" r="66" fill="none" stroke="${W}" stroke-width="1" opacity=".3"/>`+Array.from({length:8},(_,k)=>{const a=k*Math.PI/4;return `<line x1="${100+Math.cos(a)*66}" y1="${128+Math.sin(a)*66}" x2="${100+Math.cos(a)*80}" y2="${128+Math.sin(a)*80}" stroke="${W}" stroke-width="3" opacity=".35"/>`;}).join(""),
  heart:()=>[[40,60,1],[160,70,.8],[34,190,.7],[166,200,.9],[100,40,.6]].map(([x,y,s])=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 6C-6-4-18 0-12 10L0 20L12 10C18 0 6-4 0 6Z" fill="${W}" opacity=".3"/>`).join(""),
  bolt:()=>`<path d="M118 26L84 108H108L76 200L136 96H110L132 26Z" fill="${W}" opacity=".22"/>`+spark(40,60,4,.6)+spark(162,170,5,.6),
  flame:()=>`<path d="M30 236C20 200 50 190 40 160C62 180 70 206 60 236Z" fill="${W}" opacity=".18"/><path d="M140 236C130 196 168 186 158 150C184 176 184 210 172 236Z" fill="${W}" opacity=".18"/><path d="M84 236C80 214 100 206 96 186C114 204 118 222 112 236Z" fill="${W}" opacity=".14"/>`,
  wave:()=>[200,214,228].map((y,k)=>`<path d="M-10 ${y}q27-12 55 0t55 0t55 0t55 0" fill="none" stroke="${W}" stroke-width="${3-k*.6}" opacity="${.32-k*.07}"/>`).join("")+spark(40,54,5)+spark(160,62,4,.7),
  leaf:()=>[[26,40,30],[174,40,150],[26,214,-30],[174,214,210]].map(([x,y,r])=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0C14-14 34-10 40 0C34 10 14 14 0 0Z" fill="${W}" opacity=".24"/>`).join(""),
  road:()=>`<path d="M84 236L98 150H102L116 236Z" fill="${W}" opacity=".22"/><path d="M-10 236C40 196 70 176 100 150C130 176 160 196 210 236Z" fill="${W}" opacity=".1"/>`+spark(150,54,6)+spark(52,70,4,.7)
};
function cardSVG(i,rev,uid){
  const c=CARDS[i], m=MORE[i], [g1,g2]=m.g, id="g"+uid;
  return `<svg class="tc-svg${rev?" rev":""}" viewBox="0 0 200 300" role="img" aria-label="${esc(c.name)} 카드${rev?" 역방향":""}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${g1}"/><stop offset="1" stop-color="${g2}"/></linearGradient>
      <radialGradient id="${id}r" cx=".5" cy=".43" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <rect width="200" height="300" rx="16" fill="url(#${id})"/>
    <rect width="200" height="300" rx="16" fill="url(#${id}r)"/>
    ${(MOTIF[m.m]||MOTIF.star)()}
    <rect x="8" y="8" width="184" height="284" rx="11" fill="none" stroke="${W}" stroke-width="1.6" opacity=".75"/>
    <rect x="13" y="13" width="174" height="274" rx="8" fill="none" stroke="${W}" stroke-width=".8" opacity=".4"/>
    <text x="100" y="34" text-anchor="middle" font-family="Noto Serif KR,serif" font-weight="900" font-size="15" fill="${W}" letter-spacing="2">${ROMAN(c.n)}</text>
    <circle cx="100" cy="128" r="50" fill="${W}" opacity=".16"/><circle cx="100" cy="128" r="50" fill="none" stroke="${W}" stroke-width="1.4" opacity=".55"/>
    <text x="100" y="150" text-anchor="middle" font-size="62">${c.ic}</text>
    <rect x="24" y="236" width="152" height="42" rx="10" fill="${W}" opacity=".94"/>
    <text x="100" y="257" text-anchor="middle" font-family="Pretendard Variable,Pretendard,sans-serif" font-weight="800" font-size="${c.name.length>6?14:17}" fill="#1C2438">${esc(c.name)}</text>
    <text x="100" y="271" text-anchor="middle" font-family="Pretendard Variable,Pretendard,sans-serif" font-weight="600" font-size="8.5" fill="${g2}" letter-spacing="1">${esc(c.en.toUpperCase())}</text>
  </svg>`;
}

// ---------- 사주 한 줄 ----------
const GOD_LINE={비견:"내 편이 되어 줄 사람이 가까이 있는 날이에요",겁재:"경쟁심이 올라오니 말과 지갑을 아끼면 좋은 날이에요",식신:"여유와 즐거움이 따라오는 날이에요",상관:"말이 날카로워지기 쉬우니 한 번 다듬고 말하면 좋은 날이에요",
  편재:"뜻밖의 기회가 오가는 날이에요",정재:"성실하게 한 만큼 보상받는 날이에요",편관:"부담이 커져도 버티면 한 뼘 자라는 날이에요",정관:"약속과 신뢰가 힘이 되는 날이에요",편인:"직감과 아이디어가 번뜩이는 날이에요",정인:"도움과 배움이 들어오는 날이에요"};
function sajuLine(p){
  const di=((jdn(p.y,p.m,p.d)+49)%60+60)%60, my=di%10;
  const t=kstNow(), ti=((jdn(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate())+49)%60+60)%60;
  const god=tenGod(my,ti%10);
  return `<div class="tr-saju"><b>사주로 보면</b> 오늘 ${STEM_KR[ti%10]}${BR_KR[ti%12]}일은 ${esc(STEM_KR[my])}${esc(STEM_EL[my])} 일간인 ${esc(p.name)}님에게 <b>${god}</b>의 날, ${GOD_LINE[god]}. <a href="./">내 사주 전체 보기 →</a></div>`;
}

// ---------- 입력 (이름·생년월일 필수, 이 기기에만 기억) ----------
// 19960726처럼 8자리를 넣으면 바로 월·일 칸으로 나눔
$("#ty").addEventListener("input",()=>{ const v=$("#ty").value.trim(); if(/^\d{8}$/.test(v)){ $("#ty").value=v.slice(0,4); $("#tm").value=+v.slice(4,6); $("#td").value=+v.slice(6,8); $("#td").focus(); } });
$("#tm").addEventListener("input",()=>{ const v=$("#tm").value; if(v.length>=2||+v>1) $("#td").focus(); });
function readPerson(){
  const name=$("#tname").value.trim().replace(/\s+/g,"");
  let y=$("#ty").value.trim(), m=+$("#tm").value, d=+$("#td").value;
  if(/^\d{8}$/.test(y)){ m=+y.slice(4,6); d=+y.slice(6,8); y=y.slice(0,4); }
  y=+y;
  if(!name) return "이름을 입력해 주세요.";
  if(!(y>=1900&&y<=2030&&m>=1&&m<=12&&d>=1&&d<=new Date(y,m,0).getDate())) return "생년월일을 확인해 주세요. (예: 2005 3 14)";
  return {name,y,m,d};
}
{ try{ const p=JSON.parse(ls.get("tarotMe")||"null"); if(p){ $("#tname").value=p.name; $("#ty").value=p.y; $("#tm").value=p.m; $("#td").value=p.d; } }catch(e){} }

// ---------- 흐름 ----------
let topic="today", picks=[], cur=null;
const topicOf=()=>document.querySelector("input[name=topic]:checked").value;
const syncTopic=()=>{ topic=topicOf(); $("#tq").textContent=TOPICS[topic].q; $("#tcount").textContent=TOPICS[topic].count; };
document.querySelectorAll("input[name=topic]").forEach(r=>r.onchange=syncTopic); syncTopic();

$("#tgo").onclick=async()=>{
  const p=readPerson(); $("#terr").textContent="";
  if(typeof p==="string"){ $("#terr").textContent=p; return; }
  ls.set("tarotMe",JSON.stringify(p));
  syncTopic();
  const who=`${p.name}|${p.y}-${p.m}-${p.d}`, date=periodOf(topic);
  const key=`tarot2:${date}:${topic}:${who}`;
  cur={p,date,key,deck:deck(`${who}|${date}|${topic}`),need:TOPICS[topic].count,who:await whoOf(p)};
  cur.cards=cur.deck.slice(0,cur.need);   // 어느 자리를 골랐든 덱 맨 위부터 → 어느 기기에서도 같은 결과
  $("#tgo").disabled=true;
  const had=await server("tarot_check",{who:cur.who,topic});   // 다른 기기에서 이미 뽑았으면 그 카드
  $("#tgo").disabled=false;
  if(had&&had.length===cur.need){ cur.cards=toCards(had); show(true); return; }
  if(ls.get(key)){ show(true); return; }
  picks=[]; spread();
};

function spread(){
  const box=$("#tarot"); box.hidden=false;
  box.innerHTML=`<div class="wrap">
    <h2 class="tr-h">${TOPICS[topic].ic} ${esc(cur.p.name)}님, ${esc(TOPICS[topic].q)}</h2>
    ${TOPICS[topic].week?`<p class="tr-range">📅 ${weekRange()}</p>`:""}
    <p class="tr-guide" id="tguide">마음속으로 질문을 떠올리고, 끌리는 카드 <b id="tleft">${cur.need}</b>장을 골라 주세요.${cur.need===1?' <span class="tr-tip">(오늘의 카드는 딱 1장!)</span>':''}</p>
    <div class="tr-spread" role="group" aria-label="뒤집힌 카드 22장">
      ${cur.deck.map((x,k)=>`<button type="button" class="tc-back" data-k="${k}" aria-label="${k+1}번째 카드"></button>`).join("")}
    </div></div>`;
  box.querySelectorAll(".tc-back").forEach(btn=>btn.onclick=()=>{
    const k=+btn.dataset.k; if(picks.includes(k)||picks.length>=cur.need) return;
    picks.push(k); btn.classList.add("picked"); btn.setAttribute("aria-pressed","true");
    $("#tleft").textContent=cur.need-picks.length;
    if(picks.length===cur.need){
      ls.set(cur.key,JSON.stringify(picks)); track("visit",{page:"tarot·뽑기·"+topic,new_today:false});
      const p=cur.p, t0=Date.now();
      box.querySelector(".tr-spread").classList.add("done");
      $("#tguide").innerHTML=`<b>${cur.need===1?"이 카드로 할게요!":"세 장을 다 골랐어요!"}</b> 카드를 뒤집는 중…`;
      server("tarot_draw",{who:cur.who,topic,name:p.name,birth_y:String(p.y),birth_m:String(p.m),birth_d:String(p.d),
        cards:cur.cards.map(x=>[x.i,x.rev?1:0]),device:matchMedia("(max-width:767px)").matches?"mobile":"pc",src:(document.referrer?new URL(document.referrer).hostname:"direct").slice(0,30)})
        .then(r=>{ if(r&&r.length===cur.need) cur.cards=toCards(r); setTimeout(()=>show(false),Math.max(0,1300-(Date.now()-t0))); });
    }
  });
  box.scrollIntoView({behavior:"smooth",block:"start"});
}

function show(again){
  const box=$("#tarot"); box.hidden=false;
  const T=TOPICS[topic], nm=esc(cur.p.name||""), shared=!!cur.shared;
  const who=nm?`<span class="pv-name">${nm}님, </span>`:"";
  const drawn=cur.cards;
  const items=drawn.map((x,i)=>{const c=CARDS[x.i], m=MORE[x.i], r=x.rev?1:0;
    return `<article class="tr-item" style="--d:${i*0.25}s">
      ${T.count>1?`<p class="tr-pos">${i+1}. ${POS[i]}</p>`:""}
      <div class="tr-card-art"><span class="tc-wrap${x.rev?" rev":""}">${cardSVG(x.i,x.rev,`${topic}${i}`)}</span>${x.rev?'<span class="tc-rev">역방향 · 거꾸로 나온 카드</span>':""}</div>
      <div class="tr-body">
        <h3 class="tr-name">${esc(c.name)} <span>${esc(c.en)}</span></h3>
        <p class="tr-kw">${esc(c.kw[r])}</p>
        <p class="tr-text">${esc(c[topic][r])}</p>
        <div class="tr-detail"><b>카드 이야기</b><p>${esc(m.d[r])}</p></div>
        <div class="tr-detail"><b>이렇게 해 보세요</b><p>${esc(wk(m.a[r],T.week))}</p></div>
        ${T.count===1?`<p class="tr-luck">🍀 오늘의 행운 색 <b>${esc(m.lc)}</b> · 행운의 물건 <b>${esc(m.li)}</b></p>`:""}
      </div></article>`;}).join("");
  let story="";
  if(T.count>1){
    const [a,b,c]=drawn, C=x=>CARDS[x.i], K=x=>C(x).kw[x.rev?1:0].split(" · ")[0];
    const up=drawn.filter(x=>!x.rev).length;
    const tone=up===3?"세 장 모두 정방향이에요. 흐름이 순하게 풀려 가는 시기예요.":up===2?"대체로 좋은 흐름이에요. 한 군데만 신경 쓰면 잘 풀려요.":up===1?"조금 막히는 부분이 있지만, 방향을 잡으면 충분히 바꿀 수 있어요.":"지금은 잠시 숨을 고를 때예요. 서두르지 않는 게 가장 좋은 선택이에요.";
    story=`<div class="tr-sum"><b>세 장 이어 읽기</b>
      <p>${nm?`<span class="pv-name">${nm}님의 </span>`:""}${esc(T.label)} 흐름은 <b>'${esc(C(a).name)}'</b>의 <b>${esc(K(a))}</b>에서 시작해, 지금은 <b>'${esc(C(b).name)}'</b>처럼 <b>${esc(K(b))}</b>의 시기를 지나고 있어요. 앞으로는 <b>'${esc(C(c).name)}'</b>이 보여 주듯 <b>${esc(K(c))}</b> 쪽으로 흘러가요.</p>
      <p>${tone}</p>
      <p class="tr-key">🔑 앞으로의 열쇠 · ${esc(wk(MORE[c.i].a[c.rev?1:0],true))}</p></div>`;
  }
  box.innerHTML=`<div class="wrap">
    ${shared?`<p class="tr-again">🔮 ${nm?`<b>${nm}</b>님이`:"친구가"} 뽑은 타로 카드예요. 나도 같은 질문으로 뽑아 볼까요?</p>`:""}
    ${again&&!shared?`<p class="tr-again">${T.week?`🔒 ${esc(T.label)}는 이번 주에 이미 뽑았어요(다른 기기에서 뽑았어도 같아요). 같은 질문은 한 주에 한 번! 다음 주 월요일(${nextMon()})에 새 카드가 열려요.`:"🔒 오늘의 카드는 이미 뽑았어요(다른 기기에서 뽑았어도 같아요). 타로는 같은 질문을 하루에 한 번만 묻는 거래요. 내일 다시 뽑을 수 있어요."}</p>`:""}
    <div class="tr-cap" id="trCap">
    <h2 class="tr-h">${T.ic} ${who}${esc(T.q)}</h2>
    <p class="tr-range">📅 ${T.week?rangeOf(cur.date):dayOf(cur.date)}</p>
    <div class="tr-row n${T.count}">${items}</div>
    ${story}
    </div>
    ${shared?`<div class="tr-next"><a class="btn" href="tarot.html" id="tmine">🃏 나도 타로 뽑아 보기</a></div>`:`${sajuLine(cur.p)}${shareCardHTML("trShare","",{priv:true})}`}
    ${shared?"":`<p class="tr-same">✦ 같은 이름·생년월일이면 ${T.week?"이번 주엔":"오늘은"} 어느 기기에서 뽑아도 같은 카드가 나와요.${T.week?` 다음 카드는 월요일(${nextMon()})에 열려요.`:""}</p>`}
    ${shared?"":`<div class="tr-next">
      <p class="small">다른 카드도 지금 바로 뽑을 수 있어요.</p>
      <div class="tr-topics">${Object.entries(TOPICS).filter(([k])=>k!==topic).map(([k,t])=>`<button type="button" class="btn line" data-t="${k}">${t.ic} ${esc(t.label)} 뽑기</button>`).join("")}</div>
      <button type="button" class="btn line" id="tshare">🔗 타로 페이지 보내기</button><p class="small" id="tmsg"></p>
    </div>`}
    <p class="tr-note">타로는 재미와 마음 정리를 위한 참고용이에요. 결과가 앞날을 정하지 않아요.</p>
  </div>`;
  box.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{ document.querySelector(`input[name=topic][value=${b.dataset.t}]`).checked=true; $("#tgo").click(); });
  if(shared){ $("#tmine").onclick=e=>{ e.preventDefault(); history.replaceState(null,"",location.pathname); box.hidden=true; const r=document.querySelector(`input[name=topic][value=${topic}]`); if(r){ r.checked=true; syncTopic(); } document.querySelector(".tr-card").scrollIntoView({behavior:"smooth"}); }; box.scrollIntoView({block:"start"}); return; }
  wireTarotShare(T);
  $("#tshare").onclick=async()=>{
    const url=location.origin+location.pathname, text="타로 뽑아 봐 🔮 오늘의 카드 + 이번 주 연애·일·재물";
    try{ if(navigator.share){ await navigator.share({title:"내팔내본 타로",text,url}); } else { await navigator.clipboard.writeText(text+" "+url); $("#tmsg").textContent="링크를 복사했어요!"; } track("share",{page:"tarot·share"}); }catch(e){}
  };
  box.scrollIntoView({behavior:"smooth",block:"start"});
}

// ---------- 결과 공유 (2026-10-28): 링크(#r=뽑은 카드 그대로) · 이미지 · 인스타 스토리 ----------
// 링크엔 질문·날짜·카드만 담김(생년월일 없음). '이름 가리기'(기본 켬)면 이름도 빠짐 → 받은 사람은 같은 카드를 그대로 봄
const b64=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64=b=>new TextDecoder().decode(Uint8Array.from(atob(b.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)));
function wireTarotShare(T){
  const priv={hide:true,note:()=>priv.hide?"링크·이미지에 이름이 빠져요. 생년월일은 담기지 않아요.":"링크·이미지에 이름이 담겨요. 생년월일은 담기지 않아요."};
  const code=()=>b64(JSON.stringify([topic,cur.date,cur.cards.map(x=>x.i*2+(x.rev?1:0)),priv.hide?"":cur.p.name]));
  const url=()=>location.origin+location.pathname+"#r="+code();
  const cap=$("#trCap");
  const storyEl=()=>{
    const box=document.createElement("div"); box.className="story-card tr-story"+(priv.hide?" pv-off":"");
    const nm=esc(cur.p.name), one=T.count===1;
    const cards=cur.cards.map((x,i)=>{ const c=CARDS[x.i], r=x.rev?1:0;
      return `<div class="ts-c">${one?"":`<p class="ts-pos">${POS[i]}</p>`}<div class="ts-art${x.rev?" rev":""}">${cardSVG(x.i,x.rev,"st"+i)}</div><b>${esc(c.name)}${x.rev?" <em>역</em>":""}</b><span>${esc(c.kw[r].split(" · ").slice(0,2).join(" · "))}</span></div>`; }).join("");
    const c0=cur.cards[0], line=one?esc(CARDS[c0.i][topic][c0.rev?1:0]):esc(cap.querySelector(".tr-sum p:nth-of-type(2)")?.textContent||"");
    box.className="story-card v2 ts tr-story"+(priv.hide?" pv-off":"");   // 2026-11-13 같은 디자인(v2)
    box.innerHTML=`<div class="st-head"><span class="st-logo">내팔<b>내본</b></span><span class="st-tag">타로 카드</span></div>
      <div class="st-body">
        <p class="st-who">📅 ${T.week?rangeOf(cur.date):dayOf(cur.date)}</p>
        <h2 class="st-h">${T.ic} <span class="pv-name">${nm}님의 </span>${esc(T.label)}</h2>
        <div class="ts-row n${T.count}">${cards}</div>
        <div class="st-box"><p class="st-cap">🔮 카드가 전하는 말</p><p class="ts-line">${line}</p></div>
      </div>
      <div class="st-foot"><p class="st-ask">태그하고 올리면 스토리에서 소개해 드려요 💕</p><span class="st-ig">@naepalnaebon_official</span><p class="st-url">나도 타로 뽑기 · naepalnaebon.vercel.app/tarot.html</p></div>`;
    document.body.appendChild(box); return box;
  };
  wireShareCard($("#trShare"),{url,storyEl,priv,imageEl:cap,ogImage:location.origin+"/og-tarot.png",
    get title(){ return `${!priv.hide&&cur.p.name?cur.p.name+"님의 ":""}타로 · ${T.label}`; },
    get kakaoDesc(){ return cur.cards.map(x=>CARDS[x.i].name+(x.rev?"(역)":"")).join(" · ")+" — 나도 타로 뽑아 보기"; },
    get fileName(){ return "tarot_"+topic; },onShare:m=>track("share",{page:"tarot·"+m})});
}
// 받은 링크(#r=…)로 들어오면 그 카드를 그대로 보여 줌
{ const m=location.hash.match(/^#r=([\w-]+)/);
  if(m){ try{ const [t,d,cs,n]=JSON.parse(unb64(m[1]));
    if(TOPICS[t]&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Array.isArray(cs)&&cs.length===TOPICS[t].count&&cs.every(v=>Number.isInteger(v)&&v>=0&&v<CARDS.length*2)){
      topic=t; cur={p:{name:String(n||"").slice(0,20)},date:d,cards:cs.map(v=>({i:v>>1,rev:!!(v&1)})),shared:true};
      track("visit",{page:"tarot·받은링크·"+t,new_today:false}); show(false);
    } }catch(e){} } }

// 첫 화면 소개 상자 오른쪽 장식: 별·태양·달 카드 부채꼴 (PC만 보임)
{const h=document.getElementById("heroCards"); if(h) h.innerHTML=[18,19,17].map((i,k)=>`<span class="hc hc${k}">${cardSVG(i,false,"hero"+k)}</span>`).join("");}
