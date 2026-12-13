// 팩토리ONE © 2026 이상호 — 설비관리
// 설비 목록(작업반 설비에서 시작) → 일상점검(설비 종류별 항목, 반장이 휴대폰으로) → 고장 신고(누구나, 사진·모국어) → 수리 기록(멈춘 시간·비용) → 예방정비 주기
// 작업일보 「멈춘 이유: 설비 고장」 시간도 같이 모아 봄
'use strict';
var EQ = { ln: '' }, EQF_PHOTO = '';
function eqList() { return L('equip').filter(function (e) { return !e.off; }).sort(function (a, b) { return (a.ln + a.code) < (b.ln + b.code) ? -1 : 1; }); }
function eqChecks(e) { var m = S.cfg.eqCheck || {}; return m[e.kind] || m['기타'] || []; }
function eqCheckOf(e, d) { return byId('eqcheck', 'ec' + d.replace(/-/g, '') + e.id); }
function eqOpenFail(e) { return L('eqfail').find(function (f) { return f.eq === e.id && f.status !== 'done'; }) || null; }
function eqPmDue(e) { return e.pmEvery && e.lastPm ? addDays(e.lastPm, +e.pmEvery) : ''; }
function eqTag(e) { var f = eqOpenFail(e); return f ? (f.stop ? '<span class="tag bad">' + t('eqDown') + '</span>' : '<span class="tag warn">' + t('eqIssue') + '</span>') : e.status === 'idle' ? '<span class="tag">유휴</span>' : '<span class="tag ok">' + t('eqRun') + '</span>'; }
function eqNextNo(d) { return nextNo('BD', 'eqfail', d); }

