// ===== 오늘의 내 운세: 띠가 아니라 '내 사주'와 오늘 일진을 맞춰 봄 (보는 날마다 바뀜) =====
// 점수 = 기본 3 + 오늘 글자의 오행이 나에게 필요한 기운인지 + 오늘 일지와 내 일지(배우자 자리)의 관계
import {computeChart, tenGod, STEMS, BRANCHES, STEM_KR, BR_KR, STEM_EL, BR_EL, CHUNG, isHap, isWonjin, isHyung, banhap, GOD_GROUP} from "./engine.js";
import {EL_LUCK} from "./texts.js";
import {luckTip} from "./coupang.js";

// 오늘 천간이 나(일간)에게 어떤 십신인지에 따른 하루 (두 가지 중 날짜로 고름)
const GOD_DAY={
  비견:["나와 같은 기운이 들어와 자신감이 붙는 날이에요. 혼자 하던 일을 동료와 나누면 더 빨라져요.","내 생각대로 밀고 나가기 좋은 날이에요. 다만 고집은 한 번 내려놓으면 더 좋아요."],
  겁재:["경쟁심이 생기고 지갑이 쉽게 열리는 날이에요. 충동구매와 돈 빌려주기는 오늘만큼은 참아 보세요.","승부욕이 실력이 되는 날이에요. 이기는 것보다 사람을 잃지 않는 쪽을 택하세요."],
  식신:["마음이 넉넉해지고 맛있는 게 당기는 날이에요. 좋아하는 일에 시간을 쓰면 운이 따라와요.","손재주와 아이디어가 술술 나오는 날이에요. 미뤄 둔 취미를 꺼내 보세요."],
  상관:["말과 표현이 날카로워지는 날이에요. 발표나 글쓰기는 잘 되지만 윗사람 앞에서는 한 번 더 다듬어 말하세요.","틀을 깨는 아이디어가 떠오르는 날이에요. 메모해 두면 나중에 큰 쓸모가 있어요."],
  편재:["바깥 활동에서 기회가 보이는 날이에요. 사람을 만나고 발로 뛸수록 좋은 일이 생겨요.","뜻밖의 수입이나 제안이 스쳐 가는 날이에요. 다만 큰 결정은 하루 더 생각해 보세요."],
  정재:["실속을 챙기기 좋은 날이에요. 정산, 가계부, 장보기처럼 꼼꼼한 일이 이득이 돼요.","성실하게 한 만큼 돌아오는 날이에요. 약속한 돈이나 일을 깔끔하게 마무리해 보세요."],
  편관:["해야 할 일이 몰려 부담이 커지는 날이에요. 우선순위를 정하고 몸을 무리하지 마세요.","갑작스러운 요청이 생기기 쉬운 날이에요. 침착하게 하나씩 처리하면 오히려 인정받아요."],
  정관:["반듯하게 해낸 일이 인정받는 날이에요. 마감과 약속을 지키는 모습이 신뢰가 돼요.","윗사람과의 관계가 부드러워지는 날이에요. 중요한 보고나 면접에 좋아요."],
  편인:["생각이 깊어지고 직감이 예민한 날이에요. 혼자 정리하는 시간이 답을 줘요.","새로운 공부나 정보에 끌리는 날이에요. 다만 걱정은 적어 두고 내려놓으세요."],
  정인:["도움 주는 사람이 곁에 있는 날이에요. 고민을 털어놓으면 뜻밖의 해결책을 얻어요.","문서와 계약, 공부에 좋은 기운이 있는 날이에요. 미뤄 둔 서류를 처리해 보세요."]
};
// 오늘 일지와 내 일지의 관계
const BR_DAY={
  hap:"오늘 기운이 내 일지와 합을 이뤄 사람과의 일이 부드럽게 풀려요. 연락을 먼저 해 보세요.",
  samhap:"오늘 기운이 내 일지와 한 무리를 이뤄 함께하는 일에 힘이 실려요.",
  chung:"오늘 기운이 내 일지와 부딪혀 계획이 바뀌거나 이동이 생기기 쉬워요. 운전과 말은 천천히 하세요.",
  wonjin:"괜히 마음이 예민해지기 쉬운 날이에요. 서운한 일은 오늘 바로 따지기보다 하루 묵혀 두세요.",
  hyung:"자잘한 마찰이 생길 수 있는 날이에요. 서류와 약속 시간을 한 번 더 확인하세요.",
  none:""
};
const pick=(arr,d)=>arr[(d.getDate()+d.getMonth())%arr.length];
const clamp=v=>Math.max(1,Math.min(5,Math.round(v*2)/2));   // 0.5점 단위

