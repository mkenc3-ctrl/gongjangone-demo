// 팩토리ONE © 2026 이상호 — 품번 한눈에 보기 (2026-12-15)
// 발주처 요청: 도면 한 장(품번)을 고르면 그 품번에 관한 일이 한 화면에 — 도면·검사, 견적, 수주, 작업, 외주(보냄·받음·단가),
// 소재 입출고, 납품 단가·이력, 관련 자료. 숫자는 모두 기존 기록에서 그때 계산(따로 적지 않음). 견적만 새 묶음 'quote'.
// 결과 모양은 발주처가 정하기 전의 「보기 시안」 — 칸 순서·이름은 PV_SECT 한곳에서 바꿈.
'use strict';
var PV = { q: '', only: '' };
var PV_SECT = [['sum', '요약'], ['dwg', '도면·검사'], ['quote', '견적'], ['so', '수주'], ['wo', '작업'], ['out', '외주'], ['mat', '소재 입출고'], ['ship', '납품'], ['doc', '관련 자료'], ['nas', 'NAS 장부']];

function pvItem(code) { return L('item').find(function (i) { return i.code === code; }); }
function pvWos(code) { return L('wo').filter(function (w) { return w.code === code; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; }); }
function pvSoLines(code) {   // 수주 줄: 출하한 수량까지
  var out = [];
  L('sorder').forEach(function (o) {
    (o.lines || []).forEach(function (l, k) {
      if (l.code !== code) return;
      var shipped = 0; L('ship').forEach(function (s) { if (s.so === o.id && s.status === 'done') (s.lines || []).forEach(function (x) { if (x.li === k) shipped += +x.qty || 0; }); });
      out.push({ o: o, l: l, k: k, shipped: shipped, left: Math.max(0, (+l.qty || 0) - shipped) });
    });
  });
  return out.sort(function (a, b) { return a.o.date < b.o.date ? 1 : -1; });
}
function pvShips(it) {
  var out = [];
  L('ship').forEach(function (s) { (s.lines || []).forEach(function (l) { if (l.item === it.id) out.push({ s: s, l: l }); }); });
  return out.sort(function (a, b) { return a.s.date < b.s.date ? 1 : -1; });
}
function pvOuts(code) {
  var out = [];
  pvWos(code).forEach(function (w) { (w.steps || []).forEach(function (s) { if (s.ln === 'OUT') out.push({ w: w, s: s }); }); });
  return out;
}
function pvMat(it, ws) {   // 이 품번 작업지시로 나간 소재 + 완제품 들고 남
  var ids = {}, lots = {}; ws.forEach(function (w) { ids[w.id] = 1; if (w.lot) lots[w.lot] = 1; });
  return L('stockio').filter(function (x) { return ids[x.wo] || (x.item === it.id && x.io !== 'base'); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
}
function pvQuotes(code) { return L('quote').filter(function (q) { return q.code === code; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
function pvDocs(code) {
  var c = code.toUpperCase();
  return L('arch').filter(function (x) { return (x.name + ' ' + (x.text || '') + ' ' + (x.memo || '')).toUpperCase().indexOf(c) >= 0; });
}
function pvLastPrice(it) { var s = pvShips(it)[0]; if (s) return +s.l.price || 0; var o = pvSoLines(it.code)[0]; return o ? +o.l.price || 0 : 0; }
function pvCost(code) {   // BOM 표준 원가(로트 10개 기준, 참고)
  if (typeof bomOf !== 'function') return 0;
  var b = bomOf(code); if (!b) return 0;
  var mat = 0, lab = 0, out = 0, setup = 0;
  b.parts.forEach(function (p) { var i = byId('item', p.item) || {}; mat += (+p.qty || 0) * (+i.price || 0); });
  b.steps.forEach(function (s) { if (s.ln === 'OUT') out += +s.outPrice || 0; else { lab += (+s.cyc || 0) / 60 * lineRate(s.ln); setup += (+s.setup || 0) * lineRate(s.ln); } });
  return Math.round((mat + lab + out + setup / 10) * (1 + (+costCfg().ovh || 0) / 100));
}
function pvStatus(w) { if (w.status === 'done') return '<span class="tag">끝남</span>'; var c = typeof woCur === 'function' ? woCur(w) : null; return '<span class="tag ok">' + (c ? esc(c.name) + (c.ln === 'OUT' ? (c.sent ? ' (외주 나감)' : ' (외주 보낼 차례)') : '') : '진행 중') + '</span>'; }

V.part = function (arg) {
  if (arg) return pvDetail(decodeURIComponent(arg));
  return { title: '품번 한눈에 보기', html: pvList() };
};

/* ---------- 목록 ---------- */
function pvList() {
  var q = PV.q.toLowerCase();
  var fg = L('item').filter(function (i) { return i.kind === '제품' && (!q || (i.code + ' ' + i.name).toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return a.code < b.code ? -1 : 1; });
  var h = '<div class="note">품번을 누르면 그 품번의 <b>도면·검사, 견적, 수주, 작업, 외주, 소재 입출고, 납품 단가·이력</b>이 한 화면에 나옵니다. 숫자는 모두 이미 넣은 기록에서 그때 계산합니다.</div>';
  h += '<div class="bar"><input type="search" placeholder="품번·품명" value="' + esc(PV.q) + '" oninput="PV.q=this.value" onkeydown="if(event.key===\'Enter\')render()" style="max-width:240px"><button class="btn" onclick="render()">' + ic('search') + '찾기</button>' +
    '<button class="btn" onclick="pvCsvAll()">' + ic('down') + '품번별 요약 CSV</button></div>';
  var qc = String(PV.q || '').replace(/\s/g, '');   // 품목에 없는 품번도 NAS 장부에서 바로 보기
  if (qc.length >= 4 && typeof nbPartFill === 'function' && (window.GJ_PC || window.GJ_NAS) && !L('item').some(function (i) { return i.code === qc; }))
    h += '<div class="bar"><button class="btn" onclick="go(\'part/\' + encodeURIComponent(\'' + esc(qc).replace(/'/g, '') + '\'))">' + ic('search') + '「' + esc(qc) + '」 NAS 장부에서 보기</button><span class="sub">팩토리ONE 품목에 없는 품번도 NAS 엑셀 장부에서 찾습니다.</span></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>품번</th><th>품명</th><th>보안</th><th>고객</th><th class="n">남은 수주</th><th class="n">진행 작업</th><th class="n">외주 나감</th><th class="n">완제품 재고</th><th class="n">최근 단가</th><th>최근 납품</th></tr></thead><tbody>' +
    (fg.length ? fg.map(function (i) {
      var so = pvSoLines(i.code), ws = pvWos(i.code), sh = pvShips(i);
      var left = so.reduce(function (s, x) { return s + x.left; }, 0), run = ws.filter(function (w) { return w.status !== 'done'; }).length;
      var outN = pvOuts(i.code).filter(function (x) { return x.s.sent && !x.s.done; }).length, cu = so[0] ? custName(so[0].o.cust) : '';
      return '<tr style="cursor:pointer" onclick="go(\'part/' + encodeURIComponent(i.code) + '\')"><td><b>' + esc(i.code) + '</b></td><td>' + esc(i.name) + '</td><td>' + (i.sec === '대외비' ? '<span class="tag bad">대외비</span>' : '') + '</td><td class="sub">' + esc(cu) + '</td>' +
        '<td class="n">' + (left ? num(left) : '') + '</td><td class="n">' + (run || '') + '</td><td class="n">' + (outN || '') + '</td><td class="n">' + (stockOf(i.id) ? num(stockOf(i.id)) : '') + '</td><td class="n">' + (pvLastPrice(i) ? num(pvLastPrice(i)) : '') + '</td><td class="sub">' + esc(sh[0] ? sh[0].s.date : '') + '</td></tr>';
    }).join('') : '<tr><td colspan="10">' + empty('제품 품번이 없습니다. 「자재·재고」에서 구분을 「제품」으로 넣으세요.') + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}

/* ---------- 한 품번 ---------- */
function pvInspLoad(code) {
  var box = function (html) { var el = document.getElementById('pvInsp'); if (el) el.innerHTML = html; };
  var how = ' 도면·성적서는 <a onclick="go(\'insp\')" style="cursor:pointer;text-decoration:underline">검사ONE</a>에서 봅니다 (도면은 그 PC 밖으로 나가지 않음).';
  if (location.protocol === 'https:' || typeof inspAddr !== 'function') { box('검사ONE 결과는 회사 PC에서만 보입니다.' + how); return; }
  var done = false, tm = setTimeout(function () { if (!done) { done = true; box('검사ONE이 꺼져 있거나 다른 PC에 있어 결과를 못 가져왔습니다.' + how); } }, 3000);
  fetch(inspAddr() + '/api/sum?part=' + encodeURIComponent(code), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
    if (done) return; done = true; clearTimeout(tm);
    var it = (j && j.items) || [];
    if (!it.length) { box('검사ONE에 이 품번 도면이 없습니다.' + how); return; }
    box('<div class="tw"><table class="t"><thead><tr><th>도면 판</th><th>도면 상태</th><th>검사 구분</th><th>로트</th><th>성적서</th><th>결과</th><th>날짜</th></tr></thead><tbody>' +
      it.map(function (x) {
        var r = x.report, res = !r ? '—' : !r.measured ? '<span class="tag">측정 전</span>' : (r.fail ? '<span class="tag bad">불합격 ' + r.fail + '</span>' + (r.pass ? ' <span class="sub">합격 ' + r.pass + '</span>' : '') : '<span class="tag ok">합격 ' + r.pass + '</span>') + (r.todo ? ' <span class="sub">미입력 ' + r.todo + '</span>' : '');
        return '<tr><td>Rev.' + esc(x.rev || '-') + '</td><td>' + esc(x.drawing || '') + '</td><td>' + esc(r ? r.kind || '—' : '—') + '</td><td>' + esc(r ? r.lot : '') + '</td><td>' + (r ? (r.issued ? '<span class="tag ok">발행</span>' : '<span class="tag warn">' + esc(r.status || '초안') + '</span>') : '없음') + '</td><td>' + res + '</td><td>' + esc(r ? (r.date || String(r.issued || '').slice(0, 10)) : String(x.at || '').slice(0, 10)) + '</td></tr>';
      }).join('') + '</tbody></table></div><div class="sub" style="margin-top:4px">검사ONE에서 받은 결과 한 줄입니다 (치수·도면 내용은 오지 않음).' + how + '</div>');
  }).catch(function () { if (done) return; done = true; clearTimeout(tm); box('검사ONE에 연결하지 못했습니다.' + how); });
}

function pvDetail(code) {
  var it = pvItem(code);
  if (!it) {   // 팩토리ONE 품목에는 없지만 NAS 장부에는 있을 수 있음 (처음 쓰기 시작한 공장)
    if (typeof nbPartFill !== 'function') return { title: '품번 한눈에 보기', html: empty('없는 품번입니다'), back: 'part' };
    return { title: '품번 ' + esc(code), back: 'part', html: '<div class="note">팩토리ONE 품목에는 아직 없는 품번입니다. NAS 장부에 있는 기록만 보여 드립니다. 「품목」에 등록하면 수주·작업·재고도 함께 보입니다.</div>' +
      '<div class="card pvs" id="pv_nas"><h3>NAS 장부 <span class="sub" id="pvNasN"></span></h3><div id="pvNas">' + empty('불러오는 중입니다') + '</div></div>',
      after: function () { nbPartFill(code); } };
  }
  var ws = pvWos(code), so = pvSoLines(code), sh = pvShips(it), outs = pvOuts(code), mat = pvMat(it, ws), qs = pvQuotes(code), docs = pvDocs(code);
  var fai = L('fai').filter(function (f) { return f.code === code; }), insp = L('insp').filter(function (x) { return x.item === it.id; }), ncr = L('ncr').filter(function (n) { return n.code === code; });
  var cost = pvCost(code), last = pvLastPrice(it), left = so.reduce(function (s, x) { return s + x.left; }, 0);
  var outSum = outs.reduce(function (s, x) { return s + (+x.s.outCost || 0); }, 0), shipSum = sh.reduce(function (s, x) { return s + (+x.l.qty || 0) * (+x.l.price || 0); }, 0);
  var sec = function (k, body, cnt) { var lb = PV_SECT.find(function (x) { return x[0] === k; })[1]; return '<div class="card pvs" id="pv_' + k + '"><h3>' + esc(lb) + (cnt != null ? ' <span class="sub">' + cnt + '건</span>' : '') + '</h3>' + body + '</div>'; };
  var tbl = function (head, rows, none) { return rows.length ? '<div class="tw"><table class="t"><thead><tr>' + head.map(function (x) { return '<th' + (/^n:/.test(x) ? ' class="n"' : '') + '>' + esc(x.replace(/^n:/, '')) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' : empty(none); };
  var td = function (v, n) { return '<td' + (n ? ' class="n"' : '') + '>' + v + '</td>'; };

  var h = '<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="sub">' + esc(it.code) + (it.spec ? ' · ' + esc(it.spec) : '') + '</div><h2 style="margin:2px 0">' + esc(it.name) + ' ' + (it.sec === '대외비' ? '<span class="tag bad">대외비</span>' : '') + '</h2>' +
    '<div class="sub">고객 ' + esc(so[0] ? custName(so[0].o.cust) : '—') + ' · 작업지시 ' + ws.length + '건 · 수주 ' + so.length + '건 · 납품 ' + sh.length + '건</div></div>' +
    '<div class="row noprint"><button class="btn" onclick="window.print()">' + ic('doc') + '이 품번 이력 인쇄</button><button class="btn" onclick="pvCsv(\'' + esc(code) + '\')">' + ic('down') + 'CSV</button>' +
    (typeof bomOf === 'function' ? '<button class="btn" onclick="go(\'bom/i/' + encodeURIComponent(code) + '\')">' + ic('layers') + 'BOM</button>' : '') + '</div></div>' +
    '<div class="row noprint" style="gap:6px;margin-top:8px;flex-wrap:wrap">' + PV_SECT.map(function (x) { return '<a class="btn sm" onclick="document.getElementById(\'pv_' + x[0] + '\').scrollIntoView({behavior:\'smooth\'})">' + esc(x[1]) + '</a>'; }).join('') + '</div></div>';

  /* 요약 */
  var margin = last && cost ? Math.round((last - cost) / last * 1000) / 10 : null;
  h += sec('sum', '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px">' +
    pvStat('남은 수주', left ? num(left) + ' ' + esc(it.unit || '개') : '없음') +
    pvStat('완제품 재고', num(stockOf(it.id)) + ' ' + esc(it.unit || '개')) +
    pvStat('최근 납품 단가', last ? num(last) + '원' : '—') +
    pvStat('표준 원가 (참고)', cost ? num(cost) + '원' + (margin != null ? ' · 이익률 ' + margin + '%' : '') : 'BOM 없음') +
    pvStat('납품 금액 합계', shipSum ? num(shipSum) + '원' : '—') +
    pvStat('외주 비용 합계', outSum ? num(outSum) + '원' : '—') +
    pvStat('부적합', ncr.length ? ncr.length + '건 (열림 ' + ncr.filter(function (n) { return n.status !== 'closed'; }).length + ')' : '없음') +
    pvStat('관련 자료', docs.length ? docs.length + '건' : '없음') + '</div>' + pvTrend(sh, qs, cost));

  /* 도면·검사 */
  // 도면에서 나오는 결과(성적서·초도품 판정)는 검사ONE이 품번별 한 줄로만 넘겨 줌 — 치수·도면 내용은 이 프로그램에 들어오지 않음
  setTimeout(function () { pvInspLoad(code); }, 0);
  h += sec('dwg', '<div id="pvInsp" class="sub" style="margin-bottom:8px">검사ONE 결과를 불러오는 중…</div>' +
    '<div class="sub" style="margin:4px 0">이 프로그램의 검사 기록 (수입·출하 합격 여부·부적합)</div>' +
    tbl(['날짜', '종류', '로트', 'n:수량', '결과', '메모'], [].concat(insp.map(function (x) { return '<tr>' + td(esc(x.date)) + td(esc(x.kind) + ' 검사') + td(esc(x.lot || '')) + td(num(x.qty || 0), 1) + td(x.res === '합격' ? '<span class="tag ok">합격</span>' : '<span class="tag bad">' + esc(x.res || '') + '</span>') + td('<span class="sub">' + esc(x.memo || '') + '</span>') + '</tr>'; }))
      .concat(ncr.map(function (n) { return '<tr>' + td(esc(n.date)) + td('부적합 ' + esc(n.no)) + td(esc(n.lot || '')) + td(num(n.qty || 0), 1) + td(n.status === 'closed' ? '<span class="tag">종결</span>' : '<span class="tag bad">처리 중</span>') + td('<span class="sub">' + esc(n.type || '') + (n.disp ? ' · ' + esc(n.disp) : '') + '</span>') + '</tr>'; })), '검사 기록이 없습니다'), insp.length + ncr.length);

  /* 견적 */
  h += sec('quote', '<div class="row noprint" style="margin-bottom:6px"><button class="btn sm pri" onclick="pvQuoteEdit(\'' + esc(code) + '\')">' + ic('pen') + '견적 기록 넣기</button><span class="sub">견적서를 보낸 날·수량·단가를 적어 두면 수주 단가·원가와 나란히 봅니다.</span></div>' +
    tbl(['보낸 날', '고객', 'n:수량', 'n:단가', 'n:금액', '납기', '결과', '메모', ''], qs.map(function (q) { return '<tr>' + td(esc(q.date)) + td(esc(custName(q.cust))) + td(num(q.qty), 1) + td(num(q.price), 1) + td(num((+q.qty || 0) * (+q.price || 0)), 1) + td(esc(q.due || '')) + td(q.res === '수주' ? '<span class="tag ok">수주</span>' : q.res === '실패' ? '<span class="tag bad">실패</span>' : '<span class="tag">기다림</span>') + td('<span class="sub">' + esc(q.memo || '') + '</span>') + td('<a class="noprint" style="cursor:pointer" onclick="pvQuoteEdit(\'' + esc(code) + '\',\'' + q.id + '\')">고치기</a>') + '</tr>'; }), '견적 기록이 없습니다'), qs.length);

  /* 수주 */
  h += sec('so', tbl(['수주일', '수주 번호', '고객', '고객 발주', 'n:수량', 'n:단가', 'n:금액', '납기', 'n:출하', 'n:남음'], so.map(function (x) { var late = x.left && x.l.due && x.l.due < today(); return '<tr>' + td(esc(x.o.date)) + td(esc(x.o.no)) + td(esc(custName(x.o.cust))) + td('<span class="sub">' + esc(x.o.custPo || '') + '</span>') + td(num(x.l.qty), 1) + td(num(x.l.price), 1) + td(num((+x.l.qty || 0) * (+x.l.price || 0)), 1) + td(esc(x.l.due || '') + (late ? ' <span class="tag bad">지남</span>' : '')) + td(num(x.shipped), 1) + td(x.left ? '<b>' + num(x.left) + '</b>' : '', 1) + '</tr>'; }), '수주 기록이 없습니다'), so.length);

  /* 작업 */
  h += sec('wo', tbl(['시작', '작업지시', '로트', 'n:수량', '소재', '납기', '지금'], ws.map(function (w) { return '<tr style="cursor:pointer" onclick="go(\'work/' + w.id + '\')">' + td(esc(w.start || '')) + td('<b>' + esc(w.no) + '</b>') + td(esc(w.lot || '')) + td(num(w.qty), 1) + td('<span class="sub">' + esc((w.mat || '') + (w.matLot ? ' · ' + w.matLot : '')) + '</span>') + td(esc(w.due || '')) + td(pvStatus(w)) + '</tr>'; }), '작업지시가 없습니다'), ws.length);

  /* 외주 */
  h += sec('out', tbl(['작업지시', '공정', '외주처', '보낸 날', '받은 날', 'n:걸린 날', 'n:수량', 'n:개당 단가', 'n:비용'], outs.map(function (x) { var s = x.s, days = s.sent ? dayDiff(s.sent, s.done ? (s.doneAt || today()) : today()) : ''; return '<tr>' + td(esc(x.w.no)) + td(esc(s.name)) + td(esc(custName(s.vendor) || '')) + td(esc(s.sent || '—')) + td(s.done ? esc(s.doneAt || '') : s.sent ? '<span class="tag bad">나가 있음</span>' : '<span class="sub">보낼 차례 전</span>') + td(days === '' ? '' : days + '일', 1) + td(s.good != null && s.done ? num(s.good) : num(x.w.qty), 1) + td(num(s.outPrice || 0), 1) + td(s.outCost ? num(s.outCost) : '', 1) + '</tr>'; }), '외주 공정이 없습니다') + pvOutPrice(outs), outs.length);

  /* 소재 입출고 */
  h += sec('mat', tbl(['날짜', '품목', '들고 남', 'n:수량', '로트', '내용'], mat.map(function (x) { var i = byId('item', x.item) || {}; return '<tr>' + td(esc(x.date)) + td(esc((i.code || '') + ' ' + (i.name || ''))) + td(x.io === 'in' ? '들어옴' : '나감') + td(num(x.qty), 1) + td(esc(x.lot || '')) + td('<span class="sub">' + esc(x.ref || '') + (x.cert ? ' · ' + esc(x.cert) : '') + '</span>') + '</tr>'; }), '소재 입출고 기록이 없습니다'), mat.length);

  /* 납품 */
  h += sec('ship', tbl(['출하일', '출하 번호', '고객', '로트', 'n:수량', 'n:단가', 'n:금액', '출하 검사', '상태'], sh.map(function (x) { return '<tr>' + td(esc(x.s.date)) + td(esc(x.s.no)) + td(esc(custName(x.s.cust))) + td(esc(x.l.lot || '')) + td(num(x.l.qty), 1) + td(num(x.l.price), 1) + td(num((+x.l.qty || 0) * (+x.l.price || 0)), 1) + td(x.s.insp ? (x.s.insp.res === '합격' ? '<span class="tag ok">합격</span>' : '<span class="tag bad">' + esc(x.s.insp.res || '') + '</span>') : '') + td(x.s.status === 'done' ? '납품' : '준비 중') + '</tr>'; }), '납품 기록이 없습니다'), sh.length);

  /* 관련 자료 */
  h += sec('doc', '<div class="sub" style="margin-bottom:6px">「기존 자료 올리기」에 올린 파일 중 이름이나 읽은 글에 이 품번이 들어 있는 것입니다.</div>' +
    tbl(['올린 날', '파일', '분류'], docs.map(function (x) { return '<tr style="cursor:pointer" onclick="go(\'archive/' + x.id + '\')">' + td(esc((x.at || '').slice(0, 10))) + td(esc(x.name)) + td('<span class="sub">' + esc(x.cat || '') + '</span>') + '</tr>'; }), '관련 자료가 없습니다'), docs.length);

  /* NAS 장부 (읽기만, 이 PC 앱에서) */
  if (typeof nbPartFill === 'function') h += '<div class="card pvs" id="pv_nas"><h3>NAS 장부 <span class="sub" id="pvNasN"></span></h3><div class="sub" style="margin-bottom:6px">회사 NAS 엑셀 장부에서 품번이 같은 줄입니다. 읽기만 합니다.</div><div id="pvNas">' + empty('불러오는 중입니다') + '</div></div>';
  return { title: '품번 ' + esc(code), html: h, back: 'part', after: function () { if (typeof nbPartFill === 'function') nbPartFill(code); } };
}
function pvStat(lb, v) { return '<div style="border:1px solid #D9DEE5;border-top:3px solid #1E3A4C;padding:8px 10px;background:#fff"><div class="sub">' + esc(lb) + '</div><div style="font-size:18px;font-weight:700;margin-top:2px">' + v + '</div></div>'; }

/* 단가 흐름: 납품 단가(선)·견적 단가(점)·표준 원가(점선) */
function pvTrend(sh, qs, cost) {
  var pts = sh.filter(function (x) { return +x.l.price; }).map(function (x) { return { d: x.s.date, v: +x.l.price, k: 's' }; })
    .concat(qs.filter(function (q) { return +q.price; }).map(function (q) { return { d: q.date, v: +q.price, k: 'q' }; }));
  if (pts.length < 2) return '';
  pts.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  var W = 640, H = 150, P = 34, vs = pts.map(function (p) { return p.v; }).concat(cost ? [cost] : []);
  var lo = Math.min.apply(null, vs) * 0.9, hi = Math.max.apply(null, vs) * 1.05, t0 = pd(pts[0].d).getTime(), t1 = Math.max(pd(pts[pts.length - 1].d).getTime(), t0 + 86400000);
  var X = function (d) { return P + (pd(d).getTime() - t0) / (t1 - t0) * (W - P - 10); }, Y = function (v) { return H - 22 - (v - lo) / (hi - lo || 1) * (H - 34); };
  var ship = pts.filter(function (p) { return p.k === 's'; });
  var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-width:' + W + 'px;height:auto;margin-top:10px" role="img" aria-label="단가 흐름">';
  s += '<line x1="' + P + '" y1="' + (H - 22) + '" x2="' + (W - 10) + '" y2="' + (H - 22) + '" stroke="#C9CED6"/>';
  [lo, (lo + hi) / 2, hi].forEach(function (v) { s += '<text x="' + (P - 4) + '" y="' + (Y(v) + 4) + '" font-size="10" text-anchor="end" fill="#6B7380">' + num(Math.round(v / 1000)) + '천</text>'; });
  if (cost) s += '<line x1="' + P + '" y1="' + Y(cost) + '" x2="' + (W - 10) + '" y2="' + Y(cost) + '" stroke="#8A94A3" stroke-dasharray="4 4"/><text x="' + (W - 12) + '" y="' + (Y(cost) - 4) + '" font-size="10" text-anchor="end" fill="#6B7380">표준 원가</text>';
  if (ship.length > 1) s += '<polyline fill="none" stroke="#1E3A4C" stroke-width="2" points="' + ship.map(function (p) { return X(p.d) + ',' + Y(p.v); }).join(' ') + '"/>';
  pts.forEach(function (p) { s += p.k === 's' ? '<circle cx="' + X(p.d) + '" cy="' + Y(p.v) + '" r="3.5" fill="#1E3A4C"><title>납품 ' + p.d + ' · ' + num(p.v) + '원</title></circle>' : '<rect x="' + (X(p.d) - 3.5) + '" y="' + (Y(p.v) - 3.5) + '" width="7" height="7" fill="#fff" stroke="#1E3A4C"><title>견적 ' + p.d + ' · ' + num(p.v) + '원</title></rect>'; });
  s += '<text x="' + P + '" y="' + (H - 6) + '" font-size="10" fill="#6B7380">' + pts[0].d + '</text><text x="' + (W - 10) + '" y="' + (H - 6) + '" font-size="10" text-anchor="end" fill="#6B7380">' + pts[pts.length - 1].d + '</text></svg>';
  return '<div class="sub" style="margin-top:8px">단가 흐름 — 동그라미: 납품 단가 · 네모: 견적 단가 · 점선: 표준 원가(참고)</div>' + s;
}
/* 외주처별 단가 비교 (같은 공정을 여러 곳에 맡겼으면 나란히) */
function pvOutPrice(outs) {
  var m = {};
  outs.forEach(function (x) { if (!x.s.vendor || !+x.s.outPrice) return; var k = x.s.name + '|' + x.s.vendor; (m[k] || (m[k] = { name: x.s.name, v: x.s.vendor, p: [], d: [] })).p.push(+x.s.outPrice); if (x.s.sent && x.s.done) m[k].d.push(dayDiff(x.s.sent, x.s.doneAt || x.s.sent)); });
  var a = Object.keys(m).map(function (k) { return m[k]; });
  if (!a.length) return '';
  var avg = function (l) { return l.length ? Math.round(l.reduce(function (s, x) { return s + x; }, 0) / l.length * 10) / 10 : ''; };
  return '<div class="sub" style="margin:10px 0 4px">외주처별 개당 단가·걸린 날 (평균)</div><table class="t"><tbody>' + a.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td>' + esc(custName(x.v)) + '</td><td class="n">' + num(avg(x.p)) + '원</td><td class="n">' + (x.d.length ? avg(x.d) + '일' : '') + '</td><td class="n sub">' + x.p.length + '번</td></tr>'; }).join('') + '</tbody></table>';
}

/* ---------- 견적 기록 ---------- */
function pvQuoteEdit(code, id) {
  var q = id ? byId('quote', id) : { date: today(), qty: '', price: '', res: '' }, so = pvSoLines(code)[0];
  var cs = L('cust').filter(function (c) { return c.kind === '매출'; });
  if (!id && so) q.cust = so.o.cust;
  if (!id && !q.price) { var c = pvCost(code); if (c) q.hint = c; }
  modal('<h2>견적 기록 — ' + esc(code) + '</h2><div class="fl">' +
    fld('보낸 날', inp('pqD', q.date, { type: 'date' })) +
    fld('고객', '<select id="pqC">' + cs.map(function (c) { return '<option value="' + c.id + '"' + (c.id === q.cust ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>') +
    fld('수량', inp('pqQ', q.qty, { type: 'number' })) +
    fld('개당 단가 (원)', inp('pqP', q.price, { type: 'number' }), { hint: q.hint ? '표준 원가(참고) ' + num(q.hint) + '원' : '' }) +
    fld('납기', inp('pqU', q.due || '', { type: 'date' })) +
    fld('결과', '<select id="pqR">' + [['', '기다림'], ['수주', '수주'], ['실패', '실패']].map(function (o) { return '<option value="' + o[0] + '"' + ((q.res || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>') +
    fld('메모', inp('pqM', q.memo || '', { ph: '예) 표면처리 포함, 운반비 별도' }), { cls: 'wf' }) +
    '</div><div class="acts">' + (id ? '<button class="btn" onclick="if(confirm(\'이 견적 기록을 지울까요?\')){delRow(\'quote\',\'' + id + '\',\'견적 기록 지움\');closeModal();render();}">지우기</button>' : '') +
    '<button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="pvQuoteSave(\'' + esc(code) + '\',\'' + (id || '') + '\')">' + ic('check') + '저장</button></div>');
}
function pvQuoteSave(code, id) {
  var qty = +val('pqQ'), price = +val('pqP');
  if (!(qty > 0) || !(price > 0)) { toast('수량과 단가를 넣어 주세요'); return; }
  var row = id ? byId('quote', id) : { code: code };
  row.date = val('pqD') || today(); row.cust = val('pqC'); row.qty = qty; row.price = price; row.due = val('pqU'); row.res = val('pqR'); row.memo = val('pqM');
  put('quote', row); chg('quote', row.id, id ? '견적 고침' : '견적 넣음', code); closeModal(); toast('저장했습니다'); render();
}

/* ---------- CSV ---------- */
function pvCsv(code) {
  var it = pvItem(code); if (!it) return;
  var rows = [['구분', '날짜', '번호', '거래처', '수량', '단가', '금액', '내용']];
  pvQuotes(code).forEach(function (q) { rows.push(['견적', q.date, '', custName(q.cust), q.qty, q.price, q.qty * q.price, q.res || '기다림']); });
  pvSoLines(code).forEach(function (x) { rows.push(['수주', x.o.date, x.o.no, custName(x.o.cust), x.l.qty, x.l.price, x.l.qty * x.l.price, '납기 ' + (x.l.due || '') + ' · 남음 ' + x.left]); });
  pvWos(code).forEach(function (w) { rows.push(['작업지시', w.start || '', w.no, '', w.qty, '', '', (w.lot || '') + ' ' + (w.status === 'done' ? '끝남' : '진행 중')]); });
  pvOuts(code).forEach(function (x) { rows.push(['외주', x.s.sent || '', x.w.no, custName(x.s.vendor), x.w.qty, x.s.outPrice || '', x.s.outCost || '', x.s.name + (x.s.done ? ' 받음 ' + (x.s.doneAt || '') : x.s.sent ? ' 나가 있음' : '')]); });
  pvMat(it, pvWos(code)).forEach(function (x) { var i = byId('item', x.item) || {}; rows.push(['소재·제품 ' + (x.io === 'in' ? '들어옴' : '나감'), x.date, x.lot || '', '', x.qty, x.price || '', '', (i.code || '') + ' ' + (x.ref || '')]); });
  pvShips(it).forEach(function (x) { rows.push(['납품', x.s.date, x.s.no, custName(x.s.cust), x.l.qty, x.l.price, x.l.qty * x.l.price, x.l.lot || '']); });
  csvDown('품번이력_' + code + '_' + today(), rows);
}
function pvCsvAll() {
  var rows = [['품번', '품명', '보안', '남은수주', '진행작업', '완제품재고', '최근단가', '표준원가', '납품합계', '외주비용합계']];
  L('item').filter(function (i) { return i.kind === '제품'; }).forEach(function (i) {
    var so = pvSoLines(i.code), sh = pvShips(i), outs = pvOuts(i.code);
    rows.push([i.code, i.name, i.sec || '', so.reduce(function (s, x) { return s + x.left; }, 0), pvWos(i.code).filter(function (w) { return w.status !== 'done'; }).length, stockOf(i.id), pvLastPrice(i), pvCost(i.code),
      sh.reduce(function (s, x) { return s + x.l.qty * x.l.price; }, 0), outs.reduce(function (s, x) { return s + (+x.s.outCost || 0); }, 0)]);
  });
  csvDown('품번별요약_' + today(), rows);
}
