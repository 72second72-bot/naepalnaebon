// 관리자 페이지 테마 먼저 적용 (CSP 때문에 인라인 대신 파일로, 2026-11-24 보안 점검)
(function(){var t;try{t=localStorage.getItem("theme");}catch(e){}
if(t==="system")document.documentElement.removeAttribute("data-theme");
else document.documentElement.setAttribute("data-theme",t==="dark"?"dark":"light");})();
