import {J, $, esc, fmtMD, manAge} from "./util.js";
import {STEMS, STEM_KR, STEM_EL, BR_EL, ANIMALS, ELS, EL_HANJA, gzName, gzKr, tenGod, godOfBranch, GOD_GROUP, CHUNG, isHap, isWonjin, STEM_HAP, BRANCHES, BR_KR} from "./engine.js";
import {luckShop} from "./coupang.js";
import {EL_LUCK, EL_AVOID, GROUP_GOOD, GROUP_BAD, GROUP_PEOPLE, STAGE, DM, ORGAN, EL_MEAN, GROUP_TEXT, GROUP_ZERO, GOD} from "./texts.js";
import {lifeElements, evalDaeun, evalMonth} from "./interpret.js";
import {detailHTML, chartPatterns, natalSinsal} from "./detail.js";
import {radarSVG, lineSVG, gaugeSVG} from "./charts.js";
import {PATTERNS} from "./detail_texts.js";

// 운의 열쇠 칩·색 (2026-11-12 운영자 '디자인과 표현이 아쉬움')
const EL_IMG={목:"wood",화:"fire",토:"earth",금:"metal",수:"water"};
const SWATCH={초록:"#3BA55C",청록:"#1FA39A",빨강:"#E5484D",주황:"#F08A24",보라:"#8E5BD9",노랑:"#F2C230",베이지:"#E8D3B0",갈색:"#9A6B3F",흰색:"#FFFFFF",은색:"#C7CCD4",금색:"#D4AF37",검정:"#1C1C1C",남색:"#2F3E8A"};
const splitItems=arr=>[...new Set(arr.join(", ").replace(/그리고 /g,"").split(/,\s*/).map(x=>x.trim()).filter(Boolean))];
function chipRow(ic,label,arr,bad){
  const items=splitItems(arr), SHOW=6, more=items.length-SHOW;
  // 남은 칩은 같은 줄 안에 숨겨 두고 '+n'을 누르면 펼침 (2026-11-14: details display:contents가 아이폰 사파리에서 칩이 줄 따라 끊기던 것)
  const chip=(x,i)=>`<span class="lk-chip${bad?" no":""}${i>=SHOW?" x":""}">${x}</span>`;
  return `<div class="lk-cat"><p class="lk-cl">${ic} ${label}</p><div class="lk-chips">${items.map(chip).join("")}${more>0?`<button type="button" class="lk-more" onclick="this.parentNode.classList.add('open')" aria-label="${more}개 더 보기">+${more}</button>`:""}</div></div>`;
}
export function lifeHTML(ch,an,gender,nm){
  const le=lifeElements(ch,an);
  const goodG=[...new Set(le.good.map(le.grp))], badG=[...new Set(le.bad.map(le.grp))];
  const myGroups=an.groups;
  const extraGood=[];
  if(myGroups.식상>0&&myGroups.재성>0) extraGood.push("재능과 기술이 그대로 돈이 되는 일");
  if(myGroups.관성>0&&myGroups.인성>0) extraGood.push("조직에서 인정받고 그 경험이 자격과 실력으로 쌓이는 일");
  const goodList=[...goodG.map(g=>GROUP_GOOD[g]),...extraGood];
  const badList=badG.map(g=>GROUP_BAD[g]);
  if(CHUNG(ch.monthP.b,ch.dayP.b)) badList.push("일터와 집이 자주 바뀌어 기반이 흔들리는 일");
  const peopleGood=goodG.map(g=>{
    let s=GROUP_PEOPLE[g];
    if(g==="재성"&&gender==="M") s+=", 그리고 연인";
    if(g==="관성"&&gender==="F") s+=", 그리고 연인";
    return s;
  });
  const peopleBad=badG.map(g=>GROUP_PEOPLE[g]);
  const li=arr=>arr.map(x=>`<li>${x}</li>`).join("");
  const good=le.good, bad=le.bad;
  const goodLuck=good.map(e=>EL_LUCK[e]), badAv=bad.map(e=>EL_AVOID[e]);
  return `
  <section class="life"><div class="wrap">
    <h2>평생 지니고 갈 운의 열쇠</h2>
    <p class="sec-desc">${nm}에게 힘이 되는 기운은 <b>${good.map(e=>`${e}(${EL_HANJA[e]})`).join("·")}</b>, 과하면 짐이 되는 기운은 ${bad.length?`<b>${bad.map(e=>`${e}(${EL_HANJA[e]})`).join("·")}</b>${J(bad[bad.length-1],"이에요","예요")}`:"뚜렷하지 않아요"}. 아래 내용은 모두 이 균형에서 나왔어요. 힘이 되는 기운은 대개 사주에 <b>적어서 채워 주면 좋은 기운</b>이라, 능력치에서 점수가 낮은 쪽이 여기서 ‘좋은 일’로 나오기도 해요.</p>
    <div class="lg lg-top">
      <div class="lbox good"><h3>평생 좋은 일</h3><ul class="lk-list">${li(goodList)}</ul></div>
      <div class="lbox bad"><h3>평생 조심할 일</h3><ul class="lk-list">${li(badList.length?badList:["크게 치우친 기운이 없어, 무리하지 않는 것만 지키면 돼요"])}</ul></div>
    </div>
    <h3 class="lk-h">🍀 나의 행운 세트</h3>
    <div class="lk-sets">${good.map(e=>{ const L=EL_LUCK[e]; return `<div class="lk-set el-bg-${e}">
      <div class="lk-el"><img src="img/el/${EL_IMG[e]}.png" alt="" width="34" height="34"><b>${e}(${EL_HANJA[e]})</b><small>힘이 되는 기운</small></div>
      <div class="lk-row"><span class="lk-k">색</span><span class="lk-colors">${L.color.split("·").map(c=>`<i style="--c:${SWATCH[c]||"#ccc"}"></i><em>${c}</em>`).join("")}</span></div>
      <div class="lk-row"><span class="lk-k">방향</span><span class="lk-v">🧭 ${L.dir}</span></div>
      <div class="lk-row"><span class="lk-k">숫자</span><span class="lk-nums">${L.num.split(/,\s*/).map(n=>`<b>${n}</b>`).join("")}</span></div></div>`; }).join("")}</div>
    <div class="lg">
      <div class="lbox good">
        <h3>가까이하고 자주 하면 좋은 것</h3>
        ${chipRow("🏃","일·활동",goodLuck.map(x=>x.acts))}
        ${chipRow("🎁","물건",goodLuck.map(x=>x.things))}
        ${chipRow("🤝","사람",[...peopleGood,...goodLuck.map(x=>x.people)])}
        ${luckShop(good.filter(e=>an.count[e]<3))}
      </div>
      <div class="lbox bad">
        <h3>멀리하면 좋은 것</h3>
        ${badAv.length?chipRow("🏃","일·활동",badAv.map(x=>x.acts),true)+chipRow("🎁","물건",badAv.map(x=>x.things),true)+chipRow("🤝","사람",[...badAv.map(x=>x.people),...peopleBad],true)+(peopleBad.length?`<p class="lk-note">특히 ${peopleBad.join(", ")}${J(peopleBad[peopleBad.length-1],"과는","와는")} 일이나 돈이 얽히지 않게 선을 지키는 게 좋아요.</p>`:""):`<p class="lk-note">특별히 피할 것은 없어요. 무리하지 않는 것만 지키면 돼요.</p>`}
      </div>
    </div>
  </div></section>`;
}
export function daeunLifeHTML(ch,an,gender,birthY,cur,nm="당신"){
  const le=lifeElements(ch,an);
  const ev=ch.daeun.map(d=>({d,e:evalDaeun(ch,an,le,d,gender)}));
  const primeIdx=ev.map((x,i)=>({i,raw:x.e.raw,age:x.d.age})).filter(x=>x.age>=14&&x.age<=74&&x.raw>=3.5)
    .sort((a,b)=>b.raw-a.raw||a.age-b.age).slice(0,2).map(x=>x.i);
  const ds=ch.dayP.s;
  const chart=ev.map(({d,e},i)=>`
    <div class="du${i===cur?" cur":""}">
      <div class="age">${d.age}세~</div>
      ${glyphBox(d.p.s,true,"sm")}${glyphBox(d.p.b,false,"sm")}
      ${i===cur?'<span class="du-now">지금</span>':""}
      <div class="du-seg${e.score>=4?" hi":""}">${[1,2,3,4,5].map(k=>`<i class="${k<=e.score?"on":""}"></i>`).join("")}</div>
      <div class="du-sc">${e.score}<small>점</small></div>
    </div>`).join("");
  const firstAge=ch.daeun[0].age;
  const pre=`<li class="dl-item"><div class="dl-head"><b>0~${firstAge-1}세</b><span class="small">${birthY}~${birthY+firstAge-1}년 · 태어난 달의 기운</span></div><p>첫 대운이 오기 전에는 태어난 달(${gzKr(ch.monthP)})의 기운 안에서 자라요. 부모와 환경의 영향을 가장 크게 받는 시기예요.</p></li>`;
  const items=ev.map(({d,e},i)=>{
    const tags=[];
    if(i===cur) tags.push(`<span class="badge now">지금</span>`);
    if(primeIdx.includes(i)) tags.push(`<span class="badge work">전성기</span>`);
    if(e.score<=2) tags.push(`<span class="badge care">내실을 다질 때</span>`);
    return `<li class="dl-item${i===cur?" cur":""}">
      <div class="dl-head"><b>${d.age}~${d.age+9}세 · ${gzKr(d.p)} 대운</b><span class="small">${birthY+d.age}~${birthY+d.age+9}년 · ${STAGE(d.age)}</span>${tags.join("")}</div>
      <div class="scores"><span>흐름 ${dots(e.score)}</span></div>
      <p>${e.text}</p></li>`;
  }).join("");
  return `
  <section><div class="wrap">
    <h2>일평생 대운 흐름</h2>
    <p class="sec-desc">대운은 10년마다 바뀌는 인생의 계절이에요. ${nm}은 ${ch.forward?"순행":"역행"} 대운으로 ${firstAge}세부터 시작하고, 막대가 높을수록 순탄한 시기예요.${primeIdx.length?` ${nm}의 전성기는 <b>${primeIdx.map(i=>ev[i].d.age).sort((a,b)=>a-b).map(a=>`${a}~${a+9}세`).join(", ")}</b> 무렵이에요.`:""}</p>
    <div class="life-graph"><p class="lg-t">인생 운 흐름</p>${lineSVG(ev.map(({d,e})=>({x:d.age,v:e.score,label:`${d.age}~${d.age+9}세 ${gzKr(d.p)} 대운`})),new Date(Date.now()+9*3600000).getUTCFullYear()-birthY,"10년 단위 대운 점수 흐름")}</div>
    <div class="du-scroll"><div class="du-row">${chart}</div></div>
    <ol class="dlist">${pre}${items}</ol>
  </div></section>`;
}
// ===== 렌더 =====
export function glyphBox(i,isStem,cls=""){
  const el=isStem?STEM_EL[i]:BR_EL[i], h=isStem?STEMS[i]:BRANCHES[i], k=isStem?STEM_KR[i]:BR_KR[i];
  return `<div class="glyph el-${el} ${cls}"><span class="h hanja">${h}</span><span class="k">${k} · ${el}</span></div>`;
}
export const dots=n=>`<span class="dots${n>=4?" hi":""}" aria-label="5점 만점에 ${n}점">${[1,2,3,4,5].map(i=>`<i class="${i<=n?"on":""}"></i>`).join("")}<em class="dots-n">${n}/5</em></span>`;   // 2026-10-20: 몇 점 만점인지 바로 보이게

