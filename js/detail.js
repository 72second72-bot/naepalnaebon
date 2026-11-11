// ===== 상세 풀이: 미리 써 둔 문장을 계산 결과에 맞게 골라 조합 =====
import {J} from "./util.js";
import {STEM_EL, BR_EL, ELS, EL_HANJA, SAMHAP, mod, pillar, gzName, gzKr, tenGod, godOfBranch, GOD_GROUP, CHUNG, isHap, isWonjin, dohwa, yeokma, natalBranches} from "./engine.js";
import {GOD} from "./texts.js";
import {lifeElements} from "./interpret.js";
import ILJU from "./ilju.js";
import JOHU from "./johu.js";
import PILLARS from "./pillars.js";
import {TOP_GROUP_DEEP, SINSAL, SPOUSE, LOVE_TIP, WEALTH, WEALTH_STR, JOBSTYLE, HEALTH_BASE, HEALTH_EXCESS, HEALTH_MISSING, YEAR_GOD, DAEUN_GOD, ADVICE_EL, ADVICE_GROUP, CLOSING, PATTERNS} from "./detail_texts.js";

const GOEGANG=["庚辰","庚戌","壬辰","壬戌","戊戌"];
const BAEKHO=["甲辰","乙未","丙戌","丁丑","戊辰","壬戌","癸丑"];
const YANGIN=["丙午","戊午","壬子"];
const hwagae=b=>{ for(let i=0;i<4;i++) if(SAMHAP[i].includes(b)) return SAMHAP[i][2]; }; // 삼합의 묘지(辰·戌·丑·未)

// 원국에 있는 신살
export function natalSinsal(ch){
  const bs=natalBranches(ch).map(n=>n.b);
  const has=f=>[ch.yearP.b,ch.dayP.b].some(b=>bs.includes(f(b)));
  const gz=gzName(ch.dayP), out=[];
  if(GOEGANG.includes(gz)) out.push("괴강");
  if(BAEKHO.includes(gz)) out.push("백호");
  if(YANGIN.includes(gz)) out.push("양인");
  if(has(dohwa)) out.push("도화");
  if(has(yeokma)) out.push("역마");
  if(has(hwagae)) out.push("화개");
  return out;
}

// 태어난 달(월지)의 계절
const SEASON=["겨울","겨울","봄","봄","봄","여름","여름","여름","가을","가을","가을","겨울"];
const STEM_H="甲乙丙丁戊己庚辛壬癸";

// 사주 구조 패턴: 우선순위대로 최대 2개 (비슷한 것끼리는 하나만)
export function chartPatterns(an){
  const g=an.groups, gods=new Set(an.glyphs.map(x=>x.god).filter(Boolean));
  const has=(...n)=>n.some(x=>gods.has(x));
  const rules=[
    ["재다신약", an.strength==="신약"&&g.재성>=3],
    ["군겁쟁재", an.strength!=="신약"&&g.비겁>=3&&g.재성>=1],
    ["관살혼잡", has("정관")&&has("편관")],
    ["상관견관", has("상관")&&has("정관")],
    ["식신제살", has("식신")&&has("편관")],
    ["살인상생", has("편관")&&has("편인","정인")],
    ["관인상생", has("정관")&&has("편인","정인")],
    ["식상생재", g.식상>=1&&g.재성>=1],
    ["재생관", g.재성>=1&&g.관성>=1],
    ["인성과다", g.인성>=4],
    ["식상과다", g.식상>=4],
    ["비겁과다", g.비겁>=4]
  ];
  const SAME=[["살인상생","관인상생"],["재다신약","식상생재"],["군겁쟁재","비겁과다"]];
  const out=[];
  for(const [k,ok] of rules){
    if(!ok||out.length>=2) continue;
    if(out.some(o=>SAME.some(p=>p.includes(o)&&p.includes(k)))) continue;
    out.push(k);
  }
  return out.length?out:["균형"];
}

const ym=mo=>`${String(mo.calYear).slice(2)}년 ${mo.calMonth}월`;
const byDate=arr=>arr.slice().sort((a,b)=>a.mo.start-b.mo.start);
const P=arr=>arr.filter(Boolean).map(t=>`<p>${t}</p>`).join("");

