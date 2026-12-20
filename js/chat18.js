// 팩토리ONE © 2026 이상호 — 젬마봇 18단계 (chat17.js 다음에 읽음)
// 경영 질문: 회사 어때(한 장 현황), 대략 이익, 돈 되는·손해 품번, 설비 가동률, 외주비, 신규 수주, 이직·근속, 평균 급여, 감사 준비
'use strict';
function cbMonR18(lm) { var t = today(), m0 = t.slice(0, 8) + '01'; if (!lm) return { a: m0, b: t, lb: '이번 달' }; var b = addDays(m0, -1); return { a: b.slice(0, 8) + '01', b: b, lb: '지난달' }; }
function cbSales18(a, b) { var s = 0, n = 0; L('ship').forEach(function (x) { if (x.status === 'done' && x.date >= a && x.date <= b) { s += shipAmt(x).sup; n++; } }); return { s: s, n: n }; }
function cbBuy18(a, b) { var po = 0, ex = 0; L('po').forEach(function (p) { if (p.status !== 'cancel' && p.date >= a && p.date <= b) po += (p.lines || []).reduce(function (s, l) { return s + (+l.qty || 0) * (+l.price || 0); }, 0); }); L('appr').forEach(function (x) { var d = String(x.at || '').slice(0, 10); if (/지출/.test(x.kind || '') && x.status === 'ok' && d >= a && d <= b) ex += +x.amount || 0; }); return { po: po, ex: ex }; }
function cbPayT18(mon) { var g = 0; try { activeStaff().forEach(function (s) { if (s.wage) g += payCalc(s, mon).gross || 0; }); } catch (e) { } return g; }
function cbOut18(a, b) { var o = 0; L('wo').forEach(function (w) { (w.steps || []).forEach(function (s) { var d = String(s.backAt || s.doneAt || s.outAt || w.doneAt || '').slice(0, 10); if (s.ln === 'OUT' && d >= a && d <= b) o += +s.outCost || ((+s.outPrice || 0) * (+w.qty || 0)) || 0; }); }); return o; }
function cbMore18(q) {
  var boss = roleIn('adm ceo');
  // 회사 현황 한 장
  if (/(요즘|이번\s*달|지금|최근)?\s*(회사|공장|장사|사업|형편)\s*(어때|어떄|어떻|괜찮|잘\s*돼|잘되|어떤가)|돈\s*(벌고|버나|되나|남나)|(문제|리스크|위험)\s*(있는\s*거|뭐|있나|있어)|^리스크$|^문제\s*있는\s*거$|경영\s*현황/.test(q) && !/작업|설비|기계|품번/.test(q)) {
    if (!boss && !cbCan('brief')) return cbNo('brief');
    var lm = /지난\s*달/.test(q), r = cbMonR18(lm), s = cbSales18(r.a, r.b), p0 = cbMonR18(!lm), ps = lm ? null : cbSales18(cbMonR18(true).a, addDays(cbMonR18(true).a, dayDiff(r.a, r.b)));
    var g = 0, bd = 0; L('prod').forEach(function (x) { if (x.date >= r.a && x.date <= r.b) { g += +x.good || 0; bd += +x.bad || 0; } });
    var al = []; try { al = alertList(); } catch (e) { }
    var lines = [];
    if (cbCan('sales') || boss) lines.push('매출(출하) <b>' + cbMoney(s.s) + '</b>' + (ps && ps.s ? ' <span class="sub">지난달 같은 기간 ' + cbMoney(ps.s).replace(/<[^>]+>/g, '') + ' 대비 ' + (s.s >= ps.s ? '+' : '') + Math.round((s.s - ps.s) / ps.s * 100) + '%</span>' : ''));
    lines.push('생산 양품 ' + num(g) + ' · 불량률 ' + (g + bd ? (bd * 100 / (g + bd)).toFixed(1) : 0) + '%');
    var lateN = al.filter(function (x) { return /납기/.test(x[1]); }).length; lines.push('납기 위험 ' + lateN + '건');
    if (al.length) lines.push('기준 넘은 알림 ' + al.length + '건: ' + al.slice(0, 3).map(function (x) { return esc(x[1]); }).join(' · '));
    return { h: '<b>' + r.lb + ' 회사 현황</b> <span class="sub">' + r.a.slice(5) + ' ~ ' + r.b.slice(5) + '</span>' + cbList(lines, function (x) { return x; }) + '<div class="sub">돈이 얼마 남는지는 「이번 달 대략 이익」, 자세한 글은 「이번 달 요약 보고서 써 줘」</div>' + cbSug(['이번 달 대략 이익', '손해 보는 품번', '이번 달 요약 보고서 써 줘']), say: r.lb + ' 매출 ' + Math.round(s.s / 10000) + '만 원, 불량률 ' + (g + bd ? (bd * 100 / (g + bd)).toFixed(1) : 0) + '퍼센트, 납기 위험 ' + lateN + '건입니다.' };
  }
  // 대략 이익
  if (/이익|영업\s*이익|남는\s*(거|것|돈)|마진|수익\s*(얼마|률)|손익|흑자|적자/.test(q) && !/품번|품목|제일|가장|로트/.test(q)) {
    if (!boss) return { h: '이익·손익은 관리자·대표만 볼 수 있습니다.' };
    var lm2 = /지난\s*달/.test(q), r2 = cbMonR18(lm2), sl = cbSales18(r2.a, r2.b), by = cbBuy18(r2.a, r2.b), pay = cbPayT18(r2.a.slice(0, 7)), ins = Math.round(pay * 0.1), out = cbOut18(r2.a, r2.b);
    var cost = by.po + by.ex + pay + ins + out, pr = sl.s - cost;
    return { h: '<b>' + r2.lb + ' 대략 이익</b> <span class="sub">참고용 · 회계 장부 아님</span>' + cbList(['매출(출하 공급가) ' + cbMoney(sl.s), '− 자재 발주 ' + cbMoney(by.po), '− 승인된 지출결의 ' + cbMoney(by.ex), '− 외주 ' + cbMoney(out), '− 급여 ' + cbMoney(pay) + (lm2 ? '' : ' (오늘까지 예상)'), '− 4대보험 회사 부담 약 ' + cbMoney(ins) + ' (급여의 약 10%로 어림)', '<b>= 약 ' + (pr < 0 ? '<span style="color:#B42318">−' + cbMoney(-pr).replace(/<[^>]+>/g, '') + ' (적자)</span>' : cbMoney(pr)) + (sl.s ? ' (' + Math.round(pr / sl.s * 100) + '%)' : '') + '</b>'], function (x) { return x; }) + (lm2 ? '' : '<div class="note w" style="margin-top:6px">달 중간에는 월급제 급여가 한 달 치로 잡히고 매출은 오늘까지만 잡혀 적게 보입니다. 끝난 달은 「지난달 이익」으로 보세요.</div>') + '<div class="sub">감가상각·전기료·임대료·이자·세금은 빠져 있습니다. 출하 시점과 발주 시점이 달라 달마다 들쭉날쭉합니다. 정확한 손익은 세무사 결산으로 보세요.</div>' };
  }
  // 돈 되는·손해 품번
  if (/(돈\s*되는|남는|이익\s*(많|좋)|수익\s*(좋|높)|효자)\s*(품번|품목|제품)|(손해|적자|밑지는|마진\s*(낮|나쁜))\s*(보는|나는|품번|품목|제품)|품번\s*(별|마다)\s*(이익|손익|마진)/.test(q)) {
    if (!boss && !cbCan('bom')) return cbNo('bom');
    var pc = []; try { pc = profitByCode(); } catch (e) { }
    if (!pc.length) return { h: '끝난 로트 중 판매 단가와 원가가 다 있는 것이 없어 계산할 수 없습니다.' + cbLink('bom/lotcost', '로트별 원가') };
    var bad = /손해|적자|밑지|낮|나쁜/.test(q), lst = bad ? pc.slice(0, 5) : pc.slice().reverse().slice(0, 5);
    return { h: '<b>' + (bad ? '이익률 낮은' : '이익률 높은') + ' 품번</b> <span class="sub">끝난 로트 원가 기준 · 참고용</span>' + cbList(lst, function (x) { return esc(x.code) + ' ' + esc(x.name || '') + ' — 이익률 <b style="color:' + (x.m < 0 ? '#B42318' : 'inherit') + '">' + x.m.toFixed(1) + '%</b> · 매출 ' + cbMoney(x.sales).replace(/<[^>]+>/g, '') + ' · ' + x.n + '로트'; }) + '<div class="sub">원가 = 소재 출고 + 작업 시간 × 시간당 비용 + 외주 + 간접비 (원가 기준 탭 값)</div>' + cbLink('bom/lotcost', '로트별 원가') };
  }
  // 설비 가동률
  if (/가동\s*률|설비\s*(가동|이용률|활용)|기계\s*(얼마나\s*돌|가동)/.test(q)) {
    if (!cbCan('equip') && !boss) return cbNo('equip');
    var r3 = cbMonR18(/지난\s*달/.test(q)), wd = 0; for (var d = r3.a; d <= r3.b; d = addDays(d, 1)) if (!isHol(d)) wd++;
    var cap = wd * ((S.cfg.work || {}).day || 480) / 60, hrs = {};
    L('prod').forEach(function (p) { if (p.date >= r3.a && p.date <= r3.b && p.eq) hrs[p.eq] = (hrs[p.eq] || 0) + (+p.hrs || 0); });
    var es = L('equip').filter(function (e) { return hrs[e.id] || hrs[e.name]; }).map(function (e) { var h = (hrs[e.id] || 0) + (hrs[e.name] || 0); return { e: e, h: h, r: cap ? Math.round(h / cap * 100) : 0 }; }).sort(function (a, b) { return b.r - a.r; });
    if (!es.length) return { h: '작업일보에 설비가 적힌 기록이 없어 가동률을 계산할 수 없습니다.' };
    var days = {}; L('prod').forEach(function (p) { if (p.date >= r3.a && p.date <= r3.b && p.eq) { var k = p.eq; days[k] = days[k] || {}; days[k][p.date] = 1; } });
    es.forEach(function (x) { x.dn = Object.keys(Object.assign({}, days[x.e.id] || {}, days[x.e.name] || {})).length; x.dr = wd ? Math.round(x.dn / wd * 100) : 0; });
    es.sort(function (a, b) { return b.dr - a.dr || b.h - a.h; });
    var avg = Math.round(es.reduce(function (s, x) { return s + x.dr; }, 0) / es.length), idle = L('equip').filter(function (e) { return !hrs[e.id] && !hrs[e.name] && e.status !== 'off'; });
    return { h: '<b>' + r3.lb + ' 설비 가동</b> 근무일 ' + wd + '일 중 돌린 날 평균 <b>' + avg + '%</b>' + cbList(es.slice(0, 10), function (x) { return esc(x.e.name) + ' — ' + x.dn + '/' + wd + '일 (' + x.dr + '%) · 작업일보 ' + Math.round(x.h * 10) / 10 + '시간'; }) + (idle.length ? '<div class="sub">이번 기간 작업일보에 안 나온 설비 ' + idle.length + '대: ' + idle.slice(0, 6).map(function (e) { return esc(e.name); }).join(', ') + '</div>' : '') + '<div class="sub">작업일보에 적힌 설비 기준입니다. 시간은 여러 사람이 같은 설비에 적으면 겹칠 수 있어 「돌린 날」로 봅니다.</div>' };
  }
  // 외주비
  if (/외주\s*(비|비용|금액|단가\s*합|얼마)/.test(q)) {
    if (!cbCan('work') && !cbCan('bom') && !boss) return cbNo('work');
    var r4 = cbMonR18(/지난\s*달/.test(q)), o = cbOut18(r4.a, r4.b), nOut = 0; L('wo').forEach(function (w) { (w.steps || []).forEach(function (s) { if (s.ln === 'OUT' && !s.done) nOut++; }); });
    return { h: '<b>' + r4.lb + ' 외주비</b> 약 ' + cbMoney(o) + ' <span class="sub">받은 외주 공정의 금액 기준</span><div>지금 외주에 나가 있는 공정 ' + nOut + '개</div>' + cbSug(['외주 나간 것']) };
  }
  // 신규 수주
  if (/(신규|새|이번\s*달|지난\s*달|최근)\s*(수주|주문\s*받|오더)/.test(q) && !/잔고|잔량|남은/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales');
    var r5 = cbMonR18(/지난\s*달/.test(q)), so = L('sorder').filter(function (o) { return o.date >= r5.a && o.date <= r5.b; }), sum = 0;
    so.forEach(function (o) { sum += (o.lines || []).reduce(function (s, l) { return s + (+l.qty || 0) * (+l.price || 0); }, 0); });
    return { h: '<b>' + r5.lb + ' 받은 수주 ' + so.length + '건</b> · ' + cbMoney(sum) + (so.length ? cbList(so.slice(-6).reverse(), function (o) { return esc(o.no) + ' ' + esc(custName(o.cust)) + ' · ' + o.date.slice(5) + ' · ' + (o.lines || []).length + '품목'; }) : '') + cbLink('sales', '수주·출하·매출') };
  }
  // 이직·근속
  if (/이직\s*률|퇴사\s*율|퇴사율|평균\s*근속|근속\s*(평균|연수)|오래\s*다닌/.test(q)) {
    if (!cbCan('staff') && !boss) return cbNo('staff');
    var act = activeStaff(), y = today().slice(0, 4), off = L('staff').filter(function (s) { return s.status === 'off' && String(s.leftAt || '').slice(0, 4) === y; });
    var ten = act.filter(function (s) { return s.hire; }).map(function (s) { return dayDiff(s.hire, today()) / 365; }), avgT = ten.length ? ten.reduce(function (a, b) { return a + b; }, 0) / ten.length : 0;
    var top = act.filter(function (s) { return s.hire; }).sort(function (a, b) { return a.hire < b.hire ? -1 : 1; }).slice(0, 3);
    return { h: '<b>근속·이직</b>' + cbList(['재직 ' + act.length + '명 · 평균 근속 약 ' + avgT.toFixed(1) + '년', '올해 퇴사 ' + off.length + '명' + (act.length ? ' (재직 인원 대비 약 ' + Math.round(off.length / (act.length + off.length) * 100) + '%)' : ''), '오래 다닌 사람: ' + top.map(function (s) { return esc(s.name) + ' ' + Math.floor(dayDiff(s.hire, today()) / 365) + '년'; }).join(', ')], function (x) { return x; }) };
  }
  // 평균 급여
  if (/평균\s*(급여|월급|임금|연봉)|(급여|월급|임금)\s*평균/.test(q)) {
    if (!cbCan('pay')) return cbNo('pay');
    var lm6 = /이번\s*달/.test(q) ? false : true, mon = cbMonR18(lm6).a.slice(0, 7), xs = activeStaff().filter(function (s) { return s.wage; }).map(function (s) { return payCalc(s, mon).gross || 0; }).filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; });
    if (!xs.length) return { h: '급여 자료가 없습니다.' };
    var av = xs.reduce(function (a, b) { return a + b; }, 0) / xs.length, md = xs[Math.floor(xs.length / 2)];
    return { h: '<b>' + (+mon.slice(5, 7)) + '월 급여(지급 합계) — ' + xs.length + '명</b>' + cbList(['평균 ' + cbMoney(av), '가운데 값 ' + cbMoney(md), '가장 적은 ' + cbMoney(xs[0]) + ' · 가장 많은 ' + cbMoney(xs[xs.length - 1])], function (x) { return x; }) + '<div class="sub">연장·야간 수당이 들어간 금액입니다. 개인별 금액은 급여 화면에서.</div>' };
  }
  // 감사 준비 (「감사합니다」와 구분)
  if (/(보안|정기|방산|국정원|방사청|고객)?\s*감사\s*(준비|대비|자료|때|오면|받|일정)|점검\s*(준비|대비)/.test(q)) {
    if (!cbCan('secrep') && !boss) return cbNo('secrep');
    return { h: '<b>보안 점검·감사 준비</b>' + cbList(['1. 보안 → 보안 점검 보고서: 분기를 고르면 계정·접속·대외비·반출·백업이 자동으로 채워짐 → 인쇄·서명', '2. 같은 화면 「감사 대비 묶음 받기」: 접속 기록·권한 변경·반출입 대장·대외비 대장·백업 기록을 한 번에 (PDF·엑셀)', '3. 반출 중인 자료 회수 확인 — 「반출 중인 자료」라고 물어보세요', '4. 보안 서약 안 한 직원 확인 — 「보안 현황」'], function (x) { return x; }) + cbLink('secrep', '보안 점검 보고서') };
  }
  return null;
}
CB_RW16.push([/^(가장|제일)\s*(큰|많이\s*사는|중요한)\s*(고객|거래처|매출처)/, '이번 달 고객별 매출'], [/^(이번\s*달\s*)?(구매|매입)\s*(금액|액|얼마|합계)/, '이번 달 지출'], [/^(지난\s*주|저번\s*주)\s*(요약|정리|보고)/, '지난주 요약 보고서 써 줘'], [/^(월간|이번\s*달)\s*(보고서?|보고)$/, '이번 달 요약 보고서 써 줘']);

var cbAnswer18 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  if (/^(올해|연간)?\s*(목표|매출\s*목표)\s*(는|가|얼마|뭐)?\s*\??$/.test(q)) return { h: '팩토리ONE에는 매출 목표 칸이 아직 없습니다. 올해 매출은 「작년 대비 매출」로 볼 수 있습니다.' + cbSug(['작년 대비 매출', '이번 달 회사 어때']) };
  try { r = cbMore18(q); } catch (e) { r = null; }
  if (!r) return cbAnswer18(q0);
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  return r;
};
