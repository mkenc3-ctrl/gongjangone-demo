// 팩토리ONE © 2026 이상호 — 수주·출하·매출
// 흐름: 수주 등록 → (줄마다) 작업지시(로트) 만들기 → 생산 완료·완제품 입고 → 출하 등록(준비) → 출하 검사 → 출하 확정(완제품 출고) → 거래명세서·출하검사 성적서 → 월 매출·회계용 엑셀
// 부가세율·검사 항목·납품 방법은 「기본 설정」 값. 수주 상태는 저장하지 않고 출하 기록으로 계산.
'use strict';
var SL = { f: 'open', q: '' };
function won(n) { return num(Math.round(n || 0)) + '원'; }
function vatRate() { return S.cfg.vat != null ? +S.cfg.vat : 0; }
function vatOf(supply) { return Math.floor(supply * vatRate() / 100); }
function custOf(id) { return byId('cust', id) || {}; }
function shipsOf(soId) { return L('ship').filter(function (s) { return s.so === soId; }); }
function shippedQty(soId, li, withReady) { return shipsOf(soId).reduce(function (a, s) { if (s.status === 'done' || (withReady && s.status === 'ready')) s.lines.forEach(function (l) { if (l.li === li) a += +l.qty || 0; }); return a; }, 0); }
function soAmt(so) { return so.lines.reduce(function (a, l) { return a + l.qty * (l.price || 0); }, 0); }
function shipAmt(sh) { var sp = sh.lines.reduce(function (a, l) { return a + l.qty * (l.price || 0); }, 0); return { sup: sp, vat: vatOf(sp), tot: sp + vatOf(sp) }; }
function soState(so) {
  if (so.cancel) return 'cancel';
  var all = true, any = false; so.lines.forEach(function (l, i) { var q = shippedQty(so.id, i); if (q < l.qty) all = false; if (q > 0) any = true; });
  if (all) return 'done'; if (any) return 'part';
  return so.lines.some(function (l) { return (l.wo || []).length; }) ? 'prod' : 'recv';
}
function soTag(so) { var s = soState(so); return { recv: '<span class="tag warn">접수</span>', prod: '<span class="tag info">생산 중</span>', part: '<span class="tag acc">일부 출하</span>', done: '<span class="tag ok">출하 완료</span>', cancel: '<span class="tag">취소</span>' }[s]; }
function shTag(sh) { return sh.status === 'done' ? '<span class="tag ok">출하 완료</span>' : sh.status === 'cancel' ? '<span class="tag">취소</span>' : sh.insp && sh.insp.res === '합격' ? '<span class="tag info">검사 합격 · 확정 전</span>' : sh.insp ? '<span class="tag bad">검사 불합격</span>' : '<span class="tag warn">출하 준비 · 검사 전</span>'; }
function soNextNo(pre, d) { var mm = (d || today()).replace(/-/g, '').slice(2, 6), coll = pre === 'SO' ? 'sorder' : 'ship', n = L(coll).filter(function (x) { return String(x.no).indexOf(pre + '-' + mm) === 0; }).length, no; do { n++; no = pre + '-' + mm + '-' + String(n).padStart(3, '0'); } while (L(coll).some(function (x) { return x.no === no; })); return no; }
function fgFree(itemId) {   // 완제품 로트별 남은 수량 (출하 준비로 잡아 둔 것 뺌)
  var m = lotStock(itemId);
  L('ship').filter(function (s) { return s.status === 'ready'; }).forEach(function (s) { s.lines.forEach(function (l) { if (l.item === itemId && l.lot && m[l.lot] != null) m[l.lot] -= l.qty; }); });
  return m;
}
function lineRow(so, l, i) { return { so: so, l: l, i: i, sh: shippedQty(so.id, i), rdy: shippedQty(so.id, i, true) - shippedQty(so.id, i) }; }
function openLines() {
  var out = []; L('sorder').forEach(function (so) { if (so.cancel) return; so.lines.forEach(function (l, i) { var x = lineRow(so, l, i); if (x.sh < l.qty) out.push(x); }); });
  return out.sort(function (a, b) { return a.l.due < b.l.due ? -1 : 1; });
}
function lineWoPct(l) { var ws = (l.wo || []).map(function (id) { return byId('wo', id); }).filter(function (w) { return w && !w.del; }); if (!ws.length) return null; return Math.round(ws.reduce(function (a, w) { return a + woPct(w) * w.qty; }, 0) / Math.max(1, ws.reduce(function (a, w) { return a + w.qty; }, 0))); }
function lineRisk(x) { var p = lineWoPct(x.l), d = dayDiff(today(), x.l.due); if (d < 0) return 'late'; if (p == null) return d <= 30 ? 'nowo' : ''; return (d <= 7 && p < 90) || (d <= 14 && p < 60) ? 'risk' : ''; }

V.sales = function (arg) {
  arg = arg || '';
  var a = arg.split('/'), sub = a[0], id = a[1];
  if (sub === 'so' && id) return soDetail(id);
  if (sub === 'sh' && id) return shDetail(id);
  if (sub === 'print' && id) return shPrint(id);
  if (sub === 'cert' && id) return shCert(id);
  var tab = sub || 'due', tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'sales/' + k + '\')">' + lb + '</a>'; };
  var rdy = L('ship').filter(function (s) { return s.status === 'ready'; }).length;
  var h = '<div class="tabs">' + tb('due', '납기 관리') + tb('so', '수주 (' + L('sorder').filter(function (o) { var s = soState(o); return s !== 'done' && s !== 'cancel'; }).length + ')') + tb('ship', '출하' + (rdy ? ' (준비 ' + rdy + ')' : '')) + tb('month', '월 매출') + tb('cust', '거래처') + '</div>';
  h += tab === 'so' ? soList() : tab === 'ship' ? shList() : tab === 'month' ? salesMonth(id) : tab === 'cust' ? custList() : dueView();
  return { title: '수주·출하·매출', html: h };
};

