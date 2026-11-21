// ===== MBTI × 사주 (mbti.html, 2026-11-11 운영자 승인: MBTI 석사과정과 연결) =====
// 생년월일 + MBTI → 태어난 날의 천간(일간)과 MBTI 비교(js/mbti_saju.js, MBTI 석사과정 saju.html과 같은 파일) + 사주 캐릭터(시간 모름으로 계산)
// 공유 링크 #m=코드 [이름, 년, 월, 일, 양음, 윤달, 유형, 성별]. 통계는 visit 'mbti·실행·유형·일간'만(생년월일은 서버로 안 보냄)
import {$, esc} from "./util.js";
import {computeChart, analyze, lunarToSolar} from "./engine.js";
import {initTheme} from "./theme.js";
import {shareCardHTML, wireShareCard, scrollToResult} from "./share.js";
import {showLoading} from "./loading.js";
import {track, trackVisit, personInfo} from "./stats.js";
import {lastMe} from "./history.js";
import {encodeShare} from "./person.js";
import {CHARS} from "./character_data.js";
import {charKey} from "./character.js";
import {STEMS, TYPES, NOUN, EL_HANJA, mix, encode, decode, SITES} from "./mbti_saju.js";

const EL_IMG={목:"wood",화:"fire",토:"earth",금:"metal",수:"water"};
const MB_SITE="https://mbti-ms-course.vercel.app";
let pick="", busy=false;

// ---------- 입력 ----------
$("#mxTypes").innerHTML=TYPES.map(t=>`<button type="button" class="mx-t" data-t="${t}"><b>${t}</b><small>${NOUN[t]}</small></button>`).join("");
const setType=t=>{ pick=t; document.querySelectorAll(".mx-t").forEach(b=>b.classList.toggle("on",b.dataset.t===t)); };
document.querySelectorAll(".mx-t").forEach(b=>b.onclick=()=>setType(b.dataset.t));
const seg=(name,v)=>{ const r=document.querySelector(`input[name=${name}][value="${v}"]`); if(r) r.checked=true; };
const val=name=>(document.querySelector(`input[name=${name}]:checked`)||{}).value;
const syncLeap=()=>{ $("#mxLeapW").hidden=val("mxCal")!=="l"; };
document.querySelectorAll("input[name=mxCal]").forEach(r=>r.onchange=syncLeap);

function read(){
  const n=$("#mxName").value.trim().slice(0,10), digits=$("#mxBirth").value.replace(/\D/g,"");
  if(digits.length!==8) return {err:"생년월일을 20050314처럼 8자리로 넣어 주세요."};
  const y=+digits.slice(0,4), m=+digits.slice(4,6), d=+digits.slice(6,8);
  if(y<1900||y>2100||m<1||m>12||d<1||d>31) return {err:"생년월일을 다시 확인해 주세요."};
  if(!pick) return {err:"MBTI 유형을 골라 주세요. 모르면 아래 링크에서 검사해 볼 수 있어요."};
  const c=val("mxCal")||"s", lp=c==="l"&&$("#mxLeap").checked?1:0, g=val("mxGen")||"F";
  let sol={y,m,d};
  if(c==="l"){ sol=lunarToSolar(y,m,d,!!lp); if(!sol) return {err:"음력 날짜를 양력으로 바꾸지 못했어요. 날짜(윤달 여부)를 확인하거나 양력으로 넣어 주세요."}; }
  else { const t=new Date(Date.UTC(y,m-1,d)); if(t.getUTCMonth()!==m-1) return {err:"없는 날짜예요. 다시 확인해 주세요."}; }
  return {v:[n,y,m,d,c,lp,pick,g],sol};
}

