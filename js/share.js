// ===== 결과 공유: 링크 복사 · 공유하기 · 이미지로 저장 · PDF로 저장 =====
import {kakaoOn, kakaoShare} from "./kakao.js";
const inKakao=/KAKAOTALK/i.test(navigator.userAgent);

// 화면에 넣을 공유 카드
export function shareCardHTML(id,note,{mini=false,priv=false}={}){
  const btns=`${kakaoOn()?`<button class="sbtn kakao" data-act="kakao"><span class="si">💬</span>카카오톡</button>`:""}<button class="sbtn" data-act="copy"><span class="si">🔗</span>링크 복사</button>
      ${navigator.share?`<button class="sbtn" data-act="share"><span class="si">📤</span>공유하기</button>`:""}
      <button class="sbtn" data-act="image"><span class="si">🖼️</span>이미지로 저장</button>
      <button class="sbtn" data-act="story"><span class="si">📸</span>인스타 스토리</button>
      <button class="sbtn" data-act="pdf"><span class="si">📄</span>PDF로 저장</button>`;
  if(mini) return `<div class="share-mini" id="${id}"><span class="share-mini-t">공유</span>${btns}<p class="share-msg small" role="status"></p></div>`;
  return `<div class="share-card" id="${id}">
    <div class="share-head"><b>결과 공유하기</b><span class="small sp-note">${note}</span></div>
    ${priv?`<label class="share-priv"><input type="checkbox" class="sp-hide" checked> <span>이름·생년월일 가리고 공유하기</span></label>`:""}
    <div class="share-btns">${btns}</div>
    <p class="share-msg small" role="status"></p>
  </div>`;
}

// 결과를 다 그린 뒤 결과 맨 위로 이동 (화면 꾸미기가 끝난 다음 프레임에 실행해야 끊기지 않음)
export function scrollToResult(res){
  const smooth=!matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(()=>{
    window.scrollTo({top:res.getBoundingClientRect().top+window.scrollY,behavior:smooth?"smooth":"auto"});
  },80);
}

// opts: {url(문자 또는 함수), title, imageEl, fileName, onShare(method), priv:{hide, note()}}
// priv가 있으면 '이름·생년월일 가리고 공유하기'(기본 켬, 2026-10-20): 링크에서 이름 빼기 + 이미지·스토리에서 이름·생년월일 가리기
export function wireShareCard(card,opts){
  const msg=card.querySelector(".share-msg");
  const say=t=>{ msg.textContent=t; };
  const U=()=>typeof opts.url==="function"?opts.url():opts.url;
  const sync=()=>{ document.querySelectorAll(".sp-hide").forEach(x=>x.checked=!!opts.priv?.hide); document.querySelectorAll(".sp-note").forEach(x=>{ if(opts.priv) x.textContent=opts.priv.note(); }); };
  const box=card.querySelector(".sp-hide");
  if(box&&opts.priv){ box.onchange=()=>{ opts.priv.hide=box.checked; sync(); }; sync(); }
  card.querySelectorAll("[data-act]").forEach(b=>b.onclick=async()=>{
    const act=b.dataset.act;
    opts.onShare?.(act);
    if(act==="kakao") return kakaoShare({title:opts.title,desc:opts.kakaoDesc||"생년월일만 넣으면 사주·대운·월별 운을 무료로 풀어 드려요.",image:opts.ogImage||(location.origin+"/og.png"),url:U()}).catch(()=>say("카카오톡 공유를 불러오지 못했어요. 링크 복사를 이용해 주세요."));
    if(act==="copy") return copyLink(U(),say);
    if(act==="share"){ try{ await navigator.share({title:opts.title,url:U()}); }catch(e){} return; }
    if(act==="image") return saveImage(opts,say,b);
    if(act==="story") return saveStory(opts,say,b);
    if(act==="pdf") return savePdf(say);
  });
}

async function copyLink(url,say){
  try{ await navigator.clipboard.writeText(url); say("링크를 복사했어요. 카카오톡이나 문자에 붙여 넣어 보내세요."); }
  catch(e){ window.prompt("아래 링크를 길게 눌러 복사해 주세요.",url); }
}

// html2canvas는 처음 누를 때만 불러온다
let h2cPromise=null;
function loadH2C(){
  if(window.html2canvas) return Promise.resolve(window.html2canvas);
  if(!h2cPromise) h2cPromise=new Promise((res,rej)=>{
    const s=document.createElement("script");
    s.src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
    s.onload=()=>res(window.html2canvas); s.onerror=()=>{h2cPromise=null; rej(new Error("load"));};
    document.head.appendChild(s);
  });
  return h2cPromise;
}

