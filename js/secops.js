// 팩토리ONE © 2026 이상호 — 보안 운영 (2026-12-12)
// ① 접속 기록(acclog: 로그인·로그아웃·실패, 고치지 않음) ② 자료 반출입 신청·승인·회수 대장(secout)
// ③ 보안 점검 보고서(한 달·분기, 인쇄·CSV) ④ 사내 AI 화면(연결 시험·자료 묻기·요청 기록)
// 판정·문구는 참고용 — 회사 보안 규정·고객사 보안 조항에 맞게 확인

/* ---------- ① 접속 기록 ---------- */
function accLog(kind, uid0, note) {
  try { R('acclog').push({ id: uid('al'), kind: kind, by: uid0 || '', note: note || '', at: nowIso() }); save(); } catch (e) { }
}
function accRows(from, to) { return L('acclog').filter(function (x) { var d = x.at.slice(0, 10); return d >= from && d <= to; }); }
function accNight(x) { var h = +x.at.slice(11, 13); return h >= 22 || h < 6; }
function accView() {
  var rs = L('acclog').slice().reverse();
  var h = '<div class="bar"><span class="sub">로그인·로그아웃·로그인 실패가 남습니다 (고치거나 지울 수 없음). 밤 10시~아침 6시 접속은 노란 표시.</span><span class="sp"></span><button class="btn" onclick="accCsv()">' + ic('down') + 'CSV</button></div>' +
    '<div class="card"><div class="tw"><table class="t"><thead><tr><th>시각</th><th>누가</th><th>구분</th><th>내용</th></tr></thead><tbody>' +
    (rs.length ? rs.slice(0, 500).map(function (x) {
      return '<tr><td class="sub">' + x.at.slice(0, 16).replace('T', ' ') + (accNight(x) ? ' <span class="tag warn">야간</span>' : '') + '</td><td>' + esc(x.by ? userName(x.by) : '') + '</td><td><span class="tag' + (x.kind === '로그인 실패' ? ' bad' : '') + '">' + esc(x.kind) + '</span></td><td class="sub">' + esc(x.note) + '</td></tr>';
    }).join('') : '<tr><td colspan="4">' + empty('기록 없음') + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}
function accCsv() { var rows = [['시각', '누가', '구분', '내용']]; L('acclog').forEach(function (x) { rows.push([x.at.replace('T', ' '), x.by ? userName(x.by) : '', x.kind, x.note]); }); csvDown('접속기록_' + today(), rows); }

/* ---------- ② 자료 반출입 ---------- */
var SO_MEDIA = ['USB 메모리', '출력물(종이)', '사외 메일·전송', 'CD·DVD', '노트북·태블릿', '외장 하드', '기타'];
var SO_GRADE = [['2', '대외비 (2등급)'], ['3', '사내 한정 (3등급)'], ['4', '일반 (4등급)']];
var SO_ST = { req: ['warn', '승인 대기'], ok: ['', '승인됨 (반출 전)'], no: ['bad', '반려'], out: ['warn', '반출 중'], back: ['ok', '회수·파기 확인'], done: ['ok', '반출 끝 (회수 없음)'] };
function soMgr(u) { u = u || ME; var c = S.cfg.secRoles || {}; return roleIn('adm ceo', u) || (!!u && !!u.staff && u.staff === c.sec); }
function soCanApprove(x) { return soMgr() && x.by !== ME.id; }
function soNeedBack(x) { return /USB|CD|노트북|외장|출력물/.test(x.media); }
function soLate(x) { return x.status === 'out' && x.ret && x.ret < today(); }
function sxList() { return L('secout').sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }
function soMine() { return soMgr() ? sxList() : sxList().filter(function (x) { return x.by === ME.id; }); }
function soHist(x, act, note) { x.hist = x.hist || []; x.hist.push({ at: nowIso(), by: ME.id, act: act, note: note || '' }); }
function soTodo() {
  if (!ME || !soMgr()) return [];
  var t = [], w = L('secout').filter(function (x) { return x.status === 'req'; }), late = L('secout').filter(soLate);
  if (w.length) t.push(['warn', '자료 반출 승인 대기 ' + w.length + '건', w.slice(0, 3).map(function (x) { return x.name; }).join(', '), 'secout']);
  if (late.length) t.push(['bad', '반출 자료 회수 기한 지남 ' + late.length + '건', late.slice(0, 3).map(function (x) { return x.name + '(' + x.media + ')'; }).join(', '), 'secout']);
  return t;
}
V.secout = function (arg) {
  var a = (arg || '').split('/');
  if (a[0] === 'p') return soPrint();
  var f = a[0] || 'all', rs = soMine();
  var cnt = function (k) { return rs.filter(function (x) { return x.status === k; }).length; };
  var tb = function (k, lb) { return '<a class="' + (f === k ? 'on' : '') + '" onclick="go(\'secout/' + k + '\')">' + lb + '</a>'; };
  var h = '<div class="tabs">' + tb('all', '전체') + tb('req', '승인 대기' + (cnt('req') ? ' (' + cnt('req') + ')' : '')) + tb('out', '반출 중' + (cnt('out') ? ' (' + cnt('out') + ')' : '')) + '</div>';
  h += '<div class="note">회사 자료를 USB·출력물·사외 메일 등으로 밖에 낼 때는 먼저 신청하고, 보안담당관(또는 관리자·대표)이 승인한 뒤 내보냅니다. 회수할 매체는 돌려받으면 「회수·파기 확인」을 누릅니다. 기록은 지울 수 없습니다.' + (secMode() ? ' 휴대폰은 사내망에 연결하지 않으므로 반출 매체로 쓰지 않습니다.' : '') + '</div>';
  h += '<div class="bar"><button class="btn pri" onclick="soNew()">' + ic('plus') + '반출 신청</button><span class="sp"></span>' + (soMgr() ? '<button class="btn" onclick="go(\'secout/p\')">' + ic('print') + '반출입 대장 인쇄</button><button class="btn" onclick="sxCsv()">' + ic('down') + 'CSV</button>' : '') + '</div>';
  var show = f === 'all' ? rs : rs.filter(function (x) { return x.status === f; });
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>번호</th><th>신청일</th><th>신청자</th><th>자료</th><th>등급</th><th>매체·받는 곳</th><th>회수 기한</th><th>상태</th><th></th></tr></thead><tbody>' +
    (show.length ? show.map(soRow).join('') : '<tr><td colspan="9">' + empty('기록 없음') + '</td></tr>') + '</tbody></table></div></div>';
  return { title: '자료 반출입', html: h };
};
function soRow(x) {
  var s = SO_ST[x.status] || ['', x.status], btn = '';
  if (x.status === 'req' && soCanApprove(x)) btn = '<button class="btn sm pri" onclick="soAct(\'' + x.id + '\',\'ok\')">승인</button> <button class="btn sm" onclick="soAct(\'' + x.id + '\',\'no\')">반려</button>';
  else if (x.status === 'req' && x.by === ME.id) btn = '<span class="sub">' + (soMgr() ? '본인 신청은 다른 담당자가 승인' : '승인 기다리는 중') + '</span>';
  if (x.status === 'ok' && (x.by === ME.id || soMgr())) btn = '<button class="btn sm pri" onclick="soAct(\'' + x.id + '\',\'out\')">반출함</button>';
  if (x.status === 'out' && soMgr()) btn = '<button class="btn sm pri" onclick="soAct(\'' + x.id + '\',\'back\')">회수·파기 확인</button>';
  return '<tr><td>' + esc(x.no) + '</td><td>' + x.at.slice(0, 10) + '</td><td>' + esc(userName(x.by)) + '</td><td><b>' + esc(x.name) + '</b>' + (x.purpose ? '<div class="sub">' + esc(x.purpose) + '</div>' : '') + '</td><td>' + soGradeTag(x.lv) + '</td><td>' + esc(x.media) + '<div class="sub">' + esc(x.dest || '') + '</div></td><td>' + (x.ret ? x.ret + (soLate(x) ? ' <span class="tag bad">지남</span>' : '') : '<span class="sub">회수 없음</span>') + '</td><td><span class="tag ' + s[0] + '">' + s[1] + '</span>' + soLastNote(x) + '</td><td style="white-space:nowrap">' + btn + '</td></tr>';
}
function soLastNote(x) { var h = (x.hist || []).slice(-1)[0]; return h && h.note ? '<div class="sub">' + esc(h.note) + '</div>' : ''; }
function soGradeTag(lv) { return '<span class="tag' + (lv === '2' ? ' bad' : lv === '3' ? ' warn' : '') + '">' + ({ '2': '대외비', '3': '사내 한정', '4': '일반' }[lv] || '') + '</span>'; }
function soNew() {
  modal('<h3>' + ic('plus') + '자료 반출 신청</h3><div class="fl" style="grid-template-columns:1fr 1fr">' +
    fld('자료 이름', inp('soN', '', { ph: '예) 3월 검사성적서 묶음' }), { req: 1, cls: 'w2' }) +
    fld('보안 등급', '<select id="soL">' + sel(SO_GRADE, '3') + '</select>', { req: 1 }) +
    fld('반출 매체', '<select id="soM">' + sel(SO_MEDIA.map(function (m) { return [m, m]; }), 'USB 메모리') + '</select>', { req: 1 }) +
    fld('받는 곳 (회사·사람)', inp('soD', '', { ph: '예) 고객사 품질팀' }), { req: 1 }) +
    fld('회수 기한', inp('soR', addDays(today(), 3), { type: 'date' }), { hint: '돌려받을 매체(USB·출력물 등)만. 사외 메일은 비워 둡니다' }) +
    fld('목적', inp('soP', '', { ph: '예) 납품 서류 제출' }), { req: 1, cls: 'w2' }) +
    '</div><div class="note w">대외비(2등급) 자료는 고객사 승인 문서가 있어야 반출할 수 있습니다. 고객사 보안 조항을 먼저 확인하세요.</div>' +
    '<div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="sxSave()">' + ic('check') + '신청</button></div>');
}
function sxSave() {
  var n = val('soN').trim(), d = val('soD').trim(), p = val('soP').trim(), m = val('soM');
  if (!n || !d || !p) { toast('자료 이름·받는 곳·목적을 넣어 주세요'); return; }
  if (/메일|전송/.test(m) && val('soL') === '2' && !confirm('대외비 자료를 사외 메일로 보내는 것은 보통 금지입니다. 고객사 승인이 있을 때만 신청하세요. 계속할까요?')) return;
  var ym = today().slice(2, 7).replace('-', ''), k = L('secout').filter(function (x) { return x.no && x.no.indexOf('OUT-' + ym) === 0; }).length + 1;
  var x = { id: uid('so'), no: 'OUT-' + ym + '-' + String(k).padStart(3, '0'), at: nowIso(), by: ME.id, name: n, lv: val('soL'), media: m, dest: d, purpose: p, ret: soNeedBack({ media: m }) ? val('soR') : '', status: 'req', hist: [] };
  soHist(x, '신청'); put('secout', x); chg('secout', x.id, '자료 반출 신청 ' + x.no, n); save(); closeModal(); toast('신청했습니다 · 승인 뒤 반출하세요'); render();
}
function soAct(id, st) {
  var x = byId('secout', id); if (!x) return;
  var note = '';
  if (st === 'ok' || st === 'no') { if (!soCanApprove(x)) { toast('본인 신청은 다른 담당자가 승인합니다'); return; } note = prompt(st === 'ok' ? '승인 메모 (없으면 비워 두세요)' : '반려 이유', '') ; if (note === null) return; if (st === 'no' && !note.trim()) { toast('반려 이유를 넣어 주세요'); return; } }
  if (st === 'out') { if (!confirm(x.name + ' — 지금 반출합니까?')) return; if (!x.ret) st = 'done'; }
  if (st === 'back') { note = prompt('회수 확인 내용 (예: USB 회수·자료 삭제 확인 / 출력물 파쇄)', soNeedBack(x) ? '회수·삭제 확인' : ''); if (note === null) return; }
  x.status = st; soHist(x, SO_ST[st][1], note.trim ? note.trim() : note); put('secout', x);
  chg('secout', x.id, '자료 반출 ' + SO_ST[st][1] + ' ' + x.no, note); save(); toast(SO_ST[st][1]); render();
}
function sxCsv() {
  var rows = [['번호', '신청 시각', '신청자', '자료', '등급', '매체', '받는 곳', '목적', '회수 기한', '상태', '처리 기록']];
  sxList().forEach(function (x) { rows.push([x.no, x.at.replace('T', ' ').slice(0, 16), userName(x.by), x.name, ({ '2': '대외비', '3': '사내 한정', '4': '일반' })[x.lv], x.media, x.dest, x.purpose, x.ret, SO_ST[x.status][1], (x.hist || []).map(function (h) { return h.at.slice(0, 16).replace('T', ' ') + ' ' + userName(h.by) + ' ' + h.act + (h.note ? '(' + h.note + ')' : ''); }).join(' / ')]); });
  csvDown('자료반출입대장_' + today(), rows);
}
function soPrint() {
  var rs = sxList().slice().reverse();
  var h = '<div class="bar noprint"><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄</button></div><div class="doc land"><h2 style="text-align:center">자료 반출입 관리 대장</h2><div class="sub" style="text-align:center;margin-bottom:10px">' + esc(S.co.name || '') + ' · 출력 ' + today() + '</div>' +
    '<table class="t"><thead><tr><th>번호</th><th>신청일</th><th>신청자</th><th>자료·목적</th><th>등급</th><th>매체·받는 곳</th><th>승인자</th><th>반출일</th><th>회수·파기</th></tr></thead><tbody>' +
    (rs.length ? rs.map(function (x) {
      var hs = x.hist || [], f = function (a) { return hs.filter(function (h) { return h.act === a; }).slice(-1)[0]; }, ap = f('승인됨 (반출 전)') || f('반려'), ou = f('반출 중') || f('반출 끝 (회수 없음)'), bk = f('회수·파기 확인');
      return '<tr><td>' + esc(x.no) + '</td><td>' + x.at.slice(0, 10) + '</td><td>' + esc(userName(x.by)) + '</td><td>' + esc(x.name) + '<div class="sub">' + esc(x.purpose) + '</div></td><td>' + ({ '2': '대외비', '3': '사내 한정', '4': '일반' })[x.lv] + '</td><td>' + esc(x.media) + '<div class="sub">' + esc(x.dest) + '</div></td><td>' + (ap ? esc(userName(ap.by)) + (x.status === 'no' ? ' (반려)' : '') : '') + '</td><td>' + (ou ? ou.at.slice(0, 10) : '') + '</td><td>' + (bk ? bk.at.slice(0, 10) + ' ' + esc(bk.note || '') : x.ret ? '기한 ' + x.ret : '해당 없음') + '</td></tr>';
    }).join('') : '<tr><td colspan="9">' + empty('기록 없음') + '</td></tr>') + '</tbody></table>' +
    '<div style="display:flex;gap:30px;justify-content:flex-end;margin-top:24px"><div>보안담당관 _____________ (서명)</div><div>대표 _____________ (서명)</div></div></div>';
  return { title: '자료 반출입 대장 인쇄', html: h, back: 'secout' };
}

/* ---------- ③ 보안 점검 보고서 ---------- */
function srPeriod(p) {   // 'YYYY-MM' 또는 'YYYY-Q1'
  if (/Q\d$/.test(p)) { var y = p.slice(0, 4), q = +p.slice(-1), m1 = (q - 1) * 3 + 1, m3 = m1 + 2; return { from: y + '-' + p2(m1) + '-01', to: y + '-' + p2(m3) + '-' + p2(new Date(+y, m3, 0).getDate()), label: y + '년 ' + q + '분기' }; }
  var yy = +p.slice(0, 4), mm = +p.slice(5, 7); return { from: p + '-01', to: p + '-' + p2(new Date(yy, mm, 0).getDate()), label: yy + '년 ' + mm + '월' };
}
function srOpts() {
  var o = [], d = new Date(); for (var i = 0; i < 12; i++) { var x = new Date(d.getFullYear(), d.getMonth() - i, 1), ym = x.getFullYear() + '-' + p2(x.getMonth() + 1); o.push([ym, x.getFullYear() + '년 ' + (x.getMonth() + 1) + '월']); if (x.getMonth() % 3 === 2 || i === 0) { var q = Math.floor(x.getMonth() / 3) + 1; o.push([x.getFullYear() + '-Q' + q, x.getFullYear() + '년 ' + q + '분기']); } }
  var seen = {}; return o.filter(function (a) { if (seen[a[0]]) return false; seen[a[0]] = 1; return true; });
}
function srData(P) {
  var inP = function (at) { var d = String(at || '').slice(0, 10); return d >= P.from && d <= P.to; };
  var users = L('_user'), act = users.filter(function (u) { return !u.off; });
  var acc = accRows(P.from, P.to), ok = acc.filter(function (x) { return x.kind === '로그인'; }), bad = acc.filter(function (x) { return x.kind === '로그인 실패'; });
  var cg = L('chg').filter(function (c) { return inP(c.at); });
  var ai = cg.filter(function (c) { return c.coll === 'ai'; });
  var pil = L('pilog').filter(function (x) { return inP(x.at); });
  var mv = L('secmov').filter(function (m) { return inP(m.at); });
  var outNow = L('secmov').filter(function (m) { return m.kind === '대출' && !m.backAt; });
  var so = L('secout').filter(function (x) { return inP(x.at); }), soLateN = L('secout').filter(soLate);
  var au = L('secaudit').filter(function (a) { return inP(a.date); });
  var bd = typeof bakDays === 'function' ? bakDays() : 999;
  var c = S.cfg.secRoles || {};
  var chk = [];
  var add = function (good, item, txt) { chk.push([good, item, txt]); };
  add(!!(c.sys && c.sec && c.sys !== c.sec), '시스템 관리자·보안담당관 분리', c.sys && c.sec ? (c.sys === c.sec ? '같은 사람 — 나눠야 함' : staffName(c.sys) + ' / ' + staffName(c.sec)) : '아직 정하지 않음 (설정 → 계정)');
  var mp = act.filter(function (u) { return u.mustPin; });
  add(!mp.length, '처음 비밀번호 바꿈', mp.length ? mp.length + '명이 처음 비밀번호 그대로' : '모두 바꿈');
  var gone = act.filter(function (u) { var s = u.staff && staffOf(u.staff); return s && s.status === 'off'; });
  add(!gone.length, '퇴사자 계정 정리', gone.length ? '퇴사자 ' + gone.length + '명 계정이 켜져 있음' : '이상 없음');
  add(bad.length < 10, '로그인 실패', bad.length + '회' + (bad.length >= 10 ? ' — 많음, 원인 확인' : ''));
  var nt = ok.filter(accNight); add(true, '야간 접속(밤 10시~아침 6시)', nt.length + '회' + (nt.length ? ' — 근무 기록과 대조' : ''));
  add(!outNow.length, '대외비 문서 미반납', outNow.length ? outNow.length + '건 대출 중' : '없음');
  add(!soLateN.length, '반출 자료 회수', soLateN.length ? '회수 기한 지남 ' + soLateN.length + '건' : '이상 없음');
  add(L('secout').filter(function (x) { return x.status === 'req'; }).length === 0, '반출 승인 대기', L('secout').filter(function (x) { return x.status === 'req'; }).length + '건');
  add(bd <= (secMode() ? 1 : 7), '자료 백업', bd >= 999 ? '한 번도 안 함' : '마지막 백업 ' + bd + '일 전');
  var nx = typeof sdNextAudit === 'function' ? sdNextAudit() : '';
  add(!nx || nx >= today(), '대외비 분기 점검', au.length ? '이 기간 ' + au.length + '회 점검' : nx ? '다음 점검 ' + nx : '기록 없음');
  return { P: P, users: users, act: act, acc: acc, ok: ok, bad: bad, cg: cg, ai: ai, pil: pil, mv: mv, outNow: outNow, so: so, au: au, bd: bd, chk: chk, roles: c };
}
V.secrep = function (arg) {
  if (!soMgr()) return { title: '보안 점검 보고서', html: empty('관리자·대표·보안담당관만 볼 수 있습니다') };
  var p = arg || today().slice(0, 7), D = srData(srPeriod(p)), P = D.P;
  var bar = '<div class="bar noprint"><select style="width:auto" onchange="go(\'secrep/\'+this.value)">' + sel(srOpts(), p) + '</select><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄</button><button class="btn" onclick="srCsv(\'' + p + '\')">' + ic('down') + 'CSV</button><button class="btn" onclick="srZip(\'' + p + '\')">' + ic('down') + '감사 묶음(zip)</button><button class="btn" onclick="lockEdit()">' + ic('lock') + '자동 잠금 ' + (lockMin() ? lockMin() + '분' : '끔') + '</button><span class="sub">기간을 고르면 기록에서 자동으로 채웁니다 · 판정은 참고용</span></div>';
  var tr = function (a) { return '<tr>' + a.map(function (v) { return '<td>' + v + '</td>'; }).join('') + '</tr>'; };
  var bad = D.chk.filter(function (c) { return !c[0]; }).length;
  var h = '<div class="doc"><h2 style="text-align:center;margin-bottom:4px">정보보안 점검 보고서</h2><div class="sub" style="text-align:center;margin-bottom:14px">' + esc(S.co.name || '') + ' · 점검 기간 ' + P.from + ' ~ ' + P.to + ' (' + P.label + ') · 작성 ' + today() + ' ' + esc(ME.name) + '</div>';
  h += '<h3>1. 점검 결과 요약</h3><table class="t"><thead><tr><th style="width:34%">항목</th><th style="width:14%">판정</th><th>내용</th></tr></thead><tbody>' +
    D.chk.map(function (c) { return tr([esc(c[1]), c[0] ? '<span class="tag ok">이상 없음</span>' : '<span class="tag bad">확인 필요</span>', esc(c[2])]); }).join('') + '</tbody></table>' +
    '<div class="sub" style="margin:6px 0 14px">확인 필요 ' + bad + '건 · 운영 방식 ' + (secMode() ? '보안 회사(사내망)' : '일반 회사') + (typeof NAS !== 'undefined' && NAS.on ? ' · NAS 저장' : ' · 이 PC 저장') + '</div>';
  var rn = { ceo: '대표', fm: '공장장', adm: '관리자', lead: '반장', wk: '작업자' };
  var lastIn = {}; L('acclog').forEach(function (x) { if (x.kind === '로그인') lastIn[x.by] = x.at; });
  h += '<h3>2. 계정·권한 현황</h3><table class="t"><thead><tr><th>이름</th><th>역할</th><th>맡은 일</th><th>상태</th><th>비밀번호</th><th>마지막 접속</th></tr></thead><tbody>' +
    D.users.map(function (u) { return tr([esc(u.name), rn[u.role] || esc(u.role), esc((secRoleName(u) || '').replace(/^ · /, '')), u.off ? '<span class="tag">꺼짐</span>' : '사용', u.mustPin ? '<span class="tag warn">처음 비밀번호</span>' : '바꿈', lastIn[u.id] ? lastIn[u.id].slice(0, 16).replace('T', ' ') : '<span class="sub">없음</span>']); }).join('') + '</tbody></table>';
  var byU = {}; D.acc.forEach(function (x) { var k = x.by || '(사번 틀림)'; byU[k] = byU[k] || [0, 0, 0]; if (x.kind === '로그인') { byU[k][0]++; if (accNight(x)) byU[k][2]++; } if (x.kind === '로그인 실패') byU[k][1]++; });
  h += '<h3>3. 접속 기록</h3><div class="sub">로그인 ' + D.ok.length + '회 · 실패 ' + D.bad.length + '회</div><table class="t"><thead><tr><th>사용자</th><th>로그인</th><th>실패</th><th>야간 접속</th></tr></thead><tbody>' +
    (Object.keys(byU).length ? Object.keys(byU).map(function (k) { var v = byU[k]; return tr([esc(k.charAt(0) === '(' ? k : userName(k)), v[0], v[1] ? '<b style="color:#b91c1c">' + v[1] + '</b>' : 0, v[2] || 0]); }).join('') : tr(['<span class="sub">이 기간 기록 없음</span>', '', '', ''])) + '</tbody></table>';
  var names = { att: '출퇴근', prod: '작업일보', wo: '작업지시', staff: '직원', _user: '계정', item: '품목', po: '발주', cfg: '설정', count: '재고 실사', notice: '공지', import: '자료 넣기', data: '자료', ai: '사내 AI 요청', secout: '자료 반출', secdoc: '대외비 문서', secaudit: '대외비 점검' };
  var byC = {}; D.cg.forEach(function (c) { byC[c.coll] = (byC[c.coll] || 0) + 1; });
  h += '<h3>4. 자료 고침·지움·열람</h3><table class="t"><thead><tr><th>종류</th><th>건수</th></tr></thead><tbody>' +
    Object.keys(byC).sort(function (a, b) { return byC[b] - byC[a]; }).map(function (k) { return tr([esc(names[k] || k), byC[k]]); }).join('') +
    tr(['개인정보 금고 열람', D.pil.length]) + '</tbody></table>';
  h += '<h3>5. 대외비 문서 대출·사본·파기</h3><table class="t"><thead><tr><th>시각</th><th>구분</th><th>문서</th><th>사람</th><th>처리자</th></tr></thead><tbody>' +
    (D.mv.length ? D.mv.slice(0, 60).map(function (m) { var x = byId('secdoc', m.doc) || {}; return tr([m.at.slice(0, 16).replace('T', ' '), esc(m.kind), esc((x.no || '') + ' ' + (x.title || '')), esc(m.who ? staffName(m.who) : ''), esc(userName(m.by))]); }).join('') : tr(['<span class="sub">이 기간 기록 없음</span>', '', '', '', ''])) + '</tbody></table>' +
    '<div class="sub">지금 대출 중 ' + D.outNow.length + '건 · 이 기간 분기 점검 ' + D.au.length + '회</div>';
  h += '<h3>6. 자료 반출입</h3><table class="t"><thead><tr><th>번호</th><th>자료</th><th>등급</th><th>매체</th><th>신청자</th><th>상태</th></tr></thead><tbody>' +
    (D.so.length ? D.so.map(function (x) { return tr([esc(x.no), esc(x.name), soGradeTag(x.lv), esc(x.media), esc(userName(x.by)), SO_ST[x.status][1] + (soLate(x) ? ' <span class="tag bad">기한 지남</span>' : '')]); }).join('') : tr(['<span class="sub">이 기간 기록 없음</span>', '', '', '', '', ''])) + '</tbody></table>';
  h += '<h3>7. 백업·사내 AI</h3><table class="t"><tbody>' + tr(['마지막 백업', D.bd >= 999 ? '없음' : D.bd + '일 전']) + tr(['사내 AI', aiOn() ? esc(aiCfg().url) + ' · 이 기간 요청 ' + D.ai.length + '건 (2등급 자료는 AI에 쓰지 않음)' : '쓰지 않음']) + '</tbody></table>';
  h += '<h3>8. 점검 의견·조치</h3><div style="border:1px solid #999;min-height:110px;padding:8px" class="sub">' + (bad ? D.chk.filter(function (c) { return !c[0]; }).map(function (c) { return '· ' + esc(c[1]) + ': ' + esc(c[2]) + ' → 조치: '; }).join('<br>') : '') + '</div>' +
    '<div style="display:flex;gap:30px;justify-content:flex-end;margin-top:24px"><div>작성 _____________ (서명)</div><div>보안담당관 _____________ (서명)</div><div>대표 _____________ (서명)</div></div></div>';
  return { title: '보안 점검 보고서', html: bar + h };
};
function srCsv(p) {
  var D = srData(srPeriod(p)), rows = [['구분', '항목', '판정', '내용']];
  D.chk.forEach(function (c) { rows.push(['요약', c[1], c[0] ? '이상 없음' : '확인 필요', c[2]]); });
  D.acc.forEach(function (x) { rows.push(['접속', x.at.replace('T', ' ').slice(0, 16), x.kind, (x.by ? userName(x.by) : '') + ' ' + x.note]); });
  D.so.forEach(function (x) { rows.push(['반출', x.no, SO_ST[x.status][1], x.name + ' / ' + x.media]); });
  csvDown('보안점검_' + D.P.label.replace(/\s/g, ''), rows);
}

/* ---------- ④ 사내 AI ---------- */
function aiCtx(keys) {   // 숫자 요약만 (이름·주민번호·대외비 원문 없음)
  var t = today(), m = t.slice(0, 7), out = [];
  if (keys.indexOf('prod') >= 0) {
    var pr = L('prod').filter(function (x) { return x.date.slice(0, 7) === m; }), g = 0, b = 0, byS = {};
    pr.forEach(function (x) { g += x.good || 0; b += x.bad || 0; var k = x.stepName || '기타'; byS[k] = byS[k] || [0, 0]; byS[k][0] += x.good || 0; byS[k][1] += x.bad || 0; });
    out.push('[이번 달 생산] 양품 ' + g + '개, 불량 ' + b + '개' + (g + b ? ' (불량률 ' + (b * 100 / (g + b)).toFixed(1) + '%)' : '') + '. 공정별: ' + Object.keys(byS).map(function (k) { return k + ' 양품 ' + byS[k][0] + '/불량 ' + byS[k][1]; }).join(', '));
  }
  if (keys.indexOf('qc') >= 0) {
    var nc = L('ncr').filter(function (x) { return x.date >= addDays(t, -90); }), byT = {};
    nc.forEach(function (x) { var k = (x.code || '') + ' ' + (x.type || ''); byT[k] = (byT[k] || 0) + (x.qty || 1); });
    out.push('[최근 90일 부적합(NCR)] ' + nc.length + '건. 품번·유형별 수량: ' + Object.keys(byT).sort(function (a, b) { return byT[b] - byT[a]; }).slice(0, 15).map(function (k) { return k + ' ' + byT[k]; }).join(', '));
  }
  if (keys.indexOf('stock') >= 0 && typeof stockLow === 'function') {
    var lo = stockLow(); out.push('[안전재고 미달] ' + lo.length + '품목: ' + lo.slice(0, 20).map(function (i) { return (i.code || '') + ' ' + i.name + ' 현재 ' + stockOf(i.id) + '/안전 ' + (i.safe || 0); }).join(', '));
  }
  if (keys.indexOf('eq') >= 0) {
    var ef = L('eqfail').filter(function (x) { return x.at.slice(0, 10) >= addDays(t, -90); });
    out.push('[최근 90일 설비 고장] ' + ef.length + '건: ' + ef.slice(0, 20).map(function (x) { var e = byId('equip', x.eq) || {}; return (e.name || '') + ' ' + x.symptom + (x.status === 'done' ? '(수리 끝)' : '(진행 중)'); }).join(', '));
  }
  if (keys.indexOf('todo') >= 0) out.push('[오늘 챙길 일] ' + (HOME_TODO || []).map(function (x) { return x[1]; }).join(', '));
  return out.join('\n');
}
V.ai = function () {
  var c = aiCfg(), on = aiOn();
  var h = '<div class="note">사내 AI는 회사 안 서버(NAS 옆 AI 서버·Ollama)에만 연결합니다. 인터넷 AI는 쓰지 않습니다. AI 답변은 초안이므로 담당자가 확인한 뒤 씁니다. 대외비(2등급) 원문과 개인정보는 AI에 보내지 않고, 아래 자료는 숫자 요약만 보냅니다.</div>';
  h += '<div class="card"><h3>' + ic('gear') + '연결 상태</h3><table class="t"><tbody><tr><td class="sub" style="width:140px">AI 서버 주소</td><td>' + (on ? esc(c.url) : '<span class="tag warn">아직 없음</span> — 설정 → 사내망·AI에서 넣습니다 (도입 2단계)') + '</td></tr><tr><td class="sub">모델</td><td>' + esc(c.model || 'qwen2.5:7b') + '</td></tr><tr><td class="sub">상태</td><td id="aiPing">' + (on ? '확인 전' : '-') + '</td></tr></tbody></table>' +
    '<div class="row" style="margin-top:10px">' + (on ? '<button class="btn" onclick="aiPing()">' + ic('check') + '연결 시험</button>' : '') + '<button class="btn" onclick="go(\'setup/net\')">' + ic('gear') + '설정으로</button></div></div>';
  var ck = function (k, lb, d) { return '<label class="ck" style="margin-right:14px"><input type="checkbox" class="aiK" value="' + k + '"' + (d ? ' checked' : '') + '> ' + lb + '</label>'; };
  h += '<div class="card"><h3>' + ic('star') + '회사 자료로 묻기</h3>' +
    '<div style="margin-bottom:8px">' + ck('prod', '이번 달 생산', 1) + ck('qc', '부적합(불량)', 1) + ck('stock', '재고 부족', 0) + ck('eq', '설비 고장', 0) + ck('todo', '오늘 챙길 일', 0) + '</div>' +
    '<textarea id="aiQ" rows="3" style="width:100%" placeholder="예) 이번 달 불량이 많은 공정과 원인 후보를 정리해 줘 / 이번 주 주간 보고 초안을 써 줘"></textarea>' +
    '<div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn sm" onclick="aiEx(0)">불량 원인 정리</button><button class="btn sm" onclick="aiEx(1)">주간 보고 초안</button><button class="btn sm" onclick="aiEx(2)">발주 우선순위</button><span class="sp"></span><button class="btn" onclick="aiPreview()">' + ic('search') + '보낼 자료 미리보기</button><button class="btn pri" onclick="aiQAsk()"' + (on ? '' : ' disabled title="AI 서버 주소를 먼저 넣으세요"') + '>' + ic('star') + '묻기</button></div>' +
    '<pre id="aiAns" style="white-space:pre-wrap;font:inherit;background:#F6F7F8;padding:10px;min-height:60px;margin-top:10px;display:none"></pre></div>';
  var rs = L('chg').filter(function (x) { return x.coll === 'ai'; }).reverse().slice(0, 50);
  h += '<div class="card"><h3>' + ic('log') + 'AI 요청 기록 <span class="sub" style="font-weight:500">누가·언제·몇 자 보냈는지 (내용은 남기지 않음)</span></h3><div class="tw"><table class="t"><thead><tr><th>시각</th><th>누가</th><th>요청</th><th>내용</th></tr></thead><tbody>' +
    (rs.length ? rs.map(function (x) { return '<tr><td class="sub">' + x.at.slice(0, 16).replace('T', ' ') + '</td><td>' + esc(userName(x.by)) + '</td><td>' + esc(x.what) + '</td><td class="sub">' + esc(x.why) + '</td></tr>'; }).join('') : '<tr><td colspan="4">' + empty('기록 없음') + '</td></tr>') + '</tbody></table></div></div>';
  return { title: '사내 AI', html: h };
};
var AI_EX = ['이번 달 불량이 많은 공정·품번과 원인 후보, 조치 제안을 표로 정리해 줘.', '아래 자료로 이번 주 공장 주간 보고 초안을 써 줘 (생산·품질·설비·할 일 순서).', '재고 부족 품목을 발주 우선순위로 정리해 줘 (이유 한 줄씩).'];
function aiEx(i) { var q = document.getElementById('aiQ'); if (q) q.value = AI_EX[i]; var m = { 0: ['prod', 'qc'], 1: ['prod', 'qc', 'eq', 'todo'], 2: ['stock'] }[i]; document.querySelectorAll('.aiK').forEach(function (c) { c.checked = m.indexOf(c.value) >= 0; }); }
function aiKeys() { return Array.prototype.map.call(document.querySelectorAll('.aiK:checked'), function (c) { return c.value; }); }
function aiPreview() { var t = aiCtx(aiKeys()); modal('<h3>' + ic('search') + 'AI에 보낼 자료</h3><pre style="white-space:pre-wrap;font:inherit;background:#F6F7F8;padding:10px;max-height:50vh;overflow:auto">' + esc(t || '(고른 자료 없음)') + '</pre><div class="note">숫자 요약만 보냅니다. 직원 이름·개인정보·대외비 원문은 들어가지 않습니다.</div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn pri" onclick="closeModal()">닫기</button></div>'); }
function aiQAsk() {
  var q = val('aiQ').trim(); if (!q) { toast('물어볼 내용을 넣어 주세요'); return; }
  var o = document.getElementById('aiAns'); o.style.display = ''; o.textContent = '사내 AI에 묻는 중…';
  aiAsk('질문', '질문: ' + q + '\n\n회사 자료:\n' + aiCtx(aiKeys()), 'ask').then(function (s) { o.textContent = (s || '(빈 답변)') + '\n\n— AI 초안입니다. 원본 자료와 대조한 뒤 쓰세요.'; })
    .catch(function (e) { o.textContent = '연결하지 못했습니다 — ' + (e.message || e); });
}
function aiPing() {
  var e = document.getElementById('aiPing'); e.textContent = '확인 중…';
  fetch(aiCfg().url.replace(/\/+$/, '') + '/api/tags', { headers: aiHdr() }).then(function (r) { if (!r.ok) throw new Error('응답 ' + r.status); return r.json(); })
    .then(function (j) { var ms = (j.models || []).map(function (m) { return m.name; }), want = aiCfg().model || 'qwen2.5:7b'; e.innerHTML = '<span class="tag ok">연결됨</span> 모델 ' + ms.length + '개' + (ms.indexOf(want) < 0 ? ' — <b style="color:#b91c1c">' + esc(want) + ' 없음</b> (AI 서버에서 받아 두세요)' : ''); })
    .catch(function (x) { e.innerHTML = '<span class="tag bad">연결 안 됨</span> ' + esc(x.message || x) + ' — AI 서버 전원·주소·OLLAMA_ORIGINS 설정 확인'; });
}

/* ---------- 보안 감사 대비 묶음 (zip): 보고서 + 접속·변경·계정·반출입·대외비 대장 CSV ---------- */
function srZip(p) {
  var go2 = function () {
    var cap = window.CSV_CAP = {}, z = new JSZip(), P = srPeriod(p);
    try {
      accCsv(); if (typeof sxCsv === 'function') sxCsv(); if (typeof sdCsv === 'function') sdCsv(); srCsv(p);
      var ch = [['시각', '누가', '자료', '번호', '무엇', '이유']]; L('chg').forEach(function (x) { var d = String(x.at || '').slice(0, 10); if (d >= P.from && d <= P.to) ch.push([String(x.at).replace('T', ' '), userName(x.by), x.coll, x.ref, x.what, x.why || '']); }); csvDown('변경기록', ch);
      var us = [['아이디', '이름', '역할', '직원 연결', '보안 역할', '사용', '만든 날']]; L('_user').forEach(function (u) { us.push([u.login || u.id, u.name, t('role_' + u.role), u.staff ? staffName(u.staff) : '', typeof secRoleName === 'function' ? secRoleName(u).replace(/^\s*·\s*/, '') : '', u.off ? '중지' : '사용', String(u.at || '').slice(0, 10)]); }); csvDown('계정권한', us);
    } finally { window.CSV_CAP = null; }
    Object.keys(cap).forEach(function (k) { z.file(k.replace(/[\\/:*?"<>|]/g, '_') + '.csv', cap[k]); });
    z.file('00_보안점검보고서_' + P.label + '.html', '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>정보보안 점검 보고서</title><style>body{font-family:"Malgun Gothic",sans-serif;max-width:900px;margin:20px auto;font-size:14px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px 6px;text-align:left}.noprint,.bar{display:none}.sub{color:#555;font-size:12px}svg{display:none}</style></head><body>' + V.secrep(p).html + '</body></html>');
    z.file('00_안내.txt', '﻿' + (S.co.name || '') + ' 보안 감사 대비 묶음\r\n점검 기간: ' + P.from + ' ~ ' + P.to + ' (' + P.label + ')\r\n만든 때: ' + nowIso().replace('T', ' ') + ' / ' + (ME ? ME.name : '') + '\r\n\r\n00_보안점검보고서 : 인쇄해 서명\r\n접속기록 : 로그인·로그아웃·실패·화면 잠김 (고칠 수 없음)\r\n변경기록 : 이 기간 자료 고친 기록\r\n계정권한 : 지금 계정·역할·보안 역할\r\n반출입·대외비 문서 대장 : 지금 대장 전체\r\n');
    chg('secrep', p, '감사 묶음 내려받음', P.label);
    return z.generateAsync({ type: 'blob' }).then(function (b) { SRZIP_LAST = { n: Object.keys(z.files).length, size: b.size }; var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '보안감사묶음_' + P.label.replace(/\s/g, '') + '_' + today() + '.zip'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500); toast('감사 묶음을 내려받았습니다'); });
  };
  if (window.JSZip) return go2();
  var s = document.createElement('script'); s.src = libUrl('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'); s.onload = go2; s.onerror = function () { toast('압축 도구를 불러오지 못했습니다'); }; document.head.appendChild(s);
}
var SRZIP_LAST = null;

/* ---------- 자리 비우면 화면 자동 잠금 (보안 회사는 기본 10분) ---------- */
function lockMin() { var v = S.cfg.lockMin; return v != null ? +v : (typeof secMode === 'function' && secMode() ? 10 : 0); }
function lockEdit() {
  var v = prompt('몇 분 동안 아무것도 안 누르면 화면을 잠글까요? (0 = 끔)', String(lockMin())); if (v === null) return;
  v = Math.max(0, Math.min(240, +v || 0)); S.cfg.lockMin = v; chg('cfg', 'lockMin', '자동 잠금 ' + (v ? v + '분' : '끔')); save(); toast(v ? v + '분 뒤 자동 잠금' : '자동 잠금을 껐습니다'); render();
}
var LOCK = { t: Date.now(), on: false };
['mousemove', 'keydown', 'mousedown', 'touchstart', 'wheel'].forEach(function (e) { document.addEventListener(e, function () { if (!LOCK.on) LOCK.t = Date.now(); }, { passive: true, capture: true }); });
function lockCheck() {
  if (LOCK.on || typeof ME === 'undefined' || !ME || !S || !S.cfg) return; var m = lockMin(); if (!m) return;
  if (Date.now() - LOCK.t < m * 60000) return;
  LOCK.on = true; if (typeof accLog === 'function') accLog('화면 잠김', ME.id, m + '분 동안 사용 없음');
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); if (typeof cbClose === 'function' && CB.open) cbClose();
  if (!SOLO) { logout(); LOCK.on = false; toast('자리를 비워 로그아웃했습니다'); return; }   // 1인 1계정: 다시 로그인
  var d = document.createElement('div'); d.id = 'lockScr';
  d.style.cssText = 'position:fixed;inset:0;z-index:2000;background:#1A2B3A;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px';
  d.innerHTML = '<div style="font-size:26px;font-weight:700">화면이 잠겼습니다</div><div style="color:#C9D2DE">' + m + '분 동안 사용하지 않아 자료를 가렸습니다 · ' + esc(S.co.name || '') + '</div><button class="btn pri" onclick="lockOff()">다시 열기</button>';
  document.body.appendChild(d);
}
setInterval(lockCheck, 15000);
function lockOff() { var d = document.getElementById('lockScr'); if (d) d.remove(); LOCK.on = false; LOCK.t = Date.now(); if (typeof accLog === 'function') accLog('잠금 해제', ME.id, ''); }