/* ---------- 납기 관리 ---------- */
function dueView() {
  var T = today(), ol = openLines(), mon = monthOf(T);
  var monSup = L('ship').filter(function (s) { return s.status === 'done' && monthOf(s.date) === mon; }).reduce(function (a, s) { return a + shipAmt(s).sup; }, 0);
  var openAmt = ol.reduce(function (a, x) { return a + (x.l.qty - x.sh) * (x.l.price || 0); }, 0);
  var in7 = ol.filter(function (x) { var d = dayDiff(T, x.l.due); return d >= 0 && d <= 7; }), late = ol.filter(function (x) { return x.l.due < T; }), risk = ol.filter(function (x) { return lineRisk(x) === 'risk'; });
  var h = '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(190px,1fr));margin-bottom:12px">' +
    '<div class="card">' + kpi('이번 달 매출 (공급가)', num(Math.round(monSup / 10000)) + '<small>만원</small>', '출하 완료 기준') + '</div>' +
    '<div class="card">' + kpi('남은 수주 금액', num(Math.round(openAmt / 10000)) + '<small>만원</small>', ol.length + '줄') + '</div>' +
    '<div class="card">' + kpi('7일 안 납기', in7.length + '<small>건</small>', risk.length ? '<span class="tag bad">위험 ' + risk.length + '</span>' : '') + '</div>' +
    '<div class="card">' + kpi('납기 지남', late.length + '<small>건</small>', late.length ? '고객에게 일정 알림 필요' : '') + '</div></div>';
  h += '<div class="bar"><button class="btn pri" onclick="soEdit()">' + ic('plus') + '수주 등록</button><span class="sp"></span><span class="sub">출하 안 끝난 수주를 납기 순으로 봅니다</span></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>납기</th><th>고객</th><th>수주</th><th>품번·품명</th><th class="n">수주</th><th class="n">출하</th><th class="n">남음</th><th>생산</th><th class="n">완제품 재고</th><th>판단</th><th></th></tr></thead><tbody>' +
    (ol.length ? ol.map(function (x) {
      var l = x.l, p = lineWoPct(l), fg = Object.keys(fgFree(l.item)).reduce(function (a, k) { return a + Math.max(0, fgFree(l.item)[k]); }, 0), rem = l.qty - x.sh, rk = lineRisk(x), d = dayDiff(T, l.due);
      var judge = x.rdy ? '<span class="tag info">출하 준비 ' + x.rdy + '</span>' : fg >= rem - x.rdy && fg > 0 ? '<span class="tag ok">출하 가능</span>' : rk === 'late' ? '<span class="tag bad">납기 지남</span>' : rk === 'risk' ? '<span class="tag bad">납기 위험</span>' : rk === 'nowo' ? '<span class="tag warn">작업지시 없음</span>' : '<span class="tag">생산 중</span>';
      var act = fg > 0 && !x.rdy ? '<button class="btn sm pri" onclick="event.stopPropagation();shipNew(\'' + x.so.id + '\')">출하</button>' : p == null ? '<button class="btn sm" onclick="event.stopPropagation();soMakeWo(\'' + x.so.id + '\',' + x.i + ')">작업지시</button>' : '';
      return '<tr style="cursor:pointer" onclick="go(\'sales/so/' + x.so.id + '\')"><td>' + l.due + '<br>' + (d < 0 ? '<span class="tag bad">' + (-d) + '일 지남</span>' : '<span class="tag' + (d <= 7 ? ' warn' : '') + '">D-' + d + '</span>') + '</td><td>' + esc(custOf(x.so.cust).name || '') + '</td><td class="sub">' + esc(x.so.no) + '</td><td>' + esc(l.code) + ' ' + esc(l.name) + (x.so.sec === '대외비' ? ' <span class="tag bad">대외비</span>' : '') + '</td><td class="n">' + num(l.qty) + '</td><td class="n">' + num(x.sh) + '</td><td class="n"><b>' + num(rem) + '</b></td><td style="min-width:110px">' + (p == null ? '<span class="mut">-</span>' : '<div class="pb"><i' + (p >= 100 ? ' class="ok"' : '') + ' style="width:' + p + '%"></i></div><span class="sub">' + p + '%</span>') + '</td><td class="n">' + (fg ? num(fg) : '') + '</td><td>' + judge + '</td><td class="noprint">' + act + '</td></tr>';
    }).join('') : '<tr><td colspan="11">' + empty('출하 남은 수주가 없습니다') + '</td></tr>') + '</tbody></table></div>' +
    '<div class="sub" style="margin-top:8px">판단 기준: 납기 7일 안에 생산 90% 미만, 14일 안에 60% 미만이면 「납기 위험」. 생산 진행률은 연결된 작업지시의 공정 진행률입니다.</div></div>';
  return h;
}

