// ===== 용어 풀이: 결과 속 어려운 용어에 점선 밑줄 + 누르면(PC는 마우스 올리면) 말풍선, 맨 아래 용어 사전 =====
// re: 본문에서 찾을 패턴 (일상어와 겹치는 말은 앞뒤 조건으로 걸러냄)
const T=[
 // 기본
 ["사주","태어난 해·달·날·시를 각각 두 글자(천간+지지)로 나타낸 여덟 글자예요. 네 기둥이라 사주(四柱), 여덟 글자라 팔자(八字)라고도 해요.",/사주(?=\s|\(|의|를|에|가|는|예요|$)/],
 ["원국","태어날 때 정해진 사주 여덟 글자 그 자체예요. 대운이나 그해의 운과 구분해서 부르는 말이에요.",/원국/],
 ["일간","사주에서 '나 자신'을 뜻하는 글자예요. 태어난 날의 위 글자로, 나머지 글자와의 관계를 모두 이 글자 기준으로 따져요.",/일간/],
 ["일주","태어난 날의 두 글자(일간+일지)예요. 그 사람의 기본 성격과 배우자 자리를 볼 때 가장 중요하게 봐요.",/일주(?!일)/],
 ["천간","사주 각 기둥의 위 글자로, 갑·을·병·정·무·기·경·신·임·계 열 가지예요. 겉으로 드러나는 기운을 뜻해요.",/천간(?!합)/],
 ["지지","사주 각 기둥의 아래 글자로, 자·축·인·묘·진·사·오·미·신·유·술·해 열두 가지(띠와 같아요)예요. 속에 품은 기운과 환경을 뜻해요.",/지지(?=\(|의|는|가|를|\s글자)/],
 ["오행","세상의 기운을 나무(목)·불(화)·흙(토)·쇠(금)·물(수) 다섯 가지로 나눈 거예요. 서로 살려 주거나(생) 누르는(극) 관계로 균형을 봐요.",/오행/],
 ["절기","해의 위치로 1년을 24개로 나눈 기준이에요. 사주의 한 달은 양력 1일이 아니라 입춘·경칩 같은 절기에서 바뀌어요.",/절기/],
 ["진태양시","시계 시각이 아니라 태어난 곳에서 실제 해가 떠 있는 위치로 맞춘 시각이에요. 한국은 표준시보다 해가 30분쯤 늦어서 보정해요.",/진태양시/],
 ["대운","10년마다 바뀌는 인생의 큰 흐름이에요. 태어난 달을 기준으로 정해지고, 인생의 계절처럼 시기마다 다른 기운이 들어와요.",/대운/],
 ["월운","한 달 동안 들어오는 기운이에요. 절기를 기준으로 매달 4~8일경 바뀌어요.",/월운/],
 ["조후","사주의 계절적 온도와 습도의 균형이에요. 겨울생은 따뜻한 기운, 여름생은 시원한 기운이 필요하다는 식으로 봐요.",/조후/],
 // 강약
 ["신강","나를 돕는 기운이 강한 사주예요. 에너지와 주관이 뚜렷해서, 그 힘을 밖으로 쓰는 일이 잘 맞아요.",/신강/],
 ["신약","나를 돕는 기운이 약한 사주예요. 혼자 버티기보다 배움과 사람의 도움을 활용할 때 운이 열려요.",/신약/],
 ["중화","나를 돕는 기운과 내가 쓰는 기운이 비슷해 균형 잡힌 사주예요.",/중화/],
 ["용신","사주의 균형을 맞춰 주는, 나에게 가장 힘이 되는 기운이에요. 이 사이트에서는 '힘이 되는 기운'으로 풀어 써요.",/용신/],
 // 십신
 ["십신","일간(나)과 다른 글자의 관계를 열 가지로 나눈 거예요. 비견·겁재·식신·상관·편재·정재·편관·정관·편인·정인이 있어요.",/십신/],
 ["비견","나와 같은 기운이에요. 형제·친구·동료처럼 어깨를 나란히 하는 존재로, 자립심과 자존심을 뜻해요.",/비견/],
 ["겁재","나와 같은 오행이지만 음양이 다른 기운이에요. 경쟁자·라이벌처럼 승부욕을 주지만 재물이 나가기 쉬운 면도 있어요.",/겁재/],
 ["식신","내가 만들어 내는 기운 중 부드러운 쪽이에요. 재능·여유·먹을 복·표현을 뜻해요.",/식신/],
 ["상관","내가 만들어 내는 기운 중 날카로운 쪽이에요. 창의력과 말솜씨, 틀을 깨는 개성을 뜻해요.",/상관(?!없|이\s없)/],
 ["편재","내가 다스리는 기운 중 움직임이 큰 쪽이에요. 큰돈·사업·활동성, 남성에게는 연인을 뜻하기도 해요.",/편재/],
 ["정재","내가 다스리는 기운 중 안정된 쪽이에요. 성실하게 버는 돈·저축, 남성에게는 아내를 뜻하기도 해요.",/정재/],
 ["편관","나를 누르는 기운 중 강한 쪽이에요. 압박과 도전, 카리스마, 여성에게는 연인을 뜻하기도 해요.",/편관/],
 ["정관","나를 누르는 기운 중 바른 쪽이에요. 명예·질서·직장, 여성에게는 남편을 뜻하기도 해요.",/정관/],
 ["편인","나를 돕는 기운 중 독특한 쪽이에요. 직관·남다른 생각·전문 공부를 뜻해요.",/편인(?!데|가|이에요|이라|인|지만|것)/],
 ["정인","나를 돕는 기운 중 따뜻한 쪽이에요. 배움·문서·보살핌, 어머니 같은 존재를 뜻해요.",/정인/],
 ["비겁","비견과 겁재를 묶어 부르는 말이에요. 나와 같은 기운, 곧 자립심·경쟁·동료를 뜻해요.",/비겁/],
 ["식상","식신과 상관을 묶어 부르는 말이에요. 표현력·재능·아이디어를 뜻해요.",/식상(?!생재)/],
 ["재성","편재와 정재를 묶어 부르는 말이에요. 재물과 현실 감각, 남성에게는 연인·배우자를 뜻해요.",/재성/],
 ["관성","편관과 정관을 묶어 부르는 말이에요. 규율·책임·직장, 여성에게는 연인·배우자를 뜻해요.",/관성/],
 ["인성","편인과 정인을 묶어 부르는 말이에요. 배움·생각·도움을 받는 복을 뜻해요.",/인성(?!과다)/],
 // 관계
 ["합","두 글자가 서로 끌어당겨 하나로 묶이는 관계예요. 조화와 인연, 안정을 뜻해요.",/합\(合\)/],
 ["육합","지지 두 글자가 짝을 이뤄 끌어당기는 관계예요(자축·인해 등). 정이 깊고 잘 맞는 사이를 뜻해요.",/육합/],
 ["삼합","지지 세 글자가 모여 하나의 큰 기운을 이루는 관계예요(신자진·인오술 등). 손발이 잘 맞는 사이를 뜻해요.",/삼합/],
 ["반합","삼합 중 두 글자만 만난 관계예요. 같은 방향으로 힘을 모으기 좋아요.",/반합/],
 ["충","두 글자가 정반대 자리에서 부딪히는 관계예요. 변화·이동·갈등을 뜻하지만, 고인 것을 깨고 움직이게 하는 힘이기도 해요.",/충\(沖\)/],
 ["형","두 글자가 서로를 다그치고 고치려 드는 관계예요. 마찰이나 서류 실수를 조심하라는 뜻으로 봐요.",/형\(刑\)/],
 ["원진","서로 미워하고 서운해하기 쉬운 관계예요. 큰 문제보다 사소한 오해가 쌓이기 쉬워요.",/원진/],
 // 신살
 ["도화","사람을 끄는 매력과 인기의 기운이에요. 연애뿐 아니라 사람을 상대하는 일에 강점이 돼요.",/도화/],
 ["역마","이동과 변화의 기운이에요. 출장·여행·이사·해외와 인연이 많아요.",/역마/],
 ["화개","예술과 사색, 정신세계를 좋아하는 기운이에요. 혼자 깊이 생각하는 시간을 즐겨요.",/화개/],
 ["괴강","우두머리처럼 강하고 결단력 있는 기운이에요(경진·경술·임진·임술·무술 일주).",/괴강/],
 ["백호","힘과 추진력이 아주 강한 기운이에요. 몰입할 대상에 쏟으면 큰 성과로 돌아와요.",/백호/],
 ["양인","칼처럼 날카로운 의지와 승부욕의 기운이에요(병오·무오·임자 일주).",/(?<!태)양인/],
 // 사주 구조
 ["식상생재","재능(식상)이 재물(재성)로 이어지는 구조예요. 좋아하는 일이 수입이 되기 쉬워요.",/식상생재/],
 ["관인상생","직장·명예(관성)가 배움(인성)으로 이어지는 구조예요. 조직에서 차근차근 오르기 좋아요.",/관인상생/],
 ["살인상생","거친 도전(편관)이 배움(인성)으로 이어지는 구조예요. 시련을 실력으로 바꾸는 힘이 있어요.",/살인상생/],
 ["재다신약","재물은 많은데 나를 받치는 힘이 약한 구조예요. 실력과 체력을 먼저 키우면 재물이 내 것이 돼요.",/재다신약/],
 ["군겁쟁재","나와 같은 기운이 여럿 모여 재물을 두고 겨루는 구조예요. 동업·보증을 조심하면 사람 덕을 봐요.",/군겁쟁재/],
 ["관살혼잡","바른 질서(정관)와 거친 도전(편관)이 함께 있는 구조예요. 역할이 많아 바쁘지만 경험의 폭이 넓어요.",/관살혼잡/],
 ["상관견관","날카로운 표현(상관)이 질서(정관)와 마주한 구조예요. 비판 정신을 개선과 창작으로 풀면 좋아요.",/상관견관/],
 ["식신제살","여유와 재능(식신)이 압박(편관)을 다스리는 구조예요. 위기에 강해요.",/식신제살/],
 ["재생관","재물(재성)이 명예·직장(관성)을 받쳐 주는 구조예요. 실속이 신용과 지위로 이어져요.",/재생관/]
];
export const GLOSSARY=Object.fromEntries(T.map(([k,d])=>[k,d]));
// 용어 사전 페이지(/terms/주소.html) 연결
const SLUG={사주:"saju",원국:"wonguk",일간:"ilgan",일주:"ilju",천간:"cheongan",지지:"jiji",오행:"ohaeng",절기:"jeolgi",진태양시:"jintaeyangsi",대운:"daeun",월운:"wolun",조후:"johu",신강:"singang",신약:"sinyak",중화:"junghwa",용신:"yongsin",
  십신:"sipsin",비견:"bigyeon",겁재:"geopjae",식신:"siksin",상관:"sanggwan",편재:"pyeonjae",정재:"jeongjae",편관:"pyeongwan",정관:"jeonggwan",편인:"pyeonin",정인:"jeongin",비겁:"bigeop",식상:"siksang",재성:"jaeseong",관성:"gwanseong",인성:"inseong",
  합:"hap",육합:"yukhap",삼합:"samhap",반합:"banhap",충:"chung",형:"hyeong",원진:"wonjin",도화:"dohwasal",역마:"yeokmasal",화개:"hwagaesal",괴강:"goegangsal",백호:"baekhosal",양인:"yanginsal",
  식상생재:"siksangsaengjae",관인상생:"gwaninsangsaeng",살인상생:"salinsangsaeng",재다신약:"jaedasinyak",군겁쟁재:"gungeopjaengjae",관살혼잡:"gwansalhonjap",상관견관:"sanggwangyeongwan",식신제살:"siksinjesal",재생관:"jaesaenggwan"};
const termLink=k=>SLUG[k]?`<a class="tip-more" href="/terms/${SLUG[k]}.html">자세히 보기 →</a>`:"";

const SKIP="a,button,.term,.glyph,.hanja,table.heat,.rnav,.share-card,.share-end,.gh-pillars,.pillars,.du-row,script,style,h2,.who,.glossary";

// root 안의 각 section에서 용어마다 처음 한 번만 밑줄을 긋고, 쓰인 용어 목록을 돌려줌
export function markTerms(root){
  const used=new Set();
  root.querySelectorAll(":scope > section").forEach(sec=>{
    const done=new Set();
    const walker=document.createTreeWalker(sec,NodeFilter.SHOW_TEXT,{acceptNode:n=>
      !n.nodeValue.trim()||n.parentElement.closest(SKIP)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
    const nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node=>{
      let text=node.nodeValue, frag=null, last=0, cursor=0;
      // 이 텍스트 안에서 아직 안 쓴 용어 중 가장 앞에 나오는 것부터 차례로 감싼다
      for(;;){
        let best=null;
        for(const [k,,re] of T){
          if(done.has(k)) continue;
          const m=re.exec(text.slice(cursor));
          if(m&&(!best||m.index<best.i||(m.index===best.i&&m[0].length>best.len))) best={k,i:m.index,len:m[0].length};
        }
        if(!best) break;
        const at=cursor+best.i;
        frag=frag||document.createDocumentFragment();
        frag.appendChild(document.createTextNode(text.slice(last,at)));
        const b=document.createElement("button");
        b.type="button"; b.className="term"; b.dataset.term=best.k; b.textContent=text.slice(at,at+best.len);
        b.setAttribute("aria-label",`${best.k} 뜻 보기`);
        frag.appendChild(b);
        last=cursor=at+best.len; done.add(best.k); used.add(best.k);
      }
      if(frag){ frag.appendChild(document.createTextNode(text.slice(last))); node.parentNode.replaceChild(frag,node); }
    });
  });
  return [...used];
}

// 결과 맨 아래 용어 사전
export function glossarySection(terms){
  const list=terms.slice().sort((a,b)=>a.localeCompare(b,"ko"));
  return `<section class="glossary" id="glossary"><div class="wrap">
    <h2>용어 사전</h2>
    <p class="sec-desc">풀이에 나온 어려운 말을 가나다순으로 모았어요. 본문에서 점선 밑줄이 그어진 말을 누르면 바로 뜻을 볼 수 있어요. 용어 이름을 누르면 자세한 풀이 페이지로 가요. <a href="/terms/">사주 용어 사전 전체 보기</a></p>
    <dl class="gl-list">${list.map(k=>`<div><dt>${SLUG[k]?`<a href="/terms/${SLUG[k]}.html">${k}</a>`:k}</dt><dd>${GLOSSARY[k]}</dd></div>`).join("")}</dl>
  </div></section>`;
}

// 말풍선: 누르면 열고 닫기, PC는 마우스를 올려도 열림
let tip=null, openFor=null;
export function initTermTips(){
  if(tip) return;
  tip=document.createElement("div");
  tip.className="term-tip"; tip.setAttribute("role","tooltip"); tip.id="termTip"; tip.hidden=true;
  document.body.appendChild(tip);
  const show=btn=>{
    const k=btn.dataset.term;
    tip.innerHTML=`<b>${k}</b><span>${GLOSSARY[k]||""}</span>${termLink(k)}`;
    tip.hidden=false; openFor=btn; btn.setAttribute("aria-describedby","termTip");
    const r=btn.getBoundingClientRect(), w=Math.min(300,innerWidth-24);
    tip.style.width=w+"px";
    let left=r.left+r.width/2-w/2; left=Math.max(12,Math.min(left,innerWidth-w-12));
    const below=r.bottom+10+tip.offsetHeight<innerHeight;
    tip.style.left=left+"px";
    tip.style.top=(below?r.bottom+8:r.top-tip.offsetHeight-8)+"px";
    tip.classList.toggle("up",!below);
  };
  const hide=()=>{ tip.hidden=true; openFor?.removeAttribute("aria-describedby"); openFor=null; };
  document.addEventListener("click",e=>{
    const b=e.target.closest(".term");
    if(b){ e.preventDefault(); if(openFor!==b) show(b); return; } // 누르면 항상 열림 (마우스 올려 이미 열렸으면 그대로)
    if(!e.target.closest(".term-tip")) hide();
  });
  if(matchMedia("(hover:hover)").matches){
    document.addEventListener("mouseover",e=>{ const b=e.target.closest(".term"); if(b&&openFor!==b) show(b); });
    document.addEventListener("mouseout",e=>{ const b=e.target.closest(".term"); if(b&&!b.contains(e.relatedTarget)&&!tip.contains(e.relatedTarget)) hide(); });
    tip.addEventListener("mouseleave",e=>{ if(!openFor?.contains(e.relatedTarget)) hide(); });
  }
  document.addEventListener("keydown",e=>{ if(e.key==="Escape") hide(); });
  addEventListener("scroll",hide,{passive:true});
}
