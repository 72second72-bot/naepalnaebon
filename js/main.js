import {$, esc} from "./util.js";
import {computeChart, analyze} from "./engine.js";
import {render} from "./render.js";
import {personFormHTML, initPerson, readPerson, fillPerson, chartInput, periodMonths, pastMonths, encodeShare, decodeShare, shareLink} from "./person.js";
import {initTheme} from "./theme.js";
import {shareCardHTML, wireShareCard, scrollToResult} from "./share.js";
import {buildNav} from "./resultnav.js";
import {markTerms, glossarySection, initTermTips} from "./glossary.js";
import {showLoading} from "./loading.js";
import {track, trackVisit, personInfo} from "./stats.js";
import {PLACES} from "./person.js";

const form=$("#person");

let busy=false;
async function run(fromLink){
  if(busy) return;
  const r=readPerson(form);
  $("#err").textContent=r.error||"";
  if(r.error) return;
  busy=true; $("#go").disabled=true;
  const f=r.f;
  const ch=computeChart(chartInput(f));
  const data={...f,ch,an:analyze(ch),months:periodMonths(),past:pastMonths(3)};
  if(!fromLink) track("saju",{page:"index",...personInfo(f,ch,data.an,f.consent,PLACES)}); // 공유 링크로 연 결과는 실행으로 세지 않음
  await showLoading(fromLink?3000:6000); // 공유 링크로 들어온 경우는 짧게
  render(data);
  decorate(f);
  busy=false; $("#go").disabled=false;
}

// 결과 화면 꾸미기: 공유 카드(위·아래)와 항목 바로가기 탭
const NAV_LABEL={"평생 지니고 갈 운의 열쇠":"운의 열쇠","타고난 성향":"성향","연애 성향":"연애","일평생 대운 흐름":"대운","한눈에 보는 월별 운":"월별 표","월별 흐름":"월별 흐름","종합 정리":"정리","상세 풀이":"상세 풀이","나의 능력치":"능력치"};
function decorate(f){
  const res=$("#result"), hero=res.querySelector(".r-hero"); if(!hero) return;
  const url=location.origin+location.pathname+"#"+encodeShare({s:f.raw});
  const title=`${f.name?f.name+"님의 ":""}사주 풀이`;
  const note=`링크에는 입력한 ${f.name?"이름과 ":""}생년월일이 담겨요.`;
  hero.querySelector(".wrap").insertAdjacentHTML("beforeend",shareCardHTML("shareTop",note));
  res.insertAdjacentHTML("beforeend",`<section class="share-end"><div class="wrap">${shareCardHTML("shareEnd",note)}</div></section>`);
  const opts={url,title,kakaoDesc:(hero.querySelector("h2.big")?.innerText||"").replace(/\s+/g," "),imageEl:hero,fileName:"saju_"+(f.name||"result"),onShare:m=>track("share",{page:"index·"+m})};
  wireShareCard($("#shareTop"),opts); wireShareCard($("#shareEnd"),opts);
  // 용어 풀이: 본문 용어에 밑줄 + 맨 아래 용어 사전
  const terms=markTerms(res);
  if(terms.length) res.querySelector(".share-end").insertAdjacentHTML("beforebegin",glossarySection(terms));
  initTermTips();
  const items=[{el:hero,label:"사주 원국"}];
  res.querySelectorAll(":scope > section").forEach(sec=>{
    const h=sec.querySelector("h2")?.textContent.trim(); if(h&&NAV_LABEL[h]) items.push({el:sec,label:NAV_LABEL[h]});
  });
  const gl=document.getElementById("glossary"); if(gl) items.push({el:gl,label:"용어"});
  buildNav(res,items);
  scrollToResult(res);
}

form.innerHTML=personFormHTML("p-",{consent:true});
initPerson(form,()=>run());
$("#go").onclick=()=>run();
initTheme();
trackVisit("index");

// 공유 링크로 들어온 경우: 폼을 채우고 바로 결과 보여주기
const shared=decodeShare(location.hash);
if(shared){ fillPerson(form,shared); run(true); }
