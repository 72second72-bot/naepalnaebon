// ===== 관리자 통계 페이지 =====
import {$, esc} from "./util.js";
import {initTheme} from "./theme.js";
import {rpc, statsOn} from "./stats.js";

initTheme();
const fmt=n=>Number(n||0).toLocaleString("ko-KR");
let pw="";
try{ pw=sessionStorage.getItem("adminPw")||""; }catch(e){}

async function load(){
  const days=+document.querySelector("input[name=range]:checked").value;
  $("#err").textContent="";
  if(!statsOn()){ $("#err").textContent="아직 Supabase 연결 정보가 설정되지 않았어요."; return; }
  let res;
  try{ res=await rpc("get_stats",{pw,days}); }catch(e){ $("#err").textContent="서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요."; return; }
  if(!res.ok){
    const body=await res.json().catch(()=>({}));
    $("#err").textContent=/비밀번호/.test(body.message||"")?"비밀번호가 맞지 않아요.":"통계를 불러오지 못했어요. ("+(body.message||res.status)+")";
    $("#login").hidden=false; $("#dash").hidden=true;
    try{ sessionStorage.removeItem("adminPw"); }catch(e){}
    return;
  }
  try{ sessionStorage.setItem("adminPw",pw); }catch(e){}
  $("#login").hidden=true; $("#dash").hidden=false;
  render(await res.json());
}

// 숫자 카드
const tile=(label,v,sub)=>`<div class="ad-tile"><div class="ad-tl">${label}</div><div class="ad-tv">${fmt(v)}</div>${sub?`<div class="ad-ts">${sub}</div>`:""}</div>`;

// 날짜별 막대 (단일 계열, 막대마다 툴팁)
function dailyChart(title,rows,key,unit){
  const max=Math.max(1,...rows.map(r=>r[key]||0));
  const W=Math.max(rows.length*14,280), H=140, bw=Math.max(3,W/rows.length-2);
  const bars=rows.map((r,i)=>{
    const v=r[key]||0, h=v?Math.max(3,v/max*(H-20)):0, x=i*(W/rows.length);
    const [y,m,d]=r.d.split("-");
    return `<g class="ad-bar"><rect x="${x}" y="0" width="${W/rows.length}" height="${H}" fill="transparent"><title>${+m}/${+d} ${unit} ${fmt(v)}</title></rect>`+
      (h?`<rect x="${x+1}" y="${H-h}" width="${bw}" height="${h}" rx="2" class="ad-fill"><title>${+m}/${+d} ${unit} ${fmt(v)}</title></rect>`:"")+`</g>`;
  }).join("");
  const first=rows[0]?.d.slice(5).replace("-","/"), last=rows.at(-1)?.d.slice(5).replace("-","/");
  return `<div class="ad-card"><h3>${title}</h3><p class="ad-max">최고 ${fmt(max)}</p>
    <div class="ad-chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${title}">
    <line x1="0" y1="${H-0.5}" x2="${W}" y2="${H-0.5}" class="ad-axis"/>${bars}</svg></div>
    <div class="ad-xl"><span>${first||""}</span><span>${last||""}</span></div></div>`;
}

// 항목별 가로 막대 (단일 색, 값은 글자로도 표시)
function barList(title,obj,labelMap={},order){
  const entries=Object.entries(obj||{});
  if(order) entries.sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0])); else entries.sort((a,b)=>b[1]-a[1]);
  const total=entries.reduce((s,[,n])=>s+n,0)||1, max=Math.max(1,...entries.map(([,n])=>n));
  const rows=entries.map(([k,n])=>`<div class="ad-hb" title="${esc(labelMap[k]??k)} ${fmt(n)}건 (${Math.round(n/total*100)}%)">
    <span class="ad-hl">${esc(labelMap[k]??k)}</span><span class="ad-ht"><i style="width:${n/max*100}%"></i></span><span class="ad-hv">${fmt(n)} <small>${Math.round(n/total*100)}%</small></span></div>`).join("");
  return `<div class="ad-card"><h3>${title}</h3>${rows||'<p class="small">아직 데이터가 없어요.</p>'}</div>`;
}

const AGE=Object.fromEntries([0,10,20,30,40,50,60,70,80,90,100].map(a=>[String(a),a===0?"10세 미만":a+"대"]));
const PAGE={index:"사주 보기",gunghap:"궁합 보기",privacy:"개인정보처리방침",guide:"이용 안내"};

