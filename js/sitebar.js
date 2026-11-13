// ===== 스크롤하면 위쪽에 붙는 얇은 바: 내팔내본 로고(누르면 맨 위로) + 메뉴 아이콘 =====
// 결과 화면의 항목 탭(.rnav)이 위에 붙어 있을 때는 숨기고, 그 탭 맨 앞의 로고가 같은 역할을 한다.
// 인스타그램 계정 바로가기 (위 메뉴 끝 아이콘 · 위에 붙는 바 · 맨 아래 버튼)
const IG_URL="https://www.instagram.com/naepalnaebon_official/";
const TS_URL="https://naepalnaebon.tistory.com";
const IG_SVG=`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.3" fill="currentColor"/></svg>`;
const igLink=(cls,label)=>`<a class="${cls}" href="${IG_URL}" target="_blank" rel="noopener" title="인스타그램 @naepalnaebon_official" aria-label="인스타그램 @naepalnaebon_official">${IG_SVG}${label||""}</a>`;
function addInsta(top){
  const brand=top&&top.querySelector(".brand");   // 모바일: 로고 줄 오른쪽, 넓은 화면: 메뉴 맨 끝(CSS order)
  if(brand&&!top.querySelector(".ig-ic")) brand.insertAdjacentHTML("afterend",igLink("ig-ic"));
  const foot=document.querySelector("footer .wrap")||document.querySelector("footer");
  if(foot&&!foot.querySelector(".ig-foot")){
    const html=`<p class="ig-foot-wrap">${igLink("ig-foot","<span>인스타그램 <b>@naepalnaebon_official</b><small>매일 띠별 운세 · 릴스 · 깨알정보</small></span>")}</p>`;
    const links=foot.querySelector(".foot-links");
    links?links.insertAdjacentHTML("beforebegin",html):foot.insertAdjacentHTML("afterbegin",html);
  }
  addBlogLink();
}
// 티스토리 블로그 (2026-11-13, 월·수·금 예약 발행): 바닥 링크 줄(.foot-links, 정적 페이지는 footer 태그 없이 있음) '읽을거리' 바로 뒤, 없으면 맨 끝
function addBlogLink(){
  document.querySelectorAll(".foot-links").forEach(links=>{
    if(links.querySelector(".ts-foot")) return;
    const blog=`<a class="ts-foot" href="${TS_URL}" target="_blank" rel="noopener">티스토리 블로그</a>`;
    const rd=[...links.querySelectorAll("a")].find(a=>/blog\/$/.test(a.getAttribute("href")||""));
    rd?rd.insertAdjacentHTML("afterend"," · "+blog):links.insertAdjacentHTML("beforeend"," · "+blog);
  });
}
// 메뉴·링크에 손가락(마우스)을 올리면 다음 페이지를 미리 받아 둠 → 누르면 바로 뜸 (2026-11-08). 미리 받기만 하고 실행은 안 해서 통계에 안 셈
function prefetchLinks(){
  try{
    if(!(HTMLScriptElement.supports&&HTMLScriptElement.supports("speculationrules"))||document.querySelector('script[type="speculationrules"]')) return;
    const s=document.createElement("script"); s.type="speculationrules";
    s.textContent=JSON.stringify({prefetch:[{where:{and:[{href_matches:"/*"},{not:{href_matches:"/manage.html"}}]},eagerness:"moderate"}]});
    document.head.appendChild(s);
  }catch(e){}
}
export function initSitebar(){
  prefetchLinks();
  const top=document.querySelector(".topbar"); addInsta(top);
  const on=document.querySelector(".subnav a.on");   // 휴대폰: 지금 보는 작은 탭이 오른쪽에 가려져 있으면 보이게 밀기
  if(on&&on.offsetLeft+on.offsetWidth>on.parentNode.clientWidth) on.parentNode.scrollLeft=on.offsetLeft-12;
  if(!top||document.querySelector(".sitebar")) return;
  const nav=top.querySelector(".nav");
  const bar=document.createElement("div");
  bar.className="sitebar"; bar.setAttribute("aria-hidden","true");
  bar.innerHTML=`<div class="sb-in"><a class="sb-brand" href="#" title="맨 위로">내팔<b>내본</b></a><nav class="sb-nav">${
    nav?[...nav.querySelectorAll("a")].filter(a=>a.querySelector(".nav-ic")).map(a=>`<a href="${a.getAttribute("href")}" title="${a.textContent.trim()}"${a.hasAttribute("aria-current")?' class="on"':""}>${a.querySelector(".nav-ic").textContent}</a>`).join(""):""
  }${igLink("sb-ig")}</nav></div>`;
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
