// ===== 🔮 나의 신살 (2026-11-12 운영자 요청 '그 사람이 무슨 살이 있는지') =====
// 사주 여덟 글자에서 신살 14가지를 찾아 어느 기둥에 있는지와 함께 카드로 보여 준다.
// '살'은 겁주는 말이 아니라 타고난 특별한 기운으로 풀어 쓴다 (뜻 · 이렇게 쓰면 좋아요 · 조심할 점).
import {SAMHAP, mod, isWonjin, dohwa, yeokma} from "./engine.js";

const POS_KR={년:"태어난 해",월:"태어난 달",일:"태어난 날",시:"태어난 시"};
const TAG={good:["🍀","좋은 별"],charm:["💗","매력"],trait:["✨","성향"],care:["🫧","살펴볼 점"]};

// 신살 설명 (ic: 아이콘, t: 종류, d: 한 줄 뜻, u: 이렇게 쓰면 좋아요, c: 조심할 점)
export const SINSAL_INFO={
  천을귀인:{ic:"🌟",t:"good",h:"天乙貴人",d:"어려울 때 도와주는 사람이 나타나는 가장 좋은 별이에요. 사람 복이 큰 편이에요.",u:"혼자 끙끙 앓기보다 도움을 청해 보세요. 생각보다 손 내밀어 주는 사람이 많아요.",c:"받은 도움은 꼭 갚아야 복이 계속 이어져요."},
  문창귀인:{ic:"📜",t:"good",h:"文昌貴人",d:"글재주와 공부 머리가 좋은 별이에요. 배우는 속도가 빠르고 표현이 깔끔해요.",u:"공부·자격증·글쓰기·발표처럼 머리를 쓰는 일에서 이름을 알리기 좋아요.",c:"아는 게 많아 말이 길어질 수 있어요. 핵심만 짧게!"},
  도화살:{ic:"🌸",t:"charm",h:"桃花",d:"꾸미지 않아도 눈길을 끄는 매력이 있어요. 사람들이 자연스럽게 모여요.",u:"외모·말솜씨·센스를 일과 연결하면 큰 무기가 돼요. 사람을 만나는 일에 잘 맞아요.",c:"인기가 많은 만큼 오해도 생기기 쉬워요. 관계의 선은 분명하게."},
  홍염살:{ic:"💋",t:"charm",h:"紅艶",d:"알면 알수록 빠져드는 은근하고 깊은 매력이에요. 분위기 있는 사람이라는 말을 자주 들어요.",u:"감성·예술·연출처럼 분위기를 만드는 일에서 빛나요.",c:"감정에 쉽게 휩쓸릴 수 있으니 중요한 결정은 하루 쉬고 하세요."},
  역마살:{ic:"🐎",t:"trait",h:"驛馬",d:"이동과 변화의 기운이에요. 한곳에 머물기보다 새로운 곳에서 기회를 잡아요.",u:"여행·출장·해외·영업·유통처럼 움직이는 일이 잘 맞아요.",c:"한곳에 오래 묶이면 답답해해요. 주기적으로 환경에 변화를 주세요."},
  화개살:{ic:"🎨",t:"trait",h:"華蓋",d:"예술과 사색의 기운이에요. 혼자 깊이 몰입할 때 실력이 나와요.",u:"창작·연구·디자인·종교·철학처럼 깊이 파고드는 일에 잘 맞아요.",c:"외로움을 타기 쉬워요. 마음 맞는 사람 한두 명은 곁에 두세요."},
  괴강살:{ic:"⚔️",t:"trait",h:"魁罡",d:"우두머리의 강한 기운이에요. 판단이 빠르고 위기에 강해요.",u:"사람을 이끄는 자리, 결단이 필요한 일에서 진가가 나와요.",c:"고집이 세 보일 수 있어요. 가까운 사람에게는 한 번 더 부드럽게."},
  백호살:{ic:"🐯",t:"trait",h:"白虎",d:"힘이 넘치는 기운이에요. 한번 마음먹으면 밀어붙이는 추진력이 대단해요.",u:"운동·의료·기술처럼 에너지를 쏟는 일에서 크게 성장해요.",c:"서두르다 다치기 쉬워요. 운전·운동할 땐 안전 먼저."},
  양인살:{ic:"🗡️",t:"trait",h:"羊刃",d:"칼처럼 날카로운 의지와 승부욕이에요. 쉽게 포기하지 않아요.",u:"경쟁이 있는 일, 전문 기술을 갈고닦는 일에서 성과가 커요.",c:"욱하는 순간이 올 수 있어요. 화가 날 땐 열까지 세고 말하세요."},
  귀문관살:{ic:"🔮",t:"trait",h:"鬼門關",d:"예민한 직감과 영감의 기운이에요. 남들이 못 보는 것을 먼저 알아채요.",u:"상담·예술·기획처럼 감각과 직관을 쓰는 일에 잘 맞아요.",c:"생각이 많아 잠 못 드는 날이 있어요. 산책·일기로 머리를 비워 주세요."},
  현침살:{ic:"📌",t:"trait",h:"懸針",d:"바늘처럼 섬세하고 날카로운 기운이에요. 손재주와 분석력이 좋아요.",u:"의료·디자인·IT·글쓰기처럼 정밀함이 필요한 일에 잘 맞아요.",c:"말이 날카롭게 들릴 수 있어요. 지적보다 칭찬을 먼저."},
  원진살:{ic:"🌀",t:"care",h:"怨嗔",d:"가까운 사람과 이유 없이 엇갈리는 기운이에요. 좋아하면서도 서운함이 쌓이기 쉬워요.",u:"서운한 건 쌓아 두지 말고 그날그날 짧게 말로 풀면 오히려 사이가 깊어져요.",c:"오해가 생기면 문자보다 직접 말하는 게 좋아요."},
  고신살:{ic:"🌙",t:"trait",h:"孤神",d:"혼자만의 시간이 꼭 필요한 독립적인 기운이에요. 스스로 해내는 힘이 커요.",u:"혼자 집중하는 시간을 확보하면 능력이 커져요.",c:"관계에서는 먼저 표현해 주세요. 무심해 보일 수 있어요."},
  과숙살:{ic:"🌙",t:"trait",h:"寡宿",d:"혼자만의 시간이 꼭 필요한 독립적인 기운이에요. 스스로 해내는 힘이 커요.",u:"혼자 집중하는 시간을 확보하면 능력이 커져요.",c:"관계에서는 먼저 표현해 주세요. 무심해 보일 수 있어요."},
  공망:{ic:"☁️",t:"trait",h:"空亡",d:"그 자리의 기운이 비어 있는 것이에요. 욕심이 적고 정신적인 것에 끌려요.",u:"물질보다 의미를 좇는 일, 배움·봉사에서 만족이 커요.",c:"비어 있는 자리의 일은 기대를 조금 낮추면 마음이 편해요."}
};

