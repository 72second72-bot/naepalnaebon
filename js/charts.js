// ===== 그래프 부품: 육각형(레이더), 꺾은선, 반원 게이지 (모두 SVG, 색은 CSS 변수) =====

// 육각형 레이더: axes=[{k:"이름", v:1~5}]
let _rid=0;
export function radarSVG(axes,label="그래프"){
  // 2026-11-12 디자인 보완: 칸을 번갈아 연하게 칠하고, 채움·선은 그라데이션, 4점 이상 점은 빛나게
  // 2026-11-14: 축 이름·숫자가 viewBox(0~240) 밖이라 아이폰 사파리에서 잘림(overflow:visible을 안 지킴) → viewBox를 글자까지 넓힘
  const N=axes.length, R=90, C=120, id="rd"+(++_rid), pt=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/N; return [C+Math.cos(a)*R*v/5, C+Math.sin(a)*R*v/5];};
  const ring=v=>axes.map((_,i)=>pt(i,v).join(",")).join(" ");
  const poly=axes.map((a,i)=>pt(i,a.v).join(",")).join(" ");
  const labels=axes.map((a,i)=>{const [x,y]=pt(i,6.4); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" class="rd-l">${a.k} <tspan class="rd-v">${a.v}</tspan></text>`;}).join("");
  return `<svg viewBox="-24 -10 288 260" class="radar" role="img" aria-label="${label}: ${axes.map(a=>a.k+" "+a.v+"점").join(", ")}"><defs>
    <linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0566A" stop-opacity=".45"/><stop offset="1" stop-color="#C2185B" stop-opacity=".3"/></linearGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0566A"/><stop offset="1" stop-color="#C2185B"/></linearGradient></defs>
    ${[5,4,3,2,1].map(v=>`<polygon points="${ring(v)}" class="rd-grid${v%2?" odd":""}"/>`).join("")}
    ${axes.map((_,i)=>{const [x,y]=pt(i,5); return `<line x1="${C}" y1="${C}" x2="${x}" y2="${y}" class="rd-axis"/>`;}).join("")}
    <polygon points="${poly}" fill="url(#${id}f)" stroke="url(#${id}s)" class="rd-fill2"/>
    ${axes.map((a,i)=>{const [x,y]=pt(i,a.v); return `${a.v>=4?`<circle cx="${x}" cy="${y}" r="8" class="rd-glow"/>`:""}<circle cx="${x}" cy="${y}" r="${a.v>=4?4.5:3.5}" class="rd-dot${a.v>=4?" hi":""}"><title>${a.k} ${a.v}점</title></circle>`;}).join("")}
    ${labels}</svg>`;
}

// 꺾은선(부드러운 곡선 + 아래 면): pts=[{x:나이, v:1~5, label}], nowX=현재 나이
let _lid=0;
export function lineSVG(pts,nowX,label="흐름 그래프"){
  if(pts.length<2) return "";
  const W=420, H=220, L=34, Rp=14, T=28, B=30, id="ln"+(++_lid); // 휴대폰에서도 글자가 읽히는 크기
  const xs=pts.map(p=>p.x), x0=Math.min(...xs), x1=Math.max(...xs);
  const X=x=>L+(x-x0)/(x1-x0||1)*(W-L-Rp), Y=v=>T+(5-v)/4*(H-T-B);
  const P=pts.map(p=>[X(p.x),Y(p.v)]);
  // 카디널 스플라인으로 부드럽게
  let d=`M${P[0][0]},${P[0][1]}`;
  for(let i=0;i<P.length-1;i++){
    const p0=P[i-1]||P[i], p1=P[i], p2=P[i+1], p3=P[i+2]||p2, t=0.18;
    d+=` C${p1[0]+(p2[0]-p0[0])*t},${p1[1]+(p2[1]-p0[1])*t} ${p2[0]-(p3[0]-p1[0])*t},${p2[1]-(p3[1]-p1[1])*t} ${p2[0]},${p2[1]}`;
  }
  const area=`${d} L${P.at(-1)[0]},${H-B} L${P[0][0]},${H-B} Z`;
  // 2026-11-12 디자인 보완: 그라데이션 선·채움, 좋음/보통/쉼 눈금, '지금' 알약, 4점 이상 빛나는 점
  const YL={5:"좋음",3:"보통",1:"쉼"};
  const grid=[1,2,3,4,5].map(v=>`<line x1="${L}" x2="${W-Rp}" y1="${Y(v)}" y2="${Y(v)}" class="ln-grid${v===3?" mid":""}"/>${YL[v]?`<text x="${L-6}" y="${Y(v)}" class="ln-y" text-anchor="end" dominant-baseline="middle">${YL[v]}</text>`:""}`).join("");
  const nx=nowX!=null&&nowX>=x0&&nowX<=x1?X(nowX):null;
  const now=nx!=null?`<line x1="${nx}" x2="${nx}" y1="${T-6}" y2="${H-B}" class="ln-now"/><rect x="${nx-19}" y="${T-24}" width="38" height="18" rx="9" class="ln-now-b"/><text x="${nx}" y="${T-15}" text-anchor="middle" dominant-baseline="middle" class="ln-now-t">지금</text>`:"";
  const dots=pts.map((p,i)=>`${p.v>=4?`<circle cx="${P[i][0]}" cy="${P[i][1]}" r="10" class="ln-glow"/>`:""}<circle cx="${P[i][0]}" cy="${P[i][1]}" r="${p.v>=4?6:4.5}" class="ln-dot${p.v>=4?" hi":""}" ${p.v>=4?`fill="url(#${id}l)"`:""}><title>${p.label||p.x+"세"} ${p.v}점</title></circle>`).join("");
  const xl=pts.map((p,i)=>`<text x="${P[i][0]}" y="${H-B+18}" text-anchor="middle" class="ln-x">${p.x}세</text>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" class="linechart" role="img" aria-label="${label}"><defs>
    <linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E5484D" stop-opacity=".32"/><stop offset="1" stop-color="#E5484D" stop-opacity="0"/></linearGradient>
    <linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F0566A"/><stop offset="1" stop-color="#C2185B"/></linearGradient></defs>
    ${grid}<path d="${area}" fill="url(#${id}a)"/><path d="${d}" class="ln-line" stroke="url(#${id}l)"/>${now}${dots}${xl}</svg>`;
}

// 반원 게이지: v=1~5
export function gaugeSVG(v,title){
  const r=40, C=50, len=Math.PI*r, f=Math.max(0,Math.min(1,v/5));
  return `<div class="gauge"><svg viewBox="0 0 100 60" role="img" aria-label="${title} 5점 만점에 ${v}점">
    <path d="M${C-r},52 A${r},${r} 0 0 1 ${C+r},52" class="gg-bg"/>
    <path d="M${C-r},52 A${r},${r} 0 0 1 ${C+r},52" class="gg-fg${v>=4?" hi":""}" stroke-dasharray="${len*f} ${len}"/>
    <text x="50" y="48" text-anchor="middle" class="gg-v">${v}<tspan class="gg-of" dx="1">/5</tspan></text></svg><div class="gg-t">${title}</div></div>`;
}

// 하트 5개 (2026-11-11 운영자 '이모지 하트 색이 안 맞음'): 점수 숫자와 같은 빨강 그라데이션, 빈 하트는 연분홍
let _hid=0;
export function heartsHTML(n,label){
  const id="hg"+(++_hid), P="M12 21C5.2 15.6 1 12.2 1 7.4A5.6 5.6 0 0 1 12 4.3a5.6 5.6 0 0 1 11 3.1C23 12.2 18.8 15.6 12 21Z";
  return `<span class="hearts" aria-label="${label||`하트 5개 중 ${n}개`}"><svg width="0" height="0" style="position:absolute"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F0566A"/><stop offset="1" stop-color="#C2185B"/></linearGradient></defs></svg>${[1,2,3,4,5].map(i=>`<svg class="ht${i<=n?" on":""}" viewBox="0 0 24 22" aria-hidden="true"><path d="${P}" fill="${i<=n?`url(#${id})`:"#F6D3DA"}"/></svg>`).join("")}</span>`;
}