/* ---------- 수주 ---------- */
function soList() {
  var q = SL.q.toLowerCase(), list = L('sorder').filter(function (o) { var s = soState(o); return (SL.f === 'all' || (SL.f === 'open' ? s !== 'done' && s !== 'cancel' : s === SL.f)) && (!q || (o.no + ' ' + (custOf(o.cust).name || '') + ' ' + (o.custPo || '') + ' ' + o.lines.map(function (l) { return l.code + ' ' + l.name; }).join(' ')).toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var h = '<div class="bar"><button class="btn pri" onclick="soEdit()">' + ic('plus') + '수주 등록</button><select style="width:auto" onchange="SL.f=this.value;render()">' + sel([['open', '진행 중'], ['done', '출하 완료'], ['cancel', '취소'], ['all', '전체']], SL.f) + '</select><input type="search" placeholder="수주번호·고객·품번·고객 발주번호" value="' + esc(SL.q) + '" oninput="SL.q=this.value" onkeydown="if(event.key===\'Enter\')render()" style="max-width:260px"><button class="btn" onclick="render()">' + ic('search') + '찾기</button><span class="sp"></span><button class="btn" onclick="soCsv()">' + ic('down') + '수주 CSV</button></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>수주번호</th><th>수주일</th><th>고객</th><th>고객 발주번호</th><th>품목</th><th class="n">금액(공급가)</th><th>가장 빠른 납기</th><th>상태</th></tr></thead><tbody>' +
    (list.length ? list.map(function (o) { var due = o.lines.map(function (l) { return l.due; }).sort()[0]; return '<tr style="cursor:pointer" onclick="go(\'sales/so/' + o.id + '\')"><td><b>' + esc(o.no) + '</b>' + (o.sec === '대외비' ? ' <span class="tag bad">대외비</span>' : '') + '</td><td>' + o.date + '</td><td>' + esc(custOf(o.cust).name || '') + '</td><td class="sub">' + esc(o.custPo || '') + '</td><td>' + esc(o.lines[0] ? o.lines[0].code + ' ' + o.lines[0].name : '') + (o.lines.length > 1 ? ' <span class="sub">외 ' + (o.lines.length - 1) + '</span>' : '') + '</td><td class="n">' + num(soAmt(o)) + '</td><td>' + (due || '') + '</td><td>' + soTag(o) + '</td></tr>'; }).join('') : '<tr><td colspan="8">' + empty('해당하는 수주가 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}
function soDetail(id) {
  var o = byId('sorder', id); if (!o || o.del) return { title: '수주', html: empty('없는 수주입니다'), back: 'sales/so' };
  var c = custOf(o.cust), st = soState(o), sup = soAmt(o);
  var h = '<div class="card"><div class="row" style="justify-content:space-between"><div><div class="sub">' + esc(o.no) + ' · 수주일 ' + o.date + (o.custPo ? ' · 고객 발주번호 ' + esc(o.custPo) : '') + '</div><h2 style="margin:2px 0 6px;font-size:21px">' + esc(c.name || '') + ' ' + soTag(o) + (o.sec === '대외비' ? ' <span class="tag bad">대외비</span>' : '') + '</h2>' +
    '<div class="sub">요구 서류: ' + ((o.terms || []).length ? o.terms.map(esc).join(' · ') : '없음') + '</div>' + (o.memo ? '<div class="sub">메모: ' + esc(o.memo) + '</div>' : '') + '</div><div style="text-align:right"><div class="kp">' + num(Math.round(sup / 10000)) + '<small>만원</small></div><div class="sub">공급가 ' + won(sup) + ' · 부가세 ' + won(vatOf(sup)) + '</div></div></div>' +
    '<div class="row noprint" style="margin-top:12px">' + (st !== 'done' && st !== 'cancel' ? '<button class="btn pri" onclick="shipNew(\'' + id + '\')">' + ic('truck') + '출하 등록</button><button class="btn" onclick="soEdit(\'' + id + '\')">' + ic('pen') + '고치기</button>' : '') + '<button class="btn" onclick="window.print()">' + ic('print') + '인쇄</button>' + (st === 'recv' || st === 'prod' ? '<button class="btn bad" onclick="soCancel(\'' + id + '\')">' + ic('x') + '수주 취소</button>' : '') + '</div></div>';
  h += '<div class="card"><h3>' + ic('list') + '품목 ' + o.lines.length + '줄</h3><div class="tw"><table class="t"><thead><tr><th>#</th><th>품번·품명</th><th class="n">수량</th><th class="n">단가</th><th class="n">금액</th><th>납기</th><th>작업지시(로트)</th><th class="n">출하</th><th class="n">남음</th><th class="noprint"></th></tr></thead><tbody>' +
    o.lines.map(function (l, i) {
      var sh = shippedQty(id, i), ws = (l.wo || []).map(function (w) { return byId('wo', w); }).filter(function (w) { return w && !w.del; }), woQ = ws.reduce(function (a, w) { return a + w.qty; }, 0);
      return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(l.code) + '</b> ' + esc(l.name) + '</td><td class="n">' + num(l.qty) + '</td><td class="n">' + num(l.price) + '</td><td class="n">' + num(l.qty * l.price) + '</td><td>' + l.due + (sh < l.qty && !o.cancel ? '<br>' + (l.due < today() ? '<span class="tag bad">지남</span>' : '<span class="tag">D-' + dayDiff(today(), l.due) + '</span>') : '') + '</td><td>' +
        (ws.length ? ws.map(function (w) { return '<a style="cursor:pointer" onclick="go(\'work/' + w.id + '\')">' + esc(w.no) + '</a> <span class="sub">' + esc(w.lot) + ' · ' + num(w.qty) + '개 · ' + (w.status === 'done' ? '완료' : woPct(w) + '%') + '</span>'; }).join('<br>') : '<span class="tag warn">없음</span>') + '</td><td class="n">' + num(sh) + '</td><td class="n">' + (l.qty - sh > 0 ? '<b>' + num(l.qty - sh) + '</b>' : '') + '</td><td class="noprint">' + (!o.cancel && woQ < l.qty ? '<button class="btn sm" onclick="soMakeWo(\'' + id + '\',' + i + ')">작업지시 만들기</button>' : '') + '</td></tr>';
    }).join('') + '<tr class="sum"><td colspan="4">합계 (부가세 별도)</td><td class="n">' + num(sup) + '</td><td colspan="5"></td></tr></tbody></table></div></div>';
  var ss = shipsOf(id);
  h += '<div class="card"><h3>' + ic('truck') + '출하 ' + ss.length + '건</h3>' + (ss.length ? '<div class="tw"><table class="t"><tbody>' + ss.map(function (s) { var a = shipAmt(s); return '<tr style="cursor:pointer" onclick="go(\'sales/sh/' + s.id + '\')"><td><b>' + esc(s.no) + '</b></td><td>' + s.date + '</td><td>' + s.lines.map(function (l) { return esc(o.lines[l.li] ? o.lines[l.li].code : '') + ' ' + num(l.qty) + '개 (' + esc(l.lot || '') + ')'; }).join(', ') + '</td><td class="n">' + num(a.tot) + '</td><td>' + shTag(s) + '</td></tr>'; }).join('') + '</tbody></table></div>' : empty('아직 출하가 없습니다')) + '</div>';
  var cg = L('chg').filter(function (x) { return x.coll === 'sorder' && x.ref === id; });
  if (cg.length) h += '<div class="card"><h3>' + ic('log') + '바꾼 기록</h3>' + cg.map(function (x) { return '<div class="sub">' + x.at.slice(0, 16).replace('T', ' ') + ' · ' + esc(userName(x.by)) + ' · ' + esc(x.what) + (x.why ? ' (' + esc(x.why) + ')' : '') + '</div>'; }).join('') + '</div>';
  return { title: '수주 ' + esc(o.no), html: h, back: 'sales/so' };
}
function soEdit(id) {
  var o = id ? byId('sorder', id) : { no: soNextNo('SO'), date: today(), sec: '일반', terms: ['출하검사 성적서'], lines: [] }, cs = L('cust').filter(function (c) { return c.kind === '매출'; });
  var fg = L('item').filter(function (i) { return i.kind === '제품'; });
  modal('<h2>' + (id ? '수주 고치기' : '수주 등록') + '</h2><div class="fl">' +
    fld('수주번호', inp('soNo', o.no), { req: 1 }) + fld('고객', '<select id="soC">' + sel(cs.map(function (c) { return [c.id, c.name]; }), o.cust, '고르세요') + '</select>', { req: 1, hint: '없으면 「거래처」 탭에서 먼저 등록' }) +
    fld('수주일', inp('soD', o.date, { type: 'date' })) + fld('고객 발주번호', inp('soP', o.custPo, { ph: '고객 발주서에 적힌 번호' })) +
    fld('보안 등급', '<select id="soSec">' + sel(S.cfg.secLevels || ['일반'], o.sec) + '</select>') +
    fld('요구 서류', (S.cfg.soTerms || []).map(function (t2) { return '<label class="chk"><input type="checkbox" class="soT" value="' + esc(t2) + '" ' + ((o.terms || []).indexOf(t2) >= 0 ? 'checked' : '') + '> ' + esc(t2) + '</label>'; }).join(' '), { cls: 'wf' }) +
    fld('품목 — 한 줄에 「품번, 품명, 수량, 단가, 납기」', '<textarea id="soL" style="min-height:150px">' + esc(o.lines.map(function (l) { return l.code + ', ' + l.name + ', ' + l.qty + ', ' + l.price + ', ' + l.due; }).join('\n')) + '</textarea>', { cls: 'wf', hint: '예) SP-B1120, 센서 마운트 브래킷, 40, 980000, ' + addDays(today(), 45) + ' · 품번이 제품 목록에 있으면 품명을 비워도 됩니다. 엑셀에서 다섯 칸을 복사해 붙여도 됩니다.' + (fg.length ? ' 등록된 제품: ' + fg.slice(0, 8).map(function (i) { return i.code; }).join(', ') + (fg.length > 8 ? ' 외' : '') : '') }) +
    fld('메모', inp('soM', o.memo), { cls: 'wf' }) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="soSave(\'' + (id || '') + '\')">' + ic('check') + '저장</button></div>');
}
function soSave(id) {
  var o = id ? byId('sorder', id) : { id: uid('so'), lines: [] }, no = val('soNo');
  if (!no || !val('soC')) { toast('수주번호와 고객을 넣어 주세요'); return; }
  if (L('sorder').some(function (x) { return x.no === no && x.id !== o.id; })) { toast('같은 수주번호가 있습니다'); return; }
  var bad = [], ls = [];
  val('soL').split('\n').forEach(function (r2, k) {
    if (!r2.trim()) return; var c = r2.split(/\t|,(?![^(]*\))/).map(function (x) { return x.trim(); }), code = (c[0] || '').toUpperCase(), it = L('item').find(function (i) { return i.code === code; });
    var q = +String(c[2] || '').replace(/,/g, ''), pr = +String(c[3] || '').replace(/,/g, ''), due = impDate(c[4] || '');
    if (!code || !(q > 0) || isNaN(pr) || !due || due === 'X' || (!c[1] && !it)) { bad.push(k + 1); return; }
    var old = o.lines[ls.length];
    ls.push({ item: it ? it.id : '', code: code, name: c[1] || it.name, qty: q, price: pr, due: due, wo: old && old.code === code ? old.wo || [] : [] });
  });
  if (bad.length) { toast(bad.join(', ') + '번째 줄을 확인해 주세요 (품번, 품명, 수량, 단가, 납기)'); return; }
  if (!ls.length) { toast('품목을 한 줄 이상 넣어 주세요'); return; }
  if (id) { var low = ls.filter(function (l, i) { return shippedQty(id, i, true) > l.qty; }); if (low.length) { toast('이미 출하(준비)한 수량보다 적게 줄일 수 없습니다'); return; } }
  var sec = val('soSec');
  ls.forEach(function (l) { if (!l.item) { var it = put('item', { id: 'itFG' + l.code.replace(/[^A-Za-z0-9]/g, '') + Date.now().toString(36).slice(-3), code: l.code, name: l.name, spec: '', unit: '개', kind: '제품', cat: '제품', price: l.price, safe: 0, wh: '완제품 창고', sec: sec }); l.item = it.id; } });
  o.no = no; o.cust = val('soC'); o.date = val('soD') || today(); o.custPo = val('soP'); o.sec = sec; o.terms = Array.prototype.map.call(document.querySelectorAll('.soT:checked'), function (e) { return e.value; }); o.lines = ls; o.memo = val('soM');
  if (id) chg('sorder', id, '수주 고침 (' + ls.length + '줄, ' + num(soAmt(o)) + '원)'); else chg('sorder', o.id, '수주 등록');
  put('sorder', o); closeModal(); toast('저장했습니다'); go('sales/so/' + o.id);
}
function soCancel(id) { var why = prompt('수주 취소 이유 (기록에 남습니다)'); if (!why) return; var o = byId('sorder', id); o.cancel = true; o.cancelWhy = why; chg('sorder', id, '수주 취소', why); put('sorder', o); render(); }
function soMakeWo(id, i) {
  var o = byId('sorder', id), l = o.lines[i], made = (l.wo || []).map(function (w) { return byId('wo', w); }).filter(function (w) { return w && !w.del; }).reduce(function (a, w) { return a + w.qty; }, 0);
  var it = byId('item', l.item) || {};
  WO_PRE = { so: id, li: i, code: l.code, name: l.name, cust: o.cust, qty: Math.max(1, l.qty - made), due: addDays(l.due, -3) < today() ? l.due : addDays(l.due, -3), sec: o.sec, mat: it.spec || '' };
  woEdit();
}
function soCsv() {
  var rows = [['수주번호', '수주일', '고객코드', '고객', '고객발주번호', '품번', '품명', '수량', '단가', '공급가액', '납기', '출하수량', '남은수량', '상태', '보안등급']];
  L('sorder').forEach(function (o) { var c = custOf(o.cust); o.lines.forEach(function (l, i) { var sh = shippedQty(o.id, i); rows.push([o.no, o.date, c.code, c.name, o.custPo, l.code, l.name, l.qty, l.price, l.qty * l.price, l.due, sh, l.qty - sh, { recv: '접수', prod: '생산중', part: '일부출하', done: '출하완료', cancel: '취소' }[soState(o)], o.sec]); }); });
  csvDown('수주내역_' + today(), rows);
}

/* ---------- 출하 ---------- */
function shList() {
  var list = L('ship').sort(function (a, b) { return (a.status === 'ready' ? 0 : 1) - (b.status === 'ready' ? 0 : 1) || (a.date < b.date ? 1 : -1); });
  var h = '<div class="note">순서: ① 출하 등록(완제품 로트와 수량 고르기) → ② 출하 검사(품질반장 등) → ③ 출하 확정 — 확정하면 완제품 재고에서 빠지고 거래명세서·성적서를 인쇄합니다.</div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>출하번호</th><th>출하일</th><th>고객</th><th>수주</th><th>품목·로트</th><th class="n">합계(부가세 포함)</th><th>상태</th><th class="noprint"></th></tr></thead><tbody>' +
    (list.length ? list.slice(0, 200).map(function (s) { var o = byId('sorder', s.so) || { lines: [] }, a = shipAmt(s); return '<tr style="cursor:pointer" onclick="go(\'sales/sh/' + s.id + '\')"><td><b>' + esc(s.no) + '</b></td><td>' + s.date + '</td><td>' + esc(custOf(s.cust).name || '') + '</td><td class="sub">' + esc(o.no || '') + '</td><td>' + s.lines.map(function (l) { return esc((o.lines[l.li] || {}).code || '') + ' ' + num(l.qty) + '개 <span class="sub">' + esc(l.lot || '') + '</span>'; }).join('<br>') + '</td><td class="n">' + num(a.tot) + '</td><td>' + shTag(s) + '</td><td class="noprint">' + (s.status === 'done' ? '<button class="btn sm" onclick="event.stopPropagation();go(\'sales/print/' + s.id + '\')">명세서</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="8">' + empty('출하 기록이 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}
function shipNew(soId) {
  var o = byId('sorder', soId), rows = '';
  o.lines.forEach(function (l, i) {
    var rem = l.qty - shippedQty(soId, i, true); if (rem <= 0) return;
    var lots = fgFree(l.item), lk = Object.keys(lots).filter(function (k) { return lots[k] > 0; });
    rows += '<tr><td><b>' + esc(l.code) + '</b> ' + esc(l.name) + '<div class="sub">납기 ' + l.due + '</div></td><td class="n">' + num(rem) + '</td><td>' + (lk.length ? '<select class="snL" data-i="' + i + '" style="min-height:36px">' + lk.map(function (k) { return '<option value="' + esc(k) + '">' + esc(k) + ' (' + num(lots[k]) + '개)</option>'; }).join('') + '</select>' : '<span class="tag warn">완제품 재고 없음</span>') + '</td><td>' + (lk.length ? '<input class="snQ" data-i="' + i + '" value="' + Math.min(rem, lots[lk[0]]) + '" inputmode="numeric" style="width:80px;text-align:right;min-height:36px">' : '') + '</td></tr>';
  });
  if (!rows) { toast('출하할 남은 수량이 없습니다'); return; }
  modal('<h2>출하 등록 — ' + esc(o.no) + ' · ' + esc(custOf(o.cust).name || '') + '</h2><div class="fl">' + fld('출하일', inp('snD', today(), { type: 'date' })) + fld('납품 방법', '<select id="snW">' + sel(S.cfg.shipWays || ['직접 납품']) + '</select>') + fld('메모', inp('snM', '', { ph: '예) 차량번호·인수자·박스 수' }), { cls: 'wf' }) + '</div>' +
    '<div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>품목</th><th class="n">남은 수주</th><th>완제품 로트</th><th class="n">이번 출하</th></tr></thead><tbody>' + rows + '</tbody></table></div><div class="sub" style="margin-top:6px">0으로 두면 그 줄은 이번에 보내지 않습니다. 재고가 없는 줄은 생산 입고 뒤에 출하하세요.</div>' +
    '<div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="shipSave(\'' + soId + '\')">' + ic('check') + '출하 등록</button></div>');
}
function shipSave(soId) {
  var o = byId('sorder', soId), ls = [], bad = '';
  document.querySelectorAll('.snQ').forEach(function (e) {
    var i = +e.dataset.i, q = +e.value.replace(/,/g, '') || 0; if (q <= 0) return;
    var l = o.lines[i], lot = document.querySelector('.snL[data-i="' + i + '"]').value, free = fgFree(l.item)[lot] || 0, rem = l.qty - shippedQty(soId, i, true);
    if (q > free) bad = l.code + ' 로트 ' + lot + ' 재고(' + free + ')보다 많습니다'; else if (q > rem) bad = l.code + ' 남은 수주(' + rem + ')보다 많습니다';
    var w = L('wo').find(function (x) { return x.lot === lot; });
    ls.push({ li: i, item: l.item, qty: q, price: l.price, lot: lot, wo: w ? w.id : '' });
  });
  if (bad) { toast(bad); return; } if (!ls.length) { toast('출하 수량을 넣어 주세요'); return; }
  var d = val('snD') || today(), sh = put('ship', { id: uid('sh'), no: soNextNo('SH', d), so: soId, cust: o.cust, date: d, way: val('snW'), lines: ls, status: 'ready', insp: null, memo: val('snM') });
  chg('ship', sh.id, '출하 등록 ' + sh.no); closeModal(); toast('출하 등록했습니다. 출하 검사를 해 주세요.'); go('sales/sh/' + sh.id);
}
function shDetail(id) {
  var s = byId('ship', id); if (!s || s.del) return { title: '출하', html: empty('없는 출하입니다'), back: 'sales/ship' };
  var o = byId('sorder', s.so) || { lines: [] }, c = custOf(s.cust), a = shipAmt(s), canOk = roleIn('adm fm');
  var h = '<div class="card"><div class="row" style="justify-content:space-between"><div><div class="sub">' + esc(s.no) + ' · 수주 <a style="cursor:pointer" onclick="go(\'sales/so/' + o.id + '\')">' + esc(o.no || '') + '</a>' + (o.custPo ? ' · 고객 발주 ' + esc(o.custPo) : '') + '</div><h2 style="margin:2px 0 6px;font-size:21px">' + esc(c.name || '') + ' ' + shTag(s) + '</h2><div class="sub">출하일 ' + s.date + ' · ' + esc(s.way || '') + (s.memo ? ' · ' + esc(s.memo) : '') + '</div></div><div style="text-align:right"><div class="kp">' + num(a.tot) + '<small>원</small></div><div class="sub">공급가 ' + num(a.sup) + ' · 부가세(' + vatRate() + '%) ' + num(a.vat) + '</div></div></div>' +
    '<div class="row noprint" style="margin-top:12px">' +
    (s.status === 'ready' ? '<button class="btn' + (s.insp ? '' : ' pri') + '" onclick="shInsp(\'' + id + '\')">' + ic('search') + '출하 검사' + (s.insp ? ' 다시' : '') + '</button>' + (canOk ? '<button class="btn' + (s.insp && s.insp.res === '합격' ? ' pri' : '') + '" onclick="shConfirm(\'' + id + '\')">' + ic('check') + '출하 확정</button>' : '') + '<button class="btn bad" onclick="shCancel(\'' + id + '\')">' + ic('x') + '출하 취소</button>' : '') +
    '<button class="btn" onclick="go(\'sales/print/' + id + '\')">' + ic('print') + '거래명세서</button><button class="btn" onclick="go(\'sales/cert/' + id + '\')">' + ic('doc') + '출하검사 성적서</button>' +
    (s.status === 'done' && roleIn('adm') ? '<button class="btn" onclick="shUndo(\'' + id + '\')">확정 풀기</button>' : '') + '</div></div>';
  h += '<div class="card"><h3>' + ic('box') + '출하 품목</h3><div class="tw"><table class="t"><thead><tr><th>품번·품명</th><th>로트</th><th>소재 로트</th><th class="n">수량</th><th class="n">단가</th><th class="n">공급가</th></tr></thead><tbody>' +
    s.lines.map(function (l) { var ol = o.lines[l.li] || {}, w = byId('wo', l.wo); return '<tr><td><b>' + esc(ol.code || '') + '</b> ' + esc(ol.name || '') + '</td><td>' + (l.lot ? '<a style="cursor:pointer" onclick="LT_Q=\'' + esc(l.lot) + '\';go(\'stock/lot\')">' + esc(l.lot) + '</a>' : '') + '</td><td class="sub">' + esc(w ? (w.mat || '') + ' ' + (w.matLot || '') : '') + '</td><td class="n">' + num(l.qty) + '</td><td class="n">' + num(l.price) + '</td><td class="n">' + num(l.qty * l.price) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  h += '<div class="card"><h3>' + ic('search') + '출하 검사</h3>' + (s.insp ? '<div><span class="tag ' + (s.insp.res === '합격' ? 'ok' : 'bad') + '">' + esc(s.insp.res) + '</span> ' + esc(userName(s.insp.by)) + ' · ' + s.insp.at.slice(0, 16).replace('T', ' ') + '</div>' + (S.cfg.shipChecks || []).map(function (k) { var v = (s.insp.chk || {})[k]; return '<div class="sub">' + (v === false ? '✕ ' : v === null ? '해당 없음 · ' : '✓ ') + esc(k) + '</div>'; }).join('') + (s.insp.memo ? '<div class="note">' + esc(s.insp.memo) + '</div>' : '') : empty('아직 검사하지 않았습니다')) + '</div>';
  if ((o.terms || []).length) h += '<div class="card"><h3>' + ic('doc') + '고객 요구 서류</h3>' + o.terms.map(function (t2) { return '<div class="li"><span class="tag">' + esc(t2) + '</span><div class="x"><span class="sub">' + (t2 === '출하검사 성적서' ? '이 화면 「출하검사 성적서」로 인쇄' : '해당 서류를 따로 챙겨 같이 보냄') + '</span></div></div>'; }).join('') + '</div>';
  return { title: '출하 ' + esc(s.no), html: h, back: 'sales/ship' };
}
function shInsp(id) {
  var s = byId('ship', id), old = s.insp || { chk: {} }, o = byId('sorder', s.so) || {};
  modal('<h2>출하 검사 — ' + esc(s.no) + '</h2><div class="tw"><table class="t"><thead><tr><th>항목</th><th>확인</th></tr></thead><tbody>' + (S.cfg.shipChecks || []).map(function (k, i) { var v = old.chk[k]; return '<tr><td>' + esc(k) + '</td><td><select class="siC" data-k="' + esc(k) + '" style="min-height:36px">' + sel([['ok', '이상 없음'], ['ng', '이상 있음'], ['na', '해당 없음']], v === false ? 'ng' : v === null || (/대외비/.test(k) && o.sec !== '대외비') ? 'na' : 'ok') + '</select></td></tr>'; }).join('') + '</tbody></table></div><div class="fl" style="margin-top:10px">' +
    fld('판정', '<select id="siR">' + sel(['합격', '불합격'], old.res || '합격') + '</select>') + fld('검사자', '<select id="siB">' + sel(activeStaff().filter(function (x) { return x.ln === 'L4' || !x.ln || /반장|검사/.test(x.pos || ''); }).map(function (x) { var u = userOfStaff(x.id); return [u ? u.id : x.id, x.name + ' (' + (x.pos || '') + ')']; }), old.by || ME.id) + '</select>') + fld('메모', inp('siM', old.memo, { ph: '불합격이면 내용과 조치' }), { cls: 'wf' }) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="shInspSave(\'' + id + '\')">저장</button></div>');
}
function shInspSave(id) {
  var s = byId('ship', id), chk = {}, ng = false;
  document.querySelectorAll('.siC').forEach(function (e) { chk[e.dataset.k] = e.value === 'ok' ? true : e.value === 'ng' ? false : null; if (e.value === 'ng') ng = true; });
  var res = val('siR'); if (res === '합격' && ng && !confirm('「이상 있음」 항목이 있는데 합격으로 할까요?')) return;
  if (res === '불합격' && !val('siM')) { toast('불합격 내용과 조치를 메모에 적어 주세요'); return; }
  s.insp = { by: val('siB'), at: nowIso(), res: res, chk: chk, memo: val('siM') }; chg('ship', id, '출하 검사 ' + res); put('ship', s); closeModal(); render();
}
function shConfirm(id) {
  var s = byId('ship', id);
  if (!s.insp || s.insp.res !== '합격') { toast('출하 검사 합격 뒤에 확정할 수 있습니다'); return; }
  var short = s.lines.filter(function (l) { return (lotStock(l.item)[l.lot] || 0) < l.qty; });
  if (short.length) { toast('완제품 재고가 모자랍니다: ' + short.map(function (l) { return l.lot; }).join(', ')); return; }
  if (!confirm('출하를 확정할까요? 완제품 재고에서 빠지고 매출로 잡힙니다.')) return;
  shConfirmDo(s); toast('출하 확정했습니다. 거래명세서를 인쇄하세요.'); render();
}
function shConfirmDo(s, by) {
  var ids = s.lines.map(function (l, k) { var x = put('stockio', { id: 'sio' + s.id + '_' + k, date: s.date, item: l.item, io: 'out', qty: l.qty, lot: l.lot, ship: s.id, ref: '출하 ' + s.no, wh: '완제품 창고' }); return x.id; });
  s.status = 'done'; s.doneAt = nowIso(); s.doneBy = ME.id; chg('ship', s.id, '출하 확정 ' + s.no + ' ' + num(shipAmt(s).tot) + '원', by || ''); put('ship', s); return ids;
}
function shShort(s) { return s.lines.filter(function (l) { return (lotStock(l.item)[l.lot] || 0) < l.qty; }); }
function shCancel(id) { if (!confirm('출하 준비를 취소할까요?')) return; var s = byId('ship', id); s.status = 'cancel'; chg('ship', id, '출하 취소'); put('ship', s); go('sales/ship'); }
function shUndo(id) {
  var why = prompt('확정을 푸는 이유 (반품·수량 착오 등, 기록에 남습니다)'); if (!why) return;
  var s = byId('ship', id); L('stockio').filter(function (x) { return x.ship === id; }).forEach(function (x) { delRow('stockio', x.id, '출하 확정 풀기: ' + why); });
  s.status = 'ready'; s.doneAt = ''; chg('ship', id, '출하 확정 풀기', why); put('ship', s); render();
}

/* ---------- 인쇄: 거래명세서 (공급자 보관용 + 공급받는자 보관용) ---------- */
function shPrint(id) {
  var s = byId('ship', id); if (!s) return { title: '거래명세서', html: empty('없음'), back: 'sales/ship' };
  var o = byId('sorder', s.so) || { lines: [] }, c = custOf(s.cust), a = shipAmt(s), co = S.co;
  var party = function (k, x) { return '<td style="width:50%;vertical-align:top;padding:0"><table class="pt"><tbody><tr><th rowspan="4" style="width:26px;writing-mode:vertical-rl;letter-spacing:4px">' + k + '</th><th style="width:70px">등록번호</th><td colspan="3"><b>' + esc(x.bizno || x.bizNo || '') + '</b></td></tr><tr><th>상호</th><td>' + esc(x.name || '') + '</td><th style="width:44px">성명</th><td>' + esc(x.ceo || '') + '</td></tr><tr><th>주소</th><td colspan="3">' + esc(x.addr || '') + '</td></tr><tr><th>업태</th><td>' + esc(x.bizType || '') + '</td><th>종목</th><td>' + esc(x.bizItem || '') + '</td></tr></tbody></table></td>'; };
  var one = function (who) {
    return '<div class="doc"><div class="row" style="justify-content:space-between;align-items:flex-end"><h2>거 래 명 세 서</h2><span class="sub">(' + who + ' 보관용)</span></div><div class="row" style="justify-content:space-between;margin-bottom:6px"><span>작성일자 <b>' + s.date + '</b></span><span>번호 ' + esc(s.no) + (o.custPo ? ' · 귀사 발주번호 ' + esc(o.custPo) : '') + '</span></div>' +
      '<table><tbody><tr>' + party('공급자', co) + party('공급받는자', c) + '</tr></tbody></table>' +
      '<table style="margin-top:8px"><thead><tr><th style="width:56px">월일</th><th>품목 (품번)</th><th>규격·로트</th><th style="width:60px">수량</th><th style="width:90px">단가</th><th style="width:110px">공급가액</th><th style="width:90px">세액</th></tr></thead><tbody>' +
      s.lines.map(function (l) { var ol = o.lines[l.li] || {}, it = byId('item', l.item) || {}, sp = l.qty * l.price; return '<tr><td>' + s.date.slice(5).replace('-', '/') + '</td><td>' + esc(ol.name || it.name || '') + '<br><span class="sub">' + esc(ol.code || it.code || '') + '</span></td><td>' + esc(it.spec || '') + '<br><span class="sub">' + esc(l.lot || '') + '</span></td><td class="n">' + num(l.qty) + '</td><td class="n">' + num(l.price) + '</td><td class="n">' + num(sp) + '</td><td class="n">' + num(vatOf(sp)) + '</td></tr>'; }).join('') +
      Array(Math.max(0, 5 - s.lines.length)).fill('<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>').join('') +
      '<tr><th colspan="3">합계</th><td class="n">' + num(s.lines.reduce(function (x, l) { return x + l.qty; }, 0)) + '</td><td></td><td class="n"><b>' + num(a.sup) + '</b></td><td class="n"><b>' + num(a.vat) + '</b></td></tr></tbody></table>' +
      '<table style="margin-top:6px"><tbody><tr><th style="width:120px">합계 금액</th><td><b style="font-size:16px">' + num(a.tot) + '원</b> (공급가 ' + num(a.sup) + ' + 세액 ' + num(a.vat) + ')</td><th style="width:70px">인수자</th><td style="width:160px;text-align:right">(인)</td></tr></tbody></table>' +
      '<div class="sub" style="margin-top:4px">납품 방법: ' + esc(s.way || '') + (s.memo ? ' · ' + esc(s.memo) : '') + (o.sec === '대외비' ? ' · 대외비 품목 — 취급 주의' : '') + '</div></div>';
  };
  var h = '<div class="bar noprint"><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄 (2장)</button><span class="sub">회사 등록번호·주소·업태는 「기본 설정 → 회사」, 고객 정보는 「거래처」에서 고칩니다.</span></div>' + (s.status !== 'done' ? '<div class="note w noprint">아직 출하 확정 전입니다 (미리보기).</div>' : '') +
    one('공급받는자') + '<div class="pbreak"></div>' + one('공급자');
  return { title: '거래명세서 ' + esc(s.no), html: h, back: 'sales/sh/' + id };
}
function shCert(id) {
  var s = byId('ship', id); if (!s) return { title: '성적서', html: empty('없음'), back: 'sales/ship' };
  var o = byId('sorder', s.so) || { lines: [] }, c = custOf(s.cust), ins = s.insp;
  var h = '<div class="bar noprint"><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄</button>' + (!ins ? '<span class="tag warn">출하 검사 전 — 빈 양식으로 인쇄됩니다</span>' : '') + '</div>';
  h += '<div class="doc"><h2>출 하 검 사 성 적 서</h2><table><tbody><tr><th style="width:110px">고객</th><td>' + esc(c.name || '') + '</td><th style="width:110px">성적서 번호</th><td>' + esc(s.no.replace('SH', 'QC')) + '</td></tr><tr><th>수주 / 고객 발주</th><td>' + esc(o.no || '') + ' / ' + esc(o.custPo || '') + '</td><th>출하일</th><td>' + s.date + '</td></tr></tbody></table>' +
    '<table style="margin-top:8px"><thead><tr><th>품번</th><th>품명</th><th>제품 로트</th><th>소재·소재 로트</th><th style="width:60px">수량</th></tr></thead><tbody>' + s.lines.map(function (l) { var ol = o.lines[l.li] || {}, w = byId('wo', l.wo) || {}; return '<tr><td>' + esc(ol.code || '') + '</td><td>' + esc(ol.name || '') + '</td><td>' + esc(l.lot || '') + '</td><td>' + esc((w.mat || '') + ' ' + (w.matLot || '')) + '</td><td class="n">' + num(l.qty) + '</td></tr>'; }).join('') + '</tbody></table>' +
    '<table style="margin-top:8px"><thead><tr><th style="width:40px">No</th><th>검사 항목</th><th style="width:110px">결과</th></tr></thead><tbody>' + (S.cfg.shipChecks || []).map(function (k, i) { var v = ins ? (ins.chk || {})[k] : undefined; return '<tr><td class="n">' + (i + 1) + '</td><td>' + esc(k) + '</td><td>' + (v === true ? '이상 없음' : v === false ? '이상 있음' : v === null ? '해당 없음' : '') + '</td></tr>'; }).join('') + '</tbody></table>' +
    '<table style="margin-top:8px"><tbody><tr><th style="width:110px">종합 판정</th><td><b>' + (ins ? esc(ins.res) : '') + '</b></td><th style="width:80px">검사자</th><td>' + (ins ? esc(userName(ins.by)) : '') + ' (인)</td><th style="width:80px">승인</th><td style="width:120px">(인)</td></tr>' + (ins && ins.memo ? '<tr><th>비고</th><td colspan="5">' + esc(ins.memo) + '</td></tr>' : '') + '</tbody></table>' +
    '<div class="sub" style="margin-top:6px">' + esc(S.co.name) + ' · ' + esc(S.co.addr || '') + ' · 치수 측정값은 3차원 측정 성적서를 붙임으로 첨부합니다.</div></div>';
  return { title: '출하검사 성적서 ' + esc(s.no), html: h, back: 'sales/sh/' + id };
}

/* ---------- 월 매출 ---------- */
function salesMonth(m) {
  m = m || monthOf(today());
  var ss = L('ship').filter(function (s) { return s.status === 'done' && monthOf(s.date) === m; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  var tot = ss.reduce(function (a, s) { var x = shipAmt(s); a.sup += x.sup; a.vat += x.vat; return a; }, { sup: 0, vat: 0 });
  var byC = {}, byI = {}; ss.forEach(function (s) { var o = byId('sorder', s.so) || { lines: [] }; byC[s.cust] = (byC[s.cust] || 0) + shipAmt(s).sup; s.lines.forEach(function (l) { var k = (o.lines[l.li] || {}).code || l.item; var b = byI[k] = byI[k] || { name: (o.lines[l.li] || {}).name || '', q: 0, a: 0 }; b.q += l.qty; b.a += l.qty * l.price; }); });
  var six = []; for (var k = 5; k >= 0; k--) { var d = pd(m + '-01'); d.setMonth(d.getMonth() - k); var mm = ymd(d).slice(0, 7); six.push([mm, L('ship').filter(function (s) { return s.status === 'done' && monthOf(s.date) === mm; }).reduce(function (a, s) { return a + shipAmt(s).sup; }, 0)]); }
  var mx = Math.max.apply(null, six.map(function (x) { return x[1]; }).concat([1]));
  var h = '<div class="bar"><input type="month" value="' + m + '" onchange="go(\'sales/month/\'+this.value)" style="width:auto"><button class="btn" onclick="go(\'sales/month/' + monthPrev(m, -1) + '\')">' + ic('back') + '전달</button>' + (m < monthOf(today()) ? '<button class="btn" onclick="go(\'sales/month/' + monthPrev(m, 1) + '\')">다음 달</button>' : '') + '<span class="sp"></span><button class="btn pri" onclick="salesCsv(\'' + m + '\')">' + ic('down') + '회계 프로그램용 매출 CSV</button><button class="btn" onclick="salesCustCsv(\'' + m + '\')">' + ic('down') + '거래처별 합계 CSV (세금계산서 대조)</button></div>';
  h += '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))"><div class="card">' + kpi('공급가액', num(Math.round(tot.sup / 10000)) + '<small>만원</small>', won(tot.sup)) + '</div><div class="card">' + kpi('부가세', num(Math.round(tot.vat / 10000)) + '<small>만원</small>', vatRate() + '% · ' + won(tot.vat)) + '</div><div class="card">' + kpi('합계', num(Math.round((tot.sup + tot.vat) / 10000)) + '<small>만원</small>', '') + '</div><div class="card">' + kpi('출하', ss.length + '<small>건</small>', Object.keys(byC).length + '개 거래처') + '</div></div>';
  h += '<div class="card" style="margin-top:14px"><h3>최근 6개월 매출 (공급가)</h3><div style="display:flex;align-items:flex-end;gap:10px;height:170px;padding-top:10px">' + six.map(function (x) { return '<div style="flex:1;text-align:center;display:flex;flex-direction:column;justify-content:flex-end;height:100%;cursor:pointer" onclick="go(\'sales/month/' + x[0] + '\')"><div class="sub" style="font-size:12px">' + num(Math.round(x[1] / 10000)) + '</div><div style="height:' + Math.max(2, Math.round(x[1] / mx * 120)) + 'px;background:' + (x[0] === m ? 'var(--acc)' : 'var(--nav)') + ';opacity:' + (x[0] === m ? 1 : .55) + '"></div><div class="sub">' + x[0].slice(2).replace('-', '.') + '</div></div>'; }).join('') + '</div><div class="sub">단위: 만원</div></div>';
  h += '<div class="g2"><div class="card"><h3>거래처별</h3><table class="t"><tbody>' + (Object.keys(byC).length ? Object.keys(byC).sort(function (a, b) { return byC[b] - byC[a]; }).map(function (k) { return '<tr><td>' + esc(custOf(k).name || '') + '</td><td class="n">' + num(byC[k]) + '</td><td class="n sub">' + pct(byC[k], tot.sup) + '%</td></tr>'; }).join('') : '<tr><td>' + empty('없음') + '</td></tr>') + '</tbody></table></div><div class="card"><h3>품번별</h3><table class="t"><tbody>' + (Object.keys(byI).length ? Object.keys(byI).sort(function (a, b) { return byI[b].a - byI[a].a; }).map(function (k) { return '<tr><td>' + esc(k) + ' <span class="sub">' + esc(byI[k].name) + '</span></td><td class="n">' + num(byI[k].q) + '개</td><td class="n">' + num(byI[k].a) + '</td></tr>'; }).join('') : '<tr><td>' + empty('없음') + '</td></tr>') + '</tbody></table></div></div>';
  h += '<div class="card" style="margin-top:14px"><h3>출하 내역</h3><div class="tw"><table class="t"><thead><tr><th>일자</th><th>출하번호</th><th>거래처</th><th>품목</th><th class="n">공급가</th><th class="n">세액</th><th class="n">합계</th></tr></thead><tbody>' + (ss.length ? ss.map(function (s) { var a = shipAmt(s), o = byId('sorder', s.so) || { lines: [] }; return '<tr style="cursor:pointer" onclick="go(\'sales/sh/' + s.id + '\')"><td>' + s.date + '</td><td>' + esc(s.no) + '</td><td>' + esc(custOf(s.cust).name || '') + '</td><td>' + s.lines.map(function (l) { return esc((o.lines[l.li] || {}).code || '') + ' ' + num(l.qty); }).join(', ') + '</td><td class="n">' + num(a.sup) + '</td><td class="n">' + num(a.vat) + '</td><td class="n">' + num(a.tot) + '</td></tr>'; }).join('') : '<tr><td colspan="7">' + empty('이 달 출하 완료가 없습니다') + '</td></tr>') + '</tbody></table></div><div class="sub" style="margin-top:8px">매출은 「출하 확정」한 날 기준입니다. 이카운트·얼마에요가 받는 정확한 칸 이름은 실제 업로드 양식을 받아 맞춰야 합니다 (지금은 일반적인 판매 입력 칸 순서).</div></div>';
  return h;
}
function salesCsv(m) {
  var rows = [['일자', '거래처코드', '거래처명', '사업자번호', '품목코드', '품목명', '규격', '수량', '단가', '공급가액', '부가세', '합계', '적요']];
  L('ship').filter(function (s) { return s.status === 'done' && monthOf(s.date) === m; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (s) { var c = custOf(s.cust), o = byId('sorder', s.so) || { lines: [] }; s.lines.forEach(function (l) { var it = byId('item', l.item) || {}, ol = o.lines[l.li] || {}, sp = l.qty * l.price, v = vatOf(sp); rows.push([s.date, c.code, c.name, c.bizno, ol.code || it.code, ol.name || it.name, it.spec, l.qty, l.price, sp, v, sp + v, s.no + ' 로트 ' + (l.lot || '')]); }); });
  csvDown('매출_' + m, rows);
}
function salesCustCsv(m) {
  var by = {}; L('ship').filter(function (s) { return s.status === 'done' && monthOf(s.date) === m; }).forEach(function (s) { var a = shipAmt(s), b = by[s.cust] = by[s.cust] || { n: 0, sup: 0, vat: 0 }; b.n++; b.sup += a.sup; b.vat += a.vat; });
  var rows = [['귀속월', '거래처코드', '거래처명', '사업자번호', '출하건수', '공급가액', '부가세', '합계']]; Object.keys(by).forEach(function (k) { var c = custOf(k), b = by[k]; rows.push([m, c.code, c.name, c.bizno, b.n, b.sup, b.vat, b.sup + b.vat]); });
  csvDown('거래처별매출_' + m, rows);
}

/* ---------- 거래처 ---------- */
function custList() {
  var f = SL.ck || '', list = L('cust').filter(function (c) { return !f || c.kind === f; }).sort(function (a, b) { return (a.code || 'zz') < (b.code || 'zz') ? -1 : 1; }), mon = monthOf(today());
  var h = '<div class="bar"><button class="btn pri" onclick="custEdit()">' + ic('plus') + '거래처 추가</button><select style="width:auto" onchange="SL.ck=this.value;render()">' + sel(['매출', '매입', '외주'], f, '구분 전체') + '</select><span class="sp"></span><button class="btn" onclick="go(\'import\')">' + ic('down') + '한꺼번에 넣기</button><button class="btn" onclick="custCsv()">' + ic('down') + 'CSV</button></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>코드</th><th>거래처</th><th>구분</th><th>사업자번호</th><th>대표</th><th>담당·연락처</th><th>결제 조건</th><th class="n">이번 달</th><th></th></tr></thead><tbody>' +
    list.map(function (c) { var amt = c.kind === '매출' ? L('ship').filter(function (s) { return s.cust === c.id && s.status === 'done' && monthOf(s.date) === mon; }).reduce(function (a, s) { return a + shipAmt(s).sup; }, 0) : L('stockio').filter(function (x) { return x.vendor === c.id && x.io === 'in' && monthOf(x.date) === mon; }).reduce(function (a, x) { return a + (x.qty || 0) * (x.price || 0); }, 0); return '<tr><td class="sub">' + esc(c.code || '') + '</td><td><b>' + esc(c.name) + '</b>' + (c.off ? ' <span class="tag">거래 안 함</span>' : '') + '</td><td><span class="tag' + (c.kind === '매출' ? ' acc' : '') + '">' + esc(c.kind) + '</span></td><td class="sub">' + esc(c.bizno || '') + '</td><td>' + esc(c.ceo || '') + '</td><td class="sub">' + esc([c.person, c.tel].filter(Boolean).join(' · ')) + '</td><td class="sub">' + esc(c.terms || '') + '</td><td class="n">' + (amt ? num(amt) : '') + '</td><td><button class="btn sm" onclick="custEdit(\'' + c.id + '\')">고치기</button></td></tr>'; }).join('') + '</tbody></table></div><div class="sub" style="margin-top:8px">이번 달: 매출처는 출하 공급가, 매입·외주처는 입고 금액(단가 기준).</div></div>';
  return h;
}
function custEdit(id) {
  var c = id ? byId('cust', id) : { kind: '매출' };
  modal('<h2>' + (id ? '거래처 고치기' : '거래처 추가') + '</h2><div class="fl">' + fld('거래처 코드', inp('ctCode', c.code, { ph: '회계 프로그램 코드와 같게' })) + fld('거래처 이름', inp('ctName', c.name), { req: 1 }) + fld('구분', '<select id="ctKind">' + sel(['매출', '매입', '외주'], c.kind) + '</select>') + fld('사업자등록번호', inp('ctBiz', c.bizno, { ph: '000-00-00000' })) + fld('대표자', inp('ctCeo', c.ceo)) + fld('업태 / 종목', inp('ctBt', [c.bizType, c.bizItem].filter(Boolean).join(' / '), { ph: '제조업 / 항공기 부품' })) + fld('주소', inp('ctAddr', c.addr), { cls: 'wf' }) + fld('담당자', inp('ctPer', c.person)) + fld('전화', inp('ctTel', c.tel, { type: 'tel' })) + fld('결제 조건', inp('ctTerms', c.terms, { ph: '예) 월말 마감 익월 말 현금' })) + fld('거래', '<select id="ctOff">' + sel([['', '거래 중'], ['1', '거래 안 함']], c.off ? '1' : '') + '</select>') + fld('메모', inp('ctMemo', c.memo), { cls: 'wf' }) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="custSave(\'' + (id || '') + '\')">저장</button></div>');
}
function custSave(id) {
  var c = id ? byId('cust', id) : { id: uid('c') }; if (!val('ctName')) { toast('거래처 이름을 넣어 주세요'); return; }
  if (val('ctCode') && L('cust').some(function (x) { return x.code === val('ctCode') && x.id !== c.id; })) { toast('같은 거래처 코드가 있습니다'); return; }
  var bt = val('ctBt').split('/'); c.code = val('ctCode'); c.name = val('ctName'); c.kind = val('ctKind'); c.bizno = val('ctBiz'); c.ceo = val('ctCeo'); c.bizType = (bt[0] || '').trim(); c.bizItem = (bt[1] || '').trim(); c.addr = val('ctAddr'); c.person = val('ctPer'); c.tel = val('ctTel'); c.terms = val('ctTerms'); c.off = !!val('ctOff'); c.memo = val('ctMemo');
  if (id) chg('cust', id, '거래처 고침'); put('cust', c); closeModal(); render();
}
function custCsv() { var rows = [['거래처코드', '거래처명', '구분', '사업자번호', '대표자', '업태', '종목', '주소', '담당자', '전화', '결제조건']]; L('cust').forEach(function (c) { rows.push([c.code, c.name, c.kind, c.bizno, c.ceo, c.bizType, c.bizItem, c.addr, c.person, c.tel, c.terms]); }); csvDown('거래처_' + today(), rows); }
