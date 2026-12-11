// 팩토리ONE © 2026 이상호 — BOM·외주가공
// 품번마다: 쓰는 자재(개당 수량) + 공정 순서(작업반·준비 시간·개당 시간·외주처·외주 단가)
// → 작업지시 만들 때 공정·계획 시간 자동, 「소재 출고」로 자재 재고에서 빼기, 외주 보냄·받음·비용, 로트 원가(자재+시간+외주) vs 수주 단가
// 시간당 비용·간접비 비율은 「기본 설정」 값 (cfg.cost, 예시값)
'use strict';
var BM = { q: '' };
function bomId(code) { return 'bom' + String(code).replace(/[^A-Za-z0-9]/g, ''); }
function bomOf(code) { var b = byId('bom', bomId(code)); return b && !b.del ? b : null; }
function costCfg() { return S.cfg.cost || { labor: 0, line: {}, ovh: 0 }; }
function lineRate(ln) { var c = costCfg(); return (+c.labor || 0) + (+((c.line || {})[ln]) || 0); }
function stepPlanHrs(st, qty) { return Math.round(((+st.setup || 0) + (+st.cyc || 0) * qty / 60) * 10) / 10; }
// 작업지시 화면에서 BOM 공정을 글로 (공정, 작업반|외주, 계획 시간)
function bomStepsText(code, qty) { var b = bomOf(code); if (!b) return ''; return b.steps.map(function (s) { return s.name + ', ' + (s.ln === 'OUT' ? '외주' : (lineOf(s.ln) || {}).name || s.ln) + ', ' + stepPlanHrs(s, qty || 1); }).join('\n'); }
function bomOutPrice(w, st) { var b = bomOf(w.code); if (!b) return 0; var x = b.steps.find(function (s) { return s.ln === 'OUT' && s.name === st.name; }); return x ? +x.outPrice || 0 : 0; }
function bomOutVendor(w, st) { var b = bomOf(w.code); if (!b) return ''; var x = b.steps.find(function (s) { return s.ln === 'OUT' && s.name === st.name; }); return x ? x.vendor || '' : ''; }

V.bom = function (arg) {
  arg = arg || ''; var a = arg.split('/');
  if (a[0] === 'i' && a[1]) return bomDetail(decodeURIComponent(a[1]));
  if (a[0] === 'cost' && a[1]) return woCostView(a[1]);
  var tab = a[0] || 'list', tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'bom/' + k + '\')">' + lb + '</a>'; };
  var outN = outOpen().length;
  var h = '<div class="tabs">' + tb('list', '품번별 BOM') + tb('out', '외주가공' + (outN ? ' (' + outN + ')' : '')) + tb('lotcost', '로트 원가') + tb('rate', '원가 기준') + '</div>';
  h += tab === 'out' ? outView(a[1]) : tab === 'lotcost' ? lotCostList() : tab === 'rate' ? costRateView() : bomList();
  return { title: 'BOM·외주가공', html: h };
};

