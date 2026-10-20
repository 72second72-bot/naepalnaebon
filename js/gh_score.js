// ===== 궁합 점수 공식 (js/gunghap.js와 js/match.js가 같이 씀) =====
import {STEM_EL, elIdx, mod, STEM_HAP, SAMHAP, isHap, banhap, CHUNG, isWonjin, isHyung} from "./engine.js";
// 일간 관계: A 기준
export function stemRelation(a,b){
  if(STEM_HAP(a.dayP.s,b.dayP.s)) return "hap";
  const r=mod(elIdx(STEM_EL[b.dayP.s])-elIdx(STEM_EL[a.dayP.s]),5);
  return ["same","gives","controls","controlled","given"][r];
}
// 지지 관계
export function branchRelation(x,y,useSamhap){
  if(x===y) return "same";
  if(isHap(x,y)) return "hap";
  if(useSamhap? SAMHAP.some(g=>g.includes(x)&&g.includes(y)) : banhap(x,y)) return useSamhap?"samhap":"banhap";
  if(CHUNG(x,y)) return "chung";
  if(isWonjin(x,y)) return "wonjin";
  if(isHyung(x,y)) return "hyung";
  return "none";
}
// 상대 원국에 내게 힘이 되는 오행이 몇 개 있는지
export function elementCount(an,el){ return an.count[el]||0; }

// ===== 궁합 점수 분포 맞추기 (2026-10-08 사용자 결정) =====
// 목표 비율(2026-10-10 넉넉하게 변경): 90점대 12% · 80점대 38% · 70점대 32% · 60점대 13% · 50점대 5% (40점대 없음)
// 영역 가중평균 w가 전체에서 몇 번째인지(백분위)를 구해 위 비율의 점수로 바꾼다.
// W_CDF: 무작위 3만 쌍으로 잰 w별 누적 비율 [w, 이 값 미만 비율, 이 값 이하 비율]
export const W_CDF=[[1.7,0,0.0005],[1.85,0.0005,0.0011],[2,0.0011,0.0016],[2.15,0.0016,0.003],[2.2,0.003,0.0053],[2.3,0.0053,0.0095],[2.35,0.0095,0.0145],[2.45,0.0145,0.026],[2.5,0.026,0.0289],[2.6,0.0289,0.0372],[2.65,0.0372,0.0432],[2.75,0.0432,0.0555],[2.8,0.0555,0.0752],[2.9,0.0752,0.091],[2.95,0.091,0.1317],[3.05,0.1317,0.1735],[3.1,0.1735,0.1914],[3.2,0.1914,0.2426],[3.25,0.2426,0.2856],[3.35,0.2856,0.3203],[3.4,0.3203,0.3639],[3.5,0.3639,0.4182],[3.55,0.4182,0.5091],[3.65,0.5091,0.5636],[3.7,0.5636,0.5908],[3.8,0.5908,0.709],[3.85,0.709,0.78],[3.95,0.78,0.8114],[4,0.8114,0.8211],[4.1,0.8211,0.9045],[4.15,0.9045,0.9282],[4.25,0.9282,0.9399],[4.3,0.9399,0.9436],[4.4,0.9436,0.9709],[4.45,0.9709,0.9797],[4.55,0.9797,0.9828],[4.6,0.9828,0.9836],[4.7,0.9836,0.9954],[4.75,0.9954,0.9975],[4.85,0.9975,0.9982],[5,0.9982,1]];
export const SCORE_BANDS=[[50,0.05],[60,0.13],[70,0.32],[80,0.38],[90,0.12]];
export function scoreFromPct(p){
  let lo=0;
  for(const [base,share] of SCORE_BANDS){
    if(p<lo+share||base===90){ const width=base===90?9:10; return Math.min(98,base+Math.floor(Math.min(0.9999,(p-lo)/share)*width)); }
    lo+=share;
  }
  return 98;
}
