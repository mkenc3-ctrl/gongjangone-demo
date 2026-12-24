// 팩토리ONE © 2026 이상호 — 직원 정보(보안 서약·교육·출입 구역 포함) · 외국인 직원 관리
// 주민등록번호·외국인등록번호·여권번호·계좌번호는 여기 넣지 않음 → 「개인정보 금고」(암호화)
'use strict';
var ST_Q = '';
var NATS = { VN: '베트남', NP: '네팔', KH: '캄보디아', UZ: '우즈베키스탄', ID: '인도네시아', PH: '필리핀', TH: '태국', MM: '미얀마', LK: '스리랑카', BD: '방글라데시', CN: '중국', MN: '몽골', KR: '한국' };
function natName(k) { return NATS[k] || k || ''; }

V.staff = function (arg) {
  arg = arg || '';
  if (arg && arg.indexOf('f:') !== 0) return staffDetail(arg);
  var f = arg.slice(2) || 'all';
  if (f === 'sec') return { title: '보안 서약·교육 현황', html: secView(), back: 'staff' };
  if (f === 'ct') return { title: '근로계약서', html: ctView(), back: 'staff' };
  var all = L('staff').filter(function (s) { return f === 'off' ? s.status === 'off' : s.status !== 'off'; });
  var list = all.filter(function (s) { return (f !== 'fr' || s.foreign) && (!ST_Q || (s.name + s.no + (s.pos || '') + lineName(s.ln) + (s.nat ? natName(s.nat) : '')).toLowerCase().indexOf(ST_Q.toLowerCase()) >= 0); });
  var tb = function (k, lb, n) { return '<a class="' + (f === k ? 'on' : '') + '" onclick="go(\'staff/f:' + k + '\')">' + lb + (n != null ? ' ' + n : '') + '</a>'; };
  var h = '<div class="bar"><button class="btn pri" onclick="staffEdit()">' + ic('plus') + '직원 추가</button><input type="search" placeholder="이름·사번·직위·국적 찾기" value="' + esc(ST_Q) + '" oninput="ST_Q=this.value" onkeydown="if(event.key===\'Enter\')render()" style="max-width:240px"><button class="btn" onclick="render()">' + ic('search') + '찾기</button><span class="sp"></span><button class="btn" onclick="staffCsv()">' + ic('down') + '엑셀(CSV)</button><button class="btn" onclick="go(\'import\')">' + ic('down') + '한꺼번에 넣기</button></div>';
  h += '<div class="tabs">' + tb('all', '재직', activeStaff().length) + tb('fr', '외국인', activeStaff().filter(function (s) { return s.foreign; }).length) + tb('ct', '근로계약서', activeStaff().filter(function (s) { return ctNeed(s) && !s.ctSign; }).length ? activeStaff().filter(function (s) { return ctNeed(s) && !s.ctSign; }).length + '명 빠짐' : null) + tb('sec', '보안 서약·교육') + tb('off', '퇴사', L('staff').filter(function (s) { return s.status === 'off'; }).length) + '</div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>사번</th><th>이름</th><th>' + LW() + '</th><th>직위</th><th>입사일</th>' + (SOLO ? '' : '<th>계정</th>') + '<th>국적·체류</th><th>만료 임박</th><th>보안</th></tr></thead><tbody>' +
    (list.length ? list.sort(function (a, b) { return a.no < b.no ? -1 : 1; }).map(function (s) {
      var u = userOfStaff(s.id), ex = [['체류', s.stayExp], ['고용허가', s.permitExp], ['계약', s.contractEnd]].filter(function (x) { return x[1] && expSoon(x[1]); });
      return '<tr style="cursor:pointer" onclick="go(\'staff/' + s.id + '\')"><td class="sub">' + esc(s.no) + '</td><td><b>' + esc(s.name) + '</b></td><td>' + esc(lineName(s.ln)) + '</td><td class="sub">' + esc(s.pos || '') + '</td><td class="sub">' + (s.hire || '') + '</td>' + (SOLO ? '' : '<td>' + (u ? '<span class="tag">' + ROLES[u.role] + '</span>' + (u.off ? ' <span class="tag bad">정지</span>' : '') : '<span class="mut">없음</span>') + '</td>') + '<td>' + (s.foreign ? esc(natName(s.nat)) + ' · ' + esc(s.visa || '') : '<span class="mut">내국인</span>') + '</td><td>' + ex.map(function (x) { return x[0] + ' ' + expTag(x[1]); }).join(' ') + '</td><td>' + secTag(s) + '</td></tr>';
    }).join('') : '<tr><td colspan="9">' + empty('해당하는 직원이 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  return { title: '직원 정보', html: h };
};
function secTag(s) {
  if (!(S.co.opts && S.co.opts.sec)) return '';
  var c = S.cfg.sec || {}, due = [];
  if (c.eduEvery) due.push(s.secEdu ? addDays(s.secEdu, c.eduEvery) : '');
  if (c.pledgeEvery) due.push(s.secPledge ? addDays(s.secPledge, c.pledgeEvery) : '');
  if (due.some(function (d) { return !d; })) return '<span class="tag bad">미이수</span>';
  var mn = due.sort()[0]; if (!mn) return '';
  var n = dayDiff(today(), mn);
  return n < 0 ? '<span class="tag bad">갱신 지남</span>' : n <= 30 ? '<span class="tag warn">' + n + '일 뒤 갱신</span>' : '<span class="tag ok">' + esc(s.zone || '') + '</span>';
}
function secView() {
  var c = S.cfg.sec || {}, list = secDueList();
  var h = '<div class="note">보안교육은 ' + (c.eduEvery || '-') + '일마다, 보안서약은 ' + (c.pledgeEvery || '-') + '일마다 다시 하도록 설정되어 있습니다. ' + esc(c.note || '') + ' (「기본 설정 → 보안」에서 바꿈)</div>';
  h += '<div class="bar"><span class="sp"></span><button class="btn" onclick="secBulk()">' + ic('check') + '오늘 보안교육 한 사람 한꺼번에 기록</button><button class="btn" onclick="secCsv()">' + ic('down') + 'CSV</button></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>사번</th><th>이름</th><th>' + LW() + '</th><th>출입 구역</th><th>보안서약일</th><th>다음 서약</th><th>보안교육일</th><th>다음 교육</th></tr></thead><tbody>' +
    activeStaff().sort(function (a, b) { return a.no < b.no ? -1 : 1; }).map(function (s) { var ne = s.secEdu && c.eduEvery ? addDays(s.secEdu, c.eduEvery) : '', np = s.secPledge && c.pledgeEvery ? addDays(s.secPledge, c.pledgeEvery) : ''; return '<tr style="cursor:pointer" onclick="go(\'staff/' + s.id + '\')"><td class="sub">' + esc(s.no) + '</td><td><b>' + esc(s.name) + '</b></td><td class="sub">' + esc(lineName(s.ln)) + '</td><td>' + (s.zone === '보호구역' ? '<span class="tag acc">보호구역</span>' : esc(s.zone || '-')) + '</td><td>' + (s.secPledge || '<span class="tag bad">없음</span>') + '</td><td>' + (np ? expTag(np) : '') + '</td><td>' + (s.secEdu || '<span class="tag bad">없음</span>') + '</td><td>' + (ne ? expTag(ne) : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  h += '<div class="sub">갱신 30일 안에 들어온 사람: ' + list.filter(function (x) { return dayDiff(today(), x.d) <= 30; }).length + '건. 방산업체 보안 관리 기준은 회사 보안 규정과 보안 담당자 확인을 따릅니다.</div>';
  return h;
}
function secBulk() {
  var st = activeStaff().sort(function (a, b) { return a.no < b.no ? -1 : 1; });
  modal('<h2>보안교육 이수 기록</h2><div class="fl">' + fld('교육 날짜', inp('sbD', today(), { type: 'date' })) + fld('기록할 것', '<select id="sbK">' + sel([['edu', '보안교육'], ['pledge', '보안서약'], ['both', '둘 다']], 'edu') + '</select>') + '</div><div style="max-height:46vh;overflow:auto;margin-top:10px;columns:2">' + st.map(function (s) { return '<label class="chk" style="display:flex;break-inside:avoid"><input type="checkbox" class="sbC" value="' + s.id + '" checked> ' + esc(s.name) + ' <span class="sub">' + esc(lineName(s.ln)) + '</span></label>'; }).join('') + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="secBulkSave()">기록</button></div>');
}
function secBulkSave() {
  var d = val('sbD') || today(), k = val('sbK'), n = 0;
  document.querySelectorAll('.sbC:checked').forEach(function (c) { var s = staffOf(c.value); if (k !== 'pledge') s.secEdu = d; if (k !== 'edu') s.secPledge = d; s.up = nowIso(); n++; });
  chg('staff', 'sec', '보안 ' + { edu: '교육', pledge: '서약', both: '교육·서약' }[k] + ' ' + n + '명 기록 ' + d); save(); closeModal(); toast(n + '명 기록했습니다'); render();
}
function secCsv() { var rows = [['사번', '이름', '작업반', '출입구역', '보안서약일', '보안교육일']]; activeStaff().forEach(function (s) { rows.push([s.no, s.name, lineName(s.ln), s.zone, s.secPledge, s.secEdu]); }); csvDown('보안서약교육_' + today(), rows); }

function staffDetail(id) {
  var s = staffOf(id); if (!s) return { title: '직원', html: empty('없는 직원입니다'), back: 'staff' };
  var u = userOfStaff(s.id), m = monthOf(today()), sm = attSum(attRange(s.id, m + '-01', today()));
  var row = function (k, v) { return '<tr><td class="sub" style="width:130px">' + k + '</td><td>' + v + '</td></tr>'; };
  var h = '<div class="g2"><div class="card"><h3>' + ic('user') + '기본 정보<span class="r"><button class="btn sm" onclick="staffEdit(\'' + s.id + '\')">' + ic('pen') + '고치기</button></span></h3><table class="t"><tbody>' +
    row('사번', esc(s.no)) + row('이름', '<b>' + esc(s.name) + '</b>' + (s.intern ? ' <span class="tag">현장실습생</span>' : '')) + row(LW(), esc(lineName(s.ln))) + row('직위', esc(s.pos || '')) + row('입사일', (s.hire || '') + (s.hire ? ' <span class="sub">(' + Math.floor(dayDiff(s.hire, today()) / 365) + '년 ' + Math.floor(dayDiff(s.hire, today()) % 365 / 30) + '개월)</span>' : '')) +
    row('급여', !s.wage ? '<span class="sub">입력 안 됨</span>' : s.payType === 'hour' ? '시급 ' + num(s.wage) + '원' + (s.wage && s.wage < S.cfg.minWage ? ' <span class="tag bad">설정 최저임금 미만</span>' : '') : payTypeName(s) + ' ' + num(s.wage) + '원' + (s.payType === 'day' ? ' <span class="tag">일용직</span>' : '')) + row('연락처', esc(s.phone || '')) + row('근로계약 끝', s.contractEnd ? s.contractEnd + ' ' + expTag(s.contractEnd) : '<span class="sub">정함 없음</span>') + row('상태', s.status === 'off' ? '<span class="tag bad">퇴사 ' + (s.leftAt || '') + '</span>' : '<span class="tag ok">재직</span>') + (s.memo ? row('메모', esc(s.memo)) : '') +
    '</tbody></table></div>';
  h += '<div class="card"><h3>' + ic('lock') + (SOLO ? '보안' : '계정 · 보안') + '</h3><table class="t"><tbody>' +
    (SOLO ? '' : row('계정', u ? ROLES[u.role] + (u.role === 'lead' ? ' · ' + (u.lines || []).map(lineName).join(', ') : '') + (u.off ? ' <span class="tag bad">정지</span>' : '') + ' · 언어 ' + (LANG_NAMES[u.lang] || u.lang) : '<span class="mut">없음</span>')) +
    row('출입 구역', esc(s.zone || '-')) + row('보안서약', (s.secPledge || '<span class="tag bad">없음</span>')) + row('보안교육', (s.secEdu || '<span class="tag bad">없음</span>')) + row('보안 상태', secTag(s)) +
    row('개인정보 금고', roleIn('adm ceo') ? '<a style="cursor:pointer" onclick="go(\'pi/' + s.id + '\')">' + (byId('pi', 'pi' + s.id) ? '저장됨 — 열기 →' : '아직 없음 — 넣기 →') + '</a>' : '관리자·대표만') +
    '</tbody></table>' + (SOLO ? '</div>' : '<div class="row" style="margin-top:10px">' + (u ? '<button class="btn sm" onclick="acctEdit(\'' + u.id + '\')">계정·역할 바꾸기</button><button class="btn sm" onclick="pinReset(\'' + u.id + '\')">비밀번호 다시 정하기</button>' : '<button class="btn sm pri" onclick="acctNew(\'' + s.id + '\')">계정 만들기</button>') + '</div></div>') + '</div>';
  h += staffContractCard(s);
  if (!s.foreign) h += '<div class="card" style="margin-top:14px"><h3>' + ic('globe') + '국적·비자</h3><div class="sub">내국인으로 되어 있습니다. 외국인 직원이면 「고치기」에서 「외국인 직원」에 체크하고 국적·체류자격·체류 만료일·고용허가 만료일을 넣으면, 여기와 첫 화면에서 만료 알림이 나옵니다. <button class="btn sm" onclick="staffEdit(\'' + s.id + '\')">' + ic('pen') + '고치기</button></div></div>';
  if (s.foreign) {
    var fi = L('fins').filter(function (f) { return f.staff === s.id; }), dm = L('dorm').find(function (d) { return d.staff === s.id && !d.to; }), fw = L('fwork').filter(function (w) { return w.staff === s.id; });
    h += '<div class="card" style="margin-top:14px"><h3>' + ic('globe') + '외국인 정보<span class="r"><button class="btn sm pri" onclick="go(\'foreign/visa:' + s.id + '\')">비자 서류 준비</button></span></h3><div class="g2"><table class="t"><tbody>' + row('국적', esc(natName(s.nat))) + row('언어', LANG_NAMES[s.lang] || esc(s.lang || '')) + row('체류자격', esc(s.visa || '')) + row('입국일', s.entry || '') + row('근로 시작', s.workStart || '') + row('체류 만료', (s.stayExp || '') + ' ' + expTag(s.stayExp)) + (s.permitExp ? row('고용허가(취업활동) 만료', s.permitExp + ' ' + expTag(s.permitExp)) : '') + row('한국어', esc(s.kor || '')) + row('비상연락', s.emer ? esc(s.emer.name + ' · ' + s.emer.rel + ' · ' + s.emer.phone) : '') + '</tbody></table>' +
      '<div><b>보험</b><div style="margin:6px 0 12px">' + (fi.length ? fi.map(function (f) { return '<span class="tag ' + (f.joined ? 'ok' : 'bad') + '">' + esc(f.kind) + ' ' + (f.joined ? f.date : '미가입') + '</span> '; }).join('') : '<span class="sub">기록 없음</span>') + '</div><b>기숙사</b><div style="margin:6px 0 12px">' + (dm ? esc(dm.room) + ' (' + dm.from + '부터)' : '<span class="sub">없음</span>') + '</div><b>할 일</b>' + (fw.length ? fw.map(function (w) { return '<div class="li"><div class="x"><b>' + esc(w.kind) + '</b><span class="sub">기한 ' + w.due + (w.memo ? ' · ' + esc(w.memo) : '') + '</span></div>' + (w.done ? '<span class="tag ok">완료</span>' : expTag(w.due)) + '</div>'; }).join('') : '<div class="sub">없음</div>') + '</div></div></div>';
  }
  h += '<div class="card" style="margin-top:14px"><h3>' + ic('clock') + '이번 달 근태 <a class="r" style="cursor:pointer" onclick="go(\'attsum\')">근태 집계 →</a></h3><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">' + kpi('근무일', sm.days + '<small>일</small>', '') + kpi('근로', hrs(sm.work) + '<small>시간</small>', '') + kpi('연장', hrs(sm.ot) + '<small>시간</small>', '') + kpi('야간', hrs(sm.night) + '<small>시간</small>', '') + kpi('휴일', hrs(sm.hol) + '<small>시간</small>', '') + '</div></div>';
  h += staffMoreCards(s);
  if (typeof arStaffCard === 'function') h += arStaffCard(s);
  var cg = L('chg').filter(function (c) { return c.coll === 'staff' && c.ref === s.id; }).slice(-8).reverse();
  if (cg.length) h += '<div class="card"><h3>' + ic('log') + '바꾼 기록</h3>' + cg.map(function (c) { return '<div class="sub">' + c.at.slice(0, 16).replace('T', ' ') + ' · ' + esc(userName(c.by)) + ' · ' + esc(c.what) + (c.why ? ' (' + esc(c.why) + ')' : '') + '</div>'; }).join('') + '</div>';
  return { title: esc(s.name) + ' <span class="sub">' + esc(s.no) + '</span>', html: h, back: 'staff' };
}
function staffNextNo() { var n = L('staff').length; var no; do { n++; no = 'P' + String(n).padStart(3, '0'); } while (L('staff').some(function (x) { return x.no === no; })); return no; }
function staffEdit(id) {
  var s = id ? staffOf(id) : { no: staffNextNo(), payType: 'hour', wage: S.cfg.minWage, hire: today(), status: 'on', zone: '일반구역' };
  var lnOpts = [['', '사무실(작업반 없음)']].concat(lines().map(function (l) { return [l.id, l.name]; }));
  modal('<h2>' + (id ? '직원 정보 고치기' : '직원 추가') + '</h2><div class="fl">' +
    fld('사번', inp('sfNo', s.no), { req: 1 }) + fld('이름', inp('sfName', s.name), { req: 1, hint: '외국인은 여권 영문 이름' }) +
    fld(LW(), '<select id="sfLn">' + sel(lnOpts, s.ln || '') + '</select>') + fld('직위', inp('sfPos', s.pos, { ph: '예) 사원·기사·반장' })) +
    fld('입사일', inp('sfHire', s.hire, { type: 'date' })) + fld('연락처', inp('sfPhone', s.phone, { type: 'tel', ph: '010-0000-0000' })) +
    fld('급여 형태', '<select id="sfPay">' + sel([['hour', '시급'], ['month', '월급'], ['day', '일당 (일용직)']], s.payType) + '</select>') + fld('시급·월급·일당(원)', inp('sfWage', s.wage, { im: 'numeric' })) +
    fld('근로계약 끝나는 날', inp('sfCe', s.contractEnd, { type: 'date' }), { hint: '정함 없는 계약이면 비움' }) + fld('근로계약서 쓴 날', inp('sfCt', s.ctSign, { type: 'date' })) + fld('계약서 주었나', '<label class="chk"><input type="checkbox" id="sfCg" ' + (s.ctGiven ? 'checked' : '') + '> 직원에게 한 부 줌</label>') + fld('구분', '<label class="chk"><input type="checkbox" id="sfIn" ' + (s.intern ? 'checked' : '') + '> 현장실습생 (고등학생 등)</label>') + fld('재직 상태', '<select id="sfSt">' + sel([['on', '재직'], ['off', '퇴사']], s.status) + '</select>') +
    fld('출입 구역', '<select id="sfZone">' + sel(['보호구역', '일반구역'], s.zone || '일반구역') + '</select>') + fld('보안서약일', inp('sfPl', s.secPledge, { type: 'date' })) + fld('보안교육일', inp('sfEd', s.secEdu, { type: 'date' })) +
    fld('외국인', '<label class="chk"><input type="checkbox" id="sfFr" ' + (s.foreign ? 'checked' : '') + ' onchange="document.getElementById(\'sfFrBox\').style.display=this.checked?\'\':\'none\'"> 외국인 직원</label>') +
    '<div id="sfFrBox" class="f wf" style="' + (s.foreign ? '' : 'display:none') + '"><div class="fl">' +
    fld('국적', '<select id="sfNat">' + sel(Object.keys(NATS).filter(function (k) { return k !== 'KR'; }).map(function (k) { return [k, NATS[k]]; }), s.nat || '', '고르세요') + '</select>') + fld('화면 언어', '<select id="sfLang">' + sel(Object.keys(LANG_NAMES).map(function (k) { return [k, LANG_NAMES[k]]; }), s.lang || 'en') + '</select>') +
    fld('체류자격', '<select id="sfVisa">' + sel(S.cfg.visas, s.visa || 'E-9') + '</select>') + fld('입국일', inp('sfEntry', s.entry, { type: 'date' })) +
    fld('체류기간 만료일', inp('sfStay', s.stayExp, { type: 'date' }), { hint: '외국인등록증 뒷면 기준' }) + fld('고용허가(취업활동) 만료일', inp('sfPerm', s.permitExp, { type: 'date' })) +
    fld('한국어 수준', inp('sfKor', s.kor, { ph: '예) 작업 지시 이해' })) + fld('비상연락(본국)', inp('sfEmer', s.emer ? s.emer.name + ' / ' + s.emer.rel + ' / ' + s.emer.phone : '', { ph: '이름 / 관계 / 전화' })) +
    '</div></div>' + fld('메모', inp('sfMemo', s.memo), { cls: 'wf' }) +
    '<div class="note wf" style="grid-column:1/-1">주민등록번호·외국인등록번호·여권번호·계좌번호와 신분증 사본은 여기 넣지 않고 「개인정보 금고」에 암호화해서 넣습니다.</div>' +
    (id || SOLO ? '' : fld('계정도 만들기', '<label class="chk"><input type="checkbox" id="sfAcct" checked> 작업자 계정 (비밀번호 1234로 시작, 첫 로그인 뒤 바꾸게 안내)</label>', { cls: 'wf' })) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="staffSave(\'' + (id || '') + '\')">저장</button></div>');
}
function staffSave(id) {
  var s = id ? staffOf(id) : { id: uid('s'), status: 'on' }, no = val('sfNo'), nm = val('sfName');
  if (!no || !nm) { toast('사번과 이름을 넣어 주세요'); return; }
  if (L('staff').some(function (x) { return x.no === no && x.id !== s.id; })) { toast('같은 사번이 있습니다'); return; }
  var before = JSON.stringify([s.ln, s.wage, s.status, s.stayExp, s.contractEnd]);
  s.no = no; s.name = nm; s.ln = val('sfLn'); s.pos = val('sfPos'); s.hire = val('sfHire'); s.phone = val('sfPhone'); s.payType = val('sfPay'); s.wage = nval('sfWage') || 0; s.contractEnd = val('sfCe');
  if (s.status !== 'off' && val('sfSt') === 'off') s.leftAt = today();
  s.status = val('sfSt'); s.zone = val('sfZone'); s.secPledge = val('sfPl'); s.secEdu = val('sfEd'); s.memo = val('sfMemo'); s.ctSign = val('sfCt'); s.ctGiven = document.getElementById('sfCg').checked; s.intern = document.getElementById('sfIn').checked;
  s.foreign = document.getElementById('sfFr').checked;
  if (s.foreign) { s.nat = val('sfNat'); s.lang = val('sfLang'); s.visa = val('sfVisa'); s.entry = val('sfEntry'); s.stayExp = val('sfStay'); s.permitExp = val('sfPerm'); s.kor = val('sfKor'); var e = val('sfEmer').split('/').map(function (x) { return x.trim(); }); s.emer = e[0] ? { name: e[0], rel: e[1] || '', phone: e[2] || '' } : null; if (!s.stayExp) { toast('외국인은 체류기간 만료일을 넣어 주세요'); return; } }
  put('staff', s);
  if (id) { var after = JSON.stringify([s.ln, s.wage, s.status, s.stayExp, s.contractEnd]); if (after !== before) chg('staff', s.id, '직원 정보 고침', ''); var u = userOfStaff(s.id); if (u) { u.name = s.name; if (s.status === 'off') u.off = true; put('_user', u); } }
  else { chg('staff', s.id, '직원 추가'); if (document.getElementById('sfAcct') && document.getElementById('sfAcct').checked) put('_user', { id: 'u' + s.id.slice(1), name: s.name, role: 'wk', staff: s.id, lines: [], lang: s.foreign ? s.lang : 'ko', langSet: false, pin: hashPin('1234'), mustPin: true }); }
  save(); closeModal(); toast('저장했습니다'); go('staff/' + s.id);
}
function acctNew(sid) { var s = staffOf(sid); put('_user', { id: 'u' + sid.replace(/^s/, ''), name: s.name, role: 'wk', staff: sid, lines: [], lang: s.foreign ? s.lang || 'en' : 'ko', langSet: false, pin: hashPin('1234'), mustPin: true }); chg('_user', sid, '계정 만듦'); toast('계정을 만들었습니다 (비밀번호 1234)'); render(); }
function acctEdit(uidv) {
  var u = userOf(uidv);
  modal('<h2>계정·역할 — ' + esc(u.name) + '</h2><div class="fl">' + fld('역할', '<select id="acR">' + sel(Object.keys(ROLES).map(function (k) { return [k, ROLES[k]]; }), u.role) + '</select>', { hint: '대표·관리자만 개인정보 금고를 엽니다' }) +
    fld('맡은 ' + LW() + ' (반장만)', lines().map(function (l) { return '<label class="chk"><input type="checkbox" class="acL" value="' + l.id + '" ' + ((u.lines || []).indexOf(l.id) >= 0 ? 'checked' : '') + '> ' + esc(l.name) + '</label>'; }).join(' ')) +
    fld('화면 언어', '<select id="acLg">' + sel(Object.keys(LANG_NAMES).map(function (k) { return [k, LANG_NAMES[k]]; }), u.lang) + '</select>') + fld('사용', '<select id="acOff">' + sel([['', '사용'], ['1', '정지']], u.off ? '1' : '') + '</select>') +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="acctSave(\'' + uidv + '\')">저장</button></div>');
}
function acctSave(uidv) {
  var u = userOf(uidv), r0 = u.role;
  if (u.id === ME.id && val('acR') !== ME.role) { toast('내 역할은 내가 바꿀 수 없습니다'); return; }
  u.role = val('acR'); u.lines = u.role === 'lead' ? Array.prototype.map.call(document.querySelectorAll('.acL:checked'), function (c) { return c.value; }) : []; u.lang = val('acLg'); u.off = !!val('acOff');
  if (u.role === 'lead' && !u.lines.length) { toast('반장은 맡은 ' + LW() + '을 하나 이상 골라 주세요'); return; }
  chg('_user', u.id, '역할 ' + ROLES[r0] + ' → ' + ROLES[u.role] + (u.off ? ' · 정지' : '')); put('_user', u); closeModal(); render();
}
function pinReset(uidv) { var u = userOf(uidv), p = prompt(u.name + ' 의 새 비밀번호 (숫자 4자리)'); if (p === null) return; if (!/^\d{4}$/.test(p)) { toast('숫자 4자리로 넣어 주세요'); return; } u.pin = hashPin(p); u.mustPin = true; chg('_user', u.id, '비밀번호 다시 정함'); put('_user', u); toast('바꿨습니다. 본인에게 직접 알려 주세요.'); }
function staffCsv() {
  var rows = [['사번', '이름', '작업반', '직위', '입사일', '급여형태', '시급월급', '연락처', '근로계약끝', '재직', '외국인', '국적', '체류자격', '체류만료', '고용허가만료', '출입구역', '보안서약일', '보안교육일']];
  L('staff').forEach(function (s) { rows.push([s.no, s.name, lineName(s.ln), s.pos, s.hire, payTypeName(s), s.wage, s.phone, s.contractEnd, s.status === 'off' ? '퇴사' : '재직', s.foreign ? 'Y' : '', natName(s.nat), s.visa, s.stayExp, s.permitExp, s.zone, s.secPledge, s.secEdu]); });
  csvDown('직원명부_' + today(), rows);
}

/* ================= 외국인 직원 ================= */
V.foreign = function (arg) {
  var f = arg || 'exp', fr = activeStaff().filter(function (s) { return s.foreign; });
  var tb = function (k, lb) { return '<a class="' + (f === k ? 'on' : '') + '" onclick="go(\'foreign/' + k + '\')">' + lb + '</a>'; };
  if (f.indexOf('visa') === 0) return { title: '비자 서류 준비', html: (function () { var x = '<div class="tabs">' + tb('exp', '체류·고용허가 만료') + tb('visa', '비자 서류 준비') + tb('task', '할 일') + tb('ins', '보험') + tb('dorm', '기숙사·숙식비') + '</div>'; return x + vpView(f.split(':')[1]); })() };
  var h = '<div class="tabs">' + tb('exp', '체류·고용허가 만료') + tb('visa', '비자 서류 준비') + tb('task', '할 일 (' + L('fwork').filter(function (w) { return !w.done; }).length + ')') + tb('ins', '보험') + tb('dorm', '기숙사·숙식비') + '</div>';
  if (f === 'exp') {
    var byNat = {}; fr.forEach(function (s) { byNat[s.nat] = (byNat[s.nat] || 0) + 1; });
    h += '<div class="sub" style="margin-bottom:10px">외국인 재직 ' + fr.length + '명 · ' + Object.keys(byNat).map(function (k) { return natName(k) + ' ' + byNat[k]; }).join(' · ') + ' · 알림 ' + alertDays().join('·') + '일 전</div>';
    h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>이름</th><th>' + LW() + '</th><th>국적</th><th>체류자격</th><th>입국일</th><th>체류 만료</th><th></th><th>고용허가 만료</th><th></th><th>근로계약 끝</th><th>한국어</th></tr></thead><tbody>' +
      fr.sort(function (a, b) { return (a.stayExp || '9') < (b.stayExp || '9') ? -1 : 1; }).map(function (s) { return '<tr style="cursor:pointer" onclick="go(\'staff/' + s.id + '\')"><td><b>' + esc(s.name) + '</b></td><td class="sub">' + esc(lineName(s.ln)) + '</td><td>' + esc(natName(s.nat)) + '</td><td>' + esc(s.visa) + '</td><td class="sub">' + (s.entry || '') + '</td><td>' + (s.stayExp || '') + '</td><td>' + expTag(s.stayExp) + '</td><td>' + (s.permitExp || '') + '</td><td>' + (s.permitExp ? expTag(s.permitExp) : '') + '</td><td class="sub">' + (s.contractEnd || '') + '</td><td class="sub">' + esc(s.kor || '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    h += '<div class="sub">체류기간 연장·재고용 신청 기한은 관할 출입국·외국인관서와 고용센터 안내로 확인하고 「기본 설정 → 외국인」의 일수를 고치세요. 여기 나오는 일수는 예시값입니다.</div>';
  } else if (f === 'task') {
    var sug = [];
    fr.forEach(function (s) { (S.cfg.checklist || []).forEach(function (c) { var base = s[c.base]; if (!base) return; var due = addDays(base, -(c.before || 0)); if (dayDiff(today(), due) > 60) return; if (L('fwork').some(function (w) { return w.staff === s.id && w.kind === c.name && w.base === base; }) || L('fwork').some(function (w) { return w.staff === s.id && w.kind === c.name && !w.done; })) return; sug.push({ s: s, c: c, due: due, base: base }); }); });
    h += '<div class="bar"><button class="btn pri" onclick="fwEdit()">' + ic('plus') + '할 일 추가</button><span class="sp"></span><span class="sub">만료일에서 설정 일수만큼 앞당긴 날이 기한입니다</span></div>';
    if (sug.length) h += '<div class="card" style="border-color:var(--acc)"><h3>' + ic('alert') + '새로 챙길 일 ' + sug.length + '건 (60일 안)</h3>' + sug.map(function (x, i) { return '<div class="li"><div class="x"><b>' + esc(x.s.name) + ' · ' + esc(x.c.name) + '</b><span class="sub">만료 ' + x.base + ' → 기한 ' + x.due + ' (' + dayDiff(today(), x.due) + '일) · ' + esc(x.c.note || '') + '</span></div><button class="btn sm" onclick="fwAdd(\'' + x.s.id + '\',\'' + esc(x.c.name) + '\',\'' + x.due + '\',\'' + x.base + '\')">할 일로 만들기</button></div>'; }).join('') + '</div>';
    var ws = L('fwork').sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || (a.due < b.due ? -1 : 1); });
    h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>이름</th><th>할 일</th><th>기한</th><th></th><th>메모</th><th>상태</th><th></th></tr></thead><tbody>' + (ws.length ? ws.map(function (w) { return '<tr><td><b>' + esc(staffName(w.staff)) + '</b></td><td>' + esc(w.kind) + '</td><td>' + w.due + '</td><td>' + (w.done ? '' : expTag(w.due)) + '</td><td class="sub">' + esc(w.memo || '') + '</td><td>' + (w.done ? '<span class="tag ok">완료 ' + (w.doneAt || '') + '</span>' : '<span class="tag warn">할 일</span>') + '</td><td>' + (w.done ? '' : '<button class="btn sm ok" onclick="fwDone(\'' + w.id + '\')">완료</button>') + ' <button class="btn sm" onclick="fwEdit(\'' + w.id + '\')">고치기</button></td></tr>'; }).join('') : '<tr><td colspan="7">' + empty('할 일이 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  } else if (f === 'ins') {
    var items = S.cfg.insItems || [];
    h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>이름</th><th>체류자격</th><th>근로 시작</th>' + items.map(function (it) { return '<th>' + esc(it.name) + '<div class="sub">' + esc(it.who) + ' · ' + (it.days ? '시작 ' + it.days + '일 안' : '') + '</div></th>'; }).join('') + '</tr></thead><tbody>' +
      fr.map(function (s) { return '<tr><td><b>' + esc(s.name) + '</b></td><td>' + esc(s.visa) + '</td><td class="sub">' + (s.workStart || '') + '</td>' + items.map(function (it) { var r2 = L('fins').find(function (f2) { return f2.staff === s.id && f2.kind === it.name; }); if (!r2) return '<td><button class="btn sm" onclick="insSet(\'' + s.id + '\',\'' + esc(it.name) + '\')">기록</button></td>'; var late = !r2.joined && s.workStart && it.days && dayDiff(addDays(s.workStart, it.days), today()) > 0; return '<td style="cursor:pointer" onclick="insSet(\'' + s.id + '\',\'' + esc(it.name) + '\')">' + (r2.joined ? '<span class="tag ok">' + r2.date + '</span>' : '<span class="tag bad">미가입' + (late ? ' · 기한 지남' : '') + '</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div><div class="sub" style="margin-top:8px">보험 종류와 가입 기한 일수는 「기본 설정 → 외국인」에서 바꿉니다 (지금 값은 예시). 칸을 누르면 가입일을 기록합니다.</div></div>';
  } else {
    var dm = L('dorm').filter(function (d) { return !d.to; }), mo = monthOf(today()), fd = L('fdeduct');
    h += '<div class="bar"><button class="btn pri" onclick="dormEdit()">' + ic('plus') + '입실 기록</button><button class="btn" onclick="fdEdit()">' + ic('plus') + '숙식비 공제 기록</button></div>';
    h += '<div class="g2"><div class="card"><h3>' + ic('bed') + '기숙사 (' + dm.length + '명)</h3><div class="tw"><table class="t"><thead><tr><th>방</th><th>이름</th><th>입실</th><th></th></tr></thead><tbody>' + dm.sort(function (a, b) { return a.room < b.room ? -1 : 1; }).map(function (d) { return '<tr><td>' + esc(d.room) + '</td><td>' + esc(staffName(d.staff)) + '</td><td class="sub">' + d.from + '</td><td><button class="btn sm" onclick="dormOut(\'' + d.id + '\')">퇴실</button></td></tr>'; }).join('') + '</tbody></table></div></div>';
    h += '<div class="card"><h3>숙식비 공제 (최근)</h3><div class="tw"><table class="t"><thead><tr><th>월</th><th>이름</th><th>항목</th><th class="n">금액</th><th>동의</th></tr></thead><tbody>' + fd.sort(function (a, b) { return a.month < b.month ? 1 : -1; }).slice(0, 40).map(function (d) { return '<tr><td>' + d.month + '</td><td>' + esc(staffName(d.staff)) + '</td><td>' + esc(d.kind) + '</td><td class="n">' + num(d.amount) + '</td><td>' + (d.consent ? '<span class="tag ok">동의서 있음</span>' : '<span class="tag bad">동의 없음</span>') + '</td></tr>'; }).join('') + '</tbody></table></div><div class="sub" style="margin-top:8px">숙식비는 근로자에게 서면으로 동의받은 금액만 공제합니다 (고용노동부 관련 지침 확인). 이번 달 ' + mo + ' 공제 ' + fd.filter(function (d) { return d.month === mo; }).length + '건.</div></div></div>';
  }
  return { title: '외국인 직원', html: h };
};
function fwAdd(sid, kind, due, base) { put('fwork', { id: uid('fw'), staff: sid, kind: kind, due: due, base: base, done: false, memo: '' }); toast('할 일로 만들었습니다'); render(); }
function fwDone(id) { var w = byId('fwork', id); w.done = true; w.doneAt = today(); put('fwork', w); chg('fwork', id, '완료: ' + w.kind); render(); }
function fwEdit(id) {
  var w = id ? byId('fwork', id) : { due: addDays(today(), 14) }, fr = activeStaff().filter(function (s) { return s.foreign; });
  modal('<h2>외국인 업무 할 일</h2><div class="fl">' + fld('직원', '<select id="fwS">' + sel(fr.map(function (s) { return [s.id, s.name]; }), w.staff, '고르세요') + '</select>', { req: 1 }) + fld('할 일', '<input id="fwK" list="fwKl" value="' + esc(w.kind || '') + '"><datalist id="fwKl">' + (S.cfg.checklist || []).map(function (c) { return '<option value="' + esc(c.name) + '">'; }).join('') + '<option value="사업장 변경 신고"><option value="근로계약 갱신"><option value="출국만기보험 청구 안내"></datalist>', { req: 1 }) + fld('기한', inp('fwD', w.due, { type: 'date' })) + fld('메모', inp('fwM', w.memo, { ph: '준비 서류 등' }), { cls: 'wf' }) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="fwSave(\'' + (id || '') + '\')">저장</button></div>');
}
function fwSave(id) { var w = id ? byId('fwork', id) : { id: uid('fw'), done: false }; if (!val('fwS') || !val('fwK')) { toast('직원과 할 일을 넣어 주세요'); return; } w.staff = val('fwS'); w.kind = val('fwK'); w.due = val('fwD'); w.memo = val('fwM'); put('fwork', w); closeModal(); render(); }
function insSet(sid, kind) {
  var r2 = L('fins').find(function (f) { return f.staff === sid && f.kind === kind; }) || { id: uid('fi'), staff: sid, kind: kind, joined: false, date: '' };
  modal('<h2>' + esc(staffName(sid)) + ' · ' + esc(kind) + '</h2><div class="fl">' + fld('가입', '<select id="isJ">' + sel([['1', '가입함'], ['', '미가입']], r2.joined ? '1' : '') + '</select>') + fld('가입일', inp('isD', r2.date || today(), { type: 'date' })) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" id="isOk">저장</button></div>');
  document.getElementById('isOk').onclick = function () { r2.joined = !!val('isJ'); r2.date = r2.joined ? val('isD') : ''; put('fins', r2); closeModal(); render(); };
}
function dormEdit() { var fr = activeStaff().filter(function (s) { return s.foreign; }); modal('<h2>기숙사 입실</h2><div class="fl">' + fld('직원', '<select id="dmS">' + sel(fr.map(function (s) { return [s.id, s.name]; }), '', '고르세요') + '</select>', { req: 1 }) + fld('방', inp('dmR', '', { ph: '예) 기숙사 103호' }), { req: 1 }) + fld('입실일', inp('dmF', today(), { type: 'date' })) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="dormSave()">저장</button></div>'); }
function dormSave() { if (!val('dmS') || !val('dmR')) { toast('직원과 방을 넣어 주세요'); return; } L('dorm').filter(function (d) { return d.staff === val('dmS') && !d.to; }).forEach(function (d) { d.to = val('dmF'); }); put('dorm', { id: uid('dm'), staff: val('dmS'), room: val('dmR'), from: val('dmF'), to: '' }); closeModal(); render(); }
function dormOut(id) { var d = byId('dorm', id); if (!confirm(staffName(d.staff) + ' 퇴실로 기록할까요?')) return; d.to = today(); put('dorm', d); render(); }
function fdEdit() { var fr = activeStaff().filter(function (s) { return s.foreign; }); modal('<h2>숙식비 공제</h2><div class="fl">' + fld('직원', '<select id="fdS">' + sel(fr.map(function (s) { return [s.id, s.name]; }), '', '고르세요') + '</select>', { req: 1 }) + fld('귀속월', inp('fdM', monthOf(today()), { type: 'month' })) + fld('항목', '<select id="fdK">' + sel(['숙식비', '숙박비', '식비', '기타']) + '</select>') + fld('금액(원)', inp('fdA', '', { im: 'numeric' }), { req: 1 }) + fld('서면 동의', '<label class="chk"><input type="checkbox" id="fdC"> 근로자 서면 동의서 받음</label>', { cls: 'wf' }) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="fdSave()">저장</button></div>'); }
function fdSave() { if (!val('fdS') || !(nval('fdA') > 0)) { toast('직원과 금액을 넣어 주세요'); return; } var c = document.getElementById('fdC').checked; if (!c && !confirm('서면 동의 없이 기록할까요? 동의 없는 공제는 문제가 될 수 있습니다.')) return; put('fdeduct', { id: uid('fd'), staff: val('fdS'), month: val('fdM'), kind: val('fdK'), amount: nval('fdA'), consent: c }); closeModal(); render(); }

/* ---------- 직원 보기: 근로계약·휴가·교육·급여 (2026-12-10) ---------- */
function staffContractCard(s) {
  var row = function (k, v) { return '<tr><td class="sub" style="width:130px">' + k + '</td><td>' + v + '</td></tr>'; };
  var miss = !s.ctSign ? '<span class="tag bad">작성 기록 없음</span>' : (!s.ctGiven ? '<span class="tag warn">교부 확인 필요</span>' : '<span class="tag ok">작성·교부</span>');
  return '<div class="card" style="margin-top:14px"><h3>' + ic('doc') + '근로계약 <span class="r">' + miss + '</span></h3><table class="t"><tbody>' +
    row('계약 기간', (s.hire || '?') + ' ~ ' + (s.contractEnd ? s.contractEnd + ' ' + expTag(s.contractEnd) : '정함 없음')) +
    row('구분', s.intern ? '현장실습생 — 근로계약서가 아니라 학교와 맺는 「현장실습 표준협약서」를 따릅니다' : '근로자') +
    row('근로계약서 쓴 날', s.ctSign || '<span class="sub">기록 없음</span>') + row('직원에게 줌', s.ctGiven ? '예' : '<span class="sub">확인 안 됨</span>') +
    row('근무 시간', W().start + ' ~ ' + W().end + ' (휴게 ' + (W().breaks || []).map(function (b) { return b[0] + '~' + b[1]; }).join(', ') + ')') +
    row('임금', s.wage ? payTypeName(s) + ' ' + num(s.wage) + '원' : '<span class="sub">입력 안 됨</span>') +
    '</tbody></table><div class="row" style="margin-top:10px;gap:8px"><button class="btn pri" onclick="ctPrint(\'' + s.id + '\')">' + ic('print') + (s.intern ? '실습 확인서 인쇄' : '근로계약서 만들기·인쇄') + '</button><button class="btn" onclick="staffEdit(\'' + s.id + '\')">' + ic('pen') + '작성일·교부 기록</button></div>' +
    '<div class="sub" style="margin-top:6px">근로계약서는 서면으로 쓰고 직원에게 한 부를 줘야 합니다 (근로기준법 제17조). 인쇄본은 고용노동부 표준근로계약서 항목을 채운 참고용이며, 노무사 확인 뒤 쓰세요.</div></div>';
}
// 연차 (근로기준법 제60조, 입사일 기준) — 1년 미만: 1개월 개근마다 1일(최대 11일) / 1년 이상: 15일, 3년째부터 2년마다 1일 더(최대 25일)
// 출근율 80% 미만·회계연도 기준 운영·5인 미만 사업장은 다르므로 참고용
function lvAddY(d, n) { var x = pd(d); x.setFullYear(x.getFullYear() + n); return ymd(x); }
function lvEntitle(s, asOf) {
  asOf = asOf || today(); if (!s || !s.hire || s.hire > asOf) return null;
  var y = 0; while (lvAddY(s.hire, y + 1) <= asOf) y++;
  if (y < 1) {
    var a = pd(s.hire), b = pd(asOf), mo = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() - (b.getDate() < a.getDate() ? 1 : 0);
    return { from: s.hire, to: addDays(lvAddY(s.hire, 1), -1), days: Math.min(11, Math.max(0, mo)), kind: '입사 1년 미만 (한 달 개근마다 1일)' };
  }
  var st = lvAddY(s.hire, y);
  return { from: st, to: addDays(lvAddY(s.hire, y + 1), -1), days: Math.min(25, 15 + Math.floor((y - 1) / 2)), kind: '근속 ' + y + '년' };
}
function lvUsed(s, from, to) {
  // 출퇴근 기록의 연차·반차(승인된 휴가 결재도 여기에 적힘) + 아직 출퇴근에 안 적힌 승인 결재
  var ap = L('appr').filter(function (a) { return a.leave && !a.attDone && a.leave.staff === s.id && a.status === 'ok' && /연차|반차/.test(a.leave.type || '') && a.leave.from >= from && a.leave.from <= to; });
  return ap.reduce(function (q, a) { return q + (+a.leave.days || (/반차/.test(a.leave.type) ? 0.5 : 1)); }, 0) + attOfStaff(s.id).filter(function (a) { return a.date >= from && a.date <= to && /연차|반차/.test(a.leave || ''); }).reduce(function (q, a) { return q + (/반차/.test(a.leave) ? 0.5 : 1); }, 0);
}
function lvCard(s) {
  if (S.cfg.over5 === false) return '<div class="card"><h3>' + ic('flag') + '연차</h3><div class="sub">상시 5명 미만 사업장은 연차 유급휴가 규정(근로기준법 제60조)이 적용되지 않습니다. 회사 규정에 따릅니다.</div></div>';
  var e = lvEntitle(s); if (!e) return '';
  var u = lvUsed(s, e.from, e.to), r = e.days - u;
  return '<div class="card"><h3>' + ic('flag') + '연차 <span class="r sub">' + esc(e.kind) + '</span></h3>' +
    '<div class="row" style="gap:18px;font-size:15px"><div>생긴 날 <b>' + e.days + '일</b></div><div>쓴 날 <b>' + u + '일</b></div><div>남은 날 <b style="color:' + (r < 0 ? '#B42318' : '#1E2A38') + '">' + r + '일</b></div></div>' +
    '<div class="sub" style="margin-top:6px">기간 ' + e.from + ' ~ ' + e.to + ' · 입사일 기준, 출근율 80% 이상으로 본 값입니다 (참고용, 근로기준법 제60조). 남은 연차는 기간 끝에 수당 또는 사용 촉진(제61조) 대상입니다.</div></div>';
}
function staffMoreCards(s) {
  var y = today().slice(0, 4), h = '<div class="g2" style="margin-top:14px">' + lvCard(s);
  var lv = L('appr').filter(function (a) { return a.leave && a.leave.staff === s.id && a.status === 'ok' && String(a.leave.from).slice(0, 4) === y; });
  var used = lv.reduce(function (q, a) { return q + (+a.leave.days || 0); }, 0);
  h += '<div class="card"><h3>' + ic('flag') + y + '년 휴가 <span class="r sub">' + num(used) + '일 씀</span></h3>' + (lv.length ? lv.map(function (a) { return '<div class="sub">' + esc(a.leave.from) + (a.leave.to !== a.leave.from ? '~' + esc(a.leave.to) : '') + ' · ' + esc(a.leave.type) + ' ' + a.leave.days + '일</div>'; }).join('') : '<div class="sub">올해 결재된 휴가 없음</div>') + '</div>';
  var ed = L('sedu').filter(function (e) { return (e.att || []).some(function (a) { return a.staff === s.id; }); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  h += '<div class="card"><h3>' + ic('shield') + '받은 교육 <span class="r sub">' + ed.length + '건</span></h3>' + (ed.length ? ed.slice(0, 6).map(function (e) { return '<div class="sub">' + esc(e.date) + ' · ' + esc(e.kind || '') + ' ' + esc(e.title || '') + (e.hours ? ' (' + e.hours + '시간)' : '') + '</div>'; }).join('') : '<div class="sub">기록 없음</div>') + '</div>';
  if (roleIn('adm ceo')) {
    var py = L('pay').filter(function (p) { return p.staff === s.id && p.c; }).sort(function (a, b) { return a.month < b.month ? 1 : -1; }).slice(0, 6);
    h += '<div class="card"><h3>' + ic('card') + '급여 (최근) <a class="r" style="cursor:pointer" onclick="go(\'pay\')">급여 →</a></h3>' + (py.length ? '<table class="t"><thead><tr><th>달</th><th>지급 합계</th><th>실수령</th></tr></thead><tbody>' + py.map(function (p) { return '<tr><td>' + esc(p.month) + '</td><td>' + num(p.c.gross) + '</td><td>' + num(p.c.net) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="sub">급여 기록 없음 (노무사가 급여를 계산하면 비어 있는 것이 정상)</div>') + '</div>';
  }
  return h + '</div>';
}
function ctPrint(sid) { var s = staffOf(sid); ctWin(s.name + (s.intern ? ' 실습 확인서' : ' 근로계약서'), [ctBody(s)]); chg('staff', s.id, s.intern ? '실습 확인서 인쇄' : '근로계약서 인쇄'); save(); }
function ctBody(s) {
  var w = W(), co = S.co || {}, pdy = (S.cfg.pay || {}).payDay || 10, hd = (S.cfg.holWeekdays || [0]).map(function (d) { return '일월화수목금토'[d] + '요일'; }).join('·');
  var bl = function (v, n) { return v ? esc(v) : '<span style="display:inline-block;min-width:' + (n || 120) + 'px;border-bottom:1px solid #333">&nbsp;</span>'; };
  var body = s.intern ? '<h1>현장실습 확인서</h1><p>' + esc(s.name) + ' 학생은 ' + esc(co.name || '') + '에서 현장실습 중입니다. 실습 기간·시간·수당·안전 교육은 학교와 맺은 「현장실습 표준협약서」를 따릅니다 (직업교육훈련 촉진법).</p><table><tr><th>실습 시작</th><td>' + bl(s.hire) + '</td><th>실습 끝</th><td>' + bl(s.contractEnd) + '</td></tr><tr><th>실습 장소</th><td colspan="3">' + bl(co.addr, 300) + '</td></tr><tr><th>학교·담당 교사</th><td colspan="3">' + bl('', 300) + '</td></tr></table><p class="n">협약서 원본은 학교·회사가 각각 보관합니다. 야간(22시~6시)·휴일 실습과 위험 작업 배치는 협약과 법령에 따라 제한됩니다.</p>' :
    '<h1>표준근로계약서</h1><p>' + bl(co.name, 160) + ' (이하 「사업주」)과(와) ' + bl(s.name, 100) + ' (이하 「근로자」)은 다음과 같이 근로계약을 맺는다.</p><ol>' +
    '<li><b>근로계약 기간</b>: ' + bl(s.hire) + ' 부터 ' + (s.contractEnd ? esc(s.contractEnd) + ' 까지' : '기간의 정함이 없음') + '</li>' +
    '<li><b>근무 장소</b>: ' + bl(co.addr, 260) + '</li><li><b>업무 내용</b>: ' + bl(lineName(s.ln) + (s.pos ? ' · ' + s.pos : ''), 220) + '</li>' +
    '<li><b>소정근로시간</b>: ' + w.start + ' 부터 ' + w.end + ' 까지 (휴게시간: ' + (w.breaks || []).map(function (b) { return b[0] + '~' + b[1]; }).join(', ') + ')</li>' +
    '<li><b>근무일·휴일</b>: 매주 5일 근무, 주휴일 매주 ' + hd + '</li>' +
    '<li><b>임금</b><br>- ' + (s.payType === 'hour' ? '시간급' : s.payType === 'day' ? '일급' : '월급') + ': ' + bl(s.wage ? num(s.wage) + '원' : '', 140) + '<br>- 상여금: 있음 ( ) 없음 ( ) · 기타 수당: ' + bl('', 160) + '<br>- 임금 지급일: 매월 ' + pdy + '일 (휴일이면 전날 지급)<br>- 지급 방법: 근로자 명의 예금통장에 입금</li>' +
    '<li><b>연차유급휴가</b>: 근로기준법에서 정하는 바에 따라 부여함</li>' +
    '<li><b>사회보험 적용</b>: ☐ 고용보험 ☐ 산재보험 ☐ 국민연금 ☐ 건강보험</li>' +
    '<li><b>근로계약서 교부</b>: 사업주는 계약을 맺으면서 이 계약서를 사본하여 근로자의 교부 요구와 관계없이 근로자에게 교부함 (근로기준법 제17조)</li>' +
    '<li><b>기타</b>: 이 계약에 정함이 없는 사항은 근로기준법령에 따름</li></ol>' +
    '<p style="text-align:center;margin:26px 0">' + today().slice(0, 4) + '년 &nbsp;&nbsp;&nbsp; 월 &nbsp;&nbsp;&nbsp; 일</p>' +
    '<table><tr><th rowspan="2">사업주</th><th>사업체명</th><td>' + bl(co.name) + '</td><th>전화</th><td>' + bl('') + '</td></tr><tr><th>주소</th><td>' + bl(co.addr, 200) + '</td><th>대표자</th><td>' + bl('', 80) + ' (서명)</td></tr>' +
    '<tr><th rowspan="2">근로자</th><th>주소</th><td>' + bl('', 200) + '</td><th>연락처</th><td>' + bl(s.phone) + '</td></tr><tr><th>성명</th><td colspan="3">' + bl(s.name) + ' (서명)</td></tr></table>' +
    '<p class="n">고용노동부 표준근로계약서 항목을 채운 참고용입니다. 회사 취업규칙·노무사 확인 뒤 쓰세요.' + (s.foreign ? ' 외국인 근로자(E-9 등)는 고용허가제 표준근로계약서 서식을 씁니다.' : '') + '</p>';
  return body;
}
function ctWin(title, bodies) {
  var win = window.open('', '_blank'); if (!win) return toast('팝업이 막혀 있습니다');
  win.document.write('<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>@page{size:A4;margin:18mm}body{font-family:"Noto Sans KR","맑은 고딕",sans-serif;font-size:13.5px;line-height:1.9;color:#111;max-width:720px;margin:0 auto}h1{text-align:center;font-size:24px;letter-spacing:6px;margin:0 0 18px}ol{padding-left:20px}li{margin:4px 0}table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #444;padding:6px 8px;font-size:13px;text-align:left}th{background:#f1f1ee;width:70px}.n{font-size:11.5px;color:#555;margin-top:16px}@media print{.np{display:none}}</style></head><body><div class="np" style="text-align:right;margin:10px 0"><button onclick="print()" style="font-size:15px;padding:8px 18px">인쇄</button></div>' + bodies.map(function (b, i) { return '<div style="' + (i ? 'page-break-before:always;' : '') + '">' + b + '</div>'; }).join('') + '</body></html>');
  win.document.close();
}

/* ---------- 근로계약서 한눈에 (2026-12-10) ---------- */
function ctView() {
  var st = activeStaff().sort(function (a, b) { return a.no < b.no ? -1 : 1; }), miss = st.filter(function (s) { return ctNeed(s) && !s.ctSign; }), ng = st.filter(function (s) { return s.ctSign && !s.ctGiven; });
  var h = '<div class="card"><h3>' + ic('doc') + '근로계약서 — 빠진 사람 ' + miss.length + '명' + (ng.length ? ' · 교부 확인 ' + ng.length + '명' : '') + '</h3>' +
    '<div class="sub" style="margin-bottom:10px;line-height:1.8">① 빠진 사람 계약서를 한꺼번에 인쇄 → ② 서명받고 한 부씩 나눠 줌 → ③ 체크하고 「쓴 날·교부 기록」. 이미 써 둔 계약서가 있으면 ③만 하면 됩니다.</div>' +
    '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" onclick="ctBulkPrint()"' + (miss.length ? '' : ' disabled') + '>' + ic('print') + '빠진 ' + miss.length + '명 한꺼번에 인쇄</button><button class="btn" onclick="ctBulkMark()">' + ic('check') + '고른 사람 쓴 날·교부 기록</button>' +
    fld('쓴 날', inp('ctD', today(), { type: 'date' })) + '</div></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th><input type="checkbox" onchange="document.querySelectorAll(\'.ctC\').forEach(function(c){c.checked=this.checked}.bind(this))"></th><th>이름</th><th>입사일</th><th>계약 기간</th><th>쓴 날</th><th>교부</th><th></th></tr></thead><tbody>' +
    st.map(function (s) {
      var tg = /^대표/.test(s.pos || '') ? '<span class="tag">대표 (해당 없음)</span>' : s.intern ? '<span class="tag">실습생 (협약서)</span>' : !s.ctSign ? '<span class="tag bad">없음</span>' : s.ctGiven ? '<span class="tag ok">줌</span>' : '<span class="tag warn">확인</span>';
      return '<tr><td>' + (!ctNeed(s) ? '' : '<input type="checkbox" class="ctC" value="' + s.id + '"' + (!s.ctSign ? ' checked' : '') + '>') + '</td><td><a style="cursor:pointer" onclick="go(\'staff/' + s.id + '\')"><b>' + esc(s.name) + '</b></a> <span class="sub">' + esc(s.no) + '</span></td><td class="sub">' + (s.hire || '') + '</td><td class="sub">' + (s.contractEnd ? '~' + s.contractEnd : '정함 없음') + '</td><td>' + (s.ctSign || '') + '</td><td>' + tg + '</td><td><button class="btn sm" onclick="ctPrint(\'' + s.id + '\')">' + ic('print') + '인쇄</button></td></tr>';
    }).join('') + '</tbody></table></div></div><div class="sub">인쇄본은 고용노동부 표준근로계약서 항목을 채운 참고용입니다. 노무사 확인 뒤 쓰세요. 근로계약서는 서면으로 쓰고 근로자에게 한 부를 줘야 합니다 (근로기준법 제17조).</div>';
  return h;
}
function ctBulkPrint() {
  var miss = activeStaff().filter(function (s) { return ctNeed(s) && !s.ctSign; }).sort(function (a, b) { return a.no < b.no ? -1 : 1; });
  if (!miss.length) return; ctWin('근로계약서 ' + miss.length + '명', miss.map(ctBody)); chg('staff', 'ct', '근로계약서 ' + miss.length + '명 한꺼번에 인쇄'); save();
}
function ctBulkMark() {
  var ids = Array.prototype.map.call(document.querySelectorAll('.ctC:checked'), function (c) { return c.value; }), d = val('ctD') || today();
  if (!ids.length) return toast('사람을 골라 주세요');
  if (!confirm(ids.length + '명을 ' + d + ' 에 쓰고 나눠 준 것으로 기록할까요?')) return;
  ids.forEach(function (id) { var s = staffOf(id); s.ctSign = d; s.ctGiven = true; s.up = nowIso(); put('staff', s); });
  chg('staff', 'ct', '근로계약서 쓴 날·교부 ' + ids.length + '명 ' + d); save(); toast(ids.length + '명 기록했습니다'); render();
}

/* ---------- 비자 서류 준비 (2026-12-10) ----------
   할 일을 고르면 준비물 목록(회사·직원)·신청하는 곳·기한이 나오고, 체크하면서 모읍니다. 기록 S.r.vprep
   서류·기한은 일반 안내(참고용) — 관할 출입국·외국인관서, 고용센터, 하이코리아 안내로 꼭 확인 */
var VP_TASKS = {
  reg: { name: '외국인등록 (처음 입국)', where: '관할 출입국·외국인관서 (하이코리아 방문 예약)', when: function (s) { return s.entry ? { d: addDays(s.entry, 89), t: '입국일부터 90일 안' } : { t: '입국일부터 90일 안 (입국일을 넣으면 날짜 계산)' }; },
    co: ['사업자등록증 사본', '표준근로계약서 사본', '고용허가서 사본 (E-9)', '숙소제공 확인서 (기숙사에 살면)'],
    me: ['통합신청서 (출입국 서식)', '여권 원본', '사진 1장 (3.5×4.5cm)', '수수료 (수입인지)', '체류지 입증 서류 (임대차계약서 또는 숙소제공 확인서)'] },
  ext: { name: '체류기간 연장', where: '관할 출입국·외국인관서 또는 하이코리아 전자민원', when: function (s) { return s.stayExp ? { d: addDays(s.stayExp, -1), t: '체류 만료일(' + s.stayExp + ') 전까지 — 보통 만료 4개월 전부터 신청' } : { t: '체류 만료일 전까지 (만료일을 넣으면 날짜 계산)' }; },
    co: ['사업자등록증 사본', '고용허가서 사본 또는 근로계약서 사본', '숙소제공 확인서 (기숙사에 살면)'],
    me: ['통합신청서', '여권 원본', '외국인등록증', '수수료 (수입인지)', '체류지 입증 서류'] },
  rehire: { name: '재고용 (취업활동기간 연장)', where: '고용센터 (고용24) → 그 뒤 출입국에 체류기간 연장', when: function (s) { return s.permitExp ? { d: addDays(s.permitExp, -7), t: '고용허가(취업활동) 만료일(' + s.permitExp + ') 전 — 고용센터 기한 확인' } : { t: '취업활동 만료 전 (만료일을 넣으면 날짜 계산)' }; },
    co: ['취업기간 만료자 취업활동기간 연장 신청서 (고용센터 서식)', '연장 기간 표준근로계약서 (서명본)', '사업자등록증 사본'],
    me: ['여권 사본', '외국인등록증 사본', '근로계약서 서명'] },
  addr: { name: '체류지(사는 곳) 변경 신고', where: '새 주소 관할 출입국·외국인관서, 주민센터 또는 하이코리아', when: function () { return { t: '이사한 뒤 바로 (법정 기한은 출입국 안내 확인)' }; },
    co: ['숙소제공 확인서 (회사 기숙사로 옮기면)'], me: ['체류지 변경 신고서', '여권', '외국인등록증', '새 주소 입증 서류 (임대차계약서 등)'] },
  change: { name: '고용변동 신고 (퇴사·이탈·근로조건 바뀜)', where: '고용센터 (고용24)', when: function () { return { t: '사유가 생긴 날부터 고용센터 기한 안 (고용센터 안내 확인)' }; },
    co: ['고용변동 등 신고서', '바뀐 근로계약서 (조건이 바뀌면)', '퇴사일·사유 확인 자료'], me: [] }
};
function vpRec(sid, k) { return L('vprep').find(function (x) { return x.staff === sid && x.kind === k && !x.done; }) || null; }
function vpView(sid) {
  var fr = activeStaff().filter(function (s) { return s.foreign; }), s = sid ? staffOf(sid) : null;
  var h = '<div class="card"><h3>' + ic('globe') + '누구의, 무슨 일인가요?</h3><div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">' +
    fld('직원', '<select onchange="go(\'foreign/visa:\'+this.value)" style="font-size:16px">' + sel(fr.map(function (x) { return [x.id, x.name + ' (' + natName(x.nat) + ' ' + (x.visa || '') + ')']; }), sid || '', '고르세요') + '</select>') + '</div>' +
    (!fr.length ? '<div class="note" style="margin-top:8px">외국인으로 표시된 직원이 없습니다. 직원 보기 → 고치기에서 「외국인 직원」에 체크하세요.</div>' : '') + '</div>';
  if (!s) {
    var open = L('vprep').filter(function (x) { return !x.done; });
    if (open.length) h += '<div class="card"><h3>준비 중인 서류</h3>' + open.map(function (x) { var T = VP_TASKS[x.kind], n = (T.co.concat(T.me)).length, d = Object.keys(x.ck || {}).filter(function (k) { return x.ck[k]; }).length; return '<div class="li" style="cursor:pointer" onclick="go(\'foreign/visa:' + x.staff + '\')"><div class="x"><b>' + esc(staffName(x.staff)) + ' · ' + esc(T.name) + '</b><span class="sub">' + d + '/' + n + ' 모음' + (x.due ? ' · 기한 ' + x.due : '') + '</span></div></div>'; }).join('') + '</div>';
    return h;
  }
  var miss = []; if (!s.stayExp) miss.push('체류 만료일'); if (!s.permitExp && s.visa === 'E-9') miss.push('고용허가 만료일'); if (!s.entry) miss.push('입국일');
  if (miss.length) h += '<div class="note" style="margin-bottom:10px">' + esc(s.name) + ' — ' + miss.join('·') + '이 비어 있어 기한을 계산하지 못합니다. <a style="cursor:pointer" onclick="staffEdit(\'' + s.id + '\')">외국인등록증 보고 넣기</a></div>';
  h += '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin-bottom:12px">' + Object.keys(VP_TASKS).map(function (k) {
    var T = VP_TASKS[k], w = T.when(s), r = vpRec(s.id, k);
    return '<div class="card" style="margin:0;cursor:pointer;' + (r ? 'border-color:#C2410C' : '') + '" onclick="vpOpen(\'' + s.id + '\',\'' + k + '\')"><b style="font-size:16px">' + esc(T.name) + '</b><div class="sub" style="margin-top:4px">' + (w.d ? '기한 ' + w.d + ' (' + (dayDiff(today(), w.d) >= 0 ? dayDiff(today(), w.d) + '일 남음' : '지남') + ')' : esc(w.t)) + '</div>' + (r ? '<span class="tag warn" style="margin-top:6px">준비 중</span>' : '') + '</div>';
  }).join('') + '</div>';
  var cur = L('vprep').filter(function (x) { return x.staff === s.id && !x.done; });
  cur.forEach(function (x) { h += vpCard(s, x); });
  var done = L('vprep').filter(function (x) { return x.staff === s.id && x.done; });
  if (done.length) h += '<div class="card"><h3>끝낸 일</h3>' + done.map(function (x) { return '<div class="sub">' + esc(x.doneAt || '') + ' · ' + esc(VP_TASKS[x.kind].name) + '</div>'; }).join('') + '</div>';
  return h + '<div class="sub">서류·기한은 일반 안내(참고용)입니다. 실제 준비물과 기한은 관할 출입국·외국인관서, 고용센터, 하이코리아(1345) 안내로 꼭 확인하세요.</div>';
}
function vpOpen(sid, k) {
  var r = vpRec(sid, k); if (!r) { var w = VP_TASKS[k].when(staffOf(sid)); r = { id: uid('vp'), staff: sid, kind: k, ck: {}, due: w.d || '', at: nowIso(), done: false }; put('vprep', r); chg('vprep', r.id, '비자 서류 준비 시작: ' + VP_TASKS[k].name); save(); }
  render(); setTimeout(function () { var e = document.getElementById('vp_' + r.id); if (e) e.scrollIntoView({ block: 'start' }); }, 100);
}
function vpCard(s, x) {
  var T = VP_TASKS[x.kind], w = T.when(s), all = T.co.map(function (d) { return ['co', d]; }).concat(T.me.map(function (d) { return ['me', d]; }));
  var n = all.filter(function (a) { return x.ck[a[1]]; }).length;
  var li = function (who, arr) { return arr.length ? '<div style="margin:8px 0 4px"><b>' + who + '</b></div>' + arr.map(function (d) { return '<label class="chk" style="display:block;padding:7px 0;font-size:15px;border-bottom:1px dotted #ddd"><input type="checkbox" ' + (x.ck[d] ? 'checked' : '') + ' onchange="vpCk(\'' + x.id + '\',' + JSON.stringify(d).replace(/"/g, '&quot;') + ',this.checked)"> ' + esc(d) + '</label>'; }).join('') : ''; };
  return '<div class="card" id="vp_' + x.id + '" style="border-color:#C2410C"><h3>' + esc(s.name) + ' · ' + esc(T.name) + '<span class="r sub">' + n + '/' + all.length + ' 모음</span></h3>' +
    '<table class="t"><tbody><tr><td class="sub" style="width:110px">신청하는 곳</td><td>' + esc(T.where) + '</td></tr><tr><td class="sub">기한</td><td>' + (w.d ? '<b>' + w.d + '</b> · ' : '') + esc(w.t) + '</td></tr></tbody></table>' +
    li('회사가 준비', T.co) + li('직원이 준비', T.me) +
    '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn" onclick="vpPrint(\'' + x.id + '\')">' + ic('print') + '준비물 목록 인쇄 (직원에게 주기)</button>' + (x.kind === 'rehire' ? '<button class="btn" onclick="ctPrint(\'' + s.id + '\')">' + ic('print') + '근로계약서 인쇄</button>' : '') +
    '<button class="btn" onclick="vpTask(\'' + x.id + '\')">할 일·첫 화면 알림에 올리기</button><button class="btn pri" onclick="vpDone(\'' + x.id + '\')">' + ic('check') + '신청 끝냄</button><a class="sub" style="cursor:pointer;margin-left:auto" onclick="vpDel(\'' + x.id + '\')">그만두기</a></div></div>';
}
function vpCk(id, d, on) { var x = byId('vprep', id); x.ck[d] = on; put('vprep', x); save(); render(); }
function vpDone(id) { var x = byId('vprep', id); if (!confirm('신청을 끝낸 것으로 기록할까요? (새 만료일은 직원 정보에서 고쳐 주세요)')) return; x.done = true; x.doneAt = today(); put('vprep', x); chg('vprep', id, '신청 끝냄: ' + VP_TASKS[x.kind].name + ' · ' + staffName(x.staff)); L('fwork').filter(function (w) { return w.staff === x.staff && w.kind === VP_TASKS[x.kind].name && !w.done; }).forEach(function (w) { w.done = true; w.doneAt = today(); put('fwork', w); }); save(); staffEdit(x.staff); }
function vpDel(id) { var x = byId('vprep', id); if (!confirm('이 준비를 그만둘까요?')) return; delRow('vprep', id); render(); }
function vpTask(id) { var x = byId('vprep', id), T = VP_TASKS[x.kind]; if (L('fwork').some(function (w) { return w.staff === x.staff && w.kind === T.name && !w.done; })) return toast('이미 할 일에 있습니다'); fwAdd(x.staff, T.name, x.due || addDays(today(), 14), ''); }
function vpPrint(id) {
  var x = byId('vprep', id), s = staffOf(x.staff), T = VP_TASKS[x.kind], w = T.when(s);
  var ul = function (a) { return a.map(function (d) { return '<li>' + (x.ck[d] ? '☑' : '☐') + ' ' + esc(d) + '</li>'; }).join(''); };
  ctWin(s.name + ' ' + T.name, ['<h1 style="letter-spacing:2px">' + esc(T.name) + ' 준비물</h1><table><tr><th>이름</th><td>' + esc(s.name) + '</td><th>국적·자격</th><td>' + esc(natName(s.nat)) + ' ' + esc(s.visa || '') + '</td></tr><tr><th>신청하는 곳</th><td colspan="3">' + esc(T.where) + '</td></tr><tr><th>기한</th><td colspan="3">' + (w.d ? '<b>' + w.d + '</b> · ' : '') + esc(w.t) + '</td></tr></table>' +
    (T.me.length ? '<h3>본인이 준비할 것</h3><ul style="list-style:none;padding:0;font-size:15px;line-height:2.1">' + ul(T.me) + '</ul>' : '') + (T.co.length ? '<h3>회사가 준비할 것</h3><ul style="list-style:none;padding:0;font-size:15px;line-height:2.1">' + ul(T.co) + '</ul>' : '') +
    '<p class="n">일반 안내(참고용)입니다. 실제 준비물은 출입국·외국인관서, 고용센터, 하이코리아(1345, 외국어 상담) 안내로 확인하세요. · ' + esc((S.co || {}).name || '') + '</p>']);
}
function ctNeed(s) { return !s.intern && !/^대표/.test(s.pos || ''); }
