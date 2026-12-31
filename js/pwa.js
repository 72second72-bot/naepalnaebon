// ===== 홈 화면 앱(PWA) 설치 안내 (2026-12-31 민수님 'PWA 만들기') =====
// sitebar.js가 첫 화면이 다 뜬 뒤 불러옴. 홈 화면 앱으로 연 화면·관리자 페이지에선 부르지 않음.
// - 설치 띠(.pwa-bar, 2026-12-31 민수님 '웹으로 열었을 땐 바로 화면 하단 가장 위에'): 웹 브라우저로 열면 화면 맨 아래에 떠 있는 띠.
//   어느 페이지든 첫 화면이 뜨자마자 아래에서 올라옴. 휴대폰 '사주 보기' 떠 있는 버튼(.go-float.show)·분석 중 화면이 보일 땐 잠깐 숨김.
//   띠가 있는 동안 페이지 맨 아래에 그만큼 빈칸(html.pwa-bar-on)을 둬서 공유 버튼 등을 가리지 않음.
//   × 누르면 21일 동안 숨김(localStorage naepal_pwa_x). 바닥글 '📲 앱으로 설치' 링크는 늘 있음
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
// 아이폰 iOS 17+는 x-safari-https:// 주소로 앱 안 브라우저(인스타·페이스북·네이버 등)에서 사파리를 바로 열 수 있음 (2026-12-31 민수님 '바로 사파리로 열기 버튼')
const IOSV = +((UA.match(/OS (\d+)_/) || [])[1] || 0);
// 인스타·페이스북·스레드(메타 앱)는 x-safari 주소를 막아 둠(2026-12-31 민수님 아이폰 인스타에서 확인) → 오른쪽 위 ⋯ 를 화살표로 짚어 주는 안내(pointGuide)
const META = /Instagram|FBAN|FBAV|FB_IAB|Threads/i.test(UA);
const IOS_INAPP = IOS && INAPP && !KAKAO;
const SAFARI_JUMP = IOS_INAPP && !META && IOSV >= 17;
// 바깥 브라우저로 넘길 때 주소에 ?pwa=1을 붙여, 사파리에서 열리자마자 '홈 화면에 추가' 안내 창을 띄움(띄운 뒤 주소에서 지움)
const FLAG = "pwa";
const outUrl = () => { const u = new URL(location.href); u.searchParams.set(FLAG, "1"); return u.href; };
const LS = "naepal_pwa_x", HIDE_DAYS = 21;
const ICON = "/icon-192.png";
const SHARE_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const ADD_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
// 사파리 26 주소창 왼쪽 메뉴 버튼 모양: 줄 세 개, 맨 아래 줄만 짧음 (2026-12-31 민수님 확인)
const MENU_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
const MORE_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10.5l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// 아이폰 사파리 버전 (iOS 26 사파리는 UA의 OS 숫자를 18_6에 묶어 두고 Version/26으로만 알려 줌) → 26부터는 공유 버튼이 ☰ 메뉴 안으로 들어감
const SAFV = +((UA.match(/Version\/(\d+)/) || [])[1] || 0);
const CRIOS = /CriOS|FxiOS|EdgiOS/.test(UA);

let P = null;   // sitebar.js의 PWA {prompt}
const kind = () => INAPP ? "inapp" : P && P.prompt ? "prompt" : IOS ? "ios" : AND ? "android" : "pc";
const hidden = () => { try { const t = +localStorage.getItem(LS) || 0; return Date.now() - t < HIDE_DAYS * 864e5; } catch (e) { return false; } };
const log = page => { try { track("visit", {page: page.slice(0, 30), new_today: false}); } catch (e) {} };

// 카드를 보여 줄 만한지: 바로 설치되거나(신호 옴) 안내로 설치할 수 있는 기기만 (PC 파이어폭스·사파리처럼 설치가 안 되는 곳은 카드 없이 바닥글 링크만)
const cardOK = () => !hidden() && (kind() !== "pc");

