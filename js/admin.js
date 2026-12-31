// ===== 관리자 통계 페이지 =====
import {$, esc} from "./util.js";
import {initTheme} from "./theme.js";
import {rpc, statsOn} from "./stats.js";
import {PLACES, encodeShare} from "./person.js";
import {CARDS} from "./tarot_cards.js";
import {mix, STEMS as MX_STEMS} from "./mbti_saju.js";

initTheme();
const fmt=n=>Number(n||0).toLocaleString("ko-KR");
const pct=(n,t)=>t?Math.round(n/t*100):0;
let pw="", stats=null, page=0, tpage=0, query="", curTab="sum";
const PAGE_SIZE=50;
try{ pw=sessionStorage.getItem("adminPw")||""; }catch(e){}

const range=()=>+document.querySelector("input[name=range]:checked").value;
const RANGE_NAME={1:"오늘",7:"최근 7일",30:"최근 한 달",365:"최근 1년",0:"전체 기간"};

async function call(fn,body){
  const res=await rpc(fn,{pw,...body});
  if(!res.ok){
    const b=await res.json().catch(()=>({}));
    const err=new Error(/비밀번호/.test(b.message||"")?"비밀번호가 맞지 않아요.":(b.message||("오류 "+res.status)));
    err.auth=/비밀번호/.test(b.message||"");
    throw err;
  }
  return res.json();
}

async function load(){
  $("#err").textContent="";
  if(!statsOn()){ $("#err").textContent="아직 Supabase 연결 정보가 설정되지 않았어요."; return; }
  try{ stats=await call("get_stats",{days:range()}); }
  catch(e){
    $("#err").textContent=e.message;
    if(e.auth){ $("#login").hidden=false; $("#dash").hidden=true; try{sessionStorage.removeItem("adminPw");}catch(_){} }
    return;
  }
  try{ sessionStorage.setItem("adminPw",pw); localStorage.setItem("naepal_admin_dev","1"); }catch(e){}   // 이 기기 등록: 사이트 맨 아래에 "관리" 글자
  $("#login").hidden=true; $("#dash").hidden=false;
  render(stats);
  page=0; loadRecords(); loadTrash(); loadGhDetail(); loadEngage(); loadTarot(); loadErrors();
}

// ---------- 궁합 기록 풀어 읽기 ----------
// page 예: 'gunghap·lover·사귐1~3년+4' → 관계·사귄 기간·보너스. score 칸은 보너스 뺀 사주 궁합 점수
const REL_NAME={lover:"연인",friend:"친구",work:"직장 동료",family:"가족"};
const SINCE_KEY={"100일전":1,"1년안":2,"1~3년":3,"3년넘음":4};
const SINCE_NAME={"100일전":"100일 전","1년안":"1년 안","1~3년":"1~3년","3년넘음":"3년 넘음"};
function ghInfo(r){
  if(r.kind!=="gunghap") return null;
  const p=String(r.page||"").split("·");
  const rel=p[1]||"lover", m=(p[2]||"").match(/^사귐(.+)\+(\d+)$/);
  const since=m?m[1]:null, bonus=m?+m[2]:0, base=r.score;
  return {rel,since,bonus,base,total:base==null?null:Math.min(100,base+bonus)};
}
// 기록 → 결과 화면 주소 (&adm=1: 관리자가 열어 본 건 통계에 안 셈). 윤달 여부는 저장하지 않아 평달로 열림
function rawOf(x){
  const p=(PLACES.find(([,l])=>l===x.place)||PLACES[0])[0];
  return {n:x.name||"",g:x.gender||"",c:x.cal||"s",lp:"",y:x.birth_y??"",m:x.birth_m??"",d:x.birth_d??"",t:x.birth_time||"",p};
}
function resultUrl(r){
  if(r.kind==="saju") return "./#"+encodeShare({s:rawOf(r)})+"&adm=1";
  if(r.kind==="gunghap"&&r.partner){
    const gi=ghInfo(r);
    return "./gunghap.html#"+encodeShare({a:rawOf(r),b:rawOf(r.partner)})+"&r="+gi.rel+(gi.since?"&c="+SINCE_KEY[gi.since]:"")+"&adm=1";
  }
  return null;
}
const scoreText=r=>{
  const gi=ghInfo(r); if(!gi||gi.base==null) return "";
  return gi.bonus?` ${gi.total}점 <span class="small">(사주 ${gi.base} + 사귐 ${gi.bonus} · ${esc(SINCE_NAME[gi.since]||gi.since)})</span>`:` ${gi.base}점`;
};

// ---------- 그리는 부품 ----------
// sub(작은 설명)는 광고 자리·오류 위치처럼 방문 기록(page)에서 온 글자도 들어가니 꼭 esc (2026-11-24 보안 점검)
const tile=(label,v,sub)=>`<div class="ad-tile"><div class="ad-tl">${label}</div><div class="ad-tv">${fmt(v)}</div>${sub?`<div class="ad-ts">${esc(sub)}</div>`:""}</div>`;

// 세로 막대 (단일 계열, 막대마다 툴팁). rows: [{label, v, tip}]
function columns(title,rows,{note="",every=1}={}){
  const max=Math.max(1,...rows.map(r=>r.v));
  const n=Math.max(rows.length,1), W=Math.max(n*16,280), H=140, slot=W/n, bw=Math.max(3,Math.min(slot-2,28));
  const bars=rows.map((r,i)=>{
    const h=r.v?Math.max(3,r.v/max*(H-18)):0, x=i*slot+(slot-bw)/2;
    return `<g class="ad-bar"><rect x="${i*slot}" y="0" width="${slot}" height="${H}" fill="transparent"><title>${esc(r.tip||r.label)} ${fmt(r.v)}</title></rect>`+
      (h?`<rect x="${x}" y="${H-h}" width="${bw}" height="${h}" rx="2" class="ad-fill"><title>${esc(r.tip||r.label)} ${fmt(r.v)}</title></rect>`:"")+`</g>`;
  }).join("");
  const last=rows.length-1, showLast=every===1||last%every>=every/2; // 마지막 라벨이 바로 앞 라벨과 겹치지 않을 때만
  const labels=rows.map((r,i)=>i%every===0||(i===last&&showLast)?`<span style="left:${(i+0.5)/n*100}%">${esc(r.label)}</span>`:"").join("");
  return `<div class="ad-card"><h3>${title}</h3><p class="ad-max">${note||"최고 "+fmt(max)}</p>
    <div class="ad-chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${title}">
    <line x1="0" y1="${H-0.5}" x2="${W}" y2="${H-0.5}" class="ad-axis"/>${bars}</svg></div>
    <div class="ad-xl2">${labels}</div></div>`;
}

