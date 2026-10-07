// ===== 궁합 보기 =====
import {$, esc} from "./util.js";
import {computeChart, analyze, STEM_EL, BR_EL, ELS, EL_HANJA, ANIMALS, SAMHAP, mod, elIdx, gzName, gzKr, STEM_HAP, CHUNG, isHap, isWonjin, isHyung, banhap} from "./engine.js";
import {lifeElements, evalMonth} from "./interpret.js";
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

  const total=Math.round(30+(pScore*0.30+lScore*0.30+yScore*0.15+cScore*0.25)/5*68);
  const grade=GRADE.find(([min])=>total>=min)[1];
  const parts={성격:pScore,생활:lScore,띠:yScore,보완:cScore};
  const weakest=Object.entries(parts).sort((x,y)=>x[1]-y[1])[0][0];

  // 5. 함께하기 좋은 달: 두 사람 연애운 합이 높은 달
  const months=periodMonths();
  const both=months.map(mo=>({mo,a:evalMonth(ca,aa,mo,fa.gender).l,b:evalMonth(cb,ab,mo,fb.gender).l}))
    .filter(x=>x.a>=3&&x.b>=3).sort((x,y)=>(y.a+y.b)-(x.a+x.b)).slice(0,3).sort((x,y)=>x.mo.start-y.mo.start);

  return {fa,fb,ca,cb,aa,ab,A,B,total,grade,parts,weakest,stemText,dText:DAY_BR[dRel],yText,cText,both,rel,dRel,yRel,cKey};
}

function pillarsMini(ch){
  const cols=[ch.hourP,ch.dayP,ch.monthP,ch.yearP];
  return `<div class="gh-pillars">${cols.map((p,i)=>p?`<div>${glyphBox(p.s,true,"xs"+(i===1?" meglyph":""))}${glyphBox(p.b,false,"xs")}</div>`:`<div><div class="glyph xs empty"></div><div class="glyph xs empty"></div></div>`).join("")}</div>`;
}

function renderResult(r){
  const sec=(h,body,score)=>`<div class="dt-block"><h3>${h}${score?` <span class="gh-dots">${dots(score)}</span>`:""}</h3><p>${body}</p></div>`;
  const ym=mo=>`${String(mo.calYear).slice(2)}년 ${mo.calMonth}월`;
  const bothText=r.both.length?`두 사람의 연애운이 함께 올라가는 달은 ${r.both.map(x=>ym(x.mo)).join(", ")}이에요. 여행이나 기념일, 중요한 대화를 이 무렵에 계획해 보세요.`
    :"앞으로의 달 중에는 두 사람의 연애운이 함께 크게 오르는 달이 뚜렷하지 않아요. 특별한 날을 기다리기보다 평소의 작은 표현을 꾸준히 이어 가는 게 좋아요.";
  $("#result").innerHTML=`
  <section class="r-hero"><div class="wrap">
    <p class="who">${r.A} · ${gzKr(r.ca.dayP)}(${gzName(r.ca.dayP)}) 일주 &nbsp;×&nbsp; ${r.B} · ${gzKr(r.cb.dayP)}(${gzName(r.cb.dayP)}) 일주</p>
    <h2 class="big">두 사람은<br>${r.grade}이에요</h2>
    <div class="gh-score"><b>${r.total}</b><span>점</span></div>
    <div class="gh-two">
      <div><div class="cap">${r.A}</div>${pillarsMini(r.ca)}</div>
      <div><div class="cap">${r.B}</div>${pillarsMini(r.cb)}</div>
    </div>
    <p class="note">테두리 친 글자가 각자의 ‘나’를 뜻하는 일간이에요. 점수는 성격, 생활, 띠, 서로 채워 주는 기운을 함께 따져 계산했어요.</p>
    <div class="share-row">
      <button class="btn line" id="shareBtn">궁합 결과 공유하기</button>
      <span class="small" id="shareMsg">링크에는 두 사람의 입력 정보가 담겨요.</span>
    </div>
  </div></section>
  <section class="detail"><div class="wrap">
    <h2>궁합 풀이</h2>
    ${sec("성격 궁합",r.stemText,r.parts.성격)}
    ${sec("생활 궁합",r.dText,r.parts.생활)}
    ${sec("첫인상과 띠 궁합",r.yText,r.parts.띠)}
    ${sec("서로 채워 주는 기운",r.cText,r.parts.보완)}
    ${sec("함께하기 좋은 달",bothText)}
    ${sec("두 사람을 위한 조언",ADVICE[r.weakest]+" "+GH_CLOSING)}
  </div></section>`;
  $("#result").hidden=false;
  $("#shareBtn").onclick=()=>{
    const url=location.origin+location.pathname+"#"+encodeShare({a:r.fa.raw,b:r.fb.raw});
    track("share",{page:"gunghap"});
    shareLink(url,"두 사람의 사주 궁합",$("#shareMsg"));
  };
  $("#result").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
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
