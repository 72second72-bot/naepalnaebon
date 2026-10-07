// ===== 분석 중 화면: 단계 문구와 진행 막대를 보여 준 뒤 결과를 띄운다 =====
const DEFAULT_STEPS=["태어난 날의 절기를 계산하는 중","사주 여덟 글자를 세우는 중","타고난 기운의 균형을 살피는 중","10년 대운의 흐름을 읽는 중","월별 운을 정리하는 중","풀이를 쓰는 중"];

let el=null;
function ensure(){
  if(el) return el;
  el=document.createElement("div");
  el.className="loading";
  el.setAttribute("role","status");
  el.setAttribute("aria-live","polite");
  el.innerHTML=`<div class="loading-box">
    <div class="five spin" aria-hidden="true"><span class="el-목 hanja">木</span><span class="el-화 hanja">火</span><span class="el-토 hanja">土</span><span class="el-금 hanja">金</span><span class="el-수 hanja">水</span></div>
    <p class="loading-msg"></p>
    <div class="loading-bar"><i></i></div>
  </div>`;
  document.body.appendChild(el);
  return el;
}

// ms 동안 분석 화면을 보여 주고 끝나면 resolve
export function showLoading(ms=6000,steps=DEFAULT_STEPS){
  const box=ensure(), msg=box.querySelector(".loading-msg"), bar=box.querySelector(".loading-bar i");
  box.classList.add("on"); document.body.style.overflow="hidden";
  bar.style.transition="none"; bar.style.width="0%";
  void bar.offsetWidth; // 0%를 먼저 그리게 한 뒤 애니메이션 시작
  bar.style.transition=`width ${ms}ms linear`; bar.style.width="100%";
  let i=0; msg.textContent=steps[0]+"…";
  const step=ms/steps.length;
  const t=setInterval(()=>{ i++; if(i<steps.length) msg.textContent=steps[i]+"…"; },step);
  return new Promise(res=>setTimeout(()=>{
    clearInterval(t); box.classList.remove("on"); document.body.style.overflow=""; res();
  },ms));
}