// 가로 막대 목록 (값은 숫자와 %로도 표시)
// 2026-11-21 민수님 '유입·기기, 사람·결과가 너무 길고 여백이 많음' → 순위 목록(order 없음)은 위 5개만, 나머지는 '더 보기'로 펼침
// 홈 화면 앱(PWA, 2026-12-31): js/pwa.js·sitebar.js가 남긴 'pwa·…' 기록 + 앱으로 연 방문(유입 app)
function appCard(s){
  const P=Object.entries(s.pages||{}), sum=re=>P.filter(([k])=>re.test(k)).reduce((a,[,n])=>a+n,0);
  const rows={"설치 버튼·안내 누름":sum(/^pwa·버튼·/),"설치 창에서 '설치'":sum(/^pwa·선택·accepted/),"설치 완료 (안드로이드·PC)":sum(/^pwa·설치$/),"앱 아이콘으로 연 방문 (하루 1번)":(s.src||{}).app||0,"카드 닫기 (×)":sum(/^pwa·닫기/)};
  return barList("📲 홈 화면 앱",rows,{},Object.keys(rows)).replace("</h3>","</h3><p class=\"small\">아이폰은 설치를 알려 주지 않아서 '설치 완료'엔 안 세지고, 앱 아이콘으로 열 때 '앱으로 연 방문'에 세져요.</p>");
}
function barList(title,obj,labelMap={},order,top=5){
  const entries=Object.entries(obj||{});
  if(order) entries.sort((a,b)=>{const ia=order.indexOf(a[0]), ib=order.indexOf(b[0]); return (ia<0?99:ia)-(ib<0?99:ib);}); else entries.sort((a,b)=>b[1]-a[1]);
  const total=entries.reduce((s,[,n])=>s+n,0), max=Math.max(1,...entries.map(([,n])=>n));
  const row=([k,n])=>{const l=labelMap[k]??k; return `<div class="ad-hb" title="${esc(l)} ${fmt(n)}건 (${pct(n,total)}%)">
    <span class="ad-hl">${esc(l)}</span><span class="ad-ht"><i style="width:${n/max*100}%"></i></span><span class="ad-hv">${fmt(n)} <small>${pct(n,total)}%</small></span></div>`;};
  const cut=order||entries.length<=top+1?entries.length:top;
  const rest=entries.slice(cut);
  return `<div class="ad-card"><h3>${title}</h3>${entries.slice(0,cut).map(row).join("")||'<p class="small">아직 데이터가 없어요.</p>'}${rest.length?`<details class="ad-more"><summary>나머지 ${rest.length}개 더 보기</summary>${rest.map(row).join("")}</details>`:""}</div>`;
}
// 두세 칸짜리 비율(성별·양음력·공유 링크 등)은 상자 하나에 한 줄 막대로 모음 (2026-11-21, 작은 상자가 큰 그래프 옆에 빈자리를 만들던 것)
function splitCard(title,items){
  const C=["#E5484D","#2F3C7E","#E9A23C","#1D8257","#8A92A3"];
  const rows=items.map(([name,obj,lm={},order])=>{
    const e=Object.entries(obj||{}).filter(([,n])=>n>0);
    if(order) e.sort((a,b)=>{const ia=order.indexOf(a[0]), ib=order.indexOf(b[0]); return (ia<0?99:ia)-(ib<0?99:ib);}); else e.sort((a,b)=>b[1]-a[1]);
    const tot=e.reduce((x,[,n])=>x+n,0);
    if(!tot) return `<div class="ad-split"><div class="ad-sp-h"><span>${name}</span></div><p class="small">아직 데이터가 없어요.</p></div>`;
    const lab=k=>lm[k]??k;
    return `<div class="ad-split"><div class="ad-sp-h"><span>${name}</span><small>${fmt(tot)}건</small></div>
      <div class="ad-sp-bar">${e.map(([k,n],i)=>`<i style="width:${n/tot*100}%;background:${C[i%C.length]}" title="${esc(lab(k))} ${fmt(n)}건 (${pct(n,tot)}%)"></i>`).join("")}</div>
      <div class="ad-sp-lg">${e.map(([k,n],i)=>`<span><b style="background:${C[i%C.length]}"></b>${esc(lab(k))} <em>${pct(n,tot)}%</em></span>`).join("")}</div></div>`;
  }).join("");
  return `<div class="ad-card ad-split-card"><h3>${title}</h3>${rows}</div>`;
}
// 순서가 정해진 긴 분포(나이·달·시간대·띠·일간)는 가로 막대 줄 대신 작은 세로 막대 하나로
function colList(title,obj,keys,short,full){
  const rows=keys.map(k=>({label:short(k),v:+((obj||{})[k]||0),tip:full(k)}));
  const total=rows.reduce((a,r)=>a+r.v,0), top=rows.reduce((a,r)=>r.v>a.v?r:a,{v:-1});
  return columns(title,rows,{note:total?`가장 많음: ${esc(top.tip)} ${fmt(top.v)}건 (${pct(top.v,total)}%)`:"아직 데이터가 없어요."});
}

// ---------- 이름표 ----------
const AGE=Object.fromEntries([0,10,20,30,40,50,60,70,80,90,100].map(a=>[String(a),a===0?"10세 미만":a+"대"]));
const PAGE={index:"사주 보기",gunghap:"궁합 보기",tarot:"타로","tarot·뽑기·today":"타로 뽑기 · 오늘의 카드","tarot·뽑기·love":"타로 뽑기 · 이번 주 연애","tarot·뽑기·work":"타로 뽑기 · 이번 주 일·공부","tarot·뽑기·money":"타로 뽑기 · 이번 주 재물",privacy:"개인정보처리방침",guide:"이용 안내",admin:"관리자"};
const SRC={app:"📲 홈 화면 앱",kakao:"카카오톡",naver:"네이버",google:"구글",daum:"다음",instagram:"인스타그램",facebook:"페이스북",youtube:"유튜브",x:"X(트위터)",bing:"빙",direct:"직접 입력·즐겨찾기",other:"기타 사이트","?":"알 수 없음"};
const YN={true:"예",false:"아니요","?":"알 수 없음"};
const WEEK={1:"월",2:"화",3:"수",4:"목",5:"금",6:"토",7:"일"};
const SIJI=["자시 (23~01시)","축시 (01~03시)","인시 (03~05시)","묘시 (05~07시)","진시 (07~09시)","사시 (09~11시)","오시 (11~13시)","미시 (13~15시)","신시 (15~17시)","유시 (17~19시)","술시 (19~21시)","해시 (21~23시)"];
const ILGAN={甲:"甲 갑목 (큰 나무)",乙:"乙 을목 (꽃·덩굴)",丙:"丙 병화 (태양)",丁:"丁 정화 (촛불)",戊:"戊 무토 (큰 산)",己:"己 기토 (논밭)",庚:"庚 경금 (바위)",辛:"辛 신금 (보석)",壬:"壬 임수 (바다)",癸:"癸 계수 (빗물)"};
const DDI=["쥐","소","범","토끼","용","뱀","말","양","원숭이","닭","개","돼지"];
const EL5=["목","화","토","금","수"];
const g=x=>x==="M"?"남":x==="F"?"여":"";
const kst=iso=>new Date(iso).toLocaleString("ko-KR",{timeZone:"Asia/Seoul",year:"2-digit",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false});
const birth=r=>r.birth_y?`${r.cal==="l"?"음 ":""}${r.birth_y}.${r.birth_m}.${r.birth_d}${r.birth_time?" "+r.birth_time.slice(0,2)+":"+r.birth_time.slice(2):r.time_known===false?" (시간 모름)":""}`:"";

// 기간에 맞는 추이 그래프: 오늘은 시간별, 3달 이하는 날짜별, 그보다 길면 월별
function trend(s){
  const days=s.days||1, daily=s.daily||[];
  if(range()===1){
    const H=[...Array(24).keys()];
    return columns("오늘 시간별 방문자",H.map(h=>({label:h+"시",v:(s.visit_hour||{})[h]||0,tip:`${h}시 방문자`})),{every:3})+
           columns("오늘 시간별 실행",H.map(h=>({label:h+"시",v:(s.hour||{})[h]||0,tip:`${h}시 실행`})),{every:3});
  }
  let rows=daily.map(r=>({k:r.d,label:r.d.slice(5).replace("-","/"),u:r.uniques||0,x:(r.saju||0)+(r.gunghap||0)}));
  let unit="날짜별";
  if(days>92){
    const m={}; rows.forEach(r=>{const k=r.k.slice(0,7); (m[k]=m[k]||{k,label:k.slice(2).replace("-","."),u:0,x:0}); m[k].u+=r.u; m[k].x+=r.x;});
    rows=Object.values(m); unit="월별";
  }
  const every=Math.max(1,Math.ceil(rows.length/8));
  return columns(`${unit} 방문자`,rows.map(r=>({label:r.label,v:r.u,tip:`${r.label} 방문자`})),{every})+
         columns(`${unit} 실행 (사주+궁합)`,rows.map(r=>({label:r.label,v:r.x,tip:`${r.label} 실행`})),{every});
}

