// ===== 우리 모임 케미 지도 (group.html, 2026-11-06 운영자 승인: 우리 모임 궁합) =====
// 3~8명의 이름(별명)·생년월일로 두 사람씩 궁합(궁합 보기와 같은 공식, 관계=친구·시간 모름·서울)을 모두 계산해
// 모임 점수 · 케미 지도(점수표) · 찰떡 콤비/티격태격 콤비 · 한 사람씩 모임 속 역할 · 모임에 부족한 기운을 보여 준다.
// 공유 링크 #g=코드(이름·성별·양음력·생년월일 목록).
// 관리자 '실행 기록'(2026-12-01 민수님 '우리 모임도 세부 정보'): 요약 한 줄(page 'group·실행·N명', score=평균 점수, referrer='기록번호·모임 이름')
//   + 사람마다 한 줄(page 'gm·i/N', referrer=기록번호, 이름은 가리고 성별·생년월일·일주 등 personInfo). 공유 링크로 들어온 경우는 기록 안 함
import {$, esc} from "./util.js";
import {computeChart, analyze, lunarToSolar, STEM_EL, ELS, EL_HANJA, ANIMALS, gzKr} from "./engine.js";
import {compute, elementBars} from "./gunghap.js";
import {initTheme} from "./theme.js";
import {shareCardHTML, wireShareCard, scrollToResult} from "./share.js";
import {showLoading} from "./loading.js";
import {track, trackVisit, personInfo} from "./stats.js";
import {lastMe} from "./history.js";
import {heartsHTML} from "./charts.js";
import {SCORE_BANDS} from "./gh_score.js";

const MAX=8, MIN=3;
// 일간(태어난 날의 천간)별 모임 속 역할
const ROLE=[
  ["🧭","모임장","어디 갈지, 언제 볼지 결국 정하는 사람. 이 사람이 빠지면 약속이 안 잡혀요."],
  ["🤝","연결고리","누구와도 금방 친해져 모임에 새 사람을 데려오는 인맥왕이에요."],
  ["🎉","분위기 메이커","등장만 해도 텐션이 올라가요. 단톡방이 조용하면 제일 먼저 말 거는 사람."],
  ["🕯️","고민 상담소","다들 힘들 때 슬쩍 개인톡 보내는 사람. 말없이 들어 주는 게 특기예요."],
  ["⛰️","든든한 맏이","무슨 일이 생겨도 '괜찮아, 내가 할게'. 모임이 흔들리지 않게 잡아 줘요."],
  ["🧾","살림꾼 총무","회비, 예약, 정산까지 꼼꼼히. 이 사람 덕분에 모임이 굴러가요."],
  ["⚡","직진 행동대장","'지금 갈래?' 한마디로 번개를 성사시키는 실행력 담당이에요."],
  ["💎","깐깐한 정리왕","사진 정리, 일정 공유, 맛집 리스트까지. 디테일은 이 사람 몫이에요."],
  ["🌊","아이디어 뱅크","엉뚱한 제안이 결국 제일 재밌는 추억이 돼요. 여행 기획 담당."],
  ["🔭","조용한 관찰자","말수는 적지만 다 보고 있어요. 한마디 툭 던지면 다들 빵 터지는 사람."]
];
const GROUP_TYPE={
  목:["🌳","아이디어가 자라는 숲 같은 모임","같이 있으면 새로운 계획이 계속 생겨요. 다만 벌여 놓은 계획을 끝까지 챙길 사람이 필요해요."],
  화:["🔥","모이면 텐션 폭발 모임","만나면 시간 가는 줄 몰라요. 신나는 만큼 가끔은 서로 서운한 마음도 챙겨 주세요."],
  토:["⛰️","언제 만나도 편한 고향 같은 모임","오래 봐도 질리지 않는 사이예요. 가끔은 새로운 데 가 보는 것도 좋아요."],
  금:["💎","할 땐 하는 실속파 모임","약속은 확실하고 정산은 깔끔해요. 말이 조금 직설적일 수 있으니 리액션을 아끼지 마세요."],
  수:["🌊","밤새 얘기하는 속 깊은 모임","한번 이야기를 시작하면 끝이 없어요. 생각만 하다 계획이 미뤄지기 쉬우니 날짜부터 박아 두세요."]
};
const MISSING={
  목:"새 일을 먼저 벌이는 사람이 없어요. 가끔은 누가 먼저 '우리 이거 해 볼까?' 하고 던져 보세요.",
  화:"리액션 담당이 비어 있어요. 단톡방에 이모티콘 하나라도 더 보내 주면 분위기가 확 살아요.",
  토:"중심을 잡아 줄 사람이 없어요. 정기 모임 날짜를 정해 두면 흩어지지 않아요.",
  금:"결정·정산 담당이 비어 있어요. 회비나 약속 정리는 한 사람에게 맡겨 두세요.",
  수:"속 얘기를 꺼내는 사람이 드물어요. 가끔은 진지한 이야기도 나눠 보세요."
};