const CHEONEUL=[[1,7],[0,8],[11,9],[11,9],[1,7],[0,8],[1,7],[6,2],[5,3],[5,3]];   // 일간별 천을귀인 지지
const MUNCHANG=[5,6,8,9,8,9,11,0,2,3];
const HONGYEOM=[6,6,2,7,4,4,10,9,0,8];
const YANGIN_B={0:3,2:6,4:6,6:9,8:0};   // 양간만
const GOEGANG=["6,4","6,10","8,4","8,10","4,10"];
const BAEKHO=["0,4","1,7","2,10","3,1","4,4","8,10","9,1"];
const GWIMUN=[[0,9],[1,6],[2,7],[3,8],[4,11],[5,10]];
const hwagae=b=>{ for(let i=0;i<4;i++) if(SAMHAP[i].includes(b)) return SAMHAP[i][2]; };
const GOSIN=b=>[[11,0,1],[2,3,4],[5,6,7],[8,9,10]].findIndex(g=>g.includes(b));

export function findSinsal(ch,gender){
  const P=[["년",ch.yearP],["월",ch.monthP],["일",ch.dayP],["시",ch.hourP]].filter(x=>x[1]);
  const ds=ch.dayP.s, found={};
  const add=(k,pos)=>{ (found[k]=found[k]||new Set()).add(pos); };
  const brAt=b=>P.filter(([,p])=>p.b===b).map(([k])=>k);
  // 년지·일지 기준 (도화·역마·화개)
  [["도화살",dohwa],["역마살",yeokma],["화개살",hwagae]].forEach(([k,f])=>[ch.yearP.b,ch.dayP.b].forEach(base=>brAt(f(base)).forEach(pos=>add(k,pos))));
  // 일간 기준
  CHEONEUL[ds].forEach(b=>brAt(b).forEach(pos=>add("천을귀인",pos)));
  brAt(MUNCHANG[ds]).forEach(pos=>add("문창귀인",pos));
  brAt(HONGYEOM[ds]).forEach(pos=>add("홍염살",pos));
  if(YANGIN_B[ds]!=null) brAt(YANGIN_B[ds]).forEach(pos=>add("양인살",pos));
  // 기둥 자체
  if(GOEGANG.includes(`${ch.dayP.s},${ch.dayP.b}`)) add("괴강살","일");
  P.forEach(([k,p])=>{ if(BAEKHO.includes(`${p.s},${p.b}`)) add("백호살",k); });
  // 지지끼리 (귀문관·원진)
  for(let i=0;i<P.length;i++) for(let j=i+1;j<P.length;j++){
    const a=P[i][1].b, b=P[j][1].b;
    if(GWIMUN.some(([x,y])=>(x===a&&y===b)||(x===b&&y===a))){ add("귀문관살",P[i][0]); add("귀문관살",P[j][0]); }
    if(isWonjin(a,b)){ add("원진살",P[i][0]); add("원진살",P[j][0]); }
  }
  // 현침 (甲·辛·卯·午·申이 두 개 이상)
  const needle=[]; P.forEach(([k,p])=>{ if([0,7].includes(p.s)) needle.push(k); if([3,6,8].includes(p.b)) needle.push(k); });
  if(needle.length>=2) needle.forEach(pos=>add("현침살",pos));
  // 고신(남)·과숙(여): 년지 무리 기준
  const gi=GOSIN(ch.yearP.b);
  if(gi>=0){ const t=gender==="F"?[10,1,4,7][gi]:[2,5,8,11][gi]; brAt(t).forEach(pos=>add(gender==="F"?"과숙살":"고신살",pos)); }
  // 공망 (일주 기준 비어 있는 두 지지)
  const g=mod(ch.dayP.b-ds,12), empty=[mod(g-2,12),mod(g-1,12)];
  P.forEach(([k,p])=>{ if(k!=="일"&&empty.includes(p.b)) add("공망",k); });
  const order=Object.keys(SINSAL_INFO);
  return Object.keys(found).sort((a,b)=>["good","charm","trait","care"].indexOf(SINSAL_INFO[a].t)-["good","charm","trait","care"].indexOf(SINSAL_INFO[b].t)||order.indexOf(a)-order.indexOf(b))
    .map(k=>({k,pos:["년","월","일","시"].filter(p=>found[k].has(p))}));
}

