<!-- 내팔내본: 카드뉴스 넘겨 보기 (2026-11-14, PC는 ‹ › 화살표·휴대폰은 손가락으로 밀기. 카드에 이미 'n/N'이 찍혀 있어 따로 세지 않음). 티스토리 스킨 편집 → html 편집 → HTML 탭의 </body> 바로 앞에 붙임 -->
<script>
(function(){
  function wire(box){
    if(box.dataset.npw) return; box.dataset.npw="1";
    var items=box.querySelectorAll(".np-sl"); if(items.length<2) return;
    var wrap=document.createElement("div"); wrap.className="np-slide-wrap";
    box.parentNode.insertBefore(wrap,box); wrap.appendChild(box);
    var prev=document.createElement("button"); prev.type="button"; prev.className="np-slide-btn prev"; prev.setAttribute("aria-label","이전 카드"); prev.textContent="‹";
    var next=document.createElement("button"); next.type="button"; next.className="np-slide-btn next"; next.setAttribute("aria-label","다음 카드"); next.textContent="›";
    wrap.appendChild(prev); wrap.appendChild(next);
    function step(){ return items[0].getBoundingClientRect().width+10; }
    function upd(){ prev.disabled=box.scrollLeft<4; next.disabled=box.scrollLeft+box.clientWidth>=box.scrollWidth-4; }
    prev.onclick=function(){ box.scrollBy({left:-step(),behavior:"smooth"}); };
    next.onclick=function(){ box.scrollBy({left:step(),behavior:"smooth"}); };
    box.addEventListener("scroll",upd,{passive:true}); window.addEventListener("resize",upd); upd();
  }
  function run(){ var b=document.querySelectorAll(".np-slide"); for(var i=0;i<b.length;i++) wire(b[i]); }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",run); else run();
})();
</script>
