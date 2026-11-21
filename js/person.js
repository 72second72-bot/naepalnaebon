// ===== 한 사람의 입력 폼: 사주 보기·궁합 보기에서 함께 쓴다 =====
import {lunarToSolar, monthlyRange, computeChart, STEMS, BRANCHES, STEM_KR, BR_KR, STEM_EL, EL_HANJA, ANIMALS} from "./engine.js";
import {statsOn} from "./stats.js";

export const PLACES=[["126.98","서울"],["126.70","인천"],["127.01","경기"],["127.73","강원 영서"],["128.90","강원 영동"],["127.38","대전·세종"],
 ["127.49","충북"],["126.67","충남"],["127.15","전북"],["126.85","광주"],["126.46","전남"],["128.60","대구"],["128.73","경북 내륙"],
 ["129.37","경북 동해안"],["129.08","부산"],["129.31","울산"],["128.68","경남"],["126.53","제주"],["135.00","해외·잘 모름"]];

// px: 같은 화면에 폼이 여러 개일 때 라디오 이름이 겹치지 않게 붙이는 접두어
// consent: 통계용 이름·생년월일시 제공 동의 체크박스를 보일지 (본인이 입력하는 첫 번째 폼에만)
// 입력란 정리 (2026-11-21 민수님 '정보 입력란이 아직 난잡'): 8자리 안내는 이름표 줄 오른쪽 대신 생년월일 아래 미리 보기 칸에서 먼저 보여 주고(날짜를 넣으면 띠·일간 미리 보기로 바뀜),
// '시간을 몰라요'는 이름표 줄의 작은 체크 대신 시·분 옆 같은 높이의 '시간 모름' 버튼으로
const PEEK_HINT='<span class="ph-ic" aria-hidden="true">💡</span><span>20050314처럼 8자리로 한 번에 써도 돼요</span>';
export function personFormHTML(px,{consent=false}={}){
  const opt=PLACES.map(([v,n])=>`<option value="${v}">${n}</option>`).join("");
  return `
  <div class="grid">
    <div class="field f-pair"><label class="t" for="${px}name">이름</label><input type="text" id="${px}name" data-f="name" placeholder="예: 김하늘" maxlength="20" autocomplete="off"></div>
    <div class="field f-pair"><span class="t">성별</span>
      <div class="seg" role="radiogroup" aria-label="성별">
        <label><input type="radio" name="${px}g" value="M"><span>남성</span></label>
        <label><input type="radio" name="${px}g" value="F"><span>여성</span></label>
      </div></div>
    <div class="field full f-date"><div class="t-row"><span class="t">생년월일</span>
        <div class="seg seg-sm" role="radiogroup" aria-label="양력 음력">
          <label><input type="radio" name="${px}cal" value="solar" checked><span>양력</span></label>
          <label><input type="radio" name="${px}cal" value="lunar"><span>음력</span></label>
        </div>
        <label class="check mini" data-f="leapWrap" hidden><input type="checkbox" data-f="leap"> 윤달</label></div>
      <div class="row3 units">
        <label class="unit"><input type="number" data-f="y" placeholder="2005" inputmode="numeric" aria-label="태어난 해"><em>년</em></label>
        <label class="unit"><input type="number" data-f="m" placeholder="3" inputmode="numeric" aria-label="태어난 월"><em>월</em></label>
        <label class="unit"><input type="number" data-f="d" placeholder="14" inputmode="numeric" aria-label="태어난 일"><em>일</em></label>
      </div>
      <p class="peek peek-hint" data-f="peek" aria-live="polite">${PEEK_HINT}</p></div>
    <div class="field f-time"><label class="t" for="${px}hh">태어난 시간</label>
      <div class="time-row"><select id="${px}hh" data-f="hh" aria-label="시"></select><select data-f="mi" aria-label="분"></select>
        <label class="unk-tog"><input type="checkbox" data-f="unk"><span>시간 모름</span></label></div></div>
    <div class="field f-place"><label class="t" for="${px}place">태어난 곳</label>
      <select id="${px}place" data-f="place">${opt}</select></div>
    ${consent&&statsOn()?`<div class="field full f-consent"><label class="check consent"><input type="checkbox" data-f="consent"> <span>(선택) 이름을 그대로 저장하는 데 동의해요. 안 하면 김*늘처럼 가려서 저장돼요. <a href="privacy.html#consent" target="_blank">자세히</a></span></label></div>`:""}
  </div>`;
}

