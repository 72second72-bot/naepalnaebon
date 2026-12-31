// 내팔내본 홈 화면 앱(PWA) 서비스 워커 (2026-12-31 민수님 'PWA 만들기')
// 원칙: 인터넷이 되면 늘 새 파일(network-first) → 사이트를 고치면 바로 반영되고, 파일끼리 버전이 섞이지 않음.
//       인터넷이 끊기면 이 기기에 저장해 둔 화면을 보여 주고, 처음 보는 화면이면 offline.html.
//       페이지(HTML)만 3.5초 넘게 안 오면 저장해 둔 화면을 먼저 보여 주고 뒤에서 새로 받아 둠.
// 다른 사이트(Supabase 통계·글꼴 CDN·쿠팡 등)와 관리자 페이지·서버 함수는 건드리지 않음.
// 저장하는 것: 페이지·js·css·글꼴·manifest·img/ 아래 작은 그림(블로그·인스타 큰 그림은 뺌), 최대 300개.
// 파일 목록이나 방식을 바꾸면 VER을 올리기(예전 저장분이 지워짐).
const VER = "np-v1";
const CORE = ["/", "/offline.html", "/css/style.css", "/icon-192.png", "/manifest.webmanifest"];
const MAX = 300;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("np-") && k !== VER).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const skip = u => u.origin !== self.location.origin || u.pathname.startsWith("/manage") || u.pathname.startsWith("/api/")
  || u.pathname === "/sw.js" || u.pathname.startsWith("/tistory/");
const keep = (req, u) => req.mode === "navigate" || ["script", "style", "font", "manifest"].includes(req.destination)
  || (req.destination === "image" && u.pathname.startsWith("/img/") && !u.pathname.startsWith("/img/blog/"))
  || /\.(png|svg|ico)$/.test(u.pathname) && u.pathname.split("/").length === 2;   // 사이트 맨 위 아이콘들

async function save(req, res) {
  try {
    const c = await caches.open(VER);
    await c.put(req, res);
    const ks = await c.keys();
    if (ks.length > MAX) for (const k of ks.slice(0, ks.length - MAX)) await c.delete(k);
  } catch (e) {}
}

async function fromNet(req, u) {
  const res = await fetch(req);
  if (res.ok && res.type === "basic" && keep(req, u)) save(req, res.clone());
  return res;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (skip(u)) return;
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const net = fromNet(req, u);
      const cached = await caches.match(req);
      if (cached) {   // 저장해 둔 화면이 있으면 3.5초까지만 기다림
        const slow = new Promise(r => setTimeout(() => r(cached), 3500));
        e.waitUntil(net.catch(() => {}));
        return Promise.race([net.catch(() => cached), slow]);
      }
      try { return await net; } catch (err) { return (await caches.match("/offline.html")) || Response.error(); }
    })());
    return;
  }
  e.respondWith(fromNet(req, u).catch(async () => (await caches.match(req)) || Response.error()));
});
