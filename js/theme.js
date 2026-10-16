// ===== 화면 테마 선택 (밝게 / 어둡게 / 시스템) =====
// 첫 화면 깜빡임을 막는 초기 적용은 각 HTML <head>의 인라인 스크립트가 맡는다.
// 모든 페이지가 부르는 함수라 위쪽 고정 바(sitebar)도 여기서 함께 켠다.
import {initSitebar} from "./sitebar.js";
export function initTheme(){
  initSitebar();
  const root=document.documentElement;
  let saved; try{saved=localStorage.getItem("theme");}catch(e){}
  const cur=saved==="dark"||saved==="system"?saved:"light";
  const el=document.querySelector(`input[name=theme][value=${cur}]`); if(el) el.checked=true;
  document.querySelectorAll("input[name=theme]").forEach(r=>r.onchange=()=>{
    const v=r.value;
    if(v==="system") root.removeAttribute("data-theme"); else root.setAttribute("data-theme",v);
    try{localStorage.setItem("theme",v);}catch(e){}
  });
  // 숨은 관리자 입구 (2026-10-16 운영자 요청): 맨 아래 '화면' 글자를 3초 안에 5번 누르면 관리자 페이지로
  // 들어가도 비밀번호가 있어야 하므로 보안 장치가 아니라 바로가기일 뿐
  const lab=document.querySelector(".foot-theme > .small");
  if(lab){ let n=0,t=0; lab.addEventListener("click",()=>{ const now=Date.now(); n=now-t<3000?n+1:1; if(n===1) t=now; if(n>=5){ n=0; location.href="manage.html"; } }); }
  // 관리자 페이지에 로그인한 적 있는 기기에만 맨 아래 '관리' 글자 (admin.js가 naepal_admin_dev 기록)
  let dev=false; try{dev=localStorage.getItem("naepal_admin_dev")==="1";}catch(e){}
  const foot=document.querySelector("footer .wrap")||document.querySelector("footer");
  if(dev&&foot&&!foot.querySelector(".admin-door")) foot.insertAdjacentHTML("beforeend",`<p class="admin-door"><a href="manage.html">관리</a></p>`);
}
