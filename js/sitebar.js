// ===== 스크롤하면 위쪽에 붙는 얇은 바: 내팔내본 로고(누르면 맨 위로) + 메뉴 아이콘 =====
// 결과 화면의 항목 탭(.rnav)이 위에 붙어 있을 때는 숨기고, 그 탭 맨 앞의 로고가 같은 역할을 한다.
// 인스타그램 계정 바로가기 (위 메뉴 끝 아이콘 · 위에 붙는 바 · 맨 아래 버튼)
const IG_URL="https://www.instagram.com/naepalnaebon_official/";
const TS_URL="https://naepalnaebon.tistory.com";
const IG_SVG=`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.3" fill="currentColor"/></svg>`;
// 티스토리 블로그 바로가기 (2026-11-14 운영자 '인스타 버튼 옆에 블로그 버튼'): 인스타와 같은 둥근 네모 안에 B (운영자 안)
const TS_SVG=`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.3 7.6h3.3a2.2 2.2 0 0 1 0 4.4H9.3zM9.3 12h3.8a2.3 2.3 0 0 1 0 4.6H9.3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
const tsLink=(cls,label)=>`<a class="${cls}" href="${TS_URL}" target="_blank" rel="noopener" title="티스토리 블로그 · 사주 이야기" aria-label="티스토리 블로그">${TS_SVG}${label||""}</a>`;
const igLink=(cls,label)=>`<a class="${cls}" href="${IG_URL}" target="_blank" rel="noopener" title="인스타그램 @naepalnaebon_official" aria-label="인스타그램 @naepalnaebon_official">${IG_SVG}${label||""}</a>`;
function addInsta(top){
  const brand=top&&top.querySelector(".brand");   // 모바일: 로고 줄 오른쪽, 넓은 화면: 메뉴 맨 끝(CSS order)
  if(brand&&!top.querySelector(".ig-ic")) brand.insertAdjacentHTML("afterend",tsLink("ts-ic")+igLink("ig-ic"));
  const foot=document.querySelector("footer .wrap")||document.querySelector("footer");
  if(foot&&!foot.querySelector(".ig-foot")){
    const html=`<p class="ig-foot-wrap">${igLink("ig-foot","<span>인스타그램 <b>@naepalnaebon_official</b><small>매일 띠별 운세 · 릴스 · 깨알정보</small></span>")}${tsLink("ig-foot ts-foot-btn","<span>티스토리 <b>블로그</b><small>사주·궁합 이야기 읽기</small></span>")}</p>`;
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
    // 2026-11-21 민수님 '탭 전환이 뚝뚝 끊기는 느낌' → prefetch(파일만 받아 둠)에서 prerender(화면까지 미리 그려 둠)로. 통계는 stats.js가 실제로 열릴 때만 셈
    const where={and:[{href_matches:"/*"},{not:{href_matches:"/manage.html"}}]};
    s.textContent=JSON.stringify({prerender:[{where,eagerness:"moderate"}],prefetch:[{where,eagerness:"moderate"}]});
    document.head.appendChild(s);
  }catch(e){}
}
// 새 기능 'N' 표시는 이 날(한국 시간)부터 숨김 — 2026-11-16 민수님 작업판 답변 '12월 1일에 끄기'. tools/nav.py NEW_UNTIL과 같은 날짜
const NEW_UNTIL="2026-12-01";
function hideNewBadges(){
  if(new Date(Date.now()+9*3600000).toISOString().slice(0,10)>=NEW_UNTIL) document.querySelectorAll(".subnav .new").forEach(e=>e.remove());
}
// ===== 홈 화면 앱(PWA) (2026-12-31 민수님 'PWA 만들기') =====
// sw.js(서비스 워커) 등록 + 안드로이드·PC 크롬의 설치 신호(beforeinstallprompt)를 잡아 두기 + 바닥글 '📲 앱으로 설치' 링크.
// 설치 카드·아이폰 안내 창은 js/pwa.js — 첫 화면이 다 뜬 뒤 쉬는 틈에 불러옴(첫 화면 무게 그대로). 홈 화면 앱으로 연 화면에선 아무것도 안 보임
export const PWA={prompt:null};
export const isStandalone=()=>{ try{ return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true; }catch(e){ return false; } };
addEventListener("beforeinstallprompt",e=>{ e.preventDefault(); PWA.prompt=e; document.dispatchEvent(new Event("np-installable")); });
addEventListener("appinstalled",()=>{ PWA.prompt=null; document.dispatchEvent(new Event("np-installed")); import("./stats.js").then(m=>m.track("visit",{page:"pwa·설치",new_today:false})).catch(()=>{}); });
const pwaUI=()=>import("./pwa.js");
function initPwa(){
  if("serviceWorker" in navigator&&window.isSecureContext){
    const reg=()=>navigator.serviceWorker.register("/sw.js").catch(()=>{});
    document.readyState==="complete"?reg():addEventListener("load",reg,{once:true});
  }
  if(isStandalone()||/\/manage(\.html)?$/.test(location.pathname)) return;
  document.querySelectorAll(".foot-links").forEach(l=>{
    if(l.querySelector(".pwa-foot")) return;
    l.insertAdjacentHTML("beforeend",' · <a class="pwa-foot" href="#" role="button">📲 앱으로 설치</a>');
    l.querySelector(".pwa-foot").onclick=e=>{ e.preventDefault(); pwaUI().then(m=>m.openInstall(PWA,"foot")).catch(()=>{}); };
  });
  const later=window.requestIdleCallback||(f=>setTimeout(f,1200));
  addEventListener("load",()=>later(()=>pwaUI().then(m=>m.initPwaUI(PWA)).catch(()=>{})),{once:true});
  if(document.readyState==="complete") later(()=>pwaUI().then(m=>m.initPwaUI(PWA)).catch(()=>{}));
}
export function initSitebar(){
  hideNewBadges();
  prefetchLinks();
  initPwa();
  const top=document.querySelector(".topbar"); addInsta(top);
  const on=document.querySelector(".subnav a.on");   // 휴대폰: 지금 보는 작은 탭이 오른쪽에 가려져 있으면 보이게 밀기
  if(on&&on.offsetLeft+on.offsetWidth>on.parentNode.clientWidth) on.parentNode.scrollLeft=on.offsetLeft-12;
  if(!top||document.querySelector(".sitebar")) return;
  const nav=top.querySelector(".nav");
  const bar=document.createElement("div");
  bar.className="sitebar"; bar.setAttribute("aria-hidden","true");
  bar.innerHTML=`<div class="sb-in"><a class="sb-brand" href="#" title="맨 위로">내팔<b>내본</b></a><nav class="sb-nav">${
    nav?[...nav.querySelectorAll("a")].filter(a=>a.querySelector(".nav-ic")).map(a=>`<a href="${a.getAttribute("href")}" title="${a.textContent.trim()}"${a.hasAttribute("aria-current")?' class="on"':""}>${a.querySelector(".nav-ic").textContent}</a>`).join(""):""
  }${tsLink("sb-ts")}${igLink("sb-ig")}</nav></div>`;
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
