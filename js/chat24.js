// 팩토리ONE © 2026 이상호 — 젬마봇 24단계 (chat23.js 다음에 읽음)
// 사람·현장: 기숙사, 국적별 인원, 한국어 단계, 보안교육·서약 빠진 사람, 입사 기념일, 자격증 / 돈: 재고 금액, 비싼 품목, 1인당 매출, 인건비 비율, 외주 단가 비교
// 현장: 이번 주 못 끝낼 것, 불량 줄이기(우리 기록으로), 최근 사고, 산재 신청, 사진·USB, 측정구 하나 교정, 설비 하나 고장 이력
'use strict';
function cbNat24(q) { var hit = null; Object.keys(NATS).forEach(function (k) { if (NATS[k] && q.indexOf(NATS[k]) >= 0) hit = k; }); return hit; }
function cbSales24(a, b) { return L('ship').reduce(function (s, x) { return x.status === 'done' && x.date >= a && x.date <= b ? s + shipAmt(x).sup : s; }, 0); }
function cbMore24(q) {
  var t = today(), boss = roleIn('adm ceo'), ln = function (s) { return s ? esc(s.name) + ' <span class="sub">' + esc(lineName(s.ln)) + '</span>' : ''; }, id = function (x) { return x; };
  // 기숙사
  if (/기숙사|숙소/.test(q) && !/비$|공제|숙식비/.test(q)) {
    var d0 = L('dorm').filter(function (d) { return !d.to; }), my = ME && d0.find(function (d) { return d.staff === ME.staff; });
    if (/내|제|나/.test(q) || !cbCan('foreign')) return { h: (my ? '내 방: <b>' + esc(my.room) + '</b> <span class="sub">' + (my.from || '') + '부터</span>' : '내 기숙사 기록이 없습니다.') + '<div class="sub">방·수리·이사 문의는 사무실에 하세요.</div>' };
    var by = {}; d0.forEach(function (d) { (by[d.room] = by[d.room] || []).push((staffOf(d.staff) || {}).name || ''); });
    return { h: '<b>기숙사 ' + Object.keys(by).length + '방 · ' + d0.length + '명</b>' + cbList(Object.keys(by).sort(), function (r) { return '<b>' + esc(r) + '</b> ' + by[r].length + '명 — ' + by[r].map(esc).join(', '); }) + '<div class="sub">입실 기록이 있는 방만 나옵니다. 방 전체 수와 정원은 넣는 칸이 없어 빈 방은 알 수 없습니다.</div>' + cbLink('foreign', '외국인 직원') };
  }
  // 국적별
  var nk = cbNat24(q);
  if ((nk && /직원|사람|몇|누구|명/.test(q)) || /국적별|나라별|어느\s*나라/.test(q)) {
    if (!cbCan('staff')) return cbNo('staff');
    var fs = activeStaff().filter(function (s) { return s.foreign; });
    if (nk) { var xs = fs.filter(function (s) { return s.nat === nk; }); return { h: '<b>' + esc(NATS[nk]) + ' 직원 ' + xs.length + '명</b>' + (xs.length ? cbList(xs, ln) : '') }; }
    var c = {}; fs.forEach(function (s) { c[s.nat] = (c[s.nat] || 0) + 1; });
    return { h: '<b>외국인 직원 ' + fs.length + '명</b>' + cbList(Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }), function (k) { return esc(NATS[k] || k || '국적 없음') + ' ' + c[k] + '명'; }) };
  }
  // 보안교육·서약
  if (/보안\s*(교육|서약)/.test(q) && /안\s*(한|받은|쓴|낸)|빠진|누가|누구|지난|남은|없는/.test(q)) {
    if (!cbCan('staff')) return cbNo('staff');
    var edu = /교육/.test(q), k2 = edu ? 'secEdu' : 'secPledge', ev = +((S.cfg.security || S.cfg.sec || {})[edu ? 'eduEvery' : 'pledgeEvery']) || 365;
    var no = activeStaff().filter(function (s) { return !s[k2]; }), old = activeStaff().filter(function (s) { return s[k2] && addDays(s[k2], ev) < t; });
    return { h: '<b>' + (edu ? '보안교육' : '보안서약') + ' 빠진 사람 ' + (no.length + old.length) + '명</b> <span class="sub">기록 없음 ' + no.length + ' · ' + ev + '일 지남 ' + old.length + '</span>' + (no.length + old.length ? cbList(no.concat(old).slice(0, cbN()), function (s) { return ln(s) + (s[k2] ? ' · 마지막 ' + s[k2] : ' · 기록 없음'); }, Math.max(0, no.length + old.length - cbN())) : '<div>모두 기한 안에 있습니다.</div>') + cbLink('staff') };
  }
  // 자격증·외국어
  if (/자격증|자격\s*(있|가진)|면허|지게차\s*(자격|운전|할)|(영어|중국어|베트남어)\s*(하는|할\s*줄)/.test(q) && !/체류\s*자격/.test(q)) return { h: '직원 정보에 자격증·면허·외국어를 적는 칸이 없어 누구인지 알 수 없습니다.' + (/지게차/.test(q) ? '<div>지게차는 「유해·위험작업의 취업 제한에 관한 규칙」에 따라 자격이나 교육 이수를 확인한 사람만 몰아야 합니다. <span class="sub">참고용</span></div>' : '') };
  // 입사 기념일
  if (/입사\s*(기념|[0-9]+\s*주년)|근속\s*기념/.test(q)) {
    if (!cbCan('staff')) return cbNo('staff');
    var mm = /다음\s*달/.test(q) ? addDays(t.slice(0, 8) + '28', 7).slice(0, 7) : t.slice(0, 7), hs = activeStaff().filter(function (s) { return s.hire && s.hire.slice(5, 7) === mm.slice(5) && s.hire.slice(0, 4) < mm.slice(0, 4); }).sort(function (a, b) { return a.hire.slice(8) < b.hire.slice(8) ? -1 : 1; });
    return { h: '<b>' + (+mm.slice(5)) + '월 입사 기념일 ' + hs.length + '명</b>' + (hs.length ? cbList(hs, function (s) { return (+s.hire.slice(8)) + '일 ' + ln(s) + ' · ' + (+mm.slice(0, 4) - +s.hire.slice(0, 4)) + '주년'; }) : '') };
  }
  // 재고 금액·비싼 품목
  if (/재고\s*(금액|자산|총액|가치|돈)|(비싼|싼)\s*(공구|자재|품목|소재|부품)/.test(q)) {
    if (!cbCan('buy')) return cbNo('buy');
    var m = stockMap();
    if (/비싼|싼/.test(q)) {
      var kd = /공구/.test(q) ? '공구' : /소재|자재/.test(q) ? '원자재' : /부품/.test(q) ? '표준부품' : '', lo = !/비싼/.test(q);
      var ps = L('item').filter(function (i) { return +i.price > 0 && (!kd || i.kind === kd); }).sort(function (a, b) { return lo ? a.price - b.price : b.price - a.price; }).slice(0, 7);
      return { h: '<b>' + (lo ? '싼 ' : '비싼 ') + (kd || '품목') + '</b>' + cbList(ps, function (i) { return esc(i.code + ' ' + i.name + ' ' + (i.spec || '')) + ' — <b>' + num(i.price) + '원</b>/' + esc(i.unit || '개') + ' · 재고 ' + num(m[i.id] || 0); }) };
    }
    var kk = {}, tot = 0, z = 0; L('item').forEach(function (i) { var n = m[i.id] || 0; if (n <= 0) return; if (!+i.price) { z++; return; } kk[i.kind] = (kk[i.kind] || 0) + n * i.price; tot += n * i.price; });
    return { h: '<b>재고 금액 약 ' + cbMoney(tot) + '</b>' + cbList(Object.keys(kk).sort(function (a, b) { return kk[b] - kk[a]; }), function (k) { return esc(k) + ' ' + cbMoney(kk[k]); }) + '<div class="sub">현재 재고 × 등록 단가' + (z ? ' · 단가가 없는 ' + z + '가지는 뺌 (제품·측정구 등)' : '') + ' · 참고용</div>' + cbLink('stock') };
  }
  // 1인당 매출·인건비 비율
  if (/(1인|일인|한\s*사람|인당)\s*(당)?\s*매출/.test(q) || /인건비\s*(비율|비중)|매출\s*(대비|에서)\s*(인건비|급여)/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales');
    var lm = monthPrev(t.slice(0, 7), -1), sv = cbSales24(lm + '-01', lm + '-31'), n = activeStaff().length;
    if (!/인건비|급여/.test(q)) return { h: '<b>' + (+lm.slice(5)) + '월 1인당 매출 약 ' + cbMoney(n ? sv / n : 0) + '</b><div class="sub">지난달 출하 확정 매출 ' + cbMoney(sv) + ' ÷ 지금 재직 ' + n + '명 · 이번 달은 아직 안 끝나 지난달로 계산</div>' };
    if (!cbCan('pay')) return cbNo('pay');
    var g = 0; activeStaff().forEach(function (s) { try { var c = payCalc(s, lm); g += +(c.gross || c.earnSum || c.sumE || 0) || (c.earn || []).reduce(function (a, x) { return a + (+x[1] || 0); }, 0); } catch (e) { } });
    if (!g) return null;
    return { h: '<b>' + (+lm.slice(5)) + '월 인건비 비율 ' + (sv ? Math.round(g / sv * 1000) / 10 + '%' : '계산 못 함(매출 없음)') + '</b><div class="sub">급여 지급 합계 ' + cbMoney(g) + ' ÷ 출하 확정 매출 ' + cbMoney(sv) + ' · 회사 부담 보험료·퇴직금은 빠짐 · 참고용</div>' };
  }
  // 외주 단가 비교
  if (/외주/.test(q) && /싸|비싸|단가|비교|가격/.test(q)) {
    if (!cbCan('bom')) return cbNo('bom');
    var o = {}; L('wo').forEach(function (w) { (w.steps || []).forEach(function (s) { if (s.ln !== 'OUT' || !+s.outPrice) return; var a = o[s.name] = o[s.name] || {}, v = a[s.vendor] = a[s.vendor] || { n: 0, s: 0 }; v.n++; v.s += +s.outPrice; }); });
    var ks = Object.keys(o); if (!ks.length) return { h: '외주 단가 기록이 없습니다.' };
    return { h: '<b>외주 공정별 개당 단가(평균)</b>' + cbList(ks, function (k) { return '<b>' + esc(k) + '</b> — ' + Object.keys(o[k]).map(function (v) { return { v: v, p: o[k][v].s / o[k][v].n, n: o[k][v].n }; }).sort(function (a, b) { return a.p - b.p; }).map(function (x) { return esc(custName(x.v)) + ' ' + num(Math.round(x.p)) + '원 (' + x.n + '번)'; }).join(' / '); }) + '<div class="sub">품번·크기가 다르면 단가도 다르니 그대로 싸다 비싸다로 보지 마세요. 업체가 하나뿐인 공정은 다른 곳 견적을 받아 비교하세요.</div>' + cbLink('bom') };
  }
  // 이번 주 못 끝낼 것
  if (/(못|안)\s*(끝낼|끝날|맞출|맞추)|늦을\s*(것|작업)|납기\s*못/.test(q) && !cbWoIn(q).length) {
    if (!cbCan('work')) return cbNo('work');
    var e = /다음\s*주/.test(q) ? addDays(monday(t), 13) : /이번\s*주/.test(q) ? addDays(monday(t), 6) : addDays(t, 14);
    var ws = L('wo').filter(function (w) { return (w.status === 'run' || w.status === 'wait') && w.due <= e; }).map(function (w) { return { w: w, f: woForecast(w) }; }).filter(function (x) { return x.w.due < t || (x.f && x.f.late > 0) || woRisk(x.w); });
    return { h: '<b>' + e.slice(5) + '까지 납기인 것 중 늦을 수 있는 작업 ' + ws.length + '건</b>' + (ws.length ? cbList(ws, function (x) { return esc(x.w.no + ' ' + x.w.name) + ' · 납기 ' + x.w.due + ' · 진행 ' + woPct(x.w) + '%' + (x.f && x.f.end ? ' · 예상 끝 ' + x.f.end : ''); }) : '<div>지금 기록으로는 없습니다.</div>') + '<div class="sub">작업일보와 남은 공정 시간으로 어림한 것입니다.</div>' + cbLink('work') };
  }
  // 불량 줄이기 (우리 기록으로)
  if (/불량/.test(q) && /줄이|줄일|낮추|없애|막으려|대책/.test(q)) {
    if (!cbCan('qc')) return cbNo('qc');
    var a = addDays(t, -30), ty = {}, st = {}, tt = 0; L('prod').forEach(function (p) { if (p.date < a || !+p.bad) return; tt += +p.bad; ty[p.badType || '유형 없음'] = (ty[p.badType || '유형 없음'] || 0) + +p.bad; st[p.stepName || '-'] = (st[p.stepName || '-'] || 0) + +p.bad; });
    var top = function (x) { return Object.keys(x).sort(function (a, b) { return x[b] - x[a]; }).slice(0, 3).map(function (k) { return esc(k) + ' ' + x[k] + '개'; }).join(', '); };
    var op = L('ncr').filter(function (n) { return n.status !== 'closed'; }), nc = op.filter(function (n) { return !n.cause; }).length;
    return { h: '<b>최근 30일 불량 ' + num(tt) + '개 — 여기부터 보세요</b>' + cbList([tt ? '많은 공정: ' + top(st) : '', tt ? '많은 유형: ' + top(ty) : '', '끝나지 않은 부적합 ' + op.length + '건' + (nc ? ' (원인 안 적은 것 ' + nc + '건)' : '') + ' — 원인과 재발 방지를 적고 종결', '위 공정은 초도품 검사를 하고, 작업 중간에도 치수를 재기'].filter(Boolean), id) + cbSug(['불량 왜 생겼어', '불량 제일 많은 품번', '반별 불량률']) + cbLink('qc') };
  }
  // 사고·산재
  if (/산재|산업재해/.test(q) && /신청|방법|어떻게|처리|보험|접수/.test(q)) return { h: '<b>산재 처리 순서</b><ol style="margin:4px 0 8px;padding-left:20px"><li>다친 사람 치료가 먼저 (급하면 119), 현장은 그대로 두고 사진·기록 남기기</li><li>병원에 「일하다 다쳤다」고 말하고, 근로복지공단에 요양급여를 신청 (본인이 신청하고 병원이 대신 내 줄 수 있음, 전화 1588-0075)</li><li>회사는 3일 이상 쉬는 부상이면 1개월 안에 산업재해조사표를 고용노동부에 제출 (산업안전보건법 제57조, 시행규칙 제73조)</li><li>사망 등 중대재해는 바로 신고 (제54조)</li></ol><div class="sub">참고용 — 실제 처리는 공단·노무사에게 확인하세요.</div>' + (cbCan('safety') ? cbLink('safety') : '') };
  if (/(최근|지난|마지막)\s*(안전\s*)?사고|사고\s*(기록|목록|언제)|아차\s*사고/.test(q) && !/몇|신고|났어/.test(q)) {
    if (!cbCan('safety')) return cbNo('safety');
    var ac = L('acc').slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return { h: '<b>사고·아차사고 기록 ' + ac.length + '건</b>' + (ac.length ? cbList(ac.slice(0, 5), function (x) { return x.date + ' <span class="tag">' + esc(x.kind || '') + '</span> ' + esc(x.place || '') + ' — ' + esc(x.desc || '') + (x.action ? '<div class="sub">조치: ' + esc(x.action) + '</div>' : ''); }) : '') + cbLink('safety') };
  }
  // 사진·USB
  if (/(사진|촬영|핸드폰|휴대폰|USB|유에스비|외장\s*하드|카톡)/i.test(q) && /돼|되나|될까|가능|찍어도|써도|꽂|가져가|보내도/.test(q)) return { h: '<b>먼저 허락을 받으세요.</b>' + cbList(['도면·제품·작업 화면은 찍거나 카톡·메일로 보내지 않기', '개인 USB·외장 하드는 회사 PC에 꽂지 않기', '꼭 필요하면 관리자에게 말하고 「자료 반출입」에 신청해 승인 뒤에'], id) + '<div class="sub">거래처 보안 조건이 더 엄하면 그것을 따릅니다.</div>' };
  // 측정구 하나
  if (/교정/.test(q) && !/지난|30일|이번|다음|목록|기한\s*(있|된)|^측정구/.test(q) && cbCan('stock')) {
    var wd = q.replace(/교정|기한|언제|날짜|까지|일|[?？]/g, ' ').trim().split(/\s+/).filter(function (x) { return x.length >= 2; });
    var gs = wd.length ? L('item').filter(function (i) { return i.calDue && wd.every(function (x) { return (i.code + ' ' + i.name + ' ' + (i.spec || '')).indexOf(x) >= 0; }); }).sort(function (a, b) { return a.calDue < b.calDue ? -1 : 1; }) : [];
    if (gs.length) return { h: '<b>「' + esc(wd.join(' ')) + '」 교정 기한 ' + gs.length + '개</b>' + cbList(gs.slice(0, cbN()), function (i) { var n = dayDiff(t, i.calDue); return esc(i.code + ' ' + i.name) + ' — ' + i.calDue + (n < 0 ? ' <b style="color:#B42318">지남</b>' : n <= 30 ? ' <b>' + n + '일 남음</b>' : ''); }, Math.max(0, gs.length - cbN())) + cbLink('stock') };
  }
  // 설비 하나의 고장 이력
  var eq = /고장|수리|멈췄|섰/.test(q) && /언제|이력|기록|몇\s*번|자주|최근|수리비/.test(q) ? cbEq23(q) : null;
  if (eq) {
    if (!cbCan('equip')) return cbNo('equip');
    var ef = L('eqfail').filter(function (f) { return f.eq === eq.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    return { h: '<b>' + esc(eq.name) + ' 고장 기록 ' + ef.length + '번</b>' + (ef.length ? cbList(ef.slice(0, 6), function (f) { var r = f.repair || {}; return String(f.at).slice(0, 10) + ' ' + esc(f.symptom || '') + (r.cause ? ' — 원인 ' + esc(r.cause) : '') + (f.downMin ? ' · 멈춘 ' + Math.round(f.downMin / 6) / 10 + '시간' : '') + (+r.cost && boss ? ' · 수리비 ' + cbMoney(+r.cost) : '') + (f.status !== 'done' ? ' <span class="tag bad">안 끝남</span>' : ''); }) : '<div>고장 신고가 없습니다.</div>') + cbLink('equip') };
  }
  return null;
}
var cbAnswer24 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMore24(q); } catch (e) { r = null; }
  if (r) { CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q; CB.t22 = null; return r; }
  if (/^([0-9]{4}년\s*)?([0-9]{1,2}월|(이번|지난)\s*(달|주)|어제|오늘|올해)\s*(불량률|생산(량)?|매출)\s*[?？]?$/.test(q)) { CB.ctx = {}; CB.f = null; }   // 기간+주제만 있으면 앞 작업지시에 붙이지 않음
  return cbAnswer24(q0);
};
