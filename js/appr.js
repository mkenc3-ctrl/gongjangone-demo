// 팩토리ONE © 2026 이상호 — 문서·결재 / 일일보고
// 결재: 휴가 신청(작업자 모국어)·구매 요청·지출결의·일반 기안 → 결재선(설정: 종류별 역할 순서, 금액 넘으면 대표까지) → 승인·반려
//       휴가가 최종 승인되면 출퇴근에 휴가 기록이 자동으로 들어감 / 구매 요청 승인 → 「구매·발주」에서 바로 발주서
// 일일보고: 반장 → 공장장 → 대표. 그날 실적·출근·불량·설비 멈춤은 자동으로 채우고, 사람은 「한 일·문제·결정 요청」만 적음
'use strict';
var AP = { f: 'me' };
function apCfg() { return S.cfg.appr || { lines: {}, ceoOver: 0 }; }
function apKinds() { return Object.keys(apCfg().lines || {}); }
function apNo(d) { return nextNo('AP', 'appr', d); }
function userByRole(role, ln) { return L('_user').find(function (u) { return u.role === role && !u.off && (!ln || (u.lines || []).indexOf(ln) >= 0); }) || (ln ? userByRole(role) : null); }
// 결재선 만들기: 역할 순서 → 실제 사람 (기안자 본인·같은 사람 두 번은 건너뜀)
function apLine(kind, amt, byU) {
  var c = apCfg(), roles = (c.lines[kind] || ['fm', 'ceo']).slice(), st = staffOf(byU.staff) || {}, out = [];
  if (c.ceoOver && amt > c.ceoOver && roles.indexOf('ceo') < 0) roles.push('ceo');
  roles.forEach(function (r) { var u = userByRole(r, r === 'lead' ? st.ln : ''); if (!u || u.id === byU.id || out.some(function (x) { return x.u === u.id; })) return; out.push({ u: u.id, role: r, st: '', at: '', memo: '' }); });
  return out;
}
function apAmt(x) { return (x.items || []).reduce(function (q, i) { return q + (+i.qty || 0) * (+i.price || 0); }, 0) || +x.amount || 0; }
function apCur(x) { return x.status === 'wait' ? x.line.find(function (l) { return !l.st; }) || null : null; }
function apMine() { return L('appr').filter(function (x) { var c = apCur(x); return c && (SOLO || c.u === ME.id); }); }   // 관리자 운영: 누구 차례든 관리자가 결과를 기록
function apTag(x) { return { wait: '<span class="tag warn">' + t('apWait') + '</span>', ok: '<span class="tag ok">' + t('apOk') + '</span>', no: '<span class="tag bad">' + t('apNo') + '</span>', cancel: '<span class="tag">' + t('apCancel') + '</span>' }[x.status] || ''; }
function apKindT(k) { return { '휴가': t('lvReq') }[k] && useLang() ? t('lvReq') : k; }

