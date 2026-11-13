// 어두운 화면 자동 점검: 페이지마다 ① 글자와 바탕 대비가 낮은 곳 ② 어두운 화면에 튀는 밝은 상자 를 찾아 클래스별로 모음
// 사용: node darkscan.js [system|dark]  → navmock/darkscan.json + 페이지별 전체 화면 dkp_*.png
const {chromium,devices}=require('playwright');
const fs=require('fs');
const S='/tmp/claude-0/-home-user/9cd17ad7-6c2b-514c-adc1-d9f21fdc9fc1/scratchpad/navmock/';
const F="@font-face{font-family:'Pretendard Variable';src:url(/tools/fonts/Pretendard-Regular.ttf);font-weight:400}@font-face{font-family:'Pretendard Variable';src:url(/tools/fonts/Pretendard-Bold.ttf);font-weight:600 900}body{font-family:'Pretendard Variable',sans-serif}";
const b64=s=>Buffer.from(s).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const P=a=>b64(JSON.stringify(a));
const theme=process.argv[2]||'system';
const base='http://localhost:5175/';
const PAGES=[
 ['saju_result','index.html?adm=1',async p=>{await p.fill('[data-f=name]','하늘');await p.click('.f-pair .seg label:nth-child(2)');await p.fill('[data-f=y]','19960726');await p.selectOption('[data-f=hh]','11');await p.click('#go');await p.waitForTimeout(9000);
   await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));}],
 ['saju_input','index.html?adm=1',null],
 ['gunghap_result','gunghap.html#a='+P(["하늘","M","s","","1996","7","26","11","126.98"])+'&b='+P(["바다","F","s","","1998","3","14","","126.98"])+'&r=lover&adm=1',async p=>{await p.waitForTimeout(7000);await p.evaluate(()=>{document.querySelectorAll('details').forEach(d=>d.open=true);document.querySelector('.gh-pct-btn')?.click();});}],
 ['gunghap_input','gunghap.html',null],
 ['group_result','group.html#g='+b64(JSON.stringify(["우리 동아리",[["하늘","F","s",1996,7,26],["바다","M","s",1998,3,14],["별","F","s",1997,11,2],["구름","M","s",1995,5,20]]]))+'&adm=1',async p=>{await p.waitForTimeout(6000);}],
 ['newyear_result','newyear.html?adm=1',async p=>{await p.fill('[data-f=name]','하늘');await p.click('.f-pair .seg label:nth-child(2)');await p.fill('[data-f=y]','19960726');await p.click('#go');await p.waitForTimeout(9000);}],
 ['mbti_result','mbti.html#m='+b64(JSON.stringify(["하늘",1996,7,26,"s",0,"ENFP","F"])),async p=>{await p.waitForTimeout(5000);}],
 ['tarot','tarot.html?adm=1',async p=>{await p.click('input[name=topic][value=love]',{force:true});await p.fill('#tname','하늘');await p.fill('#ty','19960726');await p.click('#tgo');await p.waitForTimeout(2500);
   for(let k=0;k<3;k++){await p.evaluate(k=>document.querySelectorAll('.tc-back')[k*5]?.click(),k);await p.waitForTimeout(700);} await p.waitForTimeout(3000);}],
 ['character','character.html',null],['today','today/',null],['ny2027','2027/',null],['ny_born','2027/1996.html',null],['samjae','2027/samjae.html',null],['rank','2027/rank.html',null],['tojeong','2027/tojeong.html',null],
 ['ilju_index','ilju/',null],['ilju_page','ilju/gapja.html',null],['ddi_index','gunghap-ddi/',null],['ddi_page','gunghap-ddi/dog-pig.html',null],
 ['terms_index','terms/',null],['terms_page','terms/bigeop.html',null],['blog_index','blog/',null],['blog_post','blog/2026-10-10-tip.html',null],['guide','guide.html',null],['privacy','privacy.html',null],
];
const only=process.argv[3];
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1,colorScheme:'dark'});
await ctx.route('**/*supabase.co/**',r=>r.abort());
await ctx.addInitScript(t=>{try{localStorage.setItem('theme',t)}catch(e){}},theme);
const out={};
for(const [name,url,act] of PAGES){
  if(only&&!only.split(',').includes(name)) continue;
  const p=await ctx.newPage(); p.on('pageerror',e=>console.log('ERR',name,e.message));
  try{
    await p.goto(base+url,{waitUntil:'load'}); await p.addStyleTag({content:F}); await p.waitForTimeout(800);
    if(act) await act(p);
    await p.addStyleTag({content:'.go-float{display:none!important}'});
    const res=await p.evaluate(()=>{
      const lum=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const v=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);const a=v.length>3?v[3]:1;
        const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return {L:.2126*f(v[0])+.7152*f(v[1])+.0722*f(v[2]),a};};
      const firstColor=s=>{const m=s.match(/rgba?\([^)]+\)/);return m?m[0]:null;};
      const bgOf=el=>{for(let e=el;e;e=e.parentElement){const cs=getComputedStyle(e);
          const bc=lum(cs.backgroundColor); if(bc&&bc.a>.5) return {L:bc.L,el:e};
          if(cs.backgroundImage&&cs.backgroundImage!=='none'&&cs.backgroundImage.includes('gradient')){const c=firstColor(cs.backgroundImage);const l=c&&lum(c);if(l&&l.a>.5) return {L:l.L,el:e};}}
        return {L:0.01,el:document.body};};
      const sig=e=>e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/).slice(0,3).join('.'):'');
      const path=e=>{const a=[];for(let x=e;x&&x!==document.body&&a.length<3;x=x.parentElement)a.unshift(sig(x));return a.join(' > ');};
      const low={}, bright={};
      document.querySelectorAll('body *').forEach(el=>{
        const r=el.getBoundingClientRect(); if(r.width<2||r.height<2) return;
        const cs=getComputedStyle(el); if(cs.visibility==='hidden'||cs.display==='none'||+cs.opacity===0) return;
        if(el.closest('.story-card,svg,.loading,script,style,.go-float')) return;
        // ① 글자 대비
        const own=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>0);
        if(own){ const fg=lum(cs.color); const bg=bgOf(el); if(fg){ const hi=Math.max(fg.L,bg.L),lo=Math.min(fg.L,bg.L), cr=(hi+.05)/(lo+.05);
            if(cr<2.6){ const k=path(el); (low[k]=low[k]||{n:0,cr:+cr.toFixed(2),t:el.textContent.trim().slice(0,30),bg:sig(bg.el)}).n++; } } }
        // ② 밝은 상자
        if(r.width*r.height>1500){ const bc=lum(cs.backgroundColor); let L=bc&&bc.a>.5?bc.L:null;
          if(L===null&&cs.backgroundImage.includes('gradient')){const c=firstColor(cs.backgroundImage);const l=c&&lum(c);if(l&&l.a>.5)L=l.L;}
          if(L!==null&&L>.6){ const k=path(el); (bright[k]=bright[k]||{n:0,L:+L.toFixed(2),w:Math.round(r.width),h:Math.round(r.height),t:el.textContent.trim().slice(0,30)}).n++; } }
      });
      return {low,bright};
    });
    out[name]=res;
    await p.screenshot({path:S+'dkp_'+name+'.png',fullPage:true});
    console.log(name,'low',Object.keys(res.low).length,'bright',Object.keys(res.bright).length);
  }catch(e){console.log('FAIL',name,e.message.split('\n')[0]);}
  await p.close();
}
fs.writeFileSync(S+'darkscan.json',JSON.stringify(out,null,1));
await b.close();})();
