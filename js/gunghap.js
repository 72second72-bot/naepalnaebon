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
import {radarSVG} from "./charts.js";
import {REL, REL_ADVICE, STEM_ICON, STEM_IMG, TYPE_TAG, DATE_EL, FIGHT, WORDS} from "./gunghap_texts3.js";
import {markTerms, glossarySection, initTermTips} from "./glossary.js";
import {glyphBox, dots} from "./render.js";
import {personFormHTML, initPerson, readPerson, fillPerson, chartInput, periodMonths, encodeShare, decodeShare, shareLink} from "./person.js";
import {initTheme} from "./theme.js";
import {showLoading} from "./loading.js";
import {track, trackVisit, personInfo} from "./stats.js";
import {PLACES} from "./person.js";
import {STEM_REL, HAP_KIND, SPOUSE_STAR, DAY_BR, YEAR_BR, COMPLEMENT, ADVICE, GH_CLOSING, GRADE} from "./gunghap_texts.js";

const fill=(t,v)=>t.replace(/\{(\w+)\}/g,(_,k)=>v[k]??"");

// 일간 관계: A 기준
function stemRelation(a,b){
  if(STEM_HAP(a.dayP.s,b.dayP.s)) return "hap";
  const r=mod(elIdx(STEM_EL[b.dayP.s])-elIdx(STEM_EL[a.dayP.s]),5);
  return ["same","gives","controls","controlled","given"][r];
}
// 지지 관계
function branchRelation(x,y,useSamhap){
  if(x===y) return "same";
  if(isHap(x,y)) return "hap";
  if(useSamhap? SAMHAP.some(g=>g.includes(x)&&g.includes(y)) : banhap(x,y)) return useSamhap?"samhap":"banhap";
  if(CHUNG(x,y)) return "chung";
  if(isWonjin(x,y)) return "wonjin";
  if(isHyung(x,y)) return "hyung";
  return "none";
}
// 상대 원국에 내게 힘이 되는 오행이 몇 개 있는지
function elementCount(an,el){ return an.count[el]||0; }

// ===== 궁합 점수 분포 맞추기 (2026-10-08 사용자 결정) =====
// 목표 비율(2026-10-10 넉넉하게 변경): 90점대 12% · 80점대 38% · 70점대 32% · 60점대 13% · 50점대 5% (40점대 없음)
// 영역 가중평균 w가 전체에서 몇 번째인지(백분위)를 구해 위 비율의 점수로 바꾼다.
// W_CDF: 무작위 3만 쌍으로 잰 w별 누적 비율 [w, 이 값 미만 비율, 이 값 이하 비율]
const W_CDF=[[1.7,0,0.0005],[1.85,0.0005,0.0011],[2,0.0011,0.0016],[2.15,0.0016,0.003],[2.2,0.003,0.0053],[2.3,0.0053,0.0095],[2.35,0.0095,0.0145],[2.45,0.0145,0.026],[2.5,0.026,0.0289],[2.6,0.0289,0.0372],[2.65,0.0372,0.0432],[2.75,0.0432,0.0555],[2.8,0.0555,0.0752],[2.9,0.0752,0.091],[2.95,0.091,0.1317],[3.05,0.1317,0.1735],[3.1,0.1735,0.1914],[3.2,0.1914,0.2426],[3.25,0.2426,0.2856],[3.35,0.2856,0.3203],[3.4,0.3203,0.3639],[3.5,0.3639,0.4182],[3.55,0.4182,0.5091],[3.65,0.5091,0.5636],[3.7,0.5636,0.5908],[3.8,0.5908,0.709],[3.85,0.709,0.78],[3.95,0.78,0.8114],[4,0.8114,0.8211],[4.1,0.8211,0.9045],[4.15,0.9045,0.9282],[4.25,0.9282,0.9399],[4.3,0.9399,0.9436],[4.4,0.9436,0.9709],[4.45,0.9709,0.9797],[4.55,0.9797,0.9828],[4.6,0.9828,0.9836],[4.7,0.9836,0.9954],[4.75,0.9954,0.9975],[4.85,0.9975,0.9982],[5,0.9982,1]];
export const SCORE_BANDS=[[50,0.05],[60,0.13],[70,0.32],[80,0.38],[90,0.12]];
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
function scoreFromPct(p){
  let lo=0;
  for(const [base,share] of SCORE_BANDS){
    if(p<lo+share||base===90){ const width=base===90?9:10; return Math.min(98,base+Math.floor(Math.min(0.9999,(p-lo)/share)*width)); }
    lo+=share;
  }
  return 98;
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
  const mrows=months.map(mo=>{const a=val(evalMonth(ca,aa,mo,fa.gender)), b=val(evalMonth(cb,ab,mo,fb.gender)); return {mo,a,b,m:Math.min(a,b)};});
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
    return hap>=2?"두 사람의 배우자 자리와 모두 합을 이루는 날":hap?"한 사람과 합을 이뤄 분위기가 부드러운 날":st?"서로 끌어당기는 기운이 드는 날":el?"두 사람에게 힘이 되는 기운이 드는 날":"무난하고 편안한 날";
  };
  const stars=t=>"★".repeat(t>=5?3:t>=3.5?2:1);
  return `<ul class="gh-days">${days.map(x=>`<li><span class="gd-date">${x.d.getUTCMonth()+1}월 ${x.d.getUTCDate()}일 <small>(${WEEK[x.d.getUTCDay()]})</small></span>
    <span class="gd-star" aria-label="좋음 정도">${stars(x.total)}</span><span class="gd-why">${reason(x)} <span class="hanja">${STEMS[x.s]}${BRANCHES[x.b]}일</span></span></li>`).join("")}</ul>`;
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

