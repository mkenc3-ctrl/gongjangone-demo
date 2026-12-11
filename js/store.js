// 공장ONE © 2026 이상호 — 자료 저장소
// 예전: 브라우저 localStorage(약 5MB 한도 — 실제 회사 1년쯤이면 가득 참) → 지금: IndexedDB(디스크 여유만큼, 오프라인 그대로)
// 화면 코드는 그대로 동기식으로 읽고 쓰도록, 열 때 한 번 메모리로 올리고 쓸 때마다 IndexedDB에 바로 기록합니다.
// IndexedDB를 못 쓰는 브라우저(사생활 보호 창 등)에서는 예전처럼 localStorage를 씁니다.
var GJS = { db: null, mem: {}, idb: false, q: Promise.resolve(), pend: 0, err: '' };
GJS.init = function () {
  var PFX = APP.key;   // gongjangone-v1, gongjangone-v1-bk-…
  return new Promise(function (ok) {
    var done = false, fin = function () { if (!done) { done = true; ok(); } };
    // 느린 PC·큰 자료는 열기가 오래 걸릴 수 있음 → 4초 뒤엔 안내만, 60초가 지나도 안 열리면 「읽기만」으로 열어 빈 자료로 덮어쓰지 않게
    setTimeout(function () { if (!done && document.body) { var m = document.createElement('div'); m.id = 'gjsWait'; m.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#F4F5F7;font:18px sans-serif;color:#1E2A38;z-index:99999'; m.textContent = '자료를 불러오는 중입니다… (자료가 많으면 조금 걸립니다)'; document.body.appendChild(m); } }, 4000);
    setTimeout(function () { if (!done) { GJS.idb = false; GJS.late = true; fin(); } }, 60000);
    try {
      var q = indexedDB.open('gongjangone-store', 1);
      q.onupgradeneeded = function () { q.result.createObjectStore('kv'); };
      q.onerror = function () { GJS.idb = false; fin(); };
      q.onsuccess = function () {
        GJS.db = q.result;
        var t = GJS.db.transaction('kv'), st = t.objectStore('kv'), c = st.openCursor();
        c.onsuccess = function () { var r = c.result; if (r) { GJS.mem[r.key] = r.value; r.continue(); } };
        t.oncomplete = function () {
          var w = document.getElementById('gjsWait'); if (w) w.remove();
          if (done) return;   // 이미 「읽기만」으로 열림 → 섞지 않음 (새로 고치면 정상)
          GJS.idb = true;
          // localStorage에 있던 자료를 옮기고 비움 (한 번)
          var mv = [];
          for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k === PFX || k.indexOf(PFX + '-bk-') === 0) mv.push(k); }
          mv.forEach(function (k) { if (GJS.mem[k] === undefined) GJS.set(k, localStorage.getItem(k)); });
          GJS.q.then(function () { if (!GJS.err) mv.forEach(function (k) { localStorage.removeItem(k); }); });
          try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}   // 브라우저가 공간 정리할 때 지우지 않게
          fin();
        };
        t.onerror = function () { GJS.idb = false; fin(); };
      };
    } catch (e) { GJS.idb = false; fin(); }
  });
};
// 큰 자료는 화면을 먼저 그린 뒤 잠깐 있다가 한 번에 기록 (연달아 저장하면 한 번만 글자로 바꿈 — 몇 년 치 자료에서도 누를 때 멈칫하지 않게)
GJS.lazy = {}; GJS.lt = 0;
GJS.setLazy = function (k, fn) {
  if (!GJS.idb || GJS.late) { GJS.set(k, fn()); return; }
  GJS.lazy[k] = fn; clearTimeout(GJS.lt); GJS.lt = setTimeout(GJS.flush, 400);
};
GJS.flush = function () {
  clearTimeout(GJS.lt); GJS.lt = 0;
  Object.keys(GJS.lazy).forEach(function (k) { var f = GJS.lazy[k]; delete GJS.lazy[k]; GJS.set(k, f()); });
  return GJS.q;
};
GJS.get = function (k) {
  if (GJS.lazy[k]) GJS.flush();
  if (!GJS.idb) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var v = GJS.mem[k]; return v === undefined ? null : v;
};
GJS.write = function (k, v) {   // 같은 순서로 하나씩 기록
  GJS.pend++;
  GJS.q = GJS.q.then(function () {
    return new Promise(function (ok) {
      try {
        var t = GJS.db.transaction('kv', 'readwrite'), st = t.objectStore('kv');
        if (v === null) st.delete(k); else st.put(v, k);
        t.oncomplete = function () { GJS.err = ''; ok(); };
        t.onerror = t.onabort = function () { GJS.err = (t.error && t.error.message) || '기록 실패'; if (typeof toast === 'function') toast('저장하지 못했습니다: ' + GJS.err + ' — 디스크 공간을 확인하세요'); ok(); };
      } catch (e) { GJS.err = e.message; ok(); }
    });
  }).then(function () { GJS.pend--; });
  return GJS.q;
};
GJS.set = function (k, v) {
  delete GJS.lazy[k];   // 기다리던 늦은 기록보다 지금 것이 우선
  if (GJS.late) { if (typeof toast === 'function') toast('자료를 다 불러오지 못해 저장하지 않았습니다 — 창을 닫고 다시 여세요'); return; }
  if (!GJS.idb) { localStorage.setItem(k, v); return; }   // 한도를 넘으면 예외 → 부르는 쪽에서 알림
  GJS.mem[k] = v; GJS.write(k, v);
};
GJS.del = function (k) {
  delete GJS.lazy[k];
  if (GJS.late) return;
  if (!GJS.idb) { localStorage.removeItem(k); return; }
  delete GJS.mem[k]; GJS.write(k, null);
};
GJS.keys = function () {
  GJS.flush();
  if (!GJS.idb) { var a = []; for (var i = 0; i < localStorage.length; i++) a.push(localStorage.key(i)); return a; }
  return Object.keys(GJS.mem);
};
GJS.usage = function () {   // → Promise {used, quota} (MB)
  if (!navigator.storage || !navigator.storage.estimate) return Promise.resolve(null);
  return navigator.storage.estimate().then(function (e) { return { used: Math.round(e.usage / 1e5) / 10, quota: Math.round(e.quota / 1e6) }; }).catch(function () { return null; });
};
// 창을 닫는 순간 아직 기록 중이면 잠깐 붙잡음 (보통 0.01초 안에 끝남)
document.addEventListener('visibilitychange', function () { if (document.hidden) GJS.flush(); });   // 다른 창으로 가거나 최소화하면 바로 기록
window.addEventListener('pagehide', function () { GJS.flush(); });
window.addEventListener('beforeunload', function (e) { GJS.flush(); if (GJS.pend > 0) { e.preventDefault(); e.returnValue = ''; } });
