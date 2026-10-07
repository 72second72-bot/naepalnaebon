// ===== 관리자 통계 페이지 =====
import {$, esc} from "./util.js";
import {initTheme} from "./theme.js";
import {rpc, statsOn} from "./stats.js";

initTheme();
const fmt=n=>Number(n||0).toLocaleString("ko-KR");
const pct=(n,t)=>t?Math.round(n/t*100):0;
let pw="", stats=null, page=0, tpage=0, query="", kindSel="runs", curTab="sum";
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
  try{ sessionStorage.setItem("adminPw",pw); }catch(e){}
  $("#login").hidden=true; $("#dash").hidden=false;
  render(stats);
  page=0; loadRecords(); loadTrash();
}

// ---------- 그리는 부품 ----------
const tile=(label,v,sub)=>`<div class="ad-tile"><div class="ad-tl">${label}</div><div class="ad-tv">${fmt(v)}</div>${sub?`<div class="ad-ts">${sub}</div>`:""}</div>`;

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
function barList(title,obj,labelMap={},order){
  const entries=Object.entries(obj||{});
  if(order) entries.sort((a,b)=>{const ia=order.indexOf(a[0]), ib=order.indexOf(b[0]); return (ia<0?99:ia)-(ib<0?99:ib);}); else entries.sort((a,b)=>b[1]-a[1]);
  const total=entries.reduce((s,[,n])=>s+n,0), max=Math.max(1,...entries.map(([,n])=>n));
  const rows=entries.map(([k,n])=>{const l=labelMap[k]??k; return `<div class="ad-hb" title="${esc(l)} ${fmt(n)}건 (${pct(n,total)}%)">
    <span class="ad-hl">${esc(l)}</span><span class="ad-ht"><i style="width:${n/max*100}%"></i></span><span class="ad-hv">${fmt(n)} <small>${pct(n,total)}%</small></span></div>`;}).join("");
  return `<div class="ad-card"><h3>${title}</h3>${rows||'<p class="small">아직 데이터가 없어요.</p>'}</div>`;
}

