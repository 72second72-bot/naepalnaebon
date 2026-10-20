// ===== 나와 찰떡인 사람 (2026-10-20, 시험) =====
// 내 나이 ±7년 안 모든 날짜(약 5천 개)를 궁합 공식(js/gh_score.js, 궁합 보기와 같은 공식)으로 계산해
// 상대 일주(태어난 날의 두 글자)별로 묶어 평균이 높은 순서 TOP 5 + 띠 + 잘 맞는 사람 특징 + 재미로 보는 인연 힌트
// 태어난 시간은 궁합 점수(일간·일지·띠·오행 보완)에 거의 영향이 없어 '시간 모름'으로 계산
import {esc} from "./util.js";
import {computeChart, analyze, STEMS, BRANCHES, STEM_KR, BR_KR, STEM_EL, BR_EL, ELS, EL_HANJA, ANIMALS, SAMHAP, isHap, CHUNG, gzName, gzKr} from "./engine.js";
import {lifeElements, evalMonth} from "./interpret.js";
import {stemRelation, branchRelation, elementCount, W_CDF, scoreFromPct} from "./gh_score.js";
import {STEM_ICON, STEM_IMG} from "./gunghap_texts3.js";
import {encodeShare, periodMonths} from "./person.js";

const REL_LINE={hap:"천간합: 서로 첫눈에 끌리는 짝",gives:"내가 아낌없이 챙겨 주고 싶은 사람",given:"나를 북돋아 주고 채워 주는 사람",same:"말 안 해도 통하는 친구 같은 사람",controls:"내가 이끌고 상대가 믿고 따르는 사이",controlled:"나를 단단히 잡아 주는 든든한 사람"};
const DAY_LINE={hap:"배우자 자리끼리 합을 이뤄 함께 살면 편해요",banhap:"생활 리듬이 비슷해 같이 있으면 편해요",none:"생활 방식이 무난하게 맞아요",same:"생활 습관이 닮았어요"};
// 오행별 사람 특징 · 분위기 · 만나기 좋은 곳 (재미로 보는 전통 상징)
const EL_TRAIT={
 목:{p:"꾸준하고 따뜻하게 챙겨 주는 사람",look:"키가 크고 선이 가는, 단정한 분위기",place:"공원·산책길·서점·스터디 모임",act:"같이 걷고 배우는 데이트"},
 화:{p:"밝고 표현이 솔직한 사람",look:"웃는 얼굴이 환하고 눈빛이 또렷한 분위기",place:"공연장·축제·맛집 모임·여행지",act:"새로운 곳에 같이 가 보는 데이트"},
 토:{p:"듬직하고 한결같은 사람",look:"편안하고 듬직한, 믿음 가는 분위기",place:"동네 모임·소개 자리·가족 행사",act:"맛있는 거 먹고 오래 수다 떠는 데이트"},
 금:{p:"깔끔하고 약속을 잘 지키는 사람",look:"이목구비가 또렷하고 깔끔한 분위기",place:"운동 모임·전시회·직장·자격증 공부",act:"함께 목표를 세우고 해내는 데이트"},
 수:{p:"차분하고 생각이 깊은 사람",look:"눈빛이 깊고 차분한, 조용한 분위기",place:"카페·바닷가·온라인 모임·밤 산책",act:"조용한 곳에서 깊은 얘기 나누는 데이트"}
};
const pct=w=>{ let row=W_CDF[0]; for(const x of W_CDF) if(Math.abs(x[0]-w)<Math.abs(row[0]-w)) row=x; return (row[1]+row[2])/2; };