// 캡처 정리 (2026-11-13 운영자 '이미지 저장하니 화질이 깨지고 내용이 겹쳐 보임'):
// ① 어두운 화면이어도 이미지는 밝은 화면(브랜드 색)으로 ② 접기(details)·바로 가기·버튼은 빼기 — html2canvas는 접힌 내용도 그려서 겹쳐 보였음
function prepClone(doc){
  doc.documentElement.setAttribute("data-theme","light");
  doc.querySelectorAll(".capturing details,.capturing .sum-go-t,.capturing .sum-go,.capturing button:not(.term),.capturing .gh-pct,.capturing .mx-why").forEach(e=>e.remove());
  doc.querySelectorAll(".capturing .tc-pil .glyph.meglyph").forEach(g=>{ g.style.border="3px solid #D6304B"; });   // '나' 칸 빨간 테두리(바깥 그림자 고리는 html2canvas가 안 그림)
  fixPaint(doc,doc.querySelector(".capturing"));
}
// html2canvas가 못 그리는 것 고치기: ③ 글자 그라데이션(background-clip:text)은 빨간 단색으로 ④ 다른 SVG에 있는 그라데이션(하트)은 그 SVG 안으로 복사
function fixPaint(doc,root){
  if(!root) return;
  const win=doc.defaultView||window;
  [root,...root.querySelectorAll("*")].forEach(e=>{
    const cs=win.getComputedStyle(e);
    if(cs.webkitBackgroundClip==="text"||cs.backgroundClip==="text"){ e.style.background="none"; e.style.color="#D6304B"; e.style.webkitTextFillColor="#D6304B"; }
    if(cs.textShadow&&cs.textShadow!=="none") e.style.textShadow="none";
    // 안쪽 그림자(inset)는 html2canvas가 바둑판·네모 상자로 그림 → 바깥 그림자만 남김 (2026-11-13 운영자 제보 '한자 뒤 네모 박스')
    if(cs.boxShadow&&cs.boxShadow.includes("inset")){ const keep=cs.boxShadow.split(/,(?![^(]*\))/).filter(x=>!x.includes("inset")).join(","); e.style.setProperty("box-shadow",keep||"none","important"); }
  });
  // ⑤ 크기 속성 없는 SVG는 html2canvas가 기본 크기로 그려 잘림(게이지 반쪽·레이더 깨짐) → 화면에 보이는 크기를 속성으로
  // ⑥ margin:auto로 가운데 둔 SVG는 html2canvas가 여백을 두 번 더해 오른쪽으로 밀림 → 가운데 정렬 상자로 감싸고 여백 0
  root.querySelectorAll("svg").forEach(v=>{ const cs=win.getComputedStyle(v), ml=parseFloat(cs.marginLeft)||0, mr=parseFloat(cs.marginRight)||0;
    if(cs.display==="block"&&ml>0.5&&Math.abs(ml-mr)<1){ const w=doc.createElement("div"); w.style.cssText="text-align:center;line-height:0;font-size:0"; v.parentNode.insertBefore(w,v); w.appendChild(v); v.style.display="inline-block"; v.style.margin="0"; } });
  // ⑦ 칸 밖으로 나온 글자(레이더 축 이름)는 html2canvas가 잘라 버림 → viewBox를 내용 크기만큼 넓힘
  root.querySelectorAll("svg[viewBox]").forEach(v=>{ try{ if(win.getComputedStyle(v).overflow!=="visible") return;   // 칸 밖을 보여 주는 SVG만(타로 카드처럼 잘라 쓰는 그림은 그대로)
    const vb=v.viewBox.baseVal, bb=v.getBBox(); if(!vb||!bb.width) return;
    const M=8, x0=bb.x<vb.x?bb.x-M:vb.x, y0=bb.y<vb.y?bb.y-M:vb.y, x1=bb.x+bb.width>vb.x+vb.width?bb.x+bb.width+M:vb.x+vb.width, y1=bb.y+bb.height>vb.y+vb.height?bb.y+bb.height+M:vb.y+vb.height;   // 넘친 쪽만 넓힘
    if(x0<vb.x||y0<vb.y||x1>vb.x+vb.width||y1>vb.y+vb.height) v.setAttribute("viewBox",[x0,y0,x1-x0,y1-y0].map(n=>Math.round(n*10)/10).join(" ")); }catch(e){} });
  root.querySelectorAll("svg").forEach(v=>{ const r=v.getBoundingClientRect(); if(r.width>1&&r.height>1){ v.setAttribute("width",Math.round(r.width)); v.setAttribute("height",Math.round(r.height)); } });
  root.querySelectorAll('svg [fill^="url(#"]').forEach(n=>{
    const id=n.getAttribute("fill").slice(5,-1), svg=n.ownerSVGElement;
    if(!svg||svg.querySelector("#"+CSS.escape(id))) return;
    const g=doc.getElementById(id); if(!g) return;
    let defs=svg.querySelector("defs"); if(!defs){ defs=doc.createElementNS("http://www.w3.org/2000/svg","defs"); svg.prepend(defs); }
    defs.appendChild(g.cloneNode(true));
  });
}
// 화질: 크기에 맞춰 최대 3배 (휴대폰 캔버스 한도 약 1,600만 화소 안쪽)
function capScale(el){ const a=Math.max(1,el.offsetWidth*el.offsetHeight); return Math.max(1.5,Math.min(3,Math.sqrt(14e6/a))); }