function render(s){
  const p=s.period||{}, t=s.today||{};
  const runs=(p.saju||0)+(p.gunghap||0);
  // 방문 세 가지 (2026-10-16): 페이지 열람(광고 클릭 기록은 뺌) / 하루 1번(new_today) / 누적 1번(하루 첫 방문 중 revisit=false = 그 기기 첫 방문)
  const adN=Object.entries(s.pages||{}).filter(([k])=>k.startsWith("ad·")).reduce((a,[,n])=>a+n,0);
  const errN=Object.entries(s.pages||{}).filter(([k])=>k.startsWith("err·")).reduce((a,[,n])=>a+n,0);   // 화면 오류 기록(2026-11-21)도 열람에서 뺌
  const gmN=Object.entries(s.pages||{}).filter(([k])=>k.startsWith("gm·")).reduce((a,[,n])=>a+n,0);   // 우리 모임 사람별 기록(2026-12-01)도 열람에서 뺌
  const pwaN=Object.entries(s.pages||{}).filter(([k])=>k.startsWith("pwa·")).reduce((a,[,n])=>a+n,0);   // 홈 화면 앱 설치 버튼·설치 기록(2026-12-31)도
  const pv=Math.max(0,(p.visits||0)-adN-errN-gmN-pwaN), firstDev=(s.revisit||{})["false"]||0;
  const from=s.from?String(s.from).slice(0,10):"";
  const panel=(id,html)=>`<section class="ad-panel" data-panel="${id}"${id===curTab?"":" hidden"}>${html}</section>`;
  $("#out").innerHTML=panel("sum",`
    <p class="small ad-range-note">${RANGE_NAME[range()]} (${from} 00시 ~ 지금, 한국 시간)</p>
    <div class="ad-tiles">
      ${tile("페이지 열람",pv,adN||errN||gmN||pwaN?`새로고침·재접속 모두 · ${[adN?`광고 클릭 ${fmt(adN)}`:"",errN?`오류 기록 ${fmt(errN)}`:"",gmN?`모임 사람별 기록 ${fmt(gmN)}`:"",pwaN?`앱 설치 버튼 ${fmt(pwaN)}`:""].filter(Boolean).join("·")} 뺌`:"새로고침·재접속 모두")}
      ${tile("방문자 (하루 1번)",p.uniques,(range()===1?"같은 기기는 하루 1번":`오늘 ${fmt(t.uniques)} · 같은 기기 하루 1번`))}
      ${tile("처음 온 기기 (누적 1번)",firstDev,"같은 기기는 처음 한 번만")}
      ${tile("사주 보기 실행",p.saju,(range()===1?"":`오늘 ${fmt(t.saju)} · `)+"신년운세 포함")}
      ${tile("궁합 보기 실행",p.gunghap,range()===1?"":`오늘 ${fmt(t.gunghap)}`)}
      ${tile("공유 버튼",p.shares,runs?`실행의 ${pct(p.shares,runs)}%`:"")}
      ${tile("이름 저장 동의",p.consent,runs?`실행의 ${pct(p.consent,runs)}%`:"")}
    </div>
    <p class="small">저장된 기록 전체: ${fmt(s.all_time?.rows)}건 (방문 ${fmt(s.all_time?.visits)}, 실행 ${fmt(s.all_time?.runs)})${s.all_time?.since?` · 첫 기록 ${kst(s.all_time.since)}`:""}</p>
    <div class="ad-grid2">${trend(s)}</div>
    <h2 class="ad-h2">이용 시간대 · 요일</h2>
    <div class="ad-grid2">
      ${columns("시간대별 실행",[...Array(24).keys()].map(h=>({label:h+"시",v:(s.hour||{})[h]||0,tip:`${h}시대 실행`})),{every:3})}
      ${columns("요일별 실행",[1,2,3,4,5,6,7].map(d=>({label:WEEK[d],v:(s.weekday||{})[d]||0,tip:`${WEEK[d]}요일 실행`})))}
    </div>`)+panel("traffic",`
    <h2 class="ad-h2">유입 경로</h2>
    <p class="small">하루 첫 방문을 기준으로 셌어요.</p>
    <div class="ad-grid3">
      ${barList("어디서 들어왔나",s.src,SRC)}
      ${barList("들어온 사이트",s.referrer)}
      ${appCard(s)}
      ${splitCard("한눈에 보는 비율",[["기기",s.device,{mobile:"휴대폰",pc:"PC"}],["공유 링크로 들어옴",s.via_share,YN,["true","false","?"]],["예전에 와 본 기기",s.revisit,YN,["true","false","?"]]])}
      ${barList("페이지별 열람",Object.fromEntries(Object.entries(s.pages||{}).filter(([k])=>!/^(ad|err|gm|pwa)·/.test(k))),PAGE)}
    </div>

    <h2 class="ad-h2">기기 · 브라우저</h2>
    <div class="ad-grid3">
      ${barList("운영체제",s.os)}
      ${barList("브라우저 (앱 안 브라우저 포함)",s.browser)}
      ${barList("화면 너비",s.screen,{"~399":"399px 이하 (작은 폰)","400~767":"400~767px (폰)","768~1279":"768~1279px (태블릿·작은 PC)","1280~":"1280px 이상 (PC)"},["~399","400~767","768~1279","1280~"])}
    </div>

  `)+panel("people",`
    <h2 class="ad-h2">사주를 본 사람들</h2>
    <p class="small">궁합의 두 사람을 모두 포함해 ${fmt(s.people)}명이에요.</p>
    <div class="ad-grid3">
      ${splitCard("한눈에 보는 비율",[["성별",s.gender,{M:"남성",F:"여성","?":"모름"}],["양력 / 음력",s.cal,{s:"양력",l:"음력"}],["태어난 시간을 아는지",s.time,{true:"알고 있음",false:"모름"}],["기운의 세기",s.strength,{신강:"신강",중화:"중화",신약:"신약"},["신강","중화","신약"]]])}
      ${colList("연령대",s.age,Object.keys(AGE).filter(k=>(s.age||{})[k]||+k>=10&&+k<=60),k=>k==="0"?"~9":k+"대",k=>AGE[k])}
      ${colList("출생 연도 (5년 단위)",s.birth_year,Object.keys(s.birth_year||{}).sort(),k=>"\u2019"+String(k).slice(2),k=>k+"~"+(+k+4)+"년생")}
      ${colList("태어난 달 (입력 기준)",s.birth_month,[...Array(12)].map((_,i)=>String(i+1)),k=>k,k=>k+"월")}
      ${colList("태어난 시간대",s.birth_hour,SIJI.map((_,i)=>String(i)),k=>SIJI[k].slice(0,1),k=>SIJI[k])}
      ${barList("출생 지역",s.place)}
    </div>

    <h2 class="ad-h2">사주 결과 분포</h2>
    <div class="ad-grid3">
      ${colList("일간 (나를 뜻하는 기운)",s.ilgan,Object.keys(ILGAN),k=>k,k=>ILGAN[k])}
      ${colList("띠",s.ddi,DDI,k=>k==="원숭이"?"원숭":k,k=>k+"띠")}
      ${barList("많은 오행",s.el_many,{},EL5)}
      ${barList("없는 오행",s.el_few,{},EL5)}
      ${barList("많이 나온 일주",s.ilju)}
      ${barList("궁합 점수대",s.score,Object.fromEntries([50,60,70,80,90].map(n=>[String(n),n+"점대"])),["50","60","70","80","90"])}
    </div>

    <h2 class="ad-h2">궁합 점수 자세히</h2>
    <p class="small">사주 궁합 점수(보너스 뺀 점수)와 '사귀는 중' 보너스를 나눠 셌어요. 최종 점수 = 사주 궁합 점수 + 보너스(최대 100점).</p>
    <div id="ghDetail"><p class="small">불러오는 중…</p></div>

  `)+panel("tarot",tarotPanel(s))+panel("ads",adsPanel(s))+panel("errors",errorsPanel(s))+panel("records",`
    <h2 class="ad-h2">실행 기록</h2>
    <p class="small">선택한 기간에 사주·신년운세·궁합·MBTI × 사주·타로·우리 모임을 본 기록이에요. 이름 저장에 동의하지 않은 사람은 이름이 가려져 있어요. 줄을 누르면 그 결과 화면이 열리고, 지운 기록은 삭제함으로 가요. (MBTI × 사주는 2026-11-21부터, 우리 모임 사람별 정보는 2026-12-01부터 기록)</p>
    <div class="rc-chips" id="recChips"></div>
    <div class="ad-search">
      <input type="search" id="q" placeholder="이름, 생년월일(2005-03-14), 출생지, 일주(甲子)로 검색" value="${esc(query)}">
      <button class="btn line" id="doSearch">검색</button>
    </div>
    <div id="records"></div>`)+panel("trash",`
    <h2 class="ad-h2">삭제함</h2>
    <p class="small">삭제한 기록은 통계에서 빠지고 여기에 모여요. 복구하면 원래대로 돌아가고, 완전 삭제하면 되돌릴 수 없어요.</p>
    <div id="trashList"></div>`)+panel("engage",`
    <h2 class="ad-h2">오늘 들러 볼 게시물 <span class="small" id="engDate"></span></h2>
    <p class="small">사주·궁합·운세·심리 해시태그에서 반응이 있으면서 댓글이 아직 많지 않은 최근 3일 게시물이에요. 링크를 열고 마음에 드는 게시물에 <b>직접</b> 좋아요·댓글·팔로우해 주세요. 댓글 예시는 <b>공감</b>(완전 내 얘기) · <b>질문</b>(글쓴이가 답글 달기 좋아 대화가 이어짐) · <b>칭찬·저장</b> 세 가지예요. 하나 골라 게시물을 보고 살짝 바꿔 쓰면 더 자연스러워요. 하루 10분, 10~15개면 충분해요. (자동으로 댓글을 달면 인스타 규칙 위반이라 사람이 직접 해야 해요)</p>
    <div id="engList"><p class="small">불러오는 중…</p></div>`)+panel("backup",`
    <h2 class="ad-h2">백업과 정리</h2>
    <div class="ad-card ad-backup">
      <p>기록은 자동으로 지워지지 않아요. 필요할 때 <b>먼저 백업한 뒤</b> 오래된 기록을 정리하세요. 백업 파일은 엑셀에서 바로 열려요.</p>
      <div class="ad-btns">
        <button class="btn line" id="dlRuns">실행 기록 백업 (CSV)</button>
        <button class="btn line" id="dlAll">방문 포함 전체 백업 (CSV)</button>
        <span class="small" id="dlMsg"></span>
      </div>
      <hr>
      <div class="ad-btns">
        <label class="small">이 날짜 00시 이전 기록을 정리 <input type="date" id="purgeDate"></label>
        <button class="btn line danger" id="purge">정리하기</button>
        <span class="small" id="purgeMsg"></span>
      </div>
    </div>`);
  $("#doSearch").onclick=()=>{query=$("#q").value.trim(); page=0; loadRecords(false);};
  $("#q").onkeydown=e=>{ if(e.key==="Enter") $("#doSearch").click(); };
  $("#dlRuns").onclick=()=>backup("runs");
  $("#dlAll").onclick=()=>backup("all");
  $("#purge").onclick=purge;
}

