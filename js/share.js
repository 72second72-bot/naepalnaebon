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

async function saveImage(opts,say,btn){
  const el=opts.imageEl; if(!el) return;
  btn.disabled=true; say("이미지를 만드는 중이에요…");
  try{
    const h2c=await loadH2C();
    await document.fonts?.ready;
    el.classList.add("capturing"); // 캡처용 꾸밈(사이트 주소 표시, 버튼 숨김)
    if(opts.priv?.hide) el.classList.add("pv-off");   // 이름·생년월일 가리기
    const bg=getComputedStyle(document.body).backgroundColor;
    const canvas=await h2c(el,{backgroundColor:bg,scale:Math.min(2,window.devicePixelRatio||1)*1.2,useCORS:true,logging:false});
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
    const canvas=await h2c(el,{scale:2,useCORS:true,logging:false,backgroundColor:null,width:540,height:960});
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
