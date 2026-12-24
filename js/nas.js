// 팩토리ONE © 2026 이상호 — NAS 서버(nas/server.py)와 함께 쓰기
// NAS 주소로 열면: 모든 자료·파일을 NAS에 저장하고, 여러 PC·휴대폰이 같은 자료를 봄.
// 끊겨도 이 PC에 임시로 계속 저장 → 다시 연결되면 자동으로 올림. 동시에 고친 것은 줄 단위로 합침(사라지지 않게).
// 인터넷 공개 체험판·NAS 없는 PC에서는 아무것도 하지 않습니다(예전처럼 이 PC에만 저장).
var NAS = { on: false, rev: '', base: null, key: '', timer: 0, pushing: false, again: false, off: false, info: null, lastOk: 0, stale: false, retry: 0 };
function nasHdr(x) {
  var h = x || {}; if (NAS.key) h['X-Key'] = encodeURIComponent(NAS.key);
  try { if (typeof ME !== 'undefined' && ME) h['X-User'] = encodeURIComponent((ME.name || '') + '(' + ME.id + ')'); } catch (e) {}
  return h;
}
function nasFetch(u, o) { o = o || {}; o.headers = nasHdr(o.headers); o.cache = 'no-store'; return fetch(u, o); }
function nasBoot() {
  if (!/^https?:$/.test(location.protocol) || /github\.io$/i.test(location.hostname)) return Promise.resolve();
  NAS.key = localStorage.getItem('gj_nas_key') || '';
  var was = localStorage.getItem('gj_nas_host') === location.host;   // 이 주소에서 NAS로 쓰던 PC
  function ping(n) {
    return fetch('api/ping', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (p) {
      if ((!p || p.app !== 'gongjangone') && was && n < 3) return new Promise(function (ok) { setTimeout(ok, 1500 * (n + 1)); }).then(function () { return ping(n + 1); });
      return p;
    });
  }
  return ping(0).then(function (p) {
    if (!p || p.app !== 'gongjangone') {
      if (was) nasNoConn();
      return;
    }
    localStorage.setItem('gj_nas_host', location.host); localStorage.removeItem('gj_nas_tmp');
    NAS.info = p; return nasFirst();
  }).catch(function () { if (was || NAS.info) nasNoConn(); });
}
function nasNoConn() {   // NAS로 쓰던 PC인데 연결이 안 됨 → 처음엔 읽기만. 고르면 「이 PC에 임시로 적기」(돌아오면 저절로 합침)
  diagAdd('NAS 연결 안 됨 (화면 열 때)');
  if (localStorage.getItem('gj_nas_tmp') === '1') { nasTmp(); return; }
  GJS.ro = true;
  setTimeout(function () {
    GJS.roShow('NAS에 연결하지 못했습니다 (NAS가 꺼졌거나 사내망 끊김).', function () { location.reload(); });
    var d = document.getElementById('gjsRo'), b = d && d.querySelector('button'); if (b) b.textContent = '다시 연결';
    if (d && b && GJS.get(APP.key)) {
      var t = document.createElement('button'); t.style.cssText = b.style.cssText; t.textContent = '이 PC에 임시로 적기';
      t.onclick = function () { if (confirm('NAS가 돌아올 때까지 이 PC에 적어 둡니다. 연결되면 저절로 NAS에 합칩니다.\n\n같은 기록을 다른 PC에서 함께 고치지 마세요. 둘 다 고치면 나중에 고친 것이 남습니다.')) { localStorage.setItem('gj_nas_tmp', '1'); location.reload(); } };
      d.appendChild(t);
    }
  }, 0);
}
function nasTmp() {   // NAS가 꺼진 동안: 이 PC에 적고 「못 올린 것 있음」 표시 → 15초마다 NAS 확인 → 돌아오면 다시 열어 합침(nasFirst)
  GJS.ro = false; NAS.off = true; NAS.tmp = true;
  var _save = save; save = function () { _save(); localStorage.setItem('gj_nas_pending', '1'); };
  setTimeout(function () {
    var d = document.getElementById('gjsTmp'); if (!d) { d = document.createElement('div'); d.id = 'gjsTmp'; d.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99998;background:#1F3A5F;color:#fff;padding:8px 16px;font:15px sans-serif;display:flex;gap:12px;align-items:center;flex-wrap:wrap'; document.body.appendChild(d); }
    d.innerHTML = '<b>NAS가 꺼져 이 PC에 임시로 적는 중입니다.</b> NAS가 돌아오면 저절로 합칩니다. 같은 기록을 다른 PC에서 함께 고치지 마세요. <button style="padding:5px 12px;font:inherit;border:0;background:#fff;color:#1F3A5F;cursor:pointer">지금 연결해 보기</button>';
    var b = d.querySelector('button'); if (b) b.onclick = function () { location.reload(); };
  }, 0);
  var iv = setInterval(function () {
    fetch('api/ping', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (p) {
      if (p && p.app === 'gongjangone') { clearInterval(iv); localStorage.removeItem('gj_nas_tmp'); GJS.flush().then(function () { location.reload(); }); }
    }).catch(function () {});
  }, 15000);
}
function nasGetState() {
  return nasFetch('api/state').then(function (r) {
    if (r.status === 401) {
      var k = prompt('NAS 접속 키를 넣어 주세요.\n(NAS 설치 때 정한 키입니다. 이 PC에서는 한 번만 묻습니다.)');
      if (!k) throw new Error('key'); NAS.key = k.trim(); localStorage.setItem('gj_nas_key', NAS.key); return nasGetState();
    }
    if (!r.ok) throw new Error('state ' + r.status);
    var rev = r.headers.get('X-Rev') || '';
    return r.text().then(function (t) { return { rev: rev, srv: t && t !== 'null' ? JSON.parse(t) : null }; });
  });
}
function nasFirst() {   // 화면을 열 때: NAS 자료를 이 PC에 받음 (전에 못 올린 것이 남아 있으면 합침)
  return nasGetState().then(function (o) {
    NAS.on = true; NAS.lastOk = Date.now(); NAS.rev = o.rev;
    var loc = null; try { loc = JSON.parse(GJS.get(APP.key) || 'null'); } catch (e) {}
    var pend = localStorage.getItem('gj_nas_pending') === '1';
    if (!o.srv) { NAS.base = null; NAS.first = true; NAS.emptyNew = !loc; return; }   // NAS가 비어 있음 → 이 PC 자료(없으면 새로)를 올림
    var use = o.srv;
    if (pend && loc && loc.v === o.srv.v) { use = nasMerge3(null, loc, o.srv); NAS.first = true; }   // 끊긴 동안 고친 것
    NAS.base = o.srv;
    GJS.set(APP.key, JSON.stringify(use));
  });
}
var NAS_REAL = false;   // 운영판 묶음에서 true로 바뀜: 빈 NAS에 체험 자료가 들어가지 않게 묻지 않고 빈 회사로 시작
function nasStart() {
  if (!NAS.on) return;
  var _save = save;
  save = function () { _save(); if (!GJS.ro) nasSoon(); };   // 저장할 때마다 이 PC에 + NAS로
  NAS.saveLocal = _save;
  if (NAS.emptyNew && (NAS_REAL ? (alert('NAS가 비어 있습니다. 처음 설치한 것 같습니다.\n우리 회사 자료로 새로 시작합니다. (설정 → 처음 자료 넣기)'), true) : confirm('NAS가 비어 있습니다. 처음 설치한 것 같습니다.\n\n[확인] 우리 회사 자료로 새로 시작 (빈 상태 — 설정 → 처음 자료 넣기)\n[취소] 체험 자료(가상 회사)로 둘러보기'))) {
    S.r = { _line: R('_line'), _user: [] }; S.demo = false; S.co = { name: '우리 회사', addr: '', industry: '', lineWord: '작업반', mode: S.co.mode || 'job', opts: { lot: true, sec: true, acct: false } };   // 체험 회사의 대표·사업자번호·전화가 실제 서류에 찍히지 않게 회사 정보를 비움
    localStorage.removeItem(APP.meKey); _save(); NAS.reloadAfter = true;
  }
  if (NAS.first || localStorage.getItem('gj_nas_pending') === '1') nasSoon();
  setInterval(nasPoll, 12000);
  window.addEventListener('online', function () { nasPoll(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) nasPoll(); });
  window.addEventListener('beforeunload', function (e) { if (NAS.timer || NAS.pushing) { nasPush(); e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('focusout', function () { setTimeout(function () { if (NAS.stale && !nasBusyUi()) { NAS.stale = false; render(); } }, 300); });
  nasBadge();
}
function nasSoon() {
  localStorage.setItem('gj_nas_pending', '1');
  clearTimeout(NAS.timer); NAS.timer = setTimeout(nasPush, 600); nasBadge();
}
function nasPush() {
  clearTimeout(NAS.timer); NAS.timer = 0;
  if (NAS.pushing) { NAS.again = true; return; }
  NAS.pushing = true; var body = JSON.stringify(S);
  nasGz(body).then(function (z) {   // 줄여서 보냄 (몇 년 치 자료도 사내망에 부담 없게)
    var h = { 'Content-Type': 'application/json', 'If-Match': NAS.rev }; if (z) h['Content-Encoding'] = 'gzip';
    return nasFetch('api/state', { method: 'PUT', headers: h, body: z || body });
  }).then(function (r) {
    if (r.status === 409) return r.text().then(function (t) { diagAdd('두 PC가 같은 때 고침 (합침)'); nasMerge(JSON.parse(t), r.headers.get('X-Rev') || ''); NAS.again = true; });
    if (r.status === 401) { diagAdd('NAS 접속 키 틀림'); localStorage.removeItem('gj_nas_key'); if (!NAS.needKey) toast('NAS 접속 키가 바뀌었습니다. 왼쪽 아래 빨간 칸을 눌러 새 키를 넣어 주세요.'); NAS.needKey = true; throw new Error('key'); }
    if (!r.ok) throw new Error('put ' + r.status);
    return r.json().then(function (j) {
      NAS.rev = j.rev; NAS.base = JSON.parse(body); NAS.off = false; NAS.retry = 0; NAS.lastOk = Date.now();
      if (JSON.stringify(S) === body) localStorage.setItem('gj_nas_pending', '0');
      if (NAS.reloadAfter) { NAS.reloadAfter = false; GJS.flush().then(function () { location.hash = 'setup'; location.reload(); }); }
    });
  }).catch(function () {
    if (!NAS.off) diagAdd('NAS로 올리기 실패 (끊김)');
    NAS.off = true; NAS.retry = Math.min((NAS.retry || 0) + 1, 6);
    clearTimeout(NAS.rt); if (!NAS.needKey) NAS.rt = setTimeout(nasPush, 3000 * NAS.retry);   // 키가 틀리면 새 키를 넣을 때까지 기다림   // 끊김: 이 PC에 보관하고 잠시 뒤 다시
  }).then(function () {
    NAS.pushing = false; nasBadge();
    if (NAS.again && !NAS.off) { NAS.again = false; nasPush(); }
  });
}
function nasGz(s) {   // gzip으로 줄이기 (브라우저가 못 하면 그대로)
  if (typeof CompressionStream === 'undefined' || s.length < 4096) return Promise.resolve(null);
  try { return new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer().catch(function () { return null; }); } catch (e) { return Promise.resolve(null); }
}
function nasPoll() {   // 다른 PC가 바꿨는지 보고 받아 옴
  if (!NAS.on || NAS.pushing || NAS.timer) return;
  nasFetch('api/rev').then(function (r) { if (r.status === 401) { NAS.needKey = true; throw 0; } if (!r.ok) throw 0; NAS.needKey = false; return r.json(); }).then(function (j) {
    var wasOff = NAS.off; NAS.off = false; NAS.lastOk = Date.now();
    if (wasOff && localStorage.getItem('gj_nas_pending') === '1') { nasPush(); return; }
    if (!j.rev || j.rev === NAS.rev) { nasBadge(); return; }
    return nasGetState().then(function (o) {
      if (NAS.pushing || NAS.timer) return;
      var mine = JSON.stringify(S) !== JSON.stringify(NAS.base);
      nasMerge(o.srv, o.rev);
      if (mine) nasPush();
    });
  }).catch(function () { NAS.off = true; nasBadge(); });
}
function nasBusyUi() {
  var a = document.activeElement;
  return !!document.getElementById('mdl') || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
}
function nasMerge(srv, rev) {
  if (!srv) return;
  var meId = (typeof ME !== 'undefined' && ME) ? ME.id : '';
  S = nasMerge3(NAS.base, S, srv); NAS.base = srv; NAS.rev = rev;
  if (NAS.saveLocal) NAS.saveLocal(); else GJS.set(APP.key, JSON.stringify(S));
  if (typeof DATA_VER !== 'undefined') DATA_VER++;
  if (meId && typeof userOf === 'function') { var u = userOf(meId); if (u) ME = u; }
  if (nasBusyUi()) { NAS.stale = true; nasBadge(); } else render();
}
function nasIdx(a) { var m = {}; (a || []).forEach(function (x) { if (x && x.id != null) m[x.id] = x; }); return m; }
function nasJ(o) { return JSON.stringify(o === undefined ? null : o); }
// 세 갈래 합치기: base(지난번 맞춘 NAS 자료) · loc(이 PC) · srv(지금 NAS)
//  - 이 PC에서 바꾼 줄만 이 PC 것으로, 양쪽이 같은 줄을 바꿨으면 나중에 고친 것(up)
//  - 이 PC에서 지운 줄은 NAS에서 그 뒤 안 바뀌었을 때만 지움
//  - 설정(cfg·co)은 칸 단위로
function nasMerge3(b, l, s) {
  b = b || {}; var out = JSON.parse(JSON.stringify(s));
  Object.keys(l).forEach(function (k) { if (k !== 'r' && nasJ(l[k]) !== nasJ(b[k])) out[k] = l[k]; });
  ['cfg', 'co'].forEach(function (k) {
    if (!l[k] || !s[k] || typeof l[k] !== 'object') return;
    var o = JSON.parse(JSON.stringify(s[k])), bk = b[k] || {};
    Object.keys(l[k]).forEach(function (kk) { if (nasJ(l[k][kk]) !== nasJ(bk[kk])) o[kk] = l[k][kk]; });
    Object.keys(bk).forEach(function (kk) { if (!(kk in l[k]) && nasJ(bk[kk]) === nasJ(s[k][kk])) delete o[kk]; });
    out[k] = o;
  });
  out.r = out.r || {}; var br = b.r || {}, lr = l.r || {};
  Object.keys(lr).forEach(function (c) {
    var bm = nasIdx(br[c]), sa = (out.r[c] || []).slice(), sm = nasIdx(sa), la = lr[c] || [], lm = nasIdx(la);
    la.forEach(function (x) {
      if (!x) return;
      if (x.id == null) { var xj = nasJ(x); if (!sa.some(function (y) { return nasJ(y) === xj; }) && !(br[c] || []).some(function (y) { return nasJ(y) === xj; })) sa.push(x); return; }
      var bx = bm[x.id]; if (bx && nasJ(bx) === nasJ(x)) return;   // 이 PC에서 안 바꾼 줄
      var sx = sm[x.id]; if (!sx) { if (!bx) sa.push(x); return; }   // NAS에서 지운 줄은 되살리지 않음(이 PC가 안 바꿨으면)
      var sChg = !bx || nasJ(bx) !== nasJ(sx);
      if (!sChg || String(x.up || x.at || '') >= String(sx.up || sx.at || '')) sa[sa.indexOf(sx)] = x;
    });
    Object.keys(bm).forEach(function (id) { if (!lm[id] && sm[id] && nasJ(sm[id]) === nasJ(bm[id])) { var i = sa.indexOf(sm[id]); if (i >= 0) sa.splice(i, 1); } });
    out.r[c] = sa;
  });
  return out;
}
function nasBadge() {
  if (!NAS.on) return;
  var el = document.getElementById('nasB');
  if (!el) { el = document.createElement('div'); el.id = 'nasB'; el.onclick = function () { if (NAS.needKey) { var k = prompt('NAS 접속 키를 넣어 주세요.'); if (k) { NAS.key = k.trim(); localStorage.setItem('gj_nas_key', NAS.key); NAS.needKey = false; NAS.retry = 0; nasPush(); } return; } if (NAS.stale) { NAS.stale = false; render(); } else go('setup/net'); }; document.body.appendChild(el); }
  var st = NAS.needKey ? ['bad', 'NAS 접속 키가 바뀌었습니다 — 눌러서 새 키 넣기 (고친 내용은 이 PC에 보관 중)'] : NAS.off ? ['bad', 'NAS 연결 끊김 — 이 PC에 보관 중, 다시 연결되면 자동으로 올림'] : NAS.stale ? ['warn', '다른 자리에서 바뀐 내용이 있습니다 — 눌러서 새로 보기'] : (NAS.timer || NAS.pushing) ? ['', 'NAS에 저장 중…'] : ['ok', 'NAS 저장됨'];
  el.className = st[0]; el.textContent = st[1];
}
// 올린 파일: NAS의 data/files 로 (없으면 이 PC 브라우저 저장소에서 찾음 — NAS 쓰기 전에 올린 것)
if (typeof arPut === 'function') (function () {
  var _put = arPut, _get = arGet, _del = arDel;
  arPut = function (k, v) {
    if (!NAS.on) return _put(k, v);
    var isB = typeof Blob !== 'undefined' && v instanceof Blob;
    return nasFetch('api/file/' + encodeURIComponent(k), { method: 'PUT', headers: { 'Content-Type': isB ? (v.type || 'application/octet-stream') : 'application/json', 'X-Kind': isB ? 'blob' : 'json', 'X-Name': isB && v.name ? encodeURIComponent(v.name) : '' }, body: isB ? v : JSON.stringify(v) })
      .then(function (r) { if (r.status === 413) { var e = new Error('파일이 너무 큽니다 — NAS 설정 한도(기본 60MB)를 넘습니다'); e.big = 1; throw e; } if (!r.ok) throw new Error('NAS에 파일을 저장하지 못했습니다 (' + r.status + ')'); })
      .catch(function (e) { if (e.big) { toast(e.message); throw e; } toast('NAS 연결이 끊겨 이 PC에 임시 보관했습니다. 연결되면 설정 → 사내망에서 「이 PC 파일 NAS로 올리기」'); localStorage.setItem('gj_nas_files', '1'); return _put(k, v); });
  };
  arGet = function (k) {
    if (!NAS.on) return _get(k);
    return nasFetch('api/file/' + encodeURIComponent(k)).then(function (r) {
      if (r.status === 404) return _get(k);
      if (!r.ok) throw new Error('NAS 파일 ' + r.status);
      if (r.headers.get('X-Kind') === 'json') return r.json();
      var n = decodeURIComponent(r.headers.get('X-Name') || '');
      return r.blob().then(function (b) { return n ? new File([b], n, { type: b.type }) : b; });
    }).catch(function () { return _get(k); });
  };
  arDel = function (k) {
    if (!NAS.on) return _del(k);
    return Promise.all([nasFetch('api/file/' + encodeURIComponent(k), { method: 'DELETE' }).catch(function () {}), _del(k).catch(function () {})]);
  };
  NAS.localGet = _get; NAS.localDel = _del;
})();
function nasUpFiles() {   // 이 PC 브라우저에만 있던 파일을 NAS로 (옮긴 뒤 이 PC 사본은 지움)
  var ks = [];
  L('arch').forEach(function (x) { (x.parts || []).forEach(function (p, k) { ks.push('f:' + x.id + ':' + k); }); ks.push('t:' + x.id); });
  var n = 0, i = 0;
  toast('파일 ' + ks.length + '개를 확인합니다…');
  return ks.reduce(function (pr, k) {
    return pr.then(function () {
      return NAS.localGet(k).then(function (v) {
        if (v === undefined || v === null) return;
        return arPut(k, v).then(function () { n++; return NAS.localDel(k); });
      }).catch(function () {}).then(function () { i++; });
    });
  }, Promise.resolve()).then(function () { localStorage.removeItem('gj_nas_files'); toast('NAS로 옮긴 파일 ' + n + '개'); render(); });
}
function nasBackupNow() {
  toast('NAS에 백업을 만드는 중…');
  nasFetch('api/backup', { method: 'POST' }).then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw 0; toast('백업을 만들었습니다: ' + j.name); nasInfo(); }).catch(function () { toast('백업 실패 — NAS 연결을 확인하세요'); });
}
function nasInfo() { return fetch('api/ping', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (p) { NAS.info = p; if (location.hash.indexOf('setup') >= 0 && !nasBusyUi()) render(); }).catch(function () {}); }
function nasSetHtml() {
  if (!NAS.on) {
    return '<div class="card"><h3>' + ic('layers') + 'NAS 서버</h3><div class="sub">지금은 이 PC(브라우저)에만 저장합니다. 회사 NAS에 「팩토리ONE NAS 서버」를 설치하면 모든 PC·휴대폰이 같은 자료를 쓰고, 매일 자동 백업됩니다. 설치 방법: 팩토리ONE 폴더의 <b>nas\\NAS_설치안내.html</b></div></div>';
  }
  var p = NAS.info || {}, d = p.disk || {}, ago = Math.round((Date.now() - NAS.lastOk) / 1000);
  var bd = p.backup ? dayDiff(p.backup.slice(0, 10), today()) : 999;
  return '<div class="card"><h3>' + ic('layers') + 'NAS 서버 <span class="tag ' + (NAS.off ? 'bad' : 'ok') + '">' + (NAS.off ? '연결 끊김' : '연결됨') + '</span></h3>' +
    '<div class="tw"><table class="t"><tbody>' +
    '<tr><td>NAS 이름·주소</td><td>' + esc(p.host || '') + ' · ' + esc(location.host) + '</td></tr>' +
    '<tr><td>마지막 확인</td><td>' + (ago < 90 ? ago + '초 전' : Math.round(ago / 60) + '분 전') + (localStorage.getItem('gj_nas_pending') === '1' ? ' · <b style="color:#B42318">아직 못 올린 내용 있음</b>' : ' · 모두 올라감') + '</td></tr>' +
    '<tr><td>자동 백업 (매일 새벽 2시)</td><td>' + (p.backup ? esc(p.backup) + (bd > 1 ? ' <span class="tag bad">' + bd + '일 지남</span>' : ' <span class="tag ok">정상</span>') : '<span class="tag warn">아직 없음</span>') + '</td></tr>' +
    '<tr><td>NAS 남은 공간</td><td>' + (d.free_gb != null ? d.free_gb + 'GB / ' + d.total_gb + 'GB' + (d.free_gb < 20 ? ' <span class="tag bad">부족</span>' : '') : '') + '</td></tr>' +
    '<tr><td>프로그램 판</td><td>' + esc(p.ver || '') + (p.key ? ' · 접속 키 사용' : ' · 사내망만 허용') + '</td></tr>' +
    '</tbody></table></div><div class="row" style="margin-top:10px"><button class="btn pri" onclick="nasBackupNow()">' + ic('down') + '지금 백업</button>' +
    '<button class="btn" onclick="nasUpFiles()">' + ic('arru') + '이 PC에 있던 파일 NAS로 올리기</button><button class="btn" onclick="nasInfo()">새로 확인</button></div>' +
    '<div class="sub" style="margin-top:6px">자료는 NAS의 팩토리ONE\\nas\\data, 백업은 nas\\backup 에 있습니다. 저장할 때마다 시간별 사본(data\\hist)도 남깁니다. NAS가 잠깐 꺼져도 이 PC에 보관했다가 다시 연결되면 자동으로 올립니다.</div></div>';
}

// 점검 보고서 (2026-12-24): 현장에서 안 될 때 Claude·만든 사람에게 보낼 것. 자료 내용 없이 종류·횟수·개수만
function diagRows() { var d = {}; try { d = JSON.parse(localStorage.getItem(DIAG_K) || '{}'); } catch (e) {} return Object.keys(d).map(function (k) { return [k, d[k].n, d[k].first, d[k].last]; }).sort(function (a, b) { return b[3] < a[3] ? -1 : 1; }); }
function diagText() {
  var ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '', br = /Edg\/(\d+)/.test(ua) ? '엣지 ' + RegExp.$1 : /Chrome\/(\d+)/.test(ua) ? '크롬 ' + RegExp.$1 : /Firefox\/(\d+)/.test(ua) ? '파이어폭스 ' + RegExp.$1 : '그 밖';
  var where = typeof location === 'undefined' ? '-' : /github\.io$/i.test(location.hostname) ? '공개 체험판' : NAS.on ? 'NAS' : NAS.tmp ? 'NAS 꺼짐 — 이 PC에 임시로 적는 중' : /^https?:$/.test(location.protocol) ? '서버 (NAS 아님)' : '이 PC 파일';
  var L1 = ['팩토리ONE 점검 보고서', '※ 자료 내용·이름·금액은 들어 있지 않습니다. 오류 종류와 횟수, 자료 개수만 있습니다.', '',
    '만든 때: ' + (typeof today === 'function' ? today() : '') + ' ' + new Date().toTimeString().slice(0, 5),
    '판 번호: ' + APP_VER, '쓰는 곳: ' + where, '브라우저: ' + br,
    '화면 크기: ' + (typeof screen !== 'undefined' ? screen.width + '×' + screen.height : '-'),
    'NAS: ' + (NAS.on || NAS.tmp ? (NAS.off ? '끊김' : '연결됨') : '안 씀') + ' · 못 올린 것: ' + (localStorage.getItem('gj_nas_pending') === '1' ? '있음' : '없음'),
    '이 창 읽기만: ' + (GJS.ro ? '예' : '아니오') + (GJS.err ? ' · 마지막 저장 실패 있음' : ''), '', '[자료 개수]'];
  var r = (S && S.r) || {}; Object.keys(r).sort().forEach(function (c) { if (Array.isArray(r[c]) && r[c].length) L1.push(c + ': ' + r[c].length); });
  L1.push('', '[오류 종류 · 횟수 · 처음 · 마지막]');
  var rows = diagRows(); if (!rows.length) L1.push('없음');
  rows.forEach(function (x) { L1.push(x[0] + ' · ' + x[1] + '번 · ' + x[2] + ' · ' + x[3]); });
  return L1.join('\r\n');
}
function diagDown() {
  var t = diagText(), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/plain;charset=utf-8' }));
  a.download = '팩토리ONE_점검보고서_' + today() + '.txt'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function diagClear() { if (!confirm('점검 기록(오류 횟수)을 비울까요? 자료는 지워지지 않습니다.')) return; localStorage.removeItem(DIAG_K); render(); }
function diagHtml() {
  var rows = diagRows(), n = rows.reduce(function (a, x) { return a + x[1]; }, 0);
  return '<div class="card"><h3>' + ic('alert') + '점검 보고서 <span class="tag ' + (n ? 'bad' : 'ok') + '">' + (n ? '오류 ' + n + '번' : '오류 없음') + '</span></h3>' +
    '<div class="sub" style="margin-bottom:8px">현장에서 안 되는 일이 있으면 「보고서 받기」를 눌러 파일을 보내 주세요. 자료 내용·이름·금액은 들어 있지 않고, 오류 종류와 횟수, 자료 개수만 들어 있습니다. 판 번호: <b>' + esc(APP_VER) + '</b></div>' +
    (rows.length ? '<table class="tbl"><tr><th>오류 종류</th><th>횟수</th><th>처음</th><th>마지막</th></tr>' + rows.slice(0, 12).map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + x[1] + '</td><td class="sub">' + esc(x[2]) + '</td><td class="sub">' + esc(x[3]) + '</td></tr>'; }).join('') + '</table>' : '') +
    '<div class="bar" style="margin-top:8px"><button class="btn pri" onclick="diagDown()">보고서 받기</button>' + (rows.length ? ' <button class="btn" onclick="diagClear()">기록 비우기</button>' : '') + '</div></div>';
}
