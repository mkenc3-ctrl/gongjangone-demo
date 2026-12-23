// 팩토리ONE © 2026 이상호 — 근로시간 계산 (모든 기준은 「기본 설정」 값, 코드에 박지 않음)
// 근거(참고용): 근로기준법 제50조(1일 8시간·1주 40시간), 제56조(연장·야간·휴일 근로 가산). 5인 미만은 가산 의무 없음.
'use strict';
function W() { return S.cfg.work; }
function dt(s) { var d = String(s).slice(0, 10).split('-'), t2 = String(s).slice(11, 16).split(':'); return new Date(+d[0], +d[1] - 1, +d[2], +(t2[0] || 0), +(t2[1] || 0)); }
function at(date, hm) { return dt(date + 'T' + hm); }
function ovl(a1, a2, b1, b2) { var s = Math.max(a1, b1), e = Math.min(a2, b2); return e > s ? (e - s) / 60000 : 0; }
function isHol(d) { return (S.cfg.holWeekdays || []).indexOf(dow(d)) >= 0 || (S.cfg.holidays || []).indexOf(d) >= 0; }
function monday(d) { var w = dow(d); return addDays(d, w === 0 ? -6 : 1 - w); }

// 하루 계산: { open, work, reg(소정 안), ot(연장), night(야간), hol(휴일 전체), hol8(휴일 8시간 안), holOver(휴일 8시간 넘음) }
function attCalc(a) {   // 같은 날·같은 출퇴근 시각은 자료가 바뀔 때(DATA_VER)까지 계산 결과를 다시 씀 (몇 년 치 급여·근태 화면을 빠르게)
  if (!a || !a.in || !a.out || typeof lcFresh !== 'function') return attCalc0(a);
  var m = lcFresh(), c = m.__ac || (m.__ac = {}), k = a.date + '|' + a.in + '|' + a.out, r = c[k];
  if (!r) r = c[k] = attCalc0(a);
  return { open: r.open, work: r.work, reg: r.reg, ot: r.ot, night: r.night, hol: r.hol, hol8: r.hol8, holOver: r.holOver };
}
function attCalc0(a) {
  var z = { open: false, work: 0, reg: 0, ot: 0, night: 0, hol: 0, hol8: 0, holOver: 0 };
  if (!a || !a.in) return z;
  if (!a.out) { z.open = true; return z; }
  var w = W(), inD = dt(a.in), outD = dt(a.out), eff = inD;
  if (w.fromStart) { var st = at(a.date, w.start); if (inD < st) eff = st; }
  if (outD <= eff) return z;
  var brk = 0;
  (w.breaks || []).forEach(function (b) { [0, 1].forEach(function (k) { var d = addDays(a.date, k); brk += ovl(eff, outD, at(d, b[0]), at(d, b[1])); }); });
  var total = (outD - eff) / 60000, work = Math.max(0, total - brk);
  var night = 0;
  [-1, 0, 1].forEach(function (k) {
    var d1 = addDays(a.date, k), d2 = addDays(a.date, k + 1), s = at(d1, w.nightFrom), e = at(w.nightTo > w.nightFrom ? d1 : d2, w.nightTo);
    night += ovl(eff, outD, s, e);
  });
  night = Math.min(night, work);
  var rd = Math.max(1, +w.round || 1);
  if (isHol(a.date)) {
    z.hol = work; z.hol8 = Math.min(work, w.day); z.holOver = work - z.hol8;
  } else {
    z.reg = Math.min(work, w.day); z.ot = Math.floor((work - z.reg) / rd) * rd; work = z.reg + z.ot;
  }
  z.work = Math.round(work); z.night = Math.round(night);
  return z;
}
// 한 사람의 기간 계산 (주 40시간 넘는 소정 시간은 연장으로 옮김). 주는 월요일부터.
function attRange(sid, from, to) {
  var f0 = monday(from), rows = attOfStaff(sid, f0, to);   // 이미 날짜 순
  var wk = '', cum = 0, out = [], wmax = W().week;
  rows.forEach(function (a) {
    var c = attCalc(a), m = monday(a.date);
    if (m !== wk) { wk = m; cum = 0; }
    if (c.reg && cum + c.reg > wmax) { var ex = cum + c.reg - wmax; c.reg -= ex; c.ot += ex; c.wkOt = ex; }
    cum += c.reg;
    if (a.date >= from) out.push({ a: a, c: c });
  });
  return out;
}
function attSum(list) {
  var s = { days: 0, work: 0, reg: 0, ot: 0, night: 0, hol: 0, hol8: 0, holOver: 0 };
  list.forEach(function (x) { if (x.a.in) s.days++; ['work', 'reg', 'ot', 'night', 'hol', 'hol8', 'holOver'].forEach(function (k) { s[k] += x.c[k] || 0; }); });
  return s;
}
// 출퇴근 상태: 아직 퇴근 안 한 기록(밤샘 근무는 다음 날 아침까지 20시간 안)
function attOpen(sid) {
  var lim = Date.now() - 20 * 3600000;
  return attOfStaff(sid).filter(function (a) { return a.staff === sid && a.in && !a.out && dt(a.in).getTime() > lim; }).sort(function (a, b) { return a.in < b.in ? 1 : -1; })[0] || null;
}
function attOn(sid, d) { return attIdx().sd[sid + '|' + d] || null; }
function isoNow() { return nowIso().slice(0, 16); }
