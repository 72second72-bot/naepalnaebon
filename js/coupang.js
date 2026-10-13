// 쿠팡 파트너스 행운 아이템 링크 (2026-10-13, 파트너스 ID AF1322845). 부족한 오행을 채우는 물건 검색 결과로 연결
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
    <div class="ls-row">${items.map(x=>`<a class="ls-btn" href="${x.url}" target="_blank" rel="sponsored noopener"><span class="ls-i">${x.icon}</span><span><b>${x.name} 기운 행운템</b><small>${x.item} 보러 가기</small></span></a>`).join("")}</div>
    <p class="ls-note">${DISCLOSURE}</p></div>`;
}
