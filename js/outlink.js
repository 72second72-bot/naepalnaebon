// 쿠팡 파트너스 링크를 인앱 브라우저(카톡·인스타·페이스북·네이버 등)에서 누르면 바깥 브라우저나 쿠팡 앱으로 넘김 (2026-10-13)
// 링크 주소(link.coupang.com/a/…)는 그대로 써서 수수료 추적이 끊기지 않게 함. 일반 브라우저는 손대지 않음(쿠팡이 알아서 앱으로 넘김)
// 광고 클릭 세기 (2026-10-16): 방문 기록(kind=visit, new_today=false)에 page='ad·자리·물건'으로 남김 → 관리자 '광고' 탭
// 방문자 수·유입 통계는 하루 첫 방문만 세서 여기 영향 없음. 관리자 기기·관리자 '결과 보기' 화면은 세지 않음
var AD_PLACE={"":"사주","index":"사주","gunghap":"궁합","tarot":"타로","today":"오늘의 운세","2027":"신년운세","ilju":"일주 풀이","gunghap-ddi":"띠 궁합","terms":"용어 사전"};
function adLog(a){
  try{
    if(localStorage.getItem("naepal_admin_dev")==="1"||/(^|[#&])adm=1(&|$)/.test(location.hash)) return;
    var seg=location.pathname.split("/").filter(Boolean), dir=seg.length>1?seg[0]:(seg[0]||"").replace(/\.html$/,"");
    var place=AD_PLACE[dir]||(/^\d{4}$/.test(dir)?"신년운세":"")||dir||"기타";
    if((dir===""||dir==="index"||dir==="gunghap")&&a.closest("#result,#gh,.result,[data-result]")) place+=" 결과";
    var sm=a.querySelector(".ls-tx small"), item=(sm?sm.textContent:a.textContent).replace(/[^\uAC00-\uD7A3a-zA-Z0-9 ]/g,"").trim().slice(0,12)||"?";
    var UA=navigator.userAgent, dev=matchMedia("(pointer:coarse)").matches||/Mobi|Android/i.test(UA)?"mobile":"pc";
    fetch("https://novxbimaerfjszsxejlt.supabase.co/rest/v1/rpc/log_event",{method:"POST",keepalive:true,
      headers:{"Content-Type":"application/json","apikey":"sb_publishable_p82EsZl6VDU7vrWJe6o97g_GET-soPr","Content-Profile":"saju","Accept-Profile":"saju"},
      body:JSON.stringify({p:{kind:"visit",page:("ad·"+place+"·"+item).slice(0,30),new_today:false,device:dev}})}).catch(function(){});
  }catch(e){}
}
document.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest('a[href^="https://link.coupang.com/"]'); if(!a) return;
  adLog(a);
  var ua=navigator.userAgent, url=a.href, kakao=/KAKAOTALK/i.test(ua);
  var inapp=kakao||/Instagram|FBAN|FBAV|FB_IAB|Threads|NAVER\(inapp|Line\/|DaumApps|everytimeApp|BAND\//i.test(ua);
  if(!inapp) return;
  e.preventDefault();
  if(kakao){ location.href="kakaotalk://web/openExternal?url="+encodeURIComponent(url); return; }
  if(/Android/i.test(ua)){ location.href="intent://"+url.replace(/^https:\/\//,"")+"#Intent;scheme=https;S.browser_fallback_url="+encodeURIComponent(url)+";end"; return; }
  location.href=url;   // 아이폰 인스타 등은 바깥으로 넘기는 방법이 없어 같은 창에서 엶
},true);
