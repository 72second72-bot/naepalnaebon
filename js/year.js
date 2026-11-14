// ===== 나만의 신년운세 (2026-11-04, 로드맵 1-1·1-2·1-3) =====
// 그해(10월부터는 다음 해) 세운 글자 + 12달 월운 점수 평균 + 대운 속 위치 + 삼재 + 정밀 풀이 '관심 있어요' 버튼
import {esc} from "./util.js";
import {STEM_KR, BR_KR, STEM_EL, BR_EL, EL_HANJA, ANIMALS, SAMHAP, mod, pillar, tenGod, godOfBranch, CHUNG, isHap, isWonjin, monthlyRange, gzKr} from "./engine.js";
import {evalMonth, lifeElements} from "./interpret.js";
import {YEAR_GOD, yearGodText} from "./detail_texts.js";
import {track} from "./stats.js";

// 10월부터는 다음 해를 보여 줌 (신년운세 시즌)
export function targetYear(now=new Date()){ const k=new Date(now.getTime()+9*36e5); return k.getUTCMonth()>=9?k.getUTCFullYear()+1:k.getUTCFullYear(); }

// 삼재: 태어난 해 띠 묶음(삼합) → 그 묶음 첫 글자와 부딪히는 방향의 세 해 (들·눌·날)
const SJ_NAME=["들삼재","눌삼재","날삼재"];
export function samjae(birthB,Y){
  const g=SAMHAP.find(x=>x.includes(birthB)), st=(g[0]+6)%12, yb=mod(Y-4,12);
  const k=mod(yb-st,12);
  const cur=k<3?SJ_NAME[k]:null;
  // 다음 삼재가 시작하는 해 (지금 삼재 중이면 다음 번)
  let ny=Y+1; while(mod(ny-4,12)!==st) ny++;
  const startNow=k<3?Y-k:null;
  return {cur, start:startNow, next:ny, nextEnd:ny+2, animals:g.map(b=>ANIMALS[b])};
}

const SJ_TEXT={
  들삼재:"삼재가 들어오는 첫해예요. 새로 크게 벌이는 일은 한 번 더 살피고, 계약·이사·큰 지출은 서두르지 않는 게 좋아요.",
  눌삼재:"삼재 한가운데 해예요. 무리하게 넓히기보다 지금 가진 것을 지키는 쪽이 안전해요.",
  날삼재:"삼재가 나가는 마지막 해예요. 마무리를 잘하면 다음 해부터 한결 가벼워져요."
};

function monthsOf(Y){ return monthlyRange(new Date(Date.UTC(Y,0,10)),Y).filter(m=>m.calYear===Y).slice(0,12); }
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
const r1=v=>Math.round(v*10)/10;
const stars=v=>`<span class="ny-star">${"★".repeat(Math.round(v))}${"☆".repeat(5-Math.round(v))}</span> <em>${r1(v)}/5</em>`;

export function yearData(f,ch,an,Y=targetYear()){
  const ds=ch.dayP.s, dayB=ch.dayP.b, le=lifeElements(ch,an);
  const yp=pillar(mod(Y-4,10),mod(Y-4,12));
  const sg=tenGod(ds,yp.s), bg=godOfBranch(ds,yp.b);
  const ms=monthsOf(Y).map(mo=>({mo,ev:evalMonth(ch,an,mo,f.gender)}));
  const L=avg(ms.map(x=>x.ev.l)), W=avg(ms.map(x=>x.ev.w)), H=avg(ms.map(x=>x.ev.h));
  // 한 해 글자 보정 (세운이 필요한 기운이면 +, 짐이면 -, 일지 충 -)
  let adj=0; const els=[STEM_EL[yp.s],BR_EL[yp.b]];
  if(els.some(e=>le.good.includes(e))) adj+=0.3; if(els.some(e=>le.bad.includes(e))) adj-=0.3;
  if(CHUNG(yp.b,dayB)) adj-=0.3; else if(isHap(yp.b,dayB)) adj+=0.2;
  const total=Math.max(1,Math.min(5,(L+W+H)/3+adj));
  const best=ms.map(x=>({m:x.mo.calMonth,t:(x.ev.l+x.ev.w+x.ev.h)/3,ev:x.ev}));
  const top=[...best].sort((a,b)=>b.t-a.t).slice(0,2).map(x=>x.m).sort((a,b)=>a-b);
  const low=[...best].sort((a,b)=>a.t-b.t)[0].m;
  const bl=best.reduce((a,b)=>b.ev.l>a.ev.l?b:a).m, bw=best.reduce((a,b)=>b.ev.w>a.ev.w?b:a).m;
  // 대운 속 위치
  const age=Y-f.solarDate.y;
  const di=ch.daeun.findIndex((d,i)=>age>=d.age&&(i===ch.daeun.length-1||age<ch.daeun[i+1].age));
  const dn=di>=0?ch.daeun[di]:null, change=ch.daeun.find(d=>d.age===age);
  let text=yearGodText(sg,age);
  if(CHUNG(yp.b,dayB)) text+=` 한 해의 글자가 태어난 날과 부딪혀 ${age<16?"이사, 전학, 친구 관계 변화가":age>=60?"이사, 생활 환경, 관계 변화가":"이사, 이직, 관계 변화가"} 생기기 쉬워요. 미리 준비하면 좋은 변화로 바꿀 수 있어요.`;
  else if(isHap(yp.b,dayB)) text+=" 한 해의 글자가 태어난 날과 합을 이뤄 가정과 생활이 안정되기 좋아요.";
  else if(isWonjin(yp.b,dayB)) text+=" 한 해의 글자가 태어난 날과 원진이라 가까운 사람과 사소한 오해가 생기기 쉬우니 말을 아껴 주세요.";
  const goodE=els.find(e=>le.good.includes(e)), badE=els.find(e=>le.bad.includes(e));
  if(goodE) text+=` 나에게 힘이 되는 ${goodE}(${EL_HANJA[goodE]}) 기운이 들어오는 해라 전체 흐름이 순탄한 편이에요.`;
  else if(badE) text+=` 짐이 되는 ${badE}(${EL_HANJA[badE]}) 기운이 강해지는 해라 욕심을 줄이고 페이스를 지키는 게 좋아요.`;
  return {Y,yp,sg,bg,L,W,H,total,best,top,low,bl,bw,age,dn,change,text,sj:samjae(ch.yearP.b,Y)};
}

