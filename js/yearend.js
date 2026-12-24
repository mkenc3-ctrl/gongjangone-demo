// 팩토리ONE © 2026 이상호 — 연말정산 준비 (2026-12-24, 참고용)
// 마지막 세금 계산은 세무사가 함. 팩토리ONE은 ① 1년 급여·원천징수 합계 ② 직원별 서류 받음 표시 ③ 세무사에게 넘길 표 한 장을 맡음.
function yeYear() { var t = today(), m = +t.slice(5, 7), y = +t.slice(0, 4); return String(m >= 11 ? y : y - 1); }
function yeRows(y) {   // 직원별 1년 합계 (마감한 달만)
  var by = {};
  L('pay').filter(function (p) { return p.c && p.month.slice(0, 4) === y && payMon(p.month).status === 'closed'; }).forEach(function (p) {
    var r = by[p.staff] || (by[p.staff] = { sid: p.staff, n: 0, gross: 0, free: 0, taxable: 0, np: 0, hi: 0, ltc: 0, ei: 0, it: 0, lt: 0, first: p.month, last: p.month });
    r.n++; r.gross += +p.c.gross || 0; r.free += +p.c.taxFree || 0; r.taxable += +p.c.taxable || 0;
    r.np += dedOf(p.c, 'natPension'); r.hi += dedOf(p.c, 'healthIns'); r.ltc += dedOf(p.c, 'ltcIns'); r.ei += dedOf(p.c, 'empIns'); r.it += dedOf(p.c, 'incomeTax'); r.lt += dedOf(p.c, 'localTax');
    if (p.month < r.first) r.first = p.month; if (p.month > r.last) r.last = p.month;
  });
  return Object.keys(by).map(function (k) { var r = by[k], s = staffOf(k) || {}; r.s = s; r.day = s.payType === 'day';
    r.prevJob = !!(s.hire && s.hire.slice(0, 4) === y && s.hire.slice(5, 7) !== '01'); r.doc = ((s.ye || {})[y]) || {}; return r; })
    .sort(function (a, b) { return String(a.s.no || '').localeCompare(String(b.s.no || '')); });
}
function yeNeed(r) { var d = r.doc; return r.day ? [] : ['pdf', 'fam'].concat(r.prevJob ? ['prev'] : []).filter(function (k) { return !d[k]; }); }
function yeTog(sid, y, k, on) {
  var s = staffOf(sid); if (!s) return; s.ye = s.ye || {}; s.ye[y] = s.ye[y] || {}; s.ye[y][k] = on ? today() : ''; put('staff', s); render();
}
function yeView(y) {
  y = /^\d{4}$/.test(y || '') ? y : yeYear();
  var rs = yeRows(y), reg = rs.filter(function (r) { return !r.day; }), left = reg.filter(function (r) { return yeNeed(r).length; }), w = function (n) { return num(Math.round(n)); };
  var ck = function (r, k) { return '<input type="checkbox" ' + (r.doc[k] ? 'checked ' : '') + 'onchange="yeTog(\'' + r.sid + '\',\'' + y + '\',\'' + k + '\',this.checked)">'; };
  var h = '<div class="card"><h3>' + y + '년 연말정산 준비 <span class="sub">마지막 계산은 세무사</span></h3>' +
    '<ol class="sub" style="margin:4px 0 8px 18px;line-height:1.7">' +
    '<li>1월 15일 뒤 직원에게 홈택스 「연말정산 간소화」 자료(PDF)를 받습니다. 받으면 아래 「간소화 자료」에 표시합니다.</li>' +
    '<li>부양가족이 바뀐 사람(결혼·출생·분가)을 확인합니다. 바뀌면 「개인별 기준」의 가족 수도 고칩니다.</li>' +
    '<li>올해 중간에 들어온 사람은 전 직장 근로소득 원천징수영수증을 받습니다.</li>' +
    '<li>「세무사에게 넘길 표 받기」를 눌러 받은 서류와 함께 세무사에게 보냅니다.</li>' +
    '<li>세무사가 알려 준 정산 세액(더 낼 돈·돌려줄 돈)은 2월 급여의 소득세에 넣습니다. 근로소득 지급명세서는 3월 10일까지 냅니다(세무사).</li></ol>' +
    '<div class="fl">' + fld('귀속 연도', inp('yeY', y, { im: 'numeric' })) + '</div>' +
    '<div class="acts"><button class="btn" onclick="go(\'pay/ye/\'+val(\'yeY\'))">연도 바꾸기</button>' +
    '<button class="btn pri" onclick="yeCsv(\'' + y + '\')">세무사에게 넘길 표 받기</button></div></div>';
  if (!rs.length) return h + '<div class="card">' + empty(y + '년에 마감한 급여가 없습니다. 급여를 마감하면 여기에 모입니다.') + '</div>';
  h += '<div class="card"><h3>직원 ' + reg.length + '명 · 서류 남은 사람 <b>' + left.length + '명</b>' + (rs.length > reg.length ? ' <span class="sub">일용직 ' + (rs.length - reg.length) + '명은 연말정산 대상 아님</span>' : '') + '</h3>' +
    '<table class="t"><thead><tr><th>사번</th><th>이름</th><th class="n">마감한 달</th><th class="n">총급여(과세)</th><th class="n">낸 소득세</th><th>간소화 자료</th><th>부양가족 확인</th><th>전 직장 영수증</th></tr></thead><tbody>' +
    reg.map(function (r) { return '<tr' + (yeNeed(r).length ? '' : ' class="sub"') + '><td>' + esc(r.s.no || '') + '</td><td>' + esc(r.s.name || '') + (r.s.leftAt && r.s.leftAt.slice(0, 4) === y ? ' <span class="sub">퇴사 ' + esc(r.s.leftAt) + '</span>' : '') + '</td><td class="n">' + r.n + '</td><td class="n">' + w(r.taxable) + '</td><td class="n">' + w(r.it) + '</td><td>' + ck(r, 'pdf') + '</td><td>' + ck(r, 'fam') + '</td><td>' + (r.prevJob ? ck(r, 'prev') : '<span class="sub">해당 없음</span>') + '</td></tr>'; }).join('') +
    '</tbody></table><div class="sub" style="margin-top:8px">퇴사한 사람은 그만둘 때 정산(중도 퇴사자 정산)을 했는지 세무사에게 확인합니다. 참고용입니다.</div></div>';
  return h;
}
function yeCsv(y) {
  var rows = [['귀속연도', '사번', '이름', '내외국인', '입사일', '퇴사일', '마감한 달 수', '처음 달', '마지막 달', '지급 합계', '비과세', '총급여(과세)', '국민연금', '건강보험', '장기요양', '고용보험', '낸 소득세', '낸 지방소득세', '공제대상 가족 수', '8~20세 자녀 수', '간소화 자료 받음', '부양가족 확인', '전 직장 영수증', '남은 서류']];
  var nm = { pdf: '간소화 자료', fam: '부양가족 확인', prev: '전 직장 영수증' };
  yeRows(y).filter(function (r) { return !r.day; }).forEach(function (r) { var s = r.s, p = sPay(s);
    rows.push([y, s.no, s.name, s.foreign ? '외국인' : '내국인', s.hire || '', s.leftAt || '', r.n, r.first, r.last, r.gross, r.free, r.taxable, r.np, r.hi, r.ltc, r.ei, r.it, r.lt, p.fam || 1, p.kids || 0, r.doc.pdf || '', r.doc.fam || '', r.prevJob ? (r.doc.prev || '') : '해당 없음', yeNeed(r).map(function (k) { return nm[k]; }).join(' ')]); });
  csvDown('연말정산준비_' + y, rows);
}
function cbYe(q) {   // 젬마봇: 「연말정산 몇 명 남았어」「연말정산 어떻게 해」
  if (!/연말\s*정산/.test(q) || !roleIn('adm ceo')) return null;
  var y = yeYear(), rs = yeRows(y).filter(function (r) { return !r.day; }), left = rs.filter(function (r) { return yeNeed(r).length; });
  var how = '1월 15일 뒤 간소화 자료(PDF) 받기 → 부양가족 바뀐 사람 확인 → 중간 입사자는 전 직장 영수증 → 「세무사에게 넘길 표」와 함께 세무사에게 → 정산 세액은 2월 급여에 넣기';
  return { h: '<b>' + y + '년 연말정산 준비</b><div style="margin-top:4px">' + (rs.length ? '직원 ' + rs.length + '명 중 서류 남은 사람 <b>' + left.length + '명</b>' + (left.length ? ' (' + left.slice(0, 5).map(function (r) { return esc(r.s.name); }).join(', ') + (left.length > 5 ? ' 외' : '') + ')' : '') : '마감한 급여가 아직 없습니다') + '<br><span class="sub">' + how + '</span></div>' + cbLink('pay/ye/' + y) };
}