export function render(s){
  const p=s.period||{}, t=s.today||{};
  const runs=(p.saju||0)+(p.gunghap||0);
  const recent=(s.recent||[]).map(r=>{
    const dt=new Date(r.created_at);
    const when=dt.toLocaleString("ko-KR",{timeZone:"Asia/Seoul",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});
    const birth=r.consent&&r.birth_y?`${r.cal==="l"?"음 ":""}${r.birth_y}.${r.birth_m}.${r.birth_d}${r.birth_time?" "+r.birth_time.slice(0,2)+":"+r.birth_time.slice(2):""}`:"—";
    const pt=r.partner?` · 상대 ${r.partner.gender==="M"?"남":r.partner.gender==="F"?"여":""} ${AGE[r.partner.age_band]??""} ${r.partner.ilju||""}`:"";
    return `<tr><td>${when}</td><td>${r.kind==="saju"?"사주":"궁합"}${r.score!=null?` ${r.score}점`:""}</td><td>${r.consent?esc(r.name||"(이름 없음)"):'<span class="small">동의 안 함</span>'}</td>
      <td>${r.gender==="M"?"남":r.gender==="F"?"여":"?"}</td><td>${AGE[r.age_band]??"?"}</td><td>${birth}</td><td>${esc(r.place||"")}</td><td class="hanja">${esc(r.ilju||"")}${esc(pt)}</td></tr>`;
  }).join("");
  $("#out").innerHTML=`
    <div class="ad-tiles">
      ${tile("방문 (페이지 열람)",p.visits,`오늘 ${fmt(t.visits)}`)}
      ${tile("방문자 (하루 기준)",p.uniques,`오늘 ${fmt(t.uniques)}`)}
      ${tile("사주 보기 실행",p.saju,`오늘 ${fmt(t.saju)}`)}
      ${tile("궁합 보기 실행",p.gunghap,`오늘 ${fmt(t.gunghap)}`)}
      ${tile("공유 버튼",p.shares,`오늘 ${fmt(t.shares)}`)}
      ${tile("정보 제공 동의",p.consent,runs?`실행의 ${Math.round((p.consent||0)/runs*100)}%`:"")}
    </div>
    <p class="small">최근 ${s.days}일 기준이에요. 처음 기록 이후 전체: 방문 ${fmt(s.all_time?.visits)}회, 실행 ${fmt(s.all_time?.runs)}회. 1년 지난 기록은 자동으로 지워져요.</p>
    <div class="ad-grid2">
      ${dailyChart("날짜별 방문자",s.daily||[],"uniques","방문자")}
      ${dailyChart("날짜별 실행 (사주+궁합)",(s.daily||[]).map(r=>({...r,runs:(r.saju||0)+(r.gunghap||0)})),"runs","실행")}
    </div>
    <h2 class="ad-h2">실행자 정보</h2>
    <div class="ad-grid3">
      ${barList("성별",s.gender,{M:"남성",F:"여성","?":"모름"})}
      ${barList("연령대",s.age,AGE,["0","10","20","30","40","50","60","70","80","90","100","?"])}
      ${barList("양력 / 음력",s.cal,{s:"양력",l:"음력"})}
      ${barList("태어난 시간",s.time,{true:"알고 있음",false:"모름"})}
      ${barList("출생 지역",s.place)}
      ${barList("많이 나온 일주 (상위 12)",s.ilju)}
      ${barList("기기",s.device,{mobile:"휴대폰",pc:"PC"})}
      ${barList("페이지별 방문",s.pages,PAGE)}
      ${barList("궁합 점수대",s.score,Object.fromEntries([50,60,70,80,90].map(n=>[String(n),n+"점대"])),["50","60","70","80","90"])}
    </div>
    <h2 class="ad-h2">최근 실행 100건</h2>
    <p class="small">이름과 생년월일시는 정보 제공에 동의한 경우에만 보여요.</p>
    <div class="ad-table"><table>
      <thead><tr><th>시각</th><th>종류</th><th>이름</th><th>성별</th><th>연령대</th><th>생년월일시</th><th>출생지</th><th>일주</th></tr></thead>
      <tbody>${recent||'<tr><td colspan="8" class="small">아직 기록이 없어요.</td></tr>'}</tbody>
    </table></div>`;
}

$("#enter").onclick=()=>{ pw=$("#pw").value; load(); };
$("#pw").addEventListener("keydown",e=>{ if(e.key==="Enter"){ pw=$("#pw").value; load(); } });
document.querySelectorAll("input[name=range]").forEach(r=>r.onchange=load);
if(pw) load();
