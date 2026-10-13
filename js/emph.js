// ===== 긴 풀이 문단 읽기 쉽게 강조 (tools/emph_pages.py와 같은 규칙) =====
// 문단 첫 문장 = 굵게(요점) / 처음 나오는 '~세요' 문장 = 연분홍 형광펜(할 일) / 조심·주의·금물 = 빨강 굵게 / 'N월'·'N~M세' = 굵게
// 태그 없는 글자만 있는 문단만 손대서, 이미 굵게 쓴 문장이나 표·그래프는 그대로 둔다. markTerms(용어 밑줄)보다 먼저 부른다.
import {esc} from "./util.js";

const SKIP=".sum-item,.sec-desc,.small,.note,.who,.lg-t,.gg-title,.year-sum,.share-card,.share-end,.story-card,.luckshop,.rnav,.glossary,form,table,svg";
const SENT=/(?<=[.!?])\s+/;
const MONTH=/(?<![\d가-힣])((?:\d{2}년\s)?\d{1,2}월|\d{1,3}~\d{1,3}세)/g;

function emphText(t){
  const ss=t.trim().split(SENT).filter(Boolean);
  if(ss.length<2) return null;
  let hl=false;
  const out=ss.map((s,i)=>{
    let h=esc(s);
    if(i===0) return `<b class="em-key">${h}</b>`;
    h=h.replace(/(조심|주의|금물)/g,'<b class="em-warn">$1</b>')
       .replace(MONTH,"<b>$1</b>");
    if(!hl&&/세요/.test(s)){ hl=true; return `<span class="em-do">${h}</span>`; }
    return h;
  });
  if(!hl&&out.length>=3) out[out.length-1]=`<span class="em-do">${out[out.length-1]}</span>`;   // 할 일 문장이 없으면 마지막(결론) 문장
  return out.join(" ");
}

export function emphasize(root){
  // 종합 정리처럼 한두 문장짜리 요약은 달 이름만 굵게
  root.querySelectorAll(".sum-item p").forEach(p=>{
    if(!p.childElementCount) p.innerHTML=esc(p.textContent).replace(MONTH,"<b>$1</b>");
  });
  root.querySelectorAll("section p").forEach(p=>{
    if(p.childElementCount||p.closest(SKIP)||p.matches(SKIP)) return;
    const t=p.textContent;
    if(t.length<60) return;
    const r=emphText(t);
    if(r) p.innerHTML=r;
  });
}
