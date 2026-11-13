// ===== 궁합 보기 =====
import {$, esc} from "./util.js";
import {computeChart, analyze, STEMS, BRANCHES, jdn, tenGod, STEM_EL, BR_EL, ELS, EL_HANJA, ANIMALS, SAMHAP, mod, elIdx, gzName, gzKr, STEM_HAP, CHUNG, isHap, isWonjin, isHyung, banhap} from "./engine.js";
import {lifeElements, evalMonth, evalDaeun} from "./interpret.js";
import ILJU from "./ilju.js";
import {STEM_PAIR, VIEW, TALK, MONEY, LEAD, EMO, FIX, BOTH_MISSING, BOTH_EXCESS} from "./gunghap_texts2.js";
import {shareCardHTML, wireShareCard, scrollToResult} from "./share.js";
import {buildNav} from "./resultnav.js";
import {emphasize} from "./emph.js";
import {J} from "./util.js";
import {radarSVG, heartsHTML} from "./charts.js";
import {REL, REL_ADVICE, STEM_ICON, STEM_IMG, TYPE_TAG, DATE_EL, FIGHT, WORDS} from "./gunghap_texts3.js";
import {markTerms, glossarySection, initTermTips} from "./glossary.js";
import {glyphBox, dots} from "./render.js";
import {personFormHTML, initPerson, readPerson, fillPerson, chartInput, periodMonths, encodeShare, decodeShare, shareLink} from "./person.js";
import {saveGunghap, renderHistory, lastMe} from "./history.js";
import {initTheme} from "./theme.js";
import {showLoading} from "./loading.js";
import {track, trackVisit, personInfo} from "./stats.js";
import {PLACES} from "./person.js";
import {CHARS} from "./character_data.js";
import {charKey} from "./character.js";
import {pairSinsalHTML} from "./sinsal.js";
import {stemRelation, branchRelation, elementCount, W_CDF, SCORE_BANDS, scoreFromPct} from "./gh_score.js";
export {SCORE_BANDS};
import {talkCards} from "./gunghap_talk.js";
import {STEM_REL, HAP_KIND, SPOUSE_STAR, DAY_BR, YEAR_BR, COMPLEMENT, ADVICE, GH_CLOSING, GRADE} from "./gunghap_texts.js";

// 이름 자리: 공유 이미지·스토리에서 '가리기'를 켜면 이름 대신 '첫 번째 분' 같은 말이 보이게 (2026-10-20)
const pvN=(nm,alt)=>nm===alt?nm:`<span class="pv-name">${nm}</span><span class="pv-alt">${alt}</span>`;
const fill=(t,v)=>t.replace(/\{(\w+)\}/g,(_,k)=>v[k]??"");

// 점수 공식(일간·지지 관계, W_CDF, 점수 변환)은 js/gh_score.js — 찰떡 상대 찾기(js/match.js)와 함께 씀
// 연애 중 보너스(사귄 기간별): 사주 점수는 그대로 두고 재미로 더해 줌, 최대 100점
export const DATING_BONUS={1:[2,"설렘 버프","아직 서로 신기한 시기라 사주도 눈감아 줬어요"],2:[3,"콩깍지 보너스","콩깍지가 씌면 단점도 귀여워 보이는 법이죠"],3:[4,"서로 길들인 보너스","싸워도 다시 만나는 데는 다 이유가 있어요"],4:[5,"세월이 증명한 보너스","사주가 뭐라 하든 시간이 이미 답을 냈어요"]};
// 같은 w끼리는 두 사람 생년월일로 만든 고정 값으로 고르게 나눠 같은 두 사람은 늘 같은 점수가 나오게 함
function pairFrac(fa,fb){
  const k=[fa,fb].map(f=>{const r=f.raw||{}; return [r.y,r.m,r.d,r.t,r.g,r.c,r.lp,r.p].join(",");}).sort().join("|");
  let h=2166136261; for(let i=0;i<k.length;i++){ h^=k.charCodeAt(i); h=Math.imul(h,16777619); }
  return ((h>>>0)%100000)/100000;
}
function percentile(w,fa,fb){
  let row=W_CDF[0]; for(const x of W_CDF) if(Math.abs(x[0]-w)<Math.abs(row[0]-w)) row=x;
  return row[1]+(row[2]-row[1])*pairFrac(fa,fb);
}
export function compute(fa,fb,relKey="lover",dating=0){
  const ca=computeChart(chartInput(fa)), cb=computeChart(chartInput(fb));
  const aa=analyze(ca), ab=analyze(cb);
  const la=lifeElements(ca,aa), lb=lifeElements(cb,ab);
  const A=fa.name?esc(fa.name)+"님":"첫 번째 분", B=fb.name?esc(fb.name)+"님":"두 번째 분";

  // 1. 성격 궁합 (일간)
  let rel=stemRelation(ca,cb), P=A, Q=B;
  if(rel==="controlled"){rel="controls";P=B;Q=A;}  // B가 A를 다잡는 경우 → 주어를 B로
  if(rel==="given"){rel="gives";P=B;Q=A;}
  let stemText=fill(STEM_REL[rel],{A:P,B:Q});
  if(rel==="hap") stemText+=" "+HAP_KIND[Math.min(ca.dayP.s,cb.dayP.s)%5];
  // P가 Q를 다잡는 관계에서 P가 남성, Q가 여성이면 전통적인 부부의 별(남성의 재성 = 여성의 관성)
  const pf=P===A?fa:fb, qf=P===A?fb:fa;
  const spouse=relKey==="lover"&&rel==="controls"&&pf.gender==="M"&&qf.gender==="F";
  if(spouse) stemText+=" "+fill(SPOUSE_STAR.M,{A:P,B:Q});
  const pScore={hap:5,gives:4,same:4,controls:spouse?4:2}[rel];

  // 2. 생활 궁합 (일지)
  const dRel=branchRelation(ca.dayP.b,cb.dayP.b,false);
  const lScore={hap:5,banhap:4,none:3,same:3,hyung:2,wonjin:2,chung:1}[dRel];

  // 3. 띠 궁합 (년지)
  const yRel=branchRelation(ca.yearP.b,cb.yearP.b,true);
  const yScore={samhap:5,hap:5,same:4,none:3,hyung:2,wonjin:2,chung:2}[yRel];
  const yText=fill(YEAR_BR[yRel],{a:ANIMALS[ca.yearP.b],b:ANIMALS[cb.yearP.b]});

  // 4. 서로 채워 주는 기운
  const ea=la.good.find(e=>elementCount(ab,e)>=2), eb=lb.good.find(e=>elementCount(aa,e)>=2);
  const EH=e=>`${e}(${EL_HANJA[e]})`;
  let cKey,cText;
  if(ea&&eb){cKey="both"; cText=fill(COMPLEMENT.both,{A,B,ea:EH(ea),eb:EH(eb)});}
  else if(ea){cKey="one"; cText=fill(COMPLEMENT.one,{A,B,ea:EH(ea)});}
  else if(eb){cKey="one"; cText=fill(COMPLEMENT.one,{A:B,B:A,ea:EH(eb)});}
  else {cKey="none"; cText=COMPLEMENT.none;}
  const cScore={both:5,one:4,none:2}[cKey];

  // 영역별 가중 평균(1.7~5) → 전체 중 백분위 → 목표 비율에 맞춘 점수(40~98)
  const w=pScore*0.30+lScore*0.30+yScore*0.15+cScore*0.25;
  const pct=percentile(w,fa,fb), base=scoreFromPct(pct);
  const db=relKey==="lover"&&dating?DATING_BONUS[dating]:null;
  const bonus=db?db[0]:0, total=Math.min(100,base+bonus);
  const top=Math.max(1,Math.round((1-pct)*100));   // 상위 몇 %
  const grade=GRADE.find(([min])=>total>=min)[1];
  const parts={성격:pScore,생활:lScore,띠:yScore,보완:cScore};
  const weakest=Object.entries(parts).sort((x,y)=>x[1]-y[1])[0][0];

  // 5. 함께하기 좋은 달: 두 사람 연애운 합이 높은 달
  const months=periodMonths();
  const mk=REL[relKey].monthKey; // 연인은 연애운, 동료는 일·재물운, 친구·가족은 세 가지 평균
  const val=ev=>mk==="avg"?Math.round((ev.l+ev.w+ev.h)/3):ev[mk];
  const mrows=months.map(mo=>{const a=val(evalMonth(ca,aa,mo,fa.gender)), b=val(evalMonth(cb,ab,mo,fb.gender)); return {mo,a,b,m:Math.round((a+b)/2)};});
  const both=mrows.filter(x=>x.a>=3&&x.b>=3).sort((x,y)=>(y.a+y.b)-(x.a+x.b)).slice(0,3).sort((x,y)=>x.mo.start-y.mo.start);

  const pStem=P===A?ca.dayP.s:cb.dayP.s, qStem=P===A?cb.dayP.s:ca.dayP.s;
  return {base,bonus,db,dating,relKey,pStem,qStem,fa,fb,ca,cb,aa,ab,months:mrows,A,B,total,w,top,grade,parts,weakest,stemText,dText:DAY_BR[dRel],yText,cText,both,rel,dRel,yRel,cKey};
}


