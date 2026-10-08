// ===== 스크롤하면 위쪽에 붙는 얇은 바: 내팔내본 로고(누르면 맨 위로) + 메뉴 아이콘 =====
// 결과 화면의 항목 탭(.rnav)이 위에 붙어 있을 때는 숨기고, 그 탭 맨 앞의 로고가 같은 역할을 한다.
export function initSitebar(){
  const top=document.querySelector(".topbar"); if(!top||document.querySelector(".sitebar")) return;
  const nav=top.querySelector(".nav");
  const bar=document.createElement("div");
  bar.className="sitebar"; bar.setAttribute("aria-hidden","true");
  bar.innerHTML=`<div class="sb-in"><a class="sb-brand" href="#" title="맨 위로">내팔<b>내본</b></a><nav class="sb-nav">${
    nav?[...nav.querySelectorAll("a")].filter(a=>a.querySelector(".nav-ic")).map(a=>`<a href="${a.getAttribute("href")}" title="${a.textContent.trim()}"${a.hasAttribute("aria-current")?' class="on"':""}>${a.querySelector(".nav-ic").textContent}</a>`).join(""):""
  }</nav></div>`;
  document.body.appendChild(bar);
  bar.querySelector(".sb-brand").onclick=e=>{ e.preventDefault(); toTop(); };
  const update=()=>{
    const past=top.getBoundingClientRect().bottom<0;
    const rnav=document.querySelector(".rnav");
    const stuck=rnav&&rnav.getBoundingClientRect().top<=1;
    const show=past&&!stuck;
    bar.classList.toggle("show",show); bar.setAttribute("aria-hidden",show?"false":"true");
  };
  addEventListener("scroll",update,{passive:true}); addEventListener("resize",update); update();
}
export function toTop(){
  const smooth=!matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({top:0,behavior:smooth?"smooth":"auto"});
}
