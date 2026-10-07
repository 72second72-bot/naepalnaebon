import {$, esc} from "./util.js";
import {computeChart, analyze} from "./engine.js";
import {render} from "./render.js";
import {personFormHTML, initPerson, readPerson, fillPerson, chartInput, periodMonths, encodeShare, decodeShare, shareLink} from "./person.js";
import {initTheme} from "./theme.js";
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
  const data={...f,ch,an:analyze(ch),months:periodMonths()};
  if(!fromLink) track("saju",{page:"index",...personInfo(f,ch,data.an,f.consent,PLACES)}); // 공유 링크로 연 결과는 실행으로 세지 않음
  await showLoading(fromLink?3000:6000); // 공유 링크로 들어온 경우는 짧게
  render(data);
  addShare(f);
  busy=false; $("#go").disabled=false;
}

// 결과 맨 위에 공유 버튼
function addShare(f){
  const hero=$("#result .r-hero .wrap"); if(!hero) return;
  hero.insertAdjacentHTML("beforeend",`
    <div class="share-row">
      <button class="btn line" id="shareBtn">결과 공유하기</button>
      <span class="small" id="shareMsg">링크에는 입력한 ${f.name?"이름과 ":""}생년월일이 담겨요.</span>
    </div>`);
  $("#shareBtn").onclick=()=>{
    const url=location.origin+location.pathname+"#"+encodeShare({s:f.raw});
    track("share",{page:"index"});
    shareLink(url,`${f.name?esc(f.name)+"님의 ":""}사주 풀이`,$("#shareMsg"));
  };
}

form.innerHTML=personFormHTML("p-",{consent:true});
initPerson(form,()=>run());
$("#go").onclick=()=>run();
initTheme();
trackVisit("index");

// 공유 링크로 들어온 경우: 폼을 채우고 바로 결과 보여주기
const shared=decodeShare(location.hash);
if(shared){ fillPerson(form,shared); run(true); }
