// ===== 카카오톡 공유 =====
// 카카오 개발자 사이트(developers.kakao.com)에서 받은 'JavaScript 키'를 아래에 넣으면 공유 카드에 카카오톡 버튼이 생긴다.
// 이 키는 공개용이라 코드에 있어도 괜찮지만, 카카오 설정에서 사이트 도메인(https://naepalnaebon.vercel.app)을 꼭 등록해야 동작한다.
export const KAKAO_JS_KEY="";

let ready=null;
export const kakaoOn=()=>!!KAKAO_JS_KEY;
function load(){
  if(ready) return ready;
  ready=new Promise((res,rej)=>{
    const s=document.createElement("script");
    s.src="https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js"; s.crossOrigin="anonymous";
    s.onload=()=>{ try{ if(!window.Kakao.isInitialized()) window.Kakao.init(KAKAO_JS_KEY); res(window.Kakao); }catch(e){ rej(e); } };
    s.onerror=rej; document.head.appendChild(s);
  });
  return ready;
}
// 미리보기 카드 형태로 보내기: 제목·설명·이미지·버튼
export async function kakaoShare({title,desc,image,url,button="결과 보기"}){
  const K=await load();
  K.Share.sendDefault({
    objectType:"feed",
    content:{title,description:desc,imageUrl:image,link:{mobileWebUrl:url,webUrl:url}},
    buttons:[{title:button,link:{mobileWebUrl:url,webUrl:url}}]
  });
}
