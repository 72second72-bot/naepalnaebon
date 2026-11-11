// ===== 분석 중 화면: 오행 그림이 궤도를 돌고, 가운데 % 숫자 + 단계 체크리스트 + 진행 막대 (2026-11-11 운영자 '로딩 화면 예쁘게') =====
const DEFAULT_STEPS=["태어난 날의 절기를 계산하는 중","사주 여덟 글자를 세우는 중","타고난 기운의 균형을 살피는 중","10년 대운의 흐름을 읽는 중","월별 운을 정리하는 중","풀이를 쓰는 중"];
const ELS=[["wood","木","목"],["fire","火","화"],["earth","土","토"],["metal","金","금"],["water","水","수"]];

let el=null;
function ensure(){
  if(el) return el;
  el=document.createElement("div");
  el.className="loading";
  el.setAttribute("role","status");
  el.setAttribute("aria-live","polite");
  el.innerHTML=`<div class="ld-spark" aria-hidden="true">${"<i></i>".repeat(10)}</div>
  <div class="loading-box">
    <div class="ld-orbit" aria-hidden="true">
      <div class="ld-ring">${ELS.map(([f,h,k],i)=>`<span class="ld-el el-${k}" style="--i:${i}"><img src="img/el/${f}.png" alt="" width="34" height="34"><b class="hanja">${h}</b></span>`).join("")}</div>
      <div class="ld-core"><span class="ld-brand">내팔<b>내본</b></span><b class="ld-pct">0%</b></div>
    </div>
    <p class="loading-msg"></p>
    <ol class="ld-steps"></ol>
    <div class="loading-bar"><i></i></div>
  </div>`;
  document.body.appendChild(el);
  return el;
}

// ms 동안 분석 화면을 보여 주고 끝나면 resolve
export function showLoading(ms=6000,steps=DEFAULT_STEPS){
  const box=ensure(), msg=box.querySelector(".loading-msg"), bar=box.querySelector(".loading-bar i"), pct=box.querySelector(".ld-pct"), ol=box.querySelector(".ld-steps");
  ol.innerHTML=steps.map(s=>`<li>${s}</li>`).join("");
  const lis=[...ol.children];
  box.classList.add("on"); document.body.style.overflow="hidden";
  bar.style.transition="none"; bar.style.width="0%";
  void bar.offsetWidth; // 0%를 먼저 그리게 한 뒤 애니메이션 시작
  bar.style.transition=`width ${ms}ms linear`; bar.style.width="100%";
  const t0=performance.now(), step=ms/steps.length;
  const show=i=>{ msg.textContent=steps[Math.min(i,steps.length-1)]+"…"; lis.forEach((li,j)=>{ li.className=j<i?"done":j===i?"now":""; }); };
  show(0);
  const t=setInterval(()=>{
    const e=performance.now()-t0;
    pct.textContent=Math.min(100,Math.floor(e/ms*100))+"%";
    show(Math.floor(e/step));
  },80);
  return new Promise(res=>setTimeout(()=>{
    clearInterval(t); pct.textContent="100%"; lis.forEach(li=>li.className="done");
    setTimeout(()=>{ box.classList.remove("on"); document.body.style.overflow=""; res(); },180);
  },ms));
}
