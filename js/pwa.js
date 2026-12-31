// ===== 홈 화면 앱(PWA) 설치 안내 (2026-12-31 민수님 'PWA 만들기') =====
// sitebar.js가 첫 화면이 다 뜬 뒤 불러옴. 홈 화면 앱으로 연 화면·관리자 페이지에선 부르지 않음.
// - 설치 카드(.pwa-card): 첫 화면 '이것도 해 보세요' 아래(사주·궁합·타로), 오늘의 운세 머리 상자 아래, 결과 맨 아래 공유 카드 아래
//   × 누르면 21일 동안 카드 숨김(localStorage naepal_pwa_x). 바닥글 '📲 앱으로 설치' 링크는 늘 있음
// - 누르면: 안드로이드·PC 크롬·엣지·삼성 인터넷(설치 신호가 온 경우) → 바로 설치 창 / 아이폰·아이패드 → '공유 → 홈 화면에 추가' 안내 창
//   카톡·인스타 같은 앱 안 브라우저 → 바깥 브라우저로 열기(카톡·안드로이드는 바로, 아이폰 인스타 등은 방법 안내)
// - 통계: visit page 'pwa·버튼·{종류}·{자리}', 'pwa·선택·accepted|dismissed', 설치 완료는 sitebar.js 'pwa·설치' (관리자 열람 수에선 뺌)
import {track} from "./stats.js";

