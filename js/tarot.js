// ===== 타로 (2026-10-15) =====
// 같은 사람이 같은 날 같은 질문으로 다시 뽑으면 같은 결과가 나오게:
//  섞는 순서 = (생년월일 또는 이 기기 번호) + 한국 날짜 + 질문 → 정해진 계산(서버 저장 없음)
//  한 번 뽑으면 고른 자리를 이 기기에 기억 → "오늘 이 질문은 이미 뽑았어요"로 같은 결과를 다시 보여 줌
import {$, esc} from "./util.js";
import {CARDS, TOPICS, POS} from "./tarot_cards.js";
import {jdn, tenGod, STEMS, STEM_KR, STEM_EL, BRANCHES, BR_KR} from "./engine.js";
import {initTheme} from "./theme.js";
import {track, trackVisit} from "./stats.js";

initTheme();
trackVisit("tarot");

// ---------- 저장 도우미 (사생활 모드 등에서 막혀도 동작하게) ----------
const ls={get:k=>{try{return localStorage.getItem(k);}catch(e){return null;}},set:(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}}};
const kstNow=()=>new Date(Date.now()+9*36e5);
const kstDate=()=>kstNow().toISOString().slice(0,10);
function deviceId(){ let id=ls.get("tarotId"); if(!id){ id=Math.random().toString(36).slice(2,10); ls.set("tarotId",id); } return id; }