export function myDay(ch,an,gender,date=new Date()){
  const k=new Date(date.getTime()+(9*60+date.getTimezoneOffset())*60000);   // 한국 날짜 기준
  const t=computeChart({y:k.getFullYear(),m:k.getMonth()+1,d:k.getDate(),hh:12,mi:0,unknownTime:true,lon:126.98,gender:"M",useDst:null});
  const dp=t.dayP, ds=ch.dayP.s, db=ch.dayP.b;
  const god=tenGod(ds,dp.s), grp=GOD_GROUP[god];
  const rel=CHUNG(dp.b,db)?"chung":isHap(dp.b,db)?"hap":banhap(dp.b,db)?"samhap":isWonjin(dp.b,db)?"wonjin":isHyung(dp.b,db)?"hyung":"none";
  const good=an.helpful||[], se=STEM_EL[dp.s], be=BR_EL[dp.b];
  let base=3+(good.includes(se)?0.5:-0.2)+(good.includes(be)?0.6:-0.2)+{hap:0.8,samhap:0.5,chung:-1,wonjin:-0.5,hyung:-0.4,none:0}[rel];
  const lover=(gender==="M"&&grp==="재성")||(gender==="F"&&grp==="관성");
  const love=clamp(base+(lover||rel==="hap"?0.8:0)+(grp==="식상"?0.4:0)+(rel==="wonjin"?-0.5:0));
  const money=clamp(base+(grp==="재성"?0.8:0)+(god==="식신"?0.4:0)+(god==="겁재"?-0.7:0));
  const health=clamp(base+(rel==="chung"||god==="편관"?-0.8:0.2));
  // 총운은 기본 흐름과 세 항목의 평균 — 세 항목의 최저~최고 사이로 맞춤
  const total=Math.max(Math.min(love,money,health),Math.min(Math.max(love,money,health),clamp((base+love+money+health)/4)));
  const luck=EL_LUCK[good[0]]||EL_LUCK[se];
  return {date:k, gz:`${STEM_KR[dp.s]}${BR_KR[dp.b]}`, gzh:`${STEMS[dp.s]}${BRANCHES[dp.b]}`, god, total, love, money, health,
    text:[pick(GOD_DAY[god],k),BR_DAY[rel]].filter(Boolean).join(" "), luckEl:EL_LUCK[good[0]]?good[0]:se, color:luck.color.split("·")[0], num:luck.num.split(",")[k.getDate()%2].trim()};
}

const stars=n=>`<span class="dots${n>=4?" hi":""}" aria-label="5점 만점에 ${n}점">${[1,2,3,4,5].map(i=>`<i class="${i<=n?"on":i-0.5===n?"half":""}"></i>`).join("")}<em class="dots-n">${n}/5</em></span>`;
export function myDayHTML(ch,an,gender,nm){
  const r=myDay(ch,an,gender), W="일월화수목금토";
  return `<section class="myday" id="myday"><div class="wrap">
    <h2>오늘의 내 운세</h2>
    <p class="sec-desc">${r.date.getMonth()+1}월 ${r.date.getDate()}일 ${W[r.date.getDay()]}요일 · 오늘은 <b>${r.gz}(${r.gzh})일</b>이에요. 띠가 아니라 ${nm}의 사주 여덟 글자와 오늘 일진을 맞춰 봤어요.</p>
    <div class="md-card">
      <div class="md-total">총운 ${stars(r.total)}</div>
      <p>${r.text}</p>
      <dl class="md-sub"><div><dt>연애</dt><dd>${stars(r.love)}</dd></div><div><dt>금전</dt><dd>${stars(r.money)}</dd></div><div><dt>건강</dt><dd>${stars(r.health)}</dd></div><div><dt>행운</dt><dd>${r.color} · ${r.num}</dd></div></dl>
    </div>
    ${luckTip(r.luckEl,`오늘 나에게 필요한 기운`,r.total*7+r.love*3+r.money)}
    <p class="small">📌 이 결과 화면을 <b>즐겨찾기</b>하거나 <b>홈 화면에 추가</b>해 두면, 열 때마다 그날의 내 운세로 바뀌어요.</p>
  </div></section>`;
}