export function sinsalHTML(ch,gender,nm){
  const list=findSinsal(ch,gender);
  const card=({k,pos})=>{ const s=SINSAL_INFO[k], [tic,tn]=TAG[s.t];
    return `<div class="ss-card ss-${s.t}">
      <div class="ss-head"><span class="ss-ic">${s.ic}</span><div><b>${k}</b> <span class="hanja ss-h">${s.h}</span><span class="ss-pos">${pos.map(p=>`<i>${POS_KR[p]}</i>`).join("")}</span></div><span class="ss-tag">${tic} ${tn}</span></div>
      <p class="ss-d">${s.d}</p>
      <p class="ss-u"><b class="ss-l">👍 이렇게 쓰면 좋아요</b> ${s.u}</p>
      <p class="ss-c"><b class="ss-l">💡 살펴볼 점</b> ${s.c}</p></div>`; };
  const SHOW=4, first=list.slice(0,SHOW).map(card).join(""), rest=list.slice(SHOW);
  return `<section class="sinsal"><div class="wrap">
    <h2>🔮 나의 신살</h2>
    <p class="sec-desc">'살'은 무서운 말이 아니라 사주 여덟 글자에 숨은 <b>특별한 기운</b>이에요. ${nm}의 사주에서 ${list.length?`<b>${list.length}가지</b>를 찾았어요. 어느 기둥에 있는지도 함께 보여 드려요.`:"눈에 띄는 신살이 없어요. 한쪽으로 치우치지 않은 담백한 사주라는 뜻이에요."}</p>
    ${list.length?`<div class="ss-grid">${first}</div>`:""}
    ${rest.length?`<details class="more"><summary>🔮 나머지 ${rest.length}가지 (${rest.map(x=>x.k).join(" · ")}) <i>더 보기</i></summary><div class="more-in"><div class="ss-grid">${rest.map(card).join("")}</div></div></details>`:""}
  </div></section>`;
}