// ---------- 광고 클릭 (js/outlink.js가 쿠팡 버튼을 누를 때 page='ad·자리·물건'으로 기록) ----------
function adsPanel(s){
  const P=s.pages||{}, by={}, place={}, item={};
  for(const [k,n] of Object.entries(P)){ if(!k.startsWith("ad·")) continue; const [,pl,it]=k.split("·"); place[pl]=(place[pl]||0)+n; item[it||"?"]=(item[it||"?"]||0)+n; by[k]=n; }
  const total=Object.values(by).reduce((a,b)=>a+b,0);
  const visitors=s.period?.uniques||0;
  const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0];
  return `<h2 class="ad-h2">광고(쿠팡) 버튼 클릭</h2>
    <p class="small">${RANGE_NAME[range()]} 기준, 쿠팡 행운템 버튼을 눌러 쿠팡으로 넘어간 횟수예요. 관리자 기기에서 누른 건 세지 않아요. 실제 구매·수수료는 쿠팡 파트너스 화면에서 확인해요. (2026-10-16부터 기록)</p>
    <div class="ad-tiles">${tile("클릭 수",total,visitors?`방문자 100명당 ${(total/visitors*100).toFixed(1)}번`:"")}${tile("가장 많이 누른 자리",total?top(place)[1]:0,total?top(place)[0]:"")}${tile("가장 인기 물건",total?top(item)[1]:0,total?top(item)[0]:"")}</div>
    <div class="ad-grid3">${barList("자리별 클릭",place)}${barList("물건별 클릭",item)}</div>
    <p class="small"><a href="https://partners.coupang.com/" target="_blank" rel="noopener">쿠팡 파트너스 리포트 열기 →</a></p>`;
}

// ---------- 화면 오류 (2026-11-21 민수님 '오류 모으기'): stats.js logError가 방문 기록에 page='err·파일:줄', place='JS오류', referrer=오류 내용, src='@페이지'로 남김 ----------
function errorsPanel(s){
  const P=Object.entries(s.pages||{}).filter(([k])=>k.startsWith("err·"));
  const total=P.reduce((a,[,n])=>a+n,0), visitors=s.period?.uniques||0;
  const top=P.sort((a,b)=>b[1]-a[1])[0];
  return `<h2 class="ad-h2">화면 오류</h2>
    <p class="small">${RANGE_NAME[range()]} 기준, 방문자 화면에서 난 자바스크립트 오류예요. 같은 오류는 한 화면에서 한 번만, 한 기기 하루 20개까지 세요. 다른 사이트(확장 프로그램·카카오)의 오류와 인터넷 끊김은 빼요. 이름·생년월일은 담지 않아요. (2026-11-21부터 기록)</p>
    <div class="ad-tiles">${tile("오류 기록",total,visitors?`방문자 100명당 ${(total/visitors*100).toFixed(1)}번`:"")}${tile("오류 종류",P.length)}${tile("가장 많은 오류",top?top[1]:0,top?top[0].slice(4):"없음")}</div>
    <div id="errDetail"><p class="small">불러오는 중…</p></div>`;
}
async function loadErrors(){
  const box=$("#errDetail"); if(!box||!stats) return;
  let d;
  try{ d=await call("get_records",{d_from:range()===0?null:String(stats.from).slice(0,10),d_to:null,kinds:"visit",lim:2000,off:0,q:"JS오류",trash:false}); }
  catch(e){ box.innerHTML=`<p class="err">${esc(e.message)}</p>`; return; }
  const rows=(d.rows||[]).filter(r=>String(r.page||"").startsWith("err·"));
  if(!rows.length){ box.innerHTML='<div class="ad-card"><p class="small">이 기간에는 기록된 오류가 없어요. 👍</p></div>'; return; }
  const G={}, add=(o,k)=>{ if(k) o[k]=(o[k]||0)+1; };
  rows.forEach(r=>{ const k=r.page+"|"+(r.referrer||""); const g=G[k]||(G[k]={where:r.page.slice(4),msg:r.referrer||"",n:0,last:r.created_at,first:r.created_at,pages:{},br:{},dev:{}});
    g.n++; if(r.created_at>g.last) g.last=r.created_at; if(r.created_at<g.first) g.first=r.created_at;
    add(g.pages,String(r.src||"").replace(/^@/,"")||"?"); add(g.br,[r.browser,r.os].filter(Boolean).join(" · ")); add(g.dev,r.device==="mobile"?"휴대폰":r.device==="pc"?"PC":""); });
  const list=(o,n=3)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>`${esc(k)}${v>1?` ${v}`:""}`).join(", ");
  const groups=Object.values(G).sort((a,b)=>b.n-a.n||(b.last>a.last?1:-1));
  box.innerHTML=`<div class="ad-card"><h3>오류별 (${groups.length}종류 · ${rows.length}건${rows.length>=2000?" · 최근 2,000건만":""})</h3><div class="err-list">${groups.map(g=>`
    <div class="err-row"><div class="err-h"><b class="err-n">${g.n}건</b><code>${esc(g.where)}</code><span class="small">마지막 ${kst(g.last)}${g.n>1?` · 처음 ${kst(g.first)}`:""}</span></div>
      <p class="err-msg">${esc(g.msg)}</p>
      <p class="small err-meta">📄 ${list(g.pages)} &nbsp; 🌐 ${list(g.br)} &nbsp; 📱 ${list(g.dev)}</p></div>`).join("")}</div>
    <p class="small">위치(파일:줄)와 오류 내용을 Claude에게 알려 주면 고칠 수 있어요. '음력 달력 없음'은 음력 입력이 안 되는 브라우저 수예요.</p></div>`;
}

