// 팩토리ONE © 2026 이상호 — 출퇴근(작업자: 내 기록 / 반장·관리자: 날짜별 표·고치기) · 근태 집계
// 계산 기준(1일·1주 시간, 야간 시간대, 가산율, 휴일)은 모두 「기본 설정」 값. 근거(참고용): 근로기준법 제50조·제53조·제56조
'use strict';
function monthPrev(m, k) { var d = pd(m + '-01'); d.setMonth(d.getMonth() + k); return ymd(d).slice(0, 7); }
function monthEnd(m) { return m + '-' + p2(monthDays(m).length); }
function leaveTypes() { return S.cfg.leaveTypes || ['연차', '병가', '결근', '기타']; }

V.att = function (arg) {
  if (ME.role === 'wk') return { title: t('nav_att'), html: attMine(arg || monthOf(today())) };
  return { title: '출퇴근', html: (ME.role === 'lead' ? '<div class="card">' + clockCard() + '</div>' : '') + attDay(arg || today()) };
};
function attMine(m) {
  var s = myStaff(); if (!s) return empty('직원 정보 없음');
  var to = m === monthOf(today()) ? today() : monthEnd(m), rows = attRange(s.id, m + '-01', to), sm = attSum(rows);
  var h = '<div class="card">' + clockCard() + '</div>';
  h += '<div class="bar"><button class="btn" onclick="go(\'att/' + monthPrev(m, -1) + '\')">' + ic('back') + '</button><b style="font-size:20px">' + m + '</b>' + (m < monthOf(today()) ? '<button class="btn" onclick="go(\'att/' + monthPrev(m, 1) + '\')">▶</button>' : '') + '</div>';
  h += '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))"><div class="card">' + kpi(t('myMonth'), sm.days + '<small>' + t('date') + '</small>', '') + '</div><div class="card">' + kpi(t('workTime'), hrs(sm.work) + '<small>' + t('hours') + '</small>', '') + '</div><div class="card">' + kpi(t('overtime'), hrs(sm.ot) + '<small>' + t('hours') + '</small>', '') + '</div><div class="card">' + kpi(t('night'), hrs(sm.night) + '<small>' + t('hours') + '</small>', '') + '</div><div class="card">' + kpi(t('holiday'), hrs(sm.hol) + '<small>' + t('hours') + '</small>', '') + '</div></div>';
  h += '<div class="card" style="margin-top:14px"><div class="tw"><table class="t"><thead><tr><th>' + t('date') + '</th><th>' + t('in') + '</th><th>' + t('out') + '</th><th class="n">' + t('total') + '</th><th class="n">' + t('overtime') + '</th><th class="n">' + t('night') + '</th></tr></thead><tbody>' +
    (rows.length ? rows.slice().reverse().map(function (x) { var a = x.a, c = x.c; return '<tr><td>' + a.date.slice(5) + ' (' + DOW[dow(a.date)] + ')' + (isHol(a.date) ? ' <span class="tag warn">' + t('holiday') + '</span>' : '') + (a.leave ? ' <span class="tag info">' + esc(a.leave) + '</span>' : '') + '</td><td>' + tm(a.in) + '</td><td>' + (a.out ? tm(a.out) : '-') + (a.fix ? ' <span class="tag">수정</span>' : '') + '</td><td class="n">' + hrs(c.work) + '</td><td class="n">' + (c.ot ? hrs(c.ot) : '') + '</td><td class="n">' + (c.night ? hrs(c.night) : '') + '</td></tr>'; }).join('') : '<tr><td colspan="6">' + empty(t('noRecord')) + '</td></tr>') + '</tbody></table></div></div>';
  h += '<div class="sub" style="margin-top:8px">' + (curLang() === 'ko' ? '기록이 틀리면 반장에게 말해 주세요. 반장·관리자가 이유를 적고 고칩니다.' : t('back') === 'Back' ? 'If a record is wrong, tell your team leader.' : '') + '</div>';
  return h;
}
function attDay(d) {
  var lnF = ME.role === 'lead' ? ME.lines : null;
  var st = activeStaff().filter(function (s) { return s.pos !== '대표' && (!lnF || lnF.indexOf(s.ln) >= 0); }).sort(function (a, b) { return (a.ln || 'Z') < (b.ln || 'Z') ? -1 : (a.ln || 'Z') > (b.ln || 'Z') ? 1 : a.no < b.no ? -1 : 1; });
  var rows = st.map(function (s) { return { s: s, a: attOn(s.id, d) }; }), inN = rows.filter(function (x) { return x.a && x.a.in; }).length, openN = rows.filter(function (x) { return x.a && x.a.in && !x.a.out; }).length, lvN = rows.filter(function (x) { return x.a && x.a.leave; }).length;
  var h = '<div class="bar"><input type="date" value="' + d + '" onchange="go(\'att/\'+this.value)" style="width:auto"><button class="btn" onclick="go(\'att/' + addDays(d, -1) + '\')">' + ic('back') + '전날</button>' + (d < today() ? '<button class="btn" onclick="go(\'att/' + addDays(d, 1) + '\')">다음날</button><button class="btn" onclick="go(\'att/' + today() + '\')">오늘</button>' : '') + '<span class="sp"></span><span class="sub">' + dlabel(d) + (isHol(d) ? ' <span class="tag warn">휴일</span>' : '') + ' · 출근 ' + inN + ' / ' + st.length + '명 · 퇴근 전 ' + openN + ' · 휴가 ' + lvN + '</span></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>사번</th><th>이름</th><th>' + LW() + '</th><th>출근</th><th>퇴근</th><th class="n">근로</th><th class="n">연장</th><th class="n">야간</th><th class="n">휴일</th><th>비고</th><th class="noprint"></th></tr></thead><tbody>' +
    rows.map(function (x) {
      var s = x.s, a = x.a, c = attCalc(a);
      var late = a && a.in && !isHol(d) && tm(a.in) > W().start;
      return '<tr><td class="sub">' + esc(s.no) + '</td><td><b>' + esc(s.name) + '</b>' + (s.foreign ? ' <span class="tag info">' + esc(s.nat || '외') + '</span>' : '') + '</td><td class="sub">' + esc(lineName(s.ln)) + '</td><td>' + (a && a.in ? tm(a.in) + (late ? ' <span class="tag warn">지각</span>' : '') : '<span class="mut">-</span>') + '</td><td>' + (a && a.out ? (a.out.slice(0, 10) !== d ? '<span class="sub">다음날</span> ' : '') + tm(a.out) : a && a.in ? '<span class="tag warn">근무 중</span>' : '<span class="mut">-</span>') + '</td>' +
        '<td class="n">' + (c.work ? hrs(c.work) : '') + '</td><td class="n">' + (c.ot ? '<b>' + hrs(c.ot) + '</b>' : '') + '</td><td class="n">' + (c.night ? hrs(c.night) : '') + '</td><td class="n">' + (c.hol ? hrs(c.hol) : '') + '</td><td class="sub">' + (a && a.leave ? '<span class="tag info">' + esc(a.leave) + '</span> ' : '') + (a && a.fix ? '<span class="tag" title="' + esc(a.fix.map(function (f) { return f.why; }).join(' / ')) + '">수정 ' + a.fix.length + '</span>' : '') + (a && a.memo ? esc(a.memo) : '') + '</td>' +
        '<td class="noprint"><button class="btn sm" onclick="attFix(\'' + s.id + '\',\'' + d + '\')">' + (a ? '고치기' : '넣기') + '</button></td></tr>';
    }).join('') + '</tbody></table></div><div class="sub" style="margin-top:8px">지각 기준: 시업 ' + W().start + ' · 연장은 하루 ' + (W().day / 60) + '시간 넘는 시간 (주 ' + (W().week / 60) + '시간 넘는 몫은 「근태 집계」에서 더함) · 야간 ' + W().nightFrom + '~' + W().nightTo + '</div></div>';
  return h;
}
function attFix(sid, d) {
  var s = staffOf(sid), a = attOn(sid, d);
  modal('<h2>' + esc(s.name) + ' · ' + dlabel(d) + '</h2><div class="fl">' +
    fld('출근', inp('afIn', a && a.in ? a.in : '', { type: 'datetime-local' }), { hint: '비우면 출근 안 함' }) +
    fld('퇴근', inp('afOut', a && a.out ? a.out : '', { type: 'datetime-local' }), { hint: '밤샘이면 다음 날 날짜로' }) +
    fld('휴가·결근', '<select id="afLv">' + sel(leaveTypes(), a ? a.leave : '', '없음') + '</select>') +
    fld('메모', inp('afMemo', a ? a.memo : '')) +
    fld('고치는 이유', inp('afWhy', '', { ph: '예) 퇴근 단추를 못 누름 (반장 확인)' }), { req: 1, cls: 'wf', hint: '이유와 고친 사람·시각이 기록에 남습니다 (근로시간 기록 증빙)' }) +
    '</div>' + (a && a.fix ? '<div class="note">' + a.fix.map(function (f) { return f.at.slice(0, 16).replace('T', ' ') + ' ' + esc(userName(f.by)) + ': ' + esc(f.before) + ' → ' + esc(f.after) + ' (' + esc(f.why) + ')'; }).join('<br>') + '</div>' : '') +
    '<div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="attFixSave(\'' + sid + '\',\'' + d + '\')">저장</button></div>');
}
function attFixSave(sid, d) {
  var why = val('afWhy'); if (!why) { toast('고치는 이유를 적어 주세요'); return; }
  var a = attOn(sid, d), s = staffOf(sid), iN = val('afIn'), oU = val('afOut'), lv = val('afLv');
  if (oU && !iN) { toast('출근 시각을 넣어 주세요'); return; }
  if (iN && oU && oU <= iN) { toast('퇴근이 출근보다 빠릅니다'); return; }
  if (iN && iN.slice(0, 10) !== d) { toast('출근 날짜는 ' + d + ' 이어야 합니다'); return; }
  var desc = function (x) { return x ? '출근 ' + (x.in ? tm(x.in) : '-') + ' 퇴근 ' + (x.out ? tm(x.out) : '-') + (x.leave ? ' ' + x.leave : '') : '기록 없음'; };
  var before = desc(a);
  a = a || { id: 'at' + d.replace(/-/g, '').slice(2) + sid.slice(1), staff: sid, date: d, ln: s.ln || '' };
  a.in = iN || ''; a.out = oU || ''; if (!a.out) delete a.out; a.leave = lv; a.memo = val('afMemo');
  a.fix = (a.fix || []).concat([{ at: nowIso(), by: ME.id, before: before, after: desc(a), why: why }]);
  chg('att', a.id, before + ' → ' + desc(a), why); put('att', a); closeModal(); toast('고쳤습니다'); render();
}