// ---------- 이름표 ----------
const AGE=Object.fromEntries([0,10,20,30,40,50,60,70,80,90,100].map(a=>[String(a),a===0?"10세 미만":a+"대"]));
const PAGE={index:"사주 보기",gunghap:"궁합 보기",privacy:"개인정보처리방침",guide:"이용 안내",admin:"관리자"};
const SRC={kakao:"카카오톡",naver:"네이버",google:"구글",daum:"다음",instagram:"인스타그램",facebook:"페이스북",youtube:"유튜브",x:"X(트위터)",bing:"빙",direct:"직접 입력·즐겨찾기",other:"기타 사이트","?":"알 수 없음"};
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
  const from=s.from?String(s.from).slice(0,10):"";
  const panel=(id,html)=>`<section class="ad-panel" data-panel="${id}"${id===curTab?"":" hidden"}>${html}</section>`;
  $("#out").innerHTML=panel("sum",`
    <p class="small ad-range-note">${RANGE_NAME[range()]} (${from} 00시 ~ 지금, 한국 시간)</p>
    <div class="ad-tiles">
      ${tile("방문자 (하루 기준)",p.uniques,range()===1?"":`오늘 ${fmt(t.uniques)}`)}
      ${tile("페이지 열람",p.visits,range()===1?"":`오늘 ${fmt(t.visits)}`)}
      ${tile("사주 보기 실행",p.saju,range()===1?"":`오늘 ${fmt(t.saju)}`)}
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
      ${barList("들어온 사이트 (상위 10)",s.referrer)}
      ${barList("공유 링크로 들어옴",s.via_share,YN,["true","false","?"])}
      ${barList("예전에 와 본 기기",s.revisit,YN,["true","false","?"])}
      ${barList("페이지별 열람",s.pages,PAGE)}
    </div>

    <h2 class="ad-h2">기기 · 브라우저</h2>
    <div class="ad-grid3">
      ${barList("기기",s.device,{mobile:"휴대폰",pc:"PC"})}
      ${barList("운영체제",s.os)}
      ${barList("브라우저 (앱 안 브라우저 포함)",s.browser)}
      ${barList("화면 너비",s.screen,{"~399":"399px 이하 (작은 폰)","400~767":"400~767px (폰)","768~1279":"768~1279px (태블릿·작은 PC)","1280~":"1280px 이상 (PC)"},["~399","400~767","768~1279","1280~"])}
    </div>

  `)+panel("people",`
    <h2 class="ad-h2">사주를 본 사람들</h2>
    <p class="small">궁합의 두 사람을 모두 포함해 ${fmt(s.people)}명이에요.</p>
    <div class="ad-grid3">
      ${barList("성별",s.gender,{M:"남성",F:"여성","?":"모름"})}
      ${barList("연령대",s.age,AGE,Object.keys(AGE).concat("?"))}
      ${barList("출생 연도 (5년 단위)",Object.fromEntries(Object.entries(s.birth_year||{}).map(([k,n])=>[k+"~"+(+k+4),n])),{},Object.keys(s.birth_year||{}).sort().map(k=>k+"~"+(+k+4)))}
      ${barList("태어난 달 (입력 기준)",s.birth_month,Object.fromEntries([...Array(12)].map((_,i)=>[String(i+1),(i+1)+"월"])),[...Array(12)].map((_,i)=>String(i+1)))}
      ${barList("태어난 시간대",s.birth_hour,Object.fromEntries(SIJI.map((l,i)=>[String(i),l])),SIJI.map((_,i)=>String(i)))}
      ${barList("양력 / 음력",s.cal,{s:"양력",l:"음력"})}
      ${barList("태어난 시간을 아는지",s.time,{true:"알고 있음",false:"모름"})}
      ${barList("출생 지역",s.place)}
    </div>

    <h2 class="ad-h2">사주 결과 분포</h2>
    <div class="ad-grid3">
      ${barList("일간 (나를 뜻하는 기운)",s.ilgan,ILGAN,Object.keys(ILGAN))}
      ${barList("띠",s.ddi,{},DDI)}
      ${barList("신강 / 신약",s.strength,{신강:"신강 (기운이 강함)",신약:"신약 (기운이 약함)",중화:"중화 (균형)"},["신강","중화","신약"])}
      ${barList("많은 오행",s.el_many,{},EL5)}
      ${barList("없는 오행",s.el_few,{},EL5)}
      ${barList("많이 나온 일주 (상위 12)",s.ilju)}
      ${barList("궁합 점수대",s.score,Object.fromEntries([50,60,70,80,90].map(n=>[String(n),n+"점대"])),["50","60","70","80","90"])}
    </div>

  `)+panel("records",`
    <h2 class="ad-h2">실행 기록</h2>
    <p class="small">선택한 기간의 사주·궁합 실행이에요. 이름 저장에 동의하지 않은 사람은 이름이 가려져 있어요. 지운 기록은 삭제함으로 가요.</p>
    <div class="ad-search">
      <input type="search" id="q" placeholder="이름, 생년월일(1996-07-26), 출생지, 일주(甲子)로 검색" value="${esc(query)}">
      <select id="kindSel" aria-label="종류"><option value="runs">사주+궁합</option><option value="saju">사주</option><option value="gunghap">궁합</option></select>
      <button class="btn line" id="doSearch">검색</button>
    </div>
    <div id="records"></div>`)+panel("trash",`
    <h2 class="ad-h2">삭제함</h2>
    <p class="small">삭제한 기록은 통계에서 빠지고 여기에 모여요. 복구하면 원래대로 돌아가고, 완전 삭제하면 되돌릴 수 없어요.</p>
    <div id="trashList"></div>`)+panel("backup",`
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
  $("#kindSel").value=kindSel;
  $("#doSearch").onclick=()=>{query=$("#q").value.trim(); kindSel=$("#kindSel").value; page=0; loadRecords();};
  $("#q").onkeydown=e=>{ if(e.key==="Enter") $("#doSearch").click(); };
  $("#dlRuns").onclick=()=>backup("runs");
  $("#dlAll").onclick=()=>backup("all");
  $("#purge").onclick=purge;
}

// ---------- 기록 목록 (페이지 나눔) ----------
async function loadRecords(){
  const box=$("#records"); if(!box||!stats) return;
  box.innerHTML='<p class="small">불러오는 중…</p>';
  let d;
  try{ d=await call("get_records",{d_from:range()===0?null:String(stats.from).slice(0,10),d_to:null,kinds:kindSel,lim:PAGE_SIZE,off:page*PAGE_SIZE,q:query||null,trash:false}); }
  catch(e){ box.innerHTML=`<p class="err">${esc(e.message)}</p>`; return; }
  const pages=Math.max(1,Math.ceil(d.total/PAGE_SIZE));
  const rows=d.rows.map(r=>{
    const pt=r.partner;
    return `<tr><td><input type="checkbox" class="sel" value="${r.id}" aria-label="선택"></td><td>${kst(r.created_at)}</td><td>${r.kind==="saju"?"사주":"궁합"}${r.score!=null?` ${r.score}점`:""}</td>
      <td>${esc(r.name||"")}${r.consent?"":' <span class="small">(가림)</span>'}</td><td>${g(r.gender)}</td><td>${birth(r)}</td><td>${esc(r.place||"")}</td>
      <td class="hanja">${esc(r.ilju||"")}</td><td>${esc(r.strength||"")}</td>
      <td>${pt?`${esc(pt.name||"")} ${g(pt.gender)} ${birth(pt)} <span class="hanja">${esc(pt.ilju||"")}</span>`:""}</td>
      <td>${esc(SRC[r.src]||r.src||"")}</td><td>${esc([r.os,r.browser].filter(Boolean).join(" · "))}</td>
      <td><button class="mini danger" data-del="${r.id}">삭제</button></td></tr>`;
  }).join("");
  box.innerHTML=`
    <div class="ad-tools"><label class="small"><input type="checkbox" id="selAll"> 이 쪽 전체 선택</label>
      <button class="btn line danger" id="delSel">선택한 기록 삭제</button><span class="small" id="recMsg">${query?`“${esc(query)}” 검색 결과 `:""}${fmt(d.total)}건</span></div>
    <div class="ad-table"><table>
      <thead><tr><th></th><th>시각</th><th>종류</th><th>이름</th><th>성별</th><th>생년월일시</th><th>출생지</th><th>일주</th><th>강약</th><th>궁합 상대</th><th>유입</th><th>기기</th><th></th></tr></thead>
      <tbody>${rows||'<tr><td colspan="13" class="small">조건에 맞는 기록이 없어요.</td></tr>'}</tbody>
    </table></div>
    <div class="ad-pager">
      <button class="btn line" id="prev" ${page===0?"disabled":""}>이전</button>
      <span class="small">${fmt(d.total)}건 중 ${fmt(d.total?page*PAGE_SIZE+1:0)}~${fmt(Math.min(d.total,(page+1)*PAGE_SIZE))} · ${page+1}/${pages}쪽</span>
      <button class="btn line" id="next" ${page>=pages-1?"disabled":""}>다음</button>
    </div>`;
  $("#prev").onclick=()=>{page--; loadRecords();};
  $("#next").onclick=()=>{page++; loadRecords();};
  wireSelect(box,"#selAll");
  box.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>trash([+b.dataset.del]));
  $("#delSel").onclick=()=>{ const ids=selected(box); if(!ids.length){$("#recMsg").textContent="삭제할 기록을 선택하세요."; return;} trash(ids); };
}

// 체크박스 선택 도우미
const selected=box=>[...box.querySelectorAll(".sel:checked")].map(c=>+c.value);
function wireSelect(box,allSel){ const a=box.querySelector(allSel); if(a) a.onchange=()=>box.querySelectorAll(".sel").forEach(c=>c.checked=a.checked); }

async function trash(ids){
  if(!confirm(`${ids.length}건을 삭제함으로 옮길까요? 삭제함에서 복구할 수 있어요.`)) return;
  try{ await call("trash_records",{ids}); }catch(e){ alert(e.message); return; }
  refreshAfterChange();
}
async function refreshAfterChange(){ // 통계 숫자도 바뀌므로 다시 불러오기
  try{ stats=await call("get_stats",{days:range()}); render(stats); }catch(e){}
  loadRecords(); loadTrash();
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
 ["strength","강약"],["el_many","많은 오행"],["el_few","없는 오행"],["score","궁합 점수"],["src","유입"],["referrer","들어온 사이트"],["via_share","공유 링크"],["revisit","재방문"],
 ["device","기기"],["os","운영체제"],["browser","브라우저"],["screen","화면"],["new_today","오늘 첫 방문"]];
const PCOLS=["name","gender","age_band","cal","birth_y","birth_m","birth_d","birth_time","place","ilju","strength"];
const cell=v=>{ if(v==null) return ""; const s=String(v); return /[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s; };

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