V.appr = function (arg) {
  arg = arg || ''; var a = arg.split('/');
  if (a[0] === 'd' && a[1]) return apDetail(a[1]);
  if (a[0] === 'print' && a[1]) return apPrint(a[1]);
  if (ME.role === 'wk') return apWorker();
  var mine = apMine(), tab = a[0] || (mine.length ? 'todo' : 'me'), tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'appr/' + k + '\')">' + lb + '</a>'; };
  var h = '<div class="tabs">' + tb('todo', '내가 결재할 것' + (mine.length ? ' (' + mine.length + ')' : '')) + tb('me', '내가 올린 것') + (roleIn('adm fm ceo') ? tb('all', '전체 문서') : '') + (roleIn('adm ceo') ? tb('line', '결재선 설정') : '') + '</div>';
  h += '<div class="bar">' + apKinds().map(function (k) { return '<button class="btn' + (k === '휴가' ? '' : ' pri') + '" onclick="apNew(\'' + k + '\')">' + ic('plus') + esc(k) + '</button>'; }).join('') + '<span class="sp"></span>' + (tab === 'all' ? '<button class="btn" onclick="apCsv()">' + ic('down') + 'CSV</button>' : '') + '</div>';
  if (tab === 'line') h += apLineView();
  else { var list = tab === 'todo' ? mine : tab === 'me' ? L('appr').filter(function (x) { return x.by === ME.id; }) : L('appr'); h += apTable(list.sort(function (p, q) { return p.at < q.at ? 1 : -1; }), tab === 'todo' ? '결재할 문서가 없습니다' : '문서가 없습니다'); }
  return { title: '문서·결재', html: h };
};
function apTable(list, em) {
  return '<div class="card"><div class="tw"><table class="t"><thead><tr><th>번호</th><th>종류</th><th>제목</th><th>올린 사람</th><th class="n">금액</th><th>결재선</th><th>상태</th></tr></thead><tbody>' + (list.length ? list.slice(0, 300).map(function (x) { var amt = apAmt(x); return '<tr style="cursor:pointer" onclick="go(\'appr/d/' + x.id + '\')"><td class="sub">' + esc(x.no) + '<br>' + x.at.slice(0, 10) + '</td><td><span class="tag">' + esc(x.kind) + '</span>' + (x.urgent ? ' <span class="tag bad">급함</span>' : '') + '</td><td><b>' + esc(x.title) + '</b></td><td>' + esc(userName(x.by)) + '</td><td class="n">' + (amt ? num(amt) : '') + '</td><td class="sub">' + x.line.map(function (l) { return esc(userName(l.u)) + (l.st === 'ok' ? '(승인)' : l.st === 'no' ? '(반려)' : ''); }).join(' → ') + '</td><td>' + apTag(x) + '</td></tr>'; }).join('') : '<tr><td colspan="7">' + empty(em) + '</td></tr>') + '</tbody></table></div></div>';
}
// 작업자: 휴가 신청만 (모국어)
function apWorker() {
  var mine = L('appr').filter(function (x) { return x.by === ME.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  var h = '<div class="card"><button class="btn pri" style="width:100%;min-height:60px;font-size:19px" onclick="apNew(\'휴가\')">' + ic('plus') + t('lvReq') + '</button></div>';
  h += '<div class="card"><h3>' + t('myReqs') + '</h3>' + (mine.length ? mine.map(function (x) { var lv = x.leave || {}; return '<div class="li"><div class="x"><b>' + esc(tOpt(lv.type || x.kind)) + '</b> ' + apTag(x) + '<div class="sub">' + (lv.from || '') + (lv.to && lv.to !== lv.from ? ' ~ ' + lv.to : '') + ' · ' + esc(x.body || '') + (x.status === 'no' ? '<br>' + esc((x.line.find(function (l) { return l.st === 'no'; }) || {}).memo || '') : '') + '</div></div>' + (x.status === 'wait' && !x.line.some(function (l) { return l.st; }) ? '<button class="btn sm" onclick="apCancel(\'' + x.id + '\')">' + t('cancel') + '</button>' : '') + '</div>'; }).join('') : empty(t('noRecord'))) + '</div>';
  return { title: t('nav_appr'), html: h };
}
function apNew(kind) {
  var lv = kind === '휴가', h = '<h2>' + esc(lv ? t('lvReq') : kind) + '</h2><div class="fl">';
  if (lv) {
    var types = (S.cfg.leaveTypes || []).filter(function (x) { return x !== '결근'; });
    h += fld(t('lvType'), '<select id="apLt" style="font-size:17px">' + types.map(function (x) { return '<option value="' + esc(x) + '">' + esc(tOpt(x)) + '</option>'; }).join('') + '</select>', { req: 1 }) + fld(t('from'), inp('apF', addDays(today(), 1), { type: 'date' }), { req: 1 }) + fld(t('to'), inp('apTo', addDays(today(), 1), { type: 'date' })) + fld(t('reason'), '<textarea id="apB" style="min-height:70px;font-size:17px"></textarea>', { cls: 'wf' });
    if (!useLang() && roleIn('adm fm ceo')) h += fld('누구 휴가 (대신 올리기)', '<select id="apSt">' + sel(activeStaff().map(function (s) { return [s.id, s.name + ' · ' + (lineName(s.ln) || s.pos)]; }), ME.staff) + '</select>', { cls: 'wf' });
  } else {
    h += fld('제목', inp('apT', '', { ph: kind === '구매 요청' ? '예) 5축 정삭용 엔드밀 보충' : kind === '지출결의' ? '예) 3차원 측정기 프로브 수리비' : '' }), { req: 1, cls: 'wf' });
    if (kind !== '일반 기안') h += fld('품목 — 한 줄에 「이름, 수량, 단가」 (자재 코드도 됨)', '<textarea id="apI" style="min-height:90px" placeholder="TL-0123, 10, 48000\n프로브 스타일러스 교체, 1, 350000" oninput="apSum()"></textarea><div class="sub" id="apSm"></div>', { cls: 'wf' });
    h += fld('내용·사유', '<textarea id="apB" style="min-height:90px"></textarea>', { cls: 'wf', req: kind === '일반 기안' ? 1 : 0 }) + fld('', '<label class="chk"><input type="checkbox" id="apU"> 급함 (결재자 첫 화면 맨 위)</label>');
  }
  modal(h + '</div><div class="sub" id="apLn" style="margin-top:6px"></div><div class="acts"><button class="btn" onclick="closeModal()">' + t('cancel') + '</button><button class="btn pri" style="min-height:48px" onclick="apSave(\'' + kind + '\')">' + ic('check') + t('send') + '</button></div>');
  var ln = apLine(kind, 0, ME); document.getElementById('apLn').innerHTML = t('apRoute') + ': ' + (ln.map(function (l) { return esc(userName(l.u)); }).join(' → ') || '-');
}
function apParse() { var bad = 0, items = []; (val('apI') || '').split('\n').forEach(function (r) { if (!r.trim()) return; var c = r.split(/\t|,/).map(function (x) { return x.trim(); }), it = L('item').find(function (i) { return i.code === (c[0] || '').toUpperCase(); }), q = +String(c[1] || '').replace(/[^\d.]/g, ''), p = +String(c[2] || '').replace(/[^\d.]/g, ''); if (!c[0] || !(q > 0)) { bad++; return; } items.push({ name: it ? it.name + ' ' + (it.spec || '') : c[0], item: it ? it.id : '', qty: q, price: p || (it ? +it.price || 0 : 0) }); }); return { items: items, bad: bad }; }
function apSum() { var p = apParse(), s = p.items.reduce(function (q, i) { return q + i.qty * i.price; }, 0); document.getElementById('apSm').innerHTML = p.items.length + '줄 · 합계 ' + num(s) + '원' + (p.bad ? ' · <span style="color:var(--bad)">' + p.bad + '줄 확인</span>' : '') + (apCfg().ceoOver && s > apCfg().ceoOver ? ' · 대표 결재까지' : ''); }
function apSave(kind) {
  var x = { id: uid('ap'), no: apNo(), kind: kind, by: ME.id, at: nowIso(), status: 'wait' };
  if (kind === '휴가') {
    var f = val('apF'), to = val('apTo') || f, sid = val('apSt') || ME.staff; if (!f || to < f) { toast(t('needDate')); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || dayDiff(f, to) > 366) { toast('휴가 날짜를 확인해 주세요 (한 번에 1년까지)'); return; }
    var days = 0; for (var d = f; d <= to; d = addDays(d, 1)) if (!isHol(d)) days++;
    if (/반차/.test(val('apLt'))) days = days / 2;
    if (/연차|반차/.test(val('apLt')) && S.cfg.over5 !== false && typeof lvEntitle === 'function') {   // 남은 연차보다 많으면 한 번 더 물음
      var st0 = staffOf(sid), e = st0 && lvEntitle(st0, f);
      if (e) { var left = e.days - lvUsed(st0, e.from, e.to) - L('appr').filter(function (a) { return a.status === 'wait' && a.leave && a.leave.staff === sid && /연차|반차/.test(a.leave.type) && a.leave.from >= e.from && a.leave.from <= e.to; }).reduce(function (q, a) { return q + (+a.leave.days || 0); }, 0);
        if (days > left && !confirm(staffName(sid) + ' 남은 연차는 ' + Math.max(0, left) + '일(결재 기다리는 것 포함)인데 ' + days + '일을 신청합니다. 그래도 올릴까요?')) return; }
    }
    x.leave = { type: val('apLt'), from: f, to: to, days: days, staff: sid }; x.title = staffName(sid) + ' ' + val('apLt') + ' ' + f + (to !== f ? ' ~ ' + to : ''); x.body = val('apB');
    if (sid !== ME.staff) { var su = L('_user').find(function (u) { return u.staff === sid; }); x.line = apLine(kind, 0, su || ME).filter(function (l) { return l.u !== ME.id; }); x.proxy = true; }
  } else {
    if (!val('apT')) { toast('제목을 넣어 주세요'); return; }
    var p = kind === '일반 기안' ? { items: [], bad: 0 } : apParse(); if (p.bad) { toast('품목 줄을 확인해 주세요'); return; }
    if (kind !== '일반 기안' && !p.items.length) { toast('품목을 한 줄 이상 넣어 주세요'); return; }
    if (kind === '일반 기안' && !val('apB')) { toast('내용을 넣어 주세요'); return; }
    x.title = val('apT'); x.items = p.items; x.body = val('apB'); x.urgent = !!(document.getElementById('apU') || {}).checked;
  }
  if (!x.line) x.line = apLine(kind, apAmt(x), ME);
  if (!x.line.length) { x.status = 'ok'; x.doneAt = nowIso(); }
  put('appr', x); chg('appr', x.id, '결재 올림 ' + x.no + ' ' + x.title); if (x.status === 'ok') apFinal(x);
  closeModal(); toast(t('sentOk')); ME.role === 'wk' ? render() : go('appr/d/' + x.id);
}
function apDetail(id) {
  var x = byId('appr', id); if (!x) return { title: '문서', html: empty('없음'), back: 'appr' };
  if (ME.role === 'wk' && x.by !== ME.id) return { title: '문서', html: empty('볼 수 없습니다'), back: 'appr' };
  var c = apCur(x), amt = apAmt(x);
  var h = '<div class="card"><div class="row" style="justify-content:space-between"><div><div class="sub">' + esc(x.no) + ' · ' + esc(x.kind) + ' · ' + x.at.slice(0, 16).replace('T', ' ') + ' · ' + esc(userName(x.by)) + (x.proxy ? ' (대신 올림)' : '') + '</div><h2 style="margin:2px 0 6px;font-size:21px">' + esc(x.title) + ' ' + apTag(x) + (x.urgent ? ' <span class="tag bad">급함</span>' : '') + '</h2></div><div class="row noprint">' +
    (c && (SOLO || c.u === ME.id) ? (SOLO && c.u !== ME.id ? '<span class="sub">' + esc(userName(c.u)) + ' 결재 결과를 대신 기록</span> ' : '') + '<button class="btn ok" onclick="apDo(\'' + id + '\',\'ok\')">' + ic('check') + '승인</button><button class="btn bad" onclick="apDo(\'' + id + '\',\'no\')">반려</button>' : '') + (x.status === 'wait' && x.by === ME.id && !x.line.some(function (l) { return l.st; }) ? '<button class="btn" onclick="apCancel(\'' + id + '\')">올린 것 취소</button>' : '') +
    (x.status === 'ok' && x.kind === '구매 요청' && roleIn('adm fm ceo') && !x.po && typeof poNextNo === 'function' ? '<button class="btn pri" onclick="apToPo(\'' + id + '\')">발주서 만들기</button>' : '') + '<button class="btn" onclick="go(\'appr/print/' + id + '\')">' + ic('print') + '인쇄</button></div></div>';
  if (x.leave) h += '<table class="t" style="margin-top:8px"><tbody><tr><th style="width:120px">누구</th><td>' + esc(staffName(x.leave.staff)) + '</td></tr><tr><th>종류</th><td>' + esc(x.leave.type) + '</td></tr><tr><th>기간</th><td>' + x.leave.from + (x.leave.to !== x.leave.from ? ' ~ ' + x.leave.to : '') + ' (' + x.leave.days + '일)</td></tr><tr><th>사유</th><td>' + esc(x.body || '') + '</td></tr>' + (x.status === 'ok' ? '<tr><th>출퇴근 반영</th><td>' + (x.attDone ? '<span class="tag ok">휴가 기록 넣음</span>' : '') + '</td></tr>' : '') + '</tbody></table>';
  else { if (x.items && x.items.length) h += '<table class="t" style="margin-top:8px"><thead><tr><th>품목</th><th class="n">수량</th><th class="n">단가</th><th class="n">금액</th></tr></thead><tbody>' + x.items.map(function (i) { return '<tr><td>' + esc(i.name) + '</td><td class="n">' + num(i.qty) + '</td><td class="n">' + num(i.price) + '</td><td class="n">' + num(i.qty * i.price) + '</td></tr>'; }).join('') + '<tr><th colspan="3">합계</th><th class="n">' + num(amt) + '원</th></tr></tbody></table>'; if (x.body) h += '<div style="margin-top:8px;white-space:pre-wrap">' + esc(x.body) + '</div>'; }
  h += '</div><div class="card"><h3>결재선</h3><table class="t"><tbody>' + x.line.map(function (l, k) { return '<tr><td style="width:30px">' + (k + 1) + '</td><td>' + esc(userName(l.u)) + ' <span class="sub">' + t('role_' + l.role) + '</span></td><td>' + (l.st === 'ok' ? '<span class="tag ok">승인</span>' : l.st === 'no' ? '<span class="tag bad">반려</span>' : c === l ? '<span class="tag warn">차례</span>' : '') + '</td><td class="sub">' + (l.at || '').slice(0, 16).replace('T', ' ') + '</td><td>' + esc(l.memo || '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  return { title: '결재 ' + esc(x.no), html: h, back: 'appr' };
}
function apDo(id, st) {
  var x = byId('appr', id), c = apCur(x); if (!c || (!SOLO && c.u !== ME.id)) return;
  var m = prompt(st === 'no' ? '반려 이유 (올린 사람에게 보입니다)' : '의견 (없으면 비워 두세요)', ''); if (m === null) return; if (st === 'no' && !m.trim()) { toast('반려 이유를 적어 주세요'); return; }
  c.st = st; c.at = nowIso(); c.memo = m;
  if (st === 'no') x.status = 'no'; else if (!apCur(x)) { x.status = 'ok'; x.doneAt = nowIso(); }
  put('appr', x); chg('appr', id, (st === 'ok' ? '승인 ' : '반려 ') + x.no + (m ? ' — ' + m : ''));
  if (x.status === 'ok') apFinal(x);
  render();
}
// 최종 승인 뒤 할 일: 휴가 → 출퇴근 기록
function apFinal(x) {
  if (!x.leave || x.attDone) return;
  var s = staffOf(x.leave.staff); if (!s) return;
  for (var d = x.leave.from; d <= x.leave.to; d = addDays(d, 1)) { if (isHol(d)) continue; var a = attOn(s.id, d) || { id: 'at' + d.replace(/-/g, '').slice(2) + s.id.slice(1), staff: s.id, date: d, ln: s.ln || '', in: '' }; if (a.in && !/반차/.test(x.leave.type)) continue; a.leave = x.leave.type; a.memo = (a.memo ? a.memo + ' · ' : '') + '결재 ' + x.no; put('att', a); }
  x.attDone = true; put('appr', x); chg('att', x.id, '휴가 결재 반영 ' + staffName(s.id) + ' ' + x.leave.from + '~' + x.leave.to);
}
function apCancel(id) { var x = byId('appr', id); if (x.line.some(function (l) { return l.st; })) { toast('결재가 시작돼 취소할 수 없습니다'); return; } if (!confirm(t('apCancelQ'))) return; x.status = 'cancel'; put('appr', x); chg('appr', id, '결재 취소'); render(); }
function apToPo(id) {   // 승인된 구매 요청 → 거래처별 발주서 초안 (자재 코드가 있는 줄만)
  var x = byId('appr', id), by = {}, n = 0; (x.items || []).forEach(function (i) { if (!i.item) return; var it = byId('item', i.item) || {}, v = it.vendor || ''; (by[v] = by[v] || []).push({ item: i.item, qty: i.qty, price: i.price || it.price || 0, recv: 0 }); });
  var vs = Object.keys(by); if (!vs.length) { toast('자재 코드로 적은 줄이 없어 발주서를 만들 수 없습니다. 「구매·발주」에서 직접 만드세요.'); return; }
  var first = ''; vs.forEach(function (v) { var p = put('po', { id: uid('po'), no: poNextNo(), vendor: v, date: today(), due: addDays(today(), 5), lines: by[v], status: 'draft', memo: '결재 ' + x.no + ' ' + x.title }); if (!first) first = p.id; n++; });
  x.po = first; put('appr', x); chg('appr', id, '발주서 초안 ' + n + '장'); go('buy/po/' + first);
}
function apLineView() {
  var c = apCfg(), rl = [['lead', '반장'], ['adm', '관리'], ['fm', '공장장'], ['ceo', '대표']];
  return '<div class="card"><div class="note">문서 종류마다 결재하는 순서를 역할로 정합니다. 반장은 올린 사람의 작업반 반장으로, 공장장·대표·관리는 그 역할 사람으로 바뀝니다. 올린 사람 자신은 건너뜁니다.</div><div class="fl">' +
    apKinds().map(function (k, i) { return fld(k, inp('alL' + i, c.lines[k].join(', '), { ph: 'lead, fm, ceo' }), { cls: 'wf', hint: '쓸 수 있는 낱말: ' + rl.map(function (r) { return r[0] + '(' + r[1] + ')'; }).join(' ') }); }).join('') +
    fld('이 금액을 넘으면 대표까지 (원)', inp('alC', c.ceoOver || 0, { im: 'numeric' })) + '</div><div class="acts"><button class="btn pri" onclick="apLineSave()">' + ic('check') + '저장</button></div></div>';
}
function apLineSave() { var c = apCfg(), ok = ['lead', 'adm', 'fm', 'ceo'], bad = 0; apKinds().forEach(function (k, i) { var r = val('alL' + i).split(/[,\s]+/).filter(Boolean); if (r.some(function (x) { return ok.indexOf(x) < 0; }) || !r.length) bad++; else c.lines[k] = r; }); if (bad) { toast('역할 낱말을 확인해 주세요'); return; } c.ceoOver = +val('alC').replace(/,/g, '') || 0; S.cfg.appr = c; chg('cfg', 'appr', '결재선 고침'); save(); toast('저장했습니다'); }
function apPrint(id) {
  var x = byId('appr', id), amt = apAmt(x);
  var h = '<div class="bar noprint"><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄</button></div><div class="doc"><h2>' + esc(x.kind === '휴가' ? '휴 가 신 청 서' : x.kind === '구매 요청' ? '구 매 요 청 서' : x.kind === '지출결의' ? '지 출 결 의 서' : '기 안 서') + '</h2>' +
    '<table style="width:auto;margin-left:auto"><tbody><tr>' + [{ u: x.by, role: '기안' }].concat(x.line).map(function (l) { return '<th style="width:80px;text-align:center">' + (l.role === '기안' ? '기안' : t('role_' + l.role)) + '</th>'; }).join('') + '</tr><tr>' + [{ u: x.by, st: 'ok', at: x.at }].concat(x.line).map(function (l) { return '<td style="height:54px;text-align:center">' + (l.st === 'ok' ? esc(userName(l.u)) + '<div class="sub">' + (l.at || '').slice(5, 10) + '</div>' : l.st === 'no' ? '반려' : '') + '</td>'; }).join('') + '</tr></tbody></table>' +
    '<table style="margin-top:10px"><tbody><tr><th style="width:110px">문서 번호</th><td>' + esc(x.no) + '</td><th style="width:90px">작성일</th><td>' + x.at.slice(0, 10) + '</td></tr><tr><th>제목</th><td colspan="3">' + esc(x.title) + '</td></tr>' + (x.leave ? '<tr><th>기간</th><td colspan="3">' + x.leave.from + ' ~ ' + x.leave.to + ' (' + x.leave.days + '일) · ' + esc(x.leave.type) + '</td></tr>' : '') + '<tr><th>내용</th><td colspan="3" style="white-space:pre-wrap;height:80px;vertical-align:top">' + esc(x.body || '') + '</td></tr></tbody></table>' +
    (x.items && x.items.length ? '<table style="margin-top:8px"><thead><tr><th>품목</th><th>수량</th><th>단가</th><th>금액</th></tr></thead><tbody>' + x.items.map(function (i) { return '<tr><td>' + esc(i.name) + '</td><td class="n">' + num(i.qty) + '</td><td class="n">' + num(i.price) + '</td><td class="n">' + num(i.qty * i.price) + '</td></tr>'; }).join('') + '<tr><th colspan="3">합계</th><th class="n">' + num(amt) + '</th></tr></tbody></table>' : '') + '<div class="sub" style="margin-top:6px">' + esc(S.co.name) + '</div></div>';
  return { title: '인쇄 ' + esc(x.no), html: h, back: 'appr/d/' + id };
}
function apCsv() { var rows = [['번호', '종류', '제목', '올린사람', '올린일시', '금액', '휴가대상', '휴가종류', '시작', '끝', '일수', '결재선', '상태', '완료']]; L('appr').forEach(function (x) { var lv = x.leave || {}; rows.push([x.no, x.kind, x.title, userName(x.by), x.at.slice(0, 16).replace('T', ' '), apAmt(x), lv.staff ? staffName(lv.staff) : '', lv.type, lv.from, lv.to, lv.days, x.line.map(function (l) { return userName(l.u) + (l.st === 'ok' ? '(승인)' : l.st === 'no' ? '(반려)' : ''); }).join(' > '), { wait: '진행', ok: '승인', no: '반려', cancel: '취소' }[x.status], (x.doneAt || '').slice(0, 10)]); }); csvDown('결재문서_' + today(), rows); }
// 첫 화면 카드 (관리자·공장장·대표)
function apHomeCard() {
  var mine = apMine().sort(function (a, b) { return (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || (a.at < b.at ? -1 : 1); }), wait = L('appr').filter(function (x) { return x.status === 'wait'; });
  return '<div class="card"><h3>' + ic('doc') + '결재 대기<a class="r" style="cursor:pointer" onclick="go(\'appr\')">문서·결재 →</a></h3>' + (mine.length ? mine.slice(0, 6).map(function (x) { return '<div class="li" style="cursor:pointer" onclick="go(\'appr/d/' + x.id + '\')"><div class="x"><b>' + esc(x.title) + '</b>' + (x.urgent ? ' <span class="tag bad">급함</span>' : '') + '<div class="sub">' + esc(x.kind) + ' · ' + esc(userName(x.by)) + ' · ' + x.at.slice(5, 10) + (apAmt(x) ? ' · ' + num(apAmt(x)) + '원' : '') + '</div></div><span class="tag warn">결재</span></div>'; }).join('') : empty('내가 결재할 문서가 없습니다')) + (wait.length > mine.length ? '<div class="sub" style="margin-top:6px">회사 전체 진행 중 ' + wait.length + '건</div>' : '') + '</div>';
}

/* ---------- 일일보고 ---------- */
function drId(d, u) { return 'dr' + d.replace(/-/g, '') + u; }
function drAuto(d, u) {   // 그날 숫자 자동 (반장: 자기 작업반 / 공장장·대표: 전체)
  var ln = u.role === 'lead' ? (u.lines || [])[0] : '', ps = L('prod').filter(function (p) { return p.date === d && (!ln || p.ln === ln); });
  var mem = activeStaff().filter(function (s) { return !ln || s.ln === ln; }).filter(function (s) { return s.pos !== '대표'; }), at = attOfDay(d).filter(function (a) { return a.date === d && (!ln || a.ln === ln); });
  var x = { ln: ln, good: 0, bad: 0, hrs: 0, delay: 0, n: ps.length, inN: at.filter(function (a) { return a.in; }).length, lv: at.filter(function (a) { return a.leave; }).length, mem: mem.length };
  ps.forEach(function (p) { x.good += +p.good || 0; x.bad += +p.bad || 0; x.hrs += +p.hrs || 0; x.delay += +p.delay || 0; });
  x.down = L('eqfail').filter(function (f) { return f.kind !== 'pm' && f.at.slice(0, 10) === d && (!ln || (byId('equip', f.eq) || {}).ln === ln); }).length;
  x.ncr = L('ncr').filter(function (n) { return n.date === d && (!ln || n.ln === ln || (byId('wo', n.wo) || {}).steps && false); }).length;
  x.done = L('wo').filter(function (w) { return (w.steps || []).some(function (s) { return s.doneAt === d && (!ln || s.ln === ln); }); }).map(function (w) { return w.no + ' ' + (w.steps.filter(function (s) { return s.doneAt === d && (!ln || s.ln === ln); }).map(function (s) { return s.name; }).join('·')); });
  return x;
}
function drAutoTxt(a) { return (a.ln ? lineName(a.ln) + ' · ' : '전체 · ') + '출근 ' + a.inN + '/' + a.mem + (a.lv ? ' (휴가 ' + a.lv + ')' : '') + ' · 작업 ' + num(a.hrs) + '시간 · 양품 ' + num(a.good) + ' · 불량 ' + num(a.bad) + (a.delay ? ' · 멈춤 ' + Math.round(a.delay / 6) / 10 + '시간' : '') + (a.down ? ' · 설비 고장 ' + a.down + '건' : ''); }
function drTo(u) { return u.role === 'lead' ? 'fm' : u.role === 'fm' ? 'ceo' : u.role === 'adm' ? 'ceo' : ''; }
V.dreport = function (arg) {
  var d = arg && /^\d{4}-\d\d-\d\d$/.test(arg) ? arg : today();
  var mine = byId('dreport', drId(d, ME.id)), a = drAuto(d, ME), rs = L('dreport').filter(function (x) { return x.date === d; });
  var h = '<div class="bar"><input type="date" value="' + d + '" onchange="go(\'dreport/\'+this.value)" style="width:auto"><span class="sp"></span><button class="btn" onclick="window.print()">' + ic('print') + '인쇄</button></div>';
  // 내 보고 (반장·공장장)
  if (roleIn('lead fm adm')) {
    h += '<div class="card"><h3>' + ic('flag') + '내 일일보고 — ' + d + ' ' + (mine && mine.sent ? '<span class="tag ok">보냄 ' + mine.sent.slice(11, 16) + '</span>' : '<span class="tag warn">안 보냄</span>') + '</h3><div class="note">' + drAutoTxt(a) + (a.done.length ? '<br>끝낸 공정: ' + a.done.map(esc).join(', ') : '') + '<div class="sub">숫자는 작업일보·출퇴근·설비에서 자동으로 들어갑니다.</div></div>';
    if (ME.role === 'fm') { var lr = rs.filter(function (x) { return x.role === 'lead'; }); h += '<div class="sub" style="margin:6px 0">반장 보고 ' + lr.length + ' / ' + lines().filter(function (l) { return l.lead; }).length + '</div>'; }
    h += '<div class="fl">' + fld('오늘 한 일', '<textarea id="drD" style="min-height:70px">' + esc(mine ? mine.did : '') + '</textarea>', { cls: 'wf' }) + fld('문제·지연', '<textarea id="drI" style="min-height:60px">' + esc(mine ? mine.issue : '') + '</textarea>', { cls: 'wf' }) + fld('결정해 주실 것', '<textarea id="drA" style="min-height:50px" placeholder="예) 2호기 주축 베어링 교체 — 외부 수리 380만 원, 진행 여부">' + esc(mine ? mine.ask : '') + '</textarea>', { cls: 'wf' }) + fld('내일 계획', '<textarea id="drN" style="min-height:50px">' + esc(mine ? mine.next : '') + '</textarea>', { cls: 'wf' }) + fld('', '<label class="chk"><input type="checkbox" id="drU" ' + (mine && mine.urgent ? 'checked' : '') + '> 급함 (받는 사람 첫 화면 맨 위)</label>', { cls: 'wf' }) + '</div><div class="acts"><button class="btn" onclick="drSave(\'' + d + '\')">저장만</button><button class="btn pri" onclick="drSave(\'' + d + '\',1)">' + ic('check') + (drTo(ME) === 'ceo' ? '대표에게' : '공장장에게') + ' 보내기</button></div></div>';
  }
  // 받은 보고
  var recv = rs.filter(function (x) { return x.sent && x.by !== ME.id && (ME.role === 'ceo' || x.to === ME.role || (ME.role === 'fm' && x.role === 'lead')); }).sort(function (p, q) { return (q.urgent ? 1 : 0) - (p.urgent ? 1 : 0) || (p.sent < q.sent ? -1 : 1); });
  if (roleIn('fm ceo')) h += '<div class="card"><h3>받은 보고 ' + recv.length + '건' + (ME.role === 'ceo' ? ' <span class="sub">(반장 보고도 볼 수 있음)</span>' : '') + '</h3>' + (recv.length ? recv.map(function (x) { var rd = (x.reads || []).find(function (r) { return r.u === ME.id; }); return '<div class="card" style="box-shadow:none;border:1px solid var(--line)' + (x.urgent ? ';border-left:5px solid var(--bad,#B3261E)' : '') + '"><div class="row" style="justify-content:space-between"><b>' + esc(userName(x.by)) + ' <span class="sub">' + t('role_' + x.role) + ' · ' + x.sent.slice(11, 16) + '</span>' + (x.urgent ? ' <span class="tag bad">급함</span>' : '') + (x.ask ? ' <span class="tag warn">결정 요청</span>' : '') + '</b>' + (rd ? '<span class="tag ok">읽음</span>' : '<button class="btn sm" onclick="drRead(\'' + x.id + '\')">읽음·의견</button>') + '</div><div class="sub">' + drAutoTxt(drAuto(x.date, byId('_user', x.by) || ME)) + '</div>' + [['한 일', x.did], ['문제', x.issue], ['결정 요청', x.ask], ['내일', x.next]].filter(function (k) { return k[1]; }).map(function (k) { return '<div style="margin-top:4px"><b class="sub">' + k[0] + '</b> ' + esc(k[1]).replace(/\n/g, '<br>') + '</div>'; }).join('') + ((x.reads || []).filter(function (r) { return r.memo; }).map(function (r) { return '<div class="note" style="margin-top:6px">' + esc(userName(r.u)) + ': ' + esc(r.memo) + '</div>'; }).join('')) + '</div>'; }).join('') : empty('받은 보고가 없습니다')) + '</div>';
  if (ME.role === 'ceo') h += '<div class="card"><h3>전체 숫자 (자동)</h3><div>' + drAutoTxt(a) + '</div></div>';
  return { title: '일일보고', html: h };
};
function drSave(d, send) {
  var x = byId('dreport', drId(d, ME.id)) || { id: drId(d, ME.id), date: d, by: ME.id, role: ME.role, reads: [] };
  x.did = val('drD'); x.issue = val('drI'); x.ask = val('drA'); x.next = val('drN'); x.urgent = document.getElementById('drU').checked; x.auto = drAuto(d, ME); x.to = drTo(ME);
  if (send) { if (!x.did && !x.issue) { toast('한 일이나 문제를 적어 주세요'); return; } x.sent = nowIso(); }
  put('dreport', x); if (send) chg('dreport', x.id, '일일보고 보냄'); toast(send ? '보냈습니다' : '저장했습니다'); render();
}
function drRead(id) { var x = byId('dreport', id), m = prompt('의견 (없으면 비워 두세요 — 보낸 사람에게 보입니다)', ''); if (m === null) return; x.reads = (x.reads || []).concat([{ u: ME.id, at: nowIso(), memo: m }]); put('dreport', x); render(); }
function drHomeCard() {   // 공장장·대표 첫 화면
  var d = today(), rs = L('dreport').filter(function (x) { return x.sent && x.by !== ME.id && (x.date === d || x.date === addDays(d, -1)) && (ME.role === 'ceo' ? true : x.role === 'lead') && !(x.reads || []).some(function (r) { return r.u === ME.id; }); });
  var ask = rs.filter(function (x) { return x.ask || x.urgent; });
  return '<div class="card"><h3>' + ic('flag') + '일일보고<a class="r" style="cursor:pointer" onclick="go(\'dreport\')">일일보고 →</a></h3>' + (rs.length ? '<div class="sub">안 읽은 보고 ' + rs.length + '건' + (ask.length ? ' · <b style="color:var(--bad,#B3261E)">결정 요청·급함 ' + ask.length + '건</b>' : '') + '</div>' + rs.slice(0, 4).map(function (x) { return '<div class="li" style="cursor:pointer" onclick="go(\'dreport/' + x.date + '\')"><div class="x"><b>' + esc(userName(x.by)) + '</b>' + (x.urgent ? ' <span class="tag bad">급함</span>' : '') + (x.ask ? ' <span class="tag warn">결정 요청</span>' : '') + '<div class="sub">' + esc((x.ask || x.issue || x.did || '').slice(0, 60)) + '</div></div></div>'; }).join('') : empty('안 읽은 보고가 없습니다')) + '</div>';
}
