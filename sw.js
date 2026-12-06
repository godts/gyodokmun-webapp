/* 교독문 — 오프라인 캐시 서비스 워커
 * 예배당 와이파이가 약하거나 인터넷이 끊겨도 교독문이 열리도록 핵심 파일을 미리 담아 둡니다.
 * 화면(index.html·app.js)과 자료(data/gyodokmun.json)는 네트워크 우선이라 고친 내용이 바로 반영됩니다.
 */
var VERSION = "2026-12-06a";
var CACHE = "gyodok-" + VERSION;

var SCOPE = new URL("./", self.location.href).href;
var DOC_URL = SCOPE + "index.html";

/* 처음 설치할 때 미리 담아 두는 파일 */
var CORE = [
  "./",
  "index.html",
  "app.js",
  "manifest.json",
  "data/gyodokmun.json",
  "favicon.svg",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png"
];

var OFFLINE_HTML =
  '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>교독문 — 오프라인</title><style>' +
  'body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;' +
  'background:#f6f3ec;color:#1a1a1c;font-family:"Pretendard","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;text-align:center;padding:24px}' +
  'b{font-size:18px}p{margin:0;font-size:14px;line-height:1.7;color:#55555e}button{margin-top:14px;height:44px;padding:0 18px;border:0;border-radius:12px;background:#1a1a1c;color:#f6f3ec;font:inherit;font-weight:700}' +
  '</style></head><body><b>인터넷에 연결되어 있지 않습니다</b>' +
  "<p>한 번 열었던 교독문은 인터넷 없이도 열립니다.<br>연결을 확인한 뒤 다시 열어 주세요.</p>" +
  '<button onclick="location.reload()">다시 시도</button></body></html>';

/* ---------- 설치 ---------- */
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // 한 파일이 없어도 나머지는 담도록 하나씩 담습니다.
      return Promise.all(CORE.map(function (url) {
        return cache.add(new Request(url, { cache: "reload" })).catch(function () {});
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

/* ---------- 활성화: 예전 버전 캐시 정리 ---------- */
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE && k.indexOf("gyodok-") === 0) return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("message", function (event) {
  var data = event.data || {};
  if (data.type === "SKIP_WAITING") self.skipWaiting();
  if (data.type === "VERSION" && event.source) {
    event.source.postMessage({ type: "VERSION", version: VERSION });
  }
});

/* ---------- 요청 가로채기 ---------- */
self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;

  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;      // 다른 곳(폰트·통계 등)은 그대로 둡니다.
  if (url.pathname.slice(-6) === "/sw.js") return;      // 서비스 워커 파일 자체는 캐시하지 않습니다.

  var isDoc = request.mode === "navigate";
  var p = url.pathname;
  var isCode = isDoc || p === "/" || p.slice(-5) === ".html" ||
    p.slice(-3) === ".js" || p.slice(-5) === ".json";

  if (isCode) event.respondWith(networkFirst(request, isDoc));
  else event.respondWith(cacheFirst(event, request));
});

/* 화면·자료: 네트워크 우선, 실패하면 캐시 */
function networkFirst(request, isDoc) {
  var key = isDoc ? DOC_URL : request;
  return fetch(request).then(function (response) {
    if (response && response.ok && response.type === "basic") {
      var copy = response.clone();
      caches.open(CACHE).then(function (cache) { cache.put(key, copy); }).catch(function () {});
    }
    return response;
  }).catch(function () {
    return caches.open(CACHE).then(function (cache) {
      return cache.match(key, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (isDoc) {
          return cache.match(DOC_URL).then(function (doc) {
            return doc || cache.match(SCOPE).then(function (root) {
              return root || new Response(OFFLINE_HTML, {
                status: 200, headers: { "Content-Type": "text/html; charset=utf-8" }
              });
            });
          });
        }
        return new Response(JSON.stringify({ error: "offline" }), {
          status: 503, headers: { "Content-Type": "application/json; charset=utf-8" }
        });
      });
    });
  });
}

/* 아이콘·그림: 캐시 우선, 뒤에서 새 파일로 바꿔 둡니다. */
function cacheFirst(event, request) {
  return caches.open(CACHE).then(function (cache) {
    return cacheManager(cache, event, request);
  });
}
function cacheManager(cache, event, request) {
  var network = fetch(request).then(function (response) {
    if (response && response.ok && response.type === "basic") cache.put(request, response.clone());
    return response;
  }).catch(function () { return null; });

  return cache.match(request).then(function (hit) {
    if (hit) {
      event.waitUntil(network.catch(function () {}));
      return hit;
    }
    return network.then(function (response) {
      return response || new Response("", { status: 504 });
    });
  });
}
