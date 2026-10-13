// 쿠팡 파트너스 링크를 인앱 브라우저(카톡·인스타·페이스북·네이버 등)에서 누르면 바깥 브라우저나 쿠팡 앱으로 넘김 (2026-10-13)
// 링크 주소(link.coupang.com/a/…)는 그대로 써서 수수료 추적이 끊기지 않게 함. 일반 브라우저는 손대지 않음(쿠팡이 알아서 앱으로 넘김)
document.addEventListener("click",function(e){
  var a=e.target.closest&&e.target.closest('a[href^="https://link.coupang.com/"]'); if(!a) return;
  var ua=navigator.userAgent, url=a.href, kakao=/KAKAOTALK/i.test(ua);
  var inapp=kakao||/Instagram|FBAN|FBAV|FB_IAB|Threads|NAVER\(inapp|Line\/|DaumApps|everytimeApp|BAND\//i.test(ua);
  if(!inapp) return;
  e.preventDefault();
  if(kakao){ location.href="kakaotalk://web/openExternal?url="+encodeURIComponent(url); return; }
  if(/Android/i.test(ua)){ location.href="intent://"+url.replace(/^https:\/\//,"")+"#Intent;scheme=https;S.browser_fallback_url="+encodeURIComponent(url)+";end"; return; }
  location.href=url;   // 아이폰 인스타 등은 바깥으로 넘기는 방법이 없어 같은 창에서 엶
},true);