const F=(root,k)=>root.querySelector(`[data-f="${k}"]`);
const radio=(root,k)=>root.querySelector(`input[type=radio][name$="${k}"]:checked`);

export function initPerson(root,onEnter){
  const hs=F(root,"hh"), ms=F(root,"mi");
  hs.innerHTML=Array.from({length:24},(_,i)=>`<option value="${i}">${String(i).padStart(2,"0")}시</option>`).join("");
  ms.innerHTML=Array.from({length:60},(_,i)=>`<option value="${i}">${String(i).padStart(2,"0")}분</option>`).join("");
  hs.value="12";
  F(root,"y").addEventListener("input",()=>{ // 8자리(19960726)를 넣으면 년·월·일로 나눠 채움
    const v=F(root,"y").value.replace(/\D/g,"");
    if(v.length===8){ F(root,"y").value=v.slice(0,4); F(root,"m").value=String(+v.slice(4,6)); F(root,"d").value=String(+v.slice(6,8)); }
  });
  F(root,"unk").onchange=()=>{hs.disabled=ms.disabled=F(root,"unk").checked;};
  root.querySelectorAll('input[name$="cal"]').forEach(r=>r.onchange=()=>{F(root,"leapWrap").hidden=radio(root,"cal").value!=="lunar";});
  ["y","m","d","leap"].forEach(k=>F(root,k).addEventListener("input",()=>updatePeek(root)));
  root.querySelectorAll('input[name$="cal"]').forEach(r=>r.addEventListener("change",()=>updatePeek(root)));
  floatGo();
  if(onEnter) root.querySelectorAll("input").forEach(i=>i.addEventListener("keydown",e=>{if(e.key==="Enter")onEnter();}));
}

// 입력값 읽기 → {f} 또는 {error}
export function readPerson(root){
  const y=+F(root,"y").value, m=+F(root,"m").value, d=+F(root,"d").value;
  if(!y||y<1900||y>2100) return {error:"태어난 해를 1900~2100 사이로 입력해 주세요."};
  if(!m||m<1||m>12) return {error:"태어난 월을 1~12 사이로 입력해 주세요."};
  if(!d||d<1||d>31) return {error:"태어난 일을 1~31 사이로 입력해 주세요."};
  const gender=radio(root,"g")?.value;
  if(!gender) return {error:"성별을 선택해 주세요."};
  const calType=radio(root,"cal").value, leap=F(root,"leap").checked;
  const unknownTime=F(root,"unk").checked;
  const hh=+F(root,"hh").value, mi=+F(root,"mi").value;
  let solar={y,m,d}, lunarStr="";
  if(calType==="lunar"){
    const s=lunarToSolar(y,m,d,leap);
    if(!s) return {error:`음력 ${y}년 ${leap?"윤":""}${m}월 ${d}일을 찾지 못했어요. 날짜나 윤달 여부를 확인해 주세요.`};
    solar=s; lunarStr=`${y}.${leap?"윤":""}${m}.${d}`;
  } else if(new Date(Date.UTC(y,m-1,d)).getUTCMonth()!==m-1) return {error:"존재하지 않는 날짜예요. 다시 확인해 주세요."};
  const name=F(root,"name").value.trim().slice(0,20);
  const place=F(root,"place").value;
  const raw={n:name,g:gender,c:calType==="lunar"?"l":"s",lp:leap?1:0,y,m,d,t:unknownTime?"":String(hh).padStart(2,"0")+String(mi).padStart(2,"0"),p:place};
  const consent=!!F(root,"consent")?.checked;
  return {f:{name,gender,calType,lunarStr,solarDate:solar,hh,mi,unknownTime,lon:+place,raw,consent}};
}
export const chartInput=f=>({y:f.solarDate.y,m:f.solarDate.m,d:f.solarDate.d,hh:f.hh,mi:f.mi,unknownTime:f.unknownTime,lon:f.lon,gender:f.gender,useDst:null});