export function render(data){
  const {name,gender,ch,an,months,solarDate,calType,lunarStr}=data;
  const past=data.past||[];
  const ds=ch.dayP.s;
  const nm=name?esc(name)+"님":"당신";
  const cols=[["시주",ch.hourP],["일주 (나)",ch.dayP],["월주",ch.monthP],["년주",ch.yearP]];
  const pillarsHTML=cols.map(([cap,p],i)=>`
    <div class="pillar${i===1?" me":""}">
      <div class="cap">${cap}</div>
      ${p?glyphBox(p.s,true,i===1?"meglyph":"")+`<div class="god-l">${i===1?"일간 (나)":tenGod(ds,p.s)}</div>`+glyphBox(p.b,false)+`<div class="god-l">${godOfBranch(ds,p.b)}</div>`
         :`<div class="glyph empty"><span class="k">시간 모름</span></div><div class="god-l">&nbsp;</div><div class="glyph empty"><span class="k">시간 모름</span></div>`}
    </div>`).join("");
  const maxC=Math.max(1,...ELS.map(e=>an.count[e]));
  const barsHTML=ELS.map(e=>`
    <div class="bar"><span class="bl">${e} <span class="hanja">${EL_HANJA[e]}</span></span>
    <span class="bt"><i class="el-${e}" style="width:${an.count[e]/maxC*100}%"></i></span><b>${an.count[e]}</b></div>`).join("");
  // 성향
  const dm=DM[ds];
  const topGroup=Object.entries(an.groups).sort((a,b)=>b[1]-a[1])[0][0];
  const zeroGroups=Object.entries(an.groups).filter(([,v])=>v===0).map(([k])=>k);
  const strengthText={
    신강:`${nm}은 자신을 받쳐 주는 기운이 강한 ‘신강’ 사주예요. 에너지가 넘치고 주관이 뚜렷해서, 그 힘을 밖으로 쓰는 일(표현, 재물, 책임)을 맡을 때 운이 살아나요.`,
    신약:`${nm}은 자신을 받쳐 주는 기운이 약한 ‘신약’ 사주예요. 혼자 다 짊어지기보다 배움과 사람의 도움을 활용할 때 운이 크게 열려요.`,
    중화:`${nm}은 자신을 받쳐 주는 기운과 밖으로 쓰는 기운이 비슷한 ‘중화’에 가까운 사주예요. 균형이 잡혀 있어 상황에 맞게 유연하게 대처하는 힘이 있어요.`
  }[an.strength];
  let elText=an.missing.length?`사주에 ${an.missing.join("·")} 기운이 없어요. ${an.missing.map(e=>`${e}${J(e,"은","는")} ${EL_MEAN[e]}${J(EL_MEAN[e],"을","를")} 뜻하는데`).join(", ")}, 이 기운이 들어오는 시기에 부족한 부분이 채워져요.`:`다섯 가지 기운이 모두 있는 사주예요.`;
  if(an.excess.length) elText+=` ${an.excess.join("·")} 기운이 많은 편이라 ${an.excess.map(e=>EL_MEAN[e]).join(", ")}의 성향이 강하게 드러나요.`;
  // 연애
  const loverGroup=gender==="M"?"재성":"관성";
  const loverCnt=an.groups[loverGroup];
  const dayBGod=godOfBranch(ds,ch.dayP.b);
  const stemHapLover=[ch.yearP,ch.monthP,ch.hourP].filter(Boolean).some(p=>STEM_HAP(ds,p.s)&&GOD_GROUP[tenGod(ds,p.s)]===loverGroup);
  let loveText=`${nm}의 연애를 볼 때 살펴보는 별은 ${gender==="M"?"재성(정재·편재)이에요. 남자 사주에서 연인·배우자를 뜻해요":"관성(정관·편관)이에요. 여자 사주에서 연인·배우자를 뜻해요"}. `;
  loveText+= loverCnt===0?`원국에는 이 별이 없어서, 연애를 서두르기보다 운에서 이 기운이 들어오는 시기에 인연이 자연스럽게 닿는 편이에요. `
    : loverCnt>=3?`원국에 이 별이 많아 이성 인연이 많고 연애에 관심이 큰 편이에요. 그만큼 선택이 중요해요. `
    : `원국에 이 별이 ${loverCnt}개 있어 인연이 꾸준히 이어지는 편이에요. `;
  if(stemHapLover) loveText+=`특히 이 별이 나(일간)와 합을 이루고 있어, 한번 마음을 주면 진지하고 오래 가는 관계를 원하는 타입이에요. `;
  loveText+=`배우자 자리(태어난 날의 아래 글자)에는 ${dayBGod}${J(dayBGod,"이","가")} 있어요. ${GOD[dayBGod].love}`;
  // 대운
  const nowAge=manAge(solarDate); // 오늘 기준 만 나이 (생일 전이면 한 살 적게)
  const cur=ch.daeun.findIndex((d,i)=>nowAge>=d.age && (i===ch.daeun.length-1||nowAge<ch.daeun[i+1].age));
  const daeunHTML=ch.daeun.map((d,i)=>`
    <div class="du${i===cur?" cur":""}">
      <div class="age">${d.age}세~</div>
      ${glyphBox(d.p.s,true,"sm")}${glyphBox(d.p.b,false,"sm")}
      <div class="god-l">${tenGod(ds,d.p.s)}<br>${godOfBranch(ds,d.p.b)}</div>
    </div>`).join("");
  let duText="";
  if(cur>=0){
    const d=ch.daeun[cur], sg=tenGod(ds,d.p.s), bg=godOfBranch(ds,d.p.b);
    duText=`지금은 <b>${gzKr(d.p)}(${gzName(d.p)}) 대운</b>(${d.age}~${d.age+9}세)이에요. 위 글자 ${STEM_KR[d.p.s]}${J(STEM_KR[d.p.s],"은","는")} ${sg}, 아래 글자 ${BR_KR[d.p.b]}${J(BR_KR[d.p.b],"은","는")} ${bg}에 해당해서, ${GOD[sg].gist} 10년이에요. ${GOD[bg].work}`;
  } else if(ch.daeun.length && nowAge<ch.daeun[0].age) duText=`첫 대운은 ${ch.daeun[0].age}세에 시작해요.`;
  // 월운
  const evals=months.map(mo=>({mo,ev:evalMonth(ch,an,mo,gender)}));
  const maxBy=k=>Math.max(...evals.map(x=>x.ev[k])), minBy=k=>Math.min(...evals.map(x=>x.ev[k]));
  const bestL=maxBy("l"), bestW=maxBy("w"), worstH=minBy("h");
  const label=mo=>`${mo.calYear!==mo.sajuYear&&mo.calMonth===1?"":""}${String(mo.calYear).slice(2)}.${mo.calMonth}월`;
  // 표에는 지난 3개월도 흐리게 함께 보여줌 (풀이·추천은 앞으로의 달만)
  const heatEvals=past.map(mo=>({mo,ev:evalMonth(ch,an,mo,gender)})).concat(evals);
  // 이번 달(지금 양력 달) 표시, 지난 달과 앞으로의 달 사이에 구분선 칸
  const kstNow=new Date(Date.now()+9*3600000), curKey=kstNow.getUTCFullYear()*12+kstNow.getUTCMonth()+1;
  const isNow=mo=>!mo.past&&mo.calYear*12+mo.calMonth===curKey;
  const sepAt=past.length; // 이 위치 앞에 구분선
  const cellsH=heatEvals.map(({mo},i)=>(i===sepAt&&sepAt?'<th class="sep" aria-hidden="true"></th>':"")+
    `<th class="${mo.past?"past":isNow(mo)?"now":""}">${mo.past?'<span class="mtag">지난 달</span>':isNow(mo)?'<span class="mtag"><span class="now-pill">이번 달</span></span>':'<span class="mtag">&nbsp;</span>'}${label(mo)}<br><span class="hanja">${gzName(mo.p)}</span></th>`).join("");
  let heat=`<tr><th></th>${cellsH}</tr>`;
  [["연애","l","💞"],["일·재물","w","💼"],["건강","h","🍀"]].forEach(([n,k,ic])=>{
    heat+=`<tr><th class="row"><span class="hr-ic">${ic}</span>${n}</th>${heatEvals.map(({mo,ev},i)=>(i===sepAt&&sepAt?'<td class="sep" aria-hidden="true"></td>':"")+
      `<td class="h${ev[k]}${mo.past?" past":isNow(mo)?" now":""}" title="${label(mo)}${mo.past?" (지난 달)":isNow(mo)?" (이번 달)":""} ${n} ${ev[k]}점">${ev[k]}</td>`).join("")}</tr>`;
  });
  const byYear={}; let mcount=0;
  evals.forEach(x=>{(byYear[x.mo.sajuYear]=byYear[x.mo.sajuYear]||[]).push(x);});
  const yearsHTML=Object.keys(byYear).sort().map(y=>{
    const yp=byYear[y][0].mo.yearP;
    const ysg=tenGod(ds,yp.s), ybg=godOfBranch(ds,yp.b);
    let ytext=`${nm}에게 ${y}년은 ${STEM_KR[yp.s]}(${ysg})${J(STEM_KR[yp.s],"과","와")} ${BR_KR[yp.b]}(${ybg})의 해로, ${GOD[ysg].gist} 한 해예요. ${GOD[ybg].work}`;
    if(CHUNG(yp.b,ch.dayP.b)) ytext+=` 한 해의 글자가 태어난 날과 충돌해 생활과 관계에 변화가 생기기 쉬운 해예요. 다만 충은 고인 것을 깨고 움직이게 하는 힘이기도 해요.`;
    else if(isHap(yp.b,ch.dayP.b)) ytext+=` 태어난 날과 합을 이뤄 안정과 결실이 따르는 해예요.`;
    else if(isWonjin(yp.b,ch.dayP.b)) ytext+=` 태어난 날과 원진이라 가까운 사람과 사소한 서운함이 생기기 쉬워요.`;
    const cards=byYear[y].map(({mo,ev})=>{
      const open=mcount++<3; // 처음 3개월만 펼쳐 둠
      const tags=[];
      if(ev.l===bestL&&bestL>=4) tags.push(`<span class="badge love">연애운 좋은 달</span>`);
      if(ev.w===bestW&&bestW>=4) tags.push(`<span class="badge work">일·재물운 좋은 달</span>`);
      if(ev.h===worstH&&worstH<=2) tags.push(`<span class="badge care">컨디션 주의</span>`);
      const noteText=ev.notes.map(n=>n.t).join(" ");
      return `<li class="month">
        <div class="mpill">${glyphBox(mo.p.s,true,"xs")}${glyphBox(mo.p.b,false,"xs")}</div>
        <details class="mbody"${open?" open":""}>
          <summary>
            <h4>${mo.calYear}년 ${mo.calMonth}월 · ${gzKr(mo.p)}월<span class="period">${fmtMD(mo.start)}~${fmtMD(mo.end)}</span></h4>
            ${tags.length?`<div class="tags">${tags.join("")}</div>`:""}
            <div class="scores"><span>연애 ${dots(ev.l)}</span><span>일·재물 ${dots(ev.w)}</span><span>건강 ${dots(ev.h)}</span></div>
          </summary>
          <p>${ev.intro} ${ev.workText} ${ev.loveText} ${noteText} ${ev.hText}</p>
        </details></li>`;
    }).join("");
    return `<div class="year">
      <div class="year-head"><h3>${y}년 · ${gzKr(yp)}년</h3><span class="hanja">${gzName(yp)}</span></div>
      <p class="year-sum">${ytext}</p>
      <ol class="months">${cards}</ol></div>`;
  }).join("");
  const listMonths=(arr)=>arr.map(({mo})=>`${String(mo.calYear).slice(2)}년 ${mo.calMonth}월`).join(", ");
  const top=(k,desc)=>evals.slice().sort((a,b)=>desc?b.ev[k]-a.ev[k]:a.ev[k]-b.ev[k]).slice(0,3);
  const tz=ch.moments;
  // 이번 달 운세 게이지
  const curEv=evals[0];
  const gaugesHTML=curEv?`<div class="gauges-wrap"><p class="gg-title">이번 달(${curEv.mo.calMonth}월) 운세</p><div class="gauges">${gaugeSVG(curEv.ev.l,"연애")}${gaugeSVG(curEv.ev.w,"일·재물")}${gaugeSVG(curEv.ev.h,"건강")}</div></div>`:"";
  // 나의 능력치 육각형 (십신 묶음 개수와 매력 요소로 2~5점, 2026-10-10 넉넉하게: 없는 기운도 기본 2점)
  // 글자 자리마다 힘을 다르게 쳐서(월지 1.5, 일지 1.2, 나머지 1) 0.5점 단위로 매김
  const half=v=>Math.max(1,Math.min(5,Math.round(v*2)/2));
  const wg={비겁:0,식상:0,재성:0,관성:0,인성:0};
  an.glyphs.forEach(x=>{ if(!x.god) return; wg[GOD_GROUP[x.god]]+=x.t==="b"?(x.pos==="월"?1.5:x.pos==="일"?1.2:1):1; });
  const lv=k=>half(2+wg[k]*0.75), g=an.groups, ss=natalSinsal(ch);
  const charm=half(2.5+(ss.includes("도화")?1.5:0)+Math.min(1,an.count.화*0.35)+(wg.식상>=2?0.5:wg.식상>=1?0.25:0));
  const abil=[{k:"자립심",v:lv("비겁")},{k:"표현력",v:lv("식상")},{k:"재물 감각",v:lv("재성")},{k:"책임감",v:lv("관성")},{k:"배움",v:lv("인성")},{k:"매력",v:charm}];
  const ABIL_TXT={자립심:"스스로 해내는 힘",표현력:"생각을 말·글·재주로 꺼내는 힘","재물 감각":"돈과 실속을 챙기는 감각",책임감:"맡은 일을 끝까지 지키는 힘",배움:"배우고 깊이 생각하는 힘",매력:"사람을 끌어당기는 분위기"};
  const topA=abil.slice().sort((a,b)=>b.v-a.v).slice(0,2), lowA=abil.slice().sort((a,b)=>a.v-b.v)[0];
  // 점수가 낮은 능력이 '힘이 되는 기운'(운의 열쇠에서 권하는 쪽)이면 그 연결을 설명해 모순처럼 읽히지 않게 함
  const AB_GROUP={자립심:"비겁",표현력:"식상","재물 감각":"재성",책임감:"관성",배움:"인성"};
  const leA=lifeElements(ch,an), goodGrp=new Set(leA.good.map(leA.grp));
  const lowFill=abil.filter(a=>a.v<=2&&goodGrp.has(AB_GROUP[a.k])).map(a=>a.k);
  const lowText=lowFill.length
    ?`<b>${lowFill.join("·")}</b>${J(lowFill[lowFill.length-1],"은","는")} 타고난 양은 적지만, 사주 균형상 <b>채울수록 운이 열리는 능력</b>이에요. 그래서 아래 ‘운의 열쇠’에서 이쪽 일을 권해요. 처음엔 어색해도 맡아 볼수록 내 것이 돼요.`
    :`상대적으로 <b>${lowA.k}</b>${J(lowA.k,"은","는")} 운에서 그 기운이 들어올 때 키우기 좋아요.`;
  const abilityHTML=`<section class="ability"><div class="wrap">
    <h2>나의 능력치</h2>
    <div class="ab-grid">${radarSVG(abil,"나의 능력치")}
      <div><p>${nm}에게 가장 돋보이는 능력은 <b>${topA[0].k}</b>(${ABIL_TXT[topA[0].k]})${J(topA[0].k,"과","와")} <b>${topA[1].k}</b>(${ABIL_TXT[topA[1].k]})${J(topA[1].k,"이에요","예요")}.</p>
      <p>${lowText}</p>
      <p class="small">사주 여덟 글자 속 기운의 개수와 자리(태어난 달·날의 글자는 더 크게), 매력 요소로 2~5점(0.5점 단위)을 매긴 재미용 지표예요. 점수가 낮다고 부족하다는 뜻은 아니에요.</p></div></div>
  </div></section>`;
  // 결과 맨 위 키워드 칩
  const STR_CHIP={신강:"주관이 뚜렷한",신약:"도움을 잘 받는",중화:"균형 잡힌"};
  const GROUP_CHIP={비겁:"자립형",식상:"표현·재능형",재성:"실속형",관성:"책임감형",인성:"학구형"};
  const pat=chartPatterns(an)[0];
  const bestM=evals.slice().sort((a,b)=>(b.ev.l+b.ev.w)-(a.ev.l+a.ev.w)||a.mo.start-b.mo.start)[0];
  const chips=[dm[0], STR_CHIP[an.strength], GROUP_CHIP[topGroup], pat&&pat!=="균형"?PATTERNS[pat].t:"",
    bestM?`${String(bestM.mo.calYear).slice(2)}년 ${bestM.mo.calMonth}월 운 상승`:""].filter(Boolean);
  const hourNote=ch.hourP?`입력한 시각을 출생지 경도 기준 진태양시(${String(ch.solarH).padStart(2,"0")}:${String(ch.solarM).padStart(2,"0")})로 보정해 ${BR_KR[ch.hourP.b]}시로 잡았어요.${tz.dst?" 출생일이 서머타임 시행 기간이라 1시간을 빼서 계산했어요.":""}`:"태어난 시간을 몰라 시주를 빼고 세 기둥으로 봤어요.";

  $("#result").innerHTML=`
  <section class="r-hero"><div class="wrap">
    <p class="who"><span class="pv-birth">${calType==="lunar"?`음력 ${lunarStr} (양력 ${solarDate.y}.${solarDate.m}.${solarDate.d})`:`양력 ${solarDate.y}.${solarDate.m}.${solarDate.d}`}${ch.hourP?` ${String(data.hh).padStart(2,"0")}:${String(data.mi).padStart(2,"0")}`:""} · </span>${gender==="M"?"남성":"여성"} · ${ANIMALS[ch.yearP.b]}띠</p>
    <h2 class="big"><span class="pv-name">${nm}은 </span>${gzKr(ch.dayP)}(${gzName(ch.dayP)}) 일주,<br>${dm[0]}의 사주예요</h2>
    <div class="chips">${chips.map(c=>`<span class="chip">#${c}</span>`).join("")}</div>
    ${gaugesHTML}
    <div class="pillars">${pillarsHTML}</div>
    <p class="note">테두리 친 글자가 ‘나’를 뜻하는 일간이에요. 글자 아래 작은 글씨는 나와의 관계(십신)예요. ${hourNote}</p>
  </div></section>

  ${abilityHTML}

  ${lifeHTML(ch,an,gender,nm)}

  <section><div class="wrap">
    <h2>타고난 성향</h2>
    <div class="two">
      <div>
        <p>${nm}의 일간은 ${dm[1]}</p>
        <p>${strengthText}</p>
        <p>사주에서 가장 많은 기운은 <b>${topGroup}</b>이에요. ${GROUP_TEXT[topGroup]} ${zeroGroups.length?zeroGroups.map(g=>GROUP_ZERO[g]).join(" "):""}</p>
      </div>
      <div>
        <div class="bars">${barsHTML}</div>
        <p class="small">${elText}</p>
      </div>
    </div>
  </div></section>

  <section><div class="wrap">
    <h2>연애 성향</h2>
    <p>${loveText}</p>
  </div></section>

  ${daeunLifeHTML(ch,an,gender,solarDate.y,cur,nm)}

  <section><div class="wrap">
    <h2>한눈에 보는 월별 운</h2>
    <p class="sec-desc">숫자는 별점(1~5)이에요. 색이 진할수록 좋은 달이에요. 흐린 칸은 지난 3개월, 분홍 음영으로 묶인 세로줄이 이번 달이에요. 표는 옆으로 밀어서 볼 수 있어요.</p>
    <div class="heat-scroll"><table class="heat" style="min-width:${82+heatEvals.length*54}px">${heat}</table></div>
    <div class="heat-legend">아쉬운 달 <i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i><i class="h5"></i> 좋은 달</div>
    <p class="heat-note">💞 <b>연애운</b>은 인연의 별(${gender==="M"?"재성":"관성"})·도화·배우자 자리가 움직이는 정도로 본 <b>새 인연을 만날 기회와 매력이 커지는 정도</b>예요. 그 사람과 잘 맞는지는 <a href="gunghap.html">궁합 보기</a>에서 확인해 보세요.</p>
  </div></section>

  <section><div class="wrap">
    <h2>월별 흐름</h2>
    <p class="sec-desc">사주의 한 달은 양력 달력이 아니라 절기 기준이라 매달 4~8일경에 바뀌어요. 날짜는 해당 월운의 기간이에요. 달을 누르면 풀이가 펼쳐져요.</p>
    ${yearsHTML}
  </div></section>

  <section><div class="wrap">
    <h2>종합 정리</h2>
    <div class="sum-grid">
      <div class="sum-item"><h3>연애</h3><p>${nm}의 연애운이 가장 기대되는 달은 ${listMonths(top("l",true))}이에요.</p></div>
      <div class="sum-item"><h3>일 · 재물</h3><p>${nm}의 일·재물운이 가장 기대되는 달은 ${listMonths(top("w",true))}이에요.</p></div>
      <div class="sum-item"><h3>건강</h3><p>${nm}이 컨디션 관리를 해야 할 달은 ${listMonths(top("h",false))}이에요. 평소엔 ${an.missing.length?an.missing.map(e=>ORGAN[e]).join(", ")+" 쪽을 챙기세요.":ORGAN[STEM_EL[ds]]+" 쪽을 챙기세요."}</p></div>
    </div>
  </div></section>

  ${detailHTML(ch,an,gender,nm,evals,cur)}`;
  $("#result").hidden=false;
}
