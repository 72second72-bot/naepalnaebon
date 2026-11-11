import {J, clamp} from "./util.js";
import {STEM_KR, STEM_EL, BR_EL, ELS, elIdx, mod, tenGod, godOfBranch, GOD_GROUP, CHUNG, isHap, isWonjin, isHyung, banhap, STEM_HAP, dohwa, yeokma, natalBranches, BR_KR} from "./engine.js";
import {ORGAN, GOD, LOVER, POS_KR, AGE_KID, AGE_SENIOR, WORK_KID, WORK_SENIOR, LOVER_SENIOR, LOVE_SENIOR, LOVE_KID} from "./texts.js";

// ===== 점수·문장 계산 =====
export function lifeElements(ch,an){
  const myE=elIdx(STEM_EL[ch.dayP.s]);
  const relEl=r=>ELS[mod(myE+r,5)];
  let bad;
  if(an.strength==="신강") bad=[relEl(0),relEl(4)];
  else if(an.strength==="신약") bad=[relEl(2),relEl(3)];
  else bad=an.excess.length?an.excess.slice():[ELS[mod(elIdx(an.helpful[0])-2,5)]];
  bad=bad.filter(e=>!an.helpful.includes(e));
  const grp=e=>["비겁","식상","재성","관성","인성"][mod(elIdx(e)-myE,5)];
  return {good:an.helpful, bad, grp};
}
export function evalDaeun(ch,an,le,d,gender){
  const ds=ch.dayP.s, p=d.p;
  const se=STEM_EL[p.s], be=BR_EL[p.b];
  let sc=3;
  if(le.good.includes(se)) sc+=0.5; if(le.bad.includes(se)) sc-=0.5;
  if(le.good.includes(be)) sc+=1; if(le.bad.includes(be)) sc-=1;
  if(CHUNG(p.b,ch.dayP.b)) sc-=0.5;
  if(isHap(p.b,ch.dayP.b)) sc+=0.5;
  const bh=natalBranches(ch).map(n=>banhap(p.b,n.b)).find(Boolean);
  if(bh&&le.good.includes(bh)) sc+=0.5;
  const sg=tenGod(ds,p.s), bg=godOfBranch(ds,p.b);
  const age=d.age??30, kid=age<AGE_KID, senior=age>=AGE_SENIOR;   // 나이에 맞는 문장 (texts.js 끝)
  const lover=kid?null:senior?(LOVER_SENIOR[sg]||LOVER_SENIOR[bg]):(LOVER[gender][sg]||LOVER[gender][bg]);
  const work=kid?WORK_KID[bg]:senior?WORK_SENIOR[bg]:GOD[bg].work;
  let t=`${STEM_KR[p.s]}(${sg})${J(STEM_KR[p.s],"과","와")} ${BR_KR[p.b]}(${bg})의 10년으로, ${GOD[sg].gist} 시기예요. ${work}`;
  if(lover) t+=" "+lover.replace("달이에요","시기예요").replace("달,","시기,").replace("달.","시기.");
  if(CHUNG(p.b,ch.dayP.b)) t+=kid?" 태어난 날과 충돌해 이사, 전학처럼 환경이 크게 바뀌기 쉬운 시기예요.":senior?" 태어난 날과 충돌해 이사나 생활 환경 변화처럼 삶의 바탕이 크게 움직이는 시기예요.":" 태어난 날과 충돌해 이사, 이직, 관계 변화처럼 삶의 바탕이 크게 움직이는 시기예요.";
  else if(isHap(p.b,ch.dayP.b)) t+=" 태어난 날과 합을 이뤄 가정과 생활이 안정되기 좋아요.";
  if(le.bad.includes(be)) t+=` 넘치는 ${be} 기운이 들어오니 ${ORGAN[be]} 건강을 꾸준히 챙기세요.`;
  else if(le.good.includes(be)) t+=` 나에게 필요한 ${be} 기운이 들어와 몸과 마음이 단단해져요.`;
  t=t.replace("생기는 달이라","생기는 시기라");
  return {score:clamp(Math.round(sc),1,5), raw:sc, text:t, sg, bg};
}
export function evalMonth(ch,an,mo,gender){
  const ds=ch.dayP.s, p=mo.p;
  const sg=tenGod(ds,p.s), bg=godOfBranch(ds,p.b);
  const sgG=GOD_GROUP[sg], bgG=GOD_GROUP[bg];
  const loverGroup=gender==="M"?"재성":"관성";
  const nb=natalBranches(ch);
  const dayB=ch.dayP.b;
  let love=2.4, work=2.5, health=3.2;
  const notes=[];
  // 연애
  const loverHits=[sg,bg].filter(g=>GOD_GROUP[g]===loverGroup);
  love+=Math.min(loverHits.length,2)*0.75;
  if(loverHits.some(g=>g==="정재"||g==="정관")) love+=0.5;
  if(STEM_HAP(ds,p.s)) {love+=0.5; notes.push({k:"love",t:`월의 천간이 나(일간)와 합을 이뤄 마음이 끌리는 사람이 생기기 쉬워요.`});}
  const dh=[dohwa(ch.yearP.b),dohwa(dayB)];
  if(dh.includes(p.b)){love+=1; notes.push({k:"love",t:`이성에게 매력이 돋보이는 도화(桃花)의 기운이 들어와요.`});}
  if(isHap(p.b,dayB)){love+=0.5; notes.push({k:"love",t:`배우자 자리(태어난 날)와 합을 이뤄 가까운 관계가 따뜻해져요.`});}
  if(CHUNG(p.b,dayB)){love-=1; health-=0.5; notes.push({k:"care",t:`배우자 자리(태어난 날)와 충돌해 생활 환경이나 관계에 변화와 흔들림이 생기기 쉬워요.`});}
  if(isWonjin(p.b,dayB)){love-=0.5; notes.push({k:"care",t:`태어난 날과 원진이라 가까운 사이에서 사소한 서운함이 생길 수 있어요.`});}
  if(gender==="M"&&(sg==="겁재"||bg==="겁재")) love-=0.5;
  if(gender==="F"&&(sg==="상관"||bg==="상관")) love-=0.5;
  // 일·재물
  [sgG,bgG].forEach(g=>{
    if(g==="재성") work+=0.75;
    if(g==="관성") work+= an.strength==="신약"?0.25:0.75;
    if(g==="식상") work+= an.strength==="신약"?0.25:0.5;
    if(g==="인성") work+= an.strength==="신강"?0:0.5;
    if(g==="비겁") work+= an.strength==="신약"?0.5:-0.25;
  });
  if(sg==="겁재"||bg==="겁재") work-=0.5;
  if(CHUNG(p.b,ch.monthP.b)){work-=0.5; notes.push({k:"work",t:`사회·직장 자리(태어난 달)와 충돌해 업무 환경이 바뀌거나 이동이 생길 수 있어요.`});}
  const yeok=yeokma(ch.yearP.b)===p.b||yeokma(dayB)===p.b;
  if(yeok) notes.push({k:"work",t:`이동과 변화를 뜻하는 역마(驛馬)가 들어와 출장, 이사, 새 업무가 생기기 쉬워요.`});
  // 합·형·반합(원국 전체)
  nb.forEach(n=>{
    if(n.pos==="일")return;
    if(CHUNG(p.b,n.b)&&n.pos!=="월"){health-=0.5; notes.push({k:"care",t:`${POS_KR[n.pos]}의 글자와 충돌해 계획이 바뀌거나 일정이 흔들릴 수 있어요.`});}
  });
  if(nb.some(n=>isHyung(p.b,n.b))){work-=0.5; health-=0.5; notes.push({k:"care",t:`원국과 형(刑)을 이뤄 서류 실수나 사람 사이 마찰을 조심하세요.`});}
  const bh=nb.map(n=>banhap(p.b,n.b)).find(Boolean);
  if(bh){ if(an.helpful.includes(bh)){work+=0.5;health+=0.5; notes.push({k:"good",t:`원국과 반합을 이뤄 나에게 필요한 ${bh} 기운이 모여요. 일이 수월하게 풀려요.`});} }
  // 건강·용신
  const els=[STEM_EL[p.s],BR_EL[p.b]];
  els.forEach(e=>{ if(an.helpful.includes(e)){work+=0.25;health+=0.25;} });
  let hText;
  const ex=els.find(e=>an.excess.includes(e));
  const ms=els.find(e=>an.missing.includes(e));
  if(ex){health-=1; hText=`${ex} 기운이 과해져 ${ORGAN[ex]} 쪽 부담이 커질 수 있어요.`;}
  else if(ms){health+=0.5; hText=`사주에 부족한 ${ms} 기운이 채워져 몸이 한결 가벼워요. 그래도 ${ORGAN[BR_EL[p.b]]} 관리는 챙기세요.`;}
  else hText=`${ORGAN[BR_EL[p.b]]} 쪽 컨디션을 챙기면 좋은 달이에요.`;
  // 문장
  const age=(mo.calYear??new Date().getFullYear())-(ch.inp?.y??1990), kid=age<AGE_KID, senior=age>=AGE_SENIOR;   // 그달의 나이에 맞는 문장
  const W=kid?WORK_KID:senior?WORK_SENIOR:null, wk=g=>W?W[g]:GOD[g].work;
  const loverText = kid ? LOVE_KID : senior ? (LOVER_SENIOR[sg]||LOVER_SENIOR[bg]||LOVE_SENIOR) : (LOVER[gender][sg] || LOVER[gender][bg] || GOD[bg].love);
  const workText = sgG===bgG ? wk(sg) : wk(sg)+" "+wk(bg);
  if(kid||senior) notes.forEach(n=>{ n.t=n.t.replace("이성에게 매력이 돋보이는","사람들 사이에서 매력이 돋보이는").replace("업무 환경이 바뀌거나 이동이 생길 수 있어요",kid?"학교·생활 환경이 바뀌거나 이동이 생길 수 있어요":"생활 환경이 바뀌거나 이동이 생길 수 있어요").replace("출장, 이사, 새 업무가",kid?"여행, 이사, 새 활동이":"여행, 이사, 새 활동이"); });
  const intro=`${STEM_KR[p.s]}(${sg})${J(STEM_KR[p.s],"과","와")} ${BR_KR[p.b]}(${bg})${J(BR_KR[p.b],"이","가")} 들어와 ${GOD[sg].gist} 달이에요.`;
  return {
    sg,bg,
    l:clamp(Math.round(love),1,5), w:clamp(Math.round(work),1,5), h:clamp(Math.round(health),1,5),
    intro, loveText:loverText, workText, hText, notes
  };
}