// 삼재만 따로 (운의 열쇠 등에서 한 줄로 쓸 때)
export function samjaeLine(ch,Y=targetYear()){
  const s=samjae(ch.yearP.b,Y), a=ANIMALS[ch.yearP.b];
  return s.cur?`${a}띠는 ${Y}년이 <b>${s.cur}</b>예요(${s.start}~${s.start+2}년).`:`${a}띠의 다음 삼재는 <b>${s.next}~${s.nextEnd}년</b>이에요. ${Y}년은 삼재가 아니에요.`;
}

export function yearHTML(f,ch,an,nm,opt={}){
  const d=yearData(f,ch,an,opt.Y);
  const {Y,yp,sj}=d, ani=ANIMALS[ch.yearP.b];
  const bars=d.best.map(x=>`<div class="ny-bar${d.top.includes(x.m)?" hi":""}${x.m===d.low?" lo":""}" style="--h:${Math.round((x.t-1)/4*100)}%"><i></i><span>${x.m}월</span></div>`).join("");
  const sjBox=sj.cur
    ?`<div class="ny-sj on"><b>⚠️ ${Y}년은 ${esc(ani)}띠의 ${sj.cur}</b><p>${SJ_TEXT[sj.cur]} 다만 삼재는 띠 하나로 보는 참고 사항이에요. 실제 흐름은 위의 달별 점수처럼 사주 전체로 봐야 정확해요.</p></div>`
    :`<div class="ny-sj"><b>✅ ${Y}년은 삼재가 아니에요</b><p>${esc(ani)}띠의 다음 삼재는 <b>${sj.next}~${sj.nextEnd}년</b>이에요(${sj.animals.join("·")}띠가 함께 들어요). 삼재는 띠 하나로 보는 참고 사항이니 너무 걱정하지 않아도 돼요.</p></div>`;
  const dnLine=d.dn?`${d.age}세(${Y}년)는 <b>${d.dn.age}~${d.dn.age+9}세 ${gzKr(d.dn.p)} 대운</b> 안에 있어요.${d.change?` <b>올해 새 대운으로 바뀌는 해</b>라 생활의 큰 틀이 달라지기 쉬워요.`:""}`:"";
  const interested=(()=>{ try{ return localStorage.getItem("naepal_int_ny"+Y)==="1"; }catch(e){ return false; } })();
  return `<section class="ny" id="ny${Y}"><div class="wrap">
    <h2>🎍 ${Y} 나의 신년운세</h2>
    <p class="sec-desc">${Y}년은 <span class="hanja">${"甲乙丙丁戊己庚辛壬癸"[yp.s]}${"子丑寅卯辰巳午未申酉戌亥"[yp.b]}</span>(${gzKr(yp)})년이에요. ${nm} 일간에게는 <b>${d.sg}</b>의 해예요.</p>
    <div class="ny-card">
      <div class="ny-total"><span>${Y} 종합운</span>${stars(d.total)}</div>
      <div class="ny-three"><div><span>💞 연애</span>${stars(d.L)}</div><div><span>💼 일·재물</span>${stars(d.W)}</div><div><span>🌿 건강</span>${stars(d.H)}</div></div>
      <p class="ny-text">${esc(d.text)}</p>
      <h3>달별 흐름</h3>
      <div class="ny-bars" role="img" aria-label="${Y}년 달별 흐름">${bars}</div>
      <p class="ny-pick">🌸 가장 좋은 달 <b>${d.top.map(m=>m+"월").join("·")}</b> · 연애 <b>${d.bl}월</b> · 일·재물 <b>${d.bw}월</b> · 쉬어 갈 달 <b>${d.low}월</b></p>
      ${dnLine?`<p class="ny-dn">🧭 ${dnLine}</p>`:""}
      ${sjBox}
    </div>
    <div class="ny-pro">
      <p><b>🔒 ${Y} 정밀 풀이 (준비 중)</b><br>달마다 좋은 날·조심할 날, 대운이 바뀌는 시기, 연애·돈·건강을 더 자세히 풀어 드리는 리포트를 준비하고 있어요.</p>
      <button type="button" class="btn line ny-int" data-y="${Y}"${interested?" disabled":""}>${interested?"💌 관심 고마워요! 준비되면 여기서 알려 드릴게요":"🙋 이런 리포트가 있으면 보고 싶어요"}</button>
    </div>
  </div></section>`;
}

export function wireYear(root){
  root.querySelectorAll(".ny-int").forEach(b=>b.onclick=()=>{
    const Y=b.dataset.y;
    try{ localStorage.setItem("naepal_int_ny"+Y,"1"); }catch(e){}
    track("visit",{page:"interest·ny"+Y,new_today:false});
    b.textContent="💌 관심 고마워요! 준비되면 여기서 알려 드릴게요"; b.disabled=true;
  });
}