const UA = navigator.userAgent;
const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const AND = /Android/.test(UA);
const KAKAO = /KAKAOTALK/i.test(UA);
const INAPP = KAKAO || /Instagram|FBAN|FBAV|FB_IAB|Threads|NAVER\(inapp|Line\/|DaumApps|everytimeApp|BAND\//i.test(UA);
const SAMSUNG = /SamsungBrowser/.test(UA);
const LS = "naepal_pwa_x", HIDE_DAYS = 21;
const ICON = "/icon-192.png";
const SHARE_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const ADD_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

let P = null;   // sitebar.js의 PWA {prompt}
const kind = () => INAPP ? "inapp" : P && P.prompt ? "prompt" : IOS ? "ios" : AND ? "android" : "pc";
const hidden = () => { try { const t = +localStorage.getItem(LS) || 0; return Date.now() - t < HIDE_DAYS * 864e5; } catch (e) { return false; } };
const log = page => { try { track("visit", {page: page.slice(0, 30), new_today: false}); } catch (e) {} };

// 카드를 보여 줄 만한지: 바로 설치되거나(신호 옴) 안내로 설치할 수 있는 기기만 (PC 파이어폭스·사파리처럼 설치가 안 되는 곳은 카드 없이 바닥글 링크만)
const cardOK = () => !hidden() && (kind() !== "pc");

function cardHTML(where) {
  const k = kind();
  const sub = k === "inapp" ? "크롬·사파리로 열면 홈 화면에 앱처럼 둘 수 있어요" : "앱처럼 바로 열고, 매일 오늘의 운세를 한 번에";
  const go = k === "inapp" ? "브라우저로 열기" : k === "prompt" ? "설치" : "방법 보기";
  return `<div class="pwa-card" data-where="${where}" role="region" aria-label="홈 화면에 내팔내본 추가">
    <img src="${ICON}" alt="" width="44" height="44">
    <div class="pwa-tx"><b>홈 화면에 내팔내본 추가</b><span>${sub}</span></div>
    <button type="button" class="pwa-go">${go}</button>
    <button type="button" class="pwa-x" aria-label="닫기" title="3주 동안 안 보기">×</button></div>`;
}

function wireCard(el) {
  el.querySelector(".pwa-go").onclick = () => openInstall(P, el.dataset.where);
  el.querySelector(".pwa-x").onclick = () => { try { localStorage.setItem(LS, String(Date.now())); } catch (e) {} document.querySelectorAll(".pwa-card").forEach(c => c.remove()); log("pwa·닫기"); };
}

function place(anchor, where, how = "afterend") {
  if (!anchor || document.querySelector(`.pwa-card[data-where="${where}"]`)) return;
  anchor.insertAdjacentHTML(how, cardHTML(where));
  wireCard(how === "afterend" ? anchor.nextElementSibling : anchor.lastElementChild);
}

function refresh() {   // 설치 신호가 늦게 오면 버튼 글자를 '설치'로
  document.querySelectorAll(".pwa-card").forEach(c => { c.querySelector(".pwa-go").textContent = kind() === "inapp" ? "브라우저로 열기" : kind() === "prompt" ? "설치" : "방법 보기"; });
}

const RESULT_SHARE = ["#shareEnd", "#gShare", "#trShare", "#mxShare"];
function placeAll() {
  if (!cardOK()) return;
  const mf = document.querySelector(".more-fun");
  if (mf) place(mf, "home");
  else if (/^\/today\//.test(location.pathname)) place(document.querySelector("main .hero, .hero"), "today");
  for (const s of RESULT_SHARE) { const e = document.querySelector(s); if (e && e.offsetParent !== null) place(e, "result"); }
}

let started = false;
export function initPwaUI(pwa) {
  P = pwa; if (started) return; started = true;
  placeAll();
  document.addEventListener("np-installable", () => { refresh(); placeAll(); });   // PC 크롬·엣지는 설치 신호가 늦게 와서, 그때 카드를 새로 놓음
  document.addEventListener("np-installed", () => document.querySelectorAll(".pwa-card").forEach(c => c.remove()));
  // 결과 화면은 나중에 그려지니 지켜봄 (공유 카드가 생기면 그 아래에 카드)
  const res = document.querySelector("#result") || document.body;
  new MutationObserver(() => { if (RESULT_SHARE.some(s => document.querySelector(s)) && !document.querySelector('.pwa-card[data-where="result"]')) placeAll(); })
    .observe(res, {childList: true, subtree: true});
}

// ----- 설치하기 / 안내 창 -----
function openOutside() {
  const url = location.href.split("#")[0];
  if (KAKAO) { location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href); return true; }
  if (AND) { location.href = `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`; return true; }
  return false;
}

function steps(k) {
  if (k === "ios") return [
    [SHARE_SVG, "<b>공유 버튼</b>을 눌러요", "사파리는 화면 아래(안 보이면 <b>⋯</b> 안에), 크롬은 주소창 오른쪽에 있어요"],
    [ADD_SVG, "목록을 내려 <b>홈 화면에 추가</b>를 눌러요", "'웹 앱으로 열기'가 보이면 켜 두세요"],
    ["✓", "오른쪽 위 <b>추가</b>를 누르면 끝", "홈 화면에 빨간 내팔내본 아이콘이 생겨요"]];
  if (k === "inapp") return IOS ? [
    ["⋯", "오른쪽 위(또는 아래) <b>⋯</b> 메뉴를 눌러요", "인스타·네이버·밴드 같은 앱 안에서는 바로 추가가 안 돼요"],
    ["🧭", "<b>Safari로 열기</b>·<b>외부 브라우저로 열기</b>를 골라요", "메뉴에 없으면 아래 '주소 복사'를 눌러 사파리에 붙여 넣어 주세요"],
    [SHARE_SVG, "사파리에서 <b>공유 → 홈 화면에 추가</b>", "다음부터는 아이콘으로 바로 열려요"]] : [
    ["⋮", "오른쪽 위 <b>⋮</b> 메뉴를 눌러요", "앱 안 브라우저에서는 바로 추가가 안 돼요"],
    ["🧭", "<b>다른 브라우저로 열기</b>(크롬)를 골라요", "메뉴에 없으면 아래 '주소 복사'를 눌러 크롬에 붙여 넣어 주세요"],
    [ADD_SVG, "크롬에서 <b>앱 설치</b>", "다음부터는 아이콘으로 바로 열려요"]];
  if (k === "android" && SAMSUNG) return [
    ["☰", "화면 아래 <b>☰</b> 메뉴를 눌러요", ""],
    [ADD_SVG, "<b>현재 페이지 추가</b> → <b>홈 화면</b>을 골라요", "주소창에 설치 아이콘이 보이면 그걸 눌러도 돼요"],
    ["✓", "<b>추가</b>를 누르면 끝", "홈 화면에 빨간 내팔내본 아이콘이 생겨요"]];
  if (k === "android") return [
    ["⋮", "오른쪽 위 <b>⋮</b> 메뉴를 눌러요", ""],
    [ADD_SVG, "<b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 골라요", ""],
    ["✓", "<b>설치</b>를 누르면 끝", "홈 화면에 빨간 내팔내본 아이콘이 생겨요"]];
  return [
    [ADD_SVG, "주소창 오른쪽 <b>설치 아이콘</b>을 눌러요", "크롬·엣지에서 돼요. 없으면 메뉴(⋮) → <b>내팔내본 설치</b>(또는 '앱 → 이 사이트를 앱으로 설치')"],
    ["📱", "휴대폰에선 더 편해요", "휴대폰으로 이 사이트를 열고 바닥의 '📲 앱으로 설치'를 눌러 보세요"]];
}

function guide(k) {
  document.querySelector(".pwa-dlg")?.remove();
  const title = k === "inapp" ? "브라우저로 열어 주세요" : k === "ios" ? "홈 화면에 추가하는 법" : "앱으로 설치하는 법";
  const d = document.createElement("div");
  d.className = "pwa-dlg"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", title);
  d.innerHTML = `<div class="pwa-box">
    <div class="pwa-h"><img src="${ICON}" alt="" width="40" height="40"><div><b>${title}</b><span>내팔내본을 앱처럼 쓰는 방법이에요</span></div></div>
    <ol class="pwa-steps">${steps(k).map(([ic, t, s]) => `<li><span class="pwa-ic">${ic}</span><div><b class="pwa-t">${t}</b>${s ? `<small>${s}</small>` : ""}</div></li>`).join("")}</ol>
    ${k === "inapp" ? `<button type="button" class="btn pwa-copy">🔗 주소 복사</button>` : ""}
    <button type="button" class="pwa-close">확인</button></div>`;
  document.body.appendChild(d);
  const close = () => { d.remove(); removeEventListener("keydown", esc); };
  const esc = e => { if (e.key === "Escape") close(); };
  d.addEventListener("click", e => { if (e.target === d) close(); });
  d.querySelector(".pwa-close").onclick = close;
  addEventListener("keydown", esc);
  const cp = d.querySelector(".pwa-copy");
  if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(location.href.split("#")[0]); cp.textContent = "✓ 주소를 복사했어요"; } catch (e) { cp.textContent = location.href.split("#")[0]; } };
  d.querySelector(".pwa-close").focus();
}

export async function openInstall(pwa, where = "foot") {
  P = pwa || P;
  const k = kind();
  log(`pwa·버튼·${k}·${where}`);
  if (k === "prompt") {
    const ev = P.prompt; P.prompt = null;
    try { ev.prompt(); const r = await ev.userChoice; log("pwa·선택·" + (r && r.outcome || "?")); if (r && r.outcome === "accepted") document.querySelectorAll(".pwa-card").forEach(c => c.remove()); else refresh(); }
    catch (e) { guide(AND ? "android" : "pc"); }
    return;
  }
  if (k === "inapp" && openOutside()) { setTimeout(() => guide("inapp"), 900); return; }   // 넘어가지 않으면 안내 창
  guide(k);
}