export function matchData(f,ch,an){
  const la=lifeElements(ch,an), me=f.gender, you=me==="M"?"F":"M";
  const Y=f.solarDate.y, groups=new Map();
  for(let y=Y-7;y<=Y+7;y++) for(let m=1;m<=12;m++) for(let d=1,n=new Date(y,m,0).getDate();d<=n;d++){
    if(y>new Date().getFullYear()-15) continue;   // 너무 어린 나이는 빼기
    const cb=computeChart({y,m,d,hh:12,mi:0,unknownTime:true,lon:126.98,gender:you,useDst:null}), ab=analyze(cb), lb=lifeElements(cb,ab);
    // 궁합 보기(js/gunghap.js compute)와 같은 가중 평균 w
    let rel=stemRelation(ch,cb); const mePf=rel==="controls"?me:rel==="controlled"?you:null;
    const spouse=(rel==="controls"||rel==="controlled")&&mePf==="M";
    const r2=rel==="controlled"?"controls":rel==="given"?"gives":rel;
    const pS={hap:5,gives:4,same:4,controls:spouse?4:2}[r2];
    const dRel=branchRelation(ch.dayP.b,cb.dayP.b,false), lS={hap:5,banhap:4,none:3,same:3,hyung:2,wonjin:2,chung:1}[dRel];
    const yRel=branchRelation(ch.yearP.b,cb.yearP.b,true), yS={samhap:5,hap:5,same:4,none:3,hyung:2,wonjin:2,chung:2}[yRel];
    const ea=la.good.find(e=>elementCount(ab,e)>=2), eb=lb.good.find(e=>elementCount(an,e)>=2);
    const cS=ea&&eb?5:ea||eb?4:2;
    const w=pS*0.30+lS*0.30+yS*0.15+cS*0.25;
    const key=cb.dayP.s*12+cb.dayP.b;
    if(!groups.has(key)) groups.set(key,{p:cb.dayP,rel,dRel,sum:0,n:0,best:[],els:{}});
    const g=groups.get(key); g.sum+=w; g.n++; g.best.push({y,m,d,w,yRel});
    if(ea) g.els[ea]=(g.els[ea]||0)+1;
  }
  const list=[...groups.values()].map(g=>({...g,avg:g.sum/g.n})).sort((a,b)=>b.avg-a.avg);
  // 같은 끝 글자(일지)는 2개까지만 → 다양한 사람이 보이게
  const pick=[], perB={}; for(const g of list){ if((perB[g.p.b]||0)>=2) continue; perB[g.p.b]=(perB[g.p.b]||0)+1; pick.push(g); if(pick.length>=5) break; }
  const top=pick.map(g=>{
    g.best.sort((a,b)=>b.w-a.w||Math.abs(a.y-Y)-Math.abs(b.y-Y));
    const ex=[]; for(const b of g.best){ if(ex.length>=3) break; if(!ex.some(e=>e.y===b.y)) ex.push(b); }
    g.score=scoreFromPct(pct(g.avg)); g.ex=ex.sort((a,b)=>a.y-b.y||a.m-b.m||a.d-b.d);
    g.fill=Object.entries(g.els).sort((a,b)=>b[1]-a[1])[0]?.[0]||null;
    return g;
  });
  // 띠: 삼합(4·8살 차이) > 육합 > 같은 띠, 충(6살 차이)은 노력형
  const yb=ch.yearP.b, ddi=[];
  for(let k=0;k<12;k++){ if(k===yb) continue;
    const rel=SAMHAP.some(g=>g.includes(yb)&&g.includes(k))?"samhap":isHap(yb,k)?"hap":CHUNG(yb,k)?"chung":null; if(!rel) continue;
    const ys=[]; for(let y=Y-9;y<=Y+9;y++) if(((y-4)%12+12)%12===k) ys.push(y);
    ddi.push({k,rel,ys}); }
  ddi.sort((a,b)=>({samhap:0,hap:1,chung:2}[a.rel]-{samhap:0,hap:1,chung:2}[b.rel]));
  // 잘 맞는 사람 특징: TOP5 상대 일간 오행 + 내게 필요한 오행
  const cnt={}; top.forEach((g,i)=>{ const e=STEM_EL[g.p.s]; cnt[e]=(cnt[e]||0)+(5-i); });
  const mainEl=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0], needEl=la.good[0];
  // 재미로 보는 인연 시기: 앞으로 연애운이 가장 높은 달 2개
  const months=periodMonths().map(mo=>({mo,l:evalMonth(ch,an,mo,me).l})).sort((a,b)=>b.l-a.l||a.mo.start-b.mo.start).slice(0,2).sort((a,b)=>a.mo.start-b.mo.start);
  return {top,ddi,mainEl,needEl,months,you};
}