// ---------- 궁합 추가 기능 ----------
const WEEK=["일","월","화","수","목","금","토"];

// 앞으로 45일 중 두 사람 모두에게 좋은 날 (날마다 바뀌는 기운 '일진'과 각자의 일지·일간·필요한 오행을 비교)
function goodDays(r){
  const people=[{ch:r.ca,le:lifeElements(r.ca,r.aa),nm:r.A},{ch:r.cb,le:lifeElements(r.cb,r.ab),nm:r.B}];
  const now=new Date(Date.now()+9*3600000), out=[];
  for(let i=1;i<=45;i++){
    const d=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()+i));
    const di=mod(jdn(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate())+49,60), s=di%10, b=di%12;
    let total=0, bad=false; const why=[];
    people.forEach(p=>{
      let sc=0; const db=p.ch.dayP.b;
      if(isHap(b,db)){sc+=2; why.push("hap");} else if(banhap(b,db)){sc+=1; why.push("ban");}
      if(CHUNG(b,db)){sc-=3; bad=true;} if(isWonjin(b,db)||(b!==db&&isHyung(b,db))) sc-=1;
      if(STEM_HAP(s,p.ch.dayP.s)){sc+=1; why.push("stem");}
      [STEM_EL[s],BR_EL[b]].forEach(e=>{ if(p.le.good.includes(e)){ sc+=0.5; why.push("el"); } });
      if(sc<0) bad=true; total+=sc;
    });
    if(!bad&&total>=2) out.push({d,s,b,total,why});
  }
  return out.sort((x,y)=>y.total-x.total||x.d-y.d).slice(0,5).sort((x,y)=>x.d-y.d);
}
function goodDaysHTML(r){
  const days=goodDays(r);
  if(!days.length) return `<p>앞으로 한 달 반 동안은 두 사람 모두에게 특별히 좋은 날이 뚜렷하지 않아요. 날짜보다 함께하는 마음이 더 중요한 시기예요.</p>`;
  const reason=x=>{
    const hap=x.why.filter(w=>w==="hap").length, el=x.why.includes("el"), st=x.why.includes("stem");
    return hap>=2?["💞","두 사람 모두와 합"]:hap?["🤝","한 사람과 합"]:st?["🧲","서로 끌리는 날"]:el?["🍀","힘이 되는 기운"]:["☕","편안한 날"];
  };
  const stars=t=>"★".repeat(t>=5?3:t>=3.5?2:1);
  // 달력 칸 모양 (2026-11-12 운영자 '글이 너무 많음'): 날짜 크게 + 짧은 이유
  return `<ul class="gh-days cal">${days.map(x=>{ const [ic,w]=reason(x); return `<li><span class="gd-m">${x.d.getUTCMonth()+1}월</span><b class="gd-d">${x.d.getUTCDate()}</b><span class="gd-w">${WEEK[x.d.getUTCDay()]}요일</span>
    <span class="gd-star" aria-label="좋음 정도">${stars(x.total)}</span><span class="gd-why">${ic} ${w}</span><span class="hanja gd-gz">${STEMS[x.s]}${BRANCHES[x.b]}일</span></li>`; }).join("")}</ul>
    <p class="small gd-note">★이 많을수록 더 좋은 날이에요. 💞 두 사람의 배우자 자리와 합 · 🤝 한 사람과 합 · 🧲 서로 끌어당기는 기운 · 🍀 두 사람에게 힘이 되는 기운</p>`;
}

