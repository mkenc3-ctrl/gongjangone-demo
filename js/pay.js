// 팩토리ONE © 2026 이상호 — 급여 (급여대장·공제·임금명세서)
// 근태 집계(출퇴근 기록) → 기본급·주휴·연장·야간·휴일 → 수당·상여 → 4대보험·소득세·숙식비 공제 → 실지급 → 마감 → 명세서(다국어)·회계용 CSV·이체 목록
// 요율·상하한·비과세 한도·간이세액표는 모두 「급여 → 요율·세액표」에서 관리자가 넣음 (코드에 고정하지 않음). 기본값은 예시.
'use strict';
var PY = { m: '' };
function payCfg() { return S.cfg.pay || {}; }
function f10(n) { return Math.floor((n || 0) / 10) * 10; }
function prevMonth() { var d = pd(today()); d.setDate(1); d.setMonth(d.getMonth() - 1); return ymd(d).slice(0, 7); }
function payMon(m) { return byId('paymon', 'pm' + m) || { id: 'pm' + m, month: m, status: 'draft' }; }
function payRowOf(m, sid) { return byId('pay', 'py' + m + '_' + sid); }
function payStaff(m) {
  var a = m + '-01', b = monthEnd(m);
  return L('staff').filter(function (s) { return s.pos !== '대표' && (s.hire || '') <= b && (s.status !== 'off' || (s.leftAt || '9999') >= a); }).sort(function (x, y) { return x.no < y.no ? -1 : 1; });
}
function sPay(s) { return s.pay || {}; }
function payTypeName(s) { return s.payType === 'hour' ? '시급' : s.payType === 'day' ? '일당' : '월급'; }
// 일용근로소득세 (소득세법 제47조·제59조): 하루 지급액에서 15만 원 빼고 6%, 그 세액의 55% 공제 → 하루 (지급액 − 15만) × 2.7%
function dayTax(pays) { var t = 0; pays.forEach(function (v) { t += Math.max(0, v - 150000) * 0.06 * 0.45; }); t = Math.floor(t / 10) * 10; return t < 1000 ? 0 : t; }
function hourRate(s) { return s.payType === 'hour' ? +s.wage || 0 : s.payType === 'day' ? Math.round((+s.wage || 0) / 8) : Math.round((+s.wage || 0) / (payCfg().monthHours || 209)); }
function hh(min) { return Math.round(min / 6) / 10; }