// ---------- 정해진 섞기 ----------
function hash(s){ let h=1779033703^s.length; for(let i=0;i<s.length;i++){ h=Math.imul(h^s.charCodeAt(i),3432918353); h=h<<13|h>>>19; } return ()=>{ h=Math.imul(h^h>>>16,2246822507); h=Math.imul(h^h>>>13,3266489909); return (h^=h>>>16)>>>0; }; }
function rng(seed){ let a=hash(seed)(); return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function deck(seed){
  const r=rng(seed), d=CARDS.map((c,i)=>({i,rev:false}));
  for(let k=d.length-1;k>0;k--){ const j=Math.floor(r()*(k+1)); [d[k],d[j]]=[d[j],d[k]]; }
  d.forEach(x=>x.rev=r()<0.32);   // 역방향은 약 3장 중 1장
  return d;
}

// ---------- 그림 ----------
const ROMAN=n=>n===0?"0":["","I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX","XXI"][n];
function cardFace(c,rev,big=false){
  return `<div class="tc-face${big?" big":""}${rev?" rev":""}">
    <span class="tc-num">${ROMAN(c.n)}</span>
    <span class="tc-art" aria-hidden="true">${c.ic}</span>
    <span class="tc-name">${esc(c.name)}</span><span class="tc-en">${esc(c.en)}</span>
    ${rev?'<span class="tc-rev">역방향</span>':""}
  </div>`;
}

// ---------- 사주 한 줄 (생년월일을 넣었을 때만) ----------
const GOD_LINE={비견:"내 편이 되어 줄 사람이 가까이 있는 날이에요",겁재:"경쟁심이 올라오니 말과 지갑을 아끼면 좋은 날이에요",식신:"여유와 즐거움이 따라오는 날이에요",상관:"말이 날카로워지기 쉬우니 한 번 다듬고 말하면 좋은 날이에요",
  편재:"뜻밖의 기회가 오가는 날이에요",정재:"성실하게 한 만큼 보상받는 날이에요",편관:"부담이 커져도 버티면 한 뼘 자라는 날이에요",정관:"약속과 신뢰가 힘이 되는 날이에요",편인:"직감과 아이디어가 번뜩이는 날이에요",정인:"도움과 배움이 들어오는 날이에요"};
function sajuLine(b){
  if(!b) return "";
  const di=((jdn(b.y,b.m,b.d)+49)%60+60)%60, my=di%10;
  const t=kstNow(), ti=((jdn(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate())+49)%60+60)%60;
  const god=tenGod(my,ti%10);
  return `<div class="tr-saju"><b>사주로 보면</b> 오늘 ${STEM_KR[ti%10]}${BR_KR[ti%12]}일은 ${esc(STEM_KR[my])}${esc(STEM_EL[my])} 일간인 당신에게 <b>${god}</b>의 날, ${GOD_LINE[god]}. <a href="./">내 사주 전체 보기 →</a></div>`;
}

// ---------- 생년월일 (선택, 이 기기에만 기억) ----------
function readBirth(){
  let y=$("#ty").value.trim(), m=$("#tm").value.trim(), d=$("#td").value.trim();
  if(/^\d{8}$/.test(y)){ m=y.slice(4,6); d=y.slice(6,8); y=y.slice(0,4); $("#ty").value=y; $("#tm").value=+m; $("#td").value=+d; }
  if(!y&&!m&&!d) return null;
  y=+y; m=+m; d=+d;
  const ok=y>=1900&&y<=2030&&m>=1&&m<=12&&d>=1&&d<=new Date(y,m,0).getDate();
  return ok?{y,m,d}:"bad";
}
{ const b=ls.get("tarotBirth"); if(b){ const [y,m,d]=b.split("-"); $("#ty").value=y; $("#tm").value=+m; $("#td").value=+d; } }

// ---------- 흐름 ----------
let topic="today", picks=[], cur=null;
const topicOf=()=>document.querySelector("input[name=topic]:checked").value;
const syncTopic=()=>{ topic=topicOf(); $("#tq").textContent=TOPICS[topic].q; $("#tcount").textContent=TOPICS[topic].count; };
document.querySelectorAll("input[name=topic]").forEach(r=>r.onchange=syncTopic); syncTopic();

$("#tgo").onclick=()=>{
  const b=readBirth(); $("#terr").textContent="";
  if(b==="bad"){ $("#terr").textContent="생년월일을 다시 확인해 주세요. 비워 두셔도 돼요."; return; }
  if(b) ls.set("tarotBirth",`${b.y}-${b.m}-${b.d}`);
  syncTopic();
  const who=b?`${b.y}-${b.m}-${b.d}`:"dev-"+deviceId(), date=kstDate();
  const key=`tarot:${date}:${topic}:${who}`;
  cur={b,who,date,key,deck:deck(`${who}|${date}|${topic}`),need:TOPICS[topic].count};
  const saved=ls.get(key);
  if(saved){ picks=JSON.parse(saved); show(true); return; }
  picks=[]; spread();
};

function spread(){
  const box=$("#tarot");
  box.hidden=false;
  box.innerHTML=`<div class="wrap">
    <h2 class="tr-h">${TOPICS[topic].ic} ${esc(TOPICS[topic].q)}</h2>
    <p class="tr-guide">마음속으로 질문을 떠올리고, 끌리는 카드 <b id="tleft">${cur.need}</b>장을 골라 주세요.</p>
    <div class="tr-spread" role="group" aria-label="뒤집힌 카드 22장">
      ${cur.deck.map((x,k)=>`<button type="button" class="tc-back" data-k="${k}" aria-label="${k+1}번째 카드"><span aria-hidden="true">✦</span></button>`).join("")}
    </div></div>`;
  box.querySelectorAll(".tc-back").forEach(btn=>btn.onclick=()=>{
    const k=+btn.dataset.k; if(picks.includes(k)||picks.length>=cur.need) return;
    picks.push(k); btn.classList.add("picked"); btn.setAttribute("aria-pressed","true");
    $("#tleft").textContent=cur.need-picks.length;
    if(picks.length===cur.need){ ls.set(cur.key,JSON.stringify(picks)); track("visit",{page:"tarot·뽑기·"+topic,new_today:false}); setTimeout(()=>show(false),550); }
  });
  box.scrollIntoView({behavior:"smooth",block:"start"});
}

function show(again){
  const box=$("#tarot"); box.hidden=false;
  const drawn=picks.map(k=>cur.deck[k]), T=TOPICS[topic];
  const cardsHTML=drawn.map((x,i)=>{const c=CARDS[x.i];
    return `<div class="tr-item" style="--d:${i*0.25}s">
      ${T.count>1?`<p class="tr-pos">${POS[i]}</p>`:""}
      <div class="tr-flip">${cardFace(c,x.rev,T.count===1)}</div>
      <p class="tr-kw">${esc(c.kw[x.rev?1:0])}</p>
      <p class="tr-text">${esc(c[topic][x.rev?1:0])}</p></div>`;}).join("");
  let summary="";
  if(T.count>1){
    const up=drawn.filter(x=>!x.rev).length, last=CARDS[drawn[2].i];
    const tone=up===3?"세 장 모두 정방향이에요. 흐름이 순하게 풀려 가는 시기예요.":up===2?"대체로 좋은 흐름이에요. 한 군데만 신경 쓰면 잘 풀려요.":up===1?"조금 막히는 부분이 있지만, 방향을 잡으면 충분히 바꿀 수 있어요.":"지금은 잠시 숨을 고를 때예요. 서두르지 않는 게 가장 좋은 선택이에요.";
    summary=`<div class="tr-sum"><b>한 줄 정리</b> ${tone} 앞으로의 열쇠는 <b>'${esc(last.name)}'</b> — ${esc(last.kw[drawn[2].rev?1:0])}.</div>`;
  }
  box.innerHTML=`<div class="wrap">
    ${again?`<p class="tr-again">🔒 오늘 이 질문은 이미 뽑았어요. 타로는 같은 질문을 하루에 한 번만 묻는 거래요. 내일 다시 뽑을 수 있어요.</p>`:""}
    <h2 class="tr-h">${T.ic} ${esc(T.q)}</h2>
    <div class="tr-row n${T.count}">${cardsHTML}</div>
    ${summary}
    ${sajuLine(cur.b)}
    <div class="tr-next">
      <p class="small">다른 질문은 지금 바로 뽑을 수 있어요.</p>
      <div class="tr-topics">${Object.entries(TOPICS).filter(([k])=>k!==topic).map(([k,t])=>`<button type="button" class="btn line" data-t="${k}">${t.ic} ${esc(t.label)} 뽑기</button>`).join("")}</div>
      <button type="button" class="btn" id="tshare">친구에게 타로 보내기</button><p class="small" id="tmsg"></p>
    </div>
    <p class="tr-note">타로는 재미와 마음 정리를 위한 참고용이에요. 결과가 앞날을 정하지 않아요.</p>
  </div>`;
  box.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{ document.querySelector(`input[name=topic][value=${b.dataset.t}]`).checked=true; topicOf(); $("#tgo").click(); });
  $("#tshare").onclick=async()=>{
    const url=location.origin+location.pathname, text="오늘 타로 한 장 뽑아 봐 🔮 같은 질문은 하루 한 번만!";
    try{ if(navigator.share){ await navigator.share({title:"내팔내본 타로",text,url}); } else { await navigator.clipboard.writeText(text+" "+url); $("#tmsg").textContent="링크를 복사했어요!"; } track("share",{page:"tarot·share"}); }catch(e){}
  };
  box.scrollIntoView({behavior:"smooth",block:"start"});
}
