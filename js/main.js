import {$, esc} from "./util.js";
import {computeChart, analyze, gzName, gzKr, ANIMALS, ELS, EL_HANJA, STEMS, STEM_KR} from "./engine.js";
import {render} from "./render.js";
import {personFormHTML, initPerson, readPerson, fillPerson, chartInput, periodMonths, pastMonths, encodeShare, decodeShare, shareLink} from "./person.js";
import {initTheme} from "./theme.js";
import {shareCardHTML, wireShareCard, scrollToResult} from "./share.js";
import {buildNav} from "./resultnav.js";
import {markTerms, glossarySection, initTermTips} from "./glossary.js";
import {emphasize} from "./emph.js";
import {showLoading} from "./loading.js";
import {myDayHTML} from "./myday.js";
import {matchHTML} from "./match.js";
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
const NAV_LABEL={"오늘의 내 운세":"오늘","평생 지니고 갈 운의 열쇠":"운의 열쇠","타고난 성향":"성향","연애 성향":"연애","일평생 대운 흐름":"대운","한눈에 보는 월별 운":"월별 표","월별 흐름":"월별 흐름","종합 정리":"정리","상세 풀이":"상세 풀이","나의 능력치":"능력치","💞 나와 찰떡인 사람":"찰떡"};
function decorate(f){
  const res=$("#result"), hero=res.querySelector(".r-hero"); if(!hero) return;
  const url=location.origin+location.pathname+"#"+encodeShare({s:f.raw});
  const title=`${f.name?f.name+"님의 ":""}사주 풀이`;
  const note=`링크에는 입력한 ${f.name?"이름과 ":""}생년월일이 담겨요.`;
  hero.querySelector(".wrap").insertAdjacentHTML("beforeend",shareCardHTML("shareTop",note));
  { const ch=computeChart(chartInput(f)); hero.insertAdjacentHTML("afterend",myDayHTML(ch,analyze(ch),f.gender,f.name?esc(f.name)+"님":"당신")); }
  { const ch=computeChart(chartInput(f)); res.insertAdjacentHTML("beforeend",matchHTML(f,ch,analyze(ch))); }   // 나와 찰떡인 사람 (js/match.js)
  res.insertAdjacentHTML("beforeend",`<section class="share-end"><div class="wrap">${shareCardHTML("shareEnd",note)}</div></section>`);
  const storyEl=()=>{
    const box=document.createElement("div"); box.className="story-card";
    const q=sel=>res.querySelector(sel);
    const radar=q("section.ability svg")?.outerHTML||"";
    const good=q("section.life .sec-desc b")?.textContent||"";
    const prime=(q("section .sec-desc")&&[...res.querySelectorAll(".sec-desc")].map(x=>x.textContent.match(/전성기는 ([^무]+)무렵/)).find(Boolean)?.[1]?.trim())||"";
    const today=q("#myday .md-total .dots")?.outerHTML||"";
    box.innerHTML=`<div class="sc-head"><span class="sc-brand">내팔<b>내본</b></span><span class="sc-tag">나의 사주 카드</span></div>
      <div class="sc-body">
        <p class="sc-who">${esc(hero.querySelector(".who")?.textContent||"")}</p>
        <h2>${hero.querySelector("h2.big")?.innerHTML||""}</h2>
        <div class="chips">${hero.querySelector(".chips")?.innerHTML||""}</div>
        <div class="pillars">${hero.querySelector(".pillars")?.innerHTML||""}</div>
        ${hero.querySelector(".gauges-wrap")?.outerHTML||""}
        <div class="sc-mid"><div class="sc-radar"><p class="sc-cap">나의 능력치</p>${radar}</div>
          <ul class="sc-facts">${today?`<li><span>오늘의 내 운세</span>${today}</li>`:""}${good?`<li><span>힘이 되는 기운</span><b>${esc(good)}</b></li>`:""}${prime?`<li><span>인생 전성기</span><b>${esc(prime)}</b></li>`:""}</ul></div>
      </div>
      <div class="sc-foot"><span class="sc-ask">태그하고 올리면 스토리에서 소개해 드려요</span><span class="sc-ig">@naepalnaebon_official</span><span class="sc-url">나도 내 사주 보기 · naepalnaebon.vercel.app</span></div>`;
    document.body.appendChild(box); return box;
  };
  const opts={storyEl,url,title,kakaoDesc:(hero.querySelector("h2.big")?.innerText||"").replace(/\s+/g," "),imageEl:hero,fileName:"saju_"+(f.name||"result"),onShare:m=>track("share",{page:"index·"+m})};
  wireShareCard($("#shareTop"),opts); wireShareCard($("#shareEnd"),opts);
  // 용어 풀이: 본문 용어에 밑줄 + 맨 아래 용어 사전
  emphasize(res);   // 긴 문단 요점 굵게·할 일 형광펜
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
  addInvite(res,f);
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

// 궁합 초대: 내 정보가 담긴 궁합 링크를 친구에게 보내면, 친구는 자기 정보만 넣으면 됨
function addInvite(res,f){
  const url=location.origin+location.pathname.replace(/[^/]*$/,"")+"gunghap.html#"+encodeShare({i:f.raw});
  const nm=f.name?f.name+"님":"친구";
  const msg=`${nm}이 궁합을 보자고 해요 💞 생년월일만 넣으면 우리 둘 궁합 점수가 바로 나와요!`;
  const sec=document.createElement("section"); sec.className="invite";
  sec.innerHTML=`<div class="wrap"><h2>💌 친구와 궁합 보기</h2>
    <p>내 정보가 담긴 궁합 초대 링크를 보내 보세요. 친구가 자기 생년월일만 넣으면 우리 둘의 궁합 점수와 케미가 바로 나와요.</p>
    <button type="button" class="inv-btn">💌 궁합 초대 링크 보내기</button>
    <p class="inv-msg small" role="status"></p>
    <p class="small">링크에는 내가 입력한 ${f.name?"이름과 ":""}생년월일시가 담겨요.</p></div>`;
  res.querySelector(".ask-ai")?.before(sec);
  const out=sec.querySelector(".inv-msg");
  sec.querySelector(".inv-btn").onclick=async()=>{
    track("share",{page:"index·invite"});
    if(navigator.share&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)){ try{ await navigator.share({title:"우리 궁합 볼래?",text:msg,url}); return; }catch(e){ return; } }
    try{ await navigator.clipboard.writeText(msg+" "+url); out.textContent="초대 문구와 링크를 복사했어요. 카톡이나 DM에 붙여 넣어 보내세요."; }
    catch(e){ window.prompt("아래 링크를 복사해 보내세요.",url); }
  };
}