// ---------- 결과 ----------
// 싱크로율 풀이 (2026-11-21 민수님 '왜 지금 점수가 나왔는지 마우스 올리거나 누르면'): 글자마다 무게(뚜렷 2점·약함 1점·자유 칸 0점) → 같은 글자 점수 ÷ 전체 점수
const DOTS=["","●","●●"];
function whyHTML(R){
  const s=R.stem, tot=R.axes.reduce((a,x)=>a+x.w,0), got=R.axes.reduce((a,x)=>a+(x.st==="same"?x.w:0),0), free=R.axes.some(a=>a.st==="free");
  const rows=R.axes.map(a=>a.st==="free"
    ?`<li class="free"><span>${a.name}</span><em>· / ${a.mbti}</em><i>자유 칸</i><b>–</b></li>`
    :`<li class="${a.st}"><span>${a.name}</span><em>${a.saju} / ${a.mbti}</em><i><u>${DOTS[a.w]}</u>${a.w}점</i><b>${a.st==="same"?"+"+a.w:"0"}</b></li>`).join("");
  return `<div class="mx-why" id="mxWhy" role="tooltip"><p class="mx-wt">왜 ${R.pct}%일까?</p>
    <p class="mx-wd">${s.kr}(${s.h}${EL_HANJA[s.el]})의 기운은 글자마다 무게가 달라요. 뚜렷한 성향은 <b>2점</b>, 약한 성향은 <b>1점</b>이에요.${free?" 어느 쪽도 괜찮은 자유 칸은 점수에 넣지 않아요.":""} 사주와 MBTI가 같은 글자의 점수만 더해요.</p>
    <ul class="mx-wl"><li class="hd"><span>글자</span><em>사주 / MBTI</em><i>무게</i><b>점수</b></li>${rows}</ul>
    <p class="mx-wf">같은 글자 <b>${got}점</b> ÷ 전체 <b>${tot}점</b> = <b>${R.pct}%</b></p></div>`;
}
function wireWhy(root){
  const w=root.querySelector(".mx-qw"), b=w?.querySelector(".mx-q"); if(!b) return;
  const set=on=>{ w.classList.toggle("open",on); b.setAttribute("aria-expanded",on?"true":"false"); };
  b.onclick=e=>{ e.stopPropagation(); set(!w.classList.contains("open")); };
  document.addEventListener("click",e=>{ if(!w.contains(e.target)) set(false); });
  document.addEventListener("keydown",e=>{ if(e.key==="Escape") set(false); });
}
const tile=s=>`<span class="mx-stem el-${EL_IMG[s.el]}"><img src="img/el/${EL_IMG[s.el]}.png" alt="" width="34" height="34"><b>${s.h}</b><small>${s.kr}</small></span>`;
function resultHTML(R,ch,name){
  const s=R.stem, c=CHARS[ch], nm=name?esc(name)+"님":"나";
  const ax=R.axes.map(a=>`<li class="mx-ax ${a.st}"><span class="mx-axn">${a.name}</span><b class="mx-s">${a.saju||"·"}</b><i>${a.st==="same"?"같음":a.st==="diff"?"다름":"자유"}</i><b class="mx-m">${a.mbti}</b></li>`).join("");
  return `<section class="r-hero"><div class="wrap"><div class="top-card mx-top" id="mxCap">
    <p class="mx-kick"><span class="pv-name">${nm}</span>의 MBTI × 사주</p>
    <div class="mx-pair">${tile(s)}<span class="mx-x">×</span><span class="mx-type"><b>${R.type}</b><small>${R.tempName}</small></span></div>
    <h2 class="mx-name">${esc(R.name)}</h2>
    <p class="mx-one">타고난 <b>${s.img}(${s.h}${EL_HANJA[s.el]})</b>의 기운에 <b>${R.type}</b>의 방식으로 살고 있어요.</p>
    <div class="mx-sync"><span class="mx-lab">운명 싱크로율<span class="mx-qw"><button type="button" class="mx-q" aria-expanded="false" aria-controls="mxWhy">왜 ${R.pct}%?</button>${whyHTML(R)}</span></span><b>${R.pct}<small>%</small></b><div class="mx-bar"><i style="width:${R.pct}%"></i></div><p><b>${R.level}</b></p></div>
    <div class="mx-grid">
      <div class="mx-box"><h3>네 글자 비교 <small>사주 기운 · 내 MBTI</small></h3><ul class="mx-axes">${ax}</ul>
        <p class="small mx-note">사주로 본 기운은 <b>${R.sajuType.replace(/\?/g,"·")}</b> 쪽이에요.${R.sajuType.includes("?")?" (·은 어느 쪽도 괜찮은 자유 칸)":""}</p></div>
      <div class="mx-box"><h3>🤝 ${R.same.length?"둘이 같은 말을 하는 곳":"두 기운이 만나는 곳"}</h3><p class="mx-mt">${esc(R.mixTitle)}</p><p>${esc(R.mixText)}</p>
        ${R.same.length?`<ul class="mx-same">${R.same.map(x=>`<li>✓ ${esc(x)}</li>`).join("")}</ul>`:""}</div>
    </div></div></div></section>
  <section><div class="wrap"><h2>🎭 숨은 모습</h2>
    ${R.hidden.length?R.hidden.map(h=>`<p class="mx-hid">${esc(h)}</p>`).join(""):`<p class="mx-hid">사주와 MBTI가 네 글자 모두 같은 쪽을 가리켜요. 숨은 모습 없이 겉과 속이 같은, 보기 드문 '그대로형'이에요.</p>`}
    <p class="small">${esc(R.levelText)}</p></div></section>
  <section><div class="wrap"><h2>💌 ${nm}에게 한마디</h2><p class="mx-tip">${esc(R.tip)}</p></div></section>
  <section class="mx-char"><div class="wrap"><h2>내 사주 캐릭터</h2><a class="mx-ch" href="character.html"><span class="mx-chi">${c.ic}</span><span><b>${esc(c.name)}</b><small>${esc(c.one)}</small></span></a>
    <p class="small">MBTI가 '지금 내가 쓰는 방식'이라면, 사주 캐릭터는 '타고난 바탕'이에요. 태어난 시간을 넣으면 더 정확한 사주를 볼 수 있어요.</p></div></section>
  <section class="mx-next"><div class="wrap"><h2>더 보기</h2><div class="mx-btns">
    <a class="btn" id="mxFull" href="./">🔮 내 사주 전체 보기</a>
    <a class="btn line" href="${MB_SITE}/types/${R.type}.html" target="_blank" rel="noopener">🎓 ${R.type} 연구 자료 (MBTI 석사과정)</a>
    <a class="btn line" href="${MB_SITE}/test.html" target="_blank" rel="noopener">📝 MBTI 다시 검사해 보기</a></div></div></section>
  <section><div class="wrap" id="mxShareWrap"></div></section>`;
}