/* ---------- 한 사람 한 달 계산 ---------- */
function payCalc(s, m) {
  var c = payCfg(), w = W(), five = S.cfg.over5 !== false, ex = payRowOf(m, s.id) || {}, sp = sPay(s);
  var a = m + '-01', b = monthEnd(m), to = m === monthOf(today()) ? today() : b;
  var r2 = attRange(s.id, a, to), sm = attSum(r2), rate = hourRate(s), L1 = [], warn = [];
  var plv = c.paidLeave || {}, lvMin = 0, lvTxt = {};
  r2.forEach(function (x) { if (x.a.leave && plv[x.a.leave]) { lvMin += plv[x.a.leave]; lvTxt[x.a.leave] = (lvTxt[x.a.leave] || 0) + 1; } });
  var open = r2.filter(function (x) { return x.a.in && !x.a.out; }).length; if (open) warn.push('퇴근 기록 없음 ' + open + '건');
  var base = 0, juhyu = 0, lvPay = 0, baseHow = '';
  if (s.payType === 'hour') {
    base = Math.round(sm.reg / 60 * rate); baseHow = hh(sm.reg) + '시간 × ' + num(rate) + '원';
    if (lvMin) { lvPay = Math.round(lvMin / 60 * rate); }
    if (c.juhyu !== false) {   // 주휴: 일요일이 이 달에 있는 주, 주 소정 15시간 이상·정해진 날 모두 나옴
      var jm = 0, jw = 0;
      for (var mo = monday(a); mo <= b; mo = addDays(mo, 7)) {
        var su = addDays(mo, 6); if (su < a || su > b || su > today()) continue;
        var wk = attRange(s.id, mo, su), reg = 0, need = 0, got = 0;
        wk.forEach(function (x) { reg += x.c.reg || 0; if (x.a.leave && plv[x.a.leave]) reg += plv[x.a.leave]; });
        for (var k = 0; k < 5; k++) { var d = addDays(mo, k); if (isHol(d) || d < (s.hire || '') || (s.leftAt && d > s.leftAt)) continue; need++; if (wk.some(function (x) { return x.a.date === d && (x.a.in || (x.a.leave && plv[x.a.leave])); })) got++; }
        if (reg >= 900 && got >= need && need > 0) { jm += Math.min(reg, 2400) / 2400 * 480; jw++; }
      }
      juhyu = Math.round(jm / 60 * rate); if (jw) L1.push(['주휴수당', juhyu, jw + '주 × 하루치(주 소정시간 비례) ' + hh(jm) + '시간 × ' + num(rate) + '원', 'weeklyHol']);
    }
  } else if (s.payType === 'day') {   // 일당: 나온 날 × 일당 (유급휴가·주휴 없음)
    var wd = r2.filter(function (x) { return x.a.in; }).length; base = wd * (+s.wage || 0); baseHow = wd + '일 × 일당 ' + num(s.wage) + '원'; lvPay = 0;
    if (wd >= 15) warn.push('한 달 15일 넘게 일함 — 계속 일하면 상용직으로 볼 수 있음(주휴·연차·퇴직금). 노무사 확인');
  } else {
    var md = monthDays(m).length, from = s.hire > a ? s.hire : a, upto = s.leftAt && s.leftAt < b ? s.leftAt : b, days = dayDiff(from, upto) + 1;
    base = days >= md ? +s.wage : Math.round(+s.wage * days / md); baseHow = days >= md ? '월급' : '월급 ' + num(s.wage) + ' × ' + days + '/' + md + '일 (일할)';
  }
  L1.unshift(['기본급', base, baseHow, 'basePay']);
  if (lvPay) L1.push(['유급휴가', lvPay, Object.keys(lvTxt).map(function (k) { return k + ' ' + lvTxt[k] + '일'; }).join(', ') + ' · ' + hh(lvMin) + '시간 × ' + num(rate) + '원', 'paidLv']);
  var pOt = five ? 1 + w.rOt / 100 : 1, pN = five ? w.rNight / 100 : 0, pH = five ? 1 + w.rHol / 100 : 1, pH8 = five ? 1 + w.rHol8 / 100 : 1;
  var otPay = Math.round(sm.ot / 60 * rate * pOt), nPay = Math.round(sm.night / 60 * rate * pN), hPay = Math.round(sm.hol8 / 60 * rate * pH + sm.holOver / 60 * rate * pH8);
  if (otPay) L1.push(['연장근로수당', otPay, hh(sm.ot) + '시간 × ' + num(rate) + '원 × ' + pOt, 'otPay']);
  if (nPay) L1.push(['야간근로수당', nPay, hh(sm.night) + '시간 × ' + num(rate) + '원 × ' + pN + ' (가산분)', 'nightPay']);
  if (hPay) L1.push(['휴일근로수당', hPay, hh(sm.hol8) + '시간 × ' + pH + (sm.holOver ? ' + ' + hh(sm.holOver) + '시간 × ' + pH8 : '') + ' × ' + num(rate) + '원', 'holPay']);
  var allow = 0, tfA = 0;
  (c.allow || []).forEach(function (al) { var v = +((sp.allow || {})[al.name]) || 0; if (!v) return; allow += v; if (al.taxFree) tfA += Math.min(v, +al.cap || v); L1.push([al.name, v, al.taxFree ? '비과세 한도 ' + num(al.cap || v) + '원' : '매월 고정', 'allowance']); });
  (ex.add || []).forEach(function (x) { if (+x.amt) L1.push([x.name || '기타 지급', +x.amt, x.how || '이번 달', 'bonus']); });
  var addAmt = (ex.add || []).reduce(function (q, x) { return q + (+x.amt || 0); }, 0);
  var gross = base + juhyu + lvPay + otPay + nPay + hPay + allow + addAmt;
  // 생산직 연장·야간·휴일 수당 비과세 (월정액급여·연간 한도는 설정값)
  var otTf = 0, fixed = base + juhyu + lvPay + allow;
  if (c.otFree && sp.prod && fixed <= (+c.otFreeCap || 0)) {
    var used = L('pay').filter(function (p) { return p.staff === s.id && p.month < m && p.month.slice(0, 4) === m.slice(0, 4) && p.c; }).reduce(function (q, p) { return q + (p.c.otTf || 0); }, 0);
    otTf = Math.max(0, Math.min(otPay + nPay + hPay, (+c.otFreeYear || 0) - used));
  }
  var taxFree = tfA + otTf, taxable = Math.max(0, gross - taxFree), insB = +sp.insBase || taxable;
  var dayX = s.payType === 'day' && !sp.dayIns;
  if (s.payType === 'day' && !sp.dayIns && r2.filter(function (x) { return x.a.in; }).length >= 8) warn.push('이 달 8일 이상 일함 — 1개월 넘게 이어지면 국민연금·건강보험 가입 대상일 수 있음');
  var np = sp.npEx || dayX ? 0 : f10(Math.min(Math.max(insB, +c.npMin || 0), +c.npMax || insB) * (+c.np || 0) / 100);
  var hi = sp.hiEx || dayX ? 0 : f10(insB * (+c.hi || 0) / 100), ltc = sp.hiEx || dayX ? 0 : f10(hi * (+c.ltc || 0) / 100), ei = sp.eiEx ? 0 : f10(insB * (+c.ei || 0) / 100);
  var itax = 0, itHow = '';
  if (ex.itax !== undefined && ex.itax !== '') { itax = +ex.itax; itHow = '이번 달 직접 입력'; }
  else if (sp.itax !== undefined && sp.itax !== '') { itax = +sp.itax; itHow = '매월 고정 (개인별 기준)'; }
  else if (s.payType === 'day') { var dps = r2.filter(function (x) { return x.a.in; }).map(function (x) { var c2 = x.c || {}; return (+s.wage || 0) + Math.round((c2.ot || 0) / 60 * rate * pOt + (c2.night || 0) / 60 * rate * pN + ((c2.hol8 || 0) / 60 * rate * pH + (c2.holOver || 0) / 60 * rate * pH8)); }); itax = dayTax(dps); itHow = '일용근로소득 (하루 지급액 − 15만 원) × 2.7% · ' + dps.length + '일 합계' + (itax ? '' : ' (1천 원 미만은 떼지 않음)'); }
  else { var tb = taxLookup(taxable, sp.fam || 1); if (tb == null) { warn.push(L('taxtbl').length ? '간이세액표 범위 밖 — 소득세 직접 입력' : '간이세액표 없음 — 소득세 0원'); } else { var kd = taxKidDed(sp.kids); itax = f10(Math.max(0, tb - kd) * (+sp.taxRate || 100) / 100); itHow = '간이세액표 · 공제대상 가족 ' + (sp.fam || 1) + '명' + (kd ? ' · 8~20세 자녀 ' + sp.kids + '명 −' + num(kd) + '원' : '') + ((+sp.taxRate || 100) !== 100 ? ' · ' + sp.taxRate + '%' : ''); } }
  var ltax = f10(itax * (+c.localTax || 0) / 100);
  var fd = L('fdeduct').filter(function (x) { return x.staff === s.id && x.month === m && x.consent; }), fdA = fd.reduce(function (q, x) { return q + (+x.amount || 0); }, 0);
  var D = [['국민연금', np, dayX ? '일용직 (가입 안 함)' : sp.npEx ? '적용 제외' : '기준 ' + num(Math.min(Math.max(insB, +c.npMin || 0), +c.npMax || insB)) + ' × ' + c.np + '%', 'natPension'], ['건강보험', hi, dayX ? '일용직 (가입 안 함)' : sp.hiEx ? '적용 제외' : num(insB) + ' × ' + c.hi + '%', 'healthIns'], ['장기요양보험', ltc, '건강보험료 × ' + c.ltc + '%', 'ltcIns'], ['고용보험', ei, sp.eiEx ? '적용 제외' : num(insB) + ' × ' + c.ei + '%', 'empIns'], ['소득세', itax, itHow, 'incomeTax'], ['지방소득세', ltax, '소득세 × ' + c.localTax + '%', 'localTax']];
  fd.forEach(function (x) { D.push([x.kind || '숙식비', +x.amount, '근로자 동의 공제', 'dormFee']); });
  (ex.ded || []).forEach(function (x) { if (+x.amt) D.push([x.name || '기타 공제', +x.amt, x.how || '이번 달', 'otherDed']); });
  if (+ex.yeTax) { var yl = ex.yeLocal != null && ex.yeLocal !== '' ? +ex.yeLocal : Math.trunc(+ex.yeTax / 10); D.push(['연말정산 소득세', +ex.yeTax, +ex.yeTax < 0 ? '세무사 정산 — 돌려줌' : '세무사 정산 — 더 뗌', 'yeTax'], ['연말정산 지방소득세', yl, '정산 소득세의 10%', 'yeLocal']); }
  var dedT = D.reduce(function (q, x) { return q + (+x[1] || 0); }, 0);
  if (s.payType === 'hour' && rate < (+S.cfg.minWage || 0)) warn.push('시급이 설정 최저임금보다 낮음');
  if (s.payType === 'day' && rate < (+S.cfg.minWage || 0)) warn.push('일당 ÷ 8시간이 최저임금보다 낮음');
  if (s.payType === 'month' && rate < (+S.cfg.minWage || 0)) warn.push('월급 ÷ ' + (c.monthHours || 209) + '시간이 최저임금보다 낮음');
  if (s.foreign && !sp.npEx && !sp.npOk) warn.push('외국인 국민연금 적용 여부 확인');
  return { staff: s.id, rate: rate, days: sm.days, min: { reg: sm.reg, ot: sm.ot, night: sm.night, hol8: sm.hol8, holOver: sm.holOver, lv: lvMin }, earn: L1, ded: D, gross: gross, taxFree: taxFree, otTf: otTf, taxable: taxable, dedT: dedT, net: gross - dedT, warn: warn, memo: ex.memo || '' };
}
function payOf(m, s) { var p = payRowOf(m, s.id); return p && p.c && payMon(m).status === 'closed' ? p.c : payCalc(s, m); }
function earnOf(c, k) { return c.earn.filter(function (x) { return x[3] === k; }).reduce(function (q, x) { return q + x[1]; }, 0); }
function dedOf(c, k) { return c.ded.filter(function (x) { return x[3] === k; }).reduce(function (q, x) { return q + x[1]; }, 0); }

/* ---------- 간이세액표 (국세청 표를 붙여 넣음: 월급여 이상·미만(천원), 가족 1~11명 세액(원)) ---------- */
function taxKidDed(n) {   // 8세 이상 20세 이하 자녀 세액공제 (2026-03-01부터: 1명 20,830 · 2명 45,830 · 3명부터 1명당 33,330 더함). 요율 화면에서 고칠 수 있음
  n = Math.max(0, Math.floor(+n || 0)); if (!n) return 0; var c = payCfg(), k1 = c.kid1 != null ? +c.kid1 : 20830, k2 = c.kid2 != null ? +c.kid2 : 45830, kn = c.kidN != null ? +c.kidN : 33330;
  return n === 1 ? k1 : k2 + (n - 2) * kn;
}
function taxLookup(taxable, fam) {
  var t2 = byId('taxtbl', 'taxtbl'); if (!t2 || !t2.rows || !t2.rows.length) return null;
  var k = Math.floor(taxable / 1000), f = Math.min(11, Math.max(1, fam || 1));
  if (k < t2.rows[0][0]) return 0;
  var r = t2.rows.find(function (x) { return k >= x[0] && k < x[1]; }); if (!r) return null;
  return +r[2][f - 1] || 0;
}