// 공유 링크에서 받은 값으로 폼 채우기
export function fillPerson(root,r){
  F(root,"name").value=r.n||"";
  const set=(k,v)=>{const el=root.querySelector(`input[type=radio][name$="${k}"][value="${v}"]`); if(el) el.checked=true;};
  set("g",r.g); set("cal",r.c==="l"?"lunar":"solar");
  F(root,"leapWrap").hidden=r.c!=="l"; F(root,"leap").checked=r.lp==1;
  F(root,"y").value=r.y; F(root,"m").value=r.m; F(root,"d").value=r.d;
  const unk=!r.t; F(root,"unk").checked=unk; F(root,"hh").disabled=F(root,"mi").disabled=unk;
  if(!unk){F(root,"hh").value=String(+r.t.slice(0,2)); F(root,"mi").value=String(+r.t.slice(2,4));}
  if(PLACES.some(([v])=>v===r.p)) F(root,"place").value=r.p;
  updatePeek(root);
}

// 휴대폰: 생년월일을 넣기 시작했는데 '사주 보기'(#go) 버튼이 아직 화면 아래에 있으면 아래에 떠 있는 버튼을 보여 줌 (누르면 진짜 버튼을 누름)
function floatGo(){
  const go=document.getElementById("go");
  if(!go||document.querySelector(".go-float")) return;
  const b=document.createElement("button"); b.type="button"; b.className="go-float"; b.textContent=go.textContent.trim(); b.setAttribute("aria-hidden","true"); b.tabIndex=-1;
  b.onclick=()=>{ go.scrollIntoView({block:"center",behavior:"smooth"}); go.click(); };
  document.body.appendChild(b);
  const upd=()=>{
    const started=[...document.querySelectorAll('[data-f="y"]')].some(i=>i.value);
    const r=go.getBoundingClientRect(), res=document.getElementById("result");
    const shown=res&&!res.hidden&&res.children.length>0;   // 결과가 나오면 아예 숨김
    const loading=document.querySelector(".loading.on");   // 분석 중 화면 위로 떠 있던 문제(2026-11-13)
    const show=started&&!shown&&!loading&&r.top>innerHeight-10&&go.offsetParent!==null;
    b.classList.toggle("show",show);
  };
  addEventListener("scroll",upd,{passive:true}); addEventListener("resize",upd); document.addEventListener("input",upd); upd();
  go.addEventListener("click",()=>b.classList.remove("show"));   // 누르면 바로 숨김 (결과가 그려지는 동안 떠 있던 문제)
  const res=document.getElementById("result"); if(res) new MutationObserver(upd).observe(res,{attributes:true,attributeFilter:["hidden"],childList:true});
  new MutationObserver(upd).observe(document.body,{childList:true,subtree:false,attributes:true,attributeFilter:["style"]});   // 분석 중 화면이 열리고 닫힐 때
}

// 생년월일을 넣자마자 띠·태어난 날의 기운 미리 보기 (2026-11-08 운영자 승인: 입력이 재밌게 + 날짜 잘못 넣었는지 바로 확인)
const ANI_SLUG=["rat","ox","tiger","rabbit","dragon","snake","horse","goat","monkey","rooster","dog","pig"];
export function updatePeek(root){
  const el=F(root,"peek"); if(!el) return;
  const y=+F(root,"y").value, m=+F(root,"m").value, d=+F(root,"d").value;
  const lunar=radio(root,"cal")?.value==="lunar", leap=F(root,"leap")?.checked;
  let sol=null;
  if(y>=1900&&y<=2100&&m>=1&&m<=12&&d>=1&&d<=31){
    if(lunar) sol=lunarToSolar(y,m,d,leap);
    else if(new Date(Date.UTC(y,m-1,d)).getUTCMonth()===m-1) sol={y,m,d};
  }
  if(!sol){ el.className="peek peek-hint"; el.innerHTML=PEEK_HINT; el.hidden=false; return; }   // 날짜를 다 넣기 전엔 8자리 안내
  try{
    const c=computeChart({y:sol.y,m:sol.m,d:sol.d,hh:12,mi:0,unknownTime:true,lon:127,gender:"M",useDst:null});
    const yp=c.yearP, ds=c.dayP.s, ani=ANIMALS[yp.b], e=STEM_EL[ds];
    const ipchun=c.sajuYear!==sol.y?` <small>(입춘 전이라 ${c.sajuYear}년 띠)</small>`:"";
    const solTxt=lunar?` <small>· 양력 ${sol.y}.${sol.m}.${sol.d}</small>`:"";
    el.innerHTML=`<img src="img/ddi/${ANI_SLUG[yp.b]}.png" alt="" width="34" height="34"><span><b>${STEM_KR[yp.s]}${BR_KR[yp.b]}생 ${ani}띠</b>${ipchun}${solTxt}<br>태어난 날의 기운 <b class="el-${e}">${STEM_KR[ds]}${e}(${STEMS[ds]}${EL_HANJA[e]})</b></span>`;
    el.className="peek"; el.hidden=false;
  }catch(err){ el.className="peek peek-hint"; el.innerHTML=PEEK_HINT; el.hidden=false; }
}