async function saveImage(opts,say,btn){
  const el=opts.imageEl; if(!el) return;
  btn.disabled=true; say("이미지를 만드는 중이에요…");
  try{
    const h2c=await loadH2C();
    await document.fonts?.ready;
    el.classList.add("capturing"); // 캡처용 꾸밈(사이트 주소 표시, 버튼 숨김)
    if(opts.priv?.hide) el.classList.add("pv-off");   // 이름·생년월일 가리기
    const canvas=await h2c(el,{backgroundColor:"#ffffff",scale:capScale(el),useCORS:true,logging:false,onclone:prepClone});
    el.classList.remove("capturing","pv-off");
    await outputCanvas(canvas,opts.fileName,opts,say);
  }catch(e){
    el.classList.remove("capturing","pv-off");
    say("이미지를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.");
  }
  btn.disabled=false;
}

// 캔버스를 휴대폰은 공유 창(사진 저장·카톡)으로, PC는 파일로 내려받기
async function outputCanvas(canvas,name,opts,say){
  const blob=await new Promise(r=>canvas.toBlob(r,"image/png"));
  const file=new File([blob],name+".png",{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[file]})&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)){
    try{ await navigator.share({files:[file],title:opts.title}); say("공유 창에서 '이미지 저장'이나 인스타그램을 고르세요."); }catch(e){ say(""); }
  } else {
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=file.name; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    say("이미지를 저장했어요.");
  }
}

// 인스타 스토리용 세로(9:16) 이미지: opts.storyEl()이 만든 카드를 화면 밖에서 캡처
async function saveStory(opts,say,btn){
  if(!opts.storyEl) return;
  btn.disabled=true; say("스토리 이미지를 만드는 중이에요…");
  let el=null;
  try{
    const h2c=await loadH2C(); await document.fonts?.ready;
    el=opts.storyEl();
    const canvas=await h2c(el,{scale:2,useCORS:true,logging:false,backgroundColor:null,width:540,height:960,onclone:doc=>{ doc.documentElement.setAttribute("data-theme","light"); const sc=doc.querySelector(".story-card"); if(sc){ sc.style.left="0px"; sc.style.top="0px"; } fixPaint(doc,sc); }});
    await outputCanvas(canvas,opts.fileName+"_story",opts,say);
    storyGuide(typeof opts.url==="function"?opts.url():opts.url);
  }catch(e){ say("이미지를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요."); }
  el?.remove(); btn.disabled=false;
}

function savePdf(say){
  if(inKakao){ say("카카오톡 안에서는 PDF 저장이 안 돼요. 오른쪽 위 메뉴(⋮)에서 '다른 브라우저로 열기'를 누른 뒤 다시 시도해 주세요."); return; }
  say("인쇄 창이 열리면 '대상' 또는 '프린터'에서 'PDF로 저장'을 고르세요.");
  setTimeout(()=>window.print(),400);
}

// 스토리 이미지 저장 뒤: 인스타에 올리는 법 + 계정·링크 복사 (2026-10-14)
const IG="naepalnaebon_official";
function storyGuide(url){
  document.querySelector(".sguide")?.remove();
  const d=document.createElement("div"); d.className="sguide"; d.setAttribute("role","dialog");
  d.innerHTML=`<div class="sg-box"><b class="sg-h">📸 인스타 스토리에 올리는 법</b>
    <ol><li>인스타 앱 → 왼쪽 위 <b>내 스토리 +</b> → 방금 저장한 이미지 고르기</li>
    <li>스티커 → <b>언급(@)</b> → <b>${IG}</b> 태그</li>
    <li>스티커 → <b>링크</b> → 아래 '링크 복사'한 주소 붙여넣기</li></ol>
    <p class="sg-note">태그해서 올려 주시면 내팔내본 스토리에서 소개해 드려요 💕</p>
    <div class="sg-act"><button class="btn" data-c="h">@${IG} 복사</button><button class="btn line" data-c="u">링크 복사</button></div>
    <button class="sg-x" aria-label="닫기">닫기</button></div>`;
  document.body.append(d);
  const cp=async(t,b)=>{try{await navigator.clipboard.writeText(t); b.textContent="복사했어요 ✓";}catch(e){window.prompt("길게 눌러 복사해 주세요.",t);}};
  d.querySelector('[data-c="h"]').onclick=e=>cp("@"+IG,e.currentTarget);
  d.querySelector('[data-c="u"]').onclick=e=>cp(url,e.currentTarget);
  d.querySelector(".sg-x").onclick=()=>d.remove();
  d.onclick=e=>{if(e.target===d) d.remove();};
}