/* ---------- 화면 ---------- */
V.pay = function (arg) {
  arg = arg || ''; var a = arg.split('/');
  if (a[0] === 'p') return payPerson(a[1], a[2]);
  if (a[0] === 'slip') return paySlipView(a[1], a[2] ? [a[2]] : null, 'pay/m/' + a[1]);
  if (a[0] === 'print') return payLedgerPrint(a[1]);
  var tab = a[0] || 'm', tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'pay/' + k + '\')">' + lb + '</a>'; };
  var h = '<div class="tabs">' + tb('m', '월 급여대장') + tb('base', '개인별 기준') + tb('rate', '요율·세액표') + tb('year', '연간 합계') + (typeof yeView === 'function' ? tb('ye', '연말정산') : '') + '</div>';
  h += tab === 'base' ? payBase() : tab === 'rate' ? payRate() : tab === 'year' ? payYear(a[1]) : tab === 'ye' && typeof yeView === 'function' ? yeView(a[1]) : payMonth(a[1] || PY.m || prevMonth());
  return { title: '급여', html: h };
};
function payMonth(m) {
  PY.m = m; var pm = payMon(m), closed = pm.status === 'closed', st = payStaff(m), rows = st.map(function (s) { return { s: s, c: payOf(m, s) }; });
  var T = rows.reduce(function (q, x) { q.g += x.c.gross; q.d += x.c.dedT; q.n += x.c.net; return q; }, { g: 0, d: 0, n: 0 }), wn = rows.map(function (x) { return { s: x.s, w: x.c.warn.filter(function (w) { return !/간이세액표 없음/.test(w); }) }; }).filter(function (x) { return x.w.length; });
  var h = '<div class="bar"><input type="month" value="' + m + '" onchange="go(\'pay/m/\'+this.value)" style="width:auto"><button class="btn" onclick="go(\'pay/m/' + monthPrev(m, -1) + '\')">' + ic('back') + '전달</button>' + (m < monthOf(today()) ? '<button class="btn" onclick="go(\'pay/m/' + monthPrev(m, 1) + '\')">다음 달</button>' : '') +
    (closed ? '<span class="tag ok">마감 · ' + esc((pm.closedAt || '').slice(0, 10)) + ' ' + esc(userName(pm.closedBy)) + '</span>' : '<span class="tag warn">계산 중 (근태가 바뀌면 같이 바뀜)</span>') + '<span class="sp"></span>' +
    (closed ? '<button class="btn" onclick="payReopen(\'' + m + '\')">마감 풀기</button>' : '<button class="btn pri" onclick="payClose(\'' + m + '\')">' + ic('lock') + '급여 마감</button>') + '</div>';
  h += '<div class="bar"><button class="btn" onclick="go(\'pay/print/' + m + '\')">' + ic('print') + '급여대장 인쇄</button><button class="btn" onclick="go(\'pay/slip/' + m + '\')">' + ic('print') + '명세서 모두 인쇄</button><button class="btn" onclick="payCsv(\'' + m + '\')">' + ic('down') + '회계·세무사용 CSV</button><button class="btn" onclick="payBankCsv(\'' + m + '\')">' + ic('lock') + '이체 목록 (금고)</button><button class="btn" onclick="payInsCsv(\'' + m + '\')">' + ic('down') + '4대보험 대조 CSV</button><button class="btn" onclick="go(\'attsum/' + m + '\')">' + ic('chart') + '근태 집계</button></div>';
  h += '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))"><div class="card">' + kpi('인원', rows.length + '<small>명</small>', '내국인 ' + rows.filter(function (x) { return !x.s.foreign; }).length + ' · 외국인 ' + rows.filter(function (x) { return x.s.foreign; }).length) + '</div><div class="card">' + kpi('지급 합계', num(Math.round(T.g / 10000)) + '<small>만원</small>', won(T.g)) + '</div><div class="card">' + kpi('공제 합계', num(Math.round(T.d / 10000)) + '<small>만원</small>', won(T.d)) + '</div><div class="card">' + kpi('실지급 합계', num(Math.round(T.n / 10000)) + '<small>만원</small>', '지급일 ' + payDate(m)) + '</div></div>';
  if (!byId('taxtbl', 'taxtbl')) h += '<div class="note w">간이세액표가 없습니다. 「요율·세액표」 탭에서 국세청 간이세액표를 붙여 넣거나, 개인별 기준에서 소득세를 직접 넣어 주세요. 지금은 소득세가 0원으로 계산됩니다.</div>';
  if (wn.length) h += '<div class="note w"><b>확인할 것 ' + wn.length + '명</b> — ' + wn.slice(0, 8).map(function (x) { return esc(x.s.name) + ': ' + x.w.map(esc).join(', '); }).join(' / ') + (wn.length > 8 ? ' 외' : '') + '</div>';
  var cols = ['기본급', '주휴·휴가', '연장·야간·휴일', '수당', '상여·기타', '지급계', '국민연금', '건강·요양', '고용', '소득세', '지방세', '숙식·기타', '공제계', '실지급'];
  h += '<div class="card" style="margin-top:14px"><div class="tw"><table class="t"><thead><tr><th>사번</th><th>이름</th><th>' + LW() + '</th><th class="n">시간(소정/연장)</th>' + cols.map(function (c2) { return '<th class="n">' + c2 + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
    rows.map(function (x) { var c = x.c, s = x.s; return '<tr style="cursor:pointer" onclick="go(\'pay/p/' + m + '/' + s.id + '\')"><td class="sub">' + esc(s.no) + '</td><td><b>' + esc(s.name) + '</b>' + (s.foreign ? ' <span class="tag">' + esc(s.nat || '외국인') + '</span>' : '') + (c.warn.some(function (w) { return !/간이세액표 없음/.test(w); }) ? ' <span class="tag bad">!</span>' : '') + '</td><td class="sub">' + esc(lineName(s.ln)) + '</td><td class="n sub">' + hh(c.min.reg) + ' / ' + hh(c.min.ot) + '</td>' +
      [earnOf(c, 'basePay'), earnOf(c, 'weeklyHol') + earnOf(c, 'paidLv'), earnOf(c, 'otPay') + earnOf(c, 'nightPay') + earnOf(c, 'holPay'), earnOf(c, 'allowance'), earnOf(c, 'bonus')].map(function (v) { return '<td class="n">' + (v ? num(v) : '') + '</td>'; }).join('') + '<td class="n"><b>' + num(c.gross) + '</b></td>' +
      [dedOf(c, 'natPension'), dedOf(c, 'healthIns') + dedOf(c, 'ltcIns'), dedOf(c, 'empIns'), dedOf(c, 'incomeTax'), dedOf(c, 'localTax'), dedOf(c, 'dormFee') + dedOf(c, 'otherDed') + dedOf(c, 'yeTax') + dedOf(c, 'yeLocal')].map(function (v) { return '<td class="n">' + (v ? num(v) : '') + '</td>'; }).join('') + '<td class="n">' + num(c.dedT) + '</td><td class="n"><b>' + num(c.net) + '</b></td><td class="noprint"><button class="btn sm" onclick="event.stopPropagation();go(\'pay/slip/' + m + '/' + s.id + '\')">명세서</button></td></tr>'; }).join('') +
    '<tr class="sum"><td colspan="9">합계</td><td class="n">' + num(T.g) + '</td><td colspan="6"></td><td class="n">' + num(T.d) + '</td><td class="n">' + num(T.n) + '</td><td></td></tr></tbody></table></div>' +
    '<div class="sub" style="margin-top:8px">이름을 누르면 계산 근거와 이번 달 상여·공제를 고칠 수 있습니다. 마감하면 그때 숫자로 고정되고, 직원은 「내 급여명세서」에서 자기 명세서를 모국어로 봅니다. 보험료는 그 달 과세 급여 기준(개인별 「보수월액」을 넣으면 그 값)으로 계산한 참고값이니 공단 고지액과 대조하세요.</div></div>';
  return h;
}
function payDate(m) { var d = pd(m + '-01'); d.setMonth(d.getMonth() + 1); var md = monthDays(ymd(d).slice(0, 7)).length; d.setDate(Math.min(+payCfg().payDay || 10, md)); return ymd(d); }
function payPerson(m, sid) {
  var s = staffOf(sid); if (!s) return { title: '급여', html: empty('없는 직원입니다'), back: 'pay/m/' + m };
  var c = payOf(m, s), closed = payMon(m).status === 'closed', ex = payRowOf(m, sid) || {};
  var tbl = function (arr, tot, lb) { return '<table class="t"><tbody>' + arr.map(function (x) { return '<tr><td>' + esc(x[0]) + '<div class="sub">' + esc(x[2] || '') + '</div></td><td class="n">' + num(x[1]) + '</td></tr>'; }).join('') + '<tr class="sum"><td>' + lb + '</td><td class="n">' + num(tot) + '</td></tr></tbody></table>'; };
  var h = '<div class="card"><div class="row" style="justify-content:space-between"><div><div class="sub">' + esc(s.no) + ' · ' + esc(lineName(s.ln)) + ' · ' + esc(s.pos || '') + (s.foreign ? ' · ' + esc(s.nat || '') + ' ' + esc(s.visa || '') : '') + '</div><h2 style="margin:2px 0 6px;font-size:21px">' + esc(s.name) + ' · ' + m.replace('-', '년 ') + '월</h2><div class="sub">' + (s.payType === 'hour' ? '시급 ' + num(s.wage) : '월급 ' + num(s.wage) + ' (통상시급 ' + num(c.rate) + ')') + ' · 근무 ' + c.days + '일 · 소정 ' + hh(c.min.reg) + '시간 · 연장 ' + hh(c.min.ot) + ' · 야간 ' + hh(c.min.night) + ' · 휴일 ' + hh(c.min.hol8 + c.min.holOver) + '</div></div><div style="text-align:right"><div class="kp">' + num(c.net) + '<small>원</small></div><div class="sub">실지급 · 지급일 ' + payDate(m) + '</div></div></div>' +
    (c.warn.length ? '<div class="note w" style="margin-top:10px">' + c.warn.map(esc).join(' · ') + '</div>' : '') +
    '<div class="row noprint" style="margin-top:12px"><button class="btn" onclick="go(\'pay/ret/' + sid + '\')">퇴직금 미리 보기</button>' + (closed ? '<span class="tag ok">마감됨 — 고치려면 급여대장에서 마감 풀기</span>' : '<button class="btn pri" onclick="payEdit(\'' + m + '\',\'' + sid + '\')">' + ic('pen') + '상여·공제·소득세 고치기</button>') + '<button class="btn" onclick="go(\'pay/slip/' + m + '/' + sid + '\')">' + ic('print') + '임금명세서</button><button class="btn" onclick="payBaseEdit(\'' + sid + '\')">개인별 기준</button><button class="btn" onclick="go(\'att/' + m + '-01\')">출퇴근 기록</button></div></div>';
  h += '<div class="g2"><div class="card"><h3>지급 ' + num(c.gross) + '원</h3>' + tbl(c.earn, c.gross, '지급 합계') + '<div class="sub" style="margin-top:6px">비과세 ' + num(c.taxFree) + (c.otTf ? ' (생산직 연장 등 ' + num(c.otTf) + ' 포함)' : '') + ' · 과세 ' + num(c.taxable) + '</div></div><div class="card"><h3>공제 ' + num(c.dedT) + '원</h3>' + tbl(c.ded, c.dedT, '공제 합계') + '</div></div>';
  if (ex.memo) h += '<div class="note">' + esc(ex.memo) + '</div>';
  return { title: '급여 · ' + esc(s.name), html: h, back: 'pay/m/' + m };
}
function payEdit(m, sid) {
  var ex = payRowOf(m, sid) || {}, ln = function (arr) { return (arr || []).map(function (x) { return x.name + ', ' + x.amt; }).join('\n'); };
  modal('<h2>' + esc(staffName(sid)) + ' · ' + m + ' 이번 달만</h2><div class="fl">' +
    fld('더 주는 것 — 한 줄에 「이름, 금액」', '<textarea id="peA" style="min-height:80px">' + esc(ln(ex.add)) + '</textarea>', { cls: 'wf', hint: '예) 상여금, 300000 / 명절 선물비, 100000 / 소급분, 52000' }) +
    fld('더 빼는 것 — 한 줄에 「이름, 금액」', '<textarea id="peD" style="min-height:70px">' + esc(ln(ex.ded)) + '</textarea>', { cls: 'wf', hint: '예) 가불 상환, 200000 · 근로자 동의가 있어야 공제할 수 있습니다' }) +
    fld('소득세 (이번 달 직접)', inp('peT', ex.itax, { ph: '비우면 간이세액표·개인별 기준대로', im: 'numeric' })) +
    fld('연말정산 소득세 (세무사가 알려 준 값)', inp('peY', ex.yeTax, { ph: '더 떼면 그냥, 돌려주면 − 붙여서', im: 'numeric' }), { hint: '보통 2월 급여에 넣음 · 지방소득세는 10%로 저절로' }) + fld('메모', inp('peM', ex.memo), { cls: 'wf' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="paySave(\'' + m + '\',\'' + sid + '\')">' + ic('check') + '저장</button></div>');
}
function payLines(v) { var bad = 0, out = []; v.split('\n').forEach(function (r) { if (!r.trim()) return; var c = r.split(/,|\t/), amt = +String(c[c.length - 1]).replace(/[^\d-]/g, ''); if (!c[0].trim() || c.length < 2 || isNaN(amt)) { bad++; return; } out.push({ name: c.slice(0, -1).join(',').trim(), amt: amt }); }); return bad ? null : out; }
function paySave(m, sid) {
  var add = payLines(val('peA')), ded = payLines(val('peD')); if (!add || !ded) { toast('「이름, 금액」 모양으로 적어 주세요'); return; }
  var t2 = val('peT').replace(/,/g, ''); if (t2 && isNaN(+t2)) { toast('소득세는 숫자로 넣어 주세요'); return; }
  var y2 = String(val('peY') || '').replace(/[,\s원]/g, '').replace(/^−/, '-'); if (y2 && isNaN(+y2)) { toast('연말정산 소득세는 숫자로 넣어 주세요 (돌려주면 − 붙여서)'); return; }
  var p = payRowOf(m, sid) || { id: 'py' + m + '_' + sid, month: m, staff: sid };
  p.add = add; p.ded = ded; p.itax = t2 === '' ? undefined : +t2; p.yeTax = y2 === '' ? undefined : +y2; p.memo = val('peM');
  put('pay', p); chg('pay', p.id, '급여 고침 ' + m + ' ' + staffName(sid)); closeModal(); render();
}
function payClose(m) {
  var st = payStaff(m), wn = st.filter(function (s) { return payCalc(s, m).warn.some(function (w) { return /퇴근 기록 없음|최저임금/.test(w); }); });
  if (wn.length && !confirm('확인할 것이 있는 직원이 ' + wn.length + '명 있습니다 (' + wn.slice(0, 5).map(function (s) { return s.name; }).join(', ') + '). 그래도 마감할까요?')) return;
  if (!confirm(m + ' 급여를 마감할까요? 지금 숫자로 고정되고 직원 명세서가 열립니다.')) return;
  st.forEach(function (s) { var c = payCalc(s, m), p = payRowOf(m, s.id) || { id: 'py' + m + '_' + s.id, month: m, staff: s.id }; p.c = c; put('pay', p); });
  var pm = payMon(m); pm.status = 'closed'; pm.closedAt = nowIso(); pm.closedBy = ME.id; pm.n = st.length; put('paymon', pm); chg('paymon', pm.id, m + ' 급여 마감 (' + st.length + '명)'); toast('마감했습니다'); render();
}
function payReopen(m) {
  var why = prompt('마감을 푸는 이유 (기록에 남습니다)'); if (!why) return;
  var pm = payMon(m); pm.status = 'draft'; put('paymon', pm); L('pay').filter(function (p) { return p.month === m; }).forEach(function (p) { delete p.c; put('pay', p); }); chg('paymon', pm.id, m + ' 급여 마감 풀기', why); render();
}

/* ---------- 개인별 기준 ---------- */
function payBase() {
  var c = payCfg(), st = activeStaff().filter(function (s) { return s.pos !== '대표'; });
  var h = '<div class="note">사람마다 한 번 정해 두면 매달 그대로 씁니다: 공제대상 가족 수(소득세), 고정 수당, 4대보험 적용 제외, 생산직 비과세 대상, 소득세를 표 대신 고정 금액으로 낼지. 시급·월급 금액은 「직원 정보」에서 고칩니다.</div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>사번</th><th>이름</th><th>급여</th><th class="n">통상시급</th><th class="n">가족</th>' + (c.allow || []).map(function (a) { return '<th class="n">' + esc(a.name) + '</th>'; }).join('') + '<th>보험 제외</th><th>생산직 비과세</th><th>소득세</th><th></th></tr></thead><tbody>' +
    st.map(function (s) { var p = sPay(s); return '<tr><td class="sub">' + esc(s.no) + '</td><td><b>' + esc(s.name) + '</b>' + (s.foreign ? ' <span class="tag">' + esc(s.nat || '외국인') + '</span>' : '') + '</td><td>' + (s.payType === 'hour' ? '시급 ' : '월급 ') + num(s.wage) + '</td><td class="n">' + num(hourRate(s)) + '</td><td class="n">' + (p.fam || 1) + '</td>' + (c.allow || []).map(function (a) { var v = (p.allow || {})[a.name]; return '<td class="n">' + (v ? num(v) : '') + '</td>'; }).join('') + '<td class="sub">' + [p.npEx ? '연금' : '', p.hiEx ? '건강' : '', p.eiEx ? '고용' : ''].filter(Boolean).join('·') + (s.foreign && !p.npEx && !p.npOk ? ' <span class="tag warn">연금 확인</span>' : '') + '</td><td>' + (p.prod ? '대상' : '') + '</td><td class="sub">' + (p.itax !== undefined && p.itax !== '' ? '고정 ' + num(p.itax) : '세액표' + ((+p.taxRate || 100) !== 100 ? ' ' + p.taxRate + '%' : '')) + '</td><td><button class="btn sm" onclick="payBaseEdit(\'' + s.id + '\')">고치기</button></td></tr>'; }).join('') + '</tbody></table></div></div>';
  return h;
}
function payBaseEdit(sid) {
  var s = staffOf(sid), p = sPay(s), c = payCfg(), ck = function (id, on, lb) { return '<label class="chk"><input type="checkbox" id="' + id + '" ' + (on ? 'checked' : '') + '> ' + lb + '</label> '; };
  modal('<h2>' + esc(s.name) + ' 급여 기준</h2><div class="fl">' +
    fld('공제대상 가족 수 (본인 포함)', inp('pbF', p.fam || 1, { im: 'numeric' }), { hint: '간이세액표 칸을 고를 때 씀' }) + fld('8세~20세 자녀 수', inp('pbK', p.kids || 0, { im: 'numeric' }), { hint: '소득세에서 자녀 공제를 뺌 (연 소득 100만 원 넘는 자녀는 빼고 셈)' }) + fld('원천징수 비율', '<select id="pbR">' + sel([['80', '80%'], ['100', '100%'], ['120', '120%']], String(p.taxRate || 100)) + '</select>', { hint: '근로자가 고른 비율' }) +
    (c.allow || []).map(function (a, i) { return fld(a.name + (a.taxFree ? ' (비과세 한도 ' + num(a.cap || 0) + ')' : ''), inp('pbA' + i, (p.allow || {})[a.name] || '', { inputmode: 'numeric', ph: '매월 금액' })); }).join('') +
    fld('4대보험', ck('pbNp', p.npEx, '국민연금 제외') + ck('pbHi', p.hiEx, '건강·장기요양 제외') + ck('pbEi', p.eiEx, '고용보험 제외') + (s.foreign ? ck('pbNpOk', p.npOk, '국민연금 적용 여부 확인함') : '') + (s.payType === 'day' ? ck('pbDayIns', p.dayIns, '일용직이지만 국민연금·건강보험 가입함 (1개월 넘게·월 8일 이상)') : ''), { cls: 'wf', hint: s.foreign ? '외국인 국민연금은 국적(상호주의)·체류자격에 따라 다릅니다. 공단에 확인한 뒤 표시하세요.' : '' }) +
    fld('보수월액 (보험료 기준, 선택)', inp('pbIb', p.insBase || '', { inputmode: 'numeric', ph: '비우면 그 달 과세 급여' })) +
    fld('생산직 연장·야간·휴일 수당 비과세', ck('pbProd', p.prod, '대상'), { hint: '직전 연도 총급여·월정액급여 요건은 설정값·세무사 확인' }) +
    fld('소득세 고정 금액 (선택)', inp('pbIt', p.itax !== undefined ? p.itax : '', { inputmode: 'numeric', ph: '비우면 간이세액표' })) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="payBaseSave(\'' + sid + '\')">저장</button></div>');
}
function payBaseSave(sid) {
  var s = staffOf(sid), c = payCfg(), p = Object.assign({}, sPay(s)), n = function (id) { var v = val(id).replace(/,/g, ''); return v === '' ? undefined : +v; }, cb = function (id) { var e = document.getElementById(id); return !!(e && e.checked); };
  p.fam = Math.max(1, Math.min(11, n('pbF') || 1)); p.kids = Math.max(0, Math.min(10, n('pbK') || 0)); p.taxRate = +val('pbR'); p.allow = {}; (c.allow || []).forEach(function (a, i) { var v = n('pbA' + i); if (v) p.allow[a.name] = v; });
  p.npEx = cb('pbNp'); p.hiEx = cb('pbHi'); p.eiEx = cb('pbEi'); p.npOk = cb('pbNpOk'); p.dayIns = cb('pbDayIns'); p.insBase = n('pbIb'); p.prod = cb('pbProd'); p.itax = n('pbIt');
  s.pay = p; put('staff', s); chg('staff', sid, '급여 기준 고침'); closeModal(); render();
}

/* ---------- 요율·세액표 ---------- */
function payRate() {
  var c = payCfg(), t2 = byId('taxtbl', 'taxtbl');
  var h = '<div class="note w">' + esc(c.note || '요율·상하한은 매년 바뀝니다. 국민연금공단·건강보험공단·근로복지공단·국세청 고시를 확인해 고치세요.') + '</div><div class="card"><h3>' + ic('gear') + '요율·한도</h3><div class="fl">' +
    fld('국민연금 근로자 (%)', inp('prNp', c.np)) + fld('국민연금 기준소득월액 하한', inp('prNpMin', c.npMin)) + fld('국민연금 기준소득월액 상한', inp('prNpMax', c.npMax)) +
    fld('건강보험 근로자 (%)', inp('prHi', c.hi)) + fld('장기요양 (건강보험료의 %)', inp('prLtc', c.ltc)) + fld('고용보험 근로자 (%)', inp('prEi', c.ei)) +
    fld('지방소득세 (소득세의 %)', inp('prLt', c.localTax)) + fld('자녀 공제 (원): 1명 · 2명 · 3명부터 1명당', inp('prKd', [c.kid1 != null ? c.kid1 : 20830, c.kid2 != null ? c.kid2 : 45830, c.kidN != null ? c.kidN : 33330].join(', ')), { hint: '국세청 간이세액표 아래 「자녀 세액공제」 안내와 같게 (2026-03-01 기준 값이 들어 있음)' }) + fld('월 소정근로시간 (통상시급 나눔)', inp('prMh', c.monthHours), { hint: '주 40시간이면 보통 209' }) + fld('급여 지급일 (다음 달)', inp('prPd', c.payDay)) +
    fld('주휴수당 계산', '<select id="prJh">' + sel([['1', '시급제에 적용'], ['', '안 함']], c.juhyu !== false ? '1' : '') + '</select>') +
    fld('생산직 연장 등 비과세', '<select id="prOf">' + sel([['1', '적용'], ['', '안 함']], c.otFree ? '1' : '') + '</select>') + fld('비과세 월정액급여 상한', inp('prOfc', c.otFreeCap)) + fld('비과세 연간 한도', inp('prOfy', c.otFreeYear)) +
    fld('유급휴가 (분)', '<textarea id="prLv" style="min-height:70px">' + esc(Object.keys(c.paidLeave || {}).map(function (k) { return k + ', ' + c.paidLeave[k]; }).join('\n')) + '</textarea>', { cls: 'wf', hint: '한 줄에 「휴가 이름, 분」 — 시급제는 이 시간만큼 지급. 이름은 출퇴근 휴가 종류와 같게' }) +
    fld('고정 수당 종류', '<textarea id="prAl" style="min-height:80px">' + esc((c.allow || []).map(function (a) { return a.name + (a.taxFree ? ', 비과세, ' + (a.cap || 0) : ''); }).join('\n')) + '</textarea>', { cls: 'wf', hint: '한 줄에 「이름」 또는 「이름, 비과세, 월 한도」 · 예) 식대, 비과세, 200000' }) +
    '</div><div class="acts"><button class="btn pri" onclick="payRateSave()">' + ic('check') + '저장</button></div></div>';
  h += '<div class="card"><h3>' + ic('doc') + '근로소득 간이세액표</h3><div class="sub">국세청 홈택스에서 그 해 「근로소득 간이세액표」 엑셀을 받아, 표 부분(월급여 이상·미만(천원), 가족 1명~11명 세액(원))을 그대로 복사해 붙여 넣으세요. 글자 줄은 알아서 건너뜁니다.</div>' +
    (t2 ? '<div style="margin:8px 0"><span class="tag ok">' + esc(t2.year || '') + ' · ' + num(t2.rows.length) + '줄</span> <span class="sub">' + num(t2.rows[0][0]) + '천원 ~ ' + num(t2.rows[t2.rows.length - 1][1]) + '천원 · 넣은 날 ' + esc((t2.at || '').slice(0, 10)) + '</span></div>' : '<div class="note w" style="margin:8px 0">아직 없습니다 — 없으면 소득세 0원 (개인별 고정 금액은 그대로 씀)</div>') +
    '<div class="fl">' + fld('적용 연도', inp('txY', (t2 && t2.year) || today().slice(0, 4))) + fld('붙여 넣기', '<textarea id="txP" style="min-height:120px" placeholder="1060	1065	1040	0	0 …"></textarea>', { cls: 'wf' }) + '</div><div class="acts"><button class="btn pri" onclick="taxSave()">' + ic('check') + '세액표 넣기</button>' + (t2 ? '<span class="sp"></span>' + fld('찾아보기: 과세 급여', '<input id="txQ" inputmode="numeric" style="width:130px" placeholder="2500000" oninput="taxTry()">') + '<span id="txA" class="sub"></span>' : '') + '</div></div>';
  return h;
}
function payRateSave() {
  var kd = String(val('prKd') || '').split(/[,\s·]+/).filter(Boolean).map(function (x) { return +x; }), kdv = function (i, d) { return isNaN(kd[i]) || kd[i] == null ? d : kd[i]; };
  var c = payCfg(), n = function (id) { return +val(id).replace(/,/g, '') || 0; }, lv = {}, al = [], bad = 0;
  val('prLv').split('\n').forEach(function (r) { var x = r.split(','); if (!r.trim()) return; if (x.length < 2 || isNaN(+x[1])) { bad++; return; } lv[x[0].trim()] = +x[1]; });
  val('prAl').split('\n').forEach(function (r) { var x = r.split(',').map(function (y) { return y.trim(); }); if (!x[0]) return; al.push(x[1] === '비과세' ? { name: x[0], taxFree: true, cap: +String(x[2] || 0).replace(/,/g, '') || 0 } : { name: x[0] }); });
  if (bad) { toast('유급휴가 줄을 「이름, 분」 모양으로 적어 주세요'); return; }
  S.cfg.pay = Object.assign({}, c, { np: n('prNp'), npMin: n('prNpMin'), npMax: n('prNpMax'), hi: n('prHi'), ltc: n('prLtc'), ei: n('prEi'), localTax: n('prLt'), kid1: kdv(0, 20830), kid2: kdv(1, 45830), kidN: kdv(2, 33330), monthHours: n('prMh') || 209, payDay: n('prPd') || 10, juhyu: !!val('prJh'), otFree: !!val('prOf'), otFreeCap: n('prOfc'), otFreeYear: n('prOfy'), paidLeave: lv, allow: al });
  chg('cfg', 'pay', '급여 요율 고침'); save(); toast('저장했습니다'); render();
}
function taxSave() {
  var rows = []; val('txP').split('\n').forEach(function (r) { var c = r.split(/\t|,(?=\d)|\s{2,}/).map(function (x) { return x.replace(/[,\s원]/g, ''); }).filter(function (x) { return x !== ''; }); if (c.length < 3) return; var a = c.map(function (x) { return x === '-' ? 0 : +x; }); if (a.some(isNaN) || !(a[1] > a[0])) return; rows.push([a[0], a[1], a.slice(2, 13)]); });
  if (rows.length < 10) { toast('표 줄을 찾지 못했습니다 (' + rows.length + '줄). 엑셀에서 숫자 부분을 복사해 주세요'); return; }
  rows.sort(function (x, y) { return x[0] - y[0]; });
  put('taxtbl', { id: 'taxtbl', year: val('txY'), rows: rows }); chg('taxtbl', 'taxtbl', '간이세액표 넣음 ' + rows.length + '줄'); toast(num(rows.length) + '줄 넣었습니다'); render();
}
function taxTry() { var v = +val('txQ').replace(/,/g, ''), e = document.getElementById('txA'); if (!e) return; e.textContent = v ? [1, 2, 3, 4].map(function (f) { var t2 = taxLookup(v, f); return '가족 ' + f + '명 ' + (t2 == null ? '범위 밖' : num(t2) + '원'); }).join(' · ') : ''; }

/* ---------- 연간 합계 (연말정산·원천세 신고 대조) ---------- */
function payYear(y) {
  y = y || today().slice(0, 4);
  var ms = L('paymon').filter(function (p) { return p.status === 'closed' && p.month.slice(0, 4) === y; }).map(function (p) { return p.month; }).sort();
  var by = {}; L('pay').filter(function (p) { return p.c && ms.indexOf(p.month) >= 0; }).forEach(function (p) { var b = by[p.staff] = by[p.staff] || { n: 0, g: 0, tf: 0, np: 0, hi: 0, ei: 0, it: 0, lt: 0, net: 0 }; b.n++; b.g += p.c.gross; b.tf += p.c.taxFree; b.np += dedOf(p.c, 'natPension'); b.hi += dedOf(p.c, 'healthIns') + dedOf(p.c, 'ltcIns'); b.ei += dedOf(p.c, 'empIns'); b.it += dedOf(p.c, 'incomeTax'); b.lt += dedOf(p.c, 'localTax'); b.net += p.c.net; });
  var h = '<div class="bar"><select style="width:auto" onchange="go(\'pay/year/\'+this.value)">' + sel([String(+today().slice(0, 4) - 1), today().slice(0, 4)], y) + '</select><span class="sub">마감한 달: ' + (ms.length ? ms.map(function (m) { return m.slice(5) + '월'; }).join(', ') : '없음') + '</span><span class="sp"></span><button class="btn" onclick="payYearCsv(\'' + y + '\')">' + ic('down') + 'CSV</button></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>사번</th><th>이름</th><th class="n">달 수</th><th class="n">지급 합계</th><th class="n">비과세</th><th class="n">국민연금</th><th class="n">건강·요양</th><th class="n">고용</th><th class="n">소득세</th><th class="n">지방세</th><th class="n">실지급</th></tr></thead><tbody>' +
    (Object.keys(by).length ? Object.keys(by).map(function (k) { var b = by[k], s = staffOf(k) || {}; return '<tr><td class="sub">' + esc(s.no || '') + '</td><td>' + esc(s.name || '') + '</td><td class="n">' + b.n + '</td><td class="n">' + num(b.g) + '</td><td class="n">' + num(b.tf) + '</td><td class="n">' + num(b.np) + '</td><td class="n">' + num(b.hi) + '</td><td class="n">' + num(b.ei) + '</td><td class="n">' + num(b.it) + '</td><td class="n">' + num(b.lt) + '</td><td class="n">' + num(b.net) + '</td></tr>'; }).join('') : '<tr><td colspan="11">' + empty('마감한 급여가 없습니다') + '</td></tr>') + '</tbody></table></div><div class="sub" style="margin-top:8px">마감한 달만 더합니다. 연말정산·지급명세서는 세무사·홈택스에서 하고, 이 표는 대조용입니다.</div></div>';
  return h;
}
function payYearCsv(y) { var rows = [['연도', '귀속월', '사번', '이름', '지급합계', '비과세', '과세', '국민연금', '건강보험', '장기요양', '고용보험', '소득세', '지방소득세', '실지급']]; L('pay').filter(function (p) { return p.c && p.month.slice(0, 4) === y; }).sort(function (a, b) { return a.month < b.month ? -1 : 1; }).forEach(function (p) { var s = staffOf(p.staff) || {}; rows.push([y, p.month, s.no, s.name, p.c.gross, p.c.taxFree, p.c.taxable, dedOf(p.c, 'natPension'), dedOf(p.c, 'healthIns'), dedOf(p.c, 'ltcIns'), dedOf(p.c, 'empIns'), dedOf(p.c, 'incomeTax'), dedOf(p.c, 'localTax'), p.c.net]); }); csvDown('급여연간_' + y, rows); }

/* ---------- 내보내기 ---------- */
function payCsv(m) {
  var al = (payCfg().allow || []).map(function (a) { return a.name; });
  var rows = [['귀속월', '지급일', '사번', '이름', '작업반', '내외국인', '기본급', '주휴수당', '유급휴가', '연장수당', '야간수당', '휴일수당'].concat(al, ['기타지급', '지급합계', '비과세', '과세', '국민연금', '건강보험', '장기요양', '고용보험', '소득세', '지방소득세', '숙식비', '기타공제', '공제합계', '실지급', '연말정산 소득세', '연말정산 지방소득세'])];
  payStaff(m).forEach(function (s) { var c = payOf(m, s), g = function (n) { return (c.earn.find(function (e) { return e[0] === n; }) || [0, 0])[1]; };
    rows.push([m, payDate(m), s.no, s.name, lineName(s.ln), s.foreign ? '외국인' : '내국인', g('기본급'), g('주휴수당'), g('유급휴가'), g('연장근로수당'), g('야간근로수당'), g('휴일근로수당')].concat(al.map(g), [earnOf(c, 'bonus'), c.gross, c.taxFree, c.taxable, dedOf(c, 'natPension'), dedOf(c, 'healthIns'), dedOf(c, 'ltcIns'), dedOf(c, 'empIns'), dedOf(c, 'incomeTax'), dedOf(c, 'localTax'), dedOf(c, 'dormFee'), dedOf(c, 'otherDed'), c.dedT, c.net, dedOf(c, 'yeTax'), dedOf(c, 'yeLocal')])); });
  csvDown('급여대장_' + m + (payMon(m).status === 'closed' ? '' : '_마감전'), rows);
}
function payInsCsv(m) { var rows = [['귀속월', '사번', '이름', '보험료기준', '국민연금', '건강보험', '장기요양', '고용보험', '제외']]; payStaff(m).forEach(function (s) { var c = payOf(m, s), p = sPay(s); rows.push([m, s.no, s.name, p.insBase || c.taxable, dedOf(c, 'natPension'), dedOf(c, 'healthIns'), dedOf(c, 'ltcIns'), dedOf(c, 'empIns'), [p.npEx ? '연금' : '', p.hiEx ? '건강' : '', p.eiEx ? '고용' : ''].filter(Boolean).join('·')]); }); csvDown('4대보험대조_' + m, rows); }
async function payBankCsv(m) {
  if (!roleIn('adm ceo')) { toast('관리자·대표만 받을 수 있습니다'); return; }
  if (typeof PI_KEY === 'undefined' || !PI_KEY) { toast('계좌번호는 개인정보 금고에 있습니다. 금고를 연 뒤 다시 누르세요.'); go('pi'); return; }
  if (payMon(m).status !== 'closed' && !confirm('아직 마감 전입니다. 그래도 이체 목록을 만들까요?')) return;
  var rows = [['은행', '계좌번호', '예금주', '금액', '사번', '이름', '적요']], miss = [];
  for (var s of payStaff(m)) { var p = byId('pi', 'pi' + s.id), v = {}; if (p && p.enc) { try { v = JSON.parse(await piDec(p.enc)); } catch (e) { } } if (!v.acct) miss.push(s.name); rows.push([v.bank || '', v.acct || '', v.holder || s.name, payOf(m, s).net, s.no, s.name, m.slice(2).replace('-', '') + '급여']); }
  piLog('', '급여 이체 목록 ' + m + ' (' + (rows.length - 1) + '명)'); piTouch();
  csvDown('급여이체_' + m, rows); if (miss.length) toast('계좌 없음 ' + miss.length + '명: ' + miss.slice(0, 5).join(', '));
}

/* ---------- 인쇄: 급여대장 ---------- */
function payLedgerPrint(m) {
  var st = payStaff(m), rows = st.map(function (s) { return { s: s, c: payOf(m, s) }; }), T = { g: 0, d: 0, n: 0 }; rows.forEach(function (x) { T.g += x.c.gross; T.d += x.c.dedT; T.n += x.c.net; });
  var h = '<div class="bar noprint"><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄 (A4 가로로 나옵니다)</button>' + (payMon(m).status !== 'closed' ? '<span class="tag warn">마감 전</span>' : '') + '</div><div class="doc land" style="max-width:none"><h2>' + m.replace('-', '년 ') + '월 급 여 대 장</h2><div class="row" style="justify-content:space-between;margin-bottom:6px"><span>' + esc(S.co.name) + '</span><span>지급일 ' + payDate(m) + '</span></div>' +
    '<table><thead><tr><th>사번</th><th>이름</th><th>기본급</th><th>주휴·휴가</th><th>연장·야간·휴일</th><th>수당·기타</th><th>지급계</th><th>국민연금</th><th>건강·요양</th><th>고용</th><th>소득세</th><th>지방세</th><th>기타공제</th><th>공제계</th><th>실지급</th><th style="width:50px">확인</th></tr></thead><tbody>' +
    rows.map(function (x) { var c = x.c, lv = earnOf(c, 'paidLv'); return '<tr><td>' + esc(x.s.no) + '</td><td>' + esc(x.s.name) + '</td>' + [earnOf(c, 'basePay'), earnOf(c, 'weeklyHol') + lv, earnOf(c, 'otPay') + earnOf(c, 'nightPay') + earnOf(c, 'holPay'), earnOf(c, 'allowance') + earnOf(c, 'bonus'), c.gross, dedOf(c, 'natPension'), dedOf(c, 'healthIns') + dedOf(c, 'ltcIns'), dedOf(c, 'empIns'), dedOf(c, 'incomeTax'), dedOf(c, 'localTax'), dedOf(c, 'dormFee') + dedOf(c, 'otherDed') + dedOf(c, 'yeTax') + dedOf(c, 'yeLocal'), c.dedT, c.net].map(function (v) { return '<td class="n">' + num(v) + '</td>'; }).join('') + '<td></td></tr>'; }).join('') +
    '<tr><th colspan="6">합계 ' + rows.length + '명</th><td class="n"><b>' + num(T.g) + '</b></td><td colspan="6"></td><td class="n"><b>' + num(T.d) + '</b></td><td class="n"><b>' + num(T.n) + '</b></td><td></td></tr></tbody></table>' +
    '<table style="margin-top:10px;width:auto;margin-left:auto"><tbody><tr><th>작성</th><th>검토</th><th>대표</th></tr><tr><td style="width:90px;height:50px"></td><td style="width:90px"></td><td style="width:90px"></td></tr></tbody></table></div>';
  return { title: '급여대장 ' + m, html: h, back: 'pay/m/' + m };
}

/* ---------- 임금명세서 (근로기준법 제48조 제2항) — 외국인은 모국어 + 한국어 ---------- */
function slipHtml(m, s, c) {
  var lg = s.foreign && s.lang && LANGS[s.lang] ? s.lang : 'ko', T1 = function (k, ko) { var x = (LANGS[lg] || {})[k]; return lg !== 'ko' && x ? esc(x) + '<br><span class="sub">' + ko + '</span>' : ko; };
  var rowsE = c.earn.map(function (x) { return '<tr><td>' + T1(x[3], esc(x[0])) + '</td><td class="n">' + num(x[1]) + '</td><td class="sub">' + esc(x[2] || '') + '</td></tr>'; }).join('');
  var rowsD = c.ded.map(function (x) { return '<tr><td>' + T1(x[3], esc(x[0])) + '</td><td class="n">' + num(x[1]) + '</td><td class="sub">' + esc(x[2] || '') + '</td></tr>'; }).join('');
  return '<div class="doc slip"><h2 style="letter-spacing:' + (lg !== 'ko' ? '0' : '6px') + '">' + (lg !== 'ko' ? esc(LANGS[lg].paySlip || '') + ' · ' : '') + '임금명세서</h2>' +
    '<table><tbody><tr><th style="width:120px">' + T1('payMonth', '귀속 월') + '</th><td>' + m + '</td><th style="width:120px">' + T1('payDate', '지급일') + '</th><td>' + payDate(m) + '</td></tr><tr><th>성명</th><td><b>' + esc(s.name) + '</b></td><th>사번</th><td>' + esc(s.no) + ' · ' + esc(lineName(s.ln)) + '</td></tr>' +
    '<tr><th>' + T1('workDays', '근무 일수') + '</th><td>' + c.days + '</td><th>' + T1('hoursLbl', '시간') + '</th><td>' + [['basePay', '소정', c.min.reg], ['otPay', '연장', c.min.ot], ['nightPay', '야간', c.min.night], ['holPay', '휴일', c.min.hol8 + c.min.holOver]].map(function (x) { var tr = lg !== 'ko' && (LANGS[lg] || {})['h_' + x[0]]; return (tr ? esc(tr) + '(' + x[1] + ')' : x[1]) + ' ' + hh(x[2]); }).join(' · ') + '</td></tr></tbody></table>' +
    '<table style="margin-top:8px"><thead><tr><th>' + T1('earn', '지급 항목') + '</th><th style="width:110px">금액</th><th>' + T1('calcHow', '계산 방법') + '</th></tr></thead><tbody>' + rowsE + '<tr><th>' + T1('total', '지급 합계') + '</th><td class="n"><b>' + num(c.gross) + '</b></td><td class="sub">비과세 ' + num(c.taxFree) + '</td></tr></tbody></table>' +
    '<table style="margin-top:8px"><thead><tr><th>' + T1('deduct', '공제 항목') + '</th><th style="width:110px">금액</th><th>' + T1('calcHow', '계산 방법') + '</th></tr></thead><tbody>' + rowsD + '<tr><th>' + T1('total', '공제 합계') + '</th><td class="n"><b>' + num(c.dedT) + '</b></td><td></td></tr></tbody></table>' +
    '<table style="margin-top:8px"><tbody><tr><th style="width:160px">' + T1('netPay', '실지급액') + '</th><td style="font-size:20px"><b>' + num(c.net) + '원</b></td></tr></tbody></table>' +
    '<div class="sub" style="margin-top:6px">' + esc(S.co.name) + ' · 통상시급 ' + num(c.rate) + '원' + (c.memo ? ' · ' + esc(c.memo) : '') + '</div></div>';
}
function paySlipView(m, ids, back) {
  var st = payStaff(m).filter(function (s) { return !ids || ids.indexOf(s.id) >= 0; });
  var h = '<div class="bar noprint"><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄' + (st.length > 1 ? ' (' + st.length + '장)' : '') + '</button>' + (payMon(m).status !== 'closed' ? '<span class="tag warn">마감 전 — 숫자가 바뀔 수 있습니다</span>' : '') + '<span class="sub">외국인은 모국어와 한국어를 같이 적습니다.</span></div>';
  h += st.map(function (s, i) { return (i ? '<div class="pbreak"></div>' : '') + slipHtml(m, s, payOf(m, s)); }).join('');
  return { title: '임금명세서 ' + m, html: h, back: back };
}
// 직원 본인: 마감된 달만
V.payslip = function (m) {
  var s = myStaff(); if (!s) return { title: t('paySlip'), html: empty(t('noSlip')) };
  var ms = L('paymon').filter(function (p) { return p.status === 'closed' && payRowOf(p.month, s.id) && payRowOf(p.month, s.id).c; }).map(function (p) { return p.month; }).sort().reverse();
  if (!ms.length) return { title: t('paySlip'), html: '<div class="card">' + empty(t('noSlip')) + '</div>' };
  m = m && ms.indexOf(m) >= 0 ? m : ms[0];
  var h = '<div class="bar noprint"><select style="width:auto;font-size:17px" onchange="go(\'payslip/\'+this.value)">' + sel(ms, m) + '</select><button class="btn" onclick="window.print()">' + ic('print') + '</button></div>' + slipHtml(m, s, payRowOf(m, s.id).c);
  var key = 'pv' + m + '_' + s.id; if (!byId('payview', key)) put('payview', { id: key, month: m, staff: s.id });   // 받아 봄 기록 (교부 확인용)
  return { title: t('paySlip'), html: h };
};
