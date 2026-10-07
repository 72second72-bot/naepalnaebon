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

const device=()=>matchMedia("(pointer:coarse)").matches||/Mobi|Android/i.test(navigator.userAgent)?"mobile":"pc";

// 기록 실패는 화면에 영향이 없도록 조용히 무시
export function track(kind,data={}){
  if(!statsOn()) return;
  try{ rpc("log_event",{p:{kind,device:device(),...data}},{keepalive:true}).catch(()=>{}); }catch(e){}
}

// 페이지 방문: 오늘 첫 방문인지만 기기에 날짜로 기억 (기기 식별값은 만들지 않음)
export function trackVisit(page){
  let first=true;
  try{
    const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
    first=localStorage.getItem("lastVisit")!==today;
    localStorage.setItem("lastVisit",today);
  }catch(e){}
  track("visit",{page,new_today:first});
}

// 실행자 정보: 익명 항목은 항상, 이름·생년월일시는 동의한 경우만 (서버에서도 한 번 더 걸러 냄)
export function personInfo(f,ch,consent,PLACES){
  const now=new Date(Date.now()+9*3600000).getUTCFullYear();
  const age=Math.max(0,now-f.solarDate.y);
  const place=(PLACES.find(([v])=>v===f.raw.p)||[,""])[1];
  const ilju="甲乙丙丁戊己庚辛壬癸"[ch.dayP.s]+"子丑寅卯辰巳午未申酉戌亥"[ch.dayP.b];
  const info={gender:f.gender,age_band:Math.floor(age/10)*10,cal:f.raw.c,time_known:!f.unknownTime,place,ilju};
  if(consent) Object.assign(info,{consent:true,name:f.name||null,birth_y:+f.raw.y,birth_m:+f.raw.m,birth_d:+f.raw.d,birth_time:f.raw.t||null});
  return info;
}
