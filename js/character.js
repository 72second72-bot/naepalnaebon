// ===== 「나는 ○○형 사주」 캐릭터 카드 (2026-11-06, 사용자 늘리기 B안) =====
// 일간(10) × 기운 세기(신강·중화·신약 3) = 30가지. 찰떡 = 천간합 짝, 자극을 주는 사이 = 나를 다잡는 기운(같은 음양). 짝은 '중화' 캐릭터로 보여 줌
import {esc} from "./util.js";
import {STEM_EL, EL_HANJA} from "./engine.js";
import {CHARS, HAP, PRESS} from "./character_data.js";
import {shareCardHTML, wireShareCard} from "./share.js";
import {track} from "./stats.js";

const SK={"신강":"s","중화":"m","신약":"w"};
export const charKey=(ch,an)=>`${ch.dayP.s}${SK[an.strength]||"m"}`;
const tile=(k,big)=>{ const c=CHARS[k]; return `<span class="ch-tile el-${STEM_EL[+k[0]]}${big?" big":""}">${c.ic}</span>`; };

export function charHTML(ch,an,nm){
  const k=charKey(ch,an), c=CHARS[k], s=ch.dayP.s, el=STEM_EL[s];
  const best=`${HAP[s]}m`, rival=`${PRESS[s]}m`;
  return `<section class="char"><div class="wrap">
    <h2>🎭 나의 사주 캐릭터</h2>
    <div class="ch-card" id="chCard">
      ${tile(k,true)}
      <p class="ch-k">${nm}의 사주 캐릭터는</p>
      <p class="ch-name">${c.name}</p>
      <p class="ch-one">${esc(c.one)}</p>
      <div class="ch-kw">${c.kw.map(x=>`<span>#${esc(x)}</span>`).join("")}</div>
      <dl class="ch-dl"><dt>💞 연애할 때</dt><dd>${esc(c.love)}</dd><dt>🔑 한마디</dt><dd>${esc(c.tip)}</dd></dl>
      <div class="ch-pair"><a href="character.html#c${best}">${tile(best)}<span><em>찰떡 캐릭터</em><b>${CHARS[best].name}</b></span></a><a href="character.html#c${rival}">${tile(rival)}<span><em>자극을 주는 캐릭터</em><b>${CHARS[rival].name}</b></span></a></div>
      <p class="small ch-why">태어난 날의 기운 ${el}(${EL_HANJA[el]})과 사주 속 기운의 세기(${an.strength})로 정해져요. <a href="character.html">30가지 캐릭터 모두 보기 →</a></p>
    </div>
    ${shareCardHTML("chShare","캐릭터 카드를 저장해 친구에게 보여 주세요.",{mini:true})}
  </div></section>`;
}

// 공유: 링크는 결과 링크 그대로, 스토리는 캐릭터 카드만
export function wireChar(root,url,title){
  const box=root.querySelector("#chShare"); if(!box) return;
  const card=root.querySelector("#chCard");
  const storyEl=()=>{
    const d=document.createElement("div"); d.className="story-card ch-story";
    d.innerHTML=`<div class="sc-head"><span class="sc-brand">내팔<b>내본</b></span><span class="sc-tag">🎭 사주 캐릭터</span></div>
      <div class="sc-body">${card.innerHTML.replace(/<p class="small ch-why">[\s\S]*?<\/p>/,"")}</div>
      <div class="sc-foot"><span class="sc-ask">태그하고 올리면 스토리에서 소개해 드려요</span><span class="sc-ig">@naepalnaebon_official</span><span class="sc-url">내 캐릭터 찾기 · naepalnaebon.vercel.app</span></div>`;
    document.body.appendChild(d); return d;
  };
  wireShareCard(box,{url,storyEl,imageEl:card,get title(){ return title(); },fileName:"saju_character",onShare:m=>track("share",{page:"character·"+m})});
}
