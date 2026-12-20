// 팩토리ONE © 2026 이상호 — 젬마봇 25단계 (chat24.js 다음에 읽음)
// 사람 이름으로 묻기(몇 시에 왔나·어제 뭐 했나·입사일·계약 끝·시급·어느 반), 야근·지각·결근 순위, 반장·공장장·대표 누구, 회사 주소·번호
// 세금·보험 내는 날, 거래처에 뭐 시켰나, 외주 언제 들어오나, 자재 뭐 시켜야 하나, 품번 몇 개 만들었나, 비상연락망
'use strict';
function cbDay25(q, def) { var r = null; try { r = typeof cbRangeX === 'function' ? cbRangeX(q) : null; } catch (e) { r = null; } if (r && r.from === r.to) return r.from; var t = today(); return /그저께|그제/.test(q) ? addDays(t, -2) : /어제/.test(q) ? addDays(t, -1) : /오늘|지금|아침/.test(q) ? t : def; }
function cbWkday25(d) { while (isHol(d)) d = addDays(d, -1); return d; }
function cbNextBiz25(d) { var n = 0; while (isHol(d) && n++ < 12) d = addDays(d, 1); return d; }
function cbTm25(x) { return x ? String(x).slice(11, 16) : ''; }
function cbTax25() {   // 앞으로 낼 날 (쉬는 날이면 다음 근무일)
  var t = today(), out = [], y = +t.slice(0, 4), m = +t.slice(5, 7), p = function (n) { return (n < 10 ? '0' : '') + n; };
  for (var i = 0; i < 3; i++) { var mm = m + i, yy = y + Math.floor((mm - 1) / 12); mm = (mm - 1) % 12 + 1; var d = yy + '-' + p(mm) + '-10', pm = mm === 1 ? 12 : mm - 1;
    out.push([cbNextBiz25(d), '원천세·지방소득세(' + pm + '월 지급분) 신고·납부']); out.push([cbNextBiz25(d), '4대보험료(' + pm + '월분) 납부']);
    if (mm === 1 || mm === 4 || mm === 7 || mm === 10) out.push([cbNextBiz25(yy + '-' + p(mm) + '-25'), '부가가치세 ' + (mm === 1 ? '2기 확정' : mm === 4 ? '1기 예정' : mm === 7 ? '1기 확정' : '2기 예정') + ' 신고·납부']);
    if (mm === 3) out.push([cbNextBiz25(yy + '-03-31'), '법인세(12월 결산 법인) 신고·납부']); }
  return out.filter(function (x) { return x[0] >= t; }).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
}
function cbMore25(q) {
  var t = today(), boss = roleIn('adm ceo'), fore = roleIn('adm ceo fm lead'), nm = function (s) { return s ? esc(s.name) + ' <span class="sub">' + esc(lineName(s.ln)) + '</span>' : ''; };
  // 세금·보험 날짜
  if (/(원천세|부가세|부가가치세|4대\s*보험|사대\s*보험|법인세|세금)/.test(q) && /언제|일정|기한|날짜|며칠|까지/.test(q) && !/계산서/.test(q)) {
    var k = /원천세/.test(q) ? /원천세/ : /부가/.test(q) ? /부가/ : /보험/.test(q) ? /보험/ : /법인세/.test(q) ? /법인세/ : /./, tx = cbTax25().filter(function (x) { return k.test(x[1]); }).slice(0, 6);
    return { h: '<b>다가오는 신고·납부일</b>' + (tx.length ? cbList(tx, function (x) { return '<b>' + x[0].slice(5) + '</b> ' + esc(x[1]) + ' <span class="sub">' + dayDiff(t, x[0]) + '일 남음</span>'; }) : '<div>석 달 안에 없습니다.' + (/법인세/.test(q) ? ' 12월 결산 법인은 다음 해 3월 말입니다.' : '') + '</div>') + '<div class="sub">쉬는 날이면 다음 근무일로 봤습니다. 원천세 반기 납부, 개인사업자·법인에 따라 달라지니 세무사와 확인하세요. 참고용</div>' };
  }
  // 누가 반장·공장장·대표
  if (/(반장|공장장|대표(님|이사)?|사장(님)?|관리자|책임자)/.test(q) && /누구|이름|누가\s*(반장|공장장|대표)|^(반장|공장장)(들)?\s*(님)?\s*\??$|명단/.test(q) && !/출근|결재|올린|확인/.test(q)) {
    if (/대표|사장/.test(q)) return { h: '대표는 <b>' + esc((S.co || {}).ceo || '') + '</b>입니다.' };
    if (/공장장/.test(q)) { var f = L('_user').filter(function (u) { return u.role === 'fm' && staffOf(u.staff); }); return { h: f.length ? '공장장은 <b>' + f.map(function (u) { return esc(staffOf(u.staff).name); }).join(', ') + '</b>입니다.' : '공장장으로 정해진 계정이 없습니다.' }; }
    if (/관리자/.test(q)) { var a = L('_user').filter(function (u) { return u.role === 'adm'; }); return { h: '프로그램 관리자: <b>' + a.map(function (u) { return esc((staffOf(u.staff) || u).name || ''); }).join(', ') + '</b>' }; }
    return { h: '<b>반장</b>' + cbList(L('_line').filter(function (l) { return l.lead; }), function (l) { return esc(l.name) + ' — <b>' + esc((staffOf(l.lead) || {}).name || '-') + '</b>'; }) };
  }
  // 회사 정보
  if (/(우리\s*)?회사\s*(주소|위치|전화|번호|이름|정보)|^사업자\s*(등록)?\s*번호\??$|우리\s*사업자/.test(q)) { var c = S.co || {}; return { h: '<b>' + esc(c.name || '') + '</b>' + cbList(['대표 ' + esc(c.ceo || '-'), '사업자번호 ' + esc(c.bizNo || '-'), '주소 ' + esc(c.addr || '-'), '전화 ' + esc(c.tel || '-'), '업태·종목 ' + esc((c.bizType || '-') + ' / ' + (c.bizItem || '-'))], function (x) { return x; }) + (boss ? cbLink('setup', '설정') : '') }; }
  // 비상연락망
  if (/비상\s*연락/.test(q)) {
    if (!cbCan('staff')) return { h: '회사 대표 전화 <b>' + esc((S.co || {}).tel || '-') + '</b><div>급하면 반장에게 바로 알리고, 다치거나 불이 나면 119에 먼저 전화하세요.</div>' };
    var ld = L('_line').filter(function (l) { return l.lead; }).map(function (l) { return { l: l.name, s: staffOf(l.lead) }; }).filter(function (x) { return x.s; });
    return { h: '<b>비상 연락 (반별 책임자)</b>' + cbList(ld, function (x) { return esc(x.l) + ' — ' + esc(x.s.name) + ' ' + esc(x.s.phone || '번호 없음'); }) + '<div class="sub">화재·부상은 119 먼저. 직원별 비상 연락처는 직원 정보에서 봅니다.</div>' + cbLink('staff') };
  }
  // 한 사람에 대해
  var s = null; try { s = /누가|누구|제일|가장|순위|사람들/.test(q) ? null : activeStaff().find(function (x) { return x.name && x.name.length >= 2 && q.indexOf(x.name) >= 0; }); } catch (e) { }
  var own = s && ME && s.id === ME.staff;
  if (s) {
    if (/몇\s*시에?\s*(왔|나왔|출근|들어|갔|퇴근)|언제\s*(왔|출근했|퇴근했|갔)/.test(q)) {
      if (!own && !fore) return { h: '다른 사람의 출퇴근 시각은 반장·관리자가 봅니다.' };
      var d = cbDay25(q, t), at = attOn(s.id, d);
      return { h: '<b>' + esc(s.name) + '</b> ' + d.slice(5) + ' ' + (at && at.in ? '출근 <b>' + cbTm25(at.in) + '</b>' + (at.out ? ' · 퇴근 <b>' + cbTm25(at.out) + '</b>' : ' · 아직 퇴근 안 찍음') + (cbTm25(at.in) > W().start && !isHol(d) ? ' <span class="tag warn">지각</span>' : '') : at && at.leave ? esc(at.leave) : '출근 기록이 없습니다.' + (isHol(d) ? ' (쉬는 날)' : '')) };
    }
    if (/뭐\s*(했|하|만들)|무슨\s*일|(한|했던)\s*일|작업\s*(내용|기록)|실적/.test(q)) {
      if (!own && !fore) return { h: '다른 사람의 작업 기록은 반장·관리자가 봅니다.' };
      var r = null; try { r = cbRangeX(q); } catch (e) { } if ((!r || !r.from) && /달|주|올해|[0-9]+월/.test(q)) r = cbRange(q); if (!r || !r.from) { var d1 = cbDay25(q, t); r = { from: d1, to: d1, lb: d1.slice(5) }; }
      var ps = L('prod').filter(function (p) { return p.staff === s.id && p.date >= r.from && p.date <= r.to; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }), g = 0, b = 0, h = 0; ps.forEach(function (p) { g += +p.good || 0; b += +p.bad || 0; h += +p.hrs || 0; });
      return { h: '<b>' + esc(s.name) + ' ' + esc(r.lb || '') + ' 작업</b>' + (ps.length ? ' 양품 ' + num(g) + ' · 불량 ' + num(b) + ' · ' + Math.round(h * 10) / 10 + '시간' + cbList(ps.slice(0, cbN()), function (p) { var w = byId('wo', p.wo) || {}; return p.date.slice(5) + ' ' + esc((w.no || '') + ' ' + (w.name || '')) + ' · ' + esc(p.stepName || '') + (p.eq ? ' · ' + esc(p.eq) : '') + ' · 양품 ' + num(p.good || 0) + (+p.bad ? ' · 불량 ' + p.bad : ''); }, Math.max(0, ps.length - cbN())) : '<div>작업일보 기록이 없습니다.</div>') };
    }
    if (/입사|언제\s*들어왔|몇\s*년\s*(일|됐|째)|근속/.test(q)) { if (!own && !cbCan('staff')) return cbNo('staff'); var dd = s.hire ? dayDiff(s.hire, t) : 0; return { h: '<b>' + esc(s.name) + '</b> 입사 <b>' + (s.hire || '기록 없음') + '</b>' + (s.hire ? ' · ' + (dd >= 365 ? Math.floor(dd / 365.25) + '년 ' : '') + Math.floor(dd % 365.25 / 30.44) + '개월째' : '') }; }
    if (/계약/.test(q) && /언제|끝|만료|기한/.test(q)) { if (!own && !cbCan('staff')) return cbNo('staff'); return { h: '<b>' + esc(s.name) + '</b> 근로계약 ' + (s.contractEnd ? '끝나는 날 <b>' + s.contractEnd + '</b> (' + (dayDiff(t, s.contractEnd) >= 0 ? dayDiff(t, s.contractEnd) + '일 남음' : '지남') + ')' : '끝나는 날이 적혀 있지 않습니다. <span class="sub">기간을 정하지 않은 계약이거나 아직 안 넣은 것입니다.</span>') + (cbCan('staff') ? cbLink('staff/' + s.id, '직원 정보') : '') }; }
    if (/시급|기본급|월급\s*(이)?\s*얼마로|임금\s*(기준|단가)/.test(q)) { if (!own && !cbCan('pay')) return cbNo('pay'); return { h: '<b>' + esc(s.name) + '</b> ' + (s.payType === 'hour' ? '시급' : '월급') + ' <b>' + num(s.wage || 0) + '원</b>' + (s.payType !== 'hour' ? ' <span class="sub">수당·공제 전 기준 금액</span>' : '') }; }
    if (/어느\s*(반|작업반|부서)|무슨\s*반|소속|직위|직책/.test(q)) return { h: '<b>' + esc(s.name) + '</b> — ' + esc(lineName(s.ln)) + (s.pos ? ' · ' + esc(s.pos) : '') };
  }
  // 야근·지각·결근
  if (/(야근|잔업|연장)/.test(q) && /누가|누구|사람|많/.test(q) && !/법|수당|몇\s*시간까지/.test(q)) {
    if (!cbCan('attsum')) return cbNo('attsum');
    var ro = cbRange(q), xs = activeStaff().map(function (x) { return { s: x, m: attSum(attRange(x.id, ro.from, ro.to > t ? t : ro.to)).ot }; }).filter(function (x) { return x.m > 0; }).sort(function (a, b) { return b.m - a.m; });
    return { h: '<b>' + ro.lb + ' 연장근로 많은 사람</b> <span class="sub">모두 ' + xs.length + '명</span>' + (xs.length ? cbList(xs.slice(0, cbN()), function (x) { return nm(x.s) + ' — ' + Math.round(x.m / 6) / 10 + '시간'; }, Math.max(0, xs.length - cbN())) : '') + '<div class="sub">1주 12시간이 한도입니다 (근로기준법 제53조, 참고용)</div>' + cbLink('attsum') };
  }
  if (/지각/.test(q) && /제일|가장|많|자주|순위|누가|사람/.test(q) && !/오늘|어제/.test(q)) {
    if (!cbCan('attsum')) return cbNo('attsum');
    var rl = cbRange(q), ct = {}; L('att').forEach(function (a) { if (a.date >= rl.from && a.date <= rl.to && a.in && !isHol(a.date) && cbTm25(a.in) > W().start && !/반차/.test(a.leave || '')) ct[a.staff] = (ct[a.staff] || 0) + 1; });
    var ks = Object.keys(ct).filter(staffOf).sort(function (a, b) { return ct[b] - ct[a]; });
    return { h: '<b>' + rl.lb + ' 지각 ' + (ks.length ? ks.length + '명' : '없음') + '</b>' + (ks.length ? cbList(ks.slice(0, cbN()), function (k2) { return nm(staffOf(k2)) + ' — ' + ct[k2] + '번'; }, Math.max(0, ks.length - cbN())) : '') + '<div class="sub">시작 시각 ' + W().start + ' 뒤에 찍은 것</div>' + cbLink('attsum') };
  }
  if (/결근|무단|안\s*나온\s*사람|안\s*온\s*사람/.test(q) && !/처리|수당|법|공제|깎/.test(q)) {
    if (!cbCan('attsum')) return cbNo('attsum');
    var d2 = cbDay25(q, cbWkday25(addDays(t, -1))); if (isHol(d2)) return { h: d2.slice(5) + '은 회사 쉬는 날입니다.' };
    var ab = activeStaff().filter(function (x) { var a = attOn(x.id, d2); return x.pos !== '대표' && (!x.hire || x.hire <= d2) && !(a && (a.in || a.leave)); });
    return { h: '<b>' + d2.slice(5) + ' 출근 기록도 휴가도 없는 사람 ' + ab.length + '명</b>' + (ab.length ? cbList(ab.slice(0, cbN()), nm, Math.max(0, ab.length - cbN())) : '') + '<div class="sub">찍는 것을 잊었을 수도 있으니 본인에게 먼저 확인하세요.' + (d2 === t ? ' 오늘은 아직 안 찍은 사람도 들어 있습니다.' : '') + '</div>' + cbLink('att') };
  }
  if (/(잔업|연장|야근|특근|야간|휴일)\s*(근로)?\s*(수당|비)/.test(q) && /얼마|어떻게|계산|몇/.test(q) && !/[0-9]/.test(q) && !s) return { h: '<b>더 받는 돈</b>' + cbList(['연장(하루 8시간·주 40시간 넘게): 시급의 1.5배', '야간(밤 10시~아침 6시): 시급의 0.5배를 더함', '휴일: 8시간까지 1.5배, 8시간 넘으면 2배'], function (x) { return x; }) + '<div class="sub">근로기준법 제56조 · 5인 이상 사업장 · 참고용. 「시급 12000원 잔업 3시간」처럼 물으면 계산해 드립니다.</div>' };
  // 거래처에 뭐 시켰나
  var cu = /시켰|주문했|발주(한|했)|뭐\s*(샀|사)|산\s*거/.test(q) ? cbCust23(q) : null;
  if (cu) {
    if (!cbCan('buy')) return cbNo('buy');
    var po = L('po').filter(function (p) { return p.vendor === cu.id && p.status !== 'cancel'; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return { h: '<b>' + esc(cu.name) + ' 발주 ' + po.length + '건</b>' + (po.length ? cbList(po.slice(0, 5), function (p) { var ls = p.lines || [], i0 = byId('item', (ls[0] || {}).item) || {}; return p.date + ' ' + esc(p.no) + ' · ' + esc(i0.name || '') + ' ' + num((ls[0] || {}).qty || 0) + esc(i0.unit || '') + (ls.length > 1 ? ' 외 ' + (ls.length - 1) + '가지' : '') + ' · ' + cbMoney(ls.reduce(function (a, l) { return a + (+l.qty || 0) * (+l.price || 0); }, 0)) + ' · ' + (ls.every(function (l) { return (+l.recv || 0) >= +l.qty; }) ? '다 들어옴' : '납기 ' + (p.due || '-')); }) : '') + cbLink('buy') };
  }
  // 외주 언제 들어오나
  if (/(열처리|표면\s*처리|도금|아노다이징|외주|도장)/.test(q) && /언제|며칠/.test(q) && /들어|와|오나|받|끝/.test(q) && cbCan('work')) {
    var wt = [], kw = (q.match(/열처리|표면\s*처리|도금|아노다이징|도장/) || [''])[0].replace(/\s/g, ''), os = [], hist = [];
    L('wo').forEach(function (w) { (w.steps || []).forEach(function (st) { if (st.ln !== 'OUT' || (kw && st.name.replace(/\s/g, '').indexOf(kw) < 0)) return; if (st.sent && st.done && st.doneAt) hist.push(dayDiff(st.sent, st.doneAt)); else if (!st.done && st.sent && w.status !== 'cancel') os.push({ w: w, s: st }); else if (!st.done && w.status === 'run' && woCur(w) && woCur(w).id === st.id) wt.push(w); }); });
    var av = hist.length ? Math.round(hist.reduce(function (a, b) { return a + b; }, 0) / hist.length) : 0;
    return { h: '<b>나가 있는 ' + esc(kw || '외주') + ' ' + os.length + '건</b>' + (os.length ? cbList(os, function (x) { return esc(x.w.no + ' ' + x.w.name) + ' · ' + esc(custName(x.s.vendor)) + ' · ' + x.s.sent + ' 보냄' + (av ? ' · 예전 평균이면 ' + addDays(x.s.sent, av) + '쯤' : '') + ' · 제품 납기 ' + x.w.due; }) : '<div>보낸 기록이 있는 것은 없습니다.</div>') + (wt.length ? '<div>보낼 차례인데 「외주 보냄」을 안 누른 것: <b>' + wt.map(function (w) { return esc(w.no + ' ' + w.name); }).join(', ') + '</b></div>' : '') + '<div class="sub">' + (av ? '예전 ' + hist.length + '번 평균 ' + av + '일 걸렸습니다. ' : '') + '업체가 약속한 날짜를 넣는 칸은 없으니 전화로 확인하세요.</div>' + cbLink('work') };
  }
  // 자재 뭐 시켜야 하나 · 오늘 들어올 자재
  if (/(뭐|무엇|뭘|어떤\s*거).*(시켜야|주문해야|사야|발주해야)|(시켜야|사야|주문해야)\s*(할|하는)\s*(거|것)/.test(q)) {
    if (!cbCan('buy')) return cbNo('buy');
    var low = stockLow(), mm = stockMap(), on = {}; L('po').forEach(function (p) { if (p.status !== 'cancel') (p.lines || []).forEach(function (l) { var n = (+l.qty || 0) - (+l.recv || 0); if (n > 0) on[l.item] = (on[l.item] || 0) + n; }); });
    var nd = low.filter(function (i) { return (mm[i.id] || 0) + (on[i.id] || 0) < i.safe; });
    return { h: '<b>시켜야 할 것 ' + nd.length + '가지</b> <span class="sub">안전재고보다 적고, 이미 시킨 것을 더해도 모자란 것</span>' + (nd.length ? cbList(nd.slice(0, cbN()), function (i) { return esc(i.code + ' ' + i.name + ' ' + (i.spec || '')) + ' — 지금 ' + num(mm[i.id] || 0) + (on[i.id] ? ' + 오는 중 ' + num(on[i.id]) : '') + ' / 안전 ' + num(i.safe) + ' · ' + esc(i.vendor ? custName(i.vendor) : '거래처 없음'); }, Math.max(0, nd.length - cbN())) : '') + cbLink('buy') };
  }
  if (/들어올\s*(자재|물건|거|것|소재)|입고\s*예정/.test(q)) {
    if (!cbCan('buy')) return cbNo('buy');
    var e2 = /오늘/.test(q) ? t : /내일/.test(q) ? addDays(t, 1) : addDays(t, 7), pw = L('po').filter(function (p) { return p.status !== 'cancel' && p.due && p.due <= e2 && (p.lines || []).some(function (l) { return (+l.recv || 0) < +l.qty; }); });
    return { h: '<b>' + (e2 === t ? '오늘' : e2.slice(5)) + '까지 들어올 발주 ' + pw.length + '건</b>' + (pw.length ? cbList(pw, function (p) { return esc(p.no) + ' ' + esc(custName(p.vendor)) + ' · 납기 ' + p.due + (p.due < t ? ' <b style="color:#B42318">지남</b>' : '') + ' · ' + (p.lines || []).length + '가지'; }) : '') + cbLink('buy') };
  }
  // 품번 몇 개 만들었나 (작업지시 완료 수량)
  var it = /몇\s*개|생산량|만들었/.test(q) && !/재고/.test(q) ? cbItem23(q) : null;
  if (it && it.kind === '제품') {
    if (!cbCan('work')) return cbNo('work');
    var wl = L('wo').filter(function (w) { return w.code === it.code && w.status !== 'cancel'; }), dn = wl.filter(function (w) { return w.status === 'done'; });
    return { h: '<b>' + esc(it.code + ' ' + it.name) + '</b> 끝낸 작업지시 ' + dn.length + '건 · <b>' + num(dn.reduce(function (a, w) { return a + (+w.qty || 0); }, 0)) + '개</b>' + cbList(wl.slice(0, cbN()), function (w) { return esc(w.no) + ' · ' + num(w.qty) + '개 · ' + (w.status === 'done' ? '완료' : '진행 ' + woPct(w) + '%') + ' · 납기 ' + w.due; }) + '<div class="sub">작업지시 수량 기준입니다. 공정마다 적은 작업일보 수량을 더하면 겹치기 때문입니다.</div>' };
  }
  if (/^(그만|됐어|아니야|취소|닫아)\s*[.!]?$/.test(q) && !Object.keys(CB.pend || {}).length) return { h: '네. 필요할 때 다시 불러 주세요.' };
  return null;
}
var cbAnswer25 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMore25(q); } catch (e) { r = null; }
  if (r) { CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q; CB.t22 = null; return r; }
  return cbAnswer25(q0);
};
