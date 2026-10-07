import {$} from "./util.js";
import {computeChart, analyze, monthlyRange, lunarToSolar} from "./engine.js";
import {render} from "./render.js";

// ===== 폼 =====
function readForm(){
  const v=id=>$(id).value.trim();
  const y=+v("#y"), m=+v("#m"), d=+v("#d");
  const err=$("#err"); err.textContent="";
  if(!y||y<1920||y>2030){err.textContent="태어난 해를 1920~2030 사이로 입력해 주세요.";return null;}
  if(!m||m<1||m>12){err.textContent="태어난 월을 1~12 사이로 입력해 주세요.";return null;}
  if(!d||d<1||d>31){err.textContent="태어난 일을 1~31 사이로 입력해 주세요.";return null;}
  const gender=document.querySelector('input[name=g]:checked')?.value;
  if(!gender){err.textContent="성별을 선택해 주세요.";return null;}
  const calType=document.querySelector('input[name=cal]:checked').value;
  const unknownTime=$("#unk").checked;
  const hh=+$("#hh").value, mi=+$("#mi").value;
  let solar={y,m,d}, lunarStr="";
  if(calType==="lunar"){
    const leap=$("#leap").checked;
    const s=lunarToSolar(y,m,d,leap);
    if(!s){err.textContent=`음력 ${y}년 ${leap?"윤":""}${m}월 ${d}일을 찾지 못했어요. 날짜나 윤달 여부를 확인해 주세요.`;return null;}
    solar=s; lunarStr=`${y}.${leap?"윤":""}${m}.${d}`;
  } else {
    const dt=new Date(Date.UTC(y,m-1,d));
    if(dt.getUTCMonth()!==m-1){err.textContent="존재하지 않는 날짜예요. 다시 확인해 주세요.";return null;}
  }
  return {name:v("#name").slice(0,20),gender,calType,lunarStr,solarDate:solar,hh,mi,unknownTime,lon:+$("#place").value};
}
function run(){
  const f=readForm(); if(!f)return;
  const ch=computeChart({y:f.solarDate.y,m:f.solarDate.m,d:f.solarDate.d,hh:f.hh,mi:f.mi,unknownTime:f.unknownTime,lon:f.lon,gender:f.gender,useDst:null});
  const an=analyze(ch);
  const now=new Date();
  // 분석 기간: 올해 남은 달(이번 달 포함) ~ 내년 12월. 달 이름은 월운이 시작하는 양력 달 기준
  const kst=new Date(now.getTime()+9*3600000);
  const thisY=kst.getUTCFullYear(), from=thisY*12+kst.getUTCMonth()+1, to=(thisY+1)*12+12;
  const months=monthlyRange(now, thisY+1).filter(mo=>{const k=mo.calYear*12+mo.calMonth; return k>=from&&k<=to;});
  render({...f,ch,an,months});
}
function initForm(){
  const hs=$("#hh"), ms=$("#mi");
  hs.innerHTML=Array.from({length:24},(_,i)=>`<option value="${i}">${String(i).padStart(2,"0")}시</option>`).join("");
  ms.innerHTML=Array.from({length:12},(_,i)=>`<option value="${i*5}">${String(i*5).padStart(2,"0")}분</option>`).join("");
  hs.value="12";
  $("#unk").onchange=()=>{hs.disabled=ms.disabled=$("#unk").checked;};
  document.querySelectorAll('input[name=cal]').forEach(r=>r.onchange=()=>{$("#leapWrap").hidden=document.querySelector('input[name=cal]:checked').value!=="lunar";});
  $("#go").onclick=run;
  document.querySelectorAll("#inputs input").forEach(i=>i.addEventListener("keydown",e=>{if(e.key==="Enter")run();}));
}
function initTheme(){
  const root=document.documentElement;
  let saved; try{saved=localStorage.getItem("theme");}catch(e){}
  const cur=saved==="dark"||saved==="system"?saved:"light";
  document.querySelector(`input[name=theme][value=${cur}]`).checked=true;
  document.querySelectorAll("input[name=theme]").forEach(r=>r.onchange=()=>{
    const v=r.value;
    if(v==="system") root.removeAttribute("data-theme"); else root.setAttribute("data-theme",v);
    try{localStorage.setItem("theme",v);}catch(e){}
  });
}
initTheme();
initForm();
