// ===== 유틸 =====
export function J(w,a,b){const c=String(w).slice(-1).charCodeAt(0)-0xAC00;return (c>=0&&c<=11171&&c%28!==0)?a:b;}

export const $=s=>document.querySelector(s);
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const fmtMD=d=>`${d.getUTCMonth()+1}/${d.getUTCDate()}`;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// 오늘(한국 시간) 기준 만 나이 — 지금 대운 고르기용 (2026-11-14: 전엔 '올해 − 태어난 해'라 생일 전이면 한 살 많게 셌음)
export function manAge(sd){
  const k=new Date(Date.now()+9*3600000), y=k.getUTCFullYear(), m=k.getUTCMonth()+1, d=k.getUTCDate();
  return y-sd.y-((m<sd.m||(m===sd.m&&d<sd.d))?1:0);
}
