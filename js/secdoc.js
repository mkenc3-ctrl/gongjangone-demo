// 팩토리ONE © 2026 이상호 — 대외비 문서 대장
// 접수(번호·표시) → 보관(위치) → 열람 권한(작업반·사람) → 대출·반납(현장 배부) → 사본·위치 이동 → 파기(입회자) / 고객 반납 → 분기 점검(대장과 실물 대조)
// 원본 파일·도면 내용은 넣지 않고 「무엇이·어디에·누구에게」만 기록. 비밀(군사기밀 등)은 이 대장에 넣지 않음.
// 저장: secdoc(문서) · secmov(대출·반납·열람·사본·이동·파기 기록, 고치지 않음) · secaudit(점검)
'use strict';
var SD = { f: 'live', q: '', k: '', lk: '' };
function sdCfg() {
  var d = { kinds: ['도면', '사양서·규격', '공정 조건·작업표준', '검사 기준·성적서', '계약·견적', '기타'],
    locs: ['문서고 잠금 캐비닛 A', '문서고 잠금 캐비닛 B', '품질 측정실 캐비닛', '사내 서버 보안 폴더', '대표실 금고'],
    days: 0, auditMonths: 3, note: '예시값 — 회사 보안 규정·고객사 계약 보안 조항에 맞게 고치세요' };
  var c = S.cfg.secdoc || {}; for (var k in d) if (c[k] === undefined) c[k] = d[k]; return c;
}
function sdMgr() { return roleIn('adm fm ceo'); }
// 이 사람이 열람 권한이 있나 (작업반·사람·관리 책임자)
function sdAllowed(x, sid) { var s = staffOf(sid); if (!s) return false; return x.owner === sid || (x.people || []).indexOf(sid) >= 0 || (!!s.ln && (x.lines || []).indexOf(s.ln) >= 0) || ['ceo', 'fm', 'adm'].indexOf((userOfStaff(sid) || {}).role) >= 0; }
// 지금 로그인한 사람이 이 문서를 볼 수 있나 (반장은 자기 작업반·자기 이름이 있는 것만)
function sdCanSee(x) { if (sdMgr()) return true; if (!roleIn('lead')) return false; return (ME.lines || []).some(function (l) { return (x.lines || []).indexOf(l) >= 0; }) || (ME.staff && ((x.people || []).indexOf(ME.staff) >= 0 || x.owner === ME.staff)); }
function sdMovs(id) { return L('secmov').filter(function (m) { return m.doc === id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }
function sdOpen(x) { return L('secmov').filter(function (m) { return m.doc === x.id && m.kind === '대출' && !m.backAt; }); }   // 반납 안 된 대출
function sdLate(m) { return m.kind === '대출' && !m.backAt && m.due && m.due < today(); }
function sdLive(x) { return x.status !== 'gone' && x.status !== 'ret'; }
function sdTag(x) {
  if (x.status === 'gone') return '<span class="tag">파기</span>';
  if (x.status === 'ret') return '<span class="tag">고객 반납</span>';
  if (x.lost) return '<span class="tag bad">분실 확인 필요</span>';
  var o = sdOpen(x); if (o.length) return '<span class="tag ' + (o.some(sdLate) ? 'bad' : 'warn') + '">대출 중' + (o.some(sdLate) ? ' · 기한 지남' : '') + '</span>';
  return '<span class="tag ok">보관 중</span>';
}
function sdGrade(x) { return '<span class="tag ' + (x.grade === '대외비' ? 'bad' : 'warn') + '">' + esc(x.grade) + '</span>'; }
function sdSrc(x) { return x.src ? esc(custName(x.src)) : '자체'; }
function sdLastAudit() { return L('secaudit').sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0] || null; }
function sdNextAudit() { var a = sdLastAudit(), m = sdCfg().auditMonths || 3; if (!a) return today(); var d = pd(a.date); d.setMonth(d.getMonth() + m); return ymd(d); }
function sdMov(o) { o.id = uid('sm'); o.by = ME.id; o.at = o.at || nowIso(); put('secmov', o); return o; }
function sdPledgeWarn(sid) {   // 보안서약·출입 구역 확인
  var s = staffOf(sid), c = (S.cfg.sec || {}), w = [];
  if (!s) return w;
  if (!s.secPledge) w.push('보안서약 기록이 없습니다');
  else if (c.pledgeEvery && dayDiff(s.secPledge, today()) > c.pledgeEvery) w.push('보안서약 기한이 지났습니다 (' + s.secPledge + ')');
  if (s.zone === '일반구역') w.push('출입 구역이 「일반구역」입니다');
  return w;
}

V.secdoc = function (arg) {
  arg = arg || ''; var a = arg.split('/');
  if (a[0] === 'd' && a[1]) return sdDetail(a[1]);
  if (a[0] === 'cover' && a[1]) return sdCover(a[1]);
  if (a[0] === 'print') return sdPrint();
  if (a[0] === 'auditp' && a[1]) return sdAuditPrint(a[1]);
  var tab = a[0] || 'list', tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'secdoc/' + k + '\')">' + lb + '</a>'; };
  var vis = L('secdoc').filter(sdCanSee), out = L('secmov').filter(function (m) { var x = byId('secdoc', m.doc); return m.kind === '대출' && !m.backAt && x && sdCanSee(x); });
  var h = '<div class="tabs">' + tb('list', '대장') + tb('out', '대출 중' + (out.length ? ' (' + out.length + ')' : '')) + tb('log', '기록') + (sdMgr() ? tb('audit', '분기 점검') + tb('set', '설정') : '') + '</div>';
  if (tab === 'list') h += sdSummary(vis, out);
  h += tab === 'out' ? sdOutList(out) : tab === 'log' ? sdLog() : tab === 'audit' && sdMgr() ? sdAudit() : tab === 'set' && sdMgr() ? sdSet() : sdList(vis);
  return { title: '대외비 문서 대장', html: h };
};
function sdSummary(vis, out) {
  var live = vis.filter(sdLive), late = out.filter(sdLate), nx = sdNextAudit(), dd = dayDiff(today(), nx);
  return '<div class="card"><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">' +
    kpi('보관 중인 문서', live.length + '<small>건</small>', '대외비 ' + live.filter(function (x) { return x.grade === '대외비'; }).length + ' · 사내한정 ' + live.filter(function (x) { return x.grade !== '대외비'; }).length) +
    kpi('대출 중', out.length + '<small>건</small>', out.length ? '<a style="cursor:pointer" onclick="go(\'secdoc/out\')">누가 가지고 있나</a>' : '모두 제자리') +
    kpi('반납 기한 지남', '<span style="color:' + (late.length ? '#B42318' : 'inherit') + '">' + late.length + '</span><small>건</small>', late.length ? '바로 회수하세요' : '없음') +
    kpi('다음 분기 점검', (dd <= 0 ? '<span style="color:#B42318">오늘</span>' : 'D-' + dd), sdLastAudit() ? '지난 점검 ' + sdLastAudit().date : '아직 점검 기록 없음') +
    '</div><div class="note" style="margin-top:10px">이 대장에는 <b>무엇이 · 어디에 · 누구에게</b>만 적습니다. 도면 파일·내용은 넣지 않습니다. 비밀(군사기밀 등)은 이 대장이 아니라 회사 보안 담당자의 별도 체계로 관리합니다.</div></div>';
}

