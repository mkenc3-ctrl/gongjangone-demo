// 팩토리ONE © 2026 이상호 — 품질관리
// 부적합(NCR): 등록(사진) → 원인·처리(재작업·폐기·특채·반품) → 시정조치 → 종결 / 작업일보 불량에서 바로 만들기
// 검사 기록: 수입(입고)·공정·출하 / 초도품 검사(FAI): 특성마다 도면 치수·공차·측정값 → 자동 판정 → 보고서 인쇄
// 불량 집계: 유형별(파레토)·작업반별·품번별·월별
'use strict';
var QC = { f: 'open' };
function qcNext(pre, coll, d) { return nextNo(pre, coll, d); }
// 번호: 「머리-연월-순번」, 그 달 가장 큰 순번 + 1 (지운 번호와 겹치지 않음)
function nextNo(pre, coll, d) { var head = pre + '-' + (d || today()).replace(/-/g, '').slice(2, 6) + '-', mx = 0; L(coll).concat((S.r[coll] || []).filter(function (x) { return x.del; })).forEach(function (x) { var no = String(x.no || ''); if (no.indexOf(head) === 0) mx = Math.max(mx, +no.slice(head.length) || 0); }); return head + String(mx + 1).padStart(3, '0'); }
// 사진 줄여서 dataURL (설비 고장 신고도 같이 씀)
function shrinkImg(file, max, cb) {
  if (!file) return cb('');
  if (file.size > 15 * 1048576) { toast('사진이 너무 큽니다'); return cb(''); }
  var fr = new FileReader(); fr.onload = function () { var img = new Image(); img.onload = function () { var k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.72)); }; img.onerror = function () { toast('사진을 읽지 못했습니다'); cb(''); }; img.src = fr.result; }; fr.readAsDataURL(file);
}
var NCR_PHOTO = '';
function ncrPhoto(e) { shrinkImg(e.files[0], 1200, function (d) { NCR_PHOTO = d; document.getElementById('ncPv').innerHTML = d ? '<img src="' + d + '" style="max-width:160px">' : ''; }); }
function ncrTag(n) { return { open: '<span class="tag bad">접수</span>', act: '<span class="tag warn">조치 중</span>', closed: '<span class="tag ok">종결</span>' }[n.status] || ''; }

V.qc = function (arg) {
  arg = arg || ''; var a = arg.split('/');
  if (a[0] === 'ncr' && a[1]) return ncrDetail(a[1]);
  if (a[0] === 'fai' && a[1]) return faiDetail(a[1]);
  if (a[0] === 'faiprint' && a[1]) return faiPrint(a[1]);
  var tab = a[0] || 'ncr', tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'qc/' + k + '\')">' + lb + '</a>'; };
  var op = L('ncr').filter(function (n) { return n.status !== 'closed'; }).length;
  var h = '<div class="tabs">' + tb('ncr', '부적합' + (op ? ' (' + op + ')' : '')) + tb('insp', '검사 기록') + (L('fai').length ? tb('fai', '초도품 검사(예전 기록)') : '') + tb('stat', '불량 집계') + '</div>';
  h += tab === 'insp' ? inspList() : tab === 'fai' ? faiList() : tab === 'stat' ? qcStat(a[1]) : ncrList();
  return { title: '품질관리', html: h };
};

