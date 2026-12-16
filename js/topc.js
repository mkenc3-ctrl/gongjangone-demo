// 팩토리ONE © 2026 이상호 — 「내 PC로 보내기」 (검사ONE과 같은 이름·방식)
// 직원 누구나: 고른 문서를 그 사람 PC에 내려받기만 한다. 메일·인터넷으로 보내지 않는다. 승인 없음.
// 누가·어떤 문서·언제·몇 개는 저절로 기록(앞 기록의 지문을 이어 적어 고치면 드러남). 방산 표시 문서만 한 번 묻는다.
'use strict';
var TP = { srv: null };
function tpSrv() { return TP.srv != null ? TP.srv : (typeof GJ_PC !== 'undefined' || (typeof NAS !== 'undefined' && NAS.on)); }
function tpHash(s) { var a = 5381, b = 52711, i = String(s).length; while (i--) { var c = String(s).charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
function tpRecBody(r) { return [r.at, r.by, r.byName, r.no, r.name, r.n, r.def ? 1 : 0].join('|'); }
function tpLog(o) {   // o: {no, name, n, def}
  var a = R('sendlog'), prev = a.length ? a[a.length - 1].h : '';
  var r = { id: uid('sl'), at: nowIso(), by: ME ? ME.id : '', byName: ME ? ME.name : '', no: String(o.no || '').slice(0, 60), name: String(o.name || '').slice(0, 120), n: o.n || 1, def: !!o.def };
  r.h = tpHash(prev + tpRecBody(r));
  a.push(r); save();   // put을 쓰지 않음 (고친 날짜가 붙지 않게, 덧붙이기만)
  if (tpSrv() && typeof nasFetch === 'function') nasFetch('api/topc/log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 누가: r.byName, 번호: r.no, 이름: r.name, 개수: r.n, 방산: r.def }) }).catch(function () { });
  return r;
}
function tpChain(a) { var h = ''; for (var i = 0; i < a.length; i++) { h = tpHash(h + tpRecBody(a[i])); if (a[i].h !== h) return false; } return true; }
var TP_ASK = '방산 자료입니다. 내 PC로 보내시겠습니까?';
function toPC(o) {   // o: {no, name, def, files: [{name, blob}]} → 내려받기 + 기록
  var fs = (o.files || []).filter(function (f) { return f && f.blob; });
  if (!fs.length) { toast('보낼 파일이 없습니다'); return false; }
  if (o.def && !confirm(TP_ASK)) return false;
  fs.forEach(function (f) { var a = document.createElement('a'); a.href = URL.createObjectURL(f.blob); a.download = f.name; document.body.appendChild(a); a.dataset.tp = '1'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); });
  tpLog({ no: o.no, name: o.name, n: fs.length, def: o.def });
  toast('내 PC로 보냈습니다 (' + fs.length + '개) · 기록에 남았습니다');
  return true;
}
function tpDef(x) { return !!(x && (x.def || (typeof secMode === 'function' && secMode() && typeof secLvOf === 'function' && secLvOf(x) === '2'))); }

/* ---------- 기존 자료: 「내려받기」 → 「내 PC로 보내기」 ---------- */
if (typeof arDown === 'function') arDown = function (id) {
  var x = byId('arch', id); if (!x) return;
  Promise.all((x.parts || []).map(function (p, k) { return arGet('f:' + id + ':' + k).then(function (b) { return { name: (x.parts.length > 1 ? x.title + '_' + (k + 1) + '_' : '') + p.name, blob: b }; }, function () { return null; }); }))
    .then(function (fs) { toPC({ no: id, name: x.title, def: tpDef(x), files: fs }); });
};
document.addEventListener('click', function (e) {   // 화면 안 「내려받기」 고리(한글·엑셀 원본)도 같은 길로
  var a = e.target.closest && e.target.closest('#arBody a[download]'); if (!a || a.dataset.tp) return;
  var m = (location.hash || '').match(/^#archive\/v\/(.+)/), x = m && byId('arch', m[1]);
  if (x && tpDef(x) && !confirm(TP_ASK)) { e.preventDefault(); return; }
  tpLog({ no: m ? m[1] : '', name: (x ? x.title + ' · ' : '') + a.getAttribute('download'), n: 1, def: tpDef(x) });
}, true);

/* ---------- 관리자: 보낸 기록 (자료 배포대장 대신) ---------- */
V.sendlog = function () {
  var h = '<div class="card"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">내 PC로 보낸 기록</h3><div class="sub">누가·어떤 문서·언제·몇 개. 고치거나 지울 수 없습니다 (자료 배포대장 대신 씀).</div></div>' +
    '<button class="btn sm" onclick="tpCsv()">' + ic('down') + '엑셀로 받기</button></div><div id="tpList" class="sub" style="margin-top:10px">불러오는 중…</div></div>';
  return { title: '보낸 기록', html: h, after: tpDraw };
};
function tpRows() {
  if (!tpSrv() || typeof nasFetch !== 'function') return Promise.resolve({ rows: R('sendlog').slice().reverse(), ok: tpChain(R('sendlog')), where: '이 기기' });
  return nasFetch('api/topc/log').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
    return { rows: j.목록.map(function (x) { return { at: x.때, byName: x.누가, no: x.번호, name: x.이름, n: x.개수, def: x.방산 }; }), ok: j.이어짐, where: '서버' };
  }).catch(function () { return { rows: R('sendlog').slice().reverse(), ok: tpChain(R('sendlog')), where: '이 기기' }; });
}
function tpDraw() {
  tpRows().then(function (o) {
    TP.last = o.rows; var el = document.getElementById('tpList'); if (!el) return;
    el.className = '';
    el.innerHTML = '<div class="sub" style="margin-bottom:6px">' + o.where + ' 기록 ' + num(o.rows.length) + '건 · ' + (o.ok ? '기록이 끊김 없이 이어져 있습니다' : '<b style="color:#B42318">기록이 중간에 바뀐 흔적이 있습니다</b>') + '</div>' +
      (o.rows.length ? '<div style="overflow:auto"><table class="tbl"><tr><th>때</th><th>누가</th><th>문서 번호</th><th>문서</th><th>개수</th><th>방산</th></tr>' +
        o.rows.slice(0, 500).map(function (r) { return '<tr><td>' + esc(String(r.at || '').replace('T', ' ').slice(0, 16)) + '</td><td>' + esc(r.byName) + '</td><td>' + esc(r.no) + '</td><td>' + esc(r.name) + '</td><td>' + r.n + '</td><td>' + (r.def ? '<span class="tag bad">방산</span>' : '') + '</td></tr>'; }).join('') + '</table></div>' : empty('아직 보낸 기록이 없습니다'));
  });
}
function tpCsv() {
  var q = function (s) { s = String(s == null ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  var s = '﻿때,누가,문서 번호,문서,개수,방산\n' + (TP.last || []).map(function (r) { return [String(r.at || '').replace('T', ' ').slice(0, 19), r.byName, r.no, r.name, r.n, r.def ? '예' : ''].map(q).join(','); }).join('\n');
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv' })); a.download = '내PC로보낸기록_' + today() + '.csv'; a.click();
}
NAV.splice(NAV.findIndex(function (n) { return n[0] === 'secrep'; }) + 1, 0, ['sendlog', '보낸 기록', 'list', 'adm ceo', '보안']);
if (typeof GD === 'object') GD.sendlog = '직원이 「내 PC로 보내기」로 받아 간 문서 기록. 누가·무엇을·언제·몇 개. 고칠 수 없고 엑셀로 받을 수 있습니다.';
(function () {   // 화면의 「내려받기」 단추 글자를 「내 PC로 보내기」로
  var rd = render; render = function () { rd.apply(this, arguments); document.querySelectorAll('#app button[onclick^="arDown("]').forEach(function (b) { var i = b.querySelector('svg'); b.textContent = '내 PC로 보내기'; if (i) b.prepend(i); }); };
})();
