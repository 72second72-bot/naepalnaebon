// ===== 방문·실행 통계 기록 (Supabase saju.log_event 함수 호출) =====
// 여기 값은 공개용(anon/publishable) 키라 코드에 있어도 괜찮다. 비밀 키(service_role)는 절대 넣지 않는다.
export const SUPABASE_URL="https://novxbimaerfjszsxejlt.supabase.co";
export const SUPABASE_KEY="sb_publishable_p82EsZl6VDU7vrWJe6o97g_GET-soPr"; // 공개용(publishable) 키

export const statsOn=()=>!!(SUPABASE_URL&&SUPABASE_KEY);

export function rpc(fn,body,{keepalive=false}={}){
  const h={"Content-Type":"application/json","apikey":SUPABASE_KEY,"Content-Profile":"saju","Accept-Profile":"saju"};
  if(SUPABASE_KEY.startsWith("eyJ")) h.Authorization="Bearer "+SUPABASE_KEY; // 예전 형식(JWT) 키
  return fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`,{method:"POST",headers:h,body:JSON.stringify(body),keepalive});
}

const UA=navigator.userAgent;
const device=()=>matchMedia("(pointer:coarse)").matches||/Mobi|Android/i.test(UA)?"mobile":"pc";

// 방문 환경: 유입 경로, 공유 링크 여부, 재방문, 운영체제, 브라우저, 화면 너비 (한 번만 계산)
let ctxCache=null;
function context(){
  if(ctxCache) return ctxCache;
  const os=/iPhone|iPad|iPod/.test(UA)?"iOS":/Android/.test(UA)?"Android":/Windows/.test(UA)?"Windows":/Mac OS X/.test(UA)?"Mac":/Linux/.test(UA)?"Linux":"기타";
  const browser=/KAKAOTALK/i.test(UA)?"카카오톡":/NAVER\(inapp|NAVER/.test(UA)?"네이버앱":/Instagram/.test(UA)?"인스타그램":/FBAN|FBAV/.test(UA)?"페이스북":/Line\//.test(UA)?"라인":/DaumApps/.test(UA)?"다음앱":
    /SamsungBrowser/.test(UA)?"삼성인터넷":/Edg\//.test(UA)?"Edge":/Whale/.test(UA)?"웨일":/CriOS|Chrome/.test(UA)?"Chrome":/Safari/.test(UA)?"Safari":/Firefox|FxiOS/.test(UA)?"Firefox":"기타";
  let ref="", src="direct";
  try{ if(document.referrer){ const h=new URL(document.referrer).hostname.replace(/^www\.|^m\./,""); if(h!==location.hostname) ref=h; } }catch(e){}
  const utm=new URLSearchParams(location.search).get("utm_source");
  const pick=h=>/kakao|kakaocdn|daum\.net\/kakao/.test(h)?"kakao":/naver/.test(h)?"naver":/google/.test(h)?"google":/daum/.test(h)?"daum":/instagram/.test(h)?"instagram":/facebook|fb\.com/.test(h)?"facebook":/youtube|youtu\.be/.test(h)?"youtube":/t\.co|twitter|x\.com/.test(h)?"x":/bing/.test(h)?"bing":"other";
  if(utm) src=pick(utm.toLowerCase())==="other"?utm.toLowerCase().slice(0,20):pick(utm.toLowerCase());
  else if(ref) src=pick(ref);
  else if(browser==="카카오톡") src="kakao";
  else if(browser==="인스타그램") src="instagram";
  else if(browser==="네이버앱") src="naver";
  // 홈 화면 앱(PWA)으로 연 화면은 유입을 'app'으로 (2026-12-31) — 관리자 '어디서 들어왔나'에 '📲 홈 화면 앱'
  try{ if(matchMedia("(display-mode: standalone)").matches||navigator.standalone===true){ src="app"; ref=""; } }catch(e){}
  const w=screen.width||innerWidth;
  const scr=w<400?"~399":w<768?"400~767":w<1280?"768~1279":"1280~";
  const via_share=/(^#|&)(s|a)=/.test(location.hash)||/(^#|&)(y|ay)=/.test(location.hash);
  let revisit=false;
  try{ revisit=!!localStorage.getItem("firstSeen"); if(!revisit) localStorage.setItem("firstSeen",new Date().toISOString().slice(0,10)); }catch(e){}
  ctxCache={device:device(),os,browser,screen:scr,src,referrer:ref||null,via_share,revisit};
  return ctxCache;
}

// 기록 실패는 화면에 영향이 없도록 조용히 무시
// 관리자 페이지에서 '결과 보기'로 연 화면(#…&adm=1)은 방문·실행·공유 모두 세지 않음
const ADMIN_VIEW=/(^|[#&])adm=1(&|$)/.test(location.hash);
// 링크에 손을 올리면 다음 화면을 미리 그려 둠(sitebar.js prefetchLinks, 2026-11-21) → 미리 그리는 중엔 기록하지 않고, 실제로 화면이 열릴 때 기록
const prerendering=()=>!!document.prerendering;
const whenShown=fn=>document.addEventListener("prerenderingchange",fn,{once:true});
export function track(kind,data={}){
  if(!statsOn()||ADMIN_VIEW) return;
  if(prerendering()){ whenShown(()=>track(kind,data)); return; }
  try{ rpc("log_event",{p:{kind,...context(),...data}},{keepalive:true}).catch(()=>{}); }catch(e){}
}

// 페이지 방문: 오늘 첫 방문인지만 기기에 날짜로 기억
export function trackVisit(page){
  if(ADMIN_VIEW) return;
  if(prerendering()){ whenShown(()=>trackVisit(page)); return; }
  let first=true;
  try{
    const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
    first=localStorage.getItem("lastVisit")!==today;
    localStorage.setItem("lastVisit",today);
  }catch(e){}
  track("visit",{page,new_today:first});
}

// 이름 가리기: 홍길동 → 홍*동 (서버에서도 같은 규칙으로 한 번 더 처리)
export const maskName=n=>!n?n:n.length===1?n:n.length===2?n[0]+"*":n[0]+"*".repeat(n.length-2)+n[n.length-1];

const ANIMALS=["쥐","소","범","토끼","용","뱀","말","양","원숭이","닭","개","돼지"];
// 실행한 사람 정보: 생년월일시·출생지·사주 결과는 항상, 이름은 동의하면 그대로 / 해제하면 가려서
export function personInfo(f,ch,an,consent,PLACES){
  const now=new Date(Date.now()+9*3600000).getUTCFullYear();
  const age=Math.max(0,now-f.solarDate.y);
  const place=(PLACES.find(([v])=>v===f.raw.p)||[,""])[1];
  const S="甲乙丙丁戊己庚辛壬癸", B="子丑寅卯辰巳午未申酉戌亥";
  return {
    consent:!!consent,
    name:f.name?(consent?f.name:maskName(f.name)):null,
    gender:f.gender, age_band:Math.floor(age/10)*10, cal:f.raw.c,
    birth_y:+f.raw.y, birth_m:+f.raw.m, birth_d:+f.raw.d, birth_time:f.raw.t||null, time_known:!f.unknownTime,
    place, ilju:S[ch.dayP.s]+B[ch.dayP.b], ilgan:S[ch.dayP.s], ddi:ANIMALS[ch.yearP.b],
    strength:an.strength, el_many:an.excess.join("·"), el_few:an.missing.join("·")
  };
}

// ===== 화면 오류 모으기 (2026-11-21 민수님 '오류 모으기 하자') =====
// 방문자 화면에서 난 자바스크립트 오류를 방문 기록(kind=visit, new_today=false)에 남김 — DB 변경 없음
//   page='err·파일:줄'(30자), place='JS오류'(관리자 '오류' 탭이 이 글자로 찾음), referrer=오류 내용 앞 80자, src='@페이지 주소'
//   유입·기기·브라우저 집계는 new_today=true만 세서 영향 없음. 관리자 '페이지 열람'·'페이지별 열람'에서는 err·를 뺌
// 이름·생년월일은 담지 않음(오류 글 속 주소는 #·? 뒤를 지움). 다른 사이트(확장 프로그램·카카오·CDN) 오류와 인터넷 끊김은 뺌
// 같은 오류는 한 화면에서 한 번, 한 화면에 최대 5개, 한 기기 하루 최대 20개. 관리자 페이지(manage.html)는 세지 않음
const ERR_SEEN=new Set(); let errN=0;
const ERR_NOISE=/ResizeObserver loop|Failed to fetch|Load failed|NetworkError|network error|The operation was aborted|AbortError|^Script error\.?$/i;
const errClean=s=>String(s||"").replace(/(https?:\/\/|blob:|data:)[^\s)'"]+/g,u=>{ try{ const x=new URL(u); return (x.origin===location.origin?"":x.hostname)+x.pathname; }catch(e){ return ""; } }).replace(/[#?][^\s)'"]*/g,"").replace(/\s+/g," ").trim();
const errBase=f=>{ try{ const u=new URL(f,location.href); return u.origin===location.origin?(u.pathname.split("/").pop()||"index.html"):null; }catch(e){ return null; } };
function errStack(st){   // 스택에서 우리 사이트 파일의 첫 줄 찾기
  for(const m of String(st||"").matchAll(/((?:https?:)?\/\/[^\s)]+?|\/[^\s)]+?):(\d+):\d+/g)){ const f=errBase(m[1]); if(f) return [f,m[2]]; }
  return null;
}
function errDayOK(){
  try{ const d=new Date(Date.now()+9*3600000).toISOString().slice(0,10), o=JSON.parse(localStorage.getItem("naepal_err")||"{}");
    if(o.d!==d){ o.d=d; o.n=0; } if(o.n>=20) return false; o.n++; localStorage.setItem("naepal_err",JSON.stringify(o)); }catch(e){}
  return true;
}
export function logError(where,msg){
  if(!statsOn()||ADMIN_VIEW||/manage\.html$/.test(location.pathname)) return;
  msg=errClean(msg).replace(/^Uncaught\s+/,""); if(!msg||ERR_NOISE.test(msg)) return;
  const sig=String(where).slice(0,26), key=sig+"|"+msg;
  if(ERR_SEEN.has(key)||errN>=5) return; ERR_SEEN.add(key); errN++;
  if(!errDayOK()) return;
  track("visit",{page:"err·"+sig,new_today:false,place:"JS오류",referrer:msg.slice(0,80),src:("@"+location.pathname).slice(0,30)});   // src = 오류가 난 페이지 주소(오류 기록에서만)
}
addEventListener("error",e=>{
  const t=e.target;
  if(t&&t!==window&&t.tagName){   // 파일을 못 불러온 경우: 우리 사이트의 js·css만
    if(t.tagName==="SCRIPT"||(t.tagName==="LINK"&&/stylesheet|modulepreload/.test(t.rel))){ const f=errBase(t.src||t.href); if(f) logError("load:"+f,"파일을 불러오지 못함 "+f); }
    return;
  }
  let f=e.filename?errBase(e.filename):null, line=e.lineno;
  if(!f&&e.error&&e.error.stack){ const s=errStack(e.error.stack); if(s) [f,line]=s; }
  if(!f) return;
  const nm=e.error&&e.error.name, m=String(e.message||"");
  logError(f+":"+line,(nm&&!m.includes(nm)?nm+": ":"")+m);
},true);
addEventListener("unhandledrejection",e=>{
  const r=e.reason, s=r&&errStack(r.stack); if(!s) return;
  logError(s[0]+":"+s[1],"(promise) "+(r.name&&r.message?r.name+": "+r.message:String(r)));
});
// 음력 달력(Intl dangi)을 못 쓰는 브라우저: 음력 입력이 안 됨 → 기기마다 한 번만 기록 (음력 변환 예비 장치를 만들지 판단용)
try{ if(!localStorage.getItem("naepal_dangi")){ let ok=false;
  try{ ok=new Intl.DateTimeFormat("en-u-ca-dangi",{timeZone:"UTC"}).resolvedOptions().calendar==="dangi"; }catch(e){}
  localStorage.setItem("naepal_dangi",ok?"1":"0"); if(!ok) setTimeout(()=>logError("음력 달력 없음","이 브라우저는 음력(dangi) 달력을 지원하지 않음"),0); } }catch(e){}