/* ---------- 근태 집계 (월) ---------- */
V.attsum = function (arg) {
  var m = arg || monthOf(today()), to = m === monthOf(today()) ? today() : monthEnd(m), w = W(), five = S.cfg.over5 !== false;
  var st = activeStaff().filter(function (s) { return s.pos !== '대표'; }).sort(function (a, b) { return a.no < b.no ? -1 : 1; });
  var data = st.map(function (s) {
    var rows = attRange(s.id, m + '-01', to), sm = attSum(rows), wk = {}, lv = {};
    rows.forEach(function (x) { var k = monday(x.a.date); wk[k] = (wk[k] || 0) + x.c.ot + x.c.hol; if (x.a.leave) lv[x.a.leave] = (lv[x.a.leave] || 0) + 1; });
    var wkMax = Object.keys(wk).reduce(function (a, k) { return Math.max(a, wk[k]); }, 0), open = rows.filter(function (x) { return x.c.open && x.a.date < today(); }).length;
    var plus = five ? (sm.ot * w.rOt + sm.night * w.rNight + sm.hol8 * w.rHol + sm.holOver * w.rHol8) / 100 : 0;
    return { s: s, sm: sm, wkMax: wkMax, open: open, lv: lv, paid: sm.reg + sm.ot + sm.hol + plus };
  });
  var tot = data.reduce(function (a, x) { ['work', 'reg', 'ot', 'night', 'hol', 'hol8', 'holOver'].forEach(function (k) { a[k] = (a[k] || 0) + x.sm[k]; }); a.paid = (a.paid || 0) + x.paid; return a; }, {});
  var over = data.filter(function (x) { return x.wkMax > (w.otWeek || 720); }), miss = data.reduce(function (a, x) { return a + x.open; }, 0);
  var lowWage = data.filter(function (x) { return x.s.payType === 'hour' && x.s.wage && x.s.wage < (S.cfg.minWage || 0); });
  var h = '<div class="bar"><input type="month" value="' + m + '" onchange="go(\'attsum/\'+this.value)" style="width:auto"><button class="btn" onclick="go(\'attsum/' + monthPrev(m, -1) + '\')">' + ic('back') + '전달</button>' + (m < monthOf(today()) ? '<button class="btn" onclick="go(\'attsum/' + monthPrev(m, 1) + '\')">다음 달</button>' : '') + '<span class="sp"></span><button class="btn" onclick="go(\'caps/run/' + m + '\')">' + ic('down') + '캡스 → 노무사 양식</button><button class="btn pri" onclick="attCsv(\'' + m + '\')">' + ic('down') + '급여용 엑셀(CSV)</button><button class="btn" onclick="attRawCsv(\'' + m + '\')">' + ic('down') + '출퇴근 원자료 CSV</button><button class="btn" onclick="window.print()">' + ic('print') + '인쇄</button></div>';
  if (over.length) h += '<div class="note w">주 연장·휴일 근로가 ' + hrs(w.otWeek || 720) + '시간을 넘은 주가 있는 사람: ' + over.map(function (x) { return esc(x.s.name) + '(' + hrs(x.wkMax) + '시간)'; }).join(', ') + ' — 근로기준법 제53조 한도 확인 (참고용, 한도 시간은 기본 설정에서 바꿈)</div>';
  if (miss) h += '<div class="note w">퇴근 기록이 없는 날이 ' + miss + '건 있습니다. 「출퇴근」에서 이유를 적고 고쳐 주세요.</div>';
  if (lowWage.length) h += '<div class="note w">설정된 최저임금(' + num(S.cfg.minWage) + '원)보다 시급이 낮은 사람: ' + lowWage.map(function (x) { return esc(x.s.name); }).join(', ') + '</div>';
  h += '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))"><div class="card">' + kpi('총 근로', hrs(tot.work) + '<small>시간</small>', st.length + '명') + '</div><div class="card">' + kpi('연장', hrs(tot.ot) + '<small>시간</small>', '1인 평균 ' + hrs(tot.ot / Math.max(1, st.length))) + '</div><div class="card">' + kpi('야간', hrs(tot.night) + '<small>시간</small>', '') + '</div><div class="card">' + kpi('휴일', hrs(tot.hol) + '<small>시간</small>', '8시간 넘음 ' + hrs(tot.holOver)) + '</div><div class="card">' + kpi('가산 반영 시간', hrs(tot.paid) + '<small>시간</small>', five ? '연장 ' + w.rOt + '% · 야간 ' + w.rNight + '% · 휴일 ' + w.rHol + '/' + w.rHol8 + '%' : '5인 미만: 가산 없음') + '</div></div>';
  h += '<div class="card" style="margin-top:14px"><div class="tw"><table class="t"><thead><tr><th>사번</th><th>이름</th><th>' + LW() + '</th><th>급여 형태</th><th class="n">근무일</th><th class="n">근로</th><th class="n">소정</th><th class="n">연장</th><th class="n">야간</th><th class="n">휴일 8h 안</th><th class="n">휴일 8h 넘음</th><th class="n">가산 반영</th><th class="n">주 최대 연장·휴일</th><th>휴가</th><th class="n">예상 시급제 급여(참고)</th></tr></thead><tbody>' +
    data.map(function (x) { var s = x.s, sm = x.sm; return '<tr style="cursor:pointer" onclick="go(\'staff/' + s.id + '\')"><td class="sub">' + esc(s.no) + '</td><td><b>' + esc(s.name) + '</b>' + (s.foreign ? ' <span class="tag info">' + esc(s.visa || '외') + '</span>' : '') + '</td><td class="sub">' + esc(lineName(s.ln)) + '</td><td class="sub">' + (s.payType === 'hour' ? '시급 ' + num(s.wage) : '월급') + '</td><td class="n">' + sm.days + (x.open ? ' <span class="tag warn">미퇴근 ' + x.open + '</span>' : '') + '</td><td class="n">' + hrs(sm.work) + '</td><td class="n">' + hrs(sm.reg) + '</td><td class="n">' + (sm.ot ? '<b>' + hrs(sm.ot) + '</b>' : '') + '</td><td class="n">' + (sm.night ? hrs(sm.night) : '') + '</td><td class="n">' + (sm.hol8 ? hrs(sm.hol8) : '') + '</td><td class="n">' + (sm.holOver ? hrs(sm.holOver) : '') + '</td><td class="n">' + hrs(x.paid) + '</td><td class="n">' + (x.wkMax > (w.otWeek || 720) ? '<span class="tag bad">' + hrs(x.wkMax) + '</span>' : hrs(x.wkMax)) + '</td><td class="sub">' + Object.keys(x.lv).map(function (k) { return k + ' ' + x.lv[k]; }).join(', ') + '</td><td class="n">' + (s.payType === 'hour' ? num(Math.round(x.paid / 60 * s.wage / 10) * 10) : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    '<div class="sub" style="margin-top:8px">가산 반영 시간 = 소정 + 연장 + 휴일 + (연장×' + w.rOt + '% + 야간×' + w.rNight + '% + 휴일 8시간 안×' + w.rHol + '% + 8시간 넘음×' + w.rHol8 + '%). 주휴수당·각종 수당·공제는 넣지 않은 참고 숫자입니다. 실제 급여는 노무사·세무사 확인 뒤 지급하세요.</div></div>';
  return { title: '근태 집계 · ' + m, html: h };
};
function attCsv(m) {
  var to = m === monthOf(today()) ? today() : monthEnd(m), w = W(), five = S.cfg.over5 !== false;
  var rows = [['귀속월', '사번', '이름', '작업반', '급여형태', '시급·월급', '근무일수', '총근로(시간)', '소정(시간)', '연장(시간)', '야간(시간)', '휴일8시간이내(시간)', '휴일8시간초과(시간)', '가산반영시간', '휴가']];
  activeStaff().filter(function (s) { return s.pos !== '대표'; }).forEach(function (s) {
    var r2 = attRange(s.id, m + '-01', to), sm = attSum(r2), lv = {}; r2.forEach(function (x) { if (x.a.leave) lv[x.a.leave] = (lv[x.a.leave] || 0) + 1; });
    var plus = five ? (sm.ot * w.rOt + sm.night * w.rNight + sm.hol8 * w.rHol + sm.holOver * w.rHol8) / 100 : 0, h2 = function (x) { return Math.round(x / 6) / 10; };
    rows.push([m, s.no, s.name, lineName(s.ln), s.payType === 'hour' ? '시급' : '월급', s.wage, sm.days, h2(sm.work), h2(sm.reg), h2(sm.ot), h2(sm.night), h2(sm.hol8), h2(sm.holOver), h2(sm.reg + sm.ot + sm.hol + plus), Object.keys(lv).map(function (k) { return k + lv[k]; }).join(' ')]);
  });
  csvDown('근태집계_' + m, rows);
}
function attRawCsv(m) {
  var rows = [['날짜', '사번', '이름', '작업반', '출근', '퇴근', '근로(분)', '연장(분)', '야간(분)', '휴일(분)', '휴가', '수정이유']];
  L('att').filter(function (a) { return monthOf(a.date) === m; }).sort(function (a, b) { return a.date + a.staff < b.date + b.staff ? -1 : 1; }).forEach(function (a) { var s = staffOf(a.staff) || {}, c = attCalc(a); rows.push([a.date, s.no, s.name, lineName(a.ln), a.in ? a.in.replace('T', ' ') : '', a.out ? a.out.replace('T', ' ') : '', c.work, c.ot, c.night, c.hol, a.leave || '', (a.fix || []).map(function (f) { return f.why; }).join(' / ')]); });
  csvDown('출퇴근원자료_' + m, rows);
}