V.equip = function (arg) {
  arg = arg || ''; var a = arg.split('/');
  if (a[0] === 'e' && a[1]) return eqDetail(a[1]);
  if (a[0] === 'f' && a[1]) return eqFailDetail(a[1]);
  var tab = a[0] || 'list', tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'equip/' + k + '\')">' + lb + '</a>'; };
  var nf = L('eqfail').filter(function (f) { return f.status !== 'done'; }).length;
  var h = '<div class="tabs">' + tb('list', '설비 목록') + tb('check', '오늘 일상점검') + tb('fail', '고장·수리' + (nf ? ' (' + nf + ')' : '')) + tb('pm', '예방정비') + tb('stat', '가동·고장 집계') + '</div>';
  h += tab === 'check' ? eqCheckView(a[1]) : tab === 'fail' ? eqFailList() : tab === 'pm' ? eqPmView() : tab === 'stat' ? eqStat(a[1]) : eqListView();
  return { title: '설비관리', html: h };
};
function eqListView() {
  var d = today(), list = eqList().filter(function (e) { return !EQ.ln || e.ln === EQ.ln; });
  var h = '<div class="bar"><select style="width:auto" onchange="EQ.ln=this.value;render()">' + sel(lines().map(function (l) { return [l.id, l.name]; }), EQ.ln, LW() + ' 전체') + '</select>' + (roleIn('adm fm ceo') ? '<button class="btn pri" onclick="eqEdit()">' + ic('plus') + '설비 추가</button>' : '') + '<button class="btn" onclick="eqFailNew()">' + ic('alert') + '고장 신고</button>' + (roleIn('adm fm ceo') ? '<button class="btn" onclick="eqCheckEdit()">점검 항목 고치기</button>' : '') + '<span class="sp"></span><button class="btn" onclick="eqCsv()">' + ic('down') + 'CSV</button></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>코드</th><th>설비</th><th>' + LW() + '</th><th>종류</th><th>제조사·모델</th><th>상태</th><th>오늘 점검</th><th>예방정비</th><th class="n">이번 달 고장</th></tr></thead><tbody>' +
    list.map(function (e) { var c = eqCheckOf(e, d), pm = eqPmDue(e), nf = L('eqfail').filter(function (f) { return f.eq === e.id && monthOf(f.at) === monthOf(d); }).length; return '<tr style="cursor:pointer" onclick="go(\'equip/e/' + e.id + '\')"><td class="sub">' + esc(e.code) + '</td><td><b>' + esc(e.name) + '</b></td><td>' + esc(lineName(e.ln)) + '</td><td>' + esc(e.kind || '') + '</td><td class="sub">' + esc([e.maker, e.model].filter(Boolean).join(' ')) + '</td><td>' + eqTag(e) + '</td><td>' + (!eqChecks(e).length ? '' : c ? (c.ng ? '<span class="tag warn">이상 ' + c.ng + '</span>' : '<span class="tag ok">완료</span>') : '<span class="tag">안 함</span>') + '</td><td>' + (pm ? pm + (pm < d ? ' <span class="tag bad">지남</span>' : dayDiff(d, pm) <= 14 ? ' <span class="tag warn">D-' + dayDiff(d, pm) + '</span>' : '') : '') + '</td><td class="n">' + (nf || '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  return h;
}
function eqDetail(id) {
  var e = byId('equip', id); if (!e) return { title: '설비', html: empty('없음'), back: 'equip' };
  var fs = L('eqfail').filter(function (f) { return f.eq === id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }), cs = L('eqcheck').filter(function (c) { return c.eq === id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 14);
  var h = '<div class="card"><div class="row" style="justify-content:space-between"><div><div class="sub">' + esc(e.code) + ' · ' + esc(lineName(e.ln)) + ' · ' + esc(e.kind || '') + '</div><h2 style="margin:2px 0 6px;font-size:21px">' + esc(e.name) + ' ' + eqTag(e) + '</h2><div class="sub">' + esc([e.maker, e.model, e.year ? e.year + '년식' : '', e.installed ? '설치 ' + e.installed : ''].filter(Boolean).join(' · ')) + (e.memo ? '<br>' + esc(e.memo) : '') + '</div></div><div class="row noprint">' + (roleIn('adm fm ceo') ? '<button class="btn" onclick="eqEdit(\'' + id + '\')">' + ic('pen') + '고치기</button>' : '') + '<button class="btn" onclick="eqFailNew(\'' + id + '\')">' + ic('alert') + '고장 신고</button>' + (roleIn('lead adm fm ceo') && e.pmEvery ? '<button class="btn" onclick="eqPmDone(\'' + id + '\')">예방정비 했음</button>' : '') + '</div></div></div>';
  var down = fs.filter(function (f) { return f.at >= addDays(today(), -90) + 'T'; }).reduce(function (q, f) { return q + (+f.downMin || 0); }, 0), cost = fs.reduce(function (q, f) { return q + (+((f.repair || {}).cost) || 0); }, 0);
  h += '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))"><div class="card">' + kpi('고장 (전체)', fs.length + '<small>건</small>', '') + '</div><div class="card">' + kpi('멈춘 시간 (90일)', hh2(down) + '<small>시간</small>', '') + '</div><div class="card">' + kpi('수리비 (전체)', num(cost) + '<small>원</small>', '') + '</div><div class="card">' + kpi('예방정비', eqPmDue(e) || '-', e.pmEvery ? e.pmEvery + '일마다 · 마지막 ' + (e.lastPm || '-') : '주기 없음') + '</div></div>';
  h += '<div class="g2" style="margin-top:14px"><div class="card"><h3>고장·수리 이력</h3>' + (fs.length ? '<table class="t"><tbody>' + fs.map(function (f) { return '<tr style="cursor:pointer" onclick="go(\'equip/f/' + f.id + '\')"><td>' + f.at.slice(0, 10) + '</td><td>' + esc(f.symptom).slice(0, 40) + '</td><td class="n">' + (f.downMin ? hh2(f.downMin) + '시간' : '') + '</td><td>' + eqfTag(f) + '</td></tr>'; }).join('') + '</tbody></table>' : empty('없습니다')) + '</div><div class="card"><h3>최근 일상점검</h3>' + (cs.length ? '<table class="t"><tbody>' + cs.map(function (c) { return '<tr><td>' + c.date + '</td><td>' + esc(staffName(c.staff)) + '</td><td>' + (c.ng ? '<span class="tag warn">이상 ' + c.ng + '</span> <span class="sub">' + esc(Object.keys(c.items).filter(function (k) { return c.items[k] === false; }).join(', ')) + '</span>' : '<span class="tag ok">이상 없음</span>') + '</td></tr>'; }).join('') + '</tbody></table>' : empty('기록이 없습니다')) + '<div class="sub" style="margin-top:6px">점검 항목: ' + eqChecks(e).map(esc).join(' · ') + '</div></div></div>';
  return { title: esc(e.name), html: h, back: 'equip' };
}
function hh2(min) { return Math.round((min || 0) / 6) / 10; }
function eqEdit(id) {
  var e = id ? byId('equip', id) : { code: 'EQ-' + String(L('equip').length + 1).padStart(3, '0'), kind: Object.keys(S.cfg.eqCheck || { '기타': 1 })[0], ln: (lines()[0] || {}).id, status: 'run' };
  modal('<h2>' + (id ? '설비 고치기' : '설비 추가') + '</h2><div class="fl">' + fld('설비 코드', inp('eqC', e.code), { req: 1 }) + fld('설비 이름', inp('eqN', e.name), { req: 1, hint: '작업일보 「설비」 칸과 같은 이름' }) + fld(LW(), '<select id="eqL">' + sel(lines().map(function (l) { return [l.id, l.name]; }), e.ln) + '</select>') + fld('종류 (점검 항목)', '<select id="eqK">' + sel(Object.keys(S.cfg.eqCheck || {}), e.kind) + '</select>') +
    fld('제조사', inp('eqMk', e.maker)) + fld('모델', inp('eqMd', e.model)) + fld('연식', inp('eqY', e.year, { im: 'numeric' })) + fld('설치일', inp('eqI', e.installed, { type: 'date' })) + fld('예방정비 주기 (일)', inp('eqP', e.pmEvery || '', { im: 'numeric', ph: '예) 90' })) + fld('마지막 예방정비', inp('eqLp', e.lastPm, { type: 'date' })) + fld('상태', '<select id="eqS">' + sel([['run', '가동'], ['idle', '유휴'], ['off', '폐기·매각']], e.off ? 'off' : e.status) + '</select>') + fld('메모', inp('eqM', e.memo), { cls: 'wf' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="eqSave(\'' + (id || '') + '\')">저장</button></div>');
}
function eqSave(id) {
  var e = id ? byId('equip', id) : { id: uid('eq') }; if (!val('eqC') || !val('eqN')) { toast('코드와 이름을 넣어 주세요'); return; }
  if (L('equip').some(function (x) { return x.code === val('eqC') && x.id !== e.id; })) { toast('같은 설비 코드가 있습니다'); return; }
  e.code = val('eqC'); e.name = val('eqN'); e.ln = val('eqL'); e.kind = val('eqK'); e.maker = val('eqMk'); e.model = val('eqMd'); e.year = val('eqY'); e.installed = val('eqI'); e.pmEvery = nval('eqP') || 0; e.lastPm = val('eqLp'); e.off = val('eqS') === 'off'; e.status = e.off ? 'idle' : val('eqS'); e.memo = val('eqM');
  var l = lineOf(e.ln); if (l && (l.eqs || []).indexOf(e.name) < 0) { l.eqs = (l.eqs || []).concat([e.name]); put('_line', l); }
  put('equip', e); chg('equip', e.id, id ? '설비 고침' : '설비 추가'); closeModal(); render();
}
function eqPmDone(id) { var e = byId('equip', id), m = prompt('예방정비 내용 (예: 주축 베어링 그리스·필터 교체)'); if (m === null) return; e.lastPm = today(); put('equip', e); put('eqfail', { id: uid('ef'), no: eqNextNo(), eq: id, at: nowIso(), symptom: '예방정비: ' + m, kind: 'pm', status: 'done', by: ME.id, repair: { by: ME.staff || '', end: nowIso(), memo: m, cost: 0 } }); chg('equip', id, '예방정비 ' + m); render(); }
function eqCsv() { var rows = [['코드', '설비', '작업반', '종류', '제조사', '모델', '연식', '설치일', '예방정비주기', '마지막예방정비', '상태']]; L('equip').forEach(function (e) { rows.push([e.code, e.name, lineName(e.ln), e.kind, e.maker, e.model, e.year, e.installed, e.pmEvery, e.lastPm, e.off ? '폐기' : e.status]); }); csvDown('설비_' + today(), rows); }

/* ---------- 일상점검 ---------- */
function eqCheckView(d) {
  d = d || today();
  var mine = ME.role === 'lead' && myStaff() ? myStaff().ln : '', list = eqList().filter(function (e) { return eqChecks(e).length && (!mine || e.ln === mine) && e.status !== 'idle'; });
  var done = list.filter(function (e) { return eqCheckOf(e, d); }).length;
  var h = '<div class="bar"><input type="date" value="' + d + '" onchange="go(\'equip/check/\'+this.value)" style="width:auto"><span class="tag ' + (done === list.length ? 'ok' : 'warn') + '">' + done + ' / ' + list.length + ' 완료</span><span class="sp"></span><span class="sub">설비마다 「모두 이상 없음」 한 번, 이상 있는 항목만 눌러 바꿉니다</span></div>';
  h += list.map(function (e) { var c = eqCheckOf(e, d), it = eqChecks(e); return '<div class="card"><h3>' + esc(e.name) + ' <span class="sub">' + esc(lineName(e.ln)) + '</span> ' + (c ? (c.ng ? '<span class="tag warn">이상 ' + c.ng + '</span>' : '<span class="tag ok">이상 없음</span>') + ' <span class="sub">' + esc(staffName(c.staff)) + ' ' + (c.at || '').slice(11, 16) + '</span>' : '') + '</h3><div class="row" style="flex-wrap:wrap;gap:6px">' + it.map(function (k, i) { var v = c ? c.items[k] : true; return '<label class="chk" style="min-height:40px;padding:6px 10px;border:1px solid var(--line);background:' + (v === false ? '#FDECEA' : '#fff') + '"><input type="checkbox" class="eck" data-e="' + e.id + '" data-k="' + esc(k) + '" ' + (v !== false ? 'checked' : '') + ' onchange="this.parentNode.style.background=this.checked?\'#fff\':\'#FDECEA\'"> ' + esc(tOpt(k)) + '</label>'; }).join('') + '</div><div class="row" style="margin-top:8px"><input id="ecm_' + e.id + '" placeholder="메모 (이상 내용)" value="' + esc(c ? c.memo || '' : '') + '" style="flex:1"><button class="btn ' + (c ? '' : 'pri') + '" onclick="eqCheckSave(\'' + e.id + '\',\'' + d + '\')">' + ic('check') + (c ? '다시 저장' : '점검 완료') + '</button></div></div>'; }).join('') || '<div class="card">' + empty('점검할 설비가 없습니다') + '</div>';
  return h;
}
function eqCheckSave(eid, d) {
  var items = {}, ng = 0; document.querySelectorAll('.eck[data-e="' + eid + '"]').forEach(function (x) { items[x.dataset.k] = x.checked; if (!x.checked) ng++; });
  var memo = val('ecm_' + eid); if (ng && !memo) { toast('이상 있는 항목의 내용을 메모에 적어 주세요'); return; }
  put('eqcheck', { id: 'ec' + d.replace(/-/g, '') + eid, eq: eid, date: d, items: items, ng: ng, memo: memo, staff: ME.staff || '' });
  if (ng && confirm('이상이 있습니다. 고장 신고도 할까요?')) { eqFailNew(eid, memo); return; }
  toast('저장했습니다'); render();
}

/* ---------- 고장 신고·수리 ---------- */
function eqfTag(f) { return f.kind === 'pm' ? '<span class="tag">예방정비</span>' : { open: '<span class="tag bad">' + t('eqfOpen') + '</span>', repair: '<span class="tag warn">' + t('eqfRepair') + '</span>', done: '<span class="tag ok">' + t('eqfDone') + '</span>' }[f.status]; }
function eqFailNew(eid, memo) {
  EQF_PHOTO = '';
  var ln = myStaff() ? myStaff().ln : '', list = eqList().sort(function (a, b) { return (a.ln === ln ? 0 : 1) - (b.ln === ln ? 0 : 1); });
  modal('<h2>' + t('eqFail') + '</h2><div class="fl">' + fld(t('eqPick'), '<select id="efE" style="font-size:17px">' + sel(list.map(function (e) { return [e.id, e.name + ' · ' + lineName(e.ln)]; }), eid || '', '—') + '</select>', { req: 1, cls: 'wf' }) +
    fld(t('eqStop'), '<div class="row"><label class="chk" style="font-size:17px"><input type="radio" name="efS" value="1" checked> ' + t('eqStopY') + '</label> <label class="chk" style="font-size:17px"><input type="radio" name="efS" value=""> ' + t('eqStopN') + '</label></div>', { cls: 'wf' }) +
    fld(t('symptom'), '<textarea id="efT" style="min-height:80px;font-size:17px" placeholder="' + esc(t('symptomPh')) + '">' + esc(memo || '') + '</textarea>', { cls: 'wf', req: 1 }) +
    fld(t('photo'), '<input type="file" accept="image/*" capture="environment" onchange="eqfPhoto(this)"><div id="efPv"></div>', { cls: 'wf' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">' + t('cancel') + '</button><button class="btn pri" style="min-height:48px;font-size:17px" onclick="eqFailSave()">' + ic('alert') + t('send') + '</button></div>');
}
function eqfPhoto(e) { shrinkImg(e.files[0], 1200, function (d) { EQF_PHOTO = d; document.getElementById('efPv').innerHTML = d ? '<img src="' + d + '" style="max-width:160px">' : ''; }); }
function eqFailSave() {
  if (!val('efE') || !val('efT')) { toast(t('needEqSym')); return; }
  var stop = !!(document.querySelector('input[name="efS"]:checked') || {}).value, f = put('eqfail', { id: uid('ef'), no: eqNextNo(), eq: val('efE'), at: nowIso(), stop: stop, symptom: val('efT'), photo: EQF_PHOTO, by: ME.id, staff: ME.staff || '', status: 'open' });
  chg('eqfail', f.id, '고장 신고 ' + f.no); closeModal(); toast(t('sentOk'));
  if (roleIn('adm fm ceo lead')) go('equip/f/' + f.id); else render();
}
function eqFailList() {
  var list = L('eqfail').sort(function (a, b) { return (a.status === 'done' ? 1 : 0) - (b.status === 'done' ? 1 : 0) || (a.at < b.at ? 1 : -1); });
  return '<div class="bar"><button class="btn pri" onclick="eqFailNew()">' + ic('alert') + '고장 신고</button><span class="sp"></span><button class="btn" onclick="eqFailCsv()">' + ic('down') + '수리 이력 CSV</button></div><div class="card"><div class="tw"><table class="t"><thead><tr><th>번호</th><th>신고</th><th>설비</th><th>증상</th><th>신고자</th><th class="n">멈춘 시간</th><th class="n">수리비</th><th>상태</th></tr></thead><tbody>' +
    (list.length ? list.slice(0, 200).map(function (f) { var e = byId('equip', f.eq) || {}; return '<tr style="cursor:pointer" onclick="go(\'equip/f/' + f.id + '\')"><td><b>' + esc(f.no) + '</b>' + (f.photo ? ' <span class="tag">사진</span>' : '') + '</td><td>' + f.at.slice(0, 16).replace('T', ' ') + '</td><td>' + esc(e.name || '') + (f.stop && f.status !== 'done' ? ' <span class="tag bad">멈춤</span>' : '') + '</td><td>' + esc(f.symptom).slice(0, 50) + '</td><td>' + esc(f.staff ? staffName(f.staff) : userName(f.by)) + '</td><td class="n">' + (f.downMin ? hh2(f.downMin) + '시간' : '') + '</td><td class="n">' + (f.repair && f.repair.cost ? num(f.repair.cost) : '') + '</td><td>' + eqfTag(f) + '</td></tr>'; }).join('') : '<tr><td colspan="8">' + empty('기록이 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
}
function eqFailDetail(id) {
  var f = byId('eqfail', id); if (!f) return { title: '고장', html: empty('없음'), back: 'equip/fail' };
  var e = byId('equip', f.eq) || {}, r = f.repair || {}, can = roleIn('lead adm fm ceo');
  var h = '<div class="card"><div class="row" style="justify-content:space-between"><div><div class="sub">' + esc(f.no) + ' · 신고 ' + f.at.slice(0, 16).replace('T', ' ') + ' · ' + esc(f.staff ? staffName(f.staff) : userName(f.by)) + '</div><h2 style="margin:2px 0 6px;font-size:21px">' + esc(e.name || '') + ' ' + eqfTag(f) + (f.stop ? ' <span class="tag bad">설비 멈춤</span>' : '') + '</h2><div>' + esc(f.symptom).replace(/\n/g, '<br>') + '</div></div><div class="row noprint">' + (can && f.status === 'open' ? '<button class="btn pri" onclick="eqRepStart(\'' + id + '\')">수리 시작</button>' : '') + (can && f.status !== 'done' ? '<button class="btn ok" onclick="eqRepDone(\'' + id + '\')">' + ic('check') + '수리 완료</button>' : '') + (can && f.status === 'done' ? '<button class="btn" onclick="eqRepDone(\'' + id + '\')">수리 기록 고치기</button>' : '') + '</div></div>' + (f.photo ? '<div style="margin-top:10px"><img src="' + f.photo + '" style="max-width:100%;max-height:340px"></div>' : '') + '</div>';
  if (f.status !== 'open') h += '<div class="card"><h3>수리</h3><table class="t"><tbody><tr><th style="width:120px">시작 · 끝</th><td>' + (r.start || '').replace('T', ' ').slice(0, 16) + ' ~ ' + (r.end || '').replace('T', ' ').slice(0, 16) + '</td></tr><tr><th>멈춘 시간</th><td>' + (f.downMin ? hh2(f.downMin) + '시간' : '-') + '</td></tr><tr><th>원인</th><td>' + esc(r.cause || '') + '</td></tr><tr><th>조치</th><td>' + esc(r.memo || '') + '</td></tr><tr><th>수리한 곳</th><td>' + esc(r.vendor || (r.by ? staffName(r.by) : '')) + '</td></tr><tr><th>부품</th><td>' + esc(r.parts || '') + '</td></tr><tr><th>비용</th><td>' + (r.cost ? num(r.cost) + '원' : '') + '</td></tr></tbody></table></div>';
  return { title: '고장 ' + esc(f.no), html: h, back: 'equip/fail' };
}
function eqRepStart(id) { var f = byId('eqfail', id); f.status = 'repair'; f.repair = Object.assign({}, f.repair, { start: nowIso().slice(0, 16) }); put('eqfail', f); chg('eqfail', id, '수리 시작'); render(); }
function eqRepDone(id) {
  var f = byId('eqfail', id), r = f.repair || {};
  modal('<h2>수리 기록 — ' + esc(f.no) + '</h2><div class="fl">' + fld('멈춘 때 (신고)', inp('erA', (r.down || f.at).slice(0, 16), { type: 'datetime-local' })) + fld('다시 돌린 때', inp('erE', (r.end || nowIso()).slice(0, 16), { type: 'datetime-local' })) +
    fld('원인', inp('erC', r.cause, { ph: '예) 주축 냉각기 필터 막힘' }), { cls: 'wf' }) + fld('조치', '<textarea id="erM" style="min-height:60px">' + esc(r.memo || '') + '</textarea>', { cls: 'wf' }) + fld('사내 수리자', '<select id="erB">' + sel(activeStaff().map(function (s) { return [s.id, s.name]; }), r.by, '(없음)') + '</select>') + fld('외부 수리 업체', inp('erV', r.vendor, { ph: '제조사 A/S 등' })) + fld('교체 부품', inp('erP', r.parts)) + fld('비용 (원)', inp('erCs', r.cost || '', { im: 'numeric' })) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="eqRepSave(\'' + id + '\')">저장 (완료)</button></div>');
}
function eqRepSave(id) {
  var f = byId('eqfail', id), a = val('erA'), e = val('erE'); if (!val('erM')) { toast('조치 내용을 적어 주세요'); return; }
  f.repair = Object.assign({}, f.repair, { down: a, end: e, cause: val('erC'), memo: val('erM'), by: val('erB'), vendor: val('erV'), parts: val('erP'), cost: nval('erCs') || 0 });
  f.downMin = f.stop && a && e ? Math.max(0, Math.round((new Date(e) - new Date(a)) / 60000)) : 0; f.status = 'done'; put('eqfail', f); chg('eqfail', id, '수리 완료 ' + hh2(f.downMin) + '시간'); closeModal(); render();
}
function eqFailCsv() { var rows = [['번호', '신고일시', '설비코드', '설비', '구분', '증상', '멈춤', '원인', '조치', '수리자', '업체', '부품', '비용', '멈춘시간(분)', '상태']]; L('eqfail').forEach(function (f) { var e = byId('equip', f.eq) || {}, r = f.repair || {}; rows.push([f.no, f.at.slice(0, 16).replace('T', ' '), e.code, e.name, f.kind === 'pm' ? '예방정비' : '고장', f.symptom, f.stop ? 'Y' : '', r.cause, r.memo, r.by ? staffName(r.by) : '', r.vendor, r.parts, r.cost, f.downMin, f.status]); }); csvDown('설비이력_' + today(), rows); }

/* ---------- 예방정비·집계 ---------- */
function eqPmView() {
  var d = today(), list = eqList().filter(function (e) { return e.pmEvery; }).sort(function (a, b) { return eqPmDue(a) < eqPmDue(b) ? -1 : 1; }), none = eqList().filter(function (e) { return !e.pmEvery && e.kind !== '기타'; });
  return '<div class="card"><div class="tw"><table class="t"><thead><tr><th>설비</th><th>' + LW() + '</th><th class="n">주기</th><th>마지막</th><th>다음</th><th></th></tr></thead><tbody>' + (list.length ? list.map(function (e) { var due = eqPmDue(e); return '<tr><td><b>' + esc(e.name) + '</b></td><td>' + esc(lineName(e.ln)) + '</td><td class="n">' + e.pmEvery + '일</td><td>' + (e.lastPm || '') + '</td><td>' + due + ' ' + (due < d ? '<span class="tag bad">지남</span>' : dayDiff(d, due) <= 14 ? '<span class="tag warn">D-' + dayDiff(d, due) + '</span>' : '') + '</td><td>' + (roleIn('lead adm fm ceo') ? '<button class="btn sm" onclick="eqPmDone(\'' + e.id + '\')">했음</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="6">' + empty('주기를 정한 설비가 없습니다') + '</td></tr>') + '</tbody></table></div>' + (none.length ? '<div class="sub" style="margin-top:8px">주기 없는 설비: ' + none.map(function (e) { return esc(e.name); }).join(', ') + ' — 설비 고치기에서 주기를 넣으세요.</div>' : '') + '</div>';
}
function eqStat(m) {
  m = m || monthOf(today());
  var fs = L('eqfail').filter(function (f) { return f.kind !== 'pm' && monthOf(f.at) === m; }), ps = L('prod').filter(function (p) { return monthOf(p.date) === m; });
  var by = {}; eqList().forEach(function (e) { by[e.id] = { e: e, n: 0, down: 0, cost: 0, hrs: 0, wait: 0 }; });
  fs.forEach(function (f) { var b = by[f.eq]; if (!b) return; b.n++; b.down += +f.downMin || 0; b.cost += +((f.repair || {}).cost) || 0; });
  ps.forEach(function (p) { var e = eqList().find(function (x) { return x.name === p.eq; }); if (!e) return; by[e.id].hrs += +p.hrs || 0; if (p.delayWhy === '설비 고장') by[e.id].wait += +p.delay || 0; });
  var rows = Object.keys(by).map(function (k) { return by[k]; }).filter(function (b) { return b.n || b.hrs || b.wait; }).sort(function (a, b) { return (b.down + b.wait) - (a.down + a.wait); });
  return '<div class="bar"><input type="month" value="' + m + '" onchange="go(\'equip/stat/\'+this.value)" style="width:auto"></div><div class="card"><div class="tw"><table class="t"><thead><tr><th>설비</th><th>' + LW() + '</th><th class="n">작업 시간</th><th class="n">고장</th><th class="n">멈춘 시간 (수리 기록)</th><th class="n">작업일보 「설비 고장」</th><th class="n">평균 수리 시간</th><th class="n">수리비</th></tr></thead><tbody>' +
    (rows.length ? rows.map(function (b) { return '<tr style="cursor:pointer" onclick="go(\'equip/e/' + b.e.id + '\')"><td><b>' + esc(b.e.name) + '</b></td><td>' + esc(lineName(b.e.ln)) + '</td><td class="n">' + num(b.hrs) + '시간</td><td class="n">' + (b.n || '') + '</td><td class="n">' + (b.down ? hh2(b.down) + '시간' : '') + '</td><td class="n">' + (b.wait ? hh2(b.wait) + '시간' : '') + '</td><td class="n">' + (b.n && b.down ? hh2(b.down / b.n) + '시간' : '') + '</td><td class="n">' + (b.cost ? num(b.cost) : '') + '</td></tr>'; }).join('') : '<tr><td colspan="8">' + empty('기록이 없습니다') + '</td></tr>') + '</tbody></table></div><div class="sub" style="margin-top:8px">작업 시간·「설비 고장」 멈춤은 작업일보의 설비 이름으로 맞춥니다.</div></div>';
}
// 작업자·반장용: 고장 신고만 (모국어)
V.eqfail = function () {
  var mine = L('eqfail').filter(function (f) { return f.by === ME.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 10);
  var h = '<div class="card"><button class="btn pri" style="width:100%;min-height:64px;font-size:20px" onclick="eqFailNew()">' + ic('alert') + t('eqFail') + '</button><div class="sub" style="margin-top:8px">' + t('eqFailHint') + '</div></div>';
  h += '<div class="card"><h3>' + t('myReports') + '</h3>' + (mine.length ? mine.map(function (f) { var e = byId('equip', f.eq) || {}; return '<div class="li"><div class="x"><b>' + esc(e.name || '') + '</b> ' + eqfTag(f) + '<div class="sub">' + f.at.slice(0, 16).replace('T', ' ') + ' · ' + esc(f.symptom) + '</div></div></div>'; }).join('') : empty(t('noRecord'))) + '</div>';
  return { title: t('eqFail'), html: h };
};