/* ---------- 대장 목록 ---------- */
function sdList(vis) {
  var c = sdCfg(), q = SD.q.toLowerCase();
  var list = vis.filter(function (x) {
    if (SD.f === 'live' && !sdLive(x)) return false; if (SD.f === 'out' && !sdOpen(x).length) return false; if (SD.f === 'end' && sdLive(x)) return false;
    if (SD.k && x.kind !== SD.k) return false;
    return !q || (x.no + ' ' + x.title + ' ' + (x.srcRef || '') + ' ' + sdSrc(x) + ' ' + (x.loc || '')).toLowerCase().indexOf(q) >= 0;
  }).sort(function (a, b) { return a.no < b.no ? 1 : -1; });
  var h = '<div class="bar">' + (sdMgr() ? '<button class="btn pri" onclick="sdEdit()">' + ic('plus') + '문서 접수(등록)</button>' : '') +
    '<select style="width:auto" onchange="SD.f=this.value;render()">' + sel([['live', '보관 중인 것'], ['out', '대출 중'], ['end', '파기·반납 끝난 것'], ['all', '전체']], SD.f) + '</select>' +
    '<select style="width:auto" onchange="SD.k=this.value;render()">' + sel(c.kinds, SD.k, '종류 전체') + '</select>' +
    '<input style="width:180px" placeholder="번호·제목·위치 찾기" value="' + esc(SD.q) + '" onchange="SD.q=this.value;render()">' +
    '<span class="sp"></span><button class="btn" onclick="go(\'secdoc/print\')">' + ic('print') + '대장 인쇄</button><button class="btn" onclick="sdCsv()">' + ic('down') + 'CSV</button></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>문서번호</th><th>제목 · 출처</th><th>등급</th><th>종류</th><th>보관 위치 · 책임자</th><th>상태</th></tr></thead><tbody>' +
    (list.length ? list.map(function (x) {
      var o = sdOpen(x)[0];
      return '<tr style="cursor:pointer" onclick="go(\'secdoc/d/' + x.id + '\')"><td style="white-space:nowrap"><b>' + esc(x.no) + '</b><div class="sub">' + x.recv + '</div></td><td style="min-width:180px"><b style="font-weight:600">' + esc(x.title) + '</b><div class="sub">' + sdSrc(x) + (x.srcRef ? ' · ' + esc(x.srcRef) : '') + '</div></td><td>' + sdGrade(x) + '</td><td style="white-space:nowrap">' + esc(x.kind) + '<div class="sub">' + esc(x.form) + '</div></td><td>' + esc(x.loc || '') + '<div class="sub">' + num(x.copies || 1) + '부 · ' + esc(staffName(x.owner)) + '</div></td><td style="white-space:nowrap">' + sdTag(x) + (o ? '<div class="sub">' + esc(staffName(o.who)) + ' · ' + (o.due || '') + '까지</div>' : '') + '</td></tr>';
    }).join('') : '<tr><td colspan="6">' + empty(vis.length ? '해당하는 문서가 없습니다' : (sdMgr() ? '아직 등록한 문서가 없습니다. 「문서 접수」로 시작하세요.' : '볼 수 있는 문서가 없습니다')) + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}
function sdCsv() {
  var rows = [['문서번호', '접수일', '제목', '등급', '종류', '형태', '출처', '고객 문서번호', '부수', '보관 위치', '관리 책임자', '열람 작업반', '열람 사람', '보존·반납 기한', '상태', '대출 받은 사람', '반납 예정', '파기·반납일', '방법', '입회자']];
  L('secdoc').filter(sdCanSee).sort(function (a, b) { return a.no < b.no ? -1 : 1; }).forEach(function (x) {
    var o = sdOpen(x)[0];
    rows.push([x.no, x.recv, x.title, x.grade, x.kind, x.form, x.src ? custName(x.src) : '자체', x.srcRef || '', x.copies || 1, x.loc || '', staffName(x.owner), (x.lines || []).map(lineName).join(' '), (x.people || []).map(staffName).join(' '), x.keep || '',
      x.status === 'gone' ? '파기' : x.status === 'ret' ? '고객 반납' : x.lost ? '분실 확인 필요' : o ? '대출 중' : '보관 중', o ? staffName(o.who) : '', o ? o.due || '' : '', x.end ? x.end.date : '', x.end ? x.end.how : '', x.end ? staffName(x.end.witness) : '']);
  });
  csvDown('대외비문서대장_' + today(), rows); chg('secdoc', 'csv', '대장 CSV 내려받음');
}

/* ---------- 접수(등록)·고치기 ---------- */
function sdChecks(name, all, cur) { return '<div class="sdck">' + all.map(function (o) { return '<label><input type="checkbox" name="' + name + '" value="' + esc(o[0]) + '"' + ((cur || []).indexOf(o[0]) >= 0 ? ' checked' : '') + '> ' + esc(o[1]) + '</label>'; }).join('') + '</div>'; }
function sdChecked(name) { return [].slice.call(document.querySelectorAll('input[name="' + name + '"]:checked')).map(function (e) { return e.value; }); }
function sdEdit(id) {
  if (!sdMgr()) return;
  var c = sdCfg(), x = id ? byId('secdoc', id) : { no: nextNo('SD', 'secdoc'), grade: '대외비', kind: c.kinds[0], form: '종이', recv: today(), copies: 1, loc: c.locs[0], owner: ME.staff || '', lines: [], people: [], wos: [] };
  var mg = activeStaff().filter(function (s) { var u = userOfStaff(s.id); return u && u.role !== 'wk'; });
  var ws = L('wo').filter(function (w) { return w.status !== 'done' || w.doneAt >= addDays(today(), -90) || (x.wos || []).indexOf(w.id) >= 0; }).sort(function (a, b) { return (b.sec === '대외비' ? 1 : 0) - (a.sec === '대외비' ? 1 : 0) || (a.no < b.no ? 1 : -1); });
  modal('<h2>' + (id ? '문서 고치기' : '대외비 문서 접수') + ' — ' + esc(x.no) + '</h2>' +
    '<div class="note" style="margin-bottom:10px">제목은 <b>일반 이름</b>으로 적으세요 (예: 고객 A 하우징 도면 3장). 도면 내용·치수·파일은 넣지 않습니다. 접수하면 종이에는 「대외비」 도장과 문서번호를 적고, 파일은 이름 앞에 문서번호를 붙이세요.</div><div class="fl">' +
    fld('제목 (일반 이름)', inp('sdT', x.title, { ph: '예) 고객 A 하우징 도면 3장' }), { cls: 'wf', req: 1 }) +
    fld('등급', '<select id="sdG">' + sel(['대외비', '사내한정'], x.grade) + '</select>', { hint: '비밀(군사기밀 등)은 넣지 않습니다' }) +
    fld('종류', '<select id="sdK">' + sel(c.kinds, x.kind) + '</select>') +
    fld('형태', '<select id="sdF">' + sel(['종이', '파일', '종이·파일'], x.form) + '</select>') +
    fld('부수 (종이)', inp('sdN', x.copies, { im: 'numeric' })) +
    fld('출처', '<select id="sdS">' + sel(L('cust').filter(function (k) { return k.kind === '매출'; }).map(function (k) { return [k.id, k.name]; }), x.src, '자체 작성') + '</select>') +
    fld('고객 문서번호·판', inp('sdR', x.srcRef, { ph: '예) DWG-A-1120 Rev.C' })) +
    fld('접수일', inp('sdD', x.recv, { type: 'date' }), { req: 1 }) +
    fld('보존·반납 기한', inp('sdKp', x.keep, { type: 'date' }), { hint: '계약상 반납·파기해야 하는 날 (없으면 비움)' }) +
    fld('보관 위치', '<select id="sdL">' + sel(c.locs, x.loc) + '</select>', { hint: '위치 목록은 「설정」 탭에서 고침' }) +
    fld('관리 책임자', '<select id="sdO">' + sel(mg.map(function (s) { return [s.id, s.name + ' · ' + (s.pos || '')]; }), x.owner) + '</select>', { req: 1 }) +
    fld('열람 가능한 작업반', sdChecks('sdLn', lines().map(function (l) { return [l.id, l.name]; }), x.lines), { cls: 'wf', hint: '그 작업반 반장이 이 문서를 보고 반원에게 대출(배부)할 수 있습니다' }) +
    fld('열람 가능한 사람 (따로)', '<div class="sdbox">' + sdChecks('sdPp', activeStaff().map(function (s) { return [s.id, s.name + ' (' + (s.ln ? lineName(s.ln) : '사무실') + ')']; }), x.people) + '</div>', { cls: 'wf' }) +
    fld('관련 작업지시', '<div class="sdbox">' + sdChecks('sdW', ws.map(function (w) { return [w.id, w.no + ' ' + (w.code || '') + (w.sec === '대외비' ? ' · 대외비' : '')]; }), x.wos) + '</div>', { cls: 'wf', hint: '작업지시 화면에 이 문서가 함께 나옵니다' }) +
    fld('메모', '<textarea id="sdM" style="min-height:50px">' + esc(x.note || '') + '</textarea>', { cls: 'wf' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="sdSave(\'' + (id || '') + '\')">' + ic('check') + (id ? '저장' : '접수') + '</button></div>');
}
function sdSave(id) {
  var x = id ? byId('secdoc', id) : { id: uid('sd'), status: 'in' };
  if (!val('sdT') || !val('sdO')) { toast('제목과 관리 책임자를 넣어 주세요'); return; }
  if (/\d{6}-?[1-4]\d{6}/.test(val('sdT') + val('sdM'))) { toast('주민등록번호 모양은 넣을 수 없습니다'); return; }
  if (!id) x.no = nextNo('SD', 'secdoc', val('sdD'));
  x.title = val('sdT'); x.grade = val('sdG'); x.kind = val('sdK'); x.form = val('sdF'); x.copies = Math.max(1, nval('sdN') || 1); x.src = val('sdS'); x.srcRef = val('sdR');
  x.recv = val('sdD') || today(); x.keep = val('sdKp'); x.loc = val('sdL'); x.owner = val('sdO'); x.lines = sdChecked('sdLn'); x.people = sdChecked('sdPp'); x.wos = sdChecked('sdW'); x.note = val('sdM');
  put('secdoc', x); chg('secdoc', x.id, id ? '대외비 문서 고침 ' + x.no : '대외비 문서 접수 ' + x.no);
  if (!id) sdMov({ doc: x.id, kind: '접수', note: (x.src ? custName(x.src) : '자체') + ' · ' + x.copies + '부 · ' + x.loc });
  closeModal(); go('secdoc/d/' + x.id);
}

/* ---------- 상세 ---------- */
function sdDetail(id) {
  var x = byId('secdoc', id); if (!x || x.del || !sdCanSee(x)) return { title: '대외비 문서', html: empty('볼 수 있는 문서가 아닙니다'), back: 'secdoc' };
  // 이 화면을 연 것도 기록 (같은 탭에서는 한 번)
  var vk = 'sdv-' + id + '-' + ME.id; try { if (!sessionStorage.getItem(vk)) { sessionStorage.setItem(vk, '1'); sdMov({ doc: id, kind: '대장 열람', who: ME.staff || '' }); } } catch (e) { }
  var live = sdLive(x), o = sdOpen(x), canLoan = live && !x.lost && (sdMgr() || roleIn('lead'));
  var h = '<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="sub">' + esc(x.no) + ' · 접수 ' + x.recv + ' · ' + sdSrc(x) + (x.srcRef ? ' · ' + esc(x.srcRef) : '') + '</div><h2 style="margin:2px 0 6px;font-size:21px">' + esc(x.title) + '</h2><div class="row" style="gap:6px">' + sdGrade(x) + sdTag(x) + '<span class="tag">' + esc(x.kind) + ' · ' + esc(x.form) + '</span></div></div>' +
    '<div class="row noprint">' + (canLoan ? '<button class="btn pri" onclick="sdLoan(\'' + id + '\')">' + ic('users') + '대출(배부)</button>' : '') +
    (o.length ? '<button class="btn ok" onclick="sdBack(\'' + o[0].id + '\')">' + ic('check') + '반납 받기</button>' : '') +
    (sdMgr() && live ? '<button class="btn" onclick="sdEdit(\'' + id + '\')">' + ic('pen') + '고치기</button><button class="btn" onclick="sdCopy(\'' + id + '\')">사본 기록</button><button class="btn" onclick="sdMove(\'' + id + '\')">위치 이동</button>' : '') +
    '<button class="btn" onclick="go(\'secdoc/cover/' + id + '\')">' + ic('print') + '표지·열람기록부 인쇄</button>' +
    (sdMgr() && live && !o.length ? '<button class="btn bad" onclick="sdEnd(\'' + id + '\')">파기·고객 반납</button>' : '') + '</div></div></div>';
  if (x.lost) h += '<div class="card" style="border-color:#E8A49B;background:#FFF5F3"><b style="color:#B42318">분실 확인 필요</b> — ' + esc(x.lost) + '<div class="sub">회사 보안 담당자에게 바로 알리고, 고객사 계약에 보고 의무가 있는지 확인하세요.' + (sdMgr() ? ' <a style="cursor:pointer" onclick="sdFound(\'' + id + '\')">찾았음으로 바꾸기</a>' : '') + '</div></div>';
  var row = function (k, v) { return '<tr><th style="width:140px">' + k + '</th><td>' + (v || '<span class="mut">-</span>') + '</td></tr>'; };
  h += '<div class="g2"><div class="card"><h3>' + ic('doc') + '문서 정보</h3><table class="t"><tbody>' + row('보관 위치', esc(x.loc || '')) + row('부수', num(x.copies || 1) + '부') + row('관리 책임자', esc(staffName(x.owner))) + row('보존·반납 기한', x.keep ? x.keep + (live && x.keep < today() ? ' <span class="tag bad">지남</span>' : live && dayDiff(today(), x.keep) <= 30 ? ' <span class="tag warn">' + dayDiff(today(), x.keep) + '일 남음</span>' : '') : '') +
    row('관련 작업지시', (x.wos || []).map(function (w) { return '<a style="cursor:pointer" onclick="go(\'work/' + w + '\')">' + woName(w) + '</a>'; }).join('<br>')) + row('메모', esc(x.note || '').replace(/\n/g, '<br>')) +
    (x.end ? row(x.status === 'gone' ? '파기' : '고객 반납', x.end.date + ' · ' + esc(x.end.how) + ' · 처리 ' + esc(userName(x.end.by)) + ' · 입회 ' + esc(staffName(x.end.witness)) + (x.end.why ? '<div class="sub">' + esc(x.end.why) + '</div>' : '')) : '') + '</tbody></table></div>' +
    '<div class="card"><h3>' + ic('lock') + '열람 권한</h3><div class="sub" style="margin-bottom:6px">대표·공장장·관리자는 모든 문서를 볼 수 있습니다.</div><table class="t"><tbody>' + row('작업반', (x.lines || []).map(function (l) { return esc(lineName(l)); }).join(', ')) + row('사람', (x.people || []).map(function (s) { return esc(staffName(s)); }).join(', ')) + '</tbody></table>' +
    (o.length ? '<div class="note" style="margin-top:10px">지금 <b>' + esc(staffName(o[0].who)) + '</b>에게 대출 중 · ' + (o[0].due || '') + '까지' + (sdLate(o[0]) ? ' <span class="tag bad">기한 지남</span>' : '') + (o[0].purpose ? '<br>목적: ' + esc(o[0].purpose) : '') + '</div>' : '') + '</div></div>';
  var ms = sdMovs(id);
  h += '<div class="card"><h3>' + ic('log') + '기록 <span class="mut" style="font-weight:500">고치거나 지울 수 없습니다</span></h3><div class="tw"><table class="t"><thead><tr><th>때</th><th>무엇</th><th>누구에게</th><th>내용</th><th>기록한 사람</th></tr></thead><tbody>' +
    (ms.length ? ms.map(sdMovRow).join('') : '<tr><td colspan="5">' + empty('기록 없음') + '</td></tr>') + '</tbody></table></div></div>';
  return { title: '대외비 ' + esc(x.no), html: h, back: 'secdoc' };
}
function sdMovRow(m) {
  var k = { '대출': 'warn', '반납': 'ok', '파기': 'bad', '고객 반납': '', '분실': 'bad' }[m.kind];
  var txt = m.kind === '대출' ? (m.purpose ? esc(m.purpose) + ' · ' : '') + (m.due || '') + '까지' + (m.backAt ? ' → ' + m.backAt.slice(0, 16).replace('T', ' ') + ' 반납' : sdLate(m) ? ' <span class="tag bad">기한 지남</span>' : '') + (m.why ? '<div class="sub">권한 밖 사유: ' + esc(m.why) + '</div>' : '') + (m.warn ? '<div class="sub">확인 사항: ' + esc(m.warn) + '</div>' : '')
    : m.kind === '반납' ? esc(m.cond || '') : esc(m.note || '');
  return '<tr><td style="white-space:nowrap">' + m.at.slice(0, 16).replace('T', ' ') + '</td><td>' + (k !== undefined ? '<span class="tag ' + k + '">' + m.kind + '</span>' : esc(m.kind)) + '</td><td>' + esc(m.who ? staffName(m.who) : '') + '</td><td>' + txt + '</td><td>' + esc(userName(m.by)) + '</td></tr>';
}

/* ---------- 대출·반납 ---------- */
function sdLoan(id, wo) {
  var x = byId('secdoc', id), c = sdCfg();
  var st = activeStaff().filter(function (s) { return sdMgr() || (ME.lines || []).indexOf(s.ln) >= 0 || s.id === ME.staff; });
  var ok = st.filter(function (s) { return sdAllowed(x, s.id); }), no = st.filter(function (s) { return !sdAllowed(x, s.id); });
  var opt = ok.map(function (s) { return [s.id, s.name + ' (' + (s.ln ? lineName(s.ln) : s.pos || '') + ')']; });
  if (no.length) opt = opt.concat(no.map(function (s) { return [s.id, '[권한 밖] ' + s.name + ' (' + (s.ln ? lineName(s.ln) : s.pos || '') + ')']; }));
  modal('<h2>대출(현장 배부) — ' + esc(x.no) + '</h2><div class="sub" style="margin-bottom:8px">' + esc(x.title) + '</div><div class="fl">' +
    fld('받는 사람', '<select id="slW" onchange="sdLoanChk(\'' + id + '\')">' + sel(opt, '', '고르세요') + '</select>', { req: 1, cls: 'wf' }) +
    '<div id="slWarn" class="wf"></div>' +
    fld('목적', '<select id="slP">' + sel((x.wos || []).map(function (w) { var o = byId('wo', w); return o ? o.no + ' 작업' : ''; }).filter(Boolean).concat(['검사·측정', '프로그램(CAM) 작성', '고객 협의', '기타']), wo ? (byId('wo', wo) || {}).no + ' 작업' : '') + '</select>') +
    fld('반납 예정일', inp('slD', addDays(today(), c.days || 0), { type: 'date' }), { hint: c.days ? '' : '기본: 오늘 퇴근 전 반납' }) +
    fld('받는 사람에게 알릴 것', '<label class="ck"><input type="checkbox" id="slOk"> 복사·촬영·반출 금지, 다 쓰면 바로 반납, 잃어버리면 즉시 보고 — 말로 알렸습니다</label>', { cls: 'wf', req: 1 }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="sdLoanSave(\'' + id + '\')">' + ic('check') + '대출 기록</button></div>');
}
function sdLoanChk(id) {
  var x = byId('secdoc', id), sid = val('slW'), box = document.getElementById('slWarn'); if (!box) return;
  if (!sid) { box.innerHTML = ''; return; }
  var w = sdPledgeWarn(sid), out = !sdAllowed(x, sid);
  box.innerHTML = (out ? '<div class="note" style="border-color:#E8A49B;background:#FFF5F3">이 사람은 열람 권한 밖입니다. 꼭 필요하면 사유를 적으세요 (기록에 남습니다).</div>' + fld('권한 밖 사유', inp('slWhy', '', { ph: '예) 반장 부재로 대리 작업' }), { req: 1 }) : '') +
    (w.length ? '<div class="note" style="margin-top:6px">확인: ' + w.map(esc).join(' · ') + '</div>' : '');
}
function sdLoanSave(id) {
  var x = byId('secdoc', id), sid = val('slW');
  if (!sid) { toast('받는 사람을 고르세요'); return; }
  if (!document.getElementById('slOk').checked) { toast('알릴 것을 확인해 주세요'); return; }
  var out = !sdAllowed(x, sid); if (out && !val('slWhy')) { toast('권한 밖 사유를 적어 주세요'); return; }
  if (sdOpen(x).length) { toast('이미 대출 중입니다. 먼저 반납을 받으세요'); return; }
  var w = sdPledgeWarn(sid);
  sdMov({ doc: id, kind: '대출', who: sid, purpose: val('slP'), due: val('slD') || today(), why: out ? val('slWhy') : '', warn: w.join(' · ') });
  chg('secdoc', id, '대외비 대출 ' + x.no + ' → ' + staffName(sid)); closeModal(); toast('대출을 기록했습니다'); render();
}
function sdBack(mid) {
  var m = byId('secmov', mid), x = byId('secdoc', m.doc);
  modal('<h2>반납 받기 — ' + esc(x.no) + '</h2><div class="sub" style="margin-bottom:8px">' + esc(staffName(m.who)) + ' · ' + m.at.slice(0, 10) + ' 대출</div><div class="fl">' +
    fld('상태', '<select id="sbC" onchange="document.getElementById(\'sbLost\').style.display=this.value===\'분실\'?\'\':\'none\'">' + sel(['이상 없음 (부수 맞음)', '훼손 (오염·찢어짐)', '분실'], '') + '</select>', { cls: 'wf' }) +
    '<div id="sbLost" class="wf note" style="display:none;border-color:#E8A49B;background:#FFF5F3">분실로 기록하면 문서에 「분실 확인 필요」가 붙습니다. 회사 보안 담당자에게 바로 알리세요.</div>' +
    fld('메모', inp('sbM', '', { ph: '예) 2장 중 1장 오염 — 교체 요청' }), { cls: 'wf' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="sdBackSave(\'' + mid + '\')">' + ic('check') + '반납 기록</button></div>');
}
function sdBackSave(mid) {
  var m = byId('secmov', mid), x = byId('secdoc', m.doc), cond = val('sbC');
  m.backAt = nowIso(); m.backBy = ME.id; put('secmov', m);
  if (cond === '분실') { x.lost = today() + ' ' + staffName(m.who) + ' 반납 때 분실 확인' + (val('sbM') ? ' — ' + val('sbM') : ''); put('secdoc', x); sdMov({ doc: x.id, kind: '분실', who: m.who, note: val('sbM') }); }
  else sdMov({ doc: x.id, kind: '반납', who: m.who, cond: cond + (val('sbM') ? ' · ' + val('sbM') : '') });
  chg('secdoc', x.id, '대외비 반납 ' + x.no + ' (' + cond + ')'); closeModal(); toast(cond === '분실' ? '분실로 기록했습니다. 보안 담당자에게 알리세요' : '반납을 기록했습니다'); render();
}
function sdFound(id) { var x = byId('secdoc', id), why = prompt('어디서 찾았는지 적어 주세요 (기록에 남습니다)'); if (!why) return; x.lost = ''; put('secdoc', x); sdMov({ doc: id, kind: '분실 해제', note: why }); chg('secdoc', id, '분실 해제 ' + x.no); render(); }

/* ---------- 사본·위치 이동·파기 ---------- */
function sdCopy(id) {
  var x = byId('secdoc', id);
  modal('<h2>사본 기록 — ' + esc(x.no) + '</h2><div class="note" style="margin-bottom:8px">사본도 원본과 똑같이 관리합니다. 사본마다 「대외비」 도장과 「사본 n」을 적으세요.</div><div class="fl">' +
    fld('늘어난 부수', inp('scN', 1, { im: 'numeric' }), { req: 1 }) + fld('이유', inp('scW', '', { ph: '예) 측정실용 1부' }), { req: 1 }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="sdCopySave(\'' + id + '\')">' + ic('check') + '기록</button></div>');
}
function sdCopySave(id) { var x = byId('secdoc', id), n = nval('scN'); if (!(n > 0) || !val('scW')) { toast('부수와 이유를 넣어 주세요'); return; } x.copies = (x.copies || 1) + n; put('secdoc', x); sdMov({ doc: id, kind: '사본', note: n + '부 늘림 (모두 ' + x.copies + '부) · ' + val('scW') }); chg('secdoc', id, '사본 ' + n + '부 ' + x.no); closeModal(); render(); }
function sdMove(id) {
  var x = byId('secdoc', id);
  modal('<h2>보관 위치 이동 — ' + esc(x.no) + '</h2><div class="fl">' + fld('새 위치', '<select id="smL">' + sel(sdCfg().locs, x.loc) + '</select>', { cls: 'wf' }) + fld('이유', inp('smW', ''), { cls: 'wf' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="sdMoveSave(\'' + id + '\')">' + ic('check') + '저장</button></div>');
}
function sdMoveSave(id) { var x = byId('secdoc', id), nl = val('smL'); if (nl === x.loc) { closeModal(); return; } sdMov({ doc: id, kind: '위치 이동', note: x.loc + ' → ' + nl + (val('smW') ? ' · ' + val('smW') : '') }); x.loc = nl; put('secdoc', x); chg('secdoc', id, '위치 이동 ' + x.no); closeModal(); render(); }
function sdEnd(id) {
  var x = byId('secdoc', id);
  var ws = activeStaff().filter(function (s) { return s.id !== ME.staff && userOfStaff(s.id) && userOfStaff(s.id).role !== 'wk'; });
  modal('<h2>파기 · 고객 반납 — ' + esc(x.no) + '</h2><div class="sub" style="margin-bottom:8px">' + esc(x.title) + ' · ' + num(x.copies || 1) + '부</div><div class="fl">' +
    fld('방법', '<select id="seH">' + sel(['세단 (문서 세단기)', '소각', '파일 영구 삭제', '고객사에 반납'], '') + '</select>', { req: 1 }) +
    fld('날짜', inp('seD', today(), { type: 'date' }), { req: 1 }) +
    fld('입회자 (처리자와 다른 사람)', '<select id="seW">' + sel(ws.map(function (s) { return [s.id, s.name + ' · ' + (s.pos || '')]; }), '', '고르세요') + '</select>', { req: 1 }) +
    fld('근거', '<select id="seY">' + sel(['보존 기한 끝남', '고객 요청', '개정판 받음 (옛 판)', '수주 안 됨', '기타'], '') + '</select>') +
    fld('메모', inp('seM', '', { ph: '예) 2부 모두 세단, 파일은 서버 보안 폴더에서 삭제' }), { cls: 'wf' }) +
    '<div class="wf note">저장하면 되돌릴 수 없습니다. 대장에는 기록이 그대로 남습니다 (지워지지 않음).</div>' +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn bad" onclick="sdEndSave(\'' + id + '\')">' + ic('check') + '파기·반납 기록</button></div>');
}
function sdEndSave(id) {
  var x = byId('secdoc', id), how = val('seH');
  if (!val('seW')) { toast('입회자를 고르세요'); return; }
  if (!confirm(x.no + ' 「' + x.title + '」을(를) ' + how + '(으)로 기록할까요? 되돌릴 수 없습니다.')) return;
  x.status = how === '고객사에 반납' ? 'ret' : 'gone'; x.end = { date: val('seD') || today(), how: how, witness: val('seW'), why: val('seY') + (val('seM') ? ' · ' + val('seM') : ''), by: ME.id };
  put('secdoc', x); sdMov({ doc: id, kind: x.status === 'ret' ? '고객 반납' : '파기', who: val('seW'), note: how + ' · 입회 ' + staffName(val('seW')) + ' · ' + x.end.why });
  chg('secdoc', id, (x.status === 'ret' ? '고객 반납 ' : '파기 ') + x.no); closeModal(); render();
}

/* ---------- 대출 중 · 기록 ---------- */
function sdOutList(out) {
  out = out.slice().sort(function (a, b) { return (a.due || '') < (b.due || '') ? -1 : 1; });
  return '<div class="card"><div class="sub" style="margin-bottom:8px">퇴근 전에 이 목록이 비어 있어야 합니다 (기본: 당일 반납).</div><div class="tw"><table class="t"><thead><tr><th>문서</th><th>받은 사람</th><th>목적</th><th>대출</th><th>반납 예정</th><th></th></tr></thead><tbody>' +
    (out.length ? out.map(function (m) { var x = byId('secdoc', m.doc); return '<tr><td><a style="cursor:pointer" onclick="go(\'secdoc/d/' + x.id + '\')"><b>' + esc(x.no) + '</b></a><div class="sub">' + esc(x.title) + '</div></td><td>' + esc(staffName(m.who)) + '</td><td>' + esc(m.purpose || '') + '</td><td>' + m.at.slice(5, 16).replace('T', ' ') + '</td><td>' + (m.due || '') + (sdLate(m) ? ' <span class="tag bad">지남</span>' : m.due === today() ? ' <span class="tag warn">오늘</span>' : '') + '</td><td><button class="btn sm ok" onclick="sdBack(\'' + m.id + '\')">반납 받기</button></td></tr>'; }).join('') : '<tr><td colspan="6">' + empty('대출 중인 문서가 없습니다. 모두 제자리에 있습니다.') + '</td></tr>') + '</tbody></table></div></div>';
}
function sdLog() {
  var ks = ['접수', '대장 열람', '대출', '반납', '사본', '위치 이동', '표지 인쇄', '점검 확인', '분실', '분실 해제', '파기', '고객 반납'];
  var ms = L('secmov').filter(function (m) { var x = byId('secdoc', m.doc); return x && sdCanSee(x) && (!SD.lk || m.kind === SD.lk); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  return '<div class="bar"><select style="width:auto" onchange="SD.lk=this.value;render()">' + sel(ks, SD.lk, '모든 기록') + '</select><span class="sp"></span><button class="btn" onclick="sdLogCsv()">' + ic('down') + 'CSV</button></div>' +
    '<div class="card"><div class="tw"><table class="t"><thead><tr><th>때</th><th>문서</th><th>무엇</th><th>누구에게</th><th>내용</th><th>기록한 사람</th></tr></thead><tbody>' +
    (ms.length ? ms.slice(0, 300).map(function (m) { var x = byId('secdoc', m.doc); return sdMovRow(m).replace('</td>', '</td><td><a style="cursor:pointer" onclick="go(\'secdoc/d/' + x.id + '\')">' + esc(x.no) + '</a></td>'); }).join('') : '<tr><td colspan="6">' + empty('기록 없음') + '</td></tr>') + '</tbody></table></div>' + (ms.length > 300 ? '<div class="sub">최근 300건만 보입니다. 전체는 CSV로 받으세요.</div>' : '') + '</div>';
}
function sdLogCsv() {
  var rows = [['때', '문서번호', '제목', '무엇', '누구에게', '목적·내용', '반납 예정', '반납한 때', '권한 밖 사유', '기록한 사람']];
  L('secmov').filter(function (m) { var x = byId('secdoc', m.doc); return x && sdCanSee(x); }).sort(function (a, b) { return a.at < b.at ? -1 : 1; }).forEach(function (m) { var x = byId('secdoc', m.doc); rows.push([m.at.replace('T', ' '), x.no, x.title, m.kind, m.who ? staffName(m.who) : '', m.purpose || m.cond || m.note || '', m.due || '', m.backAt ? m.backAt.replace('T', ' ') : '', m.why || '', userName(m.by)]); });
  csvDown('대외비문서기록_' + today(), rows); chg('secmov', 'csv', '대외비 기록 CSV 내려받음');
}

/* ---------- 분기 점검 (대장과 실물 대조) ---------- */
function sdAudit() {
  var live = L('secdoc').filter(sdLive).sort(function (a, b) { return a.no < b.no ? -1 : 1; }), last = sdLastAudit(), nx = sdNextAudit();
  var h = '<div class="card"><h3>' + ic('check') + '점검하기 <span class="mut" style="font-weight:500">다음 점검 ' + nx + ' · ' + (sdCfg().auditMonths || 3) + '개월마다</span></h3>' +
    '<div class="sub" style="margin-bottom:8px">보관 위치에 가서 실물을 하나씩 확인하고 고르세요. 대출 중인 문서는 받은 사람에게 확인합니다.</div>' +
    (live.length ? '<div class="tw"><table class="t"><thead><tr><th>문서</th><th>보관 위치</th><th class="n">부수</th><th>대장 상태</th><th>확인 결과</th></tr></thead><tbody>' + live.map(function (x) {
      return '<tr><td><b>' + esc(x.no) + '</b><div class="sub">' + esc(x.title) + '</div></td><td>' + esc(x.loc || '') + '</td><td class="n">' + num(x.copies || 1) + '</td><td>' + sdTag(x) + '</td><td><select data-sd="' + x.id + '" class="sdaud" style="width:auto">' + sel([['ok', '있음 (부수 맞음)'], ['out', '대출 중 확인함'], ['miss', '없음·부수 다름']], '') + '</select></td></tr>';
    }).join('') + '</tbody></table></div>' : empty('보관 중인 문서가 없습니다')) +
    '<div class="fl" style="margin-top:10px">' + fld('점검 날짜', inp('saD', today(), { type: 'date' })) + fld('메모', inp('saM', '', { ph: '예) 캐비닛 B 잠금장치 교체 필요' }), { cls: 'wf' }) + '</div>' +
    '<div style="margin-top:12px"><button class="btn pri" onclick="sdAuditSave()">' + ic('check') + '점검 기록 저장</button></div></div>';
  var all = L('secaudit').sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  h += '<div class="card"><h3>' + ic('log') + '지난 점검</h3><div class="tw"><table class="t"><thead><tr><th>날짜</th><th>점검한 사람</th><th class="n">확인</th><th class="n">없음</th><th>메모</th><th></th></tr></thead><tbody>' +
    (all.length ? all.map(function (a) { return '<tr><td>' + a.date + '</td><td>' + esc(userName(a.by)) + '</td><td class="n">' + a.ok.length + '</td><td class="n">' + (a.miss.length ? '<span class="tag bad">' + a.miss.length + '</span>' : '0') + '</td><td>' + esc(a.note || '') + '</td><td><button class="btn sm" onclick="go(\'secdoc/auditp/' + a.id + '\')">' + ic('print') + '점검표</button></td></tr>'; }).join('') : '<tr><td colspan="6">' + empty('점검 기록 없음') + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}
function sdAuditSave() {
  var sels = [].slice.call(document.querySelectorAll('.sdaud')), ok = [], miss = [];
  sels.forEach(function (e) { (e.value === 'miss' ? miss : ok).push(e.dataset.sd); });
  if (!sels.length) { toast('점검할 문서가 없습니다'); return; }
  if (miss.length && !confirm('없음·부수 다름 ' + miss.length + '건은 「분실 확인 필요」로 표시됩니다. 저장할까요?')) return;
  var a = { id: uid('sa'), date: val('saD') || today(), by: ME.id, ok: ok, miss: miss, note: val('saM'), at: nowIso() };
  put('secaudit', a);
  miss.forEach(function (id) { var x = byId('secdoc', id); x.lost = a.date + ' 분기 점검에서 확인 안 됨'; put('secdoc', x); sdMov({ doc: id, kind: '분실', note: '분기 점검에서 없음·부수 다름' }); });
  ok.forEach(function (id) { sdMov({ doc: id, kind: '점검 확인', note: a.date + ' 분기 점검' }); });
  chg('secaudit', a.id, '대외비 분기 점검 (확인 ' + ok.length + ', 없음 ' + miss.length + ')'); toast('점검을 기록했습니다'); render();
}

/* ---------- 설정 ---------- */
function sdSet() {
  var c = sdCfg();
  return '<div class="card" style="max-width:720px"><h3>' + ic('gear') + '대장 설정</h3><div class="note" style="margin-bottom:10px">' + esc(c.note) + '</div><table class="t"><tbody>' +
    '<tr><th style="width:160px">문서 종류</th><td>' + c.kinds.map(esc).join(', ') + ' <button class="btn sm" onclick="sdCfgList(\'kinds\',\'문서 종류\')">고치기</button></td></tr>' +
    '<tr><th>보관 위치</th><td>' + c.locs.map(esc).join(', ') + ' <button class="btn sm" onclick="sdCfgList(\'locs\',\'보관 위치\')">고치기</button></td></tr>' +
    '<tr><th>기본 반납 기한</th><td><select style="width:auto" onchange="sdCfgSet(\'days\',+this.value)">' + sel([[0, '당일 (퇴근 전)'], [1, '다음 날'], [3, '3일'], [7, '7일']].map(function (o) { return [String(o[0]), o[1]]; }), String(c.days)) + '</select></td></tr>' +
    '<tr><th>분기 점검 주기</th><td><select style="width:auto" onchange="sdCfgSet(\'auditMonths\',+this.value)">' + sel([['1', '매달'], ['3', '3개월'], ['6', '6개월']], String(c.auditMonths)) + '</select></td></tr>' +
    '</tbody></table><div class="sub" style="margin-top:10px">보안서약·보안교육 주기는 「기본 설정」의 보안 항목을 따릅니다. 대출할 때 서약 기한이 지났거나 「일반구역」 직원이면 알려 줍니다.</div></div>';
}
function sdCfgSet(k, v) { var c = sdCfg(); c[k] = v; S.cfg.secdoc = c; save(); chg('cfg', 'secdoc', '대외비 대장 설정 ' + k); toast('저장했습니다'); }
function sdCfgList(k, title) { var c = sdCfg(); cfgText(title, c[k].join('\n'), '한 줄에 하나씩', function (a) { if (!a.length) { toast('하나 이상 넣어 주세요'); return false; } c[k] = a; S.cfg.secdoc = c; save(); render(); }); }

/* ---------- 인쇄: 대장 · 표지(열람 기록부) · 점검표 ---------- */
function sdPrint() {
  var list = L('secdoc').filter(sdCanSee).filter(sdLive).sort(function (a, b) { return a.no < b.no ? -1 : 1; });
  var h = '<style>@page{size:A4 landscape;margin:10mm}</style><div class="bar noprint"><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄</button><span class="sub">보관 중인 문서만 (가로 인쇄)</span></div><div class="doc land" style="max-width:none">' +
    '<div style="display:flex;justify-content:space-between;align-items:flex-end"><h2 style="margin:0">대외비 문서 관리 대장</h2><div class="sub">' + esc(S.co.name || '') + ' · ' + today() + ' 기준 · ' + list.length + '건</div></div>' +
    '<table class="t" style="margin-top:10px;font-size:12px"><thead><tr><th>문서번호</th><th>접수일</th><th>제목</th><th>등급</th><th>종류</th><th>출처</th><th class="n">부수</th><th>보관 위치</th><th>관리 책임자</th><th>열람 권한</th><th>보존·반납 기한</th><th>상태</th></tr></thead><tbody>' +
    list.map(function (x) { var o = sdOpen(x)[0]; return '<tr><td>' + esc(x.no) + '</td><td>' + x.recv + '</td><td>' + esc(x.title) + '</td><td>' + esc(x.grade) + '</td><td>' + esc(x.kind) + '</td><td>' + sdSrc(x) + '</td><td class="n">' + (x.copies || 1) + '</td><td>' + esc(x.loc || '') + '</td><td>' + esc(staffName(x.owner)) + '</td><td>' + (x.lines || []).map(lineName).concat((x.people || []).map(staffName)).map(esc).join(', ') + '</td><td>' + (x.keep || '') + '</td><td>' + (x.lost ? '분실 확인' : o ? '대출 ' + esc(staffName(o.who)) : '보관') + '</td></tr>'; }).join('') +
    '</tbody></table><div style="display:flex;gap:30px;justify-content:flex-end;margin-top:18px"><div>보안 담당 ______________ (서명)</div><div>대표 ______________ (서명)</div></div></div>';
  chg('secdoc', 'print', '대장 인쇄');
  return { title: '대외비 문서 대장 인쇄', html: h, back: 'secdoc' };
}
function sdCover(id) {
  var x = byId('secdoc', id); if (!x || !sdCanSee(x)) return { title: '표지', html: empty('없음'), back: 'secdoc' };
  var rows = ''; for (var i = 0; i < 14; i++) rows += '<tr><td style="height:30px"></td><td></td><td></td><td></td><td></td></tr>';
  var h = '<div class="bar noprint"><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄</button><span class="sub">문서 맨 앞에 붙이는 표지와 종이 열람 기록부입니다</span></div><div class="doc">' +
    '<div style="border:3px solid #B42318;color:#B42318;text-align:center;font-size:34px;font-weight:800;letter-spacing:12px;padding:10px;margin-bottom:16px">' + esc(x.grade) + '</div>' +
    '<table class="t"><tbody><tr><th style="width:130px">문서번호</th><td><b style="font-size:18px">' + esc(x.no) + '</b></td></tr><tr><th>제목</th><td>' + esc(x.title) + '</td></tr><tr><th>출처</th><td>' + sdSrc(x) + (x.srcRef ? ' · ' + esc(x.srcRef) : '') + '</td></tr><tr><th>부수</th><td>' + num(x.copies || 1) + '부 중 ( &nbsp; )번</td></tr><tr><th>관리 책임자</th><td>' + esc(staffName(x.owner)) + '</td></tr><tr><th>보관 위치</th><td>' + esc(x.loc || '') + '</td></tr></tbody></table>' +
    '<div style="border:1px solid #333;padding:10px 14px;margin:14px 0;font-size:14px;line-height:1.8"><b>취급 주의</b><br>1. 허가 없이 복사·촬영·스캔·반출하지 않습니다.<br>2. 다 쓰면 바로 관리 책임자에게 반납합니다 (기본: 당일).<br>3. 잃어버리거나 다른 사람이 본 것 같으면 즉시 보안 담당자에게 알립니다.<br>4. 필요 없게 되면 관리 책임자가 입회자와 함께 파기합니다.</div>' +
    '<h3 style="margin:16px 0 6px">열람 기록부</h3><table class="t"><thead><tr><th style="width:110px">날짜·시각</th><th>이름</th><th>목적</th><th style="width:110px">반납 시각</th><th style="width:90px">확인(서명)</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  sdMov({ doc: id, kind: '표지 인쇄' });
  return { title: '표지 · 열람기록부 ' + esc(x.no), html: h, back: 'secdoc/d/' + id };
}
function sdAuditPrint(aid) {
  var a = byId('secaudit', aid); if (!a) return { title: '점검표', html: empty('없음'), back: 'secdoc/audit' };
  var all = a.ok.map(function (id) { return [id, '있음']; }).concat(a.miss.map(function (id) { return [id, '없음·부수 다름']; }));
  var h = '<div class="bar noprint"><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄</button></div><div class="doc"><h2 style="text-align:center">대외비 문서 분기 점검표</h2><div class="sub" style="text-align:center;margin-bottom:12px">' + esc(S.co.name || '') + ' · 점검일 ' + a.date + ' · 점검 ' + esc(userName(a.by)) + '</div>' +
    '<table class="t"><thead><tr><th>문서번호</th><th>제목</th><th>보관 위치</th><th>결과</th></tr></thead><tbody>' + all.map(function (p) { var x = byId('secdoc', p[0]) || {}; return '<tr><td>' + esc(x.no || '') + '</td><td>' + esc(x.title || '') + '</td><td>' + esc(x.loc || '') + '</td><td>' + (p[1] === '있음' ? '있음' : '<b style="color:#B42318">' + p[1] + '</b>') + '</td></tr>'; }).join('') + '</tbody></table>' +
    '<div style="margin-top:12px">확인 ' + a.ok.length + '건 · 없음 ' + a.miss.length + '건' + (a.note ? '<br>메모: ' + esc(a.note) : '') + '</div><div style="display:flex;gap:30px;justify-content:flex-end;margin-top:24px"><div>점검자 ______________ (서명)</div><div>보안 담당 ______________ (서명)</div></div></div>';
  return { title: '점검표 ' + a.date, html: h, back: 'secdoc/audit' };
}

/* ---------- 첫 화면 카드 · 작업지시 연결 ---------- */
function sdHomeCard() {
  if (!(S.co.opts && S.co.opts.sec) || !roleIn('adm fm ceo')) return '';
  var out = L('secmov').filter(function (m) { return m.kind === '대출' && !m.backAt && byId('secdoc', m.doc); }), late = out.filter(sdLate), lost = L('secdoc').filter(function (x) { return x.lost && sdLive(x); }), dd = dayDiff(today(), sdNextAudit());
  var li = function (m) { var x = byId('secdoc', m.doc); return '<div class="li" style="cursor:pointer" onclick="go(\'secdoc/d/' + x.id + '\')"><div class="x"><b>' + esc(x.no) + ' · ' + esc(staffName(m.who)) + '</b><span class="sub">' + esc(x.title) + ' · ' + (m.due || '') + '까지</span></div>' + (sdLate(m) ? '<span class="tag bad">지남</span>' : m.due === today() ? '<span class="tag warn">오늘</span>' : '') + '</div>'; };
  return '<div class="card"><h3>' + ic('lock') + '대외비 문서<a class="r" style="cursor:pointer" onclick="go(\'secdoc\')">대장 →</a></h3>' +
    '<div class="sub" style="margin-bottom:6px">대출 중 ' + out.length + '건' + (late.length ? ' · <b style="color:#B42318">기한 지남 ' + late.length + '건</b>' : '') + (lost.length ? ' · <b style="color:#B42318">분실 확인 ' + lost.length + '건</b>' : '') + ' · 분기 점검 ' + (dd <= 0 ? '<b style="color:#B42318">할 때 됨</b>' : 'D-' + dd) + '</div>' +
    (out.length ? out.sort(function (a, b) { return (a.due || '') < (b.due || '') ? -1 : 1; }).slice(0, 4).map(li).join('') : '<div class="sub">모두 제자리에 있습니다.</div>') + '</div>';
}
WO_HOOKS.push(function (w) {
  if (roleIn('wk')) return '';
  var ds = L('secdoc').filter(function (x) { return (x.wos || []).indexOf(w.id) >= 0 && sdLive(x) && sdCanSee(x); });
  if (!ds.length) return '';
  return '<div class="card"><h3>' + ic('lock') + '대외비 문서<a class="r" style="cursor:pointer" onclick="go(\'secdoc\')">대장 →</a></h3>' + ds.map(function (x) {
    var o = sdOpen(x)[0];
    return '<div class="li"><div class="x"><b><a style="cursor:pointer" onclick="go(\'secdoc/d/' + x.id + '\')">' + esc(x.no) + '</a> ' + esc(x.title) + '</b><span class="sub">' + esc(x.loc || '') + (o ? ' · ' + esc(staffName(o.who)) + ' 대출 중 (' + (o.due || '') + '까지)' : '') + '</span></div>' + sdTag(x) + (!o && !x.lost ? '<button class="btn sm noprint" onclick="sdLoan(\'' + x.id + '\',\'' + w.id + '\')">대출</button>' : '') + '</div>';
  }).join('') + '</div>';
});