// ---------- 타로 (방문 기록의 page: tarot = 화면 열기, tarot·뽑기·질문 = 카드 뽑기) ----------
function tarotPanel(s){
  const P=s.pages||{}, T={today:"☀️ 오늘의 카드",love:"💞 이번 주 연애",work:"💼 이번 주 일·공부",money:"💰 이번 주 재물"};
  const draws=Object.fromEntries(Object.keys(T).map(k=>[k,P["tarot·뽑기·"+k]||0]));
  const total=Object.values(draws).reduce((a,b)=>a+b,0), opens=P.tarot||0;
  return `<h2 class="ad-h2">타로</h2>
    <p class="small">${RANGE_NAME[range()]} 기준이에요. 같은 이름·생년월일·질문은 하루 한 번만 새로 뽑히고, 다시 열어 본 건 '뽑기'로 세지 않아요.</p>
    <div class="ad-tiles">${tile("타로 화면 열기",opens)}${tile("카드 뽑기",total,opens?`화면 연 사람 100명당 ${Math.round(total/opens*100)}번`:"")}${tile("가장 많이 뽑은 질문",total?Math.max(...Object.values(draws)):0,total?T[Object.entries(draws).sort((a,b)=>b[1]-a[1])[0][0]]:"")}</div>
    <div class="ad-grid3">${barList("질문별 뽑기",draws,T,Object.keys(T))}</div>
    <h2 class="ad-h2">타로 기록 (서버)</h2>
    <p class="small">같은 사람(이름+생년월일)·같은 날·같은 질문은 한 번만 기록돼요. 이름은 가려서 저장해요.</p>
    <div id="tarotDetail"><p class="small">불러오는 중…</p></div>`;
}
async function loadTarot(){
  const box=$("#tarotDetail"); if(!box||!stats) return;
  let R;
  try{ R=await call("get_tarot",{d_from:range()===0?null:String(stats.from).slice(0,10),lim:5000}); }
  catch(e){ box.innerHTML=/get_tarot|function|not find|찾을 수/i.test(e.message)?'<p class="small">아직 서버 기록 기능이 켜지지 않았어요. supabase/saju_update_3.sql을 실행하면 보여요.</p>':`<p class="err">${esc(e.message)}</p>`; return; }
  if(!R.length){ box.innerHTML='<p class="small">이 기간에는 타로 기록이 없어요.</p>'; return; }
  const T={today:"☀️ 오늘의 카드",love:"💞 이번 주 연애",work:"💼 이번 주 일·공부",money:"💰 이번 주 재물"};
  const people=new Set(R.map(r=>`${r.name}|${r.birth_y}-${r.birth_m}-${r.birth_d}`)).size;
  const cnt={}, all=[]; R.forEach(r=>(r.cards||[]).forEach(([i,rev])=>{ all.push(rev); const k=CARDS[i]?.name||i; cnt[k]=(cnt[k]||0)+1; }));
  const revPct=all.length?Math.round(all.filter(Boolean).length/all.length*100):0;
  const byTopic=R.reduce((o,r)=>(o[r.topic]=(o[r.topic]||0)+1,o),{});
  const age=r=>r.birth_y?Math.floor((new Date().getFullYear()-r.birth_y)/10)*10:null;
  const byAge=R.reduce((o,r)=>{const a=age(r); if(a!=null) o[a]=(o[a]||0)+1; return o;},{});
  const top=Object.fromEntries(Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,10));
  const cardTxt=r=>(r.cards||[]).map(([i,rev])=>`${CARDS[i]?.ic||""} ${esc(CARDS[i]?.name||i)}${rev?' <span class="small">(역)</span>':""}`).join(" · ");
  box.innerHTML=`<div class="ad-tiles">${tile("뽑기 기록",R.length)}${tile("뽑은 사람",people)}${tile("역방향 비율",revPct+"%")}</div>
    <div class="ad-grid3">${barList("질문별 (서버 기록)",byTopic,T,Object.keys(T))}${barList("많이 나온 카드 (상위 10)",top)}${barList("연령대",byAge,AGE,Object.keys(AGE))}</div>
    <div class="ad-table"><table><thead><tr><th>시각</th><th>이름</th><th>생년월일</th><th>질문</th><th>카드</th><th>기기</th></tr></thead>
    <tbody>${R.slice(0,100).map(r=>`<tr><td>${kst(r.created_at)}</td><td>${esc(r.name||"")}</td><td>${r.birth_y||""}.${r.birth_m||""}.${r.birth_d||""}</td><td>${T[r.topic]||esc(r.topic)}</td><td style="white-space:normal">${cardTxt(r)}</td><td>${r.device==="mobile"?"휴대폰":r.device==="pc"?"PC":""}</td></tr>`).join("")}</tbody></table></div>
    ${R.length>100?`<p class="small">최근 100건만 보여요 (전체 ${fmt(R.length)}건).</p>`:""}`;
}

// ---------- 오늘 들러 볼 게시물 (tools/engage.py가 매일 아침 만드는 engage/today.json) ----------
async function loadEngage(){
  const box=$("#engList"); if(!box) return;
  let E=null; try{ E=await (await fetch("engage/today.json?"+Date.now())).json(); }catch(e){}
  if(!E){ box.innerHTML='<p class="small">아직 목록이 없어요. 매일 아침 7시 40분에 만들어져요.</p>'; return; }
  $("#engDate").textContent=E.date;
  const lab=E.labels||{saju:"사주",gunghap:"궁합",unse:"운세",psych:"심리·공감"};
  const total=Object.values(E.lists).reduce((s,L)=>s+L.length,0);
  box.innerHTML=Object.entries(E.lists).map(([k,L],i)=>`<details class="eng" ${i<2?"open":""}><summary><b>${esc(lab[k]||k)}</b> <span class="small">${L.length}개</span></summary>
    ${L.map(x=>`<div class="eng-row">
      <div class="eng-meta"><span class="eng-tag">#${esc(x.tag)}</span> ♥ ${fmt(x.likes)} · 💬 ${fmt(x.comments)} · ${x.hours}시간 전${x.type==="VIDEO"?" · 릴스":x.type==="CAROUSEL_ALBUM"?" · 넘겨 보기":""}</div>
      <p class="eng-cap">${esc(x.cap)}</p>
      ${x.ideas.map(o=>{const s=typeof o==="string"?o:o.s, ty=typeof o==="string"?"":o.t;
        return `<div class="eng-idea">${ty?`<em class="eng-ty ty-${ty==="공감"?"a":ty==="질문"?"b":"c"}">${esc(ty)}</em>`:""}<span>${esc(s)}</span><button class="mini" data-copy="${esc(s)}">복사</button></div>`;}).join("")}
      <a class="btn eng-open" href="${esc(x.url)}" target="_blank" rel="noopener">게시물 열기 →</a></div>`).join("")||'<p class="small">오늘은 고를 만한 게시물이 없어요.</p>'}</details>`).join("")
    +(total?"":'<p class="small">오늘은 고를 만한 게시물이 없어요.</p>');
}
document.addEventListener("click",async e=>{
  const b=e.target.closest("[data-copy]"); if(!b) return;
  try{ await navigator.clipboard.writeText(b.dataset.copy); b.textContent="복사됨 ✓"; }catch(_){ b.textContent="길게 눌러 복사"; }
});

// ---------- 궁합 점수 자세히 ----------
async function loadGhDetail(){
  const box=$("#ghDetail"); if(!box||!stats) return;
  const rows=[]; let off=0, total=0;
  try{
    do{
      const d=await call("get_records",{d_from:range()===0?null:String(stats.from).slice(0,10),d_to:null,kinds:"gunghap",lim:5000,off,q:null,trash:false});
      total=d.total; rows.push(...d.rows); off+=5000;
    }while(off<total);
  }catch(e){ box.innerHTML=`<p class="err">${esc(e.message)}</p>`; return; }
  const G=rows.map(ghInfo).filter(g=>g&&g.base!=null);
  if(!G.length){ box.innerHTML='<p class="small">이 기간에는 궁합 기록이 없어요.</p>'; return; }
  const cnt=(arr,key)=>arr.reduce((o,g)=>{const k=key(g); if(k!=null) o[k]=(o[k]||0)+1; return o;},{});
  const band=n=>String(Math.min(90,Math.floor(n/10)*10));
  const BANDS=["40","50","60","70","80","90"], BL=Object.fromEntries(BANDS.map(n=>[n,n==="90"?"90~100점":n+"점대"]));
  const avg=(arr,f)=>arr.length?(arr.reduce((s,g)=>s+f(g),0)/arr.length).toFixed(1):"-";
  const lovers=G.filter(g=>g.rel==="lover"), dating=G.filter(g=>g.bonus>0);
  box.innerHTML=`
    <div class="ad-tiles">
      ${tile("궁합 실행",G.length)}
      <div class="ad-tile"><div class="ad-tl">평균 사주 궁합 점수</div><div class="ad-tv">${avg(G,g=>g.base)}</div><div class="ad-ts">보너스 뺀 점수</div></div>
      <div class="ad-tile"><div class="ad-tl">평균 최종 점수</div><div class="ad-tv">${avg(G,g=>g.total)}</div><div class="ad-ts">보너스 포함</div></div>
      <div class="ad-tile"><div class="ad-tl">사귀는 중 체크</div><div class="ad-tv">${fmt(dating.length)}</div><div class="ad-ts">연인 궁합 ${fmt(lovers.length)}건 중 ${pct(dating.length,lovers.length)}% · 평균 보너스 +${avg(dating,g=>g.bonus)}</div></div>
    </div>
    <div class="ad-grid3">
      ${barList("최종 점수대 (보너스 포함)",cnt(G,g=>band(g.total)),BL,BANDS)}
      ${barList("사주 궁합 점수대 (보너스 제외)",cnt(G,g=>band(g.base)),BL,BANDS)}
      ${barList("관계",cnt(G,g=>g.rel),REL_NAME,Object.keys(REL_NAME))}
      ${barList("사귄 기간 (연인 궁합)",cnt(lovers,g=>g.since||"none"),{...SINCE_NAME,none:"체크 안 함"},[...Object.keys(SINCE_NAME),"none"])}
      ${barList("보너스 점수",cnt(dating,g=>"+"+g.bonus),{},["+2","+3","+4","+5"])}
      ${barList("사귄 기간별 평균 사주 궁합 점수",Object.fromEntries(Object.keys(SINCE_NAME).map(k=>[k,Math.round(+avg(dating.filter(g=>g.since===k),g=>g.base)||0)]).filter(([,v])=>v)),SINCE_NAME,Object.keys(SINCE_NAME))}
    </div>`;
}

