// ===== 최근 본 결과 (2026-11-04): 이 기기(브라우저 localStorage)에만 저장, 서버로 보내지 않음 =====
// 사주·궁합을 볼 때마다 입력값을 남겨 두고, 첫 화면에서 '다시 보기'로 바로 열거나 지울 수 있게.
// 결과는 입력값으로 언제든 똑같이 다시 계산되므로 입력값만 저장한다.
import {esc} from "./util.js";
import {encodeShare} from "./person.js";

const KEY="naepal_hist", MAX=12;
const read=()=>{ try{ const a=JSON.parse(localStorage.getItem(KEY)||"[]"); return Array.isArray(a)?a:[]; }catch(e){ return []; } };
const write=a=>{ try{ localStorage.setItem(KEY,JSON.stringify(a.slice(0,MAX))); }catch(e){} };
const sig=r=>[r.g,r.c,r.lp,r.y,r.m,r.d,r.t,r.p].join("|");
const idOf=e=>e.k==="saju"?"s:"+sig(e.s)+"|"+(e.s.n||""):"g:"+sig(e.a)+"|"+(e.a.n||"")+"/"+sig(e.b)+"|"+(e.b.n||"")+"/"+e.r;

// 기록 남기기 (같은 입력이면 맨 앞으로 올림)
export function saveSaju(raw){ add({k:"saju",s:{...raw}}); }
export function saveGunghap(a,b,rel,dating){ add({k:"gh",a:{...a},b:{...b},r:rel||"lover",c:dating||0}); }
function add(e){
  e.ts=Date.now(); const id=idOf(e);
  write([e,...read().filter(x=>idOf(x)!==id)]);
}
// 가장 최근에 넣은 '내 정보'(사주 기록, 없으면 궁합 첫 번째 사람)
export function lastMe(){
  const h=read(); const s=h.find(x=>x.k==="saju"); if(s) return s.s;
  const g=h.find(x=>x.k==="gh"); return g?g.a:null;
}

const who=r=>`${r.n?esc(r.n):"이름 없음"} <span>${r.c==="l"?"음력 ":""}${r.y}.${r.m}.${r.d}${r.g==="F"?" 여":r.g==="M"?" 남":""}</span>`;
const REL={lover:"연인",friend:"친구",work:"직장 동료",family:"가족"};
function urlOf(e){
  if(e.k==="saju") return "./#"+encodeShare({s:e.s});
  return "gunghap.html#"+encodeShare({a:e.a,b:e.b})+"&r="+e.r+(e.c?"&c="+e.c:"");
}
const ago=ts=>{ const d=Math.floor((Date.now()-ts)/864e5); return d<=0?"오늘":d===1?"어제":d<7?d+"일 전":d<30?Math.floor(d/7)+"주 전":Math.floor(d/30)+"달 전"; };

// 첫 화면 '최근 본 결과' 상자. el 안에 그림 (기록이 없으면 숨김)
export function renderHistory(el){
  if(!el) return;
  const h=read();
  if(!h.length){ el.hidden=true; el.innerHTML=""; return; }
  el.hidden=false;
  const item=(e,i)=>`<li${i>=3?' class="hs-more" hidden':""}>
    <a class="hs-open" href="${urlOf(e)}" data-i="${i}">
      <span class="hs-k ${e.k}">${e.k==="saju"?"🔮 사주":"💞 궁합"}</span>
      <span class="hs-who">${e.k==="saju"?who(e.s):`${who(e.a)} <i>×</i> ${who(e.b)} <em>${REL[e.r]||""}</em>`}</span>
      <span class="hs-ago">${ago(e.ts)}</span></a>
    <button type="button" class="hs-del" data-i="${i}" aria-label="이 기록 지우기">×</button></li>`;
  el.innerHTML=`<div class="hs-head"><b>🕘 최근 본 결과</b><span class="small">이 기기에만 저장돼요</span></div>
    <ul class="hs-list">${h.map(item).join("")}</ul>
    <div class="hs-foot">${h.length>3?`<button type="button" class="hs-btn" data-act="more">더 보기 (${h.length-3})</button>`:""}<button type="button" class="hs-btn" data-act="clear">기록 모두 지우기</button></div>`;
  el.querySelectorAll(".hs-del").forEach(b=>b.onclick=()=>{ const a=read(); a.splice(+b.dataset.i,1); write(a); renderHistory(el); });
  el.querySelector('[data-act="more"]')?.addEventListener("click",ev=>{ el.querySelectorAll(".hs-more").forEach(x=>x.hidden=false); ev.currentTarget.remove(); });
  el.querySelector('[data-act="clear"]').onclick=()=>{ if(confirm("이 기기에 저장된 최근 본 결과를 모두 지울까요?")){ try{ localStorage.removeItem(KEY); }catch(e){} renderHistory(el); } };
  // 같은 페이지 안에서 주소 # 만 바뀌면 새로 그려지지 않으므로 다시 불러옴
  el.querySelectorAll(".hs-open").forEach(a=>a.onclick=ev=>{
    const u=new URL(a.getAttribute("href"),location.href);
    if(u.pathname===location.pathname){ ev.preventDefault(); location.hash=u.hash; location.reload(); }
  });
}
