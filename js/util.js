// ===== 유틸 =====
export function J(w,a,b){const c=String(w).slice(-1).charCodeAt(0)-0xAC00;return (c>=0&&c<=11171&&c%28!==0)?a:b;}

export const $=s=>document.querySelector(s);
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const fmtMD=d=>`${d.getUTCMonth()+1}/${d.getUTCDate()}`;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