// 띠 궁합표 (12 × 12), 두 사람 칸 강조
function ddiTableHTML(ya,yb){
  const SYM={samhap:["◎","삼합"],hap:["◎","육합"],same:["○","같은 띠"],none:["○","무난"],hyung:["△","형"],wonjin:["△","원진"],chung:["✕","충"]};
  const head=`<tr><th></th>${ANIMALS.map((a,j)=>`<th class="${j===yb?"me":""}">${a}</th>`).join("")}</tr>`;
  const rows=ANIMALS.map((a,i)=>`<tr><th class="${i===ya?"me":""}">${a}</th>${ANIMALS.map((_,j)=>{const [s,t]=SYM[branchRelation(i,j,true)]; const on=(i===ya&&j===yb)||(i===yb&&j===ya); return `<td class="dt-${s==="◎"?"good":s==="✕"?"bad":s==="△"?"meh":"ok"}${on?" on":""}" title="${a}띠 × ${ANIMALS[j]}띠: ${t}">${s}</td>`;}).join("")}</tr>`).join("");
  return `<details class="ddi-wrap"><summary>12띠 궁합표 펼쳐 보기</summary>
    <div class="ddi-scroll"><table class="ddi">${head}${rows}</table></div>
    <p class="small">◎ 잘 맞음(삼합·육합) · ○ 무난 · △ 사소한 마찰(형·원진) · ✕ 부딪힘(충) · 빨간 테두리가 두 사람 칸이에요.</p></details>`;
}

function pillarsMini(ch){
  const cols=[ch.hourP,ch.dayP,ch.monthP,ch.yearP];
  return `<div class="gh-pillars">${cols.map((p,i)=>p?`<div>${glyphBox(p.s,true,"xs"+(i===1?" meglyph":""))}${glyphBox(p.b,false,"xs")}</div>`:`<div><div class="glyph xs empty"></div><div class="glyph xs empty"></div></div>`).join("")}</div>`;
}

// ---------- 풀이에 쓰는 작은 판정들 ----------
const firstSentences=(t,n)=>(t||"").split(/(?<=요\.)\s+/).slice(0,n).join(" ");
const lvl=n=>n>=2?"H":"L";
const pairKey=(a,b)=>[a,b].sort((x,y)=>STEMS.indexOf(x)-STEMS.indexOf(y)).join(""); // 甲乙丙… 순서
const strengthKey=(x,y)=>x==="중화"||y==="중화"?"MX":x==="신강"&&y==="신강"?"SS":x==="신약"&&y==="신약"?"WW":"SW";
function emoType(an){ // E 표현형(불·나무) / I 내면형(물·쇠) / S 안정형(흙)
  const c=an.count, e=c.화+c.목, i=c.수+c.금, s=c.토;
  if(s>e&&s>i) return "S";
  return e>i?"E":i>e?"I":"S";
}
const emoKey=(x,y)=>{ const o="EIS"; return [x,y].sort((p,q)=>o.indexOf(p)-o.indexOf(q)).join(""); };
const SEASON_NAME=s=>s;
const DREL_TAG={hap:"찰떡 맞물림",banhap:"반쯤 맞물림",same:"닮은꼴",none:"무난한 사이",chung:"부딪히는 자리",wonjin:"서운함 주의",hyung:"고치려 들기 쉬움"};

const EL_IMG={목:"wood",화:"fire",토:"earth",금:"metal",수:"water"};
export function elementBars(an,title,total){
  // 2026-11-12 디자인 보완: 오행 그림 아이콘·굵은 막대·'없음' 표시, 합계 카드는 가장 많은/적은 기운 표시
  const cs=ELS.map(e=>an.count[e]), max=Math.max(1,...cs), mn=Math.min(...cs), nOf=v=>cs.filter(x=>x===v).length;
  const hiOk=max>mn&&nOf(max)<=2, loOk=mn<max&&nOf(mn)===1;
  return `<div class="bars gh-bars${total?" total":""}"><div class="gh-bt">${title}</div>${ELS.map(e=>{ const c=an.count[e];
    return `<div class="bar${c===0?" zero":""}"><span class="bl"><img src="img/el/${EL_IMG[e]}.png" alt="" width="20" height="20">${e} <span class="hanja">${EL_HANJA[e]}</span></span>
    <span class="bt"><i class="el-${e}" style="width:${Math.max(c?8:0,c/max*100)}%"></i></span><b>${c===0?"없음":c}${total&&hiOk&&c===max?'<em class="eb-tag hi">많음</em>':total&&loOk&&c===mn?'<em class="eb-tag lo">적음</em>':""}</b></div>`; }).join("")}</div>`;
}

// 두 사람 대운이 함께 순탄한 시기 (앞으로 40년, 대운 점수 4 이상이 겹치는 해)
function daeunOverlap(r){
  const now=new Date(Date.now()+9*3600000).getUTCFullYear();
  const score=(ch,an,f)=>{
    const le=lifeElements(ch,an), by=f.solarDate.y, out={};
    ch.daeun.forEach(d=>{ const e=evalDaeun(ch,an,le,d,f.gender); for(let y=by+d.age;y<by+d.age+10;y++) out[y]=e.score; });
    return out;
  };
  const a=score(r.ca,r.aa,r.fa), b=score(r.cb,r.ab,r.fb);
  const runs=[]; let st=null;
  for(let y=now;y<=now+40;y++){
    const ok=(a[y]||0)>=4&&(b[y]||0)>=4;
    if(ok&&st===null) st=y;
    if((!ok||y===now+40)&&st!==null){ runs.push([st,ok?y:y-1]); st=null; }
  }
  return runs.filter(([s,e])=>e-s>=1).slice(0,3);
}

