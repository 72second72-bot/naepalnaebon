// 쿠팡 파트너스 행운 아이템 링크 (2026-10-13, 파트너스 ID AF1322845). 부족한 오행을 채우는 물건 검색 결과로 연결
import "./outlink.js";
const HAN={목:"木",화:"火",토:"土",금:"金",수:"水"};
// 버튼 한 개: 오행 색 배지(한자) + 작은 머리말 + 제목 + 물건 + '보러 가기'
export function lsBtn(el,title,kicker){
  const x=LUCK_SHOP[el]; if(!x) return "";
  return `<a class="ls-btn e-${el}" href="${x.url}" target="_blank" rel="sponsored noopener"><span class="ls-badge hanja">${HAN[el]}</span><span class="ls-tx">${kicker?`<em>${kicker}</em>`:""}<b>${title||x.name+" 기운 행운템"}</b><small>${x.icon} ${x.item}</small></span><span class="ls-go">보러 가기</span></a>`;
}
export const LUCK_SHOP={
  목:{name:"나무",icon:"🌿",item:"공기정화식물",url:"https://link.coupang.com/a/hOo8duTELA"},
  화:{name:"불",icon:"🕯️",item:"캔들·무드등",url:"https://link.coupang.com/a/hOo8HDxwxE"},
  토:{name:"흙",icon:"🏺",item:"도자기 머그컵",url:"https://link.coupang.com/a/hOo9bjIwiy"},
  금:{name:"쇠",icon:"💍",item:"실버 반지",url:"https://link.coupang.com/a/hOo9zYx2R2"},
  수:{name:"물",icon:"🐟",item:"미니 어항",url:"https://link.coupang.com/a/hOo9XfpBxk"},
};
export const DISCLOSURE="이 링크로 구매하시면 쿠팡 파트너스 활동에 따라 일정액의 수수료를 받을 수 있어요.";
export function luckShop(els){
  const items=els.map(e=>LUCK_SHOP[e]).filter(Boolean);
  if(!items.length) return "";
  return `<div class="luckshop no-print"><div class="ls-h">내 사주에 필요한 기운, 물건으로 채워 보기</div>
    <div class="ls-row">${els.filter(e=>LUCK_SHOP[e]).map(e=>lsBtn(e,null,"부족한 기운 채우기")).join("")}</div>
    <p class="ls-note">${DISCLOSURE}</p></div>`;
}
// 버튼 하나 (오늘의 행운템 등). title·sub를 바꿔 쓰고, 고지 문구도 함께
export function luckBtn(el,title,sub){
  const x=LUCK_SHOP[el]; if(!x) return "";
  return `<div class="luckshop one no-print">${lsBtn(el,title,sub)}<p class="ls-note">${DISCLOSURE}</p></div>`;
}
// 오늘(한국 시간) 일진 천간의 오행. 2000-01-01=戊午(54번째) 기준, tools/build_today.py와 같음
const STEM_EL=["목","목","화","화","토","토","금","금","수","수"];
export function todayEl(now=new Date()){
  const k=new Date(now.getTime()+9*36e5), d0=Date.UTC(2000,0,1), d=Date.UTC(k.getUTCFullYear(),k.getUTCMonth(),k.getUTCDate());
  return STEM_EL[(((54+Math.round((d-d0)/864e5))%60)+60)%60%10];
}
export function todayLuck(){
  const el=todayEl(), x=LUCK_SHOP[el];
  return luckBtn(el,`오늘의 행운템`,`오늘은 ${x.name} 기운의 날`);
}