/* ---------- 품번별 BOM ---------- */
function bomList() {
  var q = BM.q.toLowerCase(), fg = L('item').filter(function (i) { return i.kind === '제품' && (!q || (i.code + ' ' + i.name).toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return a.code < b.code ? -1 : 1; });
  var h = '<div class="note">품번마다 한 번 만들어 두면, 같은 품번 작업지시를 만들 때 공정 순서와 계획 시간이 자동으로 들어가고 「소재 출고」 한 번으로 자재 재고가 빠집니다.</div>';
  h += '<div class="bar"><input type="search" placeholder="품번·품명" value="' + esc(BM.q) + '" oninput="BM.q=this.value" onkeydown="if(event.key===\'Enter\')render()" style="max-width:240px"><button class="btn" onclick="render()">' + ic('search') + '찾기</button><span class="sp"></span><button class="btn" onclick="bomCsv()">' + ic('down') + 'BOM CSV</button></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>품번</th><th>품명</th><th>보안</th><th>BOM</th><th class="n">자재</th><th class="n">공정</th><th class="n">외주</th><th class="n">개당 표준 시간</th><th class="n">작업지시</th><th></th></tr></thead><tbody>' +
    (fg.length ? fg.map(function (i) { var b = bomOf(i.code), wn = L('wo').filter(function (w) { return w.code === i.code; }).length; var std = b ? b.steps.reduce(function (s, x) { return s + (x.ln === 'OUT' ? 0 : (+x.cyc || 0)); }, 0) : 0;
      return '<tr style="cursor:pointer" onclick="go(\'bom/i/' + encodeURIComponent(i.code) + '\')"><td><b>' + esc(i.code) + '</b></td><td>' + esc(i.name) + '</td><td>' + (i.sec === '대외비' ? '<span class="tag bad">대외비</span>' : '') + '</td><td>' + (b ? '<span class="tag ok">판 ' + esc(b.ver || '1') + '</span>' : '<span class="tag warn">없음</span>') + '</td><td class="n">' + (b ? b.parts.length : '') + '</td><td class="n">' + (b ? b.steps.length : '') + '</td><td class="n">' + (b ? b.steps.filter(function (s) { return s.ln === 'OUT'; }).length : '') + '</td><td class="n">' + (b ? std + '분' : '') + '</td><td class="n">' + (wn || '') + '</td><td><button class="btn sm" onclick="event.stopPropagation();bomEdit(\'' + esc(i.code) + '\')">' + (b ? '고치기' : '만들기') + '</button></td></tr>'; }).join('') : '<tr><td colspan="10">' + empty('제품 품목이 없습니다. 수주나 작업지시를 만들면 생깁니다.') + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}
function bomDetail(code) {
  var it = L('item').find(function (i) { return i.code === code; }), b = bomOf(code);
  if (!it) return { title: 'BOM', html: empty('없는 품번입니다'), back: 'bom' };
  var h = '<div class="card"><div class="row" style="justify-content:space-between"><div><div class="sub">' + esc(it.code) + (b ? ' · 판 ' + esc(b.ver || '1') + ' · 고친 날 ' + esc((b.up || b.at || '').slice(0, 10)) : '') + '</div><h2 style="margin:2px 0 6px;font-size:21px">' + esc(it.name) + (it.sec === '대외비' ? ' <span class="tag bad">대외비</span>' : '') + '</h2>' + (b && b.memo ? '<div class="sub">' + esc(b.memo) + '</div>' : '') + '</div>' +
    '<div class="row noprint"><button class="btn pri" onclick="bomEdit(\'' + esc(code) + '\')">' + ic('pen') + (b ? 'BOM 고치기' : 'BOM 만들기') + '</button>' + (b ? '<button class="btn" onclick="bomCopy(\'' + esc(code) + '\')">다른 품번으로 복사</button><button class="btn" onclick="window.print()">' + ic('print') + '인쇄</button>' : '') + '</div></div></div>';
  if (!b) return { title: 'BOM ' + esc(code), html: h + '<div class="card">' + empty('아직 BOM이 없습니다') + '</div>', back: 'bom' };
  var mat = 0;
  h += '<div class="card"><h3>' + ic('layers') + '자재 (제품 1개당)</h3><div class="tw"><table class="t"><thead><tr><th>자재</th><th>규격</th><th class="n">개당 수량</th><th>단위</th><th class="n">단가</th><th class="n">개당 금액</th><th class="n">지금 재고</th><th>메모</th></tr></thead><tbody>' +
    b.parts.map(function (p) { var i = byId('item', p.item) || {}, amt = (+p.qty || 0) * (+i.price || 0); mat += amt; return '<tr><td>' + esc(i.code || '') + ' ' + esc(i.name || '(없는 품목)') + '</td><td class="sub">' + esc(i.spec || '') + '</td><td class="n">' + p.qty + (p.qty < 1 ? ' <span class="sub">(1' + esc(i.unit || '') + '에 ' + Math.round(1 / p.qty) + '개)</span>' : '') + '</td><td>' + esc(i.unit || '') + '</td><td class="n">' + num(i.price) + '</td><td class="n">' + num(Math.round(amt)) + '</td><td class="n">' + num(stockOf(p.item)) + '</td><td class="sub">' + esc(p.memo || '') + '</td></tr>'; }).join('') +
    '<tr class="sum"><td colspan="5">자재비 (개당)</td><td class="n">' + num(Math.round(mat)) + '</td><td colspan="2"></td></tr></tbody></table></div></div>';
  var lab = 0, out = 0;
  h += '<div class="card"><h3>' + ic('list') + '공정 순서 (라우팅)</h3><div class="tw"><table class="t"><thead><tr><th>#</th><th>공정</th><th>' + LW() + '·외주처</th><th class="n">준비(시간/로트)</th><th class="n">가공(분/개)</th><th class="n">10개 계획</th><th class="n">시간당 비용</th><th class="n">외주 단가</th></tr></thead><tbody>' +
    b.steps.map(function (s, k) { if (s.ln === 'OUT') out += +s.outPrice || 0; else lab += (+s.cyc || 0) / 60 * lineRate(s.ln); return '<tr><td>' + (k + 1) + '</td><td><b>' + esc(s.name) + '</b></td><td>' + (s.ln === 'OUT' ? '외주 · ' + esc(custName(s.vendor)) : esc(lineName(s.ln))) + '</td><td class="n">' + (s.ln === 'OUT' ? '' : s.setup) + '</td><td class="n">' + (s.ln === 'OUT' ? '' : s.cyc) + '</td><td class="n">' + (s.ln === 'OUT' ? '' : stepPlanHrs(s, 10) + '시간') + '</td><td class="n">' + (s.ln === 'OUT' ? '' : num(lineRate(s.ln))) + '</td><td class="n">' + (s.ln === 'OUT' ? num(s.outPrice) : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  var setupC = b.steps.reduce(function (q, s) { return q + (s.ln === 'OUT' ? 0 : (+s.setup || 0) * lineRate(s.ln)); }, 0), ovh = (+costCfg().ovh || 0) / 100;
  var est = function (n) { var dir = mat + lab + out + setupC / n; return Math.round(dir * (1 + ovh)); };
  var pr = it.price || (function () { var l = null; L('sorder').forEach(function (o) { o.lines.forEach(function (x) { if (x.code === code) l = x; }); }); return l ? l.price : 0; })();
  h += '<div class="card"><h3>' + ic('chart') + '표준 원가 (참고)</h3><table class="t"><thead><tr><th>로트 수량</th><th class="n">개당 원가</th><th class="n">판매 단가</th><th class="n">이익률</th></tr></thead><tbody>' + [5, 10, 20, 50].map(function (n) { var e = est(n); return '<tr><td>' + n + '개</td><td class="n">' + num(e) + '</td><td class="n">' + (pr ? num(pr) : '-') + '</td><td class="n">' + (pr ? Math.round((pr - e) / pr * 1000) / 10 + '%' : '') + '</td></tr>'; }).join('') + '</tbody></table><div class="sub" style="margin-top:6px">자재비 + 가공 시간 × 시간당 비용 + 준비 시간 ÷ 로트 수량 + 외주 단가, 간접비 ' + (costCfg().ovh || 0) + '% 더함. 시간당 비용은 「원가 기준」 탭 값(예시)입니다.</div></div>';
  var ws = L('wo').filter(function (w) { return w.code === code; }).sort(function (x, y) { return x.start < y.start ? 1 : -1; });
  if (ws.length) h += '<div class="card"><h3>이 품번 작업지시</h3><table class="t"><tbody>' + ws.map(function (w) { return '<tr style="cursor:pointer" onclick="go(\'work/' + w.id + '\')"><td>' + esc(w.no) + '</td><td>' + esc(w.lot || '') + '</td><td class="n">' + num(w.qty) + '개</td><td>' + (w.status === 'done' ? '<span class="tag ok">완료</span> <a onclick="event.stopPropagation();go(\'bom/cost/' + w.id + '\')" style="cursor:pointer">원가</a>' : woPct(w) + '%') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  return { title: 'BOM ' + esc(code), html: h, back: 'bom' };
}
function bomEdit(code) {
  var b = bomOf(code) || { parts: [], steps: [], ver: '1' }, it = L('item').find(function (i) { return i.code === code; }) || {};
  var vs = L('cust').filter(function (c) { return c.kind === '외주'; });
  var stTxt = b.steps.length ? b.steps.map(function (s) { return [s.name, s.ln === 'OUT' ? '외주' : (lineOf(s.ln) || {}).name || s.ln, s.ln === 'OUT' ? '' : s.setup, s.ln === 'OUT' ? '' : s.cyc, s.ln === 'OUT' ? custName(s.vendor) : '', s.ln === 'OUT' ? s.outPrice : ''].join(', ').replace(/(, )+$/, ''); }).join('\n') : '';
  if (!stTxt) { var w = L('wo').find(function (x) { return x.code === code && x.steps; }); if (w) stTxt = w.steps.map(function (s) { return s.name + ', ' + (s.ln === 'OUT' ? '외주' : (lineOf(s.ln) || {}).name) + (s.ln === 'OUT' ? '' : ', 1, ' + Math.round((s.plan || 0) * 60 / Math.max(1, w.qty))); }).join('\n'); }
  modal('<h2>BOM — ' + esc(code) + ' ' + esc(it.name || '') + '</h2><div class="fl">' +
    fld('판 (개정)', inp('bmV', b.ver || '1'), { hint: '도면이 바뀌면 판을 올리세요' }) + fld('메모', inp('bmM', b.memo, { ph: '예) 도면 Rev.C 기준' })) +
    fld('자재 — 한 줄에 「품목코드, 개당 수량, 메모」', '<textarea id="bmP" style="min-height:100px">' + esc(b.parts.map(function (p) { var i = byId('item', p.item) || {}; return [i.code, p.qty, p.memo || ''].join(', ').replace(/, $/, ''); }).join('\n')) + '</textarea>', { cls: 'wf', hint: '판재 1장에서 6개가 나오면 개당 수량 0.17 · 헬리코일 4개면 4 · 품목코드는 「자재·재고」에서 확인 (예: RM-0004, ST-0003)' }) +
    fld('공정 — 한 줄에 「공정, 작업반, 준비 시간, 개당 분」 또는 「공정, 외주, , , 외주처, 개당 단가」', '<textarea id="bmS" style="min-height:150px">' + esc(stTxt) + '</textarea>', { cls: 'wf', hint: '예) 5축 정삭, MCT·5축 가공, 2, 35 · 열처리, 외주, , , ' + (vs[0] ? vs[0].name : '외주처') + ', 12000 · 작업반 이름: ' + lines().map(function (l) { return l.name; }).join(', ') }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="bomSave(\'' + esc(code) + '\')">' + ic('check') + '저장</button></div>');
}
function bomSave(code) {
  var bad = [], parts = [], steps = [];
  val('bmP').split('\n').forEach(function (r, k) { if (!r.trim()) return; var c = r.split(/\t|,/).map(function (x) { return x.trim(); }), i = L('item').find(function (x) { return x.code === (c[0] || '').toUpperCase(); }), q = +c[1]; if (!i || !(q > 0)) { bad.push('자재 ' + (k + 1) + '줄'); return; } parts.push({ item: i.id, qty: q, memo: c.slice(2).join(',') }); });
  val('bmS').split('\n').forEach(function (r, k) {
    if (!r.trim()) return; var c = r.split(/\t|,/).map(function (x) { return x.trim(); });
    if (c[1] === '외주') { var v = L('cust').find(function (x) { return x.kind === '외주' && (x.name === c[4] || x.code === c[4]); }); steps.push({ name: c[0], ln: 'OUT', vendor: v ? v.id : '', outPrice: +String(c[5] || 0).replace(/[^\d.]/g, '') || 0 }); if (c[4] && !v) bad.push('공정 ' + (k + 1) + '줄 외주처 「' + c[4] + '」'); return; }
    var l = L('_line').find(function (x) { return x.name === c[1] || x.id === c[1]; }); if (!c[0] || !l) { bad.push('공정 ' + (k + 1) + '줄 작업반 「' + (c[1] || '') + '」'); return; }
    steps.push({ name: c[0], ln: l.id, setup: +c[2] || 0, cyc: +c[3] || 0 });
  });
  if (bad.length) { toast('확인해 주세요: ' + bad.join(', ')); return; }
  if (!steps.length) { toast('공정을 한 줄 이상 넣어 주세요'); return; }
  var old = bomOf(code), b = old || { id: bomId(code), code: code };
  var it = L('item').find(function (i) { return i.code === code; }); b.item = it ? it.id : ''; b.ver = val('bmV') || '1'; b.memo = val('bmM'); b.parts = parts; b.steps = steps;
  put('bom', b); chg('bom', b.id, (old ? 'BOM 고침 ' : 'BOM 만듦 ') + code + ' 판 ' + b.ver); closeModal(); toast('저장했습니다'); go('bom/i/' + encodeURIComponent(code));
}
function bomCopy(code) {
  var to = (prompt('복사해 넣을 품번 (제품 품목에 있어야 합니다)') || '').trim().toUpperCase(); if (!to) return;
  var it = L('item').find(function (i) { return i.code === to && i.kind === '제품'; }); if (!it) { toast('제품 품목에 없는 품번입니다'); return; }
  if (bomOf(to) && !confirm(to + '에 이미 BOM이 있습니다. 덮어쓸까요?')) return;
  var b = JSON.parse(JSON.stringify(bomOf(code))); b.id = bomId(to); b.code = to; b.item = it.id; b.ver = '1'; b.memo = code + '에서 복사'; delete b.del; put('bom', b); chg('bom', b.id, 'BOM 복사 ' + code + ' → ' + to); go('bom/i/' + encodeURIComponent(to));
}
function bomCsv() { var rows = [['품번', '판', '구분', '순서', '품목코드·공정', '이름', '개당수량·준비시간', '개당분', '외주처', '외주단가']]; L('bom').forEach(function (b) { b.parts.forEach(function (p, k) { var i = byId('item', p.item) || {}; rows.push([b.code, b.ver, '자재', k + 1, i.code, i.name, p.qty, '', '', '']); }); b.steps.forEach(function (s, k) { rows.push([b.code, b.ver, s.ln === 'OUT' ? '외주' : '공정', k + 1, s.name, s.ln === 'OUT' ? '외주' : lineName(s.ln), s.setup || '', s.cyc || '', s.ln === 'OUT' ? custName(s.vendor) : '', s.outPrice || '']); }); }); csvDown('BOM_' + today(), rows); }

/* ---------- 소재 출고 (작업지시 화면) ---------- */
function bomIssue(wid) {
  var w = byId('wo', wid), b = bomOf(w.code); if (!b) { toast('이 품번 BOM이 없습니다'); return; }
  var rows = b.parts.map(function (p, k) { var i = byId('item', p.item) || {}, need = Math.ceil((+p.qty || 0) * w.qty), lots = lotStock(p.item), lk = Object.keys(lots).filter(function (x) { return lots[x] > 0; }), have = stockOf(p.item);
    return '<tr><td>' + esc(i.code) + ' ' + esc(i.name) + ' <span class="sub">' + esc(i.spec || '') + '</span></td><td class="n">' + need + ' ' + esc(i.unit || '') + '</td><td class="n">' + num(have) + (have < need ? ' <span class="tag bad">모자람</span>' : '') + '</td><td>' + (lk.length ? '<select class="biL" data-k="' + k + '" style="min-height:36px"><option value="">(로트 없이)</option>' + lk.map(function (x) { return '<option ' + (x === w.matLot ? 'selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' : '') + '</td><td><input class="biQ" data-k="' + k + '" value="' + need + '" inputmode="decimal" style="width:70px;text-align:right;min-height:36px"></td></tr>'; }).join('');
  modal('<h2>소재 출고 — ' + esc(w.no) + ' (' + num(w.qty) + '개)</h2><div class="sub">BOM 개당 수량 × 로트 수량을 올림한 값입니다. 실제로 꺼낸 수량으로 고치세요. 소재 로트(히트 번호)를 고르면 로트 추적에 이어집니다.</div><div class="tw" style="margin-top:8px"><table class="t"><thead><tr><th>자재</th><th class="n">필요</th><th class="n">재고</th><th>로트</th><th class="n">출고</th></tr></thead><tbody>' + rows + '</tbody></table></div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="bomIssueSave(\'' + wid + '\')">' + ic('check') + '출고 기록</button></div>');
}
function bomIssueSave(wid) {
  var w = byId('wo', wid), b = bomOf(w.code), n = 0, firstLot = '';
  document.querySelectorAll('.biQ').forEach(function (e) { var k = +e.dataset.k, q = +e.value || 0, p = b.parts[k]; if (q <= 0) return; var le = document.querySelector('.biL[data-k="' + k + '"]'), lot = le ? le.value : ''; var i = byId('item', p.item) || {};
    put('stockio', { id: uid('sio'), date: today(), item: p.item, io: 'out', qty: q, lot: lot, wo: wid, price: i.price || 0, ref: '소재 출고 ' + w.no, ln: (w.steps[0] || {}).ln || '' }); n++; if (lot && !firstLot && i.kind === '원자재') firstLot = lot; });
  if (!n) { toast('출고 수량을 넣어 주세요'); return; }
  if (firstLot && !w.matLot) w.matLot = firstLot; w.matIssued = today(); put('wo', w); chg('wo', wid, '소재 출고 ' + n + '줄'); closeModal(); toast('출고했습니다'); render();
}

/* ---------- 외주가공 ---------- */
function outOpen() { var out = []; L('wo').forEach(function (w) { if (w.status === 'done') return; (w.steps || []).forEach(function (s) { if (s.ln === 'OUT' && s.sent && !s.done) out.push({ w: w, s: s }); }); }); return out; }
function outView(m) {
  m = m || monthOf(today());
  var op = outOpen().sort(function (a, b) { return a.s.sent < b.s.sent ? -1 : 1; }), lead = +((S.cfg.cost || {}).outDays) || 7;
  var next = []; L('wo').forEach(function (w) { if (w.status === 'done') return; var c = woCur(w); if (c && c.ln === 'OUT' && !c.sent) next.push({ w: w, s: c }); });
  var h = '<div class="g2"><div class="card"><h3>' + ic('truck') + '외주 나가 있는 것 ' + op.length + '건</h3>' + (op.length ? '<table class="t"><tbody>' + op.map(function (x) { var d = dayDiff(x.s.sent, today()); return '<tr style="cursor:pointer" onclick="go(\'work/' + x.w.id + '\')"><td><b>' + esc(x.s.name) + '</b><div class="sub">' + woName(x.w.id) + '</div></td><td>' + esc(custName(x.s.vendor)) + '</td><td class="n">' + num(x.s.sentQty || x.w.qty) + '개</td><td>' + x.s.sent + '<br><span class="tag' + (d > lead ? ' bad' : '') + '">' + d + '일째</span></td></tr>'; }).join('') + '</tbody></table><div class="sub" style="margin-top:6px">' + lead + '일 넘으면 빨간 표시 (원가 기준 탭에서 바꿈)</div>' : empty('없습니다')) + '</div>' +
    '<div class="card"><h3>' + ic('clock') + '보낼 차례인 것 ' + next.length + '건</h3>' + (next.length ? '<table class="t"><tbody>' + next.map(function (x) { return '<tr style="cursor:pointer" onclick="go(\'work/' + x.w.id + '\')"><td><b>' + esc(x.s.name) + '</b><div class="sub">' + woName(x.w.id) + '</div></td><td>' + esc(custName(bomOutVendor(x.w, x.s)) || '') + '</td><td class="n">' + num(x.w.qty) + '개</td><td>납기 ' + x.w.due + '</td></tr>'; }).join('') + '</tbody></table>' : empty('없습니다')) + '</div></div>';
  var done = []; L('wo').forEach(function (w) { (w.steps || []).forEach(function (s) { if (s.ln === 'OUT' && s.done && monthOf(s.doneAt || '') === m) done.push({ w: w, s: s }); }); });
  var by = {}; done.forEach(function (x) { var k = x.s.vendor || '-'; var b = by[k] = by[k] || { n: 0, q: 0, c: 0 }; b.n++; b.q += +x.s.good || 0; b.c += +x.s.outCost || 0; });
  h += '<div class="card" style="margin-top:14px"><div class="bar"><h3 style="margin:0">' + ic('chart') + '외주 받은 것 · 비용</h3><input type="month" value="' + m + '" onchange="go(\'bom/out/\'+this.value)" style="width:auto"><span class="sp"></span><button class="btn" onclick="outCsv(\'' + m + '\')">' + ic('down') + '외주 비용 CSV (매입 대조)</button></div>' +
    '<div class="tw"><table class="t"><thead><tr><th>외주처</th><th class="n">건수</th><th class="n">수량</th><th class="n">금액(공급가)</th></tr></thead><tbody>' + (Object.keys(by).length ? Object.keys(by).map(function (k) { return '<tr><td>' + esc(custName(k)) + '</td><td class="n">' + by[k].n + '</td><td class="n">' + num(by[k].q) + '</td><td class="n">' + num(by[k].c) + '</td></tr>'; }).join('') : '<tr><td colspan="4">' + empty('이 달 받은 외주가 없습니다') + '</td></tr>') + '</tbody></table></div>' +
    (done.length ? '<div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>받은 날</th><th>공정</th><th>작업지시</th><th>외주처</th><th class="n">수량</th><th class="n">단가</th><th class="n">금액</th><th class="n">걸린 날</th></tr></thead><tbody>' + done.map(function (x) { return '<tr><td>' + x.s.doneAt + '</td><td>' + esc(x.s.name) + '</td><td>' + woName(x.w.id) + '</td><td>' + esc(custName(x.s.vendor)) + '</td><td class="n">' + num(x.s.good) + '</td><td class="n">' + num(x.s.outPrice || 0) + '</td><td class="n">' + num(x.s.outCost || 0) + '</td><td class="n">' + (x.s.sent ? dayDiff(x.s.sent, x.s.doneAt) + '일' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') + '</div>';
  return h;
}
function outCsv(m) { var rows = [['받은날', '외주처코드', '외주처', '공정', '작업지시', '로트', '품번', '수량', '단가', '금액', '보낸날']]; L('wo').forEach(function (w) { (w.steps || []).forEach(function (s) { if (s.ln === 'OUT' && s.done && monthOf(s.doneAt || '') === m) { var c = byId('cust', s.vendor) || {}; rows.push([s.doneAt, c.code, c.name, s.name, w.no, w.lot, w.code, s.good, s.outPrice || 0, s.outCost || 0, s.sent]); } }); }); csvDown('외주비용_' + m, rows); }

/* ---------- 로트 원가 ---------- */
function woCost(w) {
  var matRows = L('stockio').filter(function (x) { return x.wo === w.id && x.io === 'out'; });
  var mat = matRows.reduce(function (q, x) { var i = byId('item', x.item) || {}; return q + (+x.qty || 0) * (+(x.price || i.price) || 0); }, 0);
  var lab = 0, byLn = {}; L('prod').filter(function (p) { return p.wo === w.id; }).forEach(function (p) { var c = (+p.hrs || 0) * lineRate(p.ln); lab += c; byLn[p.ln] = (byLn[p.ln] || 0) + (+p.hrs || 0); });
  var out = (w.steps || []).reduce(function (q, s) { return q + (+s.outCost || 0); }, 0), ovh = Math.round((mat + lab + out) * (+costCfg().ovh || 0) / 100);
  var good = (L('stockio').find(function (x) { return x.lot === w.lot && x.io === 'in' && /생산 입고/.test(x.ref || ''); }) || {}).qty || 0;
  var so = w.so ? byId('sorder', w.so) : null, price = so && so.lines[w.soLine] ? so.lines[w.soLine].price : 0, tot = mat + lab + out + ovh;
  return { mat: Math.round(mat), lab: Math.round(lab), out: out, ovh: ovh, tot: Math.round(tot), good: good, unit: good ? Math.round(tot / good) : 0, price: price, byLn: byLn, matRows: matRows };
}
function lotCostList() {
  var ws = L('wo').filter(function (w) { return w.status === 'done'; }).sort(function (a, b) { return (a.doneAt || '') < (b.doneAt || '') ? 1 : -1; });
  var h = '<div class="note">끝난 로트마다 실제로 든 돈: 소재 출고 금액 + 작업일보 시간 × 시간당 비용 + 외주 금액 + 간접비. 시간당 비용·간접비는 「원가 기준」 탭 값입니다 (예시).</div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>로트</th><th>품번</th><th>완료</th><th class="n">양품</th><th class="n">자재</th><th class="n">가공(시간)</th><th class="n">외주</th><th class="n">간접비</th><th class="n">합계</th><th class="n">개당</th><th class="n">수주 단가</th><th class="n">이익률</th></tr></thead><tbody>' +
    (ws.length ? ws.map(function (w) { var c = woCost(w), mg = c.price && c.unit ? Math.round((c.price - c.unit) / c.price * 1000) / 10 : null; return '<tr style="cursor:pointer" onclick="go(\'bom/cost/' + w.id + '\')"><td><b>' + esc(w.no) + '</b><div class="sub">' + esc(w.lot) + '</div></td><td>' + woTitle(w) + '</td><td>' + (w.doneAt || '') + '</td><td class="n">' + num(c.good) + '</td><td class="n">' + (c.mat ? num(c.mat) : '<span class="tag warn">출고 없음</span>') + '</td><td class="n">' + num(c.lab) + '<div class="sub">' + num(woHrs(w)) + '시간</div></td><td class="n">' + num(c.out) + '</td><td class="n">' + num(c.ovh) + '</td><td class="n"><b>' + num(c.tot) + '</b></td><td class="n">' + num(c.unit) + '</td><td class="n">' + (c.price ? num(c.price) : '') + '</td><td class="n">' + (mg == null ? '' : '<span class="tag ' + (mg < 0 ? 'bad' : mg < 15 ? 'warn' : 'ok') + '">' + mg + '%</span>') + '</td></tr>'; }).join('') : '<tr><td colspan="12">' + empty('끝난 로트가 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}
function woCostView(id) {
  var w = byId('wo', id); if (!w) return { title: '원가', html: empty('없음'), back: 'bom/lotcost' };
  var c = woCost(w), b = bomOf(w.code);
  var h = '<div class="card"><div class="sub">' + esc(w.no) + ' · 로트 ' + esc(w.lot) + ' · 양품 ' + num(c.good) + '개</div><h2 style="margin:2px 0 8px;font-size:21px">' + woTitle(w) + ' 원가</h2><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">' +
    [['자재', c.mat], ['가공', c.lab], ['외주', c.out], ['간접비', c.ovh], ['합계', c.tot], ['개당', c.unit]].map(function (x) { return '<div>' + kpi(x[0], num(x[1]) + '<small>원</small>', '') + '</div>'; }).join('') + '</div>' + (c.price ? '<div class="note" style="margin-top:10px">수주 단가 ' + num(c.price) + '원 · 개당 이익 ' + num(c.price - c.unit) + '원 (' + Math.round((c.price - c.unit) / c.price * 1000) / 10 + '%)</div>' : '') + '</div>';
  h += '<div class="g2"><div class="card"><h3>자재 출고</h3>' + (c.matRows.length ? '<table class="t"><tbody>' + c.matRows.map(function (x) { var i = byId('item', x.item) || {}; return '<tr><td>' + esc(i.code) + ' ' + esc(i.name) + '</td><td class="sub">' + esc(x.lot || '') + '</td><td class="n">' + x.qty + '</td><td class="n">' + num((+x.qty || 0) * (+(x.price || i.price) || 0)) + '</td></tr>'; }).join('') + '</tbody></table>' : empty('소재 출고 기록이 없습니다 — 작업지시 화면 「소재 출고」')) + '</div>' +
    '<div class="card"><h3>가공 시간 (작업일보)</h3><table class="t"><tbody>' + Object.keys(c.byLn).map(function (k) { return '<tr><td>' + esc(lineName(k)) + '</td><td class="n">' + num(c.byLn[k]) + '시간</td><td class="n">× ' + num(lineRate(k)) + '</td><td class="n">' + num(Math.round(c.byLn[k] * lineRate(k))) + '</td></tr>'; }).join('') + '</tbody></table>' + (b ? '<div class="sub" style="margin-top:6px">BOM 계획 ' + num(b.steps.reduce(function (q, s) { return q + (s.ln === 'OUT' ? 0 : stepPlanHrs(s, w.qty)); }, 0)) + '시간 · 실제 ' + num(woHrs(w)) + '시간</div>' : '') + '</div></div>';
  return { title: '로트 원가 ' + esc(w.no), html: h, back: 'bom/lotcost' };
}
function costRateView() {
  var c = costCfg();
  return '<div class="note w">예시값입니다. 회사 인건비·설비 감가상각·전기료 등으로 시간당 비용을 정해 넣으세요. 원가는 견적·이익 판단 참고용입니다.</div><div class="card"><div class="fl">' +
    fld('사람 시간당 비용 (원)', inp('crL', c.labor, { im: 'numeric' }), { hint: '평균 시급 + 4대보험 사업주 몫 등' }) +
    lines().map(function (l) { return fld(l.name + ' 설비 시간당 비용 (원)', inp('crLn_' + l.id, (c.line || {})[l.id] || '', { im: 'numeric' })); }).join('') +
    fld('간접비 (%)', inp('crO', c.ovh, { im: 'numeric' }), { hint: '임대료·관리비 등을 직접비에 비율로' }) + fld('외주 지연 표시 (일)', inp('crD', c.outDays || 7, { im: 'numeric' })) +
    '</div><div class="acts"><button class="btn pri" onclick="costRateSave()">' + ic('check') + '저장</button></div></div>';
}
function costRateSave() { var n = function (id) { return +val(id).replace(/,/g, '') || 0; }, ln = {}; lines().forEach(function (l) { ln[l.id] = n('crLn_' + l.id); }); S.cfg.cost = { labor: n('crL'), line: ln, ovh: n('crO'), outDays: n('crD') || 7 }; chg('cfg', 'cost', '원가 기준 고침'); save(); toast('저장했습니다'); render(); }

// 작업지시 상세 화면에 붙는 칸 (prod.js WO_HOOKS)
WO_HOOKS.push(function (w) {
  var b = bomOf(w.code), iss = L('stockio').filter(function (x) { return x.wo === w.id && x.io === 'out'; });
  var h = '<div class="card"><h3>' + ic('layers') + 'BOM·소재' + (b ? ' <span class="tag ok">판 ' + esc(b.ver || '1') + '</span>' : ' <span class="tag warn">BOM 없음</span>') + '<a class="r" style="cursor:pointer" onclick="go(\'bom/i/' + encodeURIComponent(w.code) + '\')">BOM 보기 →</a></h3>';
  h += iss.length ? '<div class="sub">소재 출고 ' + (w.matIssued || '') + ': ' + iss.map(function (x) { var i = byId('item', x.item) || {}; return esc(i.name + ' ' + (i.spec || '')) + ' ' + x.qty + esc(i.unit || '') + (x.lot ? ' (' + esc(x.lot) + ')' : ''); }).join(', ') + '</div>' : '<div class="sub">아직 소재 출고 기록이 없습니다.</div>';
  if (canWo()) h += '<div class="row noprint" style="margin-top:8px">' + (b ? '<button class="btn' + (iss.length ? '' : ' pri') + '" onclick="bomIssue(\'' + w.id + '\')">' + ic('box') + '소재 출고' + (iss.length ? ' 더' : '') + '</button>' : '<button class="btn" onclick="bomEdit(\'' + esc(w.code) + '\')">BOM 만들기</button>') + (w.status === 'done' ? '<button class="btn" onclick="go(\'bom/cost/' + w.id + '\')">' + ic('chart') + '로트 원가</button>' : '') + '</div>';
  return h + '</div>';
});