// ---------- 입력 ----------
const rowsEl=$("#gRows");
function rowHTML(i,v={}){
  return `<div class="g-row" data-i="${i}">
    <span class="g-no">${i+1}</span>
    <input type="text" class="g-n" placeholder="이름·별명" maxlength="10" value="${esc(v.n||"")}" aria-label="${i+1}번째 사람 이름">
    <input type="number" class="g-y" placeholder="년(2005)" inputmode="numeric" value="${v.y||""}" aria-label="태어난 해">
    <input type="number" class="g-m" placeholder="월" inputmode="numeric" value="${v.m||""}" aria-label="태어난 달">
    <input type="number" class="g-d" placeholder="일" inputmode="numeric" value="${v.d||""}" aria-label="태어난 날">
    <select class="g-c" aria-label="양력·음력"><option value="s"${v.c!=="l"?" selected":""}>양력</option><option value="l"${v.c==="l"?" selected":""}>음력</option></select>
    <select class="g-g" aria-label="성별"><option value="M"${v.g!=="F"?" selected":""}>남</option><option value="F"${v.g==="F"?" selected":""}>여</option></select>
    <button type="button" class="g-x" aria-label="이 사람 빼기">×</button></div>`;
}
function draw(list){
  rowsEl.innerHTML=list.map((v,i)=>rowHTML(i,v)).join("");
  rowsEl.querySelectorAll(".g-x").forEach(b=>b.onclick=()=>{ const l=read(true); if(l.length<=MIN){ $("#gErr").textContent=`최소 ${MIN}명은 있어야 해요.`; return; } l.splice(+b.closest(".g-row").dataset.i,1); draw(l); });
  rowsEl.querySelectorAll(".g-y").forEach(inp=>inp.addEventListener("input",()=>{ const v=inp.value.trim(); if(/^\d{8}$/.test(v)){ const r=inp.closest(".g-row"); inp.value=v.slice(0,4); r.querySelector(".g-m").value=+v.slice(4,6); r.querySelector(".g-d").value=+v.slice(6,8); } }));
  $("#gAdd").hidden=list.length>=MAX;
}
function read(raw){
  return [...rowsEl.querySelectorAll(".g-row")].map(r=>({n:r.querySelector(".g-n").value.trim().slice(0,10),y:r.querySelector(".g-y").value.trim(),m:r.querySelector(".g-m").value.trim(),d:r.querySelector(".g-d").value.trim(),c:r.querySelector(".g-c").value,g:r.querySelector(".g-g").value}));
}
$("#gAdd").onclick=()=>{ const l=read(true); if(l.length<MAX){ l.push({}); draw(l); rowsEl.querySelector(".g-row:last-child .g-n").focus(); } };

// 입력값 → 궁합 계산용 사람 정보 (시간 모름·서울, 궁합 보기와 같은 형식)
function toPerson(v,i){
  const y=+v.y, m=+v.m, d=+v.d;
  if(!(y>=1900&&y<=2030&&m>=1&&m<=12&&d>=1&&d<=31)) return `${i+1}번째 분의 생년월일을 확인해 주세요.`;
  let sd={y,m,d};
  if(v.c==="l"){ const s=lunarToSolar(y,m,d,false); if(!s) return `${i+1}번째 분의 음력 날짜를 확인해 주세요.`; sd=s; }
  else if(d>new Date(y,m,0).getDate()) return `${i+1}번째 분의 생년월일을 확인해 주세요.`;
  const name=v.n||`${i+1}번`;
  return {name,gender:v.g==="F"?"F":"M",calType:v.c==="l"?"lunar":"solar",solarDate:sd,hh:12,mi:0,unknownTime:true,lon:126.98,
    raw:{n:v.n||"",g:v.g==="F"?"F":"M",c:v.c==="l"?"l":"s",lp:0,y,m,d,t:"",p:"126.98"}};
}