// ---------- 기록 목록 (페이지 나눔) ----------
// ---------- 실행 기록 (2026-11-21 민수님: 종류별로 골라 보기 · 줄 높이 줄여 더 많이) ----------
// 사주·궁합(+신년운세: kind saju·page newyear)은 실행 기록, MBTI × 사주·우리 모임은 방문 기록의 place 표시('MBTI×사주'·'우리 모임', 2026-11-21부터),
// 타로는 saju.tarot 표(get_tarot). 기간 안 기록을 한꺼번에 받아 브라우저에서 종류·검색·쪽 나눔
const REC_KIND={all:"전체",saju:"사주",newyear:"신년운세",gunghap:"궁합",mbti:"MBTI × 사주",tarot:"타로",group:"우리 모임"};
const REC_LIM=2000;
let recData=null, recKind="all";
const TAROT_T={today:"오늘의 카드",love:"이번 주 연애",work:"이번 주 일·공부",money:"이번 주 재물"};
const b64u=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
function recUrl(x){
  const r=x.r;
  if(x._t==="saju"||x._t==="gunghap") return resultUrl(r);
  if(x._t==="newyear") return "./newyear.html#"+encodeShare({s:rawOf(r)})+"&adm=1";
  if(x._t==="mbti"){ const t=String(r.page||"").split("·")[2]; if(!/^[EI][SN][TF][JP]$/.test(t||"")||!r.birth_y) return null;
    return "./mbti.html#m="+b64u(JSON.stringify([r.name&&!/\*/.test(r.name)?r.name:"",r.birth_y,r.birth_m,r.birth_d,r.cal||"s",0,t,r.gender||"F"]))+"&adm=1"; }
  if(x._t==="group"&&x.mem&&x.mem.length>=3) return "./group.html#g="+b64u(JSON.stringify([x.gtitle||"",x.mem.map(m=>[m.name||"",m.gender||"F",m.cal||"s",m.birth_y,m.birth_m,m.birth_d])]))+"&adm=1";
  if(x._t==="tarot"&&Array.isArray(r.cards)) return "./tarot.html#r="+b64u(JSON.stringify([r.topic,r.d,r.cards.map(([i,rev])=>i*2+(rev?1:0)),""]))+"&adm=1";
  return null;
}
async function fetchRecords(){
  const d_from=range()===0?null:String(stats.from).slice(0,10), q=(qq,kinds)=>call("get_records",{d_from,d_to:null,kinds,lim:REC_LIM,off:0,q:qq,trash:false});
  const [runs,mb,gr,tr]=await Promise.all([q(null,"runs"),q("MBTI×사주","visit").catch(()=>({rows:[]})),q("우리 모임","visit").catch(()=>({rows:[]})),call("get_tarot",{d_from,lim:REC_LIM}).catch(()=>[])]);
  const rows=[];
  (runs.rows||[]).forEach(r=>rows.push({_t:r.kind==="gunghap"?"gunghap":r.page==="newyear"?"newyear":"saju",at:r.created_at,id:r.id,r}));
  (mb.rows||[]).filter(r=>String(r.page||"").startsWith("mbti·")).forEach(r=>{ const [, ,ty,stem]=String(r.page).split("·"); rows.push({_t:"mbti",at:r.created_at,id:r.id,r,mxName:mbtiMix(ty,stem)?.name||""}); });
  // 우리 모임 (2026-12-01): 요약 줄 referrer='기록번호·모임 이름', 사람 줄 page 'gm·i/N' referrer=기록번호 → 요약 줄에 사람들을 붙임
  const gmem={};
  (gr.rows||[]).filter(r=>String(r.page||"").startsWith("gm·")).forEach(r=>{ const k=r.referrer||""; (gmem[k]=gmem[k]||[]).push(r); });
  (gr.rows||[]).filter(r=>String(r.page||"").startsWith("group·")).forEach(r=>{
    const [gid,...tt]=String(r.referrer||"").split("·"), mem=/^[a-z0-9]{6}$/.test(gid||"")?(gmem[gid]||[]):[];
    mem.sort((a,b)=>parseInt(String(a.page).split("·")[1])-parseInt(String(b.page).split("·")[1]));
    rows.push({_t:"group",at:r.created_at,id:r.id,r,gtitle:mem.length||tt.length?tt.join("·"):"",mem}); });
  (Array.isArray(tr)?tr:[]).forEach(r=>rows.push({_t:"tarot",at:r.created_at,id:null,r}));
  rows.sort((a,b)=>a.at<b.at?1:-1);
  const capped=(runs.rows||[]).length>=REC_LIM||(Array.isArray(tr)&&tr.length>=REC_LIM);
  return {rows,capped};
}
// MBTI × 사주 조합 이름·싱크로율: 저장된 유형(page)과 일간 한자로 mbti_saju.js mix를 다시 돌림 → 예전 기록도 보임
function mbtiMix(ty,stem){ try{ const si=MX_STEMS.findIndex(s=>s.h===stem); return si>=0&&/^[EI][SN][TF][JP]$/.test(ty||"")?mix(si,ty):null; }catch(e){ return null; } }
function recMatch(x,qs){
  if(!qs) return true;
  const r=x.r, pt=r.partner||{}, bd=o=>o.birth_y?[`${o.birth_y}-${String(o.birth_m).padStart(2,"0")}-${String(o.birth_d).padStart(2,"0")}`,`${o.birth_y}${String(o.birth_m).padStart(2,"0")}${String(o.birth_d).padStart(2,"0")}`,`${o.birth_y}.${o.birth_m}.${o.birth_d}`]:[];
  const mem=x.mem||[];
  const hay=[r.name,pt.name,r.place,r.ilju,pt.ilju,r.page,TAROT_T[r.topic],x.gtitle,x.mxName,...bd(r),...bd(pt),...mem.flatMap(m=>[m.name,m.ilju,...bd(m)])].filter(Boolean).join(" ").toLowerCase();
  return qs.toLowerCase().replace(/[./]/g,"-").split(/\s+/).every(w=>hay.includes(w)||hay.replace(/-/g,"").includes(w.replace(/-/g,"")));
}
const short=r=>[g(r.gender),birth(r)].filter(Boolean).join(" · ");
// 우리 모임 기록을 지우면 사람별 줄(gm·)도 같이 삭제함으로 (2026-12-01)
const delIds=x=>[x.id,...(x.mem||[]).map(m=>m.id)].filter(Boolean).join(",");
function recRow(x,i){
  const r=x.r, t=x._t, url=recUrl(x);
  let who, res;
  if(t==="group"){   // 2026-12-01부터 사람마다 기록(이름은 가림) — 그 전 기록은 몇 명이었는지만
    const N=String(r.page).split("·")[2]||"", mem=x.mem||[], sc=r.score!=null?` · 평균 ${r.score}점`:"";
    who=`<span class="rw-n">${esc(x.gtitle||"우리 모임")}</span><span class="rw-s">${esc(N)}${sc}</span>`;
    const one=m=>[g(m.gender),m.birth_y?`${m.cal==="l"?"음 ":""}${String(m.birth_y).slice(2)}.${m.birth_m}.${m.birth_d}`:"",m.ilju||""].filter(Boolean).join(" ");
    res=mem.length?`<span class="rw-r" title="${esc(mem.map(m=>(m.name||"(이름 없음)")+" "+one(m)).join("\n"))}">👥 ${mem.map(m=>esc(m.name||"(이름 없음)")).join(" · ")}</span><span class="rw-p">${mem.map(m=>esc(one(m))).join(" · ")}</span>`
      :`<span class="rw-r">사람별 정보 없음 <span class="rw-m">12/1 전 기록</span></span>`; }
  else{
    who=`<span class="rw-n">${esc(r.name||"(이름 없음)")}</span><span class="rw-s">${esc(short(r))}${t!=="tarot"&&r.place&&!/MBTI|모임/.test(r.place)?" · "+esc(r.place):""}</span>`;
    if(t==="gunghap"){ const gi=ghInfo(r), rel=gi&&gi.rel?REL_NAME[gi.rel]||"":""; const pt=r.partner;
      res=`<span class="rw-r">${rel?esc(rel)+" · ":""}<b>${scoreText(r)}</b></span>${pt?`<span class="rw-p">💞 ${esc(pt.name||"상대")} · ${esc(short(pt))}</span>`:""}`; }
    else if(t==="tarot") res=`<span class="rw-r">${esc(TAROT_T[r.topic]||r.topic||"")} · ${(r.cards||[]).map(([c,rev])=>esc((CARDS[c]?.name||c)+(rev?"(역)":""))).join(", ")}</span>`;
    else if(t==="mbti"){ const [, ,ty,stem]=String(r.page||"").split("·"); const mx=mbtiMix(ty,stem);   // 조합 이름·싱크로율은 유형+일간으로 다시 계산(2026-12-01)
      res=`<span class="rw-r"><b>${esc(ty||"")}</b> × <span class="hanja">${esc(stem||"")}</span>${mx?` · ${esc(mx.name)}`:""}${r.ilju?` · <span class="hanja">${esc(r.ilju)}</span>`:""}</span>${mx?`<span class="rw-p">운명 싱크로율 ${mx.pct}% · ${esc(mx.level||"")}</span>`:""}`; }
    else res=`<span class="rw-r">${r.ilju?`<span class="hanja">${esc(r.ilju)}</span>`:""}${r.strength?` · ${esc(r.strength)}`:""}${r.consent?"":' <span class="rw-m">이름 가림</span>'}</span>`;
  }
  const when=`<span class="rw-t">${kst(x.at)}</span><span class="rw-s">${esc(SRC[r.src]||r.src||"")}${r.os||r.browser?" · "+esc([r.os,r.browser].filter(Boolean).join(" ")):r.device?" · "+(r.device==="mobile"?"휴대폰":"PC"):""}</span>`;
  return `<div class="rw${url?" ad-click":""}" data-i="${i}">
    ${x.id?`<input type="checkbox" class="sel" value="${delIds(x)}" aria-label="선택">`:'<span></span>'}
    <span class="rw-k k-${t}">${REC_KIND[t]}</span>
    <div class="rw-who">${who}</div><div class="rw-res">${res}</div><div class="rw-when">${when}</div>
    <div class="rw-act">${url?`<a class="rw-b" href="${url}" target="_blank" rel="noopener" title="결과 보기">보기</a>`:""}${x.id?`<button class="rw-b del" data-del="${delIds(x)}" title="삭제함으로">삭제</button>`:""}</div></div>`;
}
async function loadRecords(refetch=true){
  const box=$("#records"); if(!box||!stats) return;
  if(refetch||!recData){ box.innerHTML='<p class="small">불러오는 중…</p>';
    try{ recData=await fetchRecords(); }catch(e){ box.innerHTML=`<p class="err">${esc(e.message)}</p>`; return; } }
  const all=recData.rows.filter(x=>recMatch(x,query));
  const cnt={all:all.length}; all.forEach(x=>cnt[x._t]=(cnt[x._t]||0)+1);
  const list=recKind==="all"?all:all.filter(x=>x._t===recKind);
  // MBTI × 사주·우리 모임은 2026-11-21 저녁 배포 전엔 사람별 기록 없이 횟수(방문 기록 page 'mbti·실행·유형·일간'·'group·실행·N명')만 남음
  // → 그 기간의 횟수는 통계(pages)에서 세어 칩 숫자에 더하고, 목록 위에 '횟수만 남은 기록'으로 보여 줌 (민수님 'MBTI × 사주가 0이야')
  const old={};
  if(!query) for(const [t,pre] of [["mbti","mbti·실행·"],["group","group·실행·"]]){
    const P=Object.entries(stats.pages||{}).filter(([k])=>k.startsWith(pre)), tot=P.reduce((a,[,n])=>a+n,0), extra=tot-(cnt[t]||0);
    if(extra>0){ const by={}; P.forEach(([k,n])=>{ const kk=k.split("·")[2]; by[kk]=(by[kk]||0)+n; });
      recData.rows.filter(x=>x._t===t).forEach(x=>{ const kk=String(x.r.page||"").split("·")[2]; if(by[kk]) by[kk]--; });   // 이미 목록에 있는 건 빼고
      old[t]={n:extra,by:Object.entries(by).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1])}; cnt[t]=(cnt[t]||0)+extra; cnt.all+=extra; }
  }
  const oldNote=Object.entries(old).filter(([t])=>recKind==="all"||recKind===t).map(([t,o])=>`<div class="rw-old"><b>${REC_KIND[t]} ${fmt(o.n)}건은 횟수만 남아 있어요.</b> 2026년 11월 21일 저녁 전에 본 것이라 누가 봤는지는 기록되지 않았어요. 지금부터는 한 건씩 목록에 남아요.<br><span class="small">${t==="mbti"?"유형별":"인원별"}: ${o.by.slice(0,12).map(([k,n])=>`${esc(k)} ${fmt(n)}`).join(" · ")}</span></div>`).join("");
  const pages=Math.max(1,Math.ceil(list.length/PAGE_SIZE)); if(page>=pages) page=pages-1;
  const view=list.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);
  $("#recChips").innerHTML=Object.entries(REC_KIND).map(([k,l])=>`<button type="button" class="rc-chip${k===recKind?" on":""}" data-k="${k}">${l} <b>${fmt(cnt[k]||0)}</b></button>`).join("");
  $("#recChips").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{ recKind=b.dataset.k; page=0; loadRecords(false); });
  box.innerHTML=`
    <div class="ad-tools"><label class="small"><input type="checkbox" id="selAll"> 이 쪽 전체 선택</label>
      <button class="btn line danger" id="delSel">선택한 기록 삭제</button><span class="small" id="recMsg">${query?`“${esc(query)}” 검색 결과 `:""}${fmt(list.length)}건${recData.capped?" · 기록이 많아 최근 2,000건까지만 받았어요":""}</span></div>
    ${oldNote}<div class="rw-list">
      <div class="rw rw-h" aria-hidden="true"><span></span><span>종류</span><span>사람</span><span>본 결과</span><span>언제 · 어디서</span><span></span></div>
      ${view.map((x,i)=>recRow(x,page*PAGE_SIZE+i)).join("")||'<p class="small rec-empty">조건에 맞는 기록이 없어요.</p>'}
    </div>
    <div class="ad-pager">
      <button class="btn line" id="prev" ${page===0?"disabled":""}>이전</button>
      <span class="small">${fmt(list.length)}건 중 ${fmt(list.length?page*PAGE_SIZE+1:0)}~${fmt(Math.min(list.length,(page+1)*PAGE_SIZE))} · ${page+1}/${pages}쪽</span>
      <button class="btn line" id="next" ${page>=pages-1?"disabled":""}>다음</button>
    </div>`;
  $("#prev").onclick=()=>{page--; loadRecords(false);};
  $("#next").onclick=()=>{page++; loadRecords(false);};
  wireSelect(box,"#selAll");
  box.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>trash(String(b.dataset.del).split(",").map(Number)));
  // 줄을 누르면 결과 화면을 새 탭으로 (체크박스·버튼·링크를 누른 건 제외)
  box.querySelectorAll(".rw.ad-click").forEach(el=>{
    const u=recUrl(list[+el.dataset.i]); if(!u) return;
    el.title="누르면 이 사람의 결과 화면이 새 탭으로 열려요";
    el.onclick=e=>{ if(e.target.closest("input,button,a,label")) return; window.open(u,"_blank","noopener"); };
  });
  $("#delSel").onclick=()=>{ const ids=selected(box); if(!ids.length){$("#recMsg").textContent="삭제할 기록을 선택하세요."; return;} trash(ids); };
}