export function matchHTML(f,ch,an){
  const D=matchData(f,ch,an), nm=f.name?esc(f.name)+"님":"나";
  const raw=f.raw;
  const link=b=>"gunghap.html#"+encodeShare({a:raw,b:{n:"",g:D.you,c:"s",lp:"",y:String(b.y),m:String(b.m),d:String(b.d),t:"",p:raw.p||"126.98"}});
  const cards=D.top.map((g,i)=>{ const S=STEMS[g.p.s];
    return `<li class="mt-card">
      <div class="mt-rank">${i+1}</div>
      <div class="mt-main">
        <p class="mt-name"><span class="mt-ic">${STEM_ICON[S]}</span><b class="hanja">${gzName(g.p)}</b> ${gzKr(g.p)}일생 <em>${STEM_IMG[S]} 같은 사람</em></p>
        <p class="mt-why">${REL_LINE[g.rel]}${DAY_LINE[g.dRel]?" · "+DAY_LINE[g.dRel]:""}${g.fill?` · 나에게 필요한 ${g.fill}(${EL_HANJA[g.fill]}) 기운을 채워 줘요`:""}</p>
        <p class="mt-ex">예를 들면 ${g.ex.map(b=>`<a href="${link(b)}">${b.y}.${b.m}.${b.d}</a>`).join(" · ")}</p>
      </div>
      <div class="mt-score"><b>${g.score}</b><small>점</small></div></li>`; }).join("");
  const RD={samhap:["삼합","4살·8살 차이, 셋이 한 팀을 이루는 전통적인 찰떡 궁합"],hap:["육합","서로 짝을 이루는 합, 편안하게 오래가는 사이"],chung:["충","6살 차이, 끌리지만 부딪히기도 하는 노력형"]};
  const ddi=D.ddi.map(x=>`<li class="${x.rel}"><b>${ANIMALS[x.k]}띠</b> <span class="mt-tag">${RD[x.rel][0]}</span><span class="mt-ys">${x.ys.map(y=>y+"년").join(", ")}생</span><small>${RD[x.rel][1]}</small></li>`).join("");
  const T=EL_TRAIT[D.mainEl], N=EL_TRAIT[D.needEl];
  const mon=D.months.map(x=>`${x.mo.calYear!==new Date().getFullYear()?x.mo.calYear+"년 ":""}${x.mo.calMonth}월`).join(", ");
  return `<section class="match" id="match"><div class="wrap">
    <h2>💞 나와 찰떡인 사람</h2>
    <p class="sec-desc">${nm}의 나이 ±7년 안에 태어난 모든 날짜(약 5천 개)를 궁합 보기와 같은 공식으로 계산해, 태어난 날의 두 글자(일주)별로 가장 잘 맞는 순서를 골랐어요.</p>
    <h3>찰떡 일주 TOP 5</h3>
    <ol class="mt-list">${cards}</ol>
    <p class="small">날짜를 누르면 그 생일과의 궁합을 자세히 볼 수 있어요. 주변에 같은 일주 생일이 있는지 찾아보세요!</p>
    <h3>잘 맞는 띠</h3>
    <ul class="mt-ddi">${ddi}</ul>
    <p class="small">흔히 말하는 '4살 차이 궁합'이 바로 삼합이에요. 띠는 큰 흐름만 보는 거라, 실제 궁합은 일주와 오행이 더 중요해요.</p>
    <h3>찰떡인 사람의 특징</h3>
    <div class="mt-trait">
      <p><b>성격</b> ${T.p}${N!==T?`, 그리고 ${N.p.replace(/ 사람$/,"")} 면이 있으면 더 좋아요`:""}</p>
      <p><b>분위기</b> ${T.look}</p>
      <p><b>잘 맞는 데이트</b> ${T.act}</p>
    </div>
    <h3>재미로 보는 인연 힌트</h3>
    <div class="mt-hint">
      <p>🗓 <b>인연운이 강한 달</b> ${mon||"올해 남은 달"}</p>
      <p>📍 <b>만나기 좋은 곳</b> ${N.place}</p>
      <p class="small">사주는 '어디서 누구를 만난다'를 정확히 맞히지 못해요. 나에게 필요한 기운(${D.needEl})과 연애운이 강한 달을 바탕으로 한 전통적인 상징이니 재미로만 봐 주세요.</p>
    </div>
  </div></section>`;
}
