// ===== 나만의 신년운세 페이지 (newyear.html, 2026-11-04) =====
// 입력 폼은 사주 보기와 같고, 결과는 신년운세(js/year.js)만 보여 준 뒤 '내 사주 전체 보기'로 이어 줌
import {$, esc} from "./util.js";
import {computeChart, analyze, ANIMALS} from "./engine.js";
import {personFormHTML, initPerson, readPerson, fillPerson, chartInput, encodeShare, decodeShare, shareLink, PLACES} from "./person.js";
import {initTheme} from "./theme.js";
import {scrollToResult} from "./share.js";
import {showLoading} from "./loading.js";
import {emphasize} from "./emph.js";
import {track, trackVisit, personInfo} from "./stats.js";
import {saveSaju, renderHistory, lastMe} from "./history.js";
import {yearHTML, wireYear, targetYear} from "./year.js";

const Y=targetYear();
// 제목의 연도를 그해에 맞춤 (10월부터 다음 해)
// 페이지에 적힌 연도(매년 10월 build_year.switch_links가 바꿈)가 아직 지난해면 화면에서만 바꿔 보여 줌
const Y0=+((document.querySelector(".hero h1")?.textContent.match(/\d{4}/))||[0])[0];
if(Y0&&Y0!==Y){
  document.querySelectorAll(".hero h1, .hero .lead").forEach(el=>{ el.innerHTML=el.innerHTML.replace(new RegExp(Y0,"g"),Y); });
  const k=document.querySelector(".hero .brand-kicker"); if(k) k.textContent=`${Y}년 신년운세`;
}

const form=$("#person");
form.innerHTML=personFormHTML("p-",{consent:true});
let busy=false;
async function run(fromLink){
  if(busy) return;
  const r=readPerson(form);
  $("#err").textContent=r.error||""; if(r.error) return;
  busy=true; $("#go").disabled=true;
  const f=r.f, ch=computeChart(chartInput(f)), an=analyze(ch);
  if(!fromLink) track("saju",{page:"newyear",...personInfo(f,ch,an,f.consent,PLACES)});
  await showLoading(fromLink?2000:4000,[`${Y}년의 세운 글자를 세우는 중`,"열두 달 흐름을 계산하는 중","대운과 삼재를 살피는 중","신년운세를 쓰는 중"]);
  const nm=f.name?esc(f.name)+"님":"당신";
  const code=encodeShare({s:f.raw});
  const res=$("#result");
  res.innerHTML=`<section class="r-hero ny-hero"><div class="wrap">
      <p class="who">${f.name?esc(f.name)+" · ":""}${f.solarDate.y}년 ${f.solarDate.m}월 ${f.solarDate.d}일생 · ${ANIMALS[ch.yearP.b]}띠</p>
      <h2 class="big">${nm}의 ${Y} 신년운세</h2></div></section>
    ${yearHTML(f,ch,an,nm,{Y})}
    <section class="ny-next"><div class="wrap">
      <p>신년운세는 사주 전체 흐름 중 한 해만 떼어 본 거예요. 타고난 성향·평생 대운·이번 달 운까지 이어서 볼 수 있어요.</p>
      <div class="ny-btns"><a class="btn" href="./#${code}">🔮 내 사주 전체 보기</a><a class="btn line" href="gunghap.html">💞 궁합 보기</a><button type="button" class="btn line" id="nyShare">🔗 링크 보내기</button></div>
      <p class="small" id="nyMsg"></p>
    </div></section>`;
  res.hidden=false;
  emphasize(res); wireYear(res);
  $("#nyShare").onclick=()=>{ track("share",{page:"newyear·link"}); shareLink(location.origin+location.pathname+"#"+encodeShare({s:{...f.raw,n:""}}),`${Y} 나의 신년운세`,$("#nyMsg")); };
  if(!/[&#]adm=1/.test(location.hash)){ saveSaju(f.raw); renderHistory($("#hist")); }
  busy=false; $("#go").disabled=false;
  scrollToResult(res);
}
initPerson(form,()=>run());
$("#go").onclick=()=>run();
initTheme();
trackVisit("newyear");
const shared=decodeShare(location.hash);
if(shared){ fillPerson(form,shared); run(true); }
else { const me=lastMe(); if(me) fillPerson(form,me); }
renderHistory($("#hist"));
