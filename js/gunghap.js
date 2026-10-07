// ===== 궁합 보기 =====
import {$, esc} from "./util.js";
import {computeChart, analyze, STEMS, tenGod, STEM_EL, BR_EL, ELS, EL_HANJA, ANIMALS, SAMHAP, mod, elIdx, gzName, gzKr, STEM_HAP, CHUNG, isHap, isWonjin, isHyung, banhap} from "./engine.js";
import {lifeElements, evalMonth, evalDaeun} from "./interpret.js";
import ILJU from "./ilju.js";
import {STEM_PAIR, VIEW, TALK, MONEY, LEAD, EMO, FIX, BOTH_MISSING, BOTH_EXCESS} from "./gunghap_texts2.js";
import {shareCardHTML, wireShareCard} from "./share.js";
import {buildNav} from "./resultnav.js";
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

export function compute(fa,fb){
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
  const spouse=rel==="controls"&&pf.gender==="M"&&qf.gender==="F";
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

  // 영역별 가중 평균(1.7~5)을 40~98점으로 펼침
  const w=pScore*0.30+lScore*0.30+yScore*0.15+cScore*0.25;
  const total=Math.round(40+Math.max(0,w-1.7)/3.3*58);
  const grade=GRADE.find(([min])=>total>=min)[1];
  const parts={성격:pScore,생활:lScore,띠:yScore,보완:cScore};
  const weakest=Object.entries(parts).sort((x,y)=>x[1]-y[1])[0][0];

  // 5. 함께하기 좋은 달: 두 사람 연애운 합이 높은 달
  const months=periodMonths();
  const mrows=months.map(mo=>{const a=evalMonth(ca,aa,mo,fa.gender).l, b=evalMonth(cb,ab,mo,fb.gender).l; return {mo,a,b,m:Math.min(a,b)};});
  const both=mrows.filter(x=>x.a>=3&&x.b>=3).sort((x,y)=>(y.a+y.b)-(x.a+x.b)).slice(0,3).sort((x,y)=>x.mo.start-y.mo.start);

  return {fa,fb,ca,cb,aa,ab,months:mrows,A,B,total,grade,parts,weakest,stemText,dText:DAY_BR[dRel],yText,cText,both,rel,dRel,yRel,cKey};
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

function renderResult(r){
  const A=r.A, B=r.B, ds=r.ca.dayP.s, dsB=r.cb.dayP.s;
  const sec=(id,h,body)=>`<section class="gh-sec" id="${id}"><div class="wrap"><h2>${h}</h2>${body}</div></section>`;
  const blk=(h,body,score)=>`<div class="dt-block"><h3>${h}${score?` <span class="gh-dots">${dots(score)}</span>`:""}</h3>${body}</div>`;
  const P=arr=>arr.filter(Boolean).map(t=>`<p>${t}</p>`).join("");
  const ym=mo=>`${String(mo.calYear).slice(2)}년 ${mo.calMonth}월`;

  // 두 사람 소개
  const intro=(f,ch,nm)=>{
    const il=ILJU[gzName(ch.dayP)]||{};
    return `<div class="gh-person"><h3>${nm} <span class="small">${gzKr(ch.dayP)}(${gzName(ch.dayP)}) 일주 · ${f.gender==="M"?"남성":"여성"} · ${ANIMALS[ch.yearP.b]}띠</span></h3>
      <p>${firstSentences(il.n,3)}</p><p class="gh-love"><b>연애할 때는</b> ${firstSentences(il[f.gender==="M"?"m":"f"],2)}</p></div>`;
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

  // 앞으로의 흐름: 월별 연애운 나란히
  const months=r.months;
  const cls=v=>`h${v}`;
  const head=`<tr><th></th>${months.map(x=>`<th>${String(x.mo.calYear).slice(2)}.${x.mo.calMonth}월</th>`).join("")}</tr>`;
  const row=(nm,key)=>`<tr><th class="row">${nm}</th>${months.map(x=>`<td class="${cls(x[key])}">${x[key]}</td>`).join("")}</tr>`;
  const heat=`<div class="heat-scroll"><table class="heat" style="min-width:${80+months.length*46}px">${head}${row(A.replace(/님$/,""),"a")}${row(B.replace(/님$/,""),"b")}${row("함께","m")}</table></div>`;
  const bothText=r.both.length?`두 사람의 연애운이 함께 올라가는 달은 ${r.both.map(x=>ym(x.mo)).join(", ")}이에요. 여행이나 기념일, 중요한 대화를 이 무렵에 계획해 보세요.`
    :"앞으로의 달 중에는 두 사람의 연애운이 함께 크게 오르는 달이 뚜렷하지 않아요. 특별한 날을 기다리기보다 평소의 작은 표현을 꾸준히 이어 가는 게 좋아요.";
  const ov=daeunOverlap(r);
  const ovText=ov.length?`10년 단위의 큰 흐름(대운)으로 보면 ${ov.map(([s,e])=>`${s}~${e}년`).join(", ")}에 두 사람 모두 순탄한 시기가 겹쳐요. 이사, 결혼, 새 출발처럼 큰 계획을 함께 세우기 좋은 때예요.`
    :"10년 단위의 큰 흐름(대운)에서는 두 사람의 좋은 시기가 서로 엇갈리는 편이에요. 한 사람이 힘든 시기에 다른 사람이 받쳐 줄 수 있다는 뜻이기도 하니, 번갈아 기대며 가면 돼요.";

  const res=$("#result");
  res.innerHTML=`
  <section class="r-hero" id="gh-top"><div class="wrap">
    <p class="who">${A} · ${gzKr(r.ca.dayP)}(${gzName(r.ca.dayP)}) 일주 &nbsp;×&nbsp; ${B} · ${gzKr(r.cb.dayP)}(${gzName(r.cb.dayP)}) 일주</p>
    <h2 class="big">두 사람은<br>${r.grade}이에요</h2>
    <div class="gh-score"><b>${r.total}</b><span>점</span></div>
    <div class="gh-subscores">
      <span>성격 ${dots(r.parts.성격)}</span><span>생활 ${dots(r.parts.생활)}</span><span>띠 ${dots(r.parts.띠)}</span><span>서로 채움 ${dots(r.parts.보완)}</span>
    </div>
    <div class="gh-two">
      <div><div class="cap">${A}</div>${pillarsMini(r.ca)}</div>
      <div><div class="cap">${B}</div>${pillarsMini(r.cb)}</div>
    </div>
    <p class="note">테두리 친 글자가 각자의 ‘나’를 뜻하는 일간이에요. 점수는 성격, 생활, 띠, 서로 채워 주는 기운을 함께 따져 계산했어요.</p>
  </div></section>
  ${sec("gh-intro","두 사람 소개",`<div class="gh-people">${intro(r.fa,r.ca,A)}${intro(r.fb,r.cb,B)}</div>`)}
  ${sec("gh-char","성격 궁합",blk("타고난 기운의 만남",P([r.stemText,pair]),r.parts.성격)+blk("서로에게 어떤 사람일까",P([viewAB,viewBA])))}
  ${sec("gh-el","오행 비교",`<div class="gh-elgrid">${elementBars(r.aa,A)}${elementBars(r.ab,B)}${elementBars({count:sum},"두 사람 합계")}</div>`+blk("서로 채워 주는 기운",elText,r.parts.보완))}
  ${sec("gh-life","생활 궁합",blk("함께 사는 리듬",P([r.dText]),r.parts.생활)+blk("대화 방식",P([talk]))+blk("돈 관리",P([money]))+blk("누가 이끌까",P([lead]))+blk("감정 표현",P([emo]))+blk("다퉜을 때 푸는 법",P([FIX[r.dRel]])))}
  ${sec("gh-ddi","첫인상과 띠",blk("띠 궁합",P([r.yText]),r.parts.띠))}
  ${sec("gh-flow","앞으로의 흐름",`<p class="sec-desc">두 사람의 월별 연애운이에요. 숫자는 별점(1~5)이고 색이 진할수록 좋은 달이에요. ‘함께’는 두 사람 중 낮은 쪽 점수예요.</p>${heat}`+blk("함께하기 좋은 달",P([bothText]))+blk("큰 흐름이 겹치는 시기",P([ovText])))}
  ${sec("gh-advice","두 사람을 위한 조언",P([ADVICE[r.weakest],GH_CLOSING]))}`;
  res.hidden=false;

  // 공유 카드(위·아래)와 항목 바로가기
  const url=location.origin+location.pathname+"#"+encodeShare({a:r.fa.raw,b:r.fb.raw});
  const note="링크에는 두 사람의 입력 정보가 담겨요.";
  res.querySelector(".r-hero .wrap").insertAdjacentHTML("beforeend",shareCardHTML("shareTop",note));
  res.insertAdjacentHTML("beforeend",`<section class="share-end"><div class="wrap">${shareCardHTML("shareEnd",note)}</div></section>`);
  const opts={url,title:"두 사람의 사주 궁합",imageEl:res.querySelector(".r-hero"),fileName:"gunghap_result",onShare:m=>track("share",{page:"gunghap·"+m})};
  wireShareCard($("#shareTop"),opts); wireShareCard($("#shareEnd"),opts);
  const terms=markTerms(res);
  if(terms.length) res.querySelector(".share-end").insertAdjacentHTML("beforebegin",glossarySection(terms));
  initTermTips();
  const L={"gh-top":"점수","gh-intro":"소개","gh-char":"성격","gh-el":"오행","gh-life":"생활","gh-ddi":"띠","gh-flow":"흐름","gh-advice":"조언"};
  if(terms.length) L.glossary="용어";
  buildNav(res,Object.entries(L).map(([id,label])=>({el:document.getElementById(id),label})));
  res.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
}

const GH_STEPS=["두 사람의 절기를 계산하는 중","각자의 사주 여덟 글자를 세우는 중","타고난 기운끼리의 관계를 살피는 중","배우자 자리와 띠를 맞춰 보는 중","서로 채워 주는 기운을 찾는 중","궁합 풀이를 쓰는 중"];
let busy=false;
async function run(fromLink){
  if(busy) return;
  const ra=readPerson($("#personA")), rb=readPerson($("#personB"));
  const err=ra.error?"첫 번째 사람: "+ra.error:rb.error?"두 번째 사람: "+rb.error:"";
  $("#err").textContent=err; if(err) return;
  busy=true; $("#go").disabled=true;
  const r=compute(ra.f,rb.f);
  if(!fromLink) track("gunghap",{page:"gunghap",...personInfo(ra.f,r.ca,r.aa,ra.f.consent,PLACES),score:r.total,partner:personInfo(rb.f,r.cb,r.ab,ra.f.consent,PLACES)});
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
  if(a&&b){ fillPerson($("#personA"),a); fillPerson($("#personB"),b); run(true); }
}
