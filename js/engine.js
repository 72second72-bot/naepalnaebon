// ===== 사주 계산 엔진 =====
export const STEMS="甲乙丙丁戊己庚辛壬癸", BRANCHES="子丑寅卯辰巳午未申酉戌亥";
export const STEM_KR="갑을병정무기경신임계", BR_KR="자축인묘진사오미신유술해";
export const STEM_EL=["목","목","화","화","토","토","금","금","수","수"];
export const BR_EL=["수","토","목","목","토","화","화","토","금","금","토","수"];
export const BR_YANG=[1,0,1,0,1,0,1,0,1,0,1,0]; // 子양 丑음 ... (체용 기준: 子·午·巳·亥는 용으로 뒤집음)
export const BR_MAIN=[9,5,0,1,4,2,3,5,6,7,4,8]; // 지지 본기 천간 (子=癸 ... 巳=丙 午=丁 亥=壬)
export const ANIMAL="쥐소범토끼용뱀말양원숭이닭개돼지";
export const ANIMALS=["쥐","소","범","토끼","용","뱀","말","양","원숭이","닭","개","돼지"];
export const ELS=["목","화","토","금","수"];
export const EL_HANJA={목:"木",화:"火",토:"土",금:"金",수:"水"};
export const elIdx=e=>ELS.indexOf(e);
export const mod=(a,n)=>((a%n)+n)%n;
// --- 천문: 태양 황경 ---
export function jdFromUTC(ms){return ms/86400000+2440587.5;}
export function utcFromJd(jd){return (jd-2440587.5)*86400000;}
export function sunLon(jd){
  const T=(jd-2451545)/36525, r=Math.PI/180;
  const L0=280.46646+36000.76983*T+0.0003032*T*T;
  const M=(357.52911+35999.05029*T-0.0001537*T*T)*r;
  const C=(1.914602-0.004817*T-0.000014*T*T)*Math.sin(M)+(0.019993-0.000101*T)*Math.sin(2*M)+0.000289*Math.sin(3*M);
  const O=(125.04-1934.136*T)*r;
  return mod(L0+C-0.00569-0.00478*Math.sin(O),360);
}
export function findTerm(target, jdGuess){ // target 황경에 도달하는 JD
  let jd=jdGuess;
  for(let i=0;i<50;i++){
    let d=mod(target-sunLon(jd)+180,360)-180;
    jd+=d*365.2422/360;
    if(Math.abs(d)<1e-6)break;
  }
  return jd;
}
// 한국 표준시 / 서머타임
export const DST=[[1948,"06-01","09-13"],[1949,"04-03","09-11"],[1950,"04-01","09-10"],[1951,"05-06","09-09"],
 [1955,"05-05","09-09"],[1956,"05-20","09-30"],[1957,"05-05","09-22"],[1958,"05-04","09-21"],[1959,"05-03","09-20"],[1960,"05-01","09-18"],
 [1987,"05-10","10-11"],[1988,"05-08","10-09"]];
