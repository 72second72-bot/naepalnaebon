import {$, esc} from "./util.js";
import {computeChart, analyze, gzName, gzKr, ANIMALS, ELS, EL_HANJA, STEMS, STEM_KR} from "./engine.js";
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
  addAskAI(res,f);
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

// AI에게 더 물어보기: 정확히 계산된 사주를 질문 문장과 함께 복사 (챗GPT 등에 붙여 넣기)
function addAskAI(res,f){
  const ch=computeChart(chartInput(f)), an=analyze(ch);
  const P=[["년주",ch.yearP],["월주",ch.monthP],["일주",ch.dayP],["시주",ch.hourP]].filter(x=>x[1]).map(([k,p])=>`${k} ${gzName(p)}(${gzKr(p)})`).join(", ");
  const sd=f.solarDate, nowY=new Date().getFullYear();
  const cur=ch.daeun.filter(d=>nowY-sd.y>=d.age).pop();
  const text=`아래는 '내팔내본(naepalnaebon.vercel.app)'에서 절기와 진태양시를 반영해 정확히 계산한 내 사주야. 이 계산 결과는 그대로 믿고, 다시 계산하지 말고 풀이만 해 줘.
- 성별: ${f.gender==="M"?"남성":"여성"} / 양력 ${sd.y}년 ${sd.m}월 ${sd.d}일${f.unknownTime?" (태어난 시간 모름)":` ${String(f.hh).padStart(2,"0")}:${String(f.mi).padStart(2,"0")}`} / ${ANIMALS[ch.yearP.b]}띠
- 사주: ${P}
- 일간(나): ${STEMS[ch.dayP.s]}(${STEM_KR[ch.dayP.s]})
- 오행 개수: ${ELS.map(e=>`${e}(${EL_HANJA[e]}) ${an.count[e]}`).join(", ")} / 강약: ${an.strength}
- 대운: ${ch.daeun.slice(0,8).map(d=>`${d.age}세 ${gzName(d.p)}`).join(", ")}${cur?` (지금은 ${cur.age}세 ${gzName(cur.p)} 대운)`:""}

질문: `;
  const sec=document.createElement("section"); sec.className="ask-ai";
  sec.innerHTML=`<div class="wrap"><h2>🤖 AI에게 더 물어보기</h2>
    <p>궁금한 게 더 있다면, 여기서 정확히 계산한 사주를 복사해 챗GPT 같은 AI에게 물어보세요. AI는 사주 계산을 자주 틀리지만, 계산된 결과를 주면 풀이는 잘해요.</p>
    <div class="ask-q">${["올해 이직해도 될까?","내 연애 스타일과 잘 맞는 사람은?","돈을 모으려면 뭘 조심해야 해?","내 사주로 맞는 직업은?"].map(q=>`<button type="button" data-q="${q}">${q}</button>`).join("")}</div>
    <button type="button" class="ask-copy">📋 내 사주 복사하기</button>
    <p class="ask-msg small" role="status"></p>
    <p class="small">복사한 글을 AI 대화창에 붙여 넣고 마지막 '질문:' 뒤에 궁금한 걸 적으면 돼요. 위 예시를 누르면 질문까지 함께 복사돼요.</p></div>`;
  res.querySelector(".share-end")?.before(sec);
  const msg=sec.querySelector(".ask-msg");
  const copy=async q=>{ const t=text+(q||""); try{ await navigator.clipboard.writeText(t); msg.textContent="복사했어요! AI 대화창에 붙여 넣어 보세요."; }catch(e){ const ta=document.createElement("textarea"); ta.value=t; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); msg.textContent="복사했어요! AI 대화창에 붙여 넣어 보세요."; } track("share",{page:"index·ai"}); };
  sec.querySelector(".ask-copy").onclick=()=>copy("");
  sec.querySelectorAll(".ask-q button").forEach(b=>b.onclick=()=>copy(b.dataset.q));
}