// ===== 💞 두 사람 사이의 신살 (2026-11-12 운영자 '궁합에도'): 궁합 결과 '케미' 아래 =====
// 귀인·도화·홍염은 방향이 있음(누가 누구에게), 원진·귀문은 띠(년지)·태어난 날(일지)끼리
const brs=ch=>[ch.yearP,ch.monthP,ch.dayP,ch.hourP].filter(Boolean).map(p=>p.b);
export function pairSinsal(ca,cb){
  const out=[], A=0, B=1, C=[ca,cb];
  [[A,B],[B,A]].forEach(([x,y])=>{
    const me=C[x], you=brs(C[y]);
    if(CHEONEUL[me.dayP.s].some(b=>you.includes(b))) out.push({k:"귀인",from:x,to:y});
    if([me.yearP.b,me.dayP.b].some(b=>you.includes(dohwa(b)))) out.push({k:"도화",from:x,to:y});
    if(you.includes(HONGYEOM[me.dayP.s])) out.push({k:"홍염",from:x,to:y});
  });
  if(isWonjin(ca.dayP.b,cb.dayP.b)) out.push({k:"원진",where:"태어난 날"});
  else if(isWonjin(ca.yearP.b,cb.yearP.b)) out.push({k:"원진",where:"띠"});
  const gm=(a,b)=>GWIMUN.some(([x,y])=>(x===a&&y===b)||(x===b&&y===a));
  if(gm(ca.dayP.b,cb.dayP.b)) out.push({k:"귀문",where:"태어난 날"});
  return out;
}
export function pairSinsalHTML(ca,cb,nA,nB,lover){
  const N=[nA,nB], raw=pairSinsal(ca,cb), list=[];
  raw.forEach(x=>{ if(x.from==null){ list.push(x); return; }
    if(list.some(y=>y.k===x.k&&y.both)) return;
    if(raw.some(y=>y.k===x.k&&y.from===x.to)) list.push({k:x.k,both:true}); else list.push(x); });   // 서로 같은 신살이면 한 장으로
  const T={
    귀인:x=>x.both?["🌟","good",`서로가 서로의 귀인이에요`,`어려울 때 서로 손을 내밀어 주는 드문 사이예요. 함께 일을 벌이면 한쪽이 막힐 때 다른 쪽이 길을 열어 줘요.`]:["🌟","good",`${N[x.to]}은 ${N[x.from]}의 귀인`,`${N[x.from]}에게 꼭 필요한 순간 도움을 주는 사람이에요. 막힐 때 ${N[x.to]}에게 먼저 털어놓으면 길이 보여요.`],
    도화:x=>x.both?["🌸","charm",`서로의 눈에 서로가 빛나요`,lover?`두 사람 모두 상대의 매력에 끌리는 사이예요. 처음 설렘이 오래 이어지는 조합이에요.`:`함께 있으면 서로 기분이 좋아지는 사이예요. 호감이 자연스럽게 쌓여요.`]:["🌸","charm",`${N[x.from]} 눈에 ${N[x.to]}은 유독 빛나요`,lover?`${N[x.from]}이 ${N[x.to]}의 매력에 끌리기 쉬운 사이예요. 설렘이 오래가는 조합이에요.`:`${N[x.from]}에게 ${N[x.to]}은 함께 있으면 기분 좋아지는 사람이에요. 호감이 자연스럽게 쌓여요.`],
    홍염:x=>x.both?["💋","charm",`서로의 분위기에 빠져드는 사이`,lover?`겉으로 티 나지 않아도 두 사람 모두 상대의 깊은 매력에 오래 끌려요.`:`서로의 분위기와 감성을 유독 좋아하는 사이예요.`]:["💋","charm",`${N[x.to]}의 은근한 분위기에 ${N[x.from]}이 빠져들어요`,lover?`겉으로 티 나지 않아도 ${N[x.from]}은 ${N[x.to]}의 깊은 매력에 오래 끌려요.`:`${N[x.from]}은 ${N[x.to]}의 분위기와 감성을 유독 좋아해요.`],
    원진:x=>["🌀","care",`${x.where}끼리 원진이에요`,`좋아하면서도 이유 없이 서운함이 쌓이기 쉬운 사이예요. 서운한 건 그날그날 짧게 말로 풀면 오히려 단단해져요.`],
    귀문:x=>["🔮","trait",`태어난 날끼리 귀문이에요`,`말 안 해도 서로의 기분을 귀신같이 알아채는 사이예요. 대신 예민한 날엔 쉽게 날이 서니 서로 쉬는 시간을 주세요.`]
  };
  const cards=list.map(x=>{ const [ic,t,h,d]=T[x.k](x), [tic,tn]=TAG[t];
    return `<div class="ss-card ss-${t}"><div class="ss-head"><span class="ss-ic">${ic}</span><div><b>${h}</b></div><span class="ss-tag">${tic} ${tn}</span></div><p class="ss-u" style="margin-top:2px">${d}</p></div>`; }).join("");
  return `<p class="sec-desc">한 사람의 신살이 상대 사주 글자와 만나 생기는 인연이에요. ${list.length?`두 사람 사이에서 <b>${list.length}가지</b>를 찾았어요.`:"두 사람 사이엔 눈에 띄는 신살이 없어요. 서로 부담 없이 편안한 담백한 관계라는 뜻이에요."}</p>${list.length?`<div class="ss-grid">${cards}</div>`:""}`;
}
