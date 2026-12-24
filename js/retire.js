// 팩토리ONE © 2026 이상호 — 퇴직금 미리 보기 (2026-12-24, 참고용)
// 1일 평균임금 = 퇴직 전 3개월 임금 총액(+ 1년 상여·연차수당의 3/12) ÷ 그 기간 날수. 통상임금(시급 × 8)보다 적으면 통상임금으로.
// 퇴직금 = 1일 평균임금 × 30일 × 재직일수 ÷ 365. 1년 이상 일한 사람만. 퇴직소득세는 retTax(참고용), 퇴직연금(DC·DB)은 따로.
function retYears(hire, end) {   // 근속연수: 1년 안 되는 끝수는 1년으로 셈
  var a = pd(hire), b = pd(end); b.setDate(b.getDate() + 1);
  var n = b.getFullYear() - a.getFullYear(), c = new Date(a); c.setFullYear(a.getFullYear() + n);
  if (c > b) { n--; c.setFullYear(a.getFullYear() + n); }
  return Math.max(1, n + (c < b ? 1 : 0));
}
function retBaseTax(x) {   // 기본세율 (2023년부터)
  var T = [[14e6, 0, .06], [5e7, 84e4, .15], [8.8e7, 624e4, .24], [1.5e8, 1536e4, .35], [3e8, 3706e4, .38], [5e8, 9406e4, .40], [1e9, 17406e4, .42], [Infinity, 38406e4, .45]], lo = 0;
  for (var i = 0; i < T.length; i++) { if (x <= T[i][0]) return T[i][1] + (x - lo) * T[i][2]; lo = T[i][0]; }
}
function retTax(amt, n) {   // 퇴직소득세 (참고용): 근속연수공제 → 환산급여 → 환산급여공제 → 기본세율 × 근속연수 ÷ 12
  if (!(amt > 0)) return { n: n, dedY: 0, conv: 0, dedC: 0, base: 0, tax: 0, ltax: 0 };
  var dy = n <= 5 ? 1e6 * n : n <= 10 ? 5e6 + 2e6 * (n - 5) : n <= 20 ? 15e6 + 25e5 * (n - 10) : 4e7 + 3e6 * (n - 20);
  dy = Math.min(dy, amt);
  var cv = (amt - dy) * 12 / n;
  var dc = cv <= 8e6 ? cv : cv <= 7e7 ? 8e6 + (cv - 8e6) * .6 : cv <= 1e8 ? 4520e4 + (cv - 7e7) * .55 : cv <= 3e8 ? 6170e4 + (cv - 1e8) * .45 : 15170e4 + (cv - 3e8) * .35;
  var base = Math.max(0, cv - dc), tax = Math.floor(retBaseTax(base) * n / 12);
  return { n: n, dedY: dy, conv: cv, dedC: dc, base: base, tax: tax, ltax: Math.floor(tax / 10) };
}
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
  var yrs = retYears(hire, end), tx = retTax(amt, yrs);
  return { yrs: yrs, tx: tx, net: amt - tx.tax - tx.ltax, end: end, hire: hire, days: days, rows: rows, sum: sum, d3: d3, bonus: bonus, lpay: lpay, avg: avg, ord: ord, daily: daily, useOrd: ord > avg, ok: days >= 365, amt: amt };
}
var RET = {};
function retView(sid) {
  var s = staffOf(sid); if (!s) return { title: '퇴직금', html: empty('없는 직원입니다'), back: 'pay' };
  var o = RET[sid] || (RET[sid] = { end: s.leftAt || today(), bonus: 0, lpay: 0 }), r = retCalc(s, o), w = function (n) { return num(Math.round(n)) + '원'; };
  var h = '<div class="card"><h3>' + esc(s.name) + ' 퇴직금 미리 보기 <span class="sub">참고용</span></h3>' +
    '<div class="fl">' + fld('마지막 근무일', inp('rtE', o.end, { type: 'date' })) + fld('최근 1년 상여금 합계 (원)', inp('rtB', o.bonus || '', { im: 'numeric', ph: '없으면 비움' }), { hint: '3/12만 평균임금에 더함' }) +
    fld('최근 1년 받은 연차수당 (원)', inp('rtL', o.lpay || '', { im: 'numeric', ph: '없으면 비움' }), { hint: '3/12만 더함' }) + '</div>' +
    '<div class="acts"><button class="btn pri" onclick="retGo(\'' + sid + '\')">다시 계산</button></div></div>';
  var rp0 = byId('retpay', 'rp_' + sid);
  if (rp0) h += '<div class="note">' + esc(rp0.paid) + '에 퇴직금 ' + num(rp0.amt) + '원 지급 기록 (퇴직소득세 ' + num(rp0.tax) + '원 · 지방 ' + num(rp0.ltax) + '원) — 그 달 원천세 자료에 들어갑니다. <a onclick="retUnpay(\'' + sid + '\')">기록 지우기</a></div>';
  h += '<div class="card"><h3>' + (r.ok ? '퇴직금 약 <b>' + w(r.amt) + '</b>' : '퇴직금 대상 아님') + '</h3>' +
    (r.ok ? '' : '<div class="note w">재직 ' + num(r.days) + '일 — 1년(365일) 이상 일해야 퇴직금이 생깁니다.</div>') +
    '<table class="t"><tbody>' +
    '<tr><td>입사일 ~ 마지막 근무일</td><td class="n">' + esc(r.hire) + ' ~ ' + esc(r.end) + ' (' + num(r.days) + '일)</td></tr>' +
    r.rows.map(function (x) { return '<tr><td class="sub">' + x[0] + ' 급여 (' + x[2] + '일)</td><td class="n">' + w(x[1]) + '</td></tr>'; }).join('') +
    (r.bonus ? '<tr><td class="sub">상여 3/12</td><td class="n">' + w(r.bonus) + '</td></tr>' : '') + (r.lpay ? '<tr><td class="sub">연차수당 3/12</td><td class="n">' + w(r.lpay) + '</td></tr>' : '') +
    '<tr><td>1일 평균임금 (' + num(r.d3) + '일로 나눔)</td><td class="n">' + w(r.avg) + '</td></tr>' +
    '<tr><td>1일 통상임금 (시급 × 8시간)</td><td class="n">' + w(r.ord) + '</td></tr>' +
    '<tr class="sum"><td>계산에 쓴 1일 임금' + (r.useOrd ? ' (통상임금이 더 많아 통상임금)' : '') + '</td><td class="n">' + w(r.daily) + '</td></tr>' +
    '<tr class="sum"><td>퇴직금 = 1일 임금 × 30일 × ' + num(r.days) + '일 ÷ 365</td><td class="n">' + w(r.amt) + '</td></tr>' +
    (r.ok ? '<tr><td class="sub">근속연수 (1년 안 되는 끝수는 1년)</td><td class="n">' + r.yrs + '년</td></tr>' +
    '<tr><td class="sub">근속연수공제</td><td class="n">' + w(r.tx.dedY) + '</td></tr>' +
    '<tr><td class="sub">환산급여 = (퇴직금 − 근속연수공제) × 12 ÷ ' + r.yrs + '</td><td class="n">' + w(Math.floor(r.tx.conv)) + '</td></tr>' +
    '<tr><td class="sub">환산급여공제</td><td class="n">' + w(Math.floor(r.tx.dedC)) + '</td></tr>' +
    '<tr><td class="sub">과세표준</td><td class="n">' + w(Math.floor(r.tx.base)) + '</td></tr>' +
    '<tr><td>퇴직소득세 (기본세율 × ' + r.yrs + ' ÷ 12)</td><td class="n">' + w(r.tx.tax) + '</td></tr>' +
    '<tr><td>지방소득세 (10%)</td><td class="n">' + w(r.tx.ltax) + '</td></tr>' +
    '<tr class="sum"><td>세금 뗀 뒤 받는 돈 (어림)</td><td class="n">' + w(r.net) + '</td></tr>' : '') + '</tbody></table>' +
    '<div class="sub" style="margin-top:8px">참고용입니다. 달 중간에 그만두면 앞 3달 급여로 어림합니다(법은 마지막 날 전 3개월 날짜 그대로). 퇴직소득세는 2023년부터 쓰는 공제·세율로 어림했고, 퇴직연금 계좌로 받으면(과세이연) 그때 떼지 않습니다. 실제 원천징수는 세무사 확인. 퇴직연금(DC·DB)에 든 사람은 금융회사 계산을 따릅니다. 퇴직한 날부터 14일 안에 주는 것이 원칙입니다(근로자퇴직급여 보장법). 실제 지급 전에 세무사·노무사와 확인하세요.</div></div>';
  if (r.ok && !rp0 && roleIn('adm ceo')) h += '<div class="card noprint"><h3>실제로 줬으면 기록</h3><div class="fl">' + fld('지급한 날', inp('rtP', today(), { type: 'date' })) + fld('실제 준 퇴직금 (원)', inp('rtA', r.amt, { im: 'numeric' }), { hint: '세무사가 바꿨으면 그 값' }) + fld('뗀 퇴직소득세 (원)', inp('rtT', r.tx.tax, { im: 'numeric' }), { hint: '퇴직연금 계좌로 보냈으면 0' }) + '</div><div class="acts"><button class="btn" onclick="retPay(\'' + sid + '\')">지급 기록 남기기</button></div><div class="sub">기록하면 그 달 세무사 묶음의 원천세 자료(퇴직소득 A20)와 퇴직소득 자료에 들어갑니다.</div></div>';
  return { title: '퇴직금 · ' + esc(s.name), html: h, back: 'pay/base' };
}
function retPay(sid) {
  var s = staffOf(sid); if (!s || !roleIn('adm ceo')) return;
  var n = function (id) { return +String(val(id) || '').replace(/[^\d]/g, '') || 0; }, r = retCalc(s, RET[sid] || {}), d = val('rtP') || today(), a = n('rtA'), t = n('rtT');
  if (!(a > 0)) { toast('준 퇴직금을 넣어 주세요'); return; }
  put('retpay', { id: 'rp_' + sid, staff: sid, paid: d, month: d.slice(0, 7), end: r.end, days: r.days, yrs: r.yrs, amt: a, tax: t, ltax: Math.floor(t / 10) });
  chg('retpay', 'rp_' + sid, '퇴직금 지급 기록 ' + s.name + ' ' + num(a) + '원'); toast('기록했습니다'); render();
}
function retUnpay(sid) { var x = byId('retpay', 'rp_' + sid); if (!x || !confirm('퇴직금 지급 기록을 지울까요?')) return; x.del = true; put('retpay', x); render(); }
function retGo(sid) { RET[sid] = { end: val('rtE') || today(), bonus: +String(val('rtB')).replace(/[^\d]/g, '') || 0, lpay: +String(val('rtL')).replace(/[^\d]/g, '') || 0 }; render(); }
(function () {   // 급여 화면에 「pay/ret/직원」 길 더하기
  var v0 = V.pay; V.pay = function (arg) { var a = String(arg || '').split('/'); return a[0] === 'ret' ? retView(a[1]) : v0(arg); };
})();
