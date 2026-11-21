// ===== 궁합 보기 페이지: 입력 폼과 실행 (2026-11-21 첫 화면 빠르게, 민수님 '첫 화면 빠르게 하자') =====
// 예전엔 gunghap.js(계산·결과 화면·궁합 문장 등 파일 34개)를 첫 화면에서 다 받은 뒤에야 입력칸이 떴음.
// 이제 입력칸에 필요한 파일만 먼저 받고, gunghap.js는 '궁합 보기'를 누를 때(분석 중 화면이 도는 동안) 또는 첫 화면이 다 뜬 뒤 쉬는 틈에 받음.
import {$, esc} from "./util.js";
import {personFormHTML, initPerson, readPerson, fillPerson, decodeShare, PLACES} from "./person.js";
import {saveGunghap, renderHistory, lastMe} from "./history.js";
import {initTheme} from "./theme.js";
import {showLoading} from "./loading.js";
import {track, trackVisit, personInfo} from "./stats.js";

let ghMod=null;
const loadGH=()=>ghMod||(ghMod=import("./gunghap.js").catch(e=>{ ghMod=null; throw e; }));

const GH_STEPS=["두 사람의 절기를 계산하는 중","각자의 사주 여덟 글자를 세우는 중","타고난 기운끼리의 관계를 살피는 중","배우자 자리와 띠를 맞춰 보는 중","서로 채워 주는 기운을 찾는 중","궁합 풀이를 쓰는 중"];
let busy=false;
async function run(fromLink){
  if(busy) return;
  const ra=readPerson($("#personA")), rb=readPerson($("#personB"));
  const err=ra.error?"첫 번째 사람: "+ra.error:rb.error?"두 번째 사람: "+rb.error:"";
  $("#err").textContent=err; if(err) return;
  busy=true; $("#go").disabled=true;
  const relKey=document.querySelector("input[name=rel]:checked")?.value||"lover";
  const dating=relKey==="lover"&&$("#ghDating")?.checked?+(document.querySelector("input[name=since]:checked")?.value||1):0;
  let G;   // 계산·결과 파일은 분석 중 화면이 도는 동안 받음
  const shown=showLoading(fromLink?3000:6000,GH_STEPS);
  try{ G=await loadGH(); }catch(e){ await shown; $("#err").textContent="결과를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."; busy=false; $("#go").disabled=false; return; }
  const r=G.compute(ra.f,rb.f,relKey,dating);
  // 통계: score는 보너스 뺀 사주 궁합 점수, 사귀는 중이면 page 끝에 '·사귐(기간)+보너스'를 붙여 구분 (예: gunghap·lover·사귐1~3년+4)
  const SINCE={1:"100일전",2:"1년안",3:"1~3년",4:"3년넘음"};
  if(!fromLink) track("gunghap",{page:"gunghap·"+relKey+(r.bonus?`·사귐${SINCE[r.dating]}+${r.bonus}`:""),...personInfo(ra.f,r.ca,r.aa,ra.f.consent,PLACES),score:r.base,partner:personInfo(rb.f,r.cb,r.ab,ra.f.consent,PLACES)});
  await shown;
  G.renderResult(r);
  if(!/[&#]adm=1/.test(location.hash)){ saveGunghap(ra.f.raw,rb.f.raw,relKey,dating); renderHistory($("#hist")); }   // 최근 본 결과 (이 기기에만)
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
  const rq=new URLSearchParams(location.hash.slice(1)).get("r");
  if(rq&&/^\w+$/.test(rq)){ const el=document.querySelector(`input[name=rel][value=${rq}]`); if(el) el.checked=true; }
  const cq=+new URLSearchParams(location.hash.slice(1)).get("c");
  if(cq>=1&&cq<=4&&$("#ghDating")){ $("#ghDating").checked=true; const el=document.querySelector(`input[name=since][value="${cq}"]`); if(el) el.checked=true; }
  const syncCouple=()=>{ const lover=(document.querySelector("input[name=rel]:checked")?.value||"lover")==="lover";
    if($("#ghCouple")) $("#ghCouple").hidden=!lover; if($("#ghSince")) $("#ghSince").hidden=!$("#ghDating")?.checked; };
  document.querySelectorAll("input[name=rel]").forEach(x=>x.addEventListener("change",syncCouple));
  $("#ghDating")?.addEventListener("change",syncCouple); syncCouple();
  if(a&&b){ fillPerson($("#personA"),a); fillPerson($("#personB"),b); run(true); }
  // 초대 링크(#i=…): 보낸 사람을 두 번째 칸에 채우고, 받은 사람은 첫 번째 칸에 자기 정보만 넣으면 됨
  if(!(a&&b)){ const me=lastMe(); if(me) fillPerson($("#personA"),me); }   // 첫 번째 칸 = 지난번에 넣은 내 정보
  renderHistory($("#hist"));
  const inv=decodeShare(location.hash,"i");
  if(inv&&!a){
    fillPerson($("#personB"),inv);
    const who=inv.n?esc(inv.n)+"님":"친구";
    $("#personA").insertAdjacentHTML("beforebegin",`<div class="invite-banner">💌 <b>${who}</b>이 궁합을 보자고 초대했어요! 아래 첫 번째 칸에 <b>내 정보</b>를 넣고 '궁합 보기'를 눌러 주세요.</div>`);
    setTimeout(()=>$("#personA").querySelector("input")?.focus(),300);
  }
}

// 첫 화면이 다 뜬 뒤 쉬는 틈에 계산·결과 파일을 미리 받아 둠 (누르면 바로 결과)
(window.requestIdleCallback||(f=>setTimeout(f,1200)))(()=>loadGH().catch(()=>{}),{timeout:4000});