// 체크박스 선택 도우미
const selected=box=>[...box.querySelectorAll(".sel:checked")].flatMap(c=>String(c.value).split(",").map(Number)).filter(Boolean);
function wireSelect(box,allSel){ const a=box.querySelector(allSel); if(a) a.onchange=()=>box.querySelectorAll(".sel").forEach(c=>c.checked=a.checked); }

async function trash(ids){
  if(!confirm(`${ids.length}건을 삭제함으로 옮길까요? 삭제함에서 복구할 수 있어요.`)) return;
  try{ await call("trash_records",{ids}); }catch(e){ alert(e.message); return; }
  refreshAfterChange();
}
async function refreshAfterChange(){ // 통계 숫자도 바뀌므로 다시 불러오기
  try{ stats=await call("get_stats",{days:range()}); render(stats); }catch(e){}
  loadRecords(); loadTrash(); loadGhDetail(); loadTarot(); loadErrors();
}

// ---------- 삭제함 ----------
async function loadTrash(){
  const box=$("#trashList"); if(!box) return;
  box.innerHTML='<p class="small">불러오는 중…</p>';
  let d;
  try{ d=await call("get_records",{d_from:null,d_to:null,kinds:"all",lim:PAGE_SIZE,off:tpage*PAGE_SIZE,q:null,trash:true}); }
  catch(e){ box.innerHTML=`<p class="err">${esc(e.message)}</p>`; return; }
  const tabBtn=document.querySelector('[data-tab="trash"]'); if(tabBtn) tabBtn.textContent=`삭제함${d.total?` (${d.total})`:""}`;
  const pages=Math.max(1,Math.ceil(d.total/PAGE_SIZE));
  const KIND={saju:"사주",gunghap:"궁합",visit:"방문",share:"공유"};
  const rows=d.rows.map(r=>`<tr><td><input type="checkbox" class="sel" value="${r.id}" aria-label="선택"></td><td>${kst(r.deleted_at)}</td><td>${kst(r.created_at)}</td>
    <td>${KIND[r.kind]||r.kind}</td><td>${esc(r.name||"")}</td><td>${birth(r)}</td><td>${esc(r.place||"")}</td>
    <td class="nowrap"><button class="mini" data-res="${r.id}">복구</button> <button class="mini danger" data-des="${r.id}">완전 삭제</button></td></tr>`).join("");
  box.innerHTML=`
    <div class="ad-tools"><label class="small"><input type="checkbox" id="tSelAll"> 이 쪽 전체 선택</label>
      <button class="btn line" id="resSel">선택 복구</button><button class="btn line danger" id="desSel">선택 완전 삭제</button>
      <button class="btn line danger" id="emptyTrash" ${d.total?"":"disabled"}>삭제함 비우기</button><span class="small" id="tMsg">${fmt(d.total)}건</span></div>
    <div class="ad-table"><table>
      <thead><tr><th></th><th>삭제한 때</th><th>기록 시각</th><th>종류</th><th>이름</th><th>생년월일시</th><th>출생지</th><th></th></tr></thead>
      <tbody>${rows||'<tr><td colspan="8" class="small">삭제함이 비어 있어요.</td></tr>'}</tbody>
    </table></div>
    <div class="ad-pager"><button class="btn line" id="tprev" ${tpage===0?"disabled":""}>이전</button><span class="small">${tpage+1}/${pages}쪽</span><button class="btn line" id="tnext" ${tpage>=pages-1?"disabled":""}>다음</button></div>`;
  $("#tprev").onclick=()=>{tpage--; loadTrash();};
  $("#tnext").onclick=()=>{tpage++; loadTrash();};
  wireSelect(box,"#tSelAll");
  const act=async(fn,ids,ask)=>{
    if(!ids.length){ $("#tMsg").textContent="기록을 선택하세요."; return; }
    if(ask&&!confirm(ask)) return;
    try{ await call(fn,{ids}); }catch(e){ alert(e.message); return; }
    refreshAfterChange();
  };
  box.querySelectorAll("[data-res]").forEach(b=>b.onclick=()=>act("restore_records",[+b.dataset.res]));
  box.querySelectorAll("[data-des]").forEach(b=>b.onclick=()=>act("destroy_records",[+b.dataset.des],"이 기록을 완전히 삭제할까요? 되돌릴 수 없어요."));
  $("#resSel").onclick=()=>act("restore_records",selected(box));
  $("#desSel").onclick=()=>{ const ids=selected(box); act("destroy_records",ids,`${ids.length}건을 완전히 삭제할까요? 되돌릴 수 없어요.`); };
  $("#emptyTrash").onclick=async()=>{
    if(prompt(`삭제함의 ${d.total}건을 모두 완전히 삭제해요. 되돌릴 수 없어요.\n계속하려면 "비우기"라고 입력하세요.`)!=="비우기") return;
    try{ const n=await call("empty_trash",{}); $("#tMsg").textContent=`${fmt(n)}건을 완전히 삭제했어요.`; }catch(e){ alert(e.message); return; }
    refreshAfterChange();
  };
}