// ===== 공유 링크: 주소의 # 뒤에 담는다 (# 뒷부분은 서버로 전송되지 않음) =====
// 형식: #s=코드 (궁합은 #a=코드&b=코드). 코드는 입력값을 영문·숫자로만 바꾼 것이라 메신저가 링크를 끊지 않는다.
const KEYS=["n","g","c","lp","y","m","d","t","p"];
const toB64=str=>btoa(String.fromCharCode(...new TextEncoder().encode(str))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const fromB64=b=>new TextDecoder().decode(Uint8Array.from(atob(b.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)));
export function encodeShare(people){ // people: {s:raw} 또는 {a:raw, b:raw}
  return Object.entries(people).map(([k,r])=>k+"="+toB64(JSON.stringify(KEYS.map(x=>r[x]??"")))).join("&");
}
export function decodeShare(hash,px="s"){
  const q=new URLSearchParams(hash.replace(/^#/,""));
  const code=q.get(px);
  if(code){
    try{ const arr=JSON.parse(fromB64(code)); const r={}; KEYS.forEach((k,i)=>r[k]=String(arr[i]??"")); return r.y?r:null; }catch(e){ return null; }
  }
  // 예전 형식(#y=1996&m=7…, 궁합은 #ay=…)도 계속 열리게
  const old=px==="s"?"":px;
  if(!q.get(old+"y")) return null;
  const r={}; KEYS.forEach(k=>r[k]=q.get(old+k)??""); return r;
}

// 공유 버튼 동작: 휴대폰은 공유 창, PC는 링크 복사
export async function shareLink(url,title,msgEl){
  if(navigator.share){
    try{ await navigator.share({title,url}); return; }catch(e){ if(e&&e.name==="AbortError") return; }
  }
  try{ await navigator.clipboard.writeText(url); msgEl.textContent="링크를 복사했어요. 카카오톡이나 문자에 붙여 넣어 보내세요."; }
  catch(e){ window.prompt("아래 링크를 복사해 주세요.",url); }
}

// 지난 n개월: 표에서 흐리게 보여주는 용도 (풀이·추천에는 쓰지 않음)
export function pastMonths(n=3){
  const now=new Date(), kst=new Date(now.getTime()+9*3600000);
  const thisY=kst.getUTCFullYear(), cur=thisY*12+kst.getUTCMonth()+1;
  const start=new Date(now.getTime()-(n*31+20)*86400000);
  return monthlyRange(start,thisY).filter(mo=>{const k=mo.calYear*12+mo.calMonth; return k>=cur-n&&k<cur;}).map(mo=>({...mo,past:true}));
}

// 분석 기간: 올해 남은 달(이번 달 포함) ~ 내년 12월. 달 이름은 월운이 시작하는 양력 달 기준
export function periodMonths(){
  const now=new Date(), kst=new Date(now.getTime()+9*3600000);
  const thisY=kst.getUTCFullYear(), from=thisY*12+kst.getUTCMonth()+1, to=(thisY+1)*12+12;
  return monthlyRange(now,thisY+1).filter(mo=>{const k=mo.calYear*12+mo.calMonth; return k>=from&&k<=to;});
}
