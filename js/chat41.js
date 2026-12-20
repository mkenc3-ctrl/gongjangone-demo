// 팩토리ONE © 2026 이상호 — 젬마봇 41단계 (chat40.js 다음에 읽음): 견적 어림·납품 예정·출하·재고·수리비·근무 현황·상담 (계산·용어는 chat40.js)
'use strict';
function cbMore41(q) {
  var t = today(), m, lead = roleIn('adm ceo fm lead'), mgr = roleIn('adm ceo fm'), yr = { from: t.slice(0, 4) + '-01-01', to: t, lb: '올해' };
  var per = function () { return CB_PER26.test(q) ? cbRange(q) : yr; }, more = function (a, n) { return Math.max(0, a.length - n); }, wn = function (v) { return num(Math.round(v / 100) * 100) + '원'; };
  if (/^NCR|부적합\s*보고서/i.test(q) && /어떻게|쓰는|작성|방법/.test(q)) return { h: '<b>부적합 보고 올리기</b>' + cbL40(['말로: 「W26-204 치수 불량 3개 부적합 보고」', '화면: 품질관리 → 부적합 → 새로 쓰기', '제품은 따로 빼 두고 꼬리표 달기', '원인·처리·재발 방지까지 적어야 끝납니다']) + (cbCan('qc') ? cbLink('qc') : '') };
  /* 견적 */
  var pi = cbItem23(q), wo = cbWoIn(q)[0];
  if (/견적/.test(q) && !/부탁|요청|받아\s*(줘|와|달)|메일/.test(q)) {
    if (!mgr || !cbCan('bom')) return { h: '견적과 원가는 공장장·관리자가 봅니다.' };
    if (!pi && cbName38(q) !== q) return null;   // 이름으로 말한 것은 품번으로 바꿔 다시
    if (!pi) return { h: '품번과 수량을 같이 말하면 원가를 어림해 드립니다. 예) 「SP-H2305 50개 견적」<div class="sub">견적서 양식 출력은 아직 없습니다.</div>' };
    var qn = Math.max(1, +((q.replace(pi.code, '').match(/([0-9]+)\s*(개|EA)/i) || [])[1] || 10)), e = cbEst40(pi.code, qn); if (!e) return { h: esc(pi.code) + '에 BOM이 없어 어림할 수 없습니다.' + cbLink('bom') };
    var ls = null; L('sorder').forEach(function (o) { (o.lines || []).forEach(function (l) { if (l.code === pi.code && +l.price && (!ls || o.date > ls.d)) ls = { d: o.date, p: +l.price }; }); });
    return { h: '<b>' + esc(pi.code + ' ' + pi.name) + ' ' + num(qn) + '개 — 개당 원가 약 ' + wn(e.sum) + '</b>' + cbL40(['소재 ' + wn(e.mat) + ' · 가공 ' + wn(e.lab) + ' · 셋팅 몫 ' + wn(e.set) + ' · 외주 ' + wn(e.out), '이익 15% 남기려면 ' + wn(e.sum / 0.85) + ' · 20%면 ' + wn(e.sum / 0.8) + ' · 30%면 ' + wn(e.sum / 0.7), ls ? '지난 수주 단가 ' + num(ls.p) + '원 (' + ls.d + ')' : '']) + '<div class="sub">BOM 표준 시간 × 시간당 비용에 간접비를 더한 어림값입니다. 불량·공구비·운반비는 따로 생각하고, 값은 사람이 정합니다.</div>' + cbSug([pi.code + ' 100개 만들면 며칠', pi.code + ' 원가']) };
  }
  /* 품번 하나 */
  if (pi && pi.kind === '제품') {
    if (/소재|재료|자재/.test(q) && /뭐|무엇|어떤|써|쓰|들어/.test(q) && cbCan('bom')) { var b = bomOf(pi.code); if (b) return { h: '<b>' + esc(pi.code + ' ' + pi.name) + ' 하나에 들어가는 것</b>' + cbList(b.parts || [], function (x) { var i = byId('item', x.item) || {}; return esc((i.code || '') + ' ' + (i.name || '') + ' ' + (i.spec || '')) + ' — ' + x.qty + esc(i.unit || '') + (x.memo ? ' <span class="sub">' + esc(x.memo) + '</span>' : ''); }) }; }
    if (/불량/.test(q) && /이력|기록|몇|얼마|왜/.test(q)) {
      if (!cbCan('qc')) return cbNo('qc'); var nc = L('ncr').filter(function (x) { return x.code === pi.code; }).sort(function (a, c) { return a.date < c.date ? 1 : -1; }), g = 0, bd = 0; L('prod').forEach(function (x) { if ((byId('wo', x.wo) || {}).code === pi.code) { g += +x.good || 0; bd += +x.bad || 0; } });
      return { h: '<b>' + esc(pi.code + ' ' + pi.name) + ' 불량 ' + bd + '개</b>' + (g + bd ? ' (작업일보 ' + cbR40(bd / (g + bd) * 100) + '%)' : '') + (nc.length ? cbList(nc.slice(0, 6), function (x) { return x.date.slice(5) + ' ' + esc(x.type || '') + ' ' + (x.qty || 0) + '개 — ' + esc(x.cause || '원인 아직'); }, more(nc, 6)) : '<div>부적합 보고서는 없습니다.</div>') + cbLink('qc') };
    }
  }
  /* 작업지시 */
  if (wo && /외주/.test(q) && /어디|누구|업체|보내/.test(q) && !/얼마|비/.test(q)) {
    if (!cbCan('work')) return cbNo('work'); var os = (wo.steps || []).filter(function (s) { return s.ln === 'OUT'; });
    return { h: os.length ? '<b>' + esc(wo.no) + ' 외주 공정</b>' + cbList(os, function (s) { var vd = s.vendor || bomOutVendor(wo, s); return esc(s.name) + ' — ' + esc(vd ? custName(vd) : '업체 안 정함') + ' · ' + (s.done ? '받음' : s.sent ? '보냄 ' + String(s.sent).slice(5, 10) : '아직'); }) : esc(wo.no) + '에는 외주 공정이 없습니다.' };
  }
  if (wo && /(끝나|끝내|다\s*하)면?.{0,6}(다음|뭐)/.test(q) && !/공정/.test(q)) {
    if (!cbCan('work')) return cbNo('work'); var cu = woCur(wo), nx = L('wo').filter(function (w) { return w.id !== wo.id && w.status !== 'done' && w.status !== 'cancel' && cu && (w.steps || []).some(function (s) { return !s.done && s.ln === cu.ln; }); }).sort(function (a, c) { return a.due < c.due ? -1 : 1; })[0];
    return { h: nx ? esc(wo.no) + ' 다음은 납기가 빠른 <b>' + esc(nx.no + ' ' + nx.name) + '</b> (납기 ' + nx.due.slice(5) + ') 순서입니다.<div class="sub">납기로만 봤습니다. 셋팅이 비슷한 것을 이어 하는 판단은 반장이 합니다.</div>' : '같은 반에 기다리는 다른 작업이 없습니다.' };
  }
  if (!wo && /(제일|가장).{0,4}(오래|많이).{0,4}(밀린|묵은|지난|된).{0,3}(작업|거|것|일)/.test(q)) {
    if (!cbCan('work')) return cbNo('work'); var op = L('wo').filter(function (w) { return w.status !== 'done' && w.status !== 'cancel'; }).sort(function (a, c) { return (a.start || a.at || '') < (c.start || c.at || '') ? -1 : 1; })[0];
    return op ? { h: '가장 오래된 작업은 <b>' + esc(op.no + ' ' + op.name) + '</b>입니다. 시작 ' + String(op.start || op.at).slice(0, 10) + ' · ' + woPct(op) + '% · 납기 ' + op.due + cbSug([op.no + ' 왜 늦어']) } : { h: '진행 중인 작업이 없습니다.' };
  }
  if (!wo && (m = q.match(/(오늘|내일|모레|이번\s*주)\s*(까지|안에)/)) && /끝|해야|마쳐/.test(q)) return cbAnswer41(m[1] + ' 납기 몇 건');
  /* 납품·출하 */
  var cs = cbCust23(q);
  if (cs && /(납품|출하)\s*(할|예정|일정|해야|언제)/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales'); var rw = []; L('sorder').forEach(function (so) { var s0 = soState(so); if (so.cust !== cs.id || s0 === 'done' || s0 === 'cancel') return; so.lines.forEach(function (l, i) { var lf = l.qty - shippedQty(so.id, i); if (lf > 0) rw.push([l.due || so.due || '', so.no, l, lf]); }); }); rw.sort(function (a, c) { return a[0] < c[0] ? -1 : 1; });
    return { h: '<b>' + esc(cs.name) + ' 보낼 것 ' + rw.length + '건</b>' + (rw.length ? cbList(rw, function (x) { return (x[0] ? x[0].slice(5) : '납기 없음') + ' · ' + esc(x[2].code + ' ' + (x[2].name || '')) + ' ' + num(x[3]) + '개 <span class="sub">' + esc(x[1]) + '</span>' + (x[0] && x[0] < t ? ' · <b>' + dayDiff(x[0], t) + '일 지남</b>' : ''); }) : '<div>남은 주문이 없습니다.</div>') + cbLink('sales') };
  }
  if (/출하(한|된|했)|납품(한|된|했)|보낸\s*(거|것|제품)/.test(q) && CB_PER26.test(q) && !/얼마|금액|안\s|외주/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales'); var rr = cbRange(q), sp = L('ship').filter(function (x) { return x.status === 'done' && x.date >= rr.from && x.date <= rr.to; }).sort(function (a, c) { return a.date < c.date ? 1 : -1; });
    return { h: '<b>' + rr.lb + ' 출하 ' + sp.length + '건</b>' + (sp.length ? cbList(sp.slice(0, 7), function (x) { return x.date.slice(5) + ' ' + esc(custName(x.cust)) + ' · ' + (x.lines || []).map(function (l) { return esc((byId('item', l.item) || {}).code || '') + ' ' + num(l.qty) + '개'; }).join(', '); }, more(sp, 7)) : '') + cbLink('sales') };
  }
  /* 재고·발주·수리비 */
  if (/(안\s*쓰는|오래\s*(된|안|묵)|안\s*움직|잠자는|악성|묵은|장기).{0,8}(재고|자재|품목)/.test(q)) {
    if (!cbCan('stock')) return cbNo('stock'); var mv = {}, sm = stockMap(), st = t; L('stockio').forEach(function (x) { if (x.date < st) st = x.date; if (x.io !== 'base' && (!mv[x.item] || x.date > mv[x.item])) mv[x.item] = x.date; });
    var dead = L('item').filter(function (i) { return i.kind !== '제품' && sm[i.id] > 0 && (!mv[i.id] || mv[i.id] < addDays(t, -90)); }).map(function (i) { return { i: i, a: sm[i.id] * (+i.price || 0) }; }).sort(function (a, c) { return c.a - a.a; });
    return { h: '<b>안 움직인 재고 ' + dead.length + '품목' + (mgr ? ' · 약 ' + cbMoney(dead.reduce(function (a, x) { return a + x.a; }, 0)) : '') + '</b>' + cbList(dead.slice(0, 7), function (x) { return esc(x.i.code + ' ' + x.i.name + ' ' + (x.i.spec || '')) + ' — ' + num(sm[x.i.id]) + esc(x.i.unit || '') + (mgr && x.a ? ' · ' + cbMoney(x.a) : ''); }, more(dead, 7)) + '<div class="sub">' + (st > addDays(t, -90) ? '재고 기록이 ' + st + '부터라 그 뒤로 한 번도 안 움직인 것입니다. 석 달이 지나면 더 정확해집니다.' : '90일 동안 들어오거나 나간 적이 없는 것입니다.') + '</div>' + cbLink('stock') };
  }
  if (/(거래처|업체|매입처)\s*별/.test(q) && /발주|매입|구매/.test(q)) {
    if (!cbCan('buy')) return cbNo('buy'); var R2 = per(), V2 = {}; L('po').forEach(function (p) { if (p.date < R2.from || p.date > R2.to || p.status === 'cancel') return; V2[p.vendor] = (V2[p.vendor] || 0) + (p.lines || []).reduce(function (a, l) { return a + l.qty * (+l.price || 0); }, 0); }); var vk = Object.keys(V2).sort(function (a, c) { return V2[c] - V2[a]; });
    return { h: '<b>' + R2.lb + ' 거래처별 발주 금액</b>' + (vk.length ? cbList(vk.slice(0, 8), function (k) { return esc(custName(k)) + ' — <b>' + cbMoney(V2[k]) + '</b>'; }, more(vk, 8)) : '<div>발주 기록이 없습니다.</div>') + '<div class="sub">발주서 금액 기준 (공급가)</div>' + cbLink('buy') };
  }
  if (/수리비|수리\s*비용|정비\s*비용/.test(q) && !/누가|결재/.test(q) && !cbEq23(q)) {
    if (!mgr && !cbCan('equip')) return cbNo('equip'); var R3 = per(), fx = L('eqfail').filter(function (x) { var dd = String((x.repair || {}).end || x.at).slice(0, 10); return x.repair && +x.repair.cost && dd >= R3.from && dd <= R3.to; }).sort(function (a, c) { return c.repair.cost - a.repair.cost; });
    return { h: '<b>' + R3.lb + ' 수리비 ' + cbMoney(fx.reduce(function (a, x) { return a + +x.repair.cost; }, 0)) + ' · ' + fx.length + '건</b>' + cbList(fx.slice(0, 6), function (x) { return esc((byId('equip', x.eq) || {}).name || '') + ' — ' + cbMoney(+x.repair.cost) + ' <span class="sub">' + esc(x.repair.memo || x.symptom || '') + '</span>'; }, more(fx, 6)) + '<div class="sub">「고장·수리」에 금액을 적은 것만 더했습니다.</div>' + cbLink('equip') };
  }
  if (/(놀고|쉬고|안\s*돌|비어|노는)\s*(있는)?\s*(기계|설비|호기|MCT|선반)/i.test(q)) {
    if (!lead) return null; var us = {}; L('prod').forEach(function (x) { if (x.date >= addDays(t, -7) && x.eq) us[x.eq] = (us[x.eq] || 0) + (+x.hrs || 0); }); var idle = L('equip').filter(function (x) { return x.status !== 'off' && /MCT|선반|밴드쏘|연삭|방전|CNC/i.test(x.name || ''); }).map(function (x) { return [x.name, us[x.name] || us[x.id] || 0]; }).sort(function (a, c) { return a[1] - c[1]; });
    return { h: '<b>최근 7일 덜 돈 설비</b>' + cbList(idle.slice(0, 6), function (x) { return esc(x[0]) + ' — ' + cbR40(x[1]) + '시간'; }) + '<div class="sub">기계에 직접 이은 값이 아니라 작업일보에 적은 시간입니다.</div>' };
  }
  /* 사람·근무 */
  if ((m = q.match(/([0-9]+)\s*년\s*(넘|이상)/)) && /직원|사람|근속|다닌/.test(q)) { if (!cbCan('staff')) return cbNo('staff'); var ys = activeStaff().filter(function (s) { return s.hire && dayDiff(s.hire, t) >= m[1] * 365.25; }).sort(function (a, c) { return a.hire < c.hire ? -1 : 1; }); return { h: '<b>' + m[1] + '년 넘게 다닌 직원 ' + ys.length + '명</b>' + cbList(ys.slice(0, 10), function (s) { return esc(s.name) + ' — ' + s.hire + ' (' + Math.floor(dayDiff(s.hire, t) / 365.25) + '년)'; }, more(ys, 10)) }; }
  if (/연차.{0,8}(안\s*쓴|하나도|한\s*번도)/.test(q)) {
    if (!cbCan('staff')) return cbNo('staff'); var zl = activeStaff().map(function (s) { var v = lvEntitle(s); return v ? [s, v.days, lvUsed(s, v.from, v.to)] : null; }).filter(function (x) { return x && x[1] > 0 && !x[2]; }).sort(function (a, c) { return c[1] - a[1]; });
    return { h: '<b>연차를 하루도 안 쓴 사람 ' + zl.length + '명</b>' + cbList(zl.slice(0, 8), function (x) { return esc(x[0].name) + ' — ' + x[1] + '일 남음'; }, more(zl, 8)) + '<div class="sub">이 프로그램에 적힌 휴가 기준입니다. 연차 사용 촉진은 근로기준법 제61조의 순서와 시기를 지켜야 합니다. 참고용</div>' };
  }
  var who = typeof cbStaffIn === 'function' ? cbStaffIn(q) : null;
  if (who && /근무\s*시간|일한\s*시간|몇\s*시간/.test(q) && /이번\s*주|지난\s*주|저번\s*주|오늘|어제/.test(q) && !/작업/.test(q)) {
    if (who !== myStaff() && !cbCan('attsum')) return cbNo('attsum'); var R4 = cbRange(q), s4 = attSum(attRange(who.id, R4.from, R4.to > t ? t : R4.to));
    return { h: '<b>' + esc(who.name) + ' ' + R4.lb + ' ' + cbR40(s4.work / 60) + '시간</b>' + cbL40(['출근 ' + s4.days + '일 · 연장 ' + cbR40(s4.ot / 60) + '시간 · 밤 ' + cbR40(s4.night / 60) + '시간', /주/.test(R4.lb) && s4.work > 2880 ? '48시간을 넘었습니다. 1주 52시간(연장 12시간)까지입니다.' : '']) + '<div class="sub">출퇴근 찍은 기록 기준</div>' };
  }
  if (/(야간|밤)\s*(근무|일한|작업)\s*(자|한\s*사람|사람|누구|몇)|야간\s*(누구|몇\s*명)|(주말|휴일|일요일)\s*(특근|근무|출근).{0,6}(몇|누구|누가|사람|자)/.test(q)) {
    if (!cbCan('attsum')) return cbNo('attsum'); var nt = /야간|밤/.test(q), R5 = cbRange(q), rs = activeStaff().map(function (s) { var a = attSum(attRange(s.id, R5.from, R5.to > t ? t : R5.to)); return [s.name, nt ? a.night : a.hol]; }).filter(function (x) { return x[1] >= 30; }).sort(function (a, c) { return c[1] - a[1]; });
    return { h: '<b>' + R5.lb + ' ' + (nt ? '야간(밤 10시~아침 6시)' : '휴일') + ' 근무 ' + rs.length + '명</b>' + (rs.length ? cbList(rs.slice(0, 8), function (x) { return esc(x[0]) + ' — ' + cbR40(x[1] / 60) + '시간'; }, more(rs, 8)) : '<div>없습니다.</div>') + cbLink('attsum') };
  }
  if (/작업\s*일보.{0,6}(누가|누구)?\s*(냈|쓴|올린|제출|적은)/.test(q) && !/안\s|못|어떻게/.test(q)) {
    if (!lead) return null; var R6 = cbRange(CB_PER26.test(q) ? q : '오늘'), wp = {}; L('prod').forEach(function (x) { if (x.date >= R6.from && x.date <= R6.to) wp[x.staff] = (wp[x.staff] || 0) + 1; }); var wk = Object.keys(wp);
    return { h: '<b>' + R6.lb + ' 작업일보 낸 사람 ' + wk.length + '명</b>' + (wk.length ? cbList(wk.slice(0, 10), function (k) { return esc(staffName(k)) + ' ' + wp[k] + '건'; }, more(wk, 10)) : '<div>아직 없습니다.</div>') + cbSug(['작업일보 안 쓴 사람']) };
  }
  if (/공지.{0,6}(안\s*읽은|못\s*본|안\s*본)\s*(사람|직원|누구)/.test(q)) {
    if (!lead) return null; var ns = L('notice').filter(function (n) { return !n.until || n.until >= t; }).sort(function (a, c) { return a.at < c.at ? 1 : -1; }).slice(0, 4), US = L('_user').filter(function (u) { return !u.off && u.staff && (staffOf(u.staff) || {}).status !== 'off'; });
    return { h: '<b>공지마다 안 읽은 사람</b>' + cbList(ns, function (n) { var no = US.filter(function (u) { return noticeFor(n, u) && !readOf(n, u); }); return esc(n.title) + ' — ' + no.length + '명' + (no.length ? ' <span class="sub">' + esc(no.slice(0, 5).map(function (u) { return u.name; }).join(', ')) + (no.length > 5 ? ' 외' : '') + '</span>' : ''); }) + '<div class="sub">계정이 있는 직원 기준입니다. 직원 로그인을 켜지 않았으면 읽음 기록이 쌓이지 않습니다.</div>' + cbLink('notice') };
  }
  if (/반차.{0,6}(시간|몇\s*시)/.test(q)) { var w5 = W(), bk = (w5.breaks || [])[0]; return { h: '반차는 하루 근무(' + w5.day / 60 + '시간)의 절반인 <b>' + w5.day / 120 + '시간</b>입니다. 근무 ' + w5.start + '~' + w5.end + (bk ? ', 점심 ' + bk[0] + '~' + bk[1] : '') + '. 몇 시에 나눌지는 회사가 정합니다.<div class="sub">반차는 법에 따로 없고 회사 규칙으로 쓰는 제도입니다. 참고용</div>' }; }
  if (/지각.{0,8}(어떻게\s*돼|벌|깎|불이익)/.test(q)) return { h: '늦은 시간만큼은 임금에서 뺄 수 있습니다. 그보다 더 깎는 것은 「감급」이라 취업규칙에 있어야 하고 한도가 있습니다 (근로기준법 제95조).<div class="sub">참고용 — 노무사 확인. 늦을 때는 반장에게 먼저 알리세요.</div>' };
  if (/(특근|잔업|연장\s*근무)\s*(신청|올리|하고\s*싶)/.test(q)) return { h: '특근·잔업은 반장에게 말해 정합니다. 그날 출근·퇴근을 찍으면 시간이 저절로 계산됩니다. 미리 결재가 필요하면 문서·결재의 「일반 기안」으로 올립니다.<div class="sub">연장은 서로 합의해서 1주 12시간까지입니다 (근로기준법 제53조, 참고용).</div>' + (cbCan('appr') ? cbLink('appr') : '') };
  if (/출장\s*(신청|올리|가야|결재|보고)/.test(q)) return { h: '출장은 문서·결재 → 「일반 기안」에 날짜·가는 곳·할 일을 적어 올리고, 다녀온 뒤 쓴 돈은 「지출결의」로 올립니다.' + (cbCan('appr') ? cbLink('appr') : '') };
  /* 상담 */
  if (/로봇|자동화/.test(q) && /도입|어때|살까|좋|필요/.test(q)) return { h: '<b>로봇을 들이기 전에</b>' + cbL40(['같은 물건을 오래 만드는 일에 맞습니다. 다품종 소량은 바꾸는 시간이 더 들 수 있습니다', '먼저 보기: 셋팅 시간, 밤에 무인으로 돌릴 품번, 소재 물리는 방법', '싼 것부터: 공구 미리 준비, 바이스 통일, 기계 안 자동 측정', '들일 때는 위험성평가와 안전 울타리 확인', '지원 사업은 해마다 바뀌니 중소벤처기업부 공고 확인']) + cbSug(['가장 오래 걸리는 공정', '멈춘 이유']) };
  if (/납기.{0,6}(단축|줄이|당기|빨리)/.test(q) && !wo) return { h: '<b>납기를 줄이려면</b>' + cbL40(['수주한 날 소재부터 발주', '외주는 앞 공정이 끝나기 전에 날짜를 미리 잡기', '도면 질문은 첫날 한꺼번에 묻기', '오래 걸리는 공정 앞에 일이 끊기지 않게 하기', '비슷한 품번을 이어서 셋팅 줄이기', '큰 로트는 나눠 먼저 된 것부터 다음 공정으로']) + cbSug(['가장 오래 걸리는 공정', '멈춘 이유', '늦을 것 같은 작업']) };
  if (/단가.{0,6}(협상|올려\s*달|네고)/.test(q) && mgr) return { h: '<b>단가 이야기할 때</b>' + cbL40(['근거 숫자: 품번 원가, 소재값 오른 것, 셋팅 시간, 로트 수량', '그냥 올려 달라보다 조건으로 — 로트를 키우면 얼마, 납기를 늘리면 얼마', '소재값은 따로 떼어 연동하자고 제안 (납품대금 연동제 대상인지 확인)', '손해 나는 품번만 골라 하나씩', '약속은 메일이나 발주서로 남기기']) + cbSug(['손해 본 로트']) };
  if (/창립|개업|설립/.test(q) && /기념|언제|며칠|몇\s*년/.test(q)) return { h: '회사 창립일을 적는 칸은 없습니다. 쉬는 날이면 설정 → 근무 규칙의 휴일 목록에 넣으면 근태와 일정에 나옵니다.' };
  if (/온도|습도/.test(q) && !/절삭|열처리|소재/.test(q)) return { h: '온도계와 이어져 있지 않아 지금 온도는 모릅니다. 정밀 측정은 20℃가 기준이니 측정실 온도를 검사 기록 메모에 적어 두세요.' };
  if (/(^|\s)(비|눈)(가|이)?\s*(오면|온대|온다)|태풍/.test(q)) return { h: '<b>비·눈·태풍 전에</b>' + cbL40(['소재·완제품을 문 쪽과 바닥에서 치우기 (녹·물기)', '배수구·지붕 새는 곳, 콘센트에 물이 닿는지 보기', '출하가 있으면 포장에 비닐 한 겹, 운송 시간 다시 확인', '바닥 미끄럼 주의']) };
  if (/^(너|네|니|젬마봇|챗봇)(의)?\s*이름|^(너|넌|당신은?)\s*누구/.test(q)) return { h: '팩토리ONE 젬마봇입니다. 이 공장 자료를 찾아 답하고, 확인을 받아 기록도 올립니다.' };
  if (/바보|멍청|답답|짜증|쓸모\s*없|엉터리/.test(q) && q.length < 20) return { h: '답이 시원치 않았다면 죄송합니다. 번호나 기간을 넣어 주시면 더 잘 찾습니다. 예) 「W26-204 어디까지」, 「지난달 불량」' + cbSug(['오늘 챙길 일']) };
  return null;
}
var cbAnswer41 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), c = q, r = null;
  if (/[가-힣]/.test(q) && !CB.slot && !/^공지\s*[:：]/.test(q)) {
    try { r = cbShop40(q); } catch (e) { }
    if (!r) { try { c = cbClean38(q) || q; r = cbMore41(c); if (!r) { var n = cbName38(c); if (n !== c) { r = cbMore41(n); if (r) c = n; } } } catch (e) { r = null; } }
  }
  if (!r) return cbAnswer41(q0);
  CB.prevQ = c; CB.lastQ = c; CB.wantAgent = false; CB.t22 = null; CB33.q = c; CB33.h = r.h; var sb = null; try { sb = cbSubj26(c); } catch (e) { } if (sb) CB.s26 = { q: c, k: sb.k, nm: sb.nm };
  return r;
};
