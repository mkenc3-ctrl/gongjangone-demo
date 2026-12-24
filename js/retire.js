// 팩토리ONE © 2026 이상호 — 퇴직금 미리 보기 (2026-12-24, 참고용)
// 1일 평균임금 = 퇴직 전 3개월 임금 총액(+ 1년 상여·연차수당의 3/12) ÷ 그 기간 날수. 통상임금(시급 × 8)보다 적으면 통상임금으로.
// 퇴직금 = 1일 평균임금 × 30일 × 재직일수 ÷ 365. 1년 이상 일한 사람만. 퇴직소득세·퇴직연금(DC·DB)은 따로.
function retMonths(end) {   // 퇴직 전 3개월: 마지막 날이 그 달 말일이면 그 달까지, 아니면 앞 달까지 3개월
  var m = end.slice(0, 7), last = monthEnd(m) === end, out = [], d = pd(m + '-01');
  if (!last) d.setMonth(d.getMonth() - 1);
  for (var i = 0; i < 3; i++) { out.unshift(ymd(d).slice(0, 7)); d.setMonth(d.getMonth() - 1); }
  return out;
}
function retCalc(s, o) {
  o = o || {}; var end = o.end || s.leftAt || today(), hire = s.hire || end;
  var days = dayDiff(hire, end) + 1, ms = retMonths(end), sum = 0, d3 = 0, rows = [];
  ms.forEach(function (m) {
    var a = m + '-01' < hire ? hire : m + '-01', b = monthEnd(m); if (a > b) return;
    var c = payOf(m, s), g = c ? +c.gross || 0 : 0, dd = dayDiff(a, b) + 1; sum += g; d3 += dd; rows.push([m, g, dd]);
  });
  var bonus = Math.round((+o.bonus || 0) * 3 / 12), lpay = Math.round((+o.lpay || 0) * 3 / 12);
  var avg = d3 ? (sum + bonus + lpay) / d3 : 0, ord = hourRate(s) * 8, daily = Math.max(avg, ord);
  var amt = days >= 365 ? Math.floor(daily * 30 * days / 365) : 0;
  return { end: end, hire: hire, days: days, rows: rows, sum: sum, d3: d3, bonus: bonus, lpay: lpay, avg: avg, ord: ord, daily: daily, useOrd: ord > avg, ok: days >= 365, amt: amt };
}
var RET = {};
function retView(sid) {
  var s = staffOf(sid); if (!s) return { title: '퇴직금', html: empty('없는 직원입니다'), back: 'pay' };
  var o = RET[sid] || (RET[sid] = { end: s.leftAt || today(), bonus: 0, lpay: 0 }), r = retCalc(s, o), w = function (n) { return num(Math.round(n)) + '원'; };
  var h = '<div class="card"><h3>' + esc(s.name) + ' 퇴직금 미리 보기 <span class="sub">참고용</span></h3>' +
    '<div class="fl">' + fld('마지막 근무일', inp('rtE', o.end, { type: 'date' })) + fld('최근 1년 상여금 합계 (원)', inp('rtB', o.bonus || '', { im: 'numeric', ph: '없으면 비움' }), { hint: '3/12만 평균임금에 더함' }) +
    fld('최근 1년 받은 연차수당 (원)', inp('rtL', o.lpay || '', { im: 'numeric', ph: '없으면 비움' }), { hint: '3/12만 더함' }) + '</div>' +
    '<div class="acts"><button class="btn pri" onclick="retGo(\'' + sid + '\')">다시 계산</button></div></div>';
  h += '<div class="card"><h3>' + (r.ok ? '퇴직금 약 <b>' + w(r.amt) + '</b>' : '퇴직금 대상 아님') + '</h3>' +
    (r.ok ? '' : '<div class="note w">재직 ' + num(r.days) + '일 — 1년(365일) 이상 일해야 퇴직금이 생깁니다.</div>') +
    '<table class="t"><tbody>' +
    '<tr><td>입사일 ~ 마지막 근무일</td><td class="n">' + esc(r.hire) + ' ~ ' + esc(r.end) + ' (' + num(r.days) + '일)</td></tr>' +
    r.rows.map(function (x) { return '<tr><td class="sub">' + x[0] + ' 급여 (' + x[2] + '일)</td><td class="n">' + w(x[1]) + '</td></tr>'; }).join('') +
    (r.bonus ? '<tr><td class="sub">상여 3/12</td><td class="n">' + w(r.bonus) + '</td></tr>' : '') + (r.lpay ? '<tr><td class="sub">연차수당 3/12</td><td class="n">' + w(r.lpay) + '</td></tr>' : '') +
    '<tr><td>1일 평균임금 (' + num(r.d3) + '일로 나눔)</td><td class="n">' + w(r.avg) + '</td></tr>' +
    '<tr><td>1일 통상임금 (시급 × 8시간)</td><td class="n">' + w(r.ord) + '</td></tr>' +
    '<tr class="sum"><td>계산에 쓴 1일 임금' + (r.useOrd ? ' (통상임금이 더 많아 통상임금)' : '') + '</td><td class="n">' + w(r.daily) + '</td></tr>' +
    '<tr class="sum"><td>퇴직금 = 1일 임금 × 30일 × ' + num(r.days) + '일 ÷ 365</td><td class="n">' + w(r.amt) + '</td></tr></tbody></table>' +
    '<div class="sub" style="margin-top:8px">참고용입니다. 달 중간에 그만두면 앞 3달 급여로 어림합니다(법은 마지막 날 전 3개월 날짜 그대로). 퇴직소득세는 빼지 않았습니다. 퇴직연금(DC·DB)에 든 사람은 금융회사 계산을 따릅니다. 퇴직한 날부터 14일 안에 주는 것이 원칙입니다(근로자퇴직급여 보장법). 실제 지급 전에 세무사·노무사와 확인하세요.</div></div>';
  return { title: '퇴직금 · ' + esc(s.name), html: h, back: 'pay/base' };
}
function retGo(sid) { RET[sid] = { end: val('rtE') || today(), bonus: +String(val('rtB')).replace(/[^\d]/g, '') || 0, lpay: +String(val('rtL')).replace(/[^\d]/g, '') || 0 }; render(); }
(function () {   // 급여 화면에 「pay/ret/직원」 길 더하기
  var v0 = V.pay; V.pay = function (arg) { var a = String(arg || '').split('/'); return a[0] === 'ret' ? retView(a[1]) : v0(arg); };
})();
