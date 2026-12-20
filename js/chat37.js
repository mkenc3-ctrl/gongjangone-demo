// 팩토리ONE © 2026 이상호 — 젬마봇 37단계 (chat36.js 다음에 읽음)
// 기간 납기 목록, 품번 하나의 걸리는 시간(BOM 셋팅+개당)·원가, 공정별 사람·기다리는 작업·오래 걸리는 공정, 입출고 목록, 고객 주문, 작업표준, 무재해 일수
'use strict';
function cbPer37(q) {   // 앞으로 오는 기간까지
  var t = today(), m = t.slice(0, 7);
  if (/다음\s*달|담\s*달/.test(q)) { var n = monthPrev(m, 1); return { from: n + '-01', to: monthEnd(n), lb: '다음 달' }; }
  if (/다음\s*주|담\s*주/.test(q)) { var mo = addDays(monday(t), 7); return { from: mo, to: addDays(mo, 6), lb: '다음 주' }; }
  if (/이번\s*주/.test(q)) return { from: monday(t), to: addDays(monday(t), 6), lb: '이번 주' };
  if (/이번\s*달|이달/.test(q)) return { from: m + '-01', to: monthEnd(m), lb: '이번 달' };
  if (/내일/.test(q)) return { from: addDays(t, 1), to: addDays(t, 1), lb: '내일' };
  return cbRange(q);
}
function cbTime37(code, n) {   // BOM으로 걸리는 시간
  var b = bomOf(code); if (!b) return null; var set = 0, run = 0, out = 0, big = null;
  (b.steps || []).forEach(function (s) { if (s.ln === 'OUT') { out++; return; } var h = (+s.setup || 0) + (+s.cyc || 0) * n / 60; set += +s.setup || 0; run += (+s.cyc || 0) * n / 60; if (!big || h > big.h) big = { n: s.name, h: h }; });
  return { set: set, run: run, out: out, big: big, tot: set + run };
}
function cbStep37(q) { var u = q.replace(/\s/g, ''), best = ''; L('wo').forEach(function (w) { (w.steps || []).forEach(function (s) { var n = String(s.name || ''), k = n.replace(/\s|\(.*?\)/g, ''), sh = k.replace(/^(MCT|CNC|5축|3차원)/, ''); if (k.length >= 2 && u.indexOf(k) >= 0 && k.length > best.length) best = k; else n.split(/[·\s]/).forEach(function (x) { if (x.length >= 2 && !/^(CNC|MCT|5축|선반|검사|출하|가공|1차|2차|프로그램|작업)$/.test(x) && u.indexOf(x) >= 0 && !best) best = x; }); }); }); return best; }
function cbMore37(q) {
  var t = today(), mgr = roleIn('adm ceo fm'), h1 = function (v) { return Math.round(v * 10) / 10; }, it = cbItem23(q), m;
  // 품번 하나: 걸리는 시간
  if (it && it.kind === '제품' && /(얼마나|며칠|몇\s*시간|시간|기간|언제까지).{0,8}(걸|돼|되|만들|필요|나와)?|만들면|만드는\s*데/.test(q) && !/출하|납기|마지막|얼마\s*$|가격|단가/.test(q)) {
    if (!cbCan('work')) return cbNo('work'); m = q.replace(it.code, '').match(/([0-9][0-9,]*)\s*(개|EA|ea|pcs)?/); var n = m ? Math.max(1, +m[1].replace(/,/g, '')) : 1, T = cbTime37(it.code, n);
    if (!T) return { h: esc(it.code) + '에 공정 순서·시간(BOM)이 없어 셈할 수 없습니다.' + (cbCan('bom') ? cbLink('bom') : '') };
    return { h: '<b>' + esc(it.code + ' ' + it.name) + ' ' + num(n) + '개</b>' + cbList(['작업 시간 <b>약 ' + num(h1(T.tot)) + '시간</b> (셋팅 ' + h1(T.set) + ' + 가공·검사 ' + num(h1(T.run)) + ')', '하루 8시간 한 대·한 사람씩 이어서 하면 약 <b>' + Math.ceil(T.tot / 8) + '일</b>' + (T.out ? ' + 외주 ' + T.out + '번 (한 번에 ' + (+costCfg().outDays || 5) + '일로 봄)' : ''), T.big ? '가장 긴 공정: ' + esc(T.big.n) + ' ' + h1(T.big.h) + '시간' : '', n < 20 ? '개당 ' + h1(T.tot / n) + '시간 — 수량이 적을수록 셋팅 몫이 큼 (50개면 개당 ' + h1(cbTime37(it.code, 50).tot / 50) + '시간)' : '개당 ' + h1(T.tot / n) + '시간'].filter(Boolean), function (x) { return x; }) + '<div class="sub">BOM의 셋팅 시간·개당 시간으로 셈했습니다. 지금 밀린 일은 넣지 않았습니다.</div>' + cbSug(['반별 밀린 일', it.code + ' 원가']) };
  }
  // 품번 하나: 원가·남는 돈
  if (it && it.kind === '제품' && /원가|이익|남는|남아|마진|손해|손익/.test(q)) {
    if (!mgr || !cbCan('bom')) return { h: '원가·이익은 공장장·관리자가 봅니다.' }; var pr = profitByCode().find(function (x) { return x.code === it.code; }), lw = L('wo').filter(function (w) { return w.code === it.code && w.status !== 'cancel'; }).sort(function (a, b) { return (a.start || '') < (b.start || '') ? 1 : -1; })[0], c = lw && woCost(lw);
    return { h: '<b>' + esc(it.code + ' ' + it.name) + '</b>' + (pr ? cbList(['끝난 작업 ' + pr.n + '건: 받은 돈 ' + cbMoney(pr.sales) + ' · 든 돈 ' + cbMoney(pr.cost), '이익률 <b>' + Math.round(pr.m) + '%</b>' + (pr.m < 0 ? ' — 손해' : '')], function (x) { return x; }) : '<div>끝난 작업이 없어 이익은 아직 모릅니다.</div>') + (c ? '<div>가장 최근 ' + esc(lw.no) + (lw.status === 'done' ? '' : ' (진행 중, 지금까지)') + ' — 소재 ' + cbMoney(c.mat) + ' · 사람 ' + cbMoney(c.lab) + ' · 외주 ' + cbMoney(c.out) + ' · 기계 등 ' + cbMoney(c.ovh) + '</div>' : '') + '<div class="sub">작업일보 시간 × 설정한 시간당 비용으로 어림한 값입니다.</div>' + cbLink('bom') };
  }
  // 사람 순위는 매기지 않고 기록만
  if (/(제일|가장|많이).{0,6}(많이\s*)?만든\s*(사람|직원)/.test(q)) return cbAnswer37((/지난\s*주|저번\s*주/.test(q) ? '지난주' : /지난\s*달|저번\s*달/.test(q) ? '지난달' : '이번 달') + ' 사람별 생산');
  // 기간 납기·끝나는 작업
  if (/(납기|끝나는|끝낼|마감).{0,8}(몇|있|작업|건|목록|거|것|뭐)?/.test(q) && /다음\s*(달|주)|담\s*(달|주)|이번\s*(주|달)|내일|오늘/.test(q) && !it && !cbWoIn(q).length && !/위험|늦|지연|일일|마감\s*안|출하|준수|몇\s*시|세금|급여|계약|지킨|연기/.test(q) && /몇|작업|건|목록|끝나는|있|납기(는|은)?\s*[?？]?$/.test(q)) {
    if (!cbCan('work')) return cbNo('work'); var p = cbPer37(q), ws = L('wo').filter(function (w) { return w.status !== 'done' && w.status !== 'cancel' && w.due >= p.from && w.due <= p.to; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; });
    return { h: '<b>' + p.lb + ' 납기 ' + ws.length + '건</b> <span class="sub">' + p.from.slice(5) + ' ~ ' + p.to.slice(5) + '</span>' + (ws.length ? cbList(ws, function (w) { var f = woForecast(w); return w.due.slice(5) + ' · ' + esc(w.no + ' ' + w.name) + ' ' + num(w.qty) + '개 · ' + woPct(w) + '%' + (f.late > 0 ? ' · <b>' + f.late + '일 늦을 듯</b>' : ''); }) : '<div>그 기간에 납기인 작업지시가 없습니다.</div>') + cbLink('work') };
  }
  // 오래 걸리는 공정
  if (/(오래|시간).{0,4}(걸리|많이|드는).{0,4}(공정|작업|일)/.test(q) && !it) { if (!cbCan('prod') || !roleIn('adm ceo fm lead')) return { h: '공정별 시간은 반장·공장장이 봅니다.' }; var R0 = cbRange(q), A = {}, tt = 0; L('prod').forEach(function (x) { if (x.date < R0.from || x.date > R0.to) return; var k = x.stepName || '기타', a = A[k] = A[k] || [0, 0]; a[0] += +x.hrs || 0; a[1] += (+x.good || 0) + (+x.bad || 0); tt += +x.hrs || 0; }); var ks = Object.keys(A).sort(function (a, b) { return A[b][0] - A[a][0]; }); return { h: '<b>' + R0.lb + ' 시간이 많이 든 공정</b>' + cbList(ks.slice(0, 6), function (k) { return esc(k) + ' — <b>' + num(Math.round(A[k][0])) + '시간</b> (' + Math.round(A[k][0] / (tt || 1) * 100) + '%)' + (A[k][1] ? ' · 개당 ' + h1(A[k][0] / A[k][1]) + '시간' : ''); }) + cbSug(['반별 밀린 일', '멈춘 이유']) }; }
  // 공정 이름으로: 누가 · 기다리는 것
  var st = !it && !cbWoIn(q).length ? cbStep37(q) : '';
  if (st && /누가|누구|할\s*줄|하는\s*사람|담당/.test(q) && !/설비|호기|반장|제일|많이/.test(q)) {
    if (!roleIn('adm ceo fm lead')) return { h: '맡은 사람은 반장에게 물어보세요.' }; var who = {}; L('prod').forEach(function (x) { if (x.date >= addDays(t, -60) && String(x.stepName || '').replace(/\s/g, '').indexOf(st) >= 0) who[x.staff] = (who[x.staff] || 0) + (+x.hrs || 0); }); var wk = Object.keys(who).filter(function (k) { return (staffOf(k) || {}).status !== 'off' && staffOf(k); }).sort(function (a, b) { return who[b] - who[a]; });
    return { h: '<b>최근 60일 「' + esc(st) + '」을(를) 한 사람</b>' + (wk.length ? cbList(wk.slice(0, 8), function (k) { return esc(staffOf(k).name) + ' ' + h1(who[k]) + '시간'; }, Math.max(0, wk.length - 8)) : '<div>작업일보 기록이 없습니다.</div>') };
  }
  if (st && /(보낼|할|안\s*한|못\s*한|남은|기다리|대기|밀린|차례).{0,4}(거|것|작업|일|게)?|대기$/.test(q) && !/사람|방법|어떻게/.test(q) && q.length < 22) {
    if (!cbCan('work')) return cbNo('work'); var now = [], later = []; L('wo').forEach(function (w) { if (w.status === 'done' || w.status === 'cancel') return; var c2 = woCur(w), ix = function (s) { return String(s.name || '').replace(/\s/g, '').indexOf(st) >= 0; }; if (c2 && ix(c2)) now.push(w); else if ((w.steps || []).some(function (s) { return !s.done && ix(s); })) later.push(w); });
    var li = function (w) { return esc(w.no + ' ' + w.name) + ' ' + num(w.qty) + '개 · 납기 ' + w.due.slice(5); };
    return { h: '<b>「' + esc(st) + '」 지금 할 차례 ' + now.length + '건</b>' + (now.length ? cbList(now, li) : '') + (later.length ? '<div>앞 공정이 끝나면 올 것 ' + later.length + '건</div>' + cbList(later, li) : '') + cbLink('work') };
  }
  // 입고·출고 목록
  if (/(입고|출고|들어온|내준|나간)\s*(한|된)?\s*(자재|소재|것|거|물건|내역|기록)?\s*(뭐|목록|알려|몇|있)?.{0,4}$/.test(q) && /오늘|어제|그저께|이번|지난|저번|최근|[0-9]월/.test(q) && !/외주|출하|직원|사람|수주|돈|예정/.test(q)) {
    if (!cbCan('stock')) return cbNo('stock'); var out = /출고|내준|나간/.test(q), r2 = cbRange(q), io = L('stockio').filter(function (x) { return x.date >= r2.from && x.date <= r2.to && x.io === (out ? 'out' : 'in'); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    return { h: '<b>' + r2.lb + ' ' + (out ? '출고' : '입고') + ' ' + io.length + '건</b>' + (io.length ? cbList(io.slice(0, 7), function (x) { var i = byId('item', x.item) || {}; return x.date.slice(5) + ' ' + esc((i.name || '') + ' ' + (i.spec || '')) + ' ' + num(x.qty) + esc(i.unit || '') + (x.lot ? ' · 로트 ' + esc(x.lot) : '') + (x.ref && x.ref !== '입고' ? ' · ' + esc(x.ref) : ''); }, Math.max(0, io.length - 7)) : '<div>기록이 없습니다.</div>') + cbLink('stock') };
  }
  // 고객 주문
  var cu = cbCust23(q);
  if (cu && /(주문|수주|발주\s*받)/.test(q) && !/잔량|남은|안\s*(보|나)/.test(q)) { if (!cbCan('sales')) return cbNo('sales'); var r3 = CB_PER26.test(q) ? cbRange(q) : { from: addDays(t, -365), to: t, lb: '최근 1년' }, so = L('sorder').filter(function (o) { return o.cust === cu.id && o.date >= r3.from && o.date <= r3.to; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }), am = so.reduce(function (a, o) { return a + (o.lines || []).reduce(function (x, l) { return x + (+l.qty || 0) * (+l.price || 0); }, 0); }, 0); return { h: '<b>' + esc(cu.name) + ' ' + r3.lb + ' 주문 ' + so.length + '건 · ' + cbMoney(am) + '</b>' + cbList(so.slice(0, 5), function (o) { return o.date.slice(5) + ' ' + esc(o.no) + ' · ' + (o.lines || []).map(function (l) { return esc(l.code) + ' ' + num(l.qty) + '개 (납기 ' + String(l.due || '').slice(5) + ')'; }).join(', '); }, Math.max(0, so.length - 5)) + cbLink('sales') }; }
  // 작업표준·NC
  if (/셋팅\s*시트|세팅\s*시트|작업\s*표준|공정도|NC\s*(프로그램|데이터|코드)|프로그램\s*번호|CAM\s*(데이터|파일)/i.test(q)) return { h: '<b>작업표준서·공정도·NC 프로그램</b>' + cbList(['작업표준서·공정도는 <b>검사ONE</b>에서 도면으로 만듭니다', '다 만든 문서는 「기존 자료 올리기」의 「도면·작업표준」에 보관', 'NC 프로그램은 이 프로그램에 넣지 않고 CAM PC에만 둡니다 (대외비)', '공정 순서·셋팅 시간은 BOM에 적으면 새 작업지시에 저절로 들어감'], function (x) { return x; }) + (cbCan('insp') ? cbLink('insp') : '') };
  // 무재해
  if (/무재해|사고\s*(없이|안\s*난)/.test(q)) { var ac = L('acc').filter(function (a) { return !/아차/.test(a.kind || ''); }).sort(function (a, b) { return String(a.date || a.at) < String(b.date || b.at) ? 1 : -1; })[0], d0 = ac && String(ac.date || ac.at).slice(0, 10); return { h: ac ? '마지막 다친 사고(' + d0 + ') 뒤로 <b>' + dayDiff(d0, t) + '일째</b> 사고가 없습니다.<div class="sub">아차사고는 빼고 셌습니다. 숫자를 지키려고 사고를 숨기지 않게 해 주세요.</div>' : '적힌 사고가 없습니다.' }; }
  if (/건의|제안/.test(q) && /들어|있|목록|어디|어떻게|하고/.test(q)) return { h: '건의함은 따로 없습니다. 작업자는 반장에게, 반장은 <b>일일보고</b>의 「결정 요청」에 적으면 공장장·대표가 봅니다. 위험한 곳은 「아차사고 알리기」로 이름 없이도 알릴 수 있습니다.' };
  if (/(명절|추석|설)\s*(선물|상여|보너스)/.test(q)) return { h: '명절 선물·상여는 법으로 정해진 것이 아니고 회사가 정합니다. 해마다 정기로 주거나 취업규칙·계약에 적혀 있으면 지켜야 합니다.<div class="sub">돈으로 주면 급여에 넣어 세금·보험을 계산합니다. 참고용</div>' };
  return null;
}
var cbAnswer37 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  if (!CB.slot) { try { r = cbMore37(q); } catch (e) { r = null; } }
  if (!r) return cbAnswer37(q0);
  CB.prevQ = q; CB.lastQ = q; CB.wantAgent = false; CB.t22 = null; CB33.q = q; CB33.h = r.h; var sb = null; try { sb = cbSubj26(q); } catch (e) { } if (sb) CB.s26 = { q: q, k: sb.k, nm: sb.nm };
  return r;
};