async function run(fromLink=false){
  if(busy) return; const r=read(); $("#mxErr").textContent=r.err||""; if(r.err) return;
  busy=true; $("#mxGo").disabled=true;
  const [n,y,m,d,c,lp,t,g]=r.v, ch=computeChart({y:r.sol.y,m:r.sol.m,d:r.sol.d,hh:12,mi:0,unknownTime:true,lon:126.98,gender:g,useDst:null});
  const R=mix(ch.dayP.s,t), key=charKey(ch,analyze(ch));
  // 실행 기록 (2026-11-21 민수님 '관리자 실행 기록에서 MBTI × 사주도 보이게'): 방문 기록(new_today=false)에 사주 실행과 같은 사람 정보를 담고 place='MBTI×사주'로 표시
  //   → 관리자 '실행 기록'의 'MBTI × 사주'에 나옴. 이름은 가려서(동의 칸이 없어서), 태어난 시간·곳은 넣지 않으니 모름·서울로 계산
  if(!fromLink) track("visit",{page:`mbti·실행·${t}·${STEMS[R.si].h}`,new_today:false,
    ...personInfo({name:n,gender:g,solarDate:r.sol,unknownTime:true,raw:{c,y,m,d,t:"",p:"126.98"}},ch,analyze(ch),false,[]),place:"MBTI×사주"});
  await showLoading(fromLink?1800:3500,["태어난 날의 기운을 찾는 중",`${t}의 네 글자를 펼치는 중`,"두 결과를 겹쳐 보는 중"]);
  const res=$("#result"); res.innerHTML=resultHTML(R,key,n); res.hidden=false; wireWhy(res);
  $("#mxFull").href="./#"+encodeShare({s:{n,g,c,lp,y,m,d,t:"",p:"126.98"}});
  const url=location.origin+location.pathname+"#m="+encode([n,y,m,d,c,lp,t,g]);
  history.replaceState(null,"","#m="+encode([n,y,m,d,c,lp,t,g]));
  $("#mxShareWrap").innerHTML=shareCardHTML("mxShare","친구에게 보내면 친구도 자기 MBTI × 사주를 볼 수 있어요.");
  // 인스타 스토리 카드 v2 (2026-11-13): 결과 첫 카드에서 조합 머리·이름·싱크로율·네 글자 비교·같은 말 하는 곳 제목
  const storyEl=()=>{
    const top=$("#mxCap"), q=sel=>top?.querySelector(sel), cl=sel=>q(sel)?.outerHTML||"";
    const box=document.createElement("div"); box.className="story-card v2 ms";
    box.innerHTML=`<div class="st-head"><span class="st-logo">내팔<b>내본</b></span><span class="st-tag">MBTI × 사주 카드</span></div>
      <div class="st-body">
        <p class="st-who">${q(".mx-kick")?.innerHTML||""}</p>
        ${cl(".mx-pair")}
        <h2 class="st-h">${esc(R.name)}</h2>
        ${cl(".mx-one")}
        <div class="st-box">${cl(".mx-sync")}</div>
        <div class="st-box"><p class="st-cap">네 글자 비교 <small>사주 기운 · 내 MBTI</small></p>${cl(".mx-axes")}<p class="st-mt">🤝 ${esc(R.mixTitle)}</p></div>
      </div>
      <div class="st-foot"><p class="st-ask">태그하고 올리면 스토리에서 소개해 드려요 💕</p><span class="st-ig">@naepalnaebon_official</span><p class="st-url">나도 해 보기 · naepalnaebon.vercel.app/mbti.html</p></div>`;
    document.body.appendChild(box); return box;
  };
  wireShareCard($("#mxShare"),{url,storyEl,title:`${R.type} × ${R.stem.kr} = ${R.name}`,kakaoDesc:`운명 싱크로율 ${R.pct}% · ${R.mixTitle}`,ogImage:location.origin+"/og-mbti.png",imageEl:$("#mxCap"),fileName:"mbti_saju",onShare:k=>track("share",{page:"mbti·"+k})});
  busy=false; $("#mxGo").disabled=false; scrollToResult(res);
}
$("#mxGo").onclick=()=>run();
$("#mxBirth").addEventListener("keydown",e=>{ if(e.key==="Enter") run(); });
initTheme(); trackVisit("mbti");

// 받은 링크(#m=…)면 채우고 바로 결과, 아니면 지난번 내 정보·주소의 ?t=유형
const h=location.hash.match(/m=([\w-]+)/), q=new URLSearchParams(location.search).get("t");
const fill=([n,y,m,d,c,lp,t,g])=>{ $("#mxName").value=n||""; $("#mxBirth").value=`${y}${String(m).padStart(2,"0")}${String(d).padStart(2,"0")}`; seg("mxCal",c||"s"); $("#mxLeap").checked=!!+lp; seg("mxGen",g||"F"); if(TYPES.includes(t)) setType(t); syncLeap(); };
const v=h&&decode(h[1]);
if(Array.isArray(v)&&v.length>=7){ fill(v); run(true); }
else { const me=lastMe(); if(me&&me.y) fill([me.n,me.y,me.m,me.d,me.c,me.lp,"",me.g]); if(q&&TYPES.includes(q.toUpperCase())) setType(q.toUpperCase()); }