const label = () => kind() === "inapp" ? (IOS_INAPP ? "Safari로 열기" : "브라우저로 열기") : kind() === "prompt" ? "설치" : "방법 보기";
function barHTML() {
  const sub = kind() === "inapp" ? (IOS ? "사파리로 열면 홈 화면에 둘 수 있어요" : "크롬으로 열면 앱으로 설치돼요") : "앱처럼 바로 열고, 매일 운세를 한 번에";
  return `<div class="pwa-bar" role="region" aria-label="홈 화면에 내팔내본 추가">
    <img src="${ICON}" alt="" width="40" height="40">
    <div class="pwa-tx"><b>홈 화면에 내팔내본 추가</b><span>${sub}</span></div>
    <button type="button" class="pwa-go">${label()}</button>
    <button type="button" class="pwa-x" aria-label="닫기" title="3주 동안 안 보기">×</button></div>`;
}
const removeBar = () => { document.querySelector(".pwa-bar")?.remove(); document.documentElement.classList.remove("pwa-bar-on"); };

function showBar() {
  if (!cardOK() || document.querySelector(".pwa-bar")) return;
  document.body.insertAdjacentHTML("beforeend", barHTML());
  const el = document.querySelector(".pwa-bar");
  document.documentElement.classList.add("pwa-bar-on");
  el.querySelector(".pwa-go").onclick = () => openInstall(P, "bar");
  el.querySelector(".pwa-x").onclick = () => { try { localStorage.setItem(LS, String(Date.now())); } catch (e) {} removeBar(); log("pwa·닫기"); };
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("in")));
}

function refresh() {   // 설치 신호가 늦게 오면 버튼 글자를 '설치'로 (PC는 그때 띠를 새로 띄움)
  const b = document.querySelector(".pwa-bar .pwa-go");
  if (b) b.textContent = label(); else showBar();
}

let started = false;
export function initPwaUI(pwa) {
  P = pwa; if (started) return; started = true;
  showBar();
  const q = new URL(location.href);
  if (q.searchParams.get(FLAG) === "1") {   // 앱 안에서 'Safari로 열기'로 넘어온 화면 → 주소에서 표시를 지우고, 아이폰이면 안내 창 바로
    q.searchParams.delete(FLAG); history.replaceState(history.state, "", q.pathname + q.search + q.hash);
    if (IOS && !INAPP) setTimeout(() => guide("ios"), 400);
    log("pwa·넘어옴·" + (IOS ? "ios" : AND ? "android" : "pc"));
  }
  document.addEventListener("np-installable", refresh);
  document.addEventListener("np-installed", removeBar);
}

