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
}