export function renderResult(r){
  const A=r.A, B=r.B, ds=r.ca.dayP.s, dsB=r.cb.dayP.s;
  const hearts=r.total>=90?5:r.total>=80?4:r.total>=70?3:r.total>=60?2:1;   // 점수 하트 5개 (2026-11-11 운영자 C+A안)
  const avgScore=SCORE_BANDS.reduce((t,[b,sh])=>t+(b+5)*sh,0)/SCORE_BANDS.reduce((t,[,sh])=>t+sh,0);   // 점수 분포로 잰 평균 (약 79점)
  const sec=(id,h,body)=>`<section class="gh-sec" id="${id}"><div class="wrap"><h2>${h}</h2>${body}</div></section>`;
  const blk=(h,body,score)=>`<div class="dt-block"><h3>${h}${score?` <span class="gh-dots">${dots(score)}</span>`:""}</h3>${body}</div>`;
  const P=arr=>arr.filter(Boolean).map(t=>`<p>${t}</p>`).join("");
  // 카드 + 접기 (2026-11-12 운영자 '생활 궁합부터 글이 너무 많음'): 첫 문장만 보이고 나머지는 '자세히'
  const split=t=>{ const ss=(t||"").split(/(?<=요\.)\s+/); return [ss[0]||"",ss.slice(1).join(" ")]; };
  const nmA=A.replace(/님$/,""), nmB=B.replace(/님$/,"");
  const who=(la,lb)=>`<span class="lf-p"><i class="pd pd-a"></i>${nmA} <b>${la}</b></span><span class="lf-p"><i class="pd pd-b"></i>${nmB} <b>${lb}</b></span>`;
  const card=(ic,title,chips,text,score)=>{ const [h,rest]=split(text); return `<div class="lf-c"><div class="lf-h"><span class="lf-ic">${ic}</span><b>${title}</b></div>${chips||score?`<div class="lf-who">${chips}${score?`<span class="gh-dots">${dots(score)}</span>`:""}</div>`:""}<p class="lf-sum">${h}</p>${rest?`<details class="lf-more"><summary>자세히</summary><p>${rest}</p></details>`:""}</div>`; };
  const ym=mo=>`${String(mo.calYear).slice(2)}년 ${mo.calMonth}월`;

  // 두 사람 소개
  const intro=(f,ch,nm)=>{
    const il=ILJU[gzName(ch.dayP)]||{};
    return `<div class="gh-person"><h3>${nm} <span class="small">${gzKr(ch.dayP)}(${gzName(ch.dayP)}) 일주 · ${f.gender==="M"?"남성":"여성"} · ${ANIMALS[ch.yearP.b]}띠</span></h3>
      <p class="lf-sum">${firstSentences(il.n,1)}</p><details class="lf-more"><summary>더 읽기</summary><p>${(il.n||"").split(/(?<=요\.)\s+/).slice(1,3).join(" ")}</p>${r.relKey==="lover"?`<p class="gh-love"><b>연애할 때는</b> ${firstSentences(il[f.gender==="M"?"m":"f"],2)}</p>`:""}</details></div>`;
  };

  // 성격 궁합
  const pair=STEM_PAIR[pairKey(STEMS[ds],STEMS[dsB])]||"";
  const viewAB=fill(VIEW[tenGod(ds,dsB)],{A,B}), viewBA=fill(VIEW[tenGod(dsB,ds)],{A:B,B:A});

  // 오행
  const la=lifeElements(r.ca,r.aa), lb=lifeElements(r.cb,r.ab);
  const sum={}; ELS.forEach(e=>sum[e]=r.aa.count[e]+r.ab.count[e]);
  const bothMissing=ELS.filter(e=>!r.aa.count[e]&&!r.ab.count[e]);
  const bothExcess=ELS.filter(e=>r.aa.count[e]>=3&&r.ab.count[e]>=3);
  const fills=[];
  r.aa.missing.forEach(e=>{ if(r.ab.count[e]>=1) fills.push(`${A}에게 없는 ${e}(${EL_HANJA[e]}) 기운을 ${B}이 가지고 있어요.`); });
  r.ab.missing.forEach(e=>{ if(r.aa.count[e]>=1) fills.push(`${B}에게 없는 ${e}(${EL_HANJA[e]}) 기운을 ${A}이 가지고 있어요.`); });
  const elText=P([r.cText, fills.length?fills.join(" ")+" 함께 있으면 서로의 빈자리가 자연스럽게 채워져요.":"", ...bothMissing.map(e=>BOTH_MISSING[e]), ...bothExcess.slice(0,1).map(e=>BOTH_EXCESS[e])]);

  // 생활 궁합
  const talk=TALK[[lvl(r.aa.groups.식상),lvl(r.ab.groups.식상)].sort().join("")];
  const money=MONEY[[lvl(r.aa.groups.재성),lvl(r.ab.groups.재성)].sort().join("")];
  const lead=LEAD[strengthKey(r.aa.strength,r.ab.strength)];
  const emo=EMO[emoKey(emoType(r.aa),emoType(r.ab))];

  const RL=REL[r.relKey];
  // 유형 이름: 키워 주는 쪽·다듬는 쪽을 앞에
  const sP=STEMS[r.pStem], sQ=STEMS[r.qStem], imgP=STEM_IMG[sP], imgQ=STEM_IMG[sQ];
  const typeName=r.rel==="same"&&sP===sQ?`두 ${imgP} ${RL.pair}`:`${imgP}${J(imgP,"과","와")} ${imgQ} ${RL.pair}`;
  // 케미 그래프 점수
  const tk=[lvl(r.aa.groups.식상),lvl(r.ab.groups.식상)].sort().join(""), mk2=[lvl(r.aa.groups.재성),lvl(r.ab.groups.재성)].sort().join("");
  const ek=emoKey(emoType(r.aa),emoType(r.ab)), lk=strengthKey(r.aa.strength,r.ab.strength);
  // (2026-11-08 운영자 의견 '92점인데 케미 그래프가 약해 보임') 영역 점수(1~5)를 궁합 점수 높이에 맞춰 한꺼번에 올리거나 내려서 보여 줌
  // 궁합 점수 40~98점 → 영역 평균 목표 1~5점, 모양(어느 쪽이 더 좋은지)은 그대로. 계산(약한 영역·다툼 포인트)은 원래 점수로 함
  const raw=[r.parts.성격,r.parts.생활,{HH:4,HL:5,LL:3}[tk],{HH:4,HL:4,LL:3}[mk2],{EE:3,EI:4,ES:5,II:3,IS:4,SS:4}[ek],r.parts.띠];
  const shift=Math.max(-1.5,Math.min(1.5,1+(r.base-40)/58*4-raw.reduce((x,y)=>x+y,0)/raw.length));
  const adj=v=>Math.max(1,Math.min(5,Math.round(v+shift))), sh=k=>adj(r.parts[k]);
  const axes=["성격","생활","대화","돈","감정","띠"].map((k,i)=>({k,v:adj(raw[i])}));
  const strong=axes.filter(a=>a.v>=4).map(a=>a.k), weak=axes.filter(a=>a.v<=2).map(a=>a.k);
  const chemText=`${strong.length?`<b>${strong.join("·")}</b> 쪽이 특히 잘 맞아요.`:"전체적으로 고르게 어울려요."} ${weak.length?`<b>${weak.join("·")}</b> 쪽은 서로 맞춰 가면 좋아요.`:""}`;
  // 부딪힐 때: 해당하는 것 중 앞에서 3개
  const fk=[];
  if(["chung","wonjin","hyung"].includes(r.dRel)) fk.push("day_"+r.dRel);
  fk.push({SS:"lead_ss",SW:"lead_sw",WW:"lead_ww"}[lk]);
  fk.push({EE:"emo_ee",EI:"emo_ei",II:"emo_ii"}[ek]);
  fk.push({LL:"talk_ll",HH:"talk_hh"}[tk]); fk.push({HH:"money_hh",LL:"money_ll"}[mk2]);
  if(r.aa.count.화>=3&&r.ab.count.화>=3) fk.push("fire"); if(r.aa.count.금>=3&&r.ab.count.금>=3) fk.push("metal");
  fk.push("generic_tired","generic_time");
  const fights=[...new Set(fk.filter(Boolean))].slice(0,3).map(k=>FIGHT[k]);
  const fightHTML=`<ol class="gh-fight">${fights.map((f,i)=>`<li><span class="gf-n">${i+1}</span><p class="gf-when"><b>이럴 때 부딪혀요</b>${f.when}</p><p class="gf-fix"><b>이렇게 풀어요</b>${f.fix}</p></li>`).join("")}</ol>`;
  const elA=STEM_EL[ds], elB=STEM_EL[dsB];
  const talk3=talkCards(r,elB,B);   // 궁합 대화 카드 (js/gunghap_talk.js)
  const wordsHTML=`<div class="gh-words">
    <div><h4>${A}이 ${B}에게</h4><p><b>하면 좋은 말</b> ${WORDS[elB].good}</p><p><b>피할 말</b> ${WORDS[elB].avoid}</p></div>
    <div><h4>${B}이 ${A}에게</h4><p><b>하면 좋은 말</b> ${WORDS[elA].good}</p><p><b>피할 말</b> ${WORDS[elA].avoid}</p></div></div>`;
  // 함께하면 좋은 것: 두 사람에게 필요한 오행
  const need={}; [...la.good,...lb.good].forEach(e=>need[e]=(need[e]||0)+1);
  const recEl=Object.entries(need).sort((x,y)=>y[1]-x[1])[0][0], de=DATE_EL[recEl];
  const recHTML=`<p>두 사람에게 힘이 되는 <b>${recEl}(${EL_HANJA[recEl]})</b> 기운을 함께 채우면 좋아요.</p>
    <div class="rc-grid">${[["📍","장소",de.place],["🎯","활동",de.act],["🎨","색",de.color],["🍽️","음식",de.food]].map(([ic,t,v])=>`<div class="rc-c"><span class="rc-ic">${ic}</span><b>${t}</b><div class="rc-ch">${String(v).split(/,\s*/).map(x=>`<span>${x}</span>`).join("")}</div></div>`).join("")}</div>`;

  // 앞으로의 흐름: 월별 연애운 나란히
  const months=r.months;
  const cls=v=>`h${v}`;
  const head=`<tr><th></th>${months.map(x=>`<th>${String(x.mo.calYear).slice(2)}.${x.mo.calMonth}월</th>`).join("")}</tr>`;
  const row=(nm,key,dot)=>`<tr class="${key==="m"?"together":""}"><th class="row">${dot}${nm}</th>${months.map(x=>`<td class="${cls(x[key])}${key==="m"&&x.a>=3&&x.b>=3&&x.m>=4?" star":""}">${x[key]}</td>`).join("")}</tr>`;
  const heat=`<div class="heat-scroll"><table class="heat" style="min-width:${80+months.length*46}px">${head}${row(A.replace(/님$/,""),"a",'<i class="pd pd-a"></i>')}${row(B.replace(/님$/,""),"b",'<i class="pd pd-b"></i>')}${row("함께","m",'<span class="hr-ic">💞</span>')}</table></div>`;
  const bothText=r.both.length?`두 사람의 ${RL.monthName}이 함께 올라가는 달은 ${r.both.map(x=>ym(x.mo)).join(", ")}이에요. 여행이나 기념일, 중요한 대화를 이 무렵에 계획해 보세요.`
    :`앞으로의 달 중에는 두 사람의 ${RL.monthName}이 함께 크게 오르는 달이 뚜렷하지 않아요. 특별한 날을 기다리기보다 평소의 작은 표현을 꾸준히 이어 가는 게 좋아요.`;
  const ov=daeunOverlap(r);
  const ovText=ov.length?`10년 단위의 큰 흐름(대운)으로 보면 ${ov.map(([s,e])=>`${s}~${e}년`).join(", ")}에 두 사람 모두 순탄한 시기가 겹쳐요. 이사, 결혼, 새 출발처럼 큰 계획을 함께 세우기 좋은 때예요.`
    :"10년 단위의 큰 흐름(대운)에서는 두 사람의 좋은 시기가 서로 엇갈리는 편이에요. 한 사람이 힘든 시기에 다른 사람이 받쳐 줄 수 있다는 뜻이기도 하니, 번갈아 기대며 가면 돼요.";

  const res=$("#result");
  res.innerHTML=`
  <section class="r-hero" id="gh-top"><div class="wrap"><div class="top-card gh-top-card">
    <div class="tc-char"><span class="ch-tile gh-pair-tile"><span class="pt1">${STEM_ICON[sP]}</span><span class="pt2">${STEM_ICON[sQ]}</span></span><div class="tc-ch-tx"><p class="tc-k">💞 우리 커플 유형</p><p class="tc-name">${typeName}</p><p class="tc-one">${TYPE_TAG[r.rel]}</p></div></div>
    <p class="who">${RL.n} 궁합 · ${pvN(A,"첫 번째 분")} × ${pvN(B,"두 번째 분")}</p>
    <h2 class="big">두 사람은 ${r.grade}이에요</h2>
    <div class="gh-scorebox gh-sv">
      <div class="sv-num"><b>${r.total}</b><small>점</small><span class="sv-stamp">상위<b>${r.top}%</b></span></div>
      <div class="sv-hearts">${heartsHTML(hearts)}</div>
      <div class="sv-track"><span class="sv-avg" style="left:${((avgScore-50)/50*100).toFixed(1)}%"><em>평균 ${Math.round(avgScore)}</em></span><span class="sv-pin" style="left:${((Math.min(100,Math.max(50,r.total))-50)/50*100).toFixed(1)}%"></span></div>
      <div class="sv-scale"><span>50</span><span>100</span></div>
      ${r.bonus?`<p class="gh-bonus"><span>사주 궁합 ${r.base}점</span> <b>+ 💕 ${r.db[1]} ${r.bonus}점</b><br><small>${r.db[2]}. (보너스는 재미로 더한 점수예요)</small></p>`:""}
      <button type="button" class="gh-pct-btn" aria-expanded="false" aria-controls="ghPct">📊 점수 분포 자세히 보기</button>
    </div>
    <div class="gh-pct" id="ghPct" hidden>
      <p>${r.bonus?`보너스 빼고 사주 궁합 ${r.base}점 기준으로 `:""}<b>상위 ${r.top}%</b>예요. 궁합을 본 100쌍 중 ${r.top===1?"가장 잘 맞는 1쌍":`약 ${r.top}번째 안에 드는`} 점수예요.</p>
      <div class="gh-dist">${SCORE_BANDS.slice().reverse().map(([b,sh])=>`<div class="gd-row${Math.floor(Math.min(r.base,98)/10)*10===b?" me":""}"><span class="gd-l">${b}점대</span><span class="gd-bar"><i style="width:${sh/Math.max(...SCORE_BANDS.map(x=>x[1]))*100}%"></i></span><span class="gd-v">${Math.round(sh*100)}%</span></div>`).join("")}</div>
      <p class="small">점수 분포는 이렇게 맞춰져 있어요. 내 점수가 속한 줄이 진하게 표시돼요.</p>
    </div>
    <div class="tc-grid gh-grid">
      <div class="tc-box tc-pil gh-pp"><p class="tc-cap">두 사람의 여덟 글자</p>
        <div class="gh-two">
          ${[[r.ca,r.aa,A,"첫 번째 분"],[r.cb,r.ab,B,"두 번째 분"]].map(([c,an,nm,alt])=>{ const ck=CHARS[charKey(c,an)]; const e=STEM_EL[c.dayP.s]; return `<div><div class="cap">${pvN(nm,alt)}</div>${pillarsMini(c)}<p class="gh-me"><span class="gh-me-el el-${e}">${STEMS[c.dayP.s]}</span><span><small>나 · 일간</small><b>${ck?ck.ic+" "+ck.name:""}</b></span></p></div>`; }).join("")}
        </div>
        <p class="note tc-note">테두리 친 글자가 각자의 ‘나’를 뜻하는 일간이에요. 아래는 각자의 사주 캐릭터예요.</p>
      </div>
      <div class="tc-box tc-month gh-areas"><p class="tc-cap">영역별 궁합</p>
        <div class="mf mf4">${[["성격","🧠","성격","love"],["생활","🏠","생활","work"],["띠","🐾","띠","health"],["보완","🤝","서로 채움","fill"]].map(([k,ic,t,c])=>{ const v=sh(k); return `<div class="mf-c mf-${c}${v>=4?" hi":v<=2?" lo":""}"><span class="mf-ic">${ic}</span><b class="mf-t">${t}</b><span class="mf-v">${v}<small>/5</small></span><span class="mf-bar">${[1,2,3,4,5].map(i=>`<i class="${i<=v?"on":""}"></i>`).join("")}</span><em>${["","노력 필요","살살 맞춰요","무난해요","잘 맞아요","찰떡이에요"][v]||""}</em></div>`; }).join("")}</div>
      </div>
    </div>
    <p class="sum-go-t">궁금한 것부터 보기</p>
    <div class="sum-go gh-go">${[["✨","케미","gh-chem"],["🧠","성격","gh-char"],["🏠","생활","gh-life"],["⚡","다툼","gh-fight"],[r.relKey==="lover"?"🎡":"🎁",r.relKey==="lover"?"데이트":"추천","gh-date"],["📈","앞으로 흐름","gh-flow"]].map(([ic,l,id])=>`<button type="button" data-id="${id}">${ic} ${l}</button>`).join("")}</div>
  </div></div></section>
  ${sec("gh-chem","두 사람 케미",`<div class="gh-chem">${radarSVG(axes)}<div><p>${chemText}</p><p class="small">성격·생활·대화·돈·감정·띠 여섯 가지를 1~5점으로 매겼어요. 바깥으로 넓게 퍼질수록 잘 맞아요.</p></div></div>`)}
  ${sec("gh-ss","🔮 두 사람 사이의 신살",pairSinsalHTML(r.ca,r.cb,pvN(A,"첫 번째 분"),pvN(B,"두 번째 분"),r.relKey==="lover"))}
  ${sec("gh-intro","두 사람 소개",`<div class="gh-people">${intro(r.fa,r.ca,A)}${intro(r.fb,r.cb,B)}</div>`)}
  ${sec("gh-char","성격 궁합",blk("타고난 기운의 만남",P([r.stemText])+(pair?`<details class="lf-more big"><summary>두 기운 이야기 더 읽기</summary><p>${pair}</p></details>`:""),sh("성격"))+blk("서로에게 어떤 사람일까",`<div class="lf-grid">${card("👉",`${nmA} → ${nmB}`,"",viewAB)}${card("👈",`${nmB} → ${nmA}`,"",viewBA)}</div>`))}
  ${sec("gh-el","오행 비교",`<div class="gh-elgrid">${elementBars(r.aa,A)}${elementBars(r.ab,B)}${elementBars({count:sum},"🤝 두 사람 합계",true)}</div>`+blk("서로 채워 주는 기운",elText,sh("보완")))}
  ${sec("gh-life","생활 궁합",`<p class="sec-desc">두 사람이 함께 지낼 때의 모습을 여섯 가지로 나눠 봤어요. 카드마다 ‘자세히’를 누르면 더 읽을 수 있어요.</p><div class="lf-grid">
    ${card("🔗",RL.rhythm,`<span class="lf-tag">${DREL_TAG[r.dRel]||"무난"}</span>`,r.dText,sh("생활"))}
    ${card("🗣️","대화 방식",who(...[r.aa,r.ab].map(a=>lvl(a.groups.식상)==="H"?"말로 풀어요":"들어 주는 편")),talk)}
    ${card("💰",RL.money,who(...[r.aa,r.ab].map(a=>lvl(a.groups.재성)==="H"?"돈 감각형":"여유형")),money)}
    ${card("🚩","누가 이끌까",who(...[r.aa,r.ab].map(a=>({신강:"이끄는 쪽",신약:"맞춰 주는 쪽",중화:"균형형"})[a.strength]||"균형형")),lead)}
    ${card("💗","감정 표현",who(...[r.aa,r.ab].map(a=>({E:"바로 표현",I:"속으로 정리",S:"무던함"})[emoType(a)])),emo)}
    ${card("🕊️","다퉜을 때 푸는 법",`<span class="lf-tag">화해 팁</span>`,FIX[r.dRel])}
  </div>`)}
  ${sec("gh-fight","부딪힐 때와 말 한마디",blk("싸움 포인트 TOP 3와 화해법",fightHTML)+`<details class="more"><summary>💬 서로에게 하면 좋은 말 · 피할 말 <i>펼치기</i></summary><div class="more-in">${wordsHTML}</div></details>`)}
  ${sec("gh-talk","💬 서로에게 물어볼 질문",`<p class="sec-desc">점수만 보고 끝내지 말고, 직접 물어보세요. 두 사람 사주를 보고 고른 질문 3개예요.</p>
    <ol class="gh-talk">${talk3.map((t,i)=>`<li><span class="gt-tag">${i+1} · ${t.tag}</span><p class="gt-q">“${t.q}”</p><p class="gt-why">${t.why}</p></li>`).join("")}</ol>
    <button type="button" class="btn gt-copy">💬 질문 복사해서 보내기</button><p class="gt-msg small" role="status"></p>`)}
  ${sec("gh-ddi","첫인상과 띠",blk("띠 궁합",P([r.yText]),sh("띠"))+ddiTableHTML(r.ca.yearP.b,r.cb.yearP.b))}
  ${sec("gh-date",RL.rec,blk(RL.days,goodDaysHTML(r))+blk("추천 장소와 활동",recHTML))}
  ${sec("gh-flow","앞으로의 흐름",`<p class="sec-desc">두 사람의 월별 ${RL.monthName}이에요. 숫자는 별점(1~5)이고 색이 진할수록 좋은 달이에요. ‘함께’는 두 사람 점수의 평균이고, ★은 두 사람 모두 좋은 달이에요.</p>${heat}`+blk("함께하기 좋은 달",P([bothText]))+blk("큰 흐름이 겹치는 시기",P([ovText])))}
  ${sec("gh-advice","두 사람을 위한 조언",P([ADVICE[r.weakest],REL_ADVICE[r.relKey],GH_CLOSING]))}`;
  res.hidden=false;
  { const tb=res.querySelector(".gt-copy"), tm=res.querySelector(".gt-msg");
    if(tb) tb.onclick=async()=>{ const head=r.relKey==="work"?"궁합 보다가 궁금해서요 😊":"우리 궁합 보다가 궁금해졌어 😊";
      const t=head+"\n"+talk3.map((x,i)=>`${i+1}. ${x.q}`).join("\n");
      try{ await navigator.clipboard.writeText(t); tm.textContent="복사했어요! 카톡이나 DM에 붙여 넣어 보내 보세요."; }catch(e){ window.prompt("아래 질문을 복사해 보내세요.",t); }
      track("share",{page:"gunghap·talk"}); }; }
  res.querySelectorAll(".gh-go button").forEach(bt=>bt.onclick=()=>{ const t=document.getElementById(bt.dataset.id); if(t) window.scrollTo({top:t.getBoundingClientRect().top+window.scrollY-60,behavior:"smooth"}); });
  const pb=res.querySelector(".gh-pct-btn"), pp=res.querySelector("#ghPct");
  pb.onclick=()=>{ pp.hidden=!pp.hidden; pb.setAttribute("aria-expanded",String(!pp.hidden)); };

  // 공유 카드(위·아래)와 항목 바로가기
  // 공유: '이름·생년월일 가리고 공유하기' 기본 켬 (2026-10-20, 사주 보기와 같은 방식). 링크엔 이름만 빠지고 생년월일은 담김(결과를 다시 계산해야 해서)
  const hasName=!!(r.fa.name||r.fb.name);
  const priv={hide:true,note:()=>priv.hide?"링크엔 이름이 빠지고 두 사람의 생년월일만 담겨요. 이미지·스토리엔 이름이 안 보여요.":`링크·이미지에 두 사람의 ${hasName?"이름과 ":""}생년월일이 담겨요.`};
  const url=()=>location.origin+location.pathname+"#"+encodeShare(priv.hide?{a:{...r.fa.raw,n:""},b:{...r.fb.raw,n:""}}:{a:r.fa.raw,b:r.fb.raw})+"&r="+r.relKey+(r.bonus?"&c="+r.dating:"");
  const note=priv.note();
  res.querySelector(".r-hero .wrap").insertAdjacentHTML("beforeend",shareCardHTML("shareTop",note,{priv:true}));
  res.insertAdjacentHTML("beforeend",`<section class="share-end"><div class="wrap">${shareCardHTML("shareEnd",note,{priv:true})}</div></section>`);
  // 인스타 스토리 카드 (2026-11-13 운영자 '난잡해 보임' → 결과 첫 카드처럼 정리: 커플 유형·제목·점수·하트·두 사람 여덟 글자·영역별 궁합)
  const storyEl=()=>{
    const top=res.querySelector(".gh-top-card"), q=sel=>top?.querySelector(sel), cl=sel=>q(sel)?.outerHTML||"";
    const box=document.createElement("div"); box.className="story-card v2 gh"+(priv.hide?" pv-off":"");
    box.innerHTML=`<div class="st-head"><span class="st-logo">내팔<b>내본</b></span><span class="st-tag">우리 궁합 카드</span></div>
      <div class="st-body">
        ${cl(".tc-char")}
        <p class="st-who">${q(".who")?.innerHTML||""}</p>
        <h2 class="st-h">${q("h2.big")?.innerHTML||""}</h2>
        <div class="st-score"><b>${r.total}</b><small>점</small><span class="st-stamp">${r.bonus?`💕 +${r.bonus}`:`상위<b>${r.top}%</b>`}</span></div>
        <div class="st-hearts">${q(".sv-hearts")?.innerHTML||""}</div>
        <div class="st-box tc-pil gh-pp"><p class="st-cap">두 사람의 여덟 글자</p>${cl(".gh-two")}</div>
        <div class="st-box"><p class="st-cap">영역별 궁합</p>${cl(".mf.mf4")}</div>
      </div>
      <div class="st-foot"><p class="st-ask">태그하고 올리면 스토리에서 소개해 드려요 💕</p><span class="st-ig">@naepalnaebon_official</span><p class="st-url">우리도 궁합 보기 · naepalnaebon.vercel.app</p></div>`;
    document.body.appendChild(box); return box;
  };
  const opts={storyEl,url,priv,get title(){ return priv.hide||!hasName?`우리 궁합 ${r.total}점`:`${r.A}과 ${r.B}의 궁합 ${r.total}점`; },kakaoDesc:`${typeName} · ${r.grade}`,ogImage:location.origin+"/og-gunghap.png",imageEl:res.querySelector(".r-hero"),fileName:"gunghap_result",onShare:m=>track("share",{page:"gunghap·"+m})};
  wireShareCard($("#shareTop"),opts); wireShareCard($("#shareEnd"),opts);
  emphasize(res);   // 긴 문단 요점 굵게·할 일 형광펜 (용어 밑줄보다 먼저)
  const terms=markTerms(res);
  if(terms.length){ res.querySelector(".share-end").insertAdjacentHTML("beforebegin",glossarySection(terms));
    const w=res.querySelector("#glossary .wrap"), d=document.createElement("details"); d.className="more gl-more"; d.innerHTML=`<summary>📚 풀이에 나온 용어 <i>펼치기</i></summary>`; [...w.children].filter(x=>x.tagName!=="H2").forEach(x=>d.appendChild(x)); w.appendChild(d); }
  initTermTips();
  const L={"gh-top":"점수","gh-chem":"케미","gh-ss":"신살","gh-intro":"소개","gh-char":"성격","gh-el":"오행","gh-life":"생활","gh-fight":"다툼","gh-talk":"질문","gh-ddi":"띠","gh-date":r.relKey==="lover"?"데이트":"추천","gh-flow":"흐름","gh-advice":"조언"};
  if(terms.length) L.glossary="용어";
  buildNav(res,Object.entries(L).map(([id,label])=>({el:document.getElementById(id),label})));
  scrollToResult(res);
}