/* ---------- 부적합 ---------- */
function ncrList() {
  var list = L('ncr').filter(function (n) { return QC.f === 'all' || (QC.f === 'open' ? n.status !== 'closed' : n.status === QC.f); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var cand = L('prod').filter(function (p) { return +p.bad > 0 && p.date >= addDays(today(), -14) && !L('ncr').some(function (n) { return n.prod === p.id; }); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var h = '<div class="bar">' + (roleIn('lead adm fm ceo') ? '<button class="btn pri" onclick="ncrEdit()">' + ic('plus') + '부적합 등록</button>' : '') + '<select style="width:auto" onchange="QC.f=this.value;render()">' + sel([['open', '안 끝난 것'], ['closed', '종결'], ['all', '전체']], QC.f) + '</select><span class="sp"></span><button class="btn" onclick="ncrCsv()">' + ic('down') + 'CSV</button></div>';
  if (cand.length) h += '<div class="card"><h3>' + ic('alert') + '작업일보 불량 중 부적합 보고서가 없는 것 (최근 14일)</h3><div class="tw"><table class="t"><tbody>' + cand.slice(0, 10).map(function (p) { var w = byId('wo', p.wo) || {}; return '<tr><td>' + p.date + '</td><td>' + esc(lineName(p.ln)) + '</td><td>' + (w.id ? woName(w.id) : '') + '<div class="sub">' + esc(p.stepName || '') + ' · ' + esc(staffName(p.staff)) + '</div></td><td class="n">' + num(p.bad) + '개</td><td>' + esc(p.badType || '') + '</td><td>' + esc(p.badAct || '') + '</td><td><button class="btn sm" onclick="ncrEdit(null,\'' + p.id + '\')">부적합 보고서</button></td></tr>'; }).join('') + '</tbody></table></div><div class="sub" style="margin-top:6px">불량이 모두 보고서가 필요하진 않습니다. 고객 요구·반복 불량·폐기·특채 건만 만들어도 됩니다.</div></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>번호</th><th>날짜</th><th>발견</th><th>작업지시·품번</th><th class="n">수량</th><th>유형</th><th>처리</th><th>조치 기한</th><th>상태</th></tr></thead><tbody>' +
    (list.length ? list.map(function (n) { return '<tr style="cursor:pointer" onclick="go(\'qc/ncr/' + n.id + '\')"><td><b>' + esc(n.no) + '</b>' + (n.photo ? ' <span class="tag">사진</span>' : '') + '</td><td>' + n.date + '</td><td>' + esc(n.src) + '</td><td>' + (n.wo ? woName(n.wo) : esc(n.code || '')) + '</td><td class="n">' + num(n.qty) + '</td><td>' + esc(n.type) + '</td><td>' + esc(n.disp || '') + '</td><td>' + (n.due ? n.due + (n.status !== 'closed' && n.due < today() ? ' <span class="tag bad">지남</span>' : '') : '') + '</td><td>' + ncrTag(n) + '</td></tr>'; }).join('') : '<tr><td colspan="9">' + empty('해당하는 부적합이 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}
function ncrEdit(id, prodId) {
  var n = id ? byId('ncr', id) : { no: qcNext('NCR', 'ncr'), date: today(), src: '공정', qty: 1, type: S.cfg.badTypes[0], status: 'open' };
  if (prodId) { var p = byId('prod', prodId), w = byId('wo', p.wo) || {}; n.prod = prodId; n.date = p.date; n.wo = p.wo; n.code = w.code; n.lot = w.lot; n.ln = p.ln; n.step = p.stepName; n.qty = p.bad; n.type = p.badType || n.type; n.disp = p.badAct; n.desc = p.memo || ''; n.finder = p.staff; }
  NCR_PHOTO = n.photo || '';
  var ws = L('wo').filter(function (w) { return w.status !== 'done' || w.doneAt >= addDays(today(), -60); });
  modal('<h2>' + (id ? '부적합 고치기' : '부적합 등록') + ' — ' + esc(n.no) + '</h2><div class="fl">' +
    fld('발견 날짜', inp('ncD', n.date, { type: 'date' })) + fld('어디서 발견', '<select id="ncS">' + sel(S.cfg.ncrSrc || ['공정', '수입 검사', '출하 검사', '고객 클레임'], n.src) + '</select>') +
    fld('작업지시', '<select id="ncW">' + sel(ws.map(function (w) { return [w.id, w.no + ' ' + (w.code || '')]; }), n.wo, '(없음 — 자재·고객 반품 등)') + '</select>') + fld('품번 (작업지시 없을 때)', inp('ncC', n.wo ? '' : n.code, { ph: '예) RM-0004 또는 고객 품번' })) +
    fld('수량', inp('ncQ', n.qty, { im: 'numeric' }), { req: 1 }) + fld('불량 유형', '<select id="ncT">' + sel(S.cfg.badTypes, n.type) + '</select>') +
    fld('무엇이 잘못됐나', '<textarea id="ncDs" style="min-height:70px" placeholder="예) Ø12H7 구멍 +0.025 (공차 +0.018) — 8개 중 3개">' + esc(n.desc || '') + '</textarea>', { cls: 'wf', req: 1 }) +
    fld('사진', '<input type="file" accept="image/*" capture="environment" onchange="ncrPhoto(this)"><div id="ncPv">' + (n.photo ? '<img src="' + n.photo + '" style="max-width:160px">' : '') + '</div>', { hint: '휴대폰이면 바로 찍힘. 도면·대외비 품목 사진은 회사 보안 규정을 따르세요.' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="ncrSave(\'' + (id || '') + '\')">' + ic('check') + '저장</button></div>');
  if (prodId) { var e = document.getElementById('ncDs'); e.dataset.prod = prodId; }
}
function ncrSave(id) {
  var n = id ? byId('ncr', id) : { id: uid('nc'), no: qcNext('NCR', 'ncr', val('ncD')), status: 'open' }, pe = document.getElementById('ncDs');
  if (!val('ncDs') || !(nval('ncQ') > 0)) { toast('수량과 내용을 넣어 주세요'); return; }
  if (pe.dataset.prod) n.prod = pe.dataset.prod;
  var w = byId('wo', val('ncW'));
  n.date = val('ncD') || today(); n.src = val('ncS'); n.wo = val('ncW'); n.code = w ? w.code : val('ncC').toUpperCase(); n.lot = w ? w.lot : n.lot; n.qty = nval('ncQ'); n.type = val('ncT'); n.desc = val('ncDs'); n.photo = NCR_PHOTO;
  if (!n.finder && ME.staff) n.finder = ME.staff;
  put('ncr', n); chg('ncr', n.id, id ? '부적합 고침' : '부적합 등록 ' + n.no); closeModal(); go('qc/ncr/' + n.id);
}
function ncrDetail(id) {
  var n = byId('ncr', id); if (!n || n.del) return { title: '부적합', html: empty('없음'), back: 'qc' };
  var can = roleIn('adm fm ceo') || (roleIn('lead') && n.status !== 'closed');
  var h = '<div class="card"><div class="row" style="justify-content:space-between"><div><div class="sub">' + esc(n.no) + ' · ' + n.date + ' · ' + esc(n.src) + (n.finder ? ' · 발견 ' + esc(staffName(n.finder)) : '') + '</div><h2 style="margin:2px 0 6px;font-size:21px">' + esc(n.type) + ' ' + num(n.qty) + '개 ' + ncrTag(n) + '</h2><div class="sub">' + (n.wo ? woName(n.wo) + ' · 로트 ' + esc(n.lot || '') : esc(n.code || '')) + (n.step ? ' · 공정 ' + esc(n.step) : '') + '</div></div>' +
    '<div class="row noprint">' + (can ? '<button class="btn" onclick="ncrEdit(\'' + id + '\')">' + ic('pen') + '고치기</button><button class="btn pri" onclick="ncrAct(\'' + id + '\')">원인·처리·조치</button>' : '') + (roleIn('adm fm ceo') && n.status !== 'closed' ? '<button class="btn ok" onclick="ncrClose(\'' + id + '\')">' + ic('check') + '종결</button>' : '') + '<button class="btn" onclick="window.print()">' + ic('print') + '부적합 보고서 인쇄</button></div></div></div>';
  var row = function (k, v) { return '<tr><th style="width:130px">' + k + '</th><td>' + (v || '<span class="mut">-</span>') + '</td></tr>'; };
  h += '<div class="card"><table class="t"><tbody>' + row('내용', esc(n.desc).replace(/\n/g, '<br>')) + row('원인', esc(n.cause || '')) + row('처리', esc(n.disp || '') + (n.dispQty ? ' ' + num(n.dispQty) + '개' : '') + (n.cust ? ' · 고객 승인 ' + esc(n.custOk || '') : '')) + row('시정조치', esc(n.action || '')) + row('재발 방지', esc(n.prevent || '')) + row('담당 · 기한', esc(n.owner ? staffName(n.owner) : '') + (n.due ? ' · ' + n.due : '')) + row('손실 금액', n.cost ? num(n.cost) + '원' : '') + (n.status === 'closed' ? row('종결', esc(userName(n.closedBy)) + ' · ' + (n.closedAt || '').slice(0, 10) + (n.effect ? ' · 효과 확인: ' + esc(n.effect) : '')) : '') + '</tbody></table>' + (n.photo ? '<div style="margin-top:10px"><img src="' + n.photo + '" style="max-width:100%;max-height:360px"></div>' : '') + '</div>';
  return { title: '부적합 ' + esc(n.no), html: h, back: 'qc' };
}
function ncrAct(id) {
  var n = byId('ncr', id), st = activeStaff();
  modal('<h2>원인·처리·조치 — ' + esc(n.no) + '</h2><div class="fl">' +
    fld('원인', '<textarea id="naC" style="min-height:60px" placeholder="예) 공구 마모로 치수 변화 — 공구 수명 관리 안 됨">' + esc(n.cause || '') + '</textarea>', { cls: 'wf' }) +
    fld('처리', '<select id="naD">' + sel(S.cfg.badAct.concat(['반품(공급처)']), n.disp, '고르세요') + '</select>') + fld('처리 수량', inp('naDq', n.dispQty || n.qty, { im: 'numeric' })) +
    fld('특채면 고객 승인 번호·담당', inp('naCo', n.custOk, { ph: '예) 고객 승인서 번호' })) + fld('손실 금액 (원, 선택)', inp('naCs', n.cost || '', { im: 'numeric' })) +
    fld('시정조치 (바로 한 것)', '<textarea id="naA" style="min-height:60px">' + esc(n.action || '') + '</textarea>', { cls: 'wf' }) +
    fld('재발 방지 (앞으로)', '<textarea id="naP" style="min-height:60px" placeholder="예) 난삭재 엔드밀 수명 60분 → 공구 교체 기록표">' + esc(n.prevent || '') + '</textarea>', { cls: 'wf' }) +
    fld('담당', '<select id="naO">' + sel(st.map(function (s) { return [s.id, s.name + ' (' + (s.pos || '') + ')']; }), n.owner, '고르세요') + '</select>') + fld('조치 기한', inp('naDu', n.due || addDays(today(), 7), { type: 'date' })) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="ncrActSave(\'' + id + '\')">저장</button></div>');
}
function ncrActSave(id) {
  var n = byId('ncr', id); if (val('naD') === '특채(고객 승인)' && !val('naCo')) { toast('특채는 고객 승인 번호를 적어 주세요'); return; }
  n.cause = val('naC'); n.disp = val('naD'); n.dispQty = nval('naDq') || n.qty; n.custOk = val('naCo'); n.cost = nval('naCs') || 0; n.action = val('naA'); n.prevent = val('naP'); n.owner = val('naO'); n.due = val('naDu');
  if (n.status === 'open' && (n.disp || n.action)) n.status = 'act';
  put('ncr', n); chg('ncr', id, '원인·처리 기록 (' + (n.disp || '') + ')'); closeModal(); render();
}
function ncrClose(id) { var n = byId('ncr', id); if (!n.disp || !n.action) { toast('처리와 시정조치를 먼저 적어 주세요'); return; } var ef = prompt('효과 확인 (예: 다음 로트 3개 측정 이상 없음)'); if (ef === null) return; n.status = 'closed'; n.effect = ef; n.closedBy = ME.id; n.closedAt = nowIso(); put('ncr', n); chg('ncr', id, '부적합 종결'); render(); }
function ncrCsv() { var rows = [['번호', '날짜', '발견', '작업지시', '로트', '품번', '수량', '유형', '내용', '원인', '처리', '처리수량', '시정조치', '재발방지', '담당', '기한', '손실금액', '상태', '종결일']]; L('ncr').forEach(function (n) { var w = byId('wo', n.wo) || {}; rows.push([n.no, n.date, n.src, w.no, n.lot, n.code, n.qty, n.type, n.desc, n.cause, n.disp, n.dispQty, n.action, n.prevent, n.owner ? staffName(n.owner) : '', n.due, n.cost, { open: '접수', act: '조치중', closed: '종결' }[n.status], (n.closedAt || '').slice(0, 10)]); }); csvDown('부적합_' + today(), rows); }

/* ---------- 검사 기록 (수입·공정·출하) ---------- */
function inspList() {
  var list = L('insp').sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var recv = L('stockio').filter(function (x) { return x.io === 'in' && x.po && x.date >= addDays(today(), -30) && !L('insp').some(function (i) { return i.sio === x.id; }); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var shipI = L('ship').filter(function (s) { return s.insp; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 10);
  var h = '<div class="bar"><button class="btn pri" onclick="inspEdit()">' + ic('plus') + '검사 기록</button><span class="sp"></span><button class="btn" onclick="inspCsv()">' + ic('down') + 'CSV</button></div>';
  if (recv.length) h += '<div class="card"><h3>' + ic('box') + '수입 검사 안 한 입고 (최근 30일 발주 입고)</h3><div class="tw"><table class="t"><tbody>' + recv.slice(0, 12).map(function (x) { var i = byId('item', x.item) || {}; return '<tr><td>' + x.date + '</td><td>' + esc(i.code) + ' ' + esc(i.name) + ' <span class="sub">' + esc(i.spec || '') + '</span></td><td class="n">' + num(x.qty) + esc(i.unit || '') + '</td><td class="sub">' + esc(x.lot || '') + (x.cert ? ' · 밀시트 ' + esc(x.cert) : '') + '</td><td>' + esc(vendName(x.vendor)) + '</td><td><button class="btn sm" onclick="inspEdit(null,\'' + x.id + '\')">수입 검사</button></td></tr>'; }).join('') + '</tbody></table></div></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>날짜</th><th>종류</th><th>대상</th><th>로트</th><th class="n">수량/샘플</th><th>판정</th><th>검사자</th><th>메모</th></tr></thead><tbody>' +
    (list.length ? list.slice(0, 200).map(function (x) { var i = byId('item', x.item) || {}; return '<tr><td>' + x.date + '</td><td><span class="tag">' + esc(x.kind) + '</span></td><td>' + (x.wo ? woName(x.wo) : esc((i.code || '') + ' ' + (i.name || ''))) + '</td><td class="sub">' + esc(x.lot || '') + '</td><td class="n">' + num(x.qty) + ' / ' + num(x.sample || x.qty) + '</td><td><span class="tag ' + (x.res === '합격' ? 'ok' : x.res === '불합격' ? 'bad' : 'warn') + '">' + esc(x.res) + '</span>' + (x.ncr ? ' <a style="cursor:pointer" onclick="go(\'qc/ncr/' + x.ncr + '\')">부적합</a>' : '') + '</td><td>' + esc(userName(x.by)) + '</td><td class="sub">' + esc(x.memo || '') + '</td></tr>'; }).join('') : '<tr><td colspan="8">' + empty('검사 기록이 없습니다') + '</td></tr>') + '</tbody></table></div>' +
    (shipI.length ? '<div class="sub" style="margin-top:8px">출하 검사는 「수주·출하 → 출하」에서 하고, 최근 ' + shipI.length + '건 중 불합격 ' + shipI.filter(function (s) { return s.insp.res !== '합격'; }).length + '건입니다.</div>' : '') + '</div>';
  return h;
}
function inspEdit(id, sioId) {
  var x = id ? byId('insp', id) : { date: today(), kind: '공정', res: '합격', qty: 1, sample: 1 };
  if (sioId) { var r = byId('stockio', sioId); x.kind = '수입'; x.sio = sioId; x.item = r.item; x.lot = r.lot; x.qty = r.qty; x.sample = Math.min(r.qty, 5); x.vendor = r.vendor; }
  var ws = L('wo').filter(function (w) { return w.status !== 'done'; });
  modal('<h2>검사 기록</h2><div class="fl">' + fld('날짜', inp('ipD', x.date, { type: 'date' })) + fld('종류', '<select id="ipK">' + sel(['수입', '공정', '최종', '출하'], x.kind) + '</select>') +
    (x.sio ? fld('입고 자재', '<b>' + esc(itemLabel(byId('item', x.item))) + '</b> · ' + esc(x.lot || '') + '<input type="hidden" id="ipW" value="">') : fld('작업지시', '<select id="ipW">' + sel(ws.map(function (w) { return [w.id, w.no + ' ' + (w.code || '')]; }), x.wo, '고르세요') + '</select>')) +
    fld('검사 수량 / 샘플', '<div class="row">' + inp('ipQ', x.qty, { im: 'numeric' }) + inp('ipS', x.sample, { im: 'numeric' }) + '</div>') +
    fld('판정', '<select id="ipR">' + sel(['합격', '불합격', '조건부 합격'], x.res) + '</select>') + fld('측정·확인 내용', '<textarea id="ipM" style="min-height:70px" placeholder="예) 밀시트 성분·경도 확인, 치수 5개 측정 이상 없음">' + esc(x.memo || '') + '</textarea>', { cls: 'wf' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="inspSave(\'' + (id || '') + '\',\'' + (sioId || '') + '\')">저장</button></div>');
}
function inspSave(id, sioId) {
  var x = id ? byId('insp', id) : { id: uid('ip') };
  if (sioId) { var r = byId('stockio', sioId); if (!r) { toast('입고 기록을 찾지 못했습니다'); return; } x.sio = sioId; x.item = r.item; x.lot = r.lot; x.vendor = r.vendor; }
  else { if (!val('ipW')) { toast('작업지시를 골라 주세요'); return; } var w = byId('wo', val('ipW')); if (!w) { toast('작업지시를 다시 골라 주세요'); return; } x.wo = w.id; x.item = w.item; x.lot = w.lot; }
  x.date = val('ipD') || today(); x.kind = val('ipK'); x.qty = nval('ipQ') || 0; x.sample = nval('ipS') || x.qty; x.res = val('ipR'); x.memo = val('ipM'); x.by = ME.id;
  if (!(x.qty >= 0) || !(x.sample >= 0) || (x.qty && x.sample > x.qty)) { toast('수량·샘플 수를 확인해 주세요 (샘플은 수량보다 많을 수 없음)'); return; }
  if (x.res === '불합격' && !val('ipM')) { toast('불합격 내용을 적어 주세요'); return; }
  put('insp', x); chg('insp', x.id, x.kind + ' 검사 ' + x.res);
  if (x.res === '불합격' && !x.ncr && confirm('불합격입니다. 부적합 보고서를 만들까요?')) { var n = put('ncr', { id: uid('nc'), no: qcNext('NCR', 'ncr', x.date), date: x.date, src: x.kind === '수입' ? '수입 검사' : x.kind === '출하' ? '출하 검사' : '공정', wo: x.wo || '', code: (byId('item', x.item) || {}).code || '', lot: x.lot, qty: x.qty - 0, type: S.cfg.badTypes[0], desc: x.memo, status: 'open', finder: ME.staff || '' }); x.ncr = n.id; put('insp', x); closeModal(); go('qc/ncr/' + n.id); return; }
  closeModal(); render();
}
function inspCsv() { var rows = [['날짜', '종류', '작업지시', '품목코드', '품목', '로트', '수량', '샘플', '판정', '검사자', '내용']]; L('insp').forEach(function (x) { var i = byId('item', x.item) || {}, w = byId('wo', x.wo) || {}; rows.push([x.date, x.kind, w.no, i.code, i.name, x.lot, x.qty, x.sample, x.res, userName(x.by), x.memo]); }); csvDown('검사기록_' + today(), rows); }

/* ---------- 초도품 검사 (FAI) ---------- */
function faiJudge(c) { var m = parseFloat(c.meas); if (c.meas === '' || c.meas == null) return ''; if (c.kind === 'ok') return /^(ok|합|양|o|이상 ?없음)/i.test(c.meas) ? 'ok' : 'ng'; if (isNaN(m)) return ''; var lo = (+c.nom || 0) + (+c.lo || 0), hi = (+c.nom || 0) + (+c.hi || 0); return m >= lo - 1e-9 && m <= hi + 1e-9 ? 'ok' : 'ng'; }
function faiRes(f) { var j = f.chars.map(faiJudge); if (j.some(function (x) { return x === 'ng'; })) return 'ng'; if (j.every(function (x) { return x === 'ok'; }) && j.length) return 'ok'; return 'part'; }
function faiList() {
  var list = L('fai').sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var need = L('wo').filter(function (w) { return w.status !== 'done' && (w.steps || []).some(function (s) { return /초도품|FAI/.test(s.name); }) && !L('fai').some(function (f) { return f.wo === w.id; }); });
  // 2026-12-16: 초도품 검사는 도면 치수·공차가 들어가므로 검사ONE(도면 PC 안)으로 옮김. 여기는 예전 기록 보기만.
  var h = '<div class="note w"><b>초도품 검사는 이제 검사ONE에서 합니다.</b> 도면 치수·공차·측정값이 들어가는 일이라 도면 PC 안에서만 다룹니다. 검사ONE에서 성적서를 만들 때 「검사 구분」을 <b>초도품</b>으로 고르고 측정값을 적으면, 그 결과(합격·불합격·날짜)만 「품번 한눈에 보기」에 한 줄로 보입니다. <a style="cursor:pointer;text-decoration:underline" onclick="go(\'insp\')">검사ONE 열기</a></div>';
  if (need.length) h += '<div class="note">초도품 검사 공정이 있는 작업지시 ' + need.length + '건 — 검사ONE에서 성적서(검사 구분 초도품)를 만들어 주세요.</div>';
  h += '<div class="sub" style="margin:8px 0 4px">아래는 옮기기 전에 이 프로그램에 적어 둔 예전 기록입니다 (지우지 않고 보관).</div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>번호</th><th>날짜</th><th>작업지시·품번</th><th>도면·판</th><th class="n">특성</th><th class="n">측정</th><th>판정</th></tr></thead><tbody>' + (list.length ? list.map(function (f) { var r = faiRes(f), m = f.chars.filter(function (c) { return faiJudge(c); }).length; return '<tr style="cursor:pointer" onclick="go(\'qc/fai/' + f.id + '\')"><td><b>' + esc(f.no) + '</b></td><td>' + f.date + '</td><td>' + (f.wo ? woName(f.wo) : esc(f.code)) + '</td><td>' + esc(f.dwg || '') + ' ' + esc(f.rev || '') + '</td><td class="n">' + f.chars.length + '</td><td class="n">' + m + '</td><td>' + (r === 'ok' ? '<span class="tag ok">합격</span>' : r === 'ng' ? '<span class="tag bad">불합격</span>' : '<span class="tag warn">측정 중</span>') + '</td></tr>'; }).join('') : '<tr><td colspan="7">' + empty('초도품 검사 기록이 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}
function faiNew(wid) {
  var ws = L('wo').filter(function (w) { return w.status !== 'done'; });
  modal('<h2>초도품 검사 만들기</h2><div class="fl">' + fld('작업지시', '<select id="faW">' + sel(ws.map(function (w) { return [w.id, w.no + ' ' + w.code]; }), wid || '', '고르세요') + '</select>', { req: 1 }) + fld('도면 번호', inp('faDw', '', { ph: '고객 도면 번호' })) + fld('도면 판(Rev)', inp('faRv', '', { ph: '예) C' })) + fld('검사 이유', '<select id="faWhy">' + sel(['신규 품번', '도면 변경', '공정·설비 변경', '외주처 변경', '2년 이상 생산 중단 후 재생산', '고객 요청']) + '</select>') +
    fld('특성 — 한 줄에 「번호, 특성, 기준값, 아래 공차, 위 공차, 측정구」', '<textarea id="faC" style="min-height:150px" placeholder="1, 전체 길이, 120.00, -0.05, +0.05, 디지털 버니어 캘리퍼스\n2, 구멍 Ø12H7, 12.000, 0, +0.018, 삼점식 내경 측정기\n3, 표면 거칠기 Ra, 0, 0, 1.6, 조도계\n4, 외관 (버·찍힘), 확인, , , 육안"></textarea>', { cls: 'wf', hint: '번호는 도면에 친 풍선 번호. 숫자가 아닌 특성은 기준값에 「확인」 — 측정값에 「이상 없음」을 넣으면 합격' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="faiCreate()">만들기</button></div>');
}
function faiCreate() {
  var w = byId('wo', val('faW')); if (!w) { toast('작업지시를 골라 주세요'); return; }
  var chars = [], bad = 0; val('faC').split('\n').forEach(function (r) { if (!r.trim()) return; var c = r.split(/\t|,/).map(function (x) { return x.trim(); }); if (!c[1]) { bad++; return; } var ok = !c[2] || isNaN(parseFloat(c[2])); chars.push({ bal: c[0], name: c[1], kind: ok ? 'ok' : 'num', nom: ok ? '' : parseFloat(c[2]), lo: ok ? '' : parseFloat(c[3] || 0) || 0, hi: ok ? '' : parseFloat(c[4] || 0) || 0, tool: c[5] || '', meas: '' }); });
  if (bad || !chars.length) { toast('특성 줄을 확인해 주세요'); return; }
  var f = put('fai', { id: uid('fa'), no: qcNext('FAI', 'fai'), date: today(), wo: w.id, code: w.code, lot: w.lot, dwg: val('faDw'), rev: val('faRv'), why: val('faWhy'), chars: chars, by: ME.id });
  chg('fai', f.id, '초도품 검사 만듦 ' + f.no); closeModal(); go('qc/fai/' + f.id);
}
function faiDetail(id) {
  var f = byId('fai', id); if (!f) return { title: '초도품 검사', html: empty('없음'), back: 'qc/fai' };
  var r = faiRes(f), lock = !!f.okBy;
  var h = '<div class="card"><div class="row" style="justify-content:space-between"><div><div class="sub">' + esc(f.no) + ' · ' + f.date + ' · ' + esc(f.why || '') + '</div><h2 style="margin:2px 0 6px;font-size:21px">' + (f.wo ? woName(f.wo) : esc(f.code)) + ' ' + (r === 'ok' ? '<span class="tag ok">합격</span>' : r === 'ng' ? '<span class="tag bad">불합격</span>' : '<span class="tag warn">측정 중</span>') + '</h2><div class="sub">도면 ' + esc(f.dwg || '-') + ' 판 ' + esc(f.rev || '-') + ' · 로트 ' + esc(f.lot || '') + (f.okBy ? ' · 승인 ' + esc(userName(f.okBy)) + ' ' + (f.okAt || '').slice(0, 10) : '') + '</div></div>' +
    '<div class="row noprint">' + (!lock ? '<button class="btn pri" onclick="faiSave(\'' + id + '\')">' + ic('check') + '측정값 저장</button>' : '') + (!lock && r === 'ok' && roleIn('adm fm ceo') ? '<button class="btn ok" onclick="faiOk(\'' + id + '\')">승인</button>' : '') + (r === 'ng' && !lock ? '<button class="btn bad" onclick="faiNcr(\'' + id + '\')">부적합 보고서</button>' : '') + '<button class="btn" onclick="go(\'qc/faiprint/' + id + '\')">' + ic('print') + '보고서</button></div></div></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>번호</th><th>특성</th><th class="n">기준</th><th class="n">공차</th><th class="n">허용 범위</th><th>측정구</th><th>측정값</th><th>판정</th></tr></thead><tbody>' +
    f.chars.map(function (c, k) { var j = faiJudge(c); return '<tr><td><b>' + esc(c.bal) + '</b></td><td>' + esc(c.name) + '</td><td class="n">' + (c.kind === 'ok' ? '확인' : c.nom) + '</td><td class="n">' + (c.kind === 'ok' ? '' : (c.lo >= 0 ? '+' : '') + c.lo + ' / +' + c.hi) + '</td><td class="n sub">' + (c.kind === 'ok' ? '' : (Math.round(((+c.nom) + (+c.lo)) * 10000) / 10000) + ' ~ ' + (Math.round(((+c.nom) + (+c.hi)) * 10000) / 10000)) + '</td><td class="sub">' + esc(c.tool || '') + '</td><td>' + (lock ? esc(c.meas) : '<input class="faM" data-k="' + k + '" value="' + esc(c.meas) + '" ' + (c.kind === 'ok' ? 'placeholder="이상 없음"' : 'inputmode="decimal"') + ' style="width:110px;min-height:36px" oninput="faiLive(this,\'' + id + '\')">') + '</td><td class="fj" data-k="' + k + '">' + (j === 'ok' ? '<span class="tag ok">합격</span>' : j === 'ng' ? '<span class="tag bad">불합격</span>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div><div class="sub" style="margin-top:6px">측정값을 넣으면 허용 범위로 바로 판정합니다. 측정구는 「자재·재고 → 측정구 교정」에서 교정 기한을 확인하세요.</div></div>';
  return { title: '초도품 검사 ' + esc(f.no), html: h, back: 'qc/fai' };
}
function faiLive(e, id) { var f = byId('fai', id), c = Object.assign({}, f.chars[+e.dataset.k], { meas: e.value }), j = faiJudge(c), td = document.querySelector('.fj[data-k="' + e.dataset.k + '"]'); if (td) td.innerHTML = j === 'ok' ? '<span class="tag ok">합격</span>' : j === 'ng' ? '<span class="tag bad">불합격</span>' : ''; }
function faiSave(id) { var f = byId('fai', id); document.querySelectorAll('.faM').forEach(function (e) { f.chars[+e.dataset.k].meas = e.value.trim(); }); f.by = ME.id; put('fai', f); chg('fai', id, '측정값 저장'); toast('저장했습니다'); render(); }
function faiOk(id) { var f = byId('fai', id); document.querySelectorAll('.faM').forEach(function (e) { f.chars[+e.dataset.k].meas = e.value.trim(); }); if (faiRes(f) !== 'ok') { toast('모든 특성이 합격이어야 승인할 수 있습니다'); return; } f.okBy = ME.id; f.okAt = nowIso(); put('fai', f); chg('fai', id, '초도품 검사 승인'); render(); }
function faiNcr(id) { var f = byId('fai', id), ng = f.chars.filter(function (c) { return faiJudge(c) === 'ng'; }); var n = put('ncr', { id: uid('nc'), no: qcNext('NCR', 'ncr'), date: today(), src: '공정', wo: f.wo, code: f.code, lot: f.lot, qty: 1, type: S.cfg.badTypes[0], desc: '초도품 검사 ' + f.no + ' 불합격: ' + ng.map(function (c) { return c.bal + '번 ' + c.name + ' 측정 ' + c.meas; }).join(', '), status: 'open', finder: ME.staff || '' }); chg('ncr', n.id, '초도품 검사에서 부적합 등록'); go('qc/ncr/' + n.id); }
function faiPrint(id) {
  var f = byId('fai', id), w = byId('wo', f.wo) || {}, r = faiRes(f);
  var h = '<div class="bar noprint"><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄</button></div><div class="doc"><h2>초 도 품 검 사 보 고 서</h2><table><tbody><tr><th style="width:110px">보고서 번호</th><td>' + esc(f.no) + '</td><th style="width:110px">검사일</th><td>' + f.date + '</td></tr><tr><th>품번</th><td>' + esc(f.code) + '</td><th>품명</th><td>' + esc(secHide(w) ? '(대외비)' : w.name || '') + '</td></tr><tr><th>도면 / 판</th><td>' + esc(f.dwg || '') + ' / ' + esc(f.rev || '') + '</td><th>로트</th><td>' + esc(f.lot || '') + '</td></tr><tr><th>소재 / 소재 로트</th><td>' + esc(w.mat || '') + ' / ' + esc(w.matLot || '') + '</td><th>검사 이유</th><td>' + esc(f.why || '') + '</td></tr></tbody></table>' +
    '<table style="margin-top:8px"><thead><tr><th style="width:44px">번호</th><th>특성</th><th>기준</th><th>공차</th><th>측정구</th><th>측정값</th><th style="width:60px">판정</th></tr></thead><tbody>' + f.chars.map(function (c) { var j = faiJudge(c); return '<tr><td class="n">' + esc(c.bal) + '</td><td>' + esc(c.name) + '</td><td class="n">' + (c.kind === 'ok' ? '확인' : c.nom) + '</td><td class="n">' + (c.kind === 'ok' ? '' : c.lo + ' / +' + c.hi) + '</td><td>' + esc(c.tool || '') + '</td><td class="n">' + esc(c.meas || '') + '</td><td>' + (j === 'ok' ? '합격' : j === 'ng' ? '불합격' : '') + '</td></tr>'; }).join('') + '</tbody></table>' +
    '<table style="margin-top:8px"><tbody><tr><th style="width:110px">종합 판정</th><td><b>' + (r === 'ok' ? '합격' : r === 'ng' ? '불합격' : '측정 중') + '</b></td><th style="width:70px">검사</th><td>' + esc(userName(f.by)) + ' (인)</td><th style="width:70px">승인</th><td>' + (f.okBy ? esc(userName(f.okBy)) : '') + ' (인)</td></tr></tbody></table><div class="sub" style="margin-top:6px">' + esc(S.co.name) + ' · 고객 지정 양식이 있으면 그 양식을 우선합니다.</div></div>';
  return { title: 'FAI 보고서 ' + esc(f.no), html: h, back: 'qc/fai/' + id };
}

/* ---------- 불량 집계 ---------- */
function qcStat(m) {
  m = m || monthOf(today());
  var ps = L('prod').filter(function (p) { return monthOf(p.date) === m; }), good = 0, bad = 0, byT = {}, byL = {}, byC = {};
  ps.forEach(function (p) { good += +p.good || 0; bad += +p.bad || 0; if (+p.bad) { byT[p.badType || '기타'] = (byT[p.badType || '기타'] || 0) + (+p.bad); var w = byId('wo', p.wo) || {}; var lb = byL[p.ln] = byL[p.ln] || { g: 0, b: 0 }; lb.b += +p.bad; var cb = byC[w.code || '-'] = byC[w.code || '-'] || 0; byC[w.code || '-'] = cb + (+p.bad); } var l2 = byL[p.ln] = byL[p.ln] || { g: 0, b: 0 }; l2.g += +p.good || 0; });
  var tk = Object.keys(byT).sort(function (a, b) { return byT[b] - byT[a]; }), mx = Math.max.apply(null, tk.map(function (k) { return byT[k]; }).concat([1])), cum = 0;
  var six = []; for (var k = 5; k >= 0; k--) { var mm = monthPrev(m, -k), g2 = 0, b2 = 0; L('prod').forEach(function (p) { if (monthOf(p.date) === mm) { g2 += +p.good || 0; b2 += +p.bad || 0; } }); six.push([mm, g2 + b2 ? Math.round(b2 / (g2 + b2) * 1000) / 10 : 0, b2]); }
  var nc = L('ncr').filter(function (n) { return monthOf(n.date) === m; });
  var h = '<div class="bar"><input type="month" value="' + m + '" onchange="go(\'qc/stat/\'+this.value)" style="width:auto"><span class="sp"></span><button class="btn" onclick="window.print()">' + ic('print') + '인쇄</button></div>';
  h += '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))"><div class="card">' + kpi('불량률', (good + bad ? Math.round(bad / (good + bad) * 1000) / 10 : 0) + '<small>%</small>', '양품 ' + num(good) + ' · 불량 ' + num(bad)) + '</div><div class="card">' + kpi('부적합 보고서', nc.length + '<small>건</small>', '종결 ' + nc.filter(function (n) { return n.status === 'closed'; }).length) + '</div><div class="card">' + kpi('손실 금액', num(nc.reduce(function (q, n) { return q + (+n.cost || 0); }, 0)) + '<small>원</small>', '부적합에 적은 값') + '</div><div class="card">' + kpi('초도품 검사', L('fai').filter(function (f) { return monthOf(f.date) === m; }).length + '<small>건</small>', '') + '</div></div>';
  h += '<div class="g2" style="margin-top:14px"><div class="card"><h3>불량 유형 (많은 순)</h3>' + (tk.length ? tk.map(function (k) { cum += byT[k]; return '<div style="display:flex;align-items:center;gap:8px;margin:6px 0"><div style="width:150px;font-size:13px">' + esc(k) + '</div><div style="flex:1;background:#EEE;height:16px"><div style="height:16px;width:' + Math.round(byT[k] / mx * 100) + '%;background:var(--acc)"></div></div><div style="width:110px;text-align:right" class="sub">' + num(byT[k]) + '개 · 누적 ' + Math.round(cum / bad * 100) + '%</div></div>'; }).join('') : empty('불량이 없습니다')) + '</div>' +
    '<div class="card"><h3>최근 6개월 불량률</h3><div style="display:flex;align-items:flex-end;gap:10px;height:150px">' + six.map(function (x) { var mxr = Math.max.apply(null, six.map(function (y) { return y[1]; }).concat([1])); return '<div style="flex:1;text-align:center;display:flex;flex-direction:column;justify-content:flex-end;height:100%"><div class="sub" style="font-size:12px">' + x[1] + '%</div><div style="height:' + Math.max(2, Math.round(x[1] / mxr * 110)) + 'px;background:' + (x[0] === m ? 'var(--acc)' : 'var(--nav)') + ';opacity:' + (x[0] === m ? 1 : .55) + '"></div><div class="sub">' + x[0].slice(2).replace('-', '.') + '</div></div>'; }).join('') + '</div></div></div>';
  h += '<div class="g2"><div class="card"><h3>' + LW() + '별</h3><table class="t"><tbody>' + Object.keys(byL).map(function (k) { var x = byL[k]; return '<tr><td>' + esc(lineName(k)) + '</td><td class="n">' + num(x.b) + '개</td><td class="n">' + (x.g + x.b ? Math.round(x.b / (x.g + x.b) * 1000) / 10 : 0) + '%</td></tr>'; }).join('') + '</tbody></table></div><div class="card"><h3>품번별 불량</h3><table class="t"><tbody>' + Object.keys(byC).sort(function (a, b) { return byC[b] - byC[a]; }).slice(0, 10).map(function (k) { return '<tr><td>' + esc(k) + '</td><td class="n">' + num(byC[k]) + '개</td></tr>'; }).join('') + '</tbody></table></div></div>';
  return h;
}
