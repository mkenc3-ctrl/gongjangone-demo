// 팩토리ONE © 2026 이상호 — 젬마봇 23단계 (chat22.js 다음에 읽음)
// 콕 집어 묻기: 품번 단가·공정 순서·도면, 이름으로 재고 찾기, 설비 상태·누가 썼나, 작업지시 한 사람·원가, 거래처 남은 물량·매출, 수주 번호
// 하는 법(실제 단추 이름대로 1·2·3), 문제 해결(느려·안 떠·저장 안 돼), 기록 없는 기간 알려 주기
'use strict';
var CB_HOW23 = [
  [/수주/, 'sales', '수주 등록', ['수주·출하·매출 화면 → 「수주」 탭', '오른쪽 위 「수주 등록」 → 거래처·품번·수량·단가·납기 입력', '저장한 수주에서 「작업지시 만들기」를 누르면 작업지시로 이어짐']],
  [/작업\s*지시/, 'work', '작업지시 만들기', ['작업지시·공정 진행 화면 → 「작업지시 만들기」', '품번·수량·납기·보안 등급 입력 (품번별 BOM이 있으면 공정이 채워짐)', '저장한 뒤 「작업 시작」']],
  [/출하|납품/, 'sales/ship', '출하하기', ['수주·출하·매출 → 「납기 관리」 탭에서 그 줄의 「출하」 → 수량 확인 → 「출하 등록」', '「출하」 탭에서 출하검사를 저장하고 「출하 확정」 — 재고가 빠지고 매출이 잡힘', '같은 줄의 「명세서」로 거래명세서 인쇄']],
  [/급여/, 'pay', '급여 마감', ['근태 집계에서 출퇴근 빠진 것을 먼저 고침', '급여 화면에서 달을 고르고 금액 확인', '「급여 마감」 → 「명세서 모두 인쇄」, 「이체 목록 (금고)」']],
  [/직원|사원/, 'staff', '직원 추가', ['직원 정보 화면 → 「직원 추가」 (여러 명은 「한꺼번에 넣기」)', '입사일·직위·작업반·계약 기간 입력', '근로계약서와 보안 서약·교육 탭 확인 → 설정 → 계정에서 계정 만들기']],
  [/거래처|고객|업체/, 'sales/cust', '거래처 추가', ['수주·출하·매출 → 「거래처」 탭', '「거래처 추가」 (여러 곳은 「한꺼번에 넣기」)', '사업자번호·담당자·결제 조건 입력']],
  [/실사/, 'stock/count', '재고 실사', ['자재·재고 → 「재고 실사」 탭 → 「실사 시작」', '창고에서 센 수량을 적음', '차이를 확인하고 반영']],
  [/입고|출고/, 'stock', '입고·출고', ['자재·재고 화면 → 「입고·출고」', '품목·수량·로트 입력', '발주한 자재는 구매·발주에서 입고 처리하면 자동으로 들어감']],
  [/품목|자재/, 'stock', '품목 추가', ['자재·재고 화면 → 「품목 추가」', '품번·이름·규격·단위·안전재고 입력']],
  [/발주/, 'buy', '발주서 만들기', ['구매·발주 화면 → 「발주서 만들기」 (부족한 것은 「발주 추천」 탭)', '거래처·품목·수량·단가·납기 확인', '인쇄해서 보내고, 들어오면 입고 처리']],
  [/결재|지출\s*결의|기안|품의|구매\s*요청/, 'appr', '결재 올리기', ['문서·결재 화면 위쪽에서 「휴가」「구매 요청」「지출결의」「일반 기안」 중 고름', '내용을 적고 올리면 정해진 결재선으로 감', '진행은 「내가 올린 것」에서 확인']],
  [/공지/, 'notice', '공지 쓰기', ['공지·지시 화면 → 「공지 쓰기」', '제목·내용, 급하면 긴급으로 (모든 화면 맨 위에 뜸)', '누가 읽었는지 공지를 열어 확인']],
  [/지시/, 'notice', '지시 내리기', ['공지·지시 화면 → 「지시 내리기」', '받을 사람·내용·기한 입력']],
  [/부적합|불량/, 'qc', '부적합 등록', ['품질관리 → 「부적합」 탭 → 「부적합 등록」', '작업지시·유형·수량·원인 입력', '조치가 끝나면 종결']],
  [/고장|수리/, 'equip', '고장 신고', ['설비관리 화면 → 「고장 신고」', '설비·증상, 멈췄는지 입력', '「고장·수리」 탭에서 수리 내용과 끝난 시각 기록']],
  [/설비|기계/, 'equip', '설비 추가', ['설비관리 화면 → 「설비 추가」', '이름·작업반·예방정비 주기 입력']]
];
function cbHow23(q) {
  var bare = /^(수주|작업\s*지시서?|출하|직원|사원|거래처|업체|고객|재고\s*실사|실사|품목|자재|발주서?|결재|지출\s*결의서?|기안|품의서?|공지|지시|부적합|설비|기계)\s*(을|를)?\s*(등록|추가|만들기|만들어\s*줘|올리기|올려\s*줘|쓰기|써\s*줘|작성|넣기|내리기)\s*\??$/.test(q);
  if (!bare && !/하는\s*(법|방법)|어떻게\s*(해|하|만들|올려|등록|추가|넣|써|작성|내|신청)|(등록|추가|만드는|올리는|쓰는|넣는|내리는|마감하는|작성)\s*(법|방법)/.test(q)) return null;
  if (cbWoIn(q).length || /법적|불량.*줄|정비/.test(q)) return null;
  var x = CB_HOW23.find(function (k) { return k[0].test(q); }); if (!x) return null;
  if (!cbCan(x[1])) return { h: '「' + esc(x[2]) + '」은(는) ' + esc(cbNavName(x[1])) + ' 화면 권한이 있는 사람이 합니다. 반장이나 관리자에게 말하세요.' };
  return { h: '<b>' + x[2] + '</b><ol style="margin:4px 0 8px;padding-left:20px">' + x[3].map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>' + cbLink(x[1], cbNavName(x[1])) };
}
function cbItem23(q) { var U = q.toUpperCase(); return L('item').find(function (i) { return i.code && String(i.code).length >= 5 && U.indexOf(String(i.code).toUpperCase()) >= 0; }) || null; }
function cbEq23(q) { var k = function (s) { return String(s || '').toUpperCase().replace(/\s/g, '').replace(/MCT|CNC/g, ''); }, qq = k(q), best = null, n = 0; L('equip').forEach(function (e) { var a = k(e.name); if (a.length >= 3 && qq.indexOf(a) >= 0 && a.length > n) { best = e; n = a.length; } }); return best; }
function cbCust23(q) { var k = function (s) { return String(s || '').replace(/\(.*?\)|㈜|주식회사|\s/g, ''); }, qq = k(q), best = null, n = 0; L('cust').forEach(function (c) { var a = k(c.name); if (a.length >= 2 && qq.indexOf(a) >= 0 && a.length > n) { best = c; n = a.length; } }); return best; }
function cbSoLeft23(o) { return (o.lines || []).map(function (l, i) { return { o: o, l: l, left: (+l.qty || 0) - shippedQty(o.id, i) }; }); }
function cbMore23(q) {
  var t = today(), r = cbHow23(q), boss = roleIn('adm ceo'); if (r) return r;
  // 수주 번호
  var sm = q.toUpperCase().match(/SO-\d{4}-\d{3}/);
  if (sm) {
    if (!cbCan('sales')) return cbNo('sales');
    var o = L('sorder').find(function (x) { return x.no === sm[0]; }); if (!o) return { h: esc(sm[0]) + ' 수주를 찾지 못했습니다.' + cbLink('sales') };
    return { h: '<b>' + esc(o.no) + '</b> ' + esc(custName(o.cust)) + ' <span class="sub">받은 날 ' + o.date + '</span>' + cbList(cbSoLeft23(o), function (x) { return esc(x.l.code || '') + ' ' + esc(x.l.name || '') + ' — 수량 ' + num(x.l.qty) + ' · ' + (x.left > 0 ? '남은 ' + num(x.left) : '다 보냄') + ' · 납기 ' + (x.l.due || '-'); }) + ((o.terms || []).length ? '<div class="sub">함께 보낼 서류: ' + o.terms.map(esc).join(', ') + '</div>' : '') + cbLink('sales') };
  }
  // 작업지시: 누가·원가
  var w = cbWoIn(q)[0];
  if (w && /누가|작업자|담당|한\s*사람/.test(q)) {
    if (!roleIn('adm ceo fm lead')) return { h: '작업지시별 작업자는 반장·공장장이 봅니다.' };
    var by = {}; L('prod').forEach(function (p) { if (p.wo !== w.id) return; var k = p.staff + '|' + (p.stepName || ''); by[k] = by[k] || { s: p.staff, st: p.stepName, h: 0, g: 0, b: 0 }; by[k].h += +p.hrs || 0; by[k].g += +p.good || 0; by[k].b += +p.bad || 0; });
    var xs = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.h - a.h; });
    return { h: '<b>' + esc(w.no) + ' 작업한 사람</b>' + (xs.length ? cbList(xs.slice(0, cbN()), function (x) { return esc((staffOf(x.s) || {}).name || '') + ' · ' + esc(x.st || '') + ' · ' + Math.round(x.h * 10) / 10 + '시간 · 양품 ' + num(x.g) + (x.b ? ' · 불량 ' + num(x.b) : ''); }, Math.max(0, xs.length - cbN())) : '<div>작업일보 기록이 없습니다.</div>') + cbLink('work/' + w.id) };
  }
  if (w && /원가|비용|얼마\s*들|이익|마진/.test(q)) {
    if (!cbCan('bom')) return cbNo('bom');
    var c = woCost(w);
    return { h: '<b>' + esc(w.no) + (w.status === 'done' ? ' 원가' : ' 지금까지 든 돈') + ' ' + cbMoney(c.tot) + '</b>' + cbList(['소재 ' + cbMoney(c.mat), '작업 시간 ' + cbMoney(c.lab), '외주 ' + cbMoney(c.out), '간접비 ' + cbMoney(c.ovh)], function (x) { return x; }) + (c.unit ? '<div>1개 ' + num(c.unit) + '원' + (c.price && boss ? ' · 판매 단가 ' + num(c.price) + '원' : '') + '</div>' : '') + '<div class="sub">원가 기준 탭의 시간당 비용·간접비로 계산 (참고용)</div>' + cbLink('bom/lotcost', '로트 원가') };
  }
  // 품번: 단가·공정·도면
  var it = cbItem23(q);
  if (it && !w) {
    if (/단가|가격|얼마/.test(q) && !/재고/.test(q)) {
      if (it.kind === '제품') {
        if (!cbCan('sales')) return cbNo('sales');
        var ps = []; L('sorder').forEach(function (o) { (o.lines || []).forEach(function (l) { if (l.code === it.code && +l.price) ps.push({ d: o.date, p: +l.price, c: o.cust, n: o.no }); }); }); ps.sort(function (a, b) { return a.d < b.d ? 1 : -1; });
        return { h: '<b>' + esc(it.code) + ' ' + esc(it.name) + ' 판매 단가</b>' + (ps.length ? cbList(ps.slice(0, 5), function (x) { return x.d + ' ' + esc(custName(x.c)) + ' — <b>' + num(x.p) + '원</b> <span class="sub">' + esc(x.n) + '</span>'; }) : '<div>수주 기록에 단가가 없습니다.</div>') };
      }
      if (!cbCan('buy')) return cbNo('buy');
      return { h: '<b>' + esc(it.code) + ' ' + esc(it.name) + '</b> 등록 단가 ' + (+it.price ? '<b>' + num(it.price) + '원</b>/' + esc(it.unit || '개') : '없음') + (it.vendor ? '<div class="sub">거래처 ' + esc(custName(it.vendor)) + '</div>' : '') };
    }
    if (/공정|순서|라우팅|BOM|소재|자재\s*구성/i.test(q)) {
      if (!cbCan('bom')) return cbNo('bom');
      var b = bomOf(it.code); if (!b || !(b.steps || []).length) return { h: esc(it.code) + '에는 등록된 BOM·공정이 없습니다.' + cbLink('bom') };
      return { h: '<b>' + esc(it.code) + ' ' + esc(it.name) + ' 공정 순서</b><ol style="margin:4px 0 8px;padding-left:20px">' + b.steps.map(function (s) { return '<li>' + esc(s.name) + ' <span class="sub">' + (s.ln === 'OUT' ? '외주 ' + esc(s.vendor ? custName(s.vendor) : '') : esc(lineName(s.ln)) + ' · 준비 ' + (s.setup || 0) + '시간 · 개당 ' + (s.cyc || 0) + '분') + '</span></li>'; }).join('') + '</ol>' + ((b.parts || []).length ? '<div class="sub">자재: ' + b.parts.map(function (p) { var i = byId('item', p.item) || {}; return esc((i.name || '') + ' ' + p.qty + (i.unit || '')); }).join(', ') + '</div>' : '') + cbLink('bom') };
    }
    if (/도면/.test(q)) return { h: '도면은 젬마봇에 나오지 않습니다. 도면 치수·성적서는 검사ONE에서, 도면 출력물 관리는 대외비 문서 대장에서 합니다.' + (cbCan('secdoc') ? cbLink('secdoc') : '') };
  }
  // 이름으로 재고 찾기
  if (!it && !w && /재고|있어|있나|남았|몇\s*개|어디/.test(q) && !/부족|미달|금액|회전|오래|연차|사람|직원|실사/.test(q) && cbCan('stock')) {
    var ws = q.replace(/재고|있어요?|있나요?|남았(어|나)요?|몇\s*개|어디(에|\s*있)?|얼마(나)?|알려\s*줘|찾아\s*줘|현재|지금|[?？]/g, ' ').split(/\s+/).map(function (x) { return x.replace(/(은|는|이|가|을|를)$/, ''); }).filter(function (x) { return x.length >= 2; });
    if (ws.length && ws.length <= 4) {
      var m = stockMap(), hit = L('item').filter(function (i) { var s = [i.code, i.name, i.spec, i.cat, i.kind].join(' ').toUpperCase(); return ws.every(function (x) { return s.indexOf(x.toUpperCase()) >= 0; }); });
      if (hit.length) {
        hit.sort(function (a, b) { return (m[b.id] || 0) - (m[a.id] || 0); });
        return { h: '<b>「' + esc(ws.join(' ')) + '」 품목 ' + hit.length + '가지</b>' + cbList(hit.slice(0, cbN()), function (i) { var n = m[i.id] || 0; return esc(i.code) + ' ' + esc(i.name) + ' ' + esc(i.spec || '') + ' — <b>' + num(n) + '</b>' + esc(i.unit || '') + (i.safe > 0 && n < i.safe ? ' <span class="tag bad">부족</span>' : '') + ' <span class="sub">' + esc(i.wh || '') + '</span>'; }) + (hit.length > cbN() ? '<div class="sub">많은 순 ' + cbN() + '가지만 보입니다. 규격까지 적으면 좁혀집니다.</div>' : '') + cbLink('stock') };
      }
    }
  }
  // 설비 상태·누가 썼나
  var e = cbEq23(q);
  if (e && /상태|어때|돌아|가동|멈췄|누가|쓰고|써\??$|뭐\s*(해|하)|작업/.test(q) && !/신고|고장\s*났/.test(q)) {
    if (!cbCan('equip')) return cbNo('equip');
    var fs = L('eqfail').filter(function (f) { return f.eq === e.id && f.status !== 'done'; }), pr = L('prod').filter(function (p) { return p.eq === e.name || p.eq === e.id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }), p0 = pr[0], nx = e.pmEvery && e.lastPm ? addDays(e.lastPm, +e.pmEvery) : '';
    return { h: '<b>' + esc(e.name) + '</b> ' + (fs.length ? '<span class="tag bad">고장·수리 중</span>' : '<span class="tag ok">고장 신고 없음</span>') + cbList([fs.length ? '증상: ' + esc(fs[0].symptom || '') : '', p0 ? '마지막 작업: ' + p0.date.slice(5) + (roleIn('adm ceo fm lead') ? ' ' + esc((staffOf(p0.staff) || {}).name || '') : '') + ' · ' + esc((byId('wo', p0.wo) || {}).no || '') + ' ' + esc(p0.stepName || '') : '작업일보 기록 없음', nx ? '다음 예방정비 ' + nx + (nx < t ? ' <b style="color:#B42318">지남</b>' : '') : ''].filter(Boolean), function (x) { return x; }) + '<div class="sub">작업일보·고장 신고 기준이며, 기계에 직접 연결된 값은 아닙니다.</div>' + cbLink('equip') };
  }
  // 거래처 남은 물량·매출
  var cu = cbCust23(q);
  if (cu && /(남은|잔량|안\s*보낸|수주|물량|납기|매출|얼마\s*팔)/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales');
    if (/매출|팔/.test(q)) { var rg = cbRange(q), s = 0, n = 0; L('ship').forEach(function (x) { if (x.cust === cu.id && x.status === 'done' && x.date >= rg.from && x.date <= rg.to) { s += shipAmt(x).sup; n++; } }); return { h: '<b>' + esc(cu.name) + ' ' + rg.lb + ' 매출 ' + cbMoney(s) + '</b> <span class="sub">출하 확정 ' + n + '건 · 공급가</span>' }; }
    var lf = []; L('sorder').forEach(function (o) { if (o.cust === cu.id) cbSoLeft23(o).forEach(function (x) { if (x.left > 0) lf.push(x); }); }); lf.sort(function (a, b) { return (a.l.due || '9') < (b.l.due || '9') ? -1 : 1; });
    return { h: '<b>' + esc(cu.name) + ' 남은 물량 ' + lf.length + '줄</b>' + (lf.length ? cbList(lf.slice(0, cbN()), function (x) { return esc(x.l.code || '') + ' ' + esc(x.l.name || '') + ' — 남은 <b>' + num(x.left) + '</b> · 납기 ' + (x.l.due || '-') + (x.l.due && x.l.due < t ? ' <b style="color:#B42318">지남</b>' : ''); }) : '<div>보낼 것이 남아 있지 않습니다.</div>') + cbLink('sales') };
  }
  // 문제 해결
  if (/(프로그램|화면|젬마봇|챗봇|컴퓨터)?\s*(이|가)?\s*(느려|버벅|멈췄|렉)/.test(q) && !/설비|기계|호기|작업/.test(q)) return { h: '<b>느릴 때</b>' + cbList(['Ctrl + F5로 화면을 새로 고침', '크롬을 완전히 껐다가 다시 켜기', '그래도 느리면 설정 → 자료·체험에서 백업 파일을 받아 두고 관리자에게 알리기'], function (x) { return x; }) };
  if (/(화면|프로그램|메뉴)\s*(이|가)?\s*(안\s*(떠|열려|나와|보여)|하얗|깨져)/.test(q)) return { h: '<b>화면이 안 뜰 때</b>' + cbList(['Ctrl + F5로 새로 고침', '메뉴가 안 보이면 권한이 없는 메뉴일 수 있음 — 관리자에게 확인', 'NAS로 쓰는 회사는 NAS가 켜져 있는지 확인 (꺼져 있으면 새로 열 수 없음)'], function (x) { return x; }) };
  if (/저장\s*(이|가)?\s*(안\s*(돼|되|됨)|실패|오류)|자료\s*(가)?\s*(없어졌|사라졌|날아)/.test(q)) return { h: '<b>저장이 안 되거나 자료가 안 보일 때</b>' + cbList(['필수 칸이 비었는지 확인 (아래에 잠깐 안내가 뜸)', '늘 쓰던 PC·브라우저인지 확인 — 이 PC 저장 방식은 다른 PC나 시크릿 창에서 안 보임', '브라우저의 「인터넷 사용 기록 삭제」를 하지 말 것', '관리자는 설정 → 자료·체험에서 백업 파일을 불러올 수 있음 (지금 자료와 바뀌니 먼저 백업)'], function (x) { return x; }) };
  if (/^(누가|제작자|개발자|만든\s*사람)\s*(만들었|만든|개발|누구)?/.test(q) && /만들|만든|개발|제작/.test(q) && !/작업|지시|발주|공지/.test(q)) return { h: '팩토리ONE은 이상호 님이 만든 공장 행정 프로그램입니다.' };
  if (/회의록/.test(q)) return { h: '회의록 양식은 따로 없습니다. 문서·결재의 「일반 기안」에 적어 올리면 결재와 기록이 함께 남습니다.' + (cbCan('appr') ? cbLink('appr') : '') };
  return null;
}
var cbAnswer23 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  var eq = /소리|떨|연기|냄새|안\s*돌|멈췄|멈춤|누유/.test(q) && !/언제|이력|몇|누가|왜|상태/.test(q) ? cbEq23(q) : null;
  if (eq && q.indexOf(eq.name) < 0) { var sy = (q.match(/(이상한\s*)?소리|떨림?|연기|냄새|안\s*돌|멈췄|멈춤|누유/) || [''])[0]; return cbAnswer23(eq.name + ' ' + sy + ' 신고'); }   // 줄여 부른 설비 이름
  try { r = cbMore23(q); } catch (e) { r = null; }
  if (r) { CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q; CB.t22 = null; return r; }
  r = cbAnswer23(q0);
  if (r && r.h && /생산[^<]*<\/b>|양품/.test(r.h) && /양품\s*(<b>)?0(<\/b>)?\s*·\s*불량\s*(<b>)?0\D/.test(r.h.replace(/<[^>]+>/g, '') + ' ')) r = Object.assign({}, r, { h: r.h + '<div class="sub">이 기간에는 작업일보 기록이 없습니다. 불량이 0이라는 뜻이 아닙니다.</div>' });
  return r;
};
