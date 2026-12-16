/* NAS 장부 (c) 2026 이상호 — 「NAS 처음 설정 도우미」로 고른 NAS 엑셀 장부를 읽기만 해서 보여 줌.
   · NAS 지켜보기(NAS연결도우미\watch.py)가 공장ONE\NAS받음 에 꾸러미를 만들고, 이 PC 서버(/api/nasin/)가 내줌.
   · 팩토리ONE의 수주·재고 기록과 섞지 않음(저장하지 않고 열 때마다 새로 읽음). 칸 짝이 틀려도 실제 기록이 망가지지 않게.
   · 품번 한눈에 보기에 「NAS 장부」 칸으로도 나옴. */
var NB = { idx: null, packs: {}, kind: '', q: '', err: '' };
var NB_KINDS = ['견적', '수주', '납품', '외주', '소재', '기초재고', '작업일보', '작업 계획', '품목'];

function nbGet(name) {
  return fetch('api/nasin/' + encodeURIComponent(name), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
}
function nbLoad() {   // 목록 → 바뀐 꾸러미만 다시 읽음
  if (!(window.GJ_PC || window.GJ_NAS)) return Promise.reject(new Error('pc'));
  return nbGet('목록.json').then(function (ix) {
    NB.idx = ix; var fs = ix.files || {}, need = Object.keys(fs).filter(function (k) { var p = NB.packs[k]; return !p || p.ver !== fs[k].ver; });
    Object.keys(NB.packs).forEach(function (k) { if (!fs[k]) delete NB.packs[k]; });
    return Promise.all(need.map(function (k) { return nbGet(fs[k].pack).then(function (b) { NB.packs[k] = b; }).catch(function () { }); }));
  });
}
function nbRows(kind, q) {
  var out = []; q = (q || '').toLowerCase().replace(/\s/g, '');
  Object.keys(NB.packs).forEach(function (k) {
    var p = NB.packs[k]; if (kind && p.kind !== kind) return;
    p.rows.forEach(function (r) {
      if (q && (Object.keys(r).filter(function (c) { return c[0] !== '_'; }).map(function (c) { return String(r[c]); }).join(' ') + ' ' + (r._pn || []).join(' ') + ' ' + Object.keys(r._o || {}).map(function (c) { return r._o[c]; }).join(' ')).toLowerCase().replace(/\s/g, '').indexOf(q) < 0) return;
      out.push({ p: p, r: r });
    });
  });
  return out;
}
function nbCodeRows(code) {   // 품번이 같은 줄: 칸 「품번」이 같거나, 줄 안에 그 품번(8자리 등)이 들어 있는 것 (「프로젝트번호_품번」 같은 칸도)
  var c = String(code || '').replace(/\s/g, '').toUpperCase(), out = [];
  Object.keys(NB.packs).forEach(function (k) {
    var p = NB.packs[k];
    p.rows.forEach(function (r) {
      if (String(r.code || '').replace(/\s/g, '').toUpperCase() === c || (r._pn || []).indexOf(c) >= 0) out.push({ p: p, r: r });
    });
  });
  return out;
}
function nbCols(rows) {   // 값이 하나라도 있는 칸만, 설정에 적힌 순서대로. 맞춘 칸이 2개 이하이면 엑셀 원래 칸 이름 그대로
  var names = rows[0] ? rows[0].p.names : {}, keys = Object.keys(names);
  var cols = keys.filter(function (k) { return !/^(작업자|담당|성명|이름|검사자|확인자|작성자)/.test(names[k] || '') && rows.some(function (x) { return x.r[k] !== '' && x.r[k] != null; }); }).map(function (k) { return [k, names[k]]; });
  if (cols.length <= 2 && rows.some(function (x) { return x.r._o; })) {
    var seen = {}, oc = [];
    rows.forEach(function (x) { Object.keys(x.r._o || {}).forEach(function (n) { if (!seen[n] && !/^(작업자|담당|성명|이름|검사자|확인자|작성자)/.test(n)) { seen[n] = 1; oc.push(['_o.' + n, n]); } }); });
    return oc.slice(0, 12);
  }
  return cols;
}
function nbVal(r, k) { return k.indexOf('_o.') === 0 ? (r._o || {})[k.slice(3)] || '' : r[k]; }
function nbTable(rows, withKind, max) {
  if (!rows.length) return empty('맞는 줄이 없습니다');
  var groups = {}; rows.forEach(function (x) { (groups[x.p.kind] || (groups[x.p.kind] = [])).push(x); });
  return Object.keys(groups).map(function (kd) {
    var g = groups[kd], cols = nbCols(g), shown = g.slice(0, max || 300);
    return (withKind ? '<h3 style="margin:14px 0 6px">' + esc(kd) + ' <span class="sub">' + g.length + '줄</span></h3>' : '') +
      '<div class="tw"><table class="t"><thead><tr>' + cols.map(function (c) { return '<th>' + esc(c[1]) + '</th>'; }).join('') + '<th>NAS 파일</th></tr></thead><tbody>' +
      shown.map(function (x) { return '<tr>' + cols.map(function (c) { var v = nbVal(x.r, c[0]); return '<td' + (/^-?[\d,.]+$/.test(v) ? ' class="n"' : '') + '>' + esc(v) + '</td>'; }).join('') + '<td class="sub">' + esc(x.p.folder + '\\' + x.p.file) + ' · ' + x.r._r + '줄</td></tr>'; }).join('') +
      '</tbody></table></div>' + (g.length > shown.length ? '<div class="sub">앞 ' + shown.length + '줄만 보입니다. 찾기로 좁혀 주세요.</div>' : '');
  }).join('');
}

V.nasbook = function () {
  if (!(window.GJ_PC || window.GJ_NAS)) return { title: 'NAS 장부', html: empty('이 화면은 회사 업무 PC의 팩토리ONE(이 PC 앱)에서만 열립니다.') };
  var h = '<div class="note">「NAS 처음 설정 도우미」로 고른 NAS 엑셀 장부를 <b>읽기만</b> 해서 보여 줍니다. 팩토리ONE 기록과 섞지 않습니다. NAS 파일이 바뀌면 지켜보기가 그 파일만 다시 읽습니다.</div>' +
    '<div class="bar"><select id="nbK" onchange="NB.kind=this.value;nbDraw()"><option value="">모든 장부</option>' + NB_KINDS.map(function (k) { return '<option' + (NB.kind === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>' +
    '<input type="search" id="nbQ" placeholder="품번·거래처·로트" value="' + esc(NB.q) + '" onkeydown="if(event.key===\'Enter\'){NB.q=this.value;nbDraw()}" style="max-width:240px">' +
    '<button class="btn" onclick="NB.q=document.getElementById(\'nbQ\').value;nbDraw()">' + ic('search') + '찾기</button>' +
    '<button class="btn" onclick="nbRefresh()">' + ic('down') + '새로 읽기</button><button class="btn" onclick="nbCsv()">' + ic('down') + 'CSV</button></div>' +
    '<div id="nbBox">' + empty('NAS 장부를 불러오는 중입니다') + '</div>';
  return { title: 'NAS 장부', html: h, after: nbRefresh };
};
function nbRefresh() {
  nbLoad().then(nbDraw).catch(function (e) {
    var b = document.getElementById('nbBox'); if (!b) return;
    b.innerHTML = empty(String(e.message) === '404' ? 'NAS 장부가 아직 없습니다. 「NAS 처음 설정 도우미」로 설정하고 「NAS 지켜보기」를 켜 주세요.' : 'NAS 장부를 읽지 못했습니다 (' + esc(e.message) + ')');
  });
}
function nbDraw() {
  var b = document.getElementById('nbBox'); if (!b || !NB.idx) return;
  var fs = NB.idx.files || {}, by = {};
  Object.keys(fs).forEach(function (k) { var f = fs[k]; (by[f.kind] || (by[f.kind] = { n: 0, f: 0 })); by[f.kind].n += f.n; by[f.kind].f++; });
  var sum = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-bottom:10px">' +
    NB_KINDS.filter(function (k) { return by[k]; }).map(function (k) { return '<a class="card" style="cursor:pointer;padding:8px 10px;margin:0' + (NB.kind === k ? ';border-color:#1E3A4C' : '') + '" onclick="NB.kind=\'' + k + '\';document.getElementById(\'nbK\').value=\'' + k + '\';nbDraw()"><div class="sub">' + k + '</div><b>' + num(by[k].n) + '줄</b> <span class="sub">파일 ' + by[k].f + '</span></a>'; }).join('') + '</div>' +
    '<div class="sub" style="margin-bottom:8px">마지막으로 읽은 때 ' + esc(NB.idx.at || '') + '</div>';
  b.innerHTML = sum + '<div class="card">' + nbTable(nbRows(NB.kind, NB.q), true) + '</div>';
}
function nbCsv() {
  var rows = nbRows(NB.kind, NB.q); if (!rows.length) return toast('내려받을 줄이 없습니다');
  var cols = nbCols(rows);
  csvDown('NAS장부_' + (NB.kind || '전체') + '_' + today(), [['장부'].concat(cols.map(function (c) { return c[1]; })).concat(['NAS 파일', '줄'])].concat(
    rows.map(function (x) { return [x.p.kind].concat(cols.map(function (c) { return nbVal(x.r, c[0]) || ''; })).concat([x.p.folder + '\\' + x.p.file, x.r._r]); })));
}
function nbPartFill(code) {   // 품번 한눈에 보기 안의 「NAS 장부」 칸
  var b = document.getElementById('pvNas'); if (!b) return;
  if (!(window.GJ_PC || window.GJ_NAS)) { b.innerHTML = empty('NAS 장부는 회사 업무 PC에서만 보입니다.'); return; }
  nbLoad().then(function () { var rows = nbCodeRows(code), c = document.getElementById('pvNasN'); if (c) c.textContent = rows.length + '줄'; b.innerHTML = nbTable(rows, true, 100); })
    .catch(function () { b.innerHTML = empty('NAS 장부가 아직 없습니다.'); });
}
