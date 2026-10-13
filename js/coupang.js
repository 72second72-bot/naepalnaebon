// 쿠팡 파트너스 행운 아이템 링크 (2026-10-13, 파트너스 ID AF1322845). 부족한 오행을 채우는 물건 검색 결과로 연결
// 2026-10-13 개편: 오행마다 물건 여러 개(js/luck_items.js)를 날짜·자리(slot)마다 돌려 보여 주고, 오늘의 내 운세는 광고 대신 무료 행운 팁
import "./outlink.js";
import {LUCK_ITEMS, LUCK_TIPS} from "./luck_items.js";
const HAN={목:"木",화:"火",토:"土",금:"金",수:"水"};
export const EL_NAME={목:"나무",화:"불",토:"흙",금:"쇠",수:"물"};
// 예전 코드와 호환 (LUCK_SHOP[el].name)
export const LUCK_SHOP=Object.fromEntries(Object.keys(EL_NAME).map(e=>[e,{name:EL_NAME[e]}]));
// 한국 날짜 기준 날 번호 (자정에 바뀜)
const dayNo=(now=new Date())=>Math.floor((now.getTime()+9*36e5)/864e5);
const items=el=>(LUCK_ITEMS[el]||[]).filter(x=>x.url);
// 같은 날 같은 오행이라도 자리(slot)가 다르면 다른 물건이 나오게
export function pickItem(el,slot=0){
  const L=items(el); if(!L.length) return null;
  return L[(dayNo()+slot)%L.length];
}
// 버튼 한 개: 오행 색 배지(한자) + 작은 머리말 + 제목 + 물건 + '보러 가기'
export function lsBtn(el,title,kicker,slot=0){
  const x=pickItem(el,slot); if(!x) return "";
  return `<a class="ls-btn e-${el}" href="${x.url}" target="_blank" rel="sponsored noopener"><span class="ls-badge hanja">${HAN[el]}</span><span class="ls-tx">${kicker?`<em>${kicker}</em>`:""}<b>${title||EL_NAME[el]+" 기운 행운템"}</b><small>${x.icon} ${x.item}</small></span><span class="ls-go">보러 가기</span></a>`;
}
export const DISCLOSURE="이 링크로 구매하시면 쿠팡 파트너스 활동에 따라 일정액의 수수료를 받을 수 있어요.";
export function luckShop(els,slot=1){
  // 첫 화면 '오늘의 행운템'과 같은 물건은 빼서 한 화면에 같은 광고가 두 번 나오지 않게
  const home=pickItem(todayEl(),0)?.url;
  const ok=els.filter((e,i)=>items(e).length&&pickItem(e,slot+i)?.url!==home);
  if(!ok.length) return "";
  return `<div class="luckshop no-print"><div class="ls-h">내 사주에 필요한 기운, 물건으로 채워 보기</div>
    <div class="ls-row">${ok.map(e=>lsBtn(e,null,"부족한 기운 채우기",slot+els.indexOf(e))).join("")}</div>
    <p class="ls-note">${DISCLOSURE}</p></div>`;
}
// 버튼 하나 (오늘의 행운템 등). title·sub를 바꿔 쓰고, 고지 문구도 함께
export function luckBtn(el,title,sub,slot=0){
  const b=lsBtn(el,title,sub,slot); if(!b) return "";
  return `<div class="luckshop one no-print">${b}<p class="ls-note">${DISCLOSURE}</p></div>`;
}
// 광고 없는 행운 팁 카드 (같은 모양, 링크 아님). seed: 사람마다 다르게 고르는 숫자
export function luckTip(el,kicker,seed=0){
  const L=LUCK_TIPS[el]; if(!L) return "";
  const n=Math.abs(Math.round((Number(seed)||0)*2)), t=L[(dayNo()+n)%L.length];
  return `<div class="luckshop one tip"><div class="ls-btn ls-tip e-${el}"><span class="ls-badge hanja">${HAN[el]}</span><span class="ls-tx">${kicker?`<em>${kicker}</em>`:""}<b>${EL_NAME[el]} 기운 채우는 법</b><small>✔ ${t}</small></span></div></div>`;
}
// 오늘(한국 시간) 일진 천간의 오행. 2000-01-01=戊午(54번째) 기준, tools/build_today.py와 같음
const STEM_EL=["목","목","화","화","토","토","금","금","수","수"];
export function todayEl(now=new Date()){
  const k=new Date(now.getTime()+9*36e5), d0=Date.UTC(2000,0,1), d=Date.UTC(k.getUTCFullYear(),k.getUTCMonth(),k.getUTCDate());
  return STEM_EL[(((54+Math.round((d-d0)/864e5))%60)+60)%60%10];
}
export function todayLuck(){
  const el=todayEl();
  return luckBtn(el,`오늘의 행운템`,`오늘은 ${EL_NAME[el]} 기운의 날`,0);
}