// ---------- 탭 ----------
document.querySelectorAll(".ad-tabs [data-tab]").forEach(b=>b.onclick=()=>{
  curTab=b.dataset.tab;
  document.querySelectorAll(".ad-tabs [data-tab]").forEach(x=>x.setAttribute("aria-selected",x===b?"true":"false"));
  document.querySelectorAll(".ad-panel").forEach(p=>p.hidden=p.dataset.panel!==curTab);
  window.scrollTo({top:0,behavior:"smooth"});
});


// ---------- 백업 (CSV, 엑셀에서 한글이 깨지지 않게 BOM 포함) ----------
const COLS=[["id","번호"],["created_at","시각(한국)"],["kind","종류"],["page","페이지"],["consent","이름 동의"],["name","이름"],["gender","성별"],["age_band","연령대"],["cal","양/음력"],
 ["birth_y","출생 연"],["birth_m","출생 월"],["birth_d","출생 일"],["birth_time","출생 시각"],["time_known","시간 앎"],["place","출생지"],["ilju","일주"],["ilgan","일간"],["ddi","띠"],
 ["strength","강약"],["el_many","많은 오행"],["el_few","없는 오행"],["score","사주 궁합 점수(보너스 제외)"],["gh_rel","궁합 관계"],["gh_since","사귄 기간"],["gh_bonus","사귐 보너스"],["gh_total","최종 궁합 점수"],["src","유입"],["referrer","들어온 사이트"],["via_share","공유 링크"],["revisit","재방문"],
 ["device","기기"],["os","운영체제"],["browser","브라우저"],["screen","화면"],["new_today","오늘 첫 방문"]];
const PCOLS=["name","gender","age_band","cal","birth_y","birth_m","birth_d","birth_time","place","ilju","strength"];
// = + - @로 시작하는 글자는 엑셀이 수식으로 실행할 수 있어 앞에 ' 를 붙임 (CSV 수식 주입 막기, 2026-11-24)
const cell=v=>{ if(v==null) return ""; let s=String(v); if(typeof v==="string"&&/^[=+\-@\t\r]/.test(s)) s="'"+s; return /[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s; };

async function backup(kinds){
  const msg=$("#dlMsg"); msg.textContent="내려받는 중…";
  const all=[]; let off=0, total=0;
  try{
    do{
      const d=await call("get_records",{d_from:null,d_to:null,kinds,lim:5000,off,q:null,trash:false});
      total=d.total; all.push(...d.rows); off+=5000;
      msg.textContent=`내려받는 중… ${fmt(all.length)} / ${fmt(total)}건`;
    }while(off<total);
  }catch(e){ msg.textContent=e.message; return; }
  const head=COLS.map(c=>c[1]).concat(PCOLS.map(k=>"상대 "+(COLS.find(c=>c[0]===k)||[,k])[1]));
  const csvTime=iso=>new Date(iso).toLocaleString("sv-SE",{timeZone:"Asia/Seoul"}).slice(0,16);
  const nice=(k,v)=>v==null?v:k==="created_at"?csvTime(v):k==="kind"?({saju:"사주",gunghap:"궁합",visit:"방문",share:"공유"}[v]||v)
    :k==="gender"?g(v):k==="cal"?(v==="l"?"음력":"양력"):k==="src"?(SRC[v]||v):typeof v==="boolean"?(v?"예":"아니요"):v;
  all.forEach(r=>{ const gi=ghInfo(r); if(gi){ r.gh_rel=REL_NAME[gi.rel]||gi.rel; r.gh_since=gi.since?SINCE_NAME[gi.since]||gi.since:""; r.gh_bonus=gi.bonus; r.gh_total=gi.total; } });
  const lines=all.map(r=>COLS.map(([k])=>cell(nice(k,r[k]))).concat(PCOLS.map(k=>cell(nice(k,r.partner?.[k])))).join(","));
  const csv="﻿"+head.join(",")+"\n"+lines.join("\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  a.download=`saju_${kinds==="all"?"all":"runs"}_${new Date(Date.now()+9*3600000).toISOString().slice(0,10)}.csv`;
  a.click(); URL.revokeObjectURL(a.href);
  msg.textContent=`${fmt(all.length)}건을 내려받았어요.`;
  try{ sessionStorage.setItem("backupDone","1"); }catch(e){}
}

// ---------- 정리 ----------
async function purge(){
  const d=$("#purgeDate").value, msg=$("#purgeMsg");
  if(!d){ msg.textContent="정리할 기준 날짜를 고르세요."; return; }
  let backed=false; try{ backed=sessionStorage.getItem("backupDone")==="1"; }catch(e){}
  if(!backed&&!confirm("이번에 백업 파일을 내려받지 않았어요. 백업 없이 정리할까요?")) return;
  const typed=prompt(`${d} 00시 이전의 기록이 모두 지워지고 되돌릴 수 없어요.\n계속하려면 "정리"라고 입력하세요.`);
  if(typed!=="정리"){ msg.textContent="정리를 취소했어요."; return; }
  try{ const n=await call("purge_before",{d}); msg.textContent=`${fmt(n)}건을 정리했어요.`; load(); }
  catch(e){ msg.textContent=e.message; }
}

$("#enter").onclick=()=>{ pw=$("#pw").value; load(); };
$("#pw").addEventListener("keydown",e=>{ if(e.key==="Enter"){ pw=$("#pw").value; load(); } });
document.querySelectorAll("input[name=range]").forEach(r=>r.onchange=load);
if(pw) load();

// 이 기기 등록 해제 (사이트 맨 아래 '관리' 글자 없애기)
document.getElementById("undev")?.addEventListener("click",e=>{ try{localStorage.removeItem("naepal_admin_dev");}catch(_){} e.target.textContent="해제했어요"; e.target.disabled=true; });