// ----- 아이폰 인스타·페이스북: 오른쪽 위 ⋯ 를 화살표로 짚어 주는 안내 (2026-12-31) -----
// 지금 주소에 ?pwa=1을 붙여 두면, ⋯ → '외부 브라우저에서 열기'로 사파리에 넘어갈 때 그 주소가 그대로 가서 사파리에서 '홈 화면에 추가' 안내가 바로 뜸. 닫으면 표시를 지움
function setFlag(on) {
  try { const u = new URL(location.href); on ? u.searchParams.set(FLAG, "1") : u.searchParams.delete(FLAG); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch (e) {}
}
function pointGuide() {
  document.querySelector(".pwa-point")?.remove();
  setFlag(true); log("pwa·인스타안내");
  const d = document.createElement("div");
  d.className = "pwa-point"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Safari로 여는 법");
  d.innerHTML = `<svg class="pp-arrow" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><path d="M14 54 C26 40 36 28 48 14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M32 12 L50 10 L48 28" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <div class="pp-box">
      <b class="pp-h">Safari로 여는 법</b>
      <ol class="pwa-steps">
        <li><span class="pwa-ic">⋯</span><div><b class="pwa-t">오른쪽 위 <b>⋯</b> 버튼을 눌러요</b><small>화살표가 가리키는 곳이에요</small></div></li>
        <li><span class="pwa-ic">🧭</span><div><b class="pwa-t"><b>외부 브라우저에서 열기</b>를 눌러요</b><small>사파리가 열리면 '홈 화면에 추가' 방법이 바로 떠요</small></div></li>
      </ol>
      <button type="button" class="btn pwa-copy">🔗 주소 복사 (메뉴에 없을 때)</button>
      <button type="button" class="pwa-close pwa-ok sub">닫기</button>
    </div>`;
  document.body.appendChild(d);
  const close = () => { d.remove(); setFlag(false); removeEventListener("keydown", esc); };
  const esc = e => { if (e.key === "Escape") close(); };
  d.querySelector(".pwa-ok").onclick = close;
  d.addEventListener("click", e => { if (e.target === d) close(); });
  addEventListener("keydown", esc);
  const cp = d.querySelector(".pwa-copy");
  cp.onclick = async () => { try { await navigator.clipboard.writeText(location.href); cp.textContent = "✓ 주소를 복사했어요 · 사파리에 붙여 넣어 주세요"; } catch (e) { cp.textContent = location.href; } };
}

// ----- 설치하기 / 안내 창 -----
function openOutside() {
  const out = outUrl(), u = new URL(out);
  if (KAKAO) { location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(out); return true; }
  if (AND) { location.href = `intent://${u.host}${u.pathname}${u.search}${u.hash}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(out)};end`; return true; }
  if (SAFARI_JUMP) { log("pwa·사파리열기"); location.href = "x-safari-" + out; return true; }
  return false;
}
// 넘어갔으면(화면이 가려지면) 그대로, 1.6초 안에 안 넘어가면 손으로 여는 안내 창
function tryOutside() {
  if (!openOutside()) return false;
  let gone = false; const h = () => { if (document.visibilityState === "hidden") gone = true; };
  document.addEventListener("visibilitychange", h);
  setTimeout(() => { document.removeEventListener("visibilitychange", h); if (!gone) guide("inapp", true); }, 1600);
  return true;
}

function steps(k) {
  // 2026-12-31 민수님 아이폰(iOS 26) 캡처로 맞춤: ☰ → 공유 → 더 보기 → 홈 화면에 추가 → 추가
  if (k === "ios" && CRIOS) return [
    [SHARE_SVG, "주소창 오른쪽 <b>공유</b> 버튼을 눌러요", "네모에서 화살표가 위로 나온 모양이에요"],
    [ADD_SVG, "목록에서 <b>홈 화면에 추가</b>를 눌러요", "안 보이면 목록을 위로 밀거나 '더 보기'를 눌러요"],
    ["✓", "오른쪽 위 <b>추가</b>를 누르면 끝", "홈 화면에 빨간 내팔내본 아이콘이 생겨요"]];
  if (k === "ios" && SAFV >= 26) return [
    [MENU_SVG, "아래 주소창 왼쪽 <b>줄 세 개 버튼</b>을 눌러요", "왼쪽 그림 모양이에요. 주소창이 위에 있으면 주소창 옆에 있어요"],
    [SHARE_SVG, "메뉴에서 <b>공유</b>를 눌러요", ""],
    [MORE_SVG, "아래 줄 맨 오른쪽 <b>더 보기</b>를 눌러요", "복사·북마크에 추가 옆, 왼쪽 그림 모양이에요"],
    [ADD_SVG, "<b>홈 화면에 추가</b> → 오른쪽 위 <b>추가</b>", "'웹 앱으로 열기'가 보이면 켜 두세요. 홈 화면에 빨간 내팔내본 아이콘이 생겨요"]];
  if (k === "ios") return [
    [SHARE_SVG, "화면 아래 <b>공유</b> 버튼을 눌러요", "네모에서 화살표가 위로 나온 모양이에요(아이패드는 위쪽)"],
    [ADD_SVG, "목록을 위로 밀어 <b>홈 화면에 추가</b>를 눌러요", ""],
    ["✓", "오른쪽 위 <b>추가</b>를 누르면 끝", "홈 화면에 빨간 내팔내본 아이콘이 생겨요"]];
  if (k === "inapp") return IOS ? [
    ["⋯", "오른쪽 위(또는 아래) <b>⋯</b> 메뉴를 눌러요", SAFARI_JUMP ? "'Safari로 열기'를 눌러도 안 열리면 이렇게 해 주세요" : "인스타·네이버·밴드 같은 앱 안에서는 바로 추가가 안 돼요"],
    ["🧭", "<b>Safari로 열기</b>·<b>외부 브라우저로 열기</b>를 골라요", "메뉴에 없으면 아래 '주소 복사'를 눌러 사파리에 붙여 넣어 주세요"],
    [SHARE_SVG, "사파리가 열리면 <b>홈 화면에 추가</b> 방법이 떠요", "다음부터는 아이콘으로 바로 열려요"]] : [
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

function guide(k, failed = false) {
  document.querySelector(".pwa-dlg")?.remove();
  const title = k === "inapp" ? "브라우저로 열어 주세요" : k === "ios" ? "홈 화면에 추가하는 법" : "앱으로 설치하는 법";
  const d = document.createElement("div");
  d.className = "pwa-dlg"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", title);
  d.innerHTML = `<div class="pwa-box">
    <div class="pwa-h"><img src="${ICON}" alt="" width="40" height="40"><div><b>${title}</b><span>내팔내본을 앱처럼 쓰는 방법이에요</span></div></div>
    <ol class="pwa-steps">${steps(k).map(([ic, t, s]) => `<li><span class="pwa-ic">${ic}</span><div><b class="pwa-t">${t}</b>${s ? `<small>${s}</small>` : ""}</div></li>`).join("")}</ol>
    ${k === "inapp" && SAFARI_JUMP && !failed ? `<button type="button" class="pwa-close pwa-safari">🧭 Safari로 바로 열기</button>` : ""}
    ${k === "inapp" ? `<button type="button" class="btn pwa-copy">🔗 주소 복사</button>` : ""}
    <button type="button" class="pwa-close pwa-ok${k === "inapp" && SAFARI_JUMP && !failed ? " sub" : ""}">${k === "inapp" && SAFARI_JUMP && !failed ? "닫기" : "확인"}</button></div>`;
  document.body.appendChild(d);
  const close = () => { d.remove(); removeEventListener("keydown", esc); };
  const esc = e => { if (e.key === "Escape") close(); };
  d.addEventListener("click", e => { if (e.target === d) close(); });
  d.querySelector(".pwa-ok").onclick = close;
  addEventListener("keydown", esc);
  const sf = d.querySelector(".pwa-safari");
  if (sf) sf.onclick = () => { close(); tryOutside(); };
  const cp = d.querySelector(".pwa-copy");
  if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(location.href.split("#")[0]); cp.textContent = "✓ 주소를 복사했어요"; } catch (e) { cp.textContent = location.href.split("#")[0]; } };
  d.querySelector(".pwa-ok").focus();
}

export async function openInstall(pwa, where = "foot") {
  P = pwa || P;
  const k = kind();
  log(`pwa·버튼·${k}·${where}`);
  if (k === "prompt") {
    const ev = P.prompt; P.prompt = null;
    try { ev.prompt(); const r = await ev.userChoice; log("pwa·선택·" + (r && r.outcome || "?")); if (r && r.outcome === "accepted") removeBar(); else refresh(); }
    catch (e) { guide(AND ? "android" : "pc"); }
    return;
  }
  if (k === "inapp" && IOS && META) { pointGuide(); return; }   // 아이폰 인스타·페이스북: 오른쪽 위 ⋯ 짚어 주기
  if (k === "inapp" && tryOutside()) return;   // 카톡·안드로이드·아이폰 iOS 17+ 그 밖의 앱 안 → 바로 바깥 브라우저로, 안 넘어가면 안내 창
  guide(k);
}