function elementBars(an,title){
  const max=Math.max(1,...ELS.map(e=>an.count[e]));
  return `<div class="bars gh-bars"><div class="gh-bt">${title}</div>${ELS.map(e=>`
    <div class="bar"><span class="bl">${e} <span class="hanja">${EL_HANJA[e]}</span></span>
    <span class="bt"><i class="el-${e}" style="width:${an.count[e]/max*100}%"></i></span><b>${an.count[e]}</b></div>`).join("")}</div>`;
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
  const sec=(id,h,body)=>`<section class="gh-sec" id="${id}"><div class="wrap"><h2>${h}</h2>${body}</div></section>`;
  const blk=(h,body,score)=>`<div class="dt-block"><h3>${h}${score?` <span class="gh-dots">${dots(score)}</span>`:""}</h3>${body}</div>`;
  const P=arr=>arr.filter(Boolean).map(t=>`<p>${t}</p>`).join("");
  const ym=mo=>`${String(mo.calYear).slice(2)}년 ${mo.calMonth}월`;

  // 두 사람 소개
  const intro=(f,ch,nm)=>{
    const il=ILJU[gzName(ch.dayP)]||{};
    return `<div class="gh-person"><h3>${nm} <span class="small">${gzKr(ch.dayP)}(${gzName(ch.dayP)}) 일주 · ${f.gender==="M"?"남성":"여성"} · ${ANIMALS[ch.yearP.b]}띠</span></h3>
      <p>${firstSentences(il.n,3)}</p>${r.relKey==="lover"?`<p class="gh-love"><b>연애할 때는</b> ${firstSentences(il[f.gender==="M"?"m":"f"],2)}</p>`:""}</div>`;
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
  const axes=[{k:"성격",v:r.parts.성격},{k:"생활",v:r.parts.생활},{k:"대화",v:{HH:4,HL:5,LL:3}[tk]},{k:"돈",v:{HH:4,HL:4,LL:3}[mk2]},{k:"감정",v:{EE:3,EI:4,ES:5,II:3,IS:4,SS:4}[ek]},{k:"띠",v:r.parts.띠}];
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
  const fightHTML=`<ol class="gh-fight">${fights.map(f=>`<li><p class="gf-when"><b>이럴 때 부딪혀요</b>${f.when}</p><p class="gf-fix"><b>이렇게 풀어요</b>${f.fix}</p></li>`).join("")}</ol>`;
  const elA=STEM_EL[ds], elB=STEM_EL[dsB];
  const wordsHTML=`<div class="gh-words">
    <div><h4>${A}이 ${B}에게</h4><p><b>하면 좋은 말</b> ${WORDS[elB].good}</p><p><b>피할 말</b> ${WORDS[elB].avoid}</p></div>
    <div><h4>${B}이 ${A}에게</h4><p><b>하면 좋은 말</b> ${WORDS[elA].good}</p><p><b>피할 말</b> ${WORDS[elA].avoid}</p></div></div>`;
  // 함께하면 좋은 것: 두 사람에게 필요한 오행
  const need={}; [...la.good,...lb.good].forEach(e=>need[e]=(need[e]||0)+1);
  const recEl=Object.entries(need).sort((x,y)=>y[1]-x[1])[0][0], de=DATE_EL[recEl];
  const recHTML=`<p>두 사람에게 힘이 되는 <b>${recEl}(${EL_HANJA[recEl]})</b> 기운을 함께 채우면 좋아요.</p>
    <dl class="kv"><dt>장소</dt><dd>${de.place}</dd><dt>활동</dt><dd>${de.act}</dd><dt>색</dt><dd>${de.color}</dd><dt>음식</dt><dd>${de.food}</dd></dl>`;

  // 앞으로의 흐름: 월별 연애운 나란히
  const months=r.months;
  const cls=v=>`h${v}`;
  const head=`<tr><th></th>${months.map(x=>`<th>${String(x.mo.calYear).slice(2)}.${x.mo.calMonth}월</th>`).join("")}</tr>`;
  const row=(nm,key)=>`<tr><th class="row">${nm}</th>${months.map(x=>`<td class="${cls(x[key])}">${x[key]}</td>`).join("")}</tr>`;
  const heat=`<div class="heat-scroll"><table class="heat" style="min-width:${80+months.length*46}px">${head}${row(A.replace(/님$/,""),"a")}${row(B.replace(/님$/,""),"b")}${row("함께","m")}</table></div>`;
  const bothText=r.both.length?`두 사람의 ${RL.monthName}이 함께 올라가는 달은 ${r.both.map(x=>ym(x.mo)).join(", ")}이에요. 여행이나 기념일, 중요한 대화를 이 무렵에 계획해 보세요.`
    :`앞으로의 달 중에는 두 사람의 ${RL.monthName}이 함께 크게 오르는 달이 뚜렷하지 않아요. 특별한 날을 기다리기보다 평소의 작은 표현을 꾸준히 이어 가는 게 좋아요.`;
  const ov=daeunOverlap(r);
  const ovText=ov.length?`10년 단위의 큰 흐름(대운)으로 보면 ${ov.map(([s,e])=>`${s}~${e}년`).join(", ")}에 두 사람 모두 순탄한 시기가 겹쳐요. 이사, 결혼, 새 출발처럼 큰 계획을 함께 세우기 좋은 때예요.`
    :"10년 단위의 큰 흐름(대운)에서는 두 사람의 좋은 시기가 서로 엇갈리는 편이에요. 한 사람이 힘든 시기에 다른 사람이 받쳐 줄 수 있다는 뜻이기도 하니, 번갈아 기대며 가면 돼요.";

  const res=$("#result");
  res.innerHTML=`
  <section class="r-hero" id="gh-top"><div class="wrap">
    <p class="who">${RL.n} 궁합 · ${A} · ${gzKr(r.ca.dayP)}(${gzName(r.ca.dayP)}) 일주 &nbsp;×&nbsp; ${B} · ${gzKr(r.cb.dayP)}(${gzName(r.cb.dayP)}) 일주</p>
    <h2 class="big">두 사람은<br>${r.grade}이에요</h2>
    <div class="gh-type"><span class="gt-ic" aria-hidden="true">${STEM_ICON[sP]}${STEM_ICON[sQ]}</span><div><b>${typeName}</b><p>${TYPE_TAG[r.rel]}</p></div></div>
    <div class="gh-score"><b>${r.total}</b><span>점</span></div>
    ${r.bonus?`<p class="gh-bonus"><span>사주 궁합 ${r.base}점</span> <b>+ 💕 ${r.db[1]} ${r.bonus}점</b><br><small>${r.db[2]}. (보너스는 재미로 더한 점수예요)</small></p>`:""}
    <button type="button" class="gh-pct-btn" aria-expanded="false" aria-controls="ghPct">📊 이 점수, 상위 몇 %일까?</button>
    <div class="gh-pct" id="ghPct" hidden>
      <p>${r.bonus?`보너스 빼고 사주 궁합 ${r.base}점 기준으로 `:""}<b>상위 ${r.top}%</b>예요. 궁합을 본 100쌍 중 ${r.top===1?"가장 잘 맞는 1쌍":`약 ${r.top}번째 안에 드는`} 점수예요.</p>
      <div class="gh-dist">${SCORE_BANDS.slice().reverse().map(([b,sh])=>`<div class="gd-row${Math.floor(Math.min(r.base,98)/10)*10===b?" me":""}"><span class="gd-l">${b}점대</span><span class="gd-bar"><i style="width:${sh/Math.max(...SCORE_BANDS.map(x=>x[1]))*100}%"></i></span><span class="gd-v">${Math.round(sh*100)}%</span></div>`).join("")}</div>
      <p class="small">점수 분포는 이렇게 맞춰져 있어요. 내 점수가 속한 줄이 진하게 표시돼요.</p>
    </div>
    <div class="gh-subscores">
      <span>성격 ${dots(r.parts.성격)}</span><span>생활 ${dots(r.parts.생활)}</span><span>띠 ${dots(r.parts.띠)}</span><span>서로 채움 ${dots(r.parts.보완)}</span>
    </div>
    <div class="gh-two">
      <div><div class="cap">${A}</div>${pillarsMini(r.ca)}</div>
      <div><div class="cap">${B}</div>${pillarsMini(r.cb)}</div>
    </div>
    <p class="note">테두리 친 글자가 각자의 ‘나’를 뜻하는 일간이에요. 점수는 성격, 생활, 띠, 서로 채워 주는 기운을 함께 따져 계산했어요.</p>
  </div></section>
  ${sec("gh-chem","두 사람 케미",`<div class="gh-chem">${radarSVG(axes)}<div><p>${chemText}</p><p class="small">성격·생활·대화·돈·감정·띠 여섯 가지를 1~5점으로 매겼어요. 바깥으로 넓게 퍼질수록 잘 맞아요.</p></div></div>`)}
  ${sec("gh-intro","두 사람 소개",`<div class="gh-people">${intro(r.fa,r.ca,A)}${intro(r.fb,r.cb,B)}</div>`)}
  ${sec("gh-char","성격 궁합",blk("타고난 기운의 만남",P([r.stemText,pair]),r.parts.성격)+blk("서로에게 어떤 사람일까",P([viewAB,viewBA])))}
  ${sec("gh-el","오행 비교",`<div class="gh-elgrid">${elementBars(r.aa,A)}${elementBars(r.ab,B)}${elementBars({count:sum},"두 사람 합계")}</div>`+blk("서로 채워 주는 기운",elText,r.parts.보완))}
  ${sec("gh-life","생활 궁합",blk(RL.rhythm,P([r.dText]),r.parts.생활)+blk("대화 방식",P([talk]))+blk(RL.money,P([money]))+blk("누가 이끌까",P([lead]))+blk("감정 표현",P([emo]))+blk("다퉜을 때 푸는 법",P([FIX[r.dRel]])))}
  ${sec("gh-fight","부딪힐 때와 말 한마디",blk("싸움 포인트 TOP 3와 화해법",fightHTML)+blk("서로에게 하면 좋은 말",wordsHTML))}
  ${sec("gh-ddi","첫인상과 띠",blk("띠 궁합",P([r.yText]),r.parts.띠)+ddiTableHTML(r.ca.yearP.b,r.cb.yearP.b))}
  ${sec("gh-date",RL.rec,blk(RL.days,goodDaysHTML(r))+blk("추천 장소와 활동",recHTML))}
  ${sec("gh-flow","앞으로의 흐름",`<p class="sec-desc">두 사람의 월별 ${RL.monthName}이에요. 숫자는 별점(1~5)이고 색이 진할수록 좋은 달이에요. ‘함께’는 두 사람 중 낮은 쪽 점수예요.</p>${heat}`+blk("함께하기 좋은 달",P([bothText]))+blk("큰 흐름이 겹치는 시기",P([ovText])))}
  ${sec("gh-advice","두 사람을 위한 조언",P([ADVICE[r.weakest],REL_ADVICE[r.relKey],GH_CLOSING]))}`;
  res.hidden=false;
  const pb=res.querySelector(".gh-pct-btn"), pp=res.querySelector("#ghPct");
  pb.onclick=()=>{ pp.hidden=!pp.hidden; pb.setAttribute("aria-expanded",String(!pp.hidden)); };

  // 공유 카드(위·아래)와 항목 바로가기
  const url=location.origin+location.pathname+"#"+encodeShare({a:r.fa.raw,b:r.fb.raw})+"&r="+r.relKey+(r.bonus?"&c="+r.dating:"");
  const note="링크에는 두 사람의 입력 정보가 담겨요.";
  res.querySelector(".r-hero .wrap").insertAdjacentHTML("beforeend",shareCardHTML("shareTop",note));
  res.insertAdjacentHTML("beforeend",`<section class="share-end"><div class="wrap">${shareCardHTML("shareEnd",note)}</div></section>`);
  const storyEl=()=>{
    const box=document.createElement("div"); box.className="story-card";
    box.innerHTML=`<div class="sc-head"><span class="sc-brand">내팔<b>내본</b></span><span class="sc-tag">우리 궁합 카드</span></div>
      <div class="sc-body"><p class="sc-who">${RL.n} 궁합 · ${A} × ${B}</p>
      <h2>두 사람은<br>${r.grade}이에요</h2>
      <div class="sc-score"><b>${r.total}</b><span>점</span><em>${r.bonus?`💕 ${r.db[1]} +${r.bonus}`:`상위 ${r.top}%`}</em></div>
      <div class="gh-type"><span class="gt-ic">${STEM_ICON[sP]}${STEM_ICON[sQ]}</span><div><b>${typeName}</b></div></div>
      <div class="sc-two">${res.querySelector(".gh-two")?.innerHTML||""}</div>
      <div class="sc-radar"><p class="sc-cap">두 사람 케미</p>${res.querySelector("#gh-chem svg")?.outerHTML||""}</div></div>
      <div class="sc-foot"><span class="sc-ask">태그하고 올리면 스토리에서 소개해 드려요</span><span class="sc-ig">@naepalnaebon_official</span><span class="sc-url">우리도 궁합 보기 · naepalnaebon.vercel.app</span></div>`;
    document.body.appendChild(box); return box;
  };
  const opts={storyEl,url,title:`${r.A}과 ${r.B}의 궁합 ${r.total}점`,kakaoDesc:`${typeName} · ${r.grade}`,ogImage:location.origin+"/og-gunghap.png",imageEl:res.querySelector(".r-hero"),fileName:"gunghap_result",onShare:m=>track("share",{page:"gunghap·"+m})};
  wireShareCard($("#shareTop"),opts); wireShareCard($("#shareEnd"),opts);
  emphasize(res);   // 긴 문단 요점 굵게·할 일 형광펜 (용어 밑줄보다 먼저)
  const terms=markTerms(res);
  if(terms.length) res.querySelector(".share-end").insertAdjacentHTML("beforebegin",glossarySection(terms));
  initTermTips();
  const L={"gh-top":"점수","gh-chem":"케미","gh-intro":"소개","gh-char":"성격","gh-el":"오행","gh-life":"생활","gh-fight":"다툼","gh-ddi":"띠","gh-date":r.relKey==="lover"?"데이트":"추천","gh-flow":"흐름","gh-advice":"조언"};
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
  const inv=decodeShare(location.hash,"i");
  if(inv&&!a){
    fillPerson($("#personB"),inv);
    const who=inv.n?esc(inv.n)+"님":"친구";
    $("#personA").insertAdjacentHTML("beforebegin",`<div class="invite-banner">💌 <b>${who}</b>이 궁합을 보자고 초대했어요! 아래 첫 번째 칸에 <b>내 정보</b>를 넣고 '궁합 보기'를 눌러 주세요.</div>`);
    setTimeout(()=>$("#personA").querySelector("input")?.focus(),300);
  }
}