export function tzInfo(y,m,d){
  const key=`${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
  const ymd=y*10000+m*100+d;
  let meridian=135;
  if(ymd>=19540321&&ymd<19610810) meridian=127.5;
  let dst=false;
  for(const [yy,s,e] of DST){ if(yy===y&&key>=s&&key<e) dst=true; }
  return {meridian,dst};
}
// 입력(현지 시계 시각) → UTC ms, 진태양시 보정 시각(로컬 분)
export function toMoments(y,m,d,hh,mi,lon,useDst){
  const tz=tzInfo(y,m,d);
  const dstOn = useDst===null ? tz.dst : useDst;
  const offsetMin = tz.meridian/15*60 + (dstOn?60:0);
  const utc = Date.UTC(y,m-1,d,hh,mi) - offsetMin*60000;
  const solarLocal = utc + lon*4*60000; // 지방평균태양시
  return {utc, solarLocal, meridian:tz.meridian, dst:dstOn};
}
export function jdn(y,m,d){ // 그레고리력 정오 JDN
  const a=Math.floor((14-m)/12), yy=y+4800-a, mm=m+12*a-3;
  return d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045;
}
export function pillar(si,bi){return {s:si,b:bi};}
export function gzName(p){return STEMS[p.s]+BRANCHES[p.b];}
export function gzKr(p){return STEM_KR[p.s]+BR_KR[p.b];}

export function computeChart(inp){
  // inp: {y,m,d,hh,mi,unknownTime,lon,gender:'M'|'F',useDst:null|bool}
  const hh = inp.unknownTime?12:inp.hh, mi=inp.unknownTime?0:inp.mi;
  const mo=toMoments(inp.y,inp.m,inp.d,hh,mi,inp.lon,inp.useDst);
  const jd=jdFromUTC(mo.utc);
  const lon=sunLon(jd);
  // 년주: 입춘(315°) 기준
  const lcStart = findTerm(315, jdFromUTC(Date.UTC(inp.y,1,4)));
  let sy = inp.y; if(jd<lcStart) sy--;
  const yearP=pillar(mod(sy-4,10),mod(sy-4,12));
  // 월주
  const mIdx=Math.floor(mod(lon-315,360)/30); // 0=寅
  const mStem=mod((yearP.s%5)*2+2+mIdx,10);
  const monthP=pillar(mStem,mod(2+mIdx,12));
  // 일주 (진태양시 기준, 23시 이후는 다음날)
  const sl=new Date(mo.solarLocal);
  let dy=sl.getUTCFullYear(), dm=sl.getUTCMonth()+1, dd=sl.getUTCDate();
  const solarH=sl.getUTCHours(), solarM=sl.getUTCMinutes();
  let dayJ=jdn(dy,dm,dd); if(!inp.unknownTime && solarH>=23) dayJ++;
  const di=mod(dayJ+49,60);
  const dayP=pillar(di%10,di%12);
  // 시주
  let hourP=null;
  if(!inp.unknownTime){
    const hb=Math.floor(mod(solarH+1,24)/2);
    hourP=pillar(mod((dayP.s%5)*2+hb,10),hb);
  }
  // 대운
  const yangYear = yearP.s%2===0;
  const forward = (yangYear && inp.gender==="M") || (!yangYear && inp.gender==="F");
  const curTermLon = 315+mIdx*30;
  let termJd = forward ? findTerm(mod(curTermLon+30,360), jd+15) : findTerm(mod(curTermLon,360), jd-15);
  const days=Math.abs(termJd-jd);
  let startAge=Math.round(days/3); if(startAge<1)startAge=1;
  const daeun=[];
  for(let i=1;i<=9;i++){
    const off=forward?i:-i;
    daeun.push({p:pillar(mod(monthP.s+off,10),mod(monthP.b+off,12)), age:startAge+(i-1)*10});
  }
  return {inp, yearP, monthP, dayP, hourP, solarH, solarM, moments:mo, daeun, startAge, forward, sajuYear:sy};
}

// --- 십신 ---
export const GOD_NAMES=["비견","겁재","식신","상관","편재","정재","편관","정관","편인","정인"];
export function tenGod(dayStem, stemIdx){
  const de=elIdx(STEM_EL[dayStem]), oe=elIdx(STEM_EL[stemIdx]);
  const rel=mod(oe-de,5); // 0 같음,1 내가 생,2 내가 극,3 나를 극,4 나를 생
  const same=(dayStem%2)===(stemIdx%2);
  return GOD_NAMES[rel*2+(same?0:1)];
}
export function godOfBranch(dayStem,b){return tenGod(dayStem,BR_MAIN[b]);}
export const GOD_GROUP={비견:"비겁",겁재:"비겁",식신:"식상",상관:"식상",편재:"재성",정재:"재성",편관:"관성",정관:"관성",편인:"인성",정인:"인성"};

// --- 지지 관계 ---
export const CHUNG=(a,b)=>mod(a-b,12)===6;
export const YUKHAP=[[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];
export const isHap=(a,b)=>YUKHAP.some(([x,y])=>(x===a&&y===b)||(x===b&&y===a));
export const WONJIN=[[0,7],[1,6],[2,9],[3,8],[4,11],[5,10]];
export const isWonjin=(a,b)=>WONJIN.some(([x,y])=>(x===a&&y===b)||(x===b&&y===a));
export const HYUNG=[[2,5],[5,8],[2,8],[1,10],[10,7],[1,7],[0,3]];
export const isHyung=(a,b)=>HYUNG.some(([x,y])=>(x===a&&y===b)||(x===b&&y===a))||(a===b&&[4,6,9,11].includes(a));
export const SAMHAP=[[8,0,4],[2,6,10],[5,9,1],[11,3,7]]; // 수 화 금 목
export const SAMHAP_EL=["수","화","금","목"];
export function banhap(a,b){ for(let i=0;i<4;i++){const g=SAMHAP[i]; if(a!==b&&g.includes(a)&&g.includes(b)&&(a===g[1]||b===g[1])) return SAMHAP_EL[i];} return null;}
export const STEM_HAP=(a,b)=>mod(a-b,10)===5;
export function dohwa(b){ // 도화
  for(let i=0;i<4;i++) if(SAMHAP[i].includes(b)) return [9,3,6,0][i];
}
export function yeokma(b){ for(let i=0;i<4;i++) if(SAMHAP[i].includes(b)) return [2,8,11,5][i]; }

// --- 원국 분석 ---
export function analyze(ch){
  const ds=ch.dayP.s;
  const glyphs=[];
  const pushP=(p,pos)=>{ if(!p)return; glyphs.push({t:"s",i:p.s,el:STEM_EL[p.s],pos}); glyphs.push({t:"b",i:p.b,el:BR_EL[p.b],pos}); };
  pushP(ch.yearP,"년"); pushP(ch.monthP,"월"); pushP(ch.dayP,"일"); pushP(ch.hourP,"시");
  const count={목:0,화:0,토:0,금:0,수:0};
  glyphs.forEach(g=>count[g.el]++);
  // 신강/신약
  const myE=elIdx(STEM_EL[ds]);
  let support=0,total=0;
  glyphs.forEach(g=>{
    if(g.t==="s"&&g.pos==="일")return;
    const w=(g.t==="b"&&g.pos==="월")?2.5:(g.t==="b"&&g.pos==="일")?1.5:1;
    total+=w;
    const rel=mod(elIdx(g.el)-myE,5);
    if(rel===0||rel===4) support+=w;
  });
  const ratio=support/total;
  const strength= ratio>=0.55?"신강":ratio<=0.38?"신약":"중화";
  const missing=ELS.filter(e=>count[e]===0);
  const maxN=Math.max(...ELS.map(e=>count[e]));
  const excess=ELS.filter(e=>count[e]===maxN&&maxN>=3);
  const groups={비겁:0,식상:0,재성:0,관성:0,인성:0};
  glyphs.forEach(g=>{ if(g.t==="s"&&g.pos==="일")return; const god=g.t==="s"?tenGod(ds,g.i):godOfBranch(ds,g.i); groups[GOD_GROUP[god]]++; g.god=god; });
  // 용신(간이): 신강이면 식상/재성/관성 중 부족한 것, 신약이면 인성/비겁
  const relEl=r=>ELS[mod(myE+r,5)];
  let helpful;
  if(strength==="신강") helpful=[relEl(1),relEl(2),relEl(3)];
  else if(strength==="신약") helpful=[relEl(4),relEl(0)];
  else helpful=missing.length?missing:[relEl(1)];
  // (2026-11-04) 이미 3개 이상 있는 기운은 '필요한 기운'에서 뺌 — 물이 많은데 물을 더 채우라는 결과가 나오던 문제(약 11%)
  { const h=helpful.filter(e=>count[e]<3); helpful=h.length?h:[[1,2,3,4,0].map(relEl).sort((x,y)=>count[x]-count[y])[0]]; }
  return {glyphs,count,strength,ratio,missing,excess,groups,helpful,relEl};
}
// --- 월운 생성 ---
export function monthlyRange(fromDate, toYear){
  const out=[];
  let jd=jdFromUTC(fromDate.getTime());
  let lon=sunLon(jd);
  let idx=Math.floor(mod(lon-315,360)/30);
  let start=findTerm(mod(315+idx*30,360), jd-10);
  if(start>jd) start=findTerm(mod(315+idx*30,360), jd-40);
  for(let k=0;k<30;k++){
    const termLon=mod(315+idx*30,360);
    const s=findTerm(termLon, start);
    const e=findTerm(mod(termLon+30,360), s+30);
    const sd=new Date(utcFromJd(s)+9*3600000), ed=new Date(utcFromJd(e)+9*3600000-86400000);
    // 사주년: 寅월(idx0) 시작 시점 기준
    let sy=sd.getUTCFullYear();
    // 丑월(idx 11)은 1월초 시작 → 전년도 사주년
    if(idx===11) sy=sd.getUTCFullYear()-1;
    const yS=mod(sy-4,10);
    const p=pillar(mod((yS%5)*2+2+idx,10),mod(2+idx,12));
    out.push({p,start:sd,end:ed,sajuYear:sy,yearP:pillar(yS,mod(sy-4,12)),calMonth:sd.getUTCMonth()+1,calYear:sd.getUTCFullYear()});
    if(sd.getUTCFullYear()>toYear || (sd.getUTCFullYear()===toYear && sd.getUTCMonth()===11)) break;
    idx=(idx+1)%12; start=e;
  }
  return out;
}
export function lunarToSolar(y,m,d,leap){
  let f;
  try{ f=new Intl.DateTimeFormat("en-u-ca-dangi",{year:"numeric",month:"numeric",day:"numeric",timeZone:"UTC"}); }
  catch(e){ return null; }
  const want=String(m)+(leap?"bis":"");
  for(let t=Date.UTC(y,0,1); t<=Date.UTC(y+1,2,31); t+=86400000){
    const parts=f.formatToParts(new Date(t));
    const g=k=>(parts.find(p=>p.type===k)||{}).value;
    const ry=g("relatedYear")||g("year");
    if(Number(ry)===y && g("month")===want && Number(g("day"))===d){
      const dt=new Date(t); return {y:dt.getUTCFullYear(),m:dt.getUTCMonth()+1,d:dt.getUTCDate()};
    }
  }
  return null;
}
// ===== 월운 점수·문장 =====
export function natalBranches(ch){
  const arr=[{pos:"년",b:ch.yearP.b},{pos:"월",b:ch.monthP.b},{pos:"일",b:ch.dayP.b}];
  if(ch.hourP) arr.push({pos:"시",b:ch.hourP.b});
  return arr;
}
