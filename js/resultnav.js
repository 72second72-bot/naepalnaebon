import {toTop} from "./sitebar.js";
// ===== 결과 화면 위쪽에 붙는 항목 탭: 누르면 그 항목으로 부드럽게 이동, 읽는 위치에 맞춰 탭이 켜짐 =====
let observer=null;

// items: [{el: section 요소, label: 탭 이름}]
export function buildNav(container,items){
  if(observer){ observer.disconnect(); observer=null; }
  container.querySelector(".rnav")?.remove();
  items.forEach((it,i)=>{ if(!it.el.id) it.el.id="sec-"+i; it.el.classList.add("rnav-target"); });
  const nav=document.createElement("nav");
  nav.className="rnav"; nav.setAttribute("aria-label","결과 항목 바로가기");
  nav.innerHTML=`<div class="rnav-in"><a class="rnav-brand" href="#" title="맨 위로">내팔<b>내본</b></a>${items.map(it=>`<a href="#${it.el.id}" data-id="${it.el.id}">${it.label}</a>`).join("")}</div>`;
  container.prepend(nav);
  const smooth=!matchMedia("(prefers-reduced-motion: reduce)").matches;
  nav.querySelector(".rnav-brand").onclick=e=>{ e.preventDefault(); toTop(); };
  nav.querySelectorAll("a[data-id]").forEach(a=>a.onclick=e=>{
    e.preventDefault();
    document.getElementById(a.dataset.id).scrollIntoView({behavior:smooth?"smooth":"auto",block:"start"});
    setActive(a.dataset.id);
  });
  const setActive=id=>{
    nav.querySelectorAll("a[data-id]").forEach(a=>{
      const on=a.dataset.id===id; a.classList.toggle("on",on);
      if(on) a.scrollIntoView({block:"nearest",inline:"center",behavior:smooth?"smooth":"auto"});
    });
  };
  // 화면 위쪽 1/3 지점을 지나는 항목을 '지금 읽는 항목'으로 본다
  observer=new IntersectionObserver(entries=>{
    const vis=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);
    if(vis[0]) setActive(vis[0].target.id);
  },{rootMargin:"-30% 0px -60% 0px"});
  items.forEach(it=>observer.observe(it.el));
  setActive(items[0]?.el.id);
}
