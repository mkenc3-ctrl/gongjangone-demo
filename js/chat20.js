// 팩토리ONE © 2026 이상호 — 챗봇 20단계 (chat19.js 다음에 읽음)
// 사무실 질문: 거래처 연락처, 근로계약서 안 된 사람, 이번 달 입사, 입고 예정·안 들어온 발주, 단가 오른 자재, 부가세(어림), 줄 돈(입고 금액), 받을 돈, 견적서·납품서, 이체 파일, 소방·폐기물, 계정 추가·권한
'use strict';
function cbCust20(q) {
  var cs = L('cust'), best = null, bl = 0;
  cs.forEach(function (c) { var n = String(c.name || '').replace(/\(.*?\)|주식회사|\(주\)|㈜|\s/g, ''); if (n.length < 2) return; var k = n.slice(0, Math.min(n.length, 4)); if (q.replace(/\s/g, '').indexOf(k) >= 0 && k.length > bl) { best = c; bl = k.length; } });
  return best;
}
function cbMore20(q) {
  var t = today(), m0 = t.slice(0, 8) + '01';
  // 직원·내 전화번호
  if (/(전화\s*번호|전번|연락처|휴대폰\s*번호|핸드폰\s*번호)/.test(q)) {
    var me = myStaff(), who = /(^|\s)(내|제|나의)\s*/.test(q) ? me : (typeof cbStaffIn === 'function' ? cbStaffIn(q) : null);
    if (who) {
      if (who !== me && !cbCan('staff')) return { h: '다른 직원의 연락처는 관리자만 볼 수 있습니다. 반장에게 물어보세요.' };
      return { h: '<b>' + esc(who.name) + '</b> ' + esc(who.pos || '') + ' · ' + esc(lineName(who.ln) || '') + '<div>전화 ' + esc(who.phone || '등록 안 됨') + '</div>' + (who === me && !who.phone ? '<div class="sub">사무실에 알려 등록하세요.</div>' : '') };
    }
  }
  // 거래처 연락처
  if (/(연락처|전화\s*번호|전번|전화|담당자|주소|팩스|사업자\s*번호)/.test(q) && !/내\s*(전화|연락처)|직원|최영호/.test(q)) {
    var c = cbCust20(q);
    if (c || /거래처|업체|고객/.test(q)) {
      if (!cbCan('sales') && !cbCan('buy')) return cbNo('sales');
      if (!c) return { h: '어느 거래처인가요? 거래처 이름을 같이 말해 주세요. 예: 「대성열처리 전화번호」' };
      return { h: '<b>' + esc(c.name) + '</b> <span class="sub">' + esc(c.kind === 'sup' || c.kind === 'v' ? '매입처' : c.kind || '') + '</span>' + cbList(['전화 ' + esc(c.tel || '없음'), '담당자 ' + esc(c.person || '없음'), '대표 ' + esc(c.ceo || '없음'), '사업자번호 ' + esc(c.bizno || '없음'), '주소 ' + esc(c.addr || '없음')], function (x) { return x; }) + (c.terms ? '<div class="sub">결제 조건: ' + esc(c.terms) + '</div>' : '') };
    }
  }
  // 근로계약서 안 된 사람
  if (/근로\s*계약서?\s*(없는|안\s*쓴|안쓴|안\s*된|미작성|서명\s*안|빠진)|계약서\s*(없는|안\s*쓴|서명\s*안)\s*(사람|직원)/.test(q)) {
    if (!cbCan('staff')) return cbNo('staff');
    var need = activeStaff().filter(function (s) { return (typeof ctNeed !== 'function' || ctNeed(s)); }), noSign = need.filter(function (s) { return !s.ctSign; }), noGive = need.filter(function (s) { return s.ctSign && !s.ctGiven; });
    return { h: '<b>근로계약서</b>' + cbList(['서명 안 된 사람 ' + noSign.length + '명' + (noSign.length ? ': ' + noSign.slice(0, 8).map(function (s) { return esc(s.name); }).join(', ') : ''), '서명했지만 한 부 안 준 사람 ' + noGive.length + '명' + (noGive.length ? ': ' + noGive.slice(0, 8).map(function (s) { return esc(s.name); }).join(', ') : '')], function (x) { return x; }) + '<div class="sub">근로계약서는 서면으로 쓰고 한 부를 직원에게 줘야 합니다 (근로기준법 제17조, 참고용).</div>' + cbLink('staff/ct', '근로계약서') };
  }
  // 이번 달·최근 입사
  if (/(이번\s*달|이달|최근|올해|지난\s*달)\s*(입사|들어온|새로\s*온|신입)|(입사|신입)\s*(한\s*사람|자|명단)/.test(q)) {
    if (!cbCan('staff')) return cbNo('staff');
    var a = /올해/.test(q) ? t.slice(0, 4) + '-01-01' : /최근/.test(q) ? addDays(t, -90) : /지난\s*달/.test(q) ? addDays(m0, -1).slice(0, 8) + '01' : m0, b = /지난\s*달/.test(q) ? addDays(m0, -1) : t;
    var xs = activeStaff().filter(function (s) { return s.hire && s.hire >= a && s.hire <= b; });
    return { h: '<b>' + a.slice(5) + ' ~ ' + b.slice(5) + ' 입사 ' + xs.length + '명</b>' + (xs.length ? cbList(xs, function (s) { return esc(s.name) + ' · ' + esc(lineName(s.ln) || '') + ' · ' + s.hire; }) + '<div class="sub">신규 채용자는 채용 시 안전교육, 4대보험 취득 신고(입사 다음 달 15일까지), 근로계약서를 챙기세요 (참고용).</div>' : '') };
  }
  // 입고 예정·안 들어온 발주
  if (/(입고|납품)\s*(예정|올\s*거|들어올)|(발주|주문)\s*(안\s*들어온|안\s*온|늦은|밀린|넣은\s*거|한\s*거)|안\s*들어온\s*(발주|자재)/.test(q)) {
    if (!cbCan('buy')) return cbNo('buy');
    var ps = L('po').filter(function (p) { return /sent|part|open|po/.test(p.status || ''); }).sort(function (x, y) { return (x.due || '9') < (y.due || '9') ? -1 : 1; });
    var late = ps.filter(function (p) { return p.due && p.due < t; });
    if (/안\s*들어온|안\s*온|늦은|밀린/.test(q)) ps = late.length ? late : ps;
    return { h: '<b>아직 다 안 들어온 발주 ' + ps.length + '건</b>' + (late.length ? ' · <b style="color:#B42318">납기 지남 ' + late.length + '건</b>' : '') + (ps.length ? cbList(ps.slice(0, 8), function (p) { var ln = (p.lines || []).filter(function (l) { return (+l.qty || 0) - (+l.recv || 0) > 0; }).map(function (l) { var i = byId('item', l.item) || {}; return (i.name || l.name || '') + ' ' + ((+l.qty || 0) - (+l.recv || 0)); }).slice(0, 2).join(', '); return esc(p.no) + ' ' + esc(custName(p.vendor)) + ' · 납기 ' + (p.due || '').slice(5) + (p.due && p.due < t ? ' 지남' : '') + ' <span class="sub">남은 ' + esc(ln) + '</span>'; }) : '') + cbLink('buy', '구매·발주') };
  }
  // 단가 오른 자재
  if (/(단가|가격|값)\s*(오른|올랐|인상|변동|바뀐|비싸진)|(오른|올라간)\s*(단가|자재|가격)/.test(q)) {
    if (!cbCan('buy')) return cbNo('buy');
    var hist = {}; L('po').filter(function (p) { return p.status !== 'cancel'; }).sort(function (x, y) { return x.date < y.date ? -1 : 1; }).forEach(function (p) { (p.lines || []).forEach(function (l) { if (!l.item || !+l.price) return; (hist[l.item] = hist[l.item] || []).push({ d: p.date, p: +l.price, v: p.vendor }); }); });
    var up = Object.keys(hist).map(function (k) { var h = hist[k]; if (h.length < 2) return null; var a = h[h.length - 2], b = h[h.length - 1]; return b.p > a.p ? { i: byId('item', k) || {}, a: a, b: b, r: Math.round((b.p - a.p) / a.p * 1000) / 10 } : null; }).filter(Boolean).sort(function (x, y) { return y.r - x.r; });
    return { h: '<b>발주 단가가 직전보다 오른 자재 ' + up.length + '품목</b>' + (up.length ? cbList(up.slice(0, 8), function (x) { return esc(x.i.code || '') + ' ' + esc(x.i.name || '') + ' — ' + num(x.a.p) + ' → <b>' + num(x.b.p) + '원</b> (+' + x.r + '%) · ' + x.b.d.slice(5); }) : ' — 없습니다.') + '<div class="sub">같은 자재를 두 번 이상 발주한 것만 비교합니다. 거래명세서 처리에서도 등록 단가와 다르면 경고가 뜹니다.</div>' };
  }
  // 부가세 어림
  if (/부가\s*세|부가가치세|매출\s*세액|매입\s*세액/.test(q) && !/신고\s*(방법|어떻게)/.test(q)) {
    if (!roleIn('adm ceo')) return { h: '세금 금액은 관리자·대표만 볼 수 있습니다.' };
    var y = +t.slice(0, 4), mo = +t.slice(5, 7), h1 = mo <= 6, qa = (h1 ? y + '-01-01' : y + '-07-01'), qb = t;
    var sv = 0; L('ship').forEach(function (x) { if (x.status === 'done' && x.date >= qa && x.date <= qb) sv += shipAmt(x).vat; });
    var pv = 0; L('po').forEach(function (p) { if (p.status !== 'cancel' && p.status !== 'draft' && p.date >= qa && p.date <= qb) pv += Math.round((p.lines || []).reduce(function (s, l) { return s + (+l.qty || 0) * (+l.price || 0); }, 0) / 10); });
    return { h: '<b>' + (h1 ? '1기(1~6월)' : '2기(7~12월)') + ' 부가세 어림</b> <span class="sub">' + qa.slice(5) + ' ~ 오늘 · 참고용</span>' + cbList(['매출 세액(출하 확정) ' + cbMoney(sv), '매입 세액(발주 공급가의 10%로 어림) ' + cbMoney(pv), '<b>낼 세액 어림 ' + cbMoney(sv - pv) + '</b>'], function (x) { return x; }) + '<div class="sub">실제 신고는 홈택스 전자세금계산서 합계로 세무사가 합니다. 지출결의·경비 매입은 빠져 있습니다. 확정 신고: 1기 7월 25일, 2기 다음 해 1월 25일까지 (참고용).</div>' };
  }
  // 줄 돈
  if (/(줄|줘야\s*할|갚을|지급할)\s*돈|미지급(금)?|외상\s*(값|매입)|매입\s*(대금|채무)/.test(q)) {
    if (!cbCan('buy') && !roleIn('adm ceo')) return cbNo('buy');
    var lm = addDays(m0, -1), a2 = lm.slice(0, 8) + '01', by = {};
    L('po').forEach(function (p) { if (p.status === 'cancel' || p.status === 'draft' || p.date < a2) return; var amt = (p.lines || []).reduce(function (s, l) { return s + (+l.recv || 0) * (+l.price || 0); }, 0); if (amt) by[p.vendor] = (by[p.vendor] || 0) + amt; });
    var ks = Object.keys(by).sort(function (x, y) { return by[y] - by[x]; }), tot = ks.reduce(function (s, k) { return s + by[k]; }, 0);
    return { h: '<b>지난달부터 입고된 금액 ' + cbMoney(tot) + '</b> <span class="sub">공급가 · 매입처별</span>' + (ks.length ? cbList(ks.slice(0, 8), function (k) { return esc(custName(k)) + ' ' + cbMoney(by[k]) + ((byId('cust', k) || {}).terms ? ' <span class="sub">' + esc(byId('cust', k).terms) + '</span>' : ''); }) : '') + '<div class="sub">팩토리ONE에는 대금 지급 여부 칸이 없어, 받은 물건 금액만 보여 줍니다. 실제 미지급금은 회계·통장 기록으로 확인하세요.</div>' };
  }
  // 견적서·납품서·이체 파일
  if (/견적\s*서?/.test(q) && !/검사/.test(q)) return { h: '팩토리ONE에는 견적서 만들기가 아직 없습니다. 단가 근거는 BOM·원가 화면의 「품번별 원가」와 지난 수주 단가를 참고하세요.' + (cbCan('bom') ? cbLink('bom/lotcost', '로트별 원가') : '') };
  if (/납품\s*서|송장/.test(q)) return { h: '납품서는 출하 확정 때 나오는 <b>거래명세서</b>로 씁니다. 수주·출하 화면에서 출하를 고르고 「거래명세서 인쇄」, 성적서가 필요하면 「출하검사 성적서」도 함께 인쇄하세요.' + (cbCan('sales') ? cbLink('sales', '수주·출하·매출') : '') };
  if (/(은행\s*)?이체\s*(파일|목록)|대량\s*이체|급여\s*이체/.test(q)) {
    if (!cbCan('pay')) return cbNo('pay');
    return { h: '급여 화면에서 그 달을 <b>마감</b>하면 「은행 이체 파일」 단추가 나옵니다. 받은 파일을 인터넷뱅킹 대량이체에 올리세요. 계좌번호는 개인정보 금고에서 읽어 넣습니다.' + cbLink('pay', '급여') };
  }
  // 소방·폐기물·화학물질
  if (/소방|소화기|화재\s*(점검|대비)/.test(q)) return { h: '<b>소방</b>' + cbList(['소화기 압력 게이지·위치 월 1회 확인', '소방시설 자체점검은 건물 규모에 따라 연 1~2회 — 관리 업체·건물주와 일정 확인', '절삭유·기름 묻은 걸레는 뚜껑 있는 철제 통에'], function (x) { return x; }) + '<div class="sub">팩토리ONE에는 소방 점검 기록 칸이 따로 없습니다. 안전관리 → 안전보건 점검에 적어 두세요 (참고용).</div>' };
  if (/폐기물|폐유|폐절삭유|폐\s*칩|스크랩/.test(q)) return { h: '<b>폐기물</b>' + cbList(['폐유·폐절삭유는 지정폐기물 — 허가 업체에 맡기고 인계 기록(올바로시스템)을 남김', '쇠 칩·스크랩은 재활용 업체 매각 — 금액은 잡수입', '보관 장소는 비 맞지 않게, 기름이 새지 않게'], function (x) { return x; }) + '<div class="sub">팩토리ONE에는 폐기물 대장이 없습니다. 처리 영수증은 기존 자료 올리기로 보관하세요 (참고용).</div>' };
  if (/화학\s*물질|유해\s*물질/.test(q)) return cbAnswer20('MSDS');
  // 계정 추가·권한
  if (/(사용자|계정|아이디|직원\s*계정)\s*(추가|만들|새로|등록|생성)|(권한|역할)\s*(바꾸|변경|주기|주는|설정)/.test(q)) {
    if (!roleIn('adm')) return { h: '계정·권한은 시스템 관리자가 바꿉니다. 관리자에게 말하세요.' };
    return { h: '<b>계정·권한</b>' + cbList(['설정 → 계정에서 직원을 고르고 역할(대표·관리자·공장장·반장·작업자)을 정합니다', '처음 비밀번호는 1234, 첫 로그인 때 본인이 바꿈', '보안 회사 모드에서는 1인 1계정, 공용 계정 금지 — 권한 바꾸면 기록이 남음'], function (x) { return x; }) + cbLink('setup/acct', '계정 설정') };
  }
  return null;
}
CB_RW16.push([/^(받을|못\s*받은|들어올)\s*돈/, '미수금']);

var cbAnswer20 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMore20(q); } catch (e) { r = null; }
  if (!r) return cbAnswer20(q0);
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  return r;
};