// ---------- 계산 ----------
function analyzeGroup(ps){
  const ch=ps.map(f=>computeChart({y:f.solarDate.y,m:f.solarDate.m,d:f.solarDate.d,hh:12,mi:0,unknownTime:true,lon:f.lon,gender:f.gender,useDst:null}));
  const an=ch.map(analyze);
  const n=ps.length, S=Array.from({length:n},()=>Array(n).fill(null)), pairs=[];
  for(let i=0;i<n;i++) for(let j=i+1;j<n;j++){ const r=compute(ps[i],ps[j],"friend"); S[i][j]=S[j][i]=r.base; pairs.push({i,j,s:r.base}); }
  pairs.sort((a,b)=>b.s-a.s);
  const avg=Math.round(pairs.reduce((t,p)=>t+p.s,0)/pairs.length);
  const tally={목:0,화:0,토:0,금:0,수:0}; ch.forEach(c=>tally[STEM_EL[c.dayP.s]]++);
  const top=ELS.slice().sort((a,b)=>tally[b]-tally[a])[0];
  const total={목:0,화:0,토:0,금:0,수:0}; an.forEach(a=>ELS.forEach(e=>total[e]+=a.count[e]||0));
  const miss=ELS.filter(e=>total[e]===0); const weak=miss.length?miss:[ELS.slice().sort((a,b)=>total[a]-total[b])[0]];
  const best=ps.map((_,i)=>{ let k=-1,b=-1; S[i].forEach((v,j)=>{ if(v!=null&&v>b){b=v;k=j;} }); return k; });
  return {ps,ch,S,pairs,avg,top,total,weak,best};
}