export function detailHTML(ch,an,gender,nm,evals,cur){
  const ds=ch.dayP.s, gz=gzName(ch.dayP), il=ILJU[gz]||{};
  const myEl=STEM_EL[ds];
  const le=lifeElements(ch,an);
  const g=an.groups;
  const loverGroup=gender==="M"?"재성":"관성";

  // 1. 성격과 강점
  const topGroup=Object.entries(g).sort((a,b)=>b[1]-a[1])[0][0];
  const sinsal=natalSinsal(ch).slice(0,2);
  const johu=(JOHU[STEM_H[ds]]||{})[SEASON[ch.monthP.b]];
  const sec1=P([`${nm}은 ${gzKr(ch.dayP)}일주예요. `+il.n, johu, TOP_GROUP_DEEP[topGroup], ...sinsal.map(s=>SINSAL[s])]);

  // 사주의 짜임새
  const pats=chartPatterns(an);
  const secP=pats.map(k=>`<h4>${PATTERNS[k].t}${k==="균형"?"":` <span class="hanja">${k}</span>`}</h4><p>${PATTERNS[k].d}</p>`).join("");

  // 2. 연애와 인연
  const dayB=ch.dayP.b, spouse=[];
  if(GOD_GROUP[godOfBranch(ds,dayB)]===loverGroup) spouse.push(SPOUSE[gender==="M"?"loverM":"loverF"]);
  if(isHap(ch.monthP.b,dayB)) spouse.push(SPOUSE.hapMonth); else if(CHUNG(ch.monthP.b,dayB)) spouse.push(SPOUSE.chungMonth);
  if(ch.hourP){ if(isHap(ch.hourP.b,dayB)) spouse.push(SPOUSE.hapHour); else if(CHUNG(ch.hourP.b,dayB)) spouse.push(SPOUSE.chungHour); }
  // 인연의 별이 들어오는 대운 (지금부터 세 번째 대운까지)
  let timing="";
  const from=Math.max(cur,0);
  for(let i=from;i<Math.min(from+3,ch.daeun.length);i++){
    const d=ch.daeun[i];
    if(d.age>=60) break;   // 60세 넘은 대운에는 '연애와 결혼 이야기'를 쓰지 않음 (2026-11-08)
    if([tenGod(ds,d.p.s),godOfBranch(ds,d.p.b)].some(x=>GOD_GROUP[x]===loverGroup)){
      timing= i===cur?`지금 지나고 있는 ${gzKr(d.p)} 대운(${d.age}~${d.age+9}세)에 인연의 별이 들어와 있어, 좋은 사람을 만나거나 관계가 깊어지기 좋은 시기예요.`
        :`앞으로는 ${d.age}세부터 시작하는 ${gzKr(d.p)} 대운에 인연의 별이 들어와 연애와 결혼 이야기가 활발해져요.`;
      break;
    }
  }
  const bestL=evals.slice().sort((a,b)=>b.ev.l-a.ev.l).filter(x=>x.ev.l>=4).slice(0,2);
  const bestLs=byDate(bestL);
  if(bestL.length) timing+=` 가까운 시기로는 ${bestLs.map(x=>ym(x.mo)).join(", ")}이 특히 좋아요.`;
  const sec2=P([il[gender==="M"?"m":"f"], ...spouse, LOVE_TIP[myEl], timing.trim()]);

  // 3. 일과 재물
  const jae=g.재성;
  const wealth=WEALTH[jae===0?"none":jae>=3?"many":"few"];
  const wstr=WEALTH_STR[an.strength==="신강"?"strong":(an.strength==="신약"&&jae>=2)?"heavy":"even"];
  const style= g.관성>=2&&g.관성>=g.식상?"org" : g.식상>=2&&g.재성>=1?"biz" : g.인성>=2?"expert" : g.비겁>=3?"indep" : "mix";
  const bestW=evals.slice().sort((a,b)=>b.ev.w-a.ev.w).filter(x=>x.ev.w>=4).slice(0,2);
  const wTiming=bestW.length?`일과 재물에서 힘을 내기 좋은 달은 ${byDate(bestW).map(x=>ym(x.mo)).join(", ")}이에요. 중요한 계약이나 도전은 이 무렵에 맞춰 보세요.`:"";
  const dupStyle=(style==="biz"&&pats.includes("식상생재"))||(style==="expert"&&pats.includes("인성과다"));
  const sec3=P([il.j, dupStyle?"":JOBSTYLE[style], wealth+" "+wstr, wTiming]);

  // 4. 건강
  const worstH=evals.slice().sort((a,b)=>a.ev.h-b.ev.h).filter(x=>x.ev.h<=2).slice(0,2);
  const hTiming=worstH.length?`특히 ${byDate(worstH).map(x=>ym(x.mo)).join(", ")}에는 무리한 일정을 줄이고 컨디션을 먼저 챙기세요.`:"";
  const sec4=P([HEALTH_BASE[myEl], ...an.excess.slice(0,1).map(e=>HEALTH_EXCESS[e]), ...an.missing.slice(0,2).map(e=>HEALTH_MISSING[e]), hTiming]);

  // 어린 시절과 말년
  const secL=P([PILLARS.year[tenGod(ds,ch.yearP.s)],
    ch.hourP?PILLARS.hour[tenGod(ds,ch.hourP.s)]:"태어난 시간을 몰라 말년과 자녀에 대한 풀이는 생략했어요. 시간을 알게 되면 다시 확인해 보세요."]);

  // 5. 올해와 내년
  const thisY=new Date(Date.now()+9*3600000).getUTCFullYear();
  const years=[thisY,thisY+1].map(Y=>{
    const yp=pillar(mod(Y-4,10),mod(Y-4,12));
    const sg=tenGod(ds,yp.s);
    const els=[STEM_EL[yp.s],BR_EL[yp.b]];
    let t=YEAR_GOD[sg];
    const yAge=Y-ch.inp.y;
    if(CHUNG(yp.b,dayB)) t+=` 한 해의 글자가 태어난 날과 부딪혀 ${yAge<16?"이사, 전학, 친구 관계 변화가":yAge>=60?"이사, 생활 환경, 관계 변화가":"이사, 이직, 관계 변화가"} 생기기 쉬워요. 미리 준비해 두면 좋은 변화로 바꿀 수 있어요.`;
    else if(isHap(yp.b,dayB)) t+=" 한 해의 글자가 태어난 날과 합을 이뤄 가정과 생활이 안정되기 좋아요.";
    else if(isWonjin(yp.b,dayB)) t+=" 한 해의 글자가 태어난 날과 원진이라 가까운 사람과 사소한 오해가 생기기 쉬우니 말을 아껴 주세요.";
    const goodE=els.find(e=>le.good.includes(e)), badE=els.find(e=>le.bad.includes(e));
    if(goodE) t+=` 나에게 힘이 되는 ${goodE}(${EL_HANJA[goodE]}) 기운이 들어오는 해라 전체 흐름이 순탄한 편이에요.`;
    else if(badE) t+=` 짐이 되는 ${badE}(${EL_HANJA[badE]}) 기운이 강해지는 해라 욕심을 줄이고 페이스를 지키는 게 좋아요.`;
    const inY=evals.filter(x=>x.mo.calYear===Y);
    if(inY.length){
      const bl=inY.reduce((a,b)=>b.ev.l>a.ev.l?b:a), bw=inY.reduce((a,b)=>b.ev.w>a.ev.w?b:a), wh=inY.reduce((a,b)=>b.ev.h<a.ev.h?b:a);
      t+=` ${Y===thisY?"남은 달 중에서는":"달별로 보면"} `+(bl===bw?`연애와 일·재물 모두 ${bl.mo.calMonth}월이 가장 좋아요.`:`연애는 ${bl.mo.calMonth}월, 일·재물은 ${bw.mo.calMonth}월이 가장 좋아요.`);
      if(wh.ev.h<=2) t+= (wh===bl||wh===bw)?` 다만 ${wh.mo.calMonth}월엔 컨디션 관리도 함께 챙겨 주세요.`:` 건강은 ${wh.mo.calMonth}월에 조금 더 신경 써 주세요.`;
    }
    return `<h4>${Y}년 · ${gzKr(yp)}년 <span class="hanja">${gzName(yp)}</span></h4><p>${t}</p>`;
  }).join("");
  let duText="";
  if(cur>=0){
    const d=ch.daeun[cur], bg=godOfBranch(ds,d.p.b);
    duText=`<p>지금은 ${gzKr(d.p)} 대운(${d.age}~${d.age+9}세)을 지나고 있어요. ${DAEUN_GOD[bg]}`;
    const nx=ch.daeun[cur+1];
    if(nx) duText+=` 다음 ${gzKr(nx.p)} 대운(${nx.age}세~)은 ${GOD[tenGod(ds,nx.p.s)].gist} 시기로 넘어가요.`;
    duText+="</p>";
  }
  const sec5=duText+years;

  // 6. 앞으로의 조언
  const ge=le.good[0];
  const grp=["비겁","식상","재성","관성","인성"][mod(ELS.indexOf(ge)-ELS.indexOf(myEl),5)];
  const sec6=P([ADVICE_EL[ge]+" "+ADVICE_GROUP[grp], CLOSING]);

  const block=(h,body)=>`<div class="dt-block"><h3>${h}</h3>${body}</div>`;
  return `
  <section class="detail"><div class="wrap">
    <h2>상세 풀이</h2>
    <p class="sec-desc">${nm}의 일주 ${gzKr(ch.dayP)}(${gz})${J(gzKr(ch.dayP),"과","와")} 사주 전체의 균형, 앞으로의 운 흐름을 바탕으로 풀어 썼어요.</p>
    ${block(`${nm}의 타고난 성격과 강점`,sec1)}
    ${block(`${nm}의 사주 짜임새`,secP)}
    ${block(`${nm}의 연애와 인연`,sec2)}
    ${block(`${nm}의 일과 재물`,sec3)}
    ${block(`${nm}의 건강 관리`,sec4)}
    ${block(`${nm}의 어린 시절과 말년`,secL)}
    ${block(`${nm}의 올해와 내년, 그리고 지금의 대운`,sec5)}
    ${block(`${nm}에게 드리는 조언`,sec6)}
  </div></section>`;
}