const GH_STEPS=["두 사람의 절기를 계산하는 중","각자의 사주 여덟 글자를 세우는 중","타고난 기운끼리의 관계를 살피는 중","배우자 자리와 띠를 맞춰 보는 중","서로 채워 주는 기운을 찾는 중","궁합 풀이를 쓰는 중"];
let busy=false;
async function run(fromLink){
  if(busy) return;
  const ra=readPerson($("#personA")), rb=readPerson($("#personB"));
  const err=ra.error?"첫 번째 사람: "+ra.error:rb.error?"두 번째 사람: "+rb.error:"";
  $("#err").textContent=err; if(err) return;
  busy=true; $("#go").disabled=true;
  const relKey=document.querySelector("input[name=rel]:checked")?.value||"lover";
  const dating=relKey==="lover"&&$("#ghDating")?.checked?+(document.querySelector("input[name=since]:checked")?.value||1):0;
  const r=compute(ra.f,rb.f,relKey,dating);
  // 통계: score는 보너스 뺀 사주 궁합 점수, 사귀는 중이면 page 끝에 '·사귐(기간)+보너스'를 붙여 구분 (예: gunghap·lover·사귐1~3년+4)
  const SINCE={1:"100일전",2:"1년안",3:"1~3년",4:"3년넘음"};
  if(!fromLink) track("gunghap",{page:"gunghap·"+relKey+(r.bonus?`·사귐${SINCE[r.dating]}+${r.bonus}`:""),...personInfo(ra.f,r.ca,r.aa,ra.f.consent,PLACES),score:r.base,partner:personInfo(rb.f,r.cb,r.ab,ra.f.consent,PLACES)});
  await showLoading(fromLink?3000:6000,GH_STEPS);
  renderResult(r);
  if(!/[&#]adm=1/.test(location.hash)){ saveGunghap(ra.f.raw,rb.f.raw,relKey,dating); renderHistory($("#hist")); }   // 최근 본 결과 (이 기기에만)
  busy=false; $("#go").disabled=false;
}

if($("#personA")){
  $("#personA").innerHTML=personFormHTML("a-",{consent:true});
  $("#personB").innerHTML=personFormHTML("b-");
  initPerson($("#personA"),()=>run());
  initPerson($("#personB"),()=>run());
  $("#go").onclick=()=>run();
  initTheme();
  trackVisit("gunghap");
  const a=decodeShare(location.hash,"a"), b=decodeShare(location.hash,"b");
  const rq=new URLSearchParams(location.hash.slice(1)).get("r");
  if(rq&&REL[rq]){ const el=document.querySelector(`input[name=rel][value=${rq}]`); if(el) el.checked=true; }
  const cq=+new URLSearchParams(location.hash.slice(1)).get("c");
  if(cq>=1&&cq<=4&&$("#ghDating")){ $("#ghDating").checked=true; const el=document.querySelector(`input[name=since][value="${cq}"]`); if(el) el.checked=true; }
  const syncCouple=()=>{ const lover=(document.querySelector("input[name=rel]:checked")?.value||"lover")==="lover";
    if($("#ghCouple")) $("#ghCouple").hidden=!lover; if($("#ghSince")) $("#ghSince").hidden=!$("#ghDating")?.checked; };
  document.querySelectorAll("input[name=rel]").forEach(x=>x.addEventListener("change",syncCouple));
  $("#ghDating")?.addEventListener("change",syncCouple); syncCouple();
  if(a&&b){ fillPerson($("#personA"),a); fillPerson($("#personB"),b); run(true); }
  // 초대 링크(#i=…): 보낸 사람을 두 번째 칸에 채우고, 받은 사람은 첫 번째 칸에 자기 정보만 넣으면 됨
  if(!(a&&b)){ const me=lastMe(); if(me) fillPerson($("#personA"),me); }   // 첫 번째 칸 = 지난번에 넣은 내 정보
  renderHistory($("#hist"));
  const inv=decodeShare(location.hash,"i");
  if(inv&&!a){
    fillPerson($("#personB"),inv);
    const who=inv.n?esc(inv.n)+"님":"친구";
    $("#personA").insertAdjacentHTML("beforebegin",`<div class="invite-banner">💌 <b>${who}</b>이 궁합을 보자고 초대했어요! 아래 첫 번째 칸에 <b>내 정보</b>를 넣고 '궁합 보기'를 눌러 주세요.</div>`);
    setTimeout(()=>$("#personA").querySelector("input")?.focus(),300);
  }
}