const EL_IMG2={목:"wood",화:"fire",토:"earth",금:"metal",수:"water"};
const band=s=>s>=90?5:s>=80?4:s>=70?3:s>=60?2:1;
function resultHTML(G,title){
  const {ps,ch,S,pairs,avg,top,total,weak,best}=G, n=ps.length, nm=i=>esc(ps[i].name);
  const [gic,gname,gdesc]=GROUP_TYPE[top];
  const hi=pairs[0], lo=pairs[pairs.length-1];
  const mine=ps.map((_,i)=>({i,v:Math.round(S[i].reduce((t,v)=>t+(v||0),0)/(n-1))})).sort((a,b)=>b.v-a.v);   // 사람별 평균 궁합 (2026-11-12)
  const pk=(i,j)=>(i===hi.i&&j===hi.j)||(i===hi.j&&j===hi.i)?" g-best":(i===lo.i&&j===lo.j)||(i===lo.j&&j===lo.i)?" g-worst":"";
  const head=`<tr><th></th>${ps.map((p,i)=>`<th scope="col" title="${nm(i)}">${n>=6&&ps[i].name.length>2?esc(ps[i].name.slice(0,2)):nm(i)}</th>`).join("")}</tr>`;
  const rows=ps.map((p,i)=>`<tr><th scope="row">${nm(i)}</th>${ps.map((q,j)=>i===j?`<td class="g-me">—</td>`:`<td class="g-b${band(S[i][j])}${pk(i,j)}">${S[i][j]}</td>`).join("")}</tr>`).join("");
  const roles=ps.map((p,i)=>{ const s=ch[i].dayP.s, [ic,rn,rd]=ROLE[s]; return `<li><span class="g-ric">${ic}</span><div><b>${nm(i)} · ${rn}</b><p>${rd}</p><p class="small">찰떡 짝꿍: <b>${nm(best[i])}</b> (${S[i][best[i]]}점) · ${esc(gzKr(ch[i].dayP))}일주 · ${ANIMALS[ch[i].yearP.b]}띠</p></div></li>`; }).join("");
  // 첫 화면 카드 (2026-11-11 운영자 '우리 모임 궁합도 궁합 첫 화면처럼'): 모임 유형 → 큰 점수·하트·평균 막대 → 콤비 카드·점수표 → 역할
  const GRADE=["","노력형 모임","맞춰 가는 모임","잘 맞는 모임","아주 잘 맞는 모임","환상의 케미 모임"];
  const avgAll=SCORE_BANDS.reduce((t,[b,sh])=>t+(b+5)*sh,0)/SCORE_BANDS.reduce((t,[,sh])=>t+sh,0), pos=v=>((Math.min(100,Math.max(50,v))-50)/50*100).toFixed(1);
  return `<section class="r-hero g-hero"><div class="wrap" id="gCap"><div class="top-card gh-top-card g-top-card">
      <div class="tc-char"><span class="ch-tile g-tile">${gic}</span><div class="tc-ch-tx"><p class="tc-k">👥 우리 모임 유형</p><p class="tc-name">${gname}</p><p class="tc-one">${gdesc}</p></div></div>
      <p class="who">${title?esc(title)+" · ":""}${n}명의 케미 지도</p>
      <h2 class="big">우리 모임은 ${GRADE[band(avg)]}이에요</h2>
      <div class="gh-scorebox gh-sv">
        <div class="sv-num"><b>${avg}</b><small>점</small><span class="sv-stamp">${n}명<b>평균</b></span></div>
        <div class="sv-hearts">${heartsHTML(band(avg))}</div>
        <div class="sv-track"><span class="sv-avg" style="left:${pos(avgAll)}%"><em>보통 ${Math.round(avgAll)}</em></span><span class="sv-pin" style="left:${pos(avg)}%"></span></div>
        <div class="sv-scale"><span>50</span><span>100</span></div>
      </div>
      <div class="tc-grid gh-grid">
        <div class="tc-box"><p class="tc-cap">모임 속 콤비</p>
          <div class="mf g-combo">
            <div class="mf-c mf-love hi"><span class="mf-ic">💞</span><b class="mf-t">찰떡 콤비</b><span class="g-pair">${nm(hi.i)} × ${nm(hi.j)}</span><span class="mf-v">${hi.s}<small>점</small></span></div>
            <div class="mf-c mf-work"><span class="mf-ic">⚡</span><b class="mf-t">티격태격 콤비</b><span class="g-pair">${nm(lo.i)} × ${nm(lo.j)}</span><span class="mf-v">${lo.s}<small>점</small></span></div>
          </div></div>
        <div class="tc-box"><p class="tc-cap">두 사람씩 궁합 점수</p><div class="g-table-wrap"><table class="g-table">${head}${rows}</table></div><p class="g-leg"><span><i class="g-b5"></i>90+</span><span><i class="g-b4"></i>80대</span><span><i class="g-b3"></i>70대</span><span><i class="g-b2"></i>60대</span><span><i class="g-b1"></i>~50대</span><span class="lg-r">💞 찰떡 · ⚡ 티격태격</span></p></div>
        <div class="tc-box"><p class="tc-cap">모임 속 역할</p><ol class="g-roles">${roles}</ol></div>
      </div>
    </div></div></section>
    <section><div class="wrap">
      <h2>📊 모임 그래프</h2>
      <div class="g-graphs">
        <div class="g-chem-card"><div class="gh-bt">💞 사람별 케미 지수 <small>다른 사람들과의 궁합 평균</small></div>
          ${mine.map((x,k)=>`<div class="gk-row${k===0?" top":""}"><span class="gk-n">${k===0?"👑":k+1}</span><b class="gk-nm">${nm(x.i)}</b><span class="gk-bar"><i style="width:${((Math.max(50,x.v)-50)/50*100).toFixed(1)}%"></i></span><b class="gk-v">${x.v}<small>점</small></b></div>`).join("")}
          <p class="small gk-note">👑 표시가 모임의 ‘케미 중심’이에요. 누구와도 두루 잘 맞아요.</p></div>
        ${elementBars({count:total},"🌈 모임 전체 오행",true)}
      </div>
      <h2>이 모임에 채우면 좋은 것</h2>
      ${weak.map(e=>`<div class="g-need"><img src="img/el/${EL_IMG2[e]}.png" alt="" width="40" height="40"><p><b>${e}(${EL_HANJA[e]}) 기운이 ${total[e]===0?"한 사람도 없어요":"가장 적어요"}.</b> ${MISSING[e]}</p></div>`).join("")}
      <p class="small">점수는 두 사람씩 '궁합 보기'(친구 사이, 태어난 시간 모름)와 같은 방법으로 계산했어요. 두 사람 궁합을 더 자세히 보려면 아래 버튼을 눌러 보세요.</p>
      <div class="ny-btns"><a class="btn line" href="gunghap.html">💞 두 사람 궁합 자세히 보기</a><a class="btn line" href="./">🔮 내 사주 보기</a></div>
      <div id="gShareWrap"></div>
    </div></section>`;
}

const b64=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64=b=>new TextDecoder().decode(Uint8Array.from(atob(b.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)));

// 관리자 실행 기록용 (위 머리말 참고). place='우리 모임'은 관리자가 get_records로 찾는 글자라 personInfo 뒤에 둠
function logGroup(ps,G,title){
  const id=Math.random().toString(36).slice(2,8), n=ps.length;
  track("visit",{page:`group·실행·${n}명`,new_today:false,place:"우리 모임",score:G.avg,referrer:(id+"·"+(title||"")).slice(0,80)});
  ps.forEach((p,i)=>{ try{
    track("visit",{page:`gm·${i+1}/${n}`,new_today:false,...personInfo({...p,name:p.raw.n},G.ch[i],analyze(G.ch[i]),false,[]),place:"우리 모임",referrer:id});
  }catch(e){} });
}

let busy=false;
async function run(fromLink){
  if(busy) return;
  const vs=read().filter(v=>v.y||v.m||v.d||v.n);
  $("#gErr").textContent="";
  if(vs.length<MIN){ $("#gErr").textContent=`${MIN}명 이상 넣어 주세요.`; return; }
  const ps=[]; for(let i=0;i<vs.length;i++){ const p=toPerson(vs[i],i); if(typeof p==="string"){ $("#gErr").textContent=p; return; } ps.push(p); }
  busy=true; $("#gGo").disabled=true;
  const title=$("#gTitle").value.trim().slice(0,20);
  await showLoading(fromLink?2000:4000,["모두의 사주 여덟 글자를 세우는 중","두 사람씩 궁합을 맞춰 보는 중","모임 속 역할을 정하는 중","케미 지도를 그리는 중"]);
  const G=analyzeGroup(ps), res=$("#result");
  if(!fromLink) logGroup(ps,G,title);
  res.innerHTML=resultHTML(G,title); res.hidden=false;
  const code=b64(JSON.stringify([title,vs.map(v=>[v.n,v.g,v.c,+v.y,+v.m,+v.d])]));
  const url=location.origin+location.pathname+"#g="+code;
  $("#gShareWrap").innerHTML=shareCardHTML("gShare","단톡방에 링크를 올리면 모두 자기 역할을 볼 수 있어요.");
  // 인스타 스토리 카드 v2 (2026-11-13 운영자 '나머지 스토리도 같은 디자인'): 결과 첫 카드에서 모임 유형·제목·점수·하트·콤비·역할(6명까지)
  const storyEl=()=>{
    const top=res.querySelector(".g-top-card"), q=sel=>top?.querySelector(sel), cl=sel=>q(sel)?.outerHTML||"";
    const roles=q(".g-roles")?.cloneNode(true); if(roles) [...roles.children].forEach((li,i)=>{ if(i>=6) li.remove(); li.querySelectorAll("p").forEach(x=>x.remove()); });
    const box=document.createElement("div"); box.className="story-card v2 gs";
    box.innerHTML=`<div class="st-head"><span class="st-logo">내팔<b>내본</b></span><span class="st-tag">우리 모임 궁합 카드</span></div>
      <div class="st-body">
        ${cl(".tc-char")}
        <p class="st-who">${q(".who")?.innerHTML||""}</p>
        <h2 class="st-h">${q("h2.big")?.innerHTML||""}</h2>
        <div class="st-score"><b>${G.avg}</b><small>점</small><span class="st-stamp">${ps.length}명<b>평균</b></span></div>
        <div class="st-hearts">${q(".sv-hearts")?.innerHTML||""}</div>
        <div class="st-box"><p class="st-cap">모임 속 콤비</p>${cl(".g-combo")}</div>
        ${roles?`<div class="st-box"><p class="st-cap">모임 속 역할</p>${roles.outerHTML}</div>`:""}
      </div>
      <div class="st-foot"><p class="st-ask">태그하고 올리면 스토리에서 소개해 드려요 💕</p><span class="st-ig">@naepalnaebon_official</span><p class="st-url">우리 모임도 보기 · naepalnaebon.vercel.app</p></div>`;
    document.body.appendChild(box); return box;
  };
  wireShareCard($("#gShare"),{url,storyEl,title:`${title||"우리 모임"} 케미 지도 ${G.avg}점`,kakaoDesc:`${GROUP_TYPE[G.top][1]} · 찰떡 콤비 ${ps[G.pairs[0].i].name}×${ps[G.pairs[0].j].name}`,ogImage:location.origin+"/og-group.png",imageEl:$("#gCap"),fileName:"group_chemi",onShare:m=>track("share",{page:"group·"+m})});
  busy=false; $("#gGo").disabled=false;
  scrollToResult(res);
}
$("#gGo").onclick=()=>run();
initTheme();
trackVisit("group");

// 받은 링크(#g=…)면 채우고 바로 보여 주기, 아니면 첫 칸에 지난번 내 정보
const m=location.hash.match(/^#g=([\w-]+)/);
let start=[{},{},{}];
if(m){ try{ const [t,list]=JSON.parse(unb64(m[1])); if(Array.isArray(list)&&list.length>=MIN){ $("#gTitle").value=String(t||"").slice(0,20); start=list.slice(0,MAX).map(([n,g,c,y,mo,d])=>({n:String(n||"").slice(0,10),g,c,y,m:mo,d})); } }catch(e){} }
else { const me=lastMe(); if(me) start[0]={n:me.n,g:me.g,c:me.c,y:me.y,m:me.m,d:me.d}; }
draw(start);
if(m&&start.length>=MIN) run(true);
