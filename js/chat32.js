// 팩토리ONE © 2026 이상호 — 젬마봇 32단계 (chat31.js 다음에 읽음)
// 글 대신 써 주기(공지·납기 지연 안내·사과문·경위서·회의록·조회 말씀·회사 소개·감사 인사), 회사 상태 한눈에, 납기 준수율, 줄이는 방법
// 글은 초안만 — 보내는 것은 사람이. 공지는 앞 단계의 확인 절차(cbPend)를 거쳐야 올라감.
'use strict';
function cbDraft32(title, lines, note, sug) {
  var txt = lines.filter(function (x) { return x != null; }).join('\n'); CB.lastRep = txt;
  return { h: '<b>' + esc(title) + '</b> <span class="sub">초안 · 고쳐 쓰세요</span><div style="margin-top:6px;padding:8px 10px;background:#F6F7F8;white-space:pre-wrap;line-height:1.6">' + esc(txt) + '</div><div class="row" style="gap:6px;margin-top:6px"><button class="btn sm" onclick="cbCopy()">' + ic('doc') + '복사</button></div>' + (note ? '<div class="sub">' + note + '</div>' : '') + (sug ? cbSug(sug) : '') };
}
function cbOtd32(f, t) {   // 납기 준수: 출하 확정일 ≤ 수주 줄 납기
  var ok = 0, n = 0, late = [];
  L('ship').forEach(function (s) { if (s.status !== 'done' || s.date < f || s.date > t) return; var o = byId('sorder', s.so); if (!o) return; (s.lines || []).forEach(function (l) { var x = (o.lines || [])[l.li]; if (!x || !x.due) return; n++; if (s.date <= x.due) ok++; else late.push({ s: s, o: o, x: x, d: dayDiff(x.due, s.date) }); }); });
  return { ok: ok, n: n, late: late };
}
var CB_NOT32 = [   // 자주 쓰는 공지 글 [말, 글]
  [/지각|출근\s*시간/, function () { return '출근 시간은 ' + W().start + '입니다. 작업 준비를 할 수 있게 5분 먼저 나와 주세요. 늦을 때는 미리 반장에게 연락해 주세요.'; }],
  [/(소방|안전|가스|전기|설비)\s*점검|소방서|점검\s*나온/, function (d, q) { var w = (String(q || '').match(/소방|안전|가스|전기|설비/) || [''])[0]; return d + (w ? w + ' ' : '') + '점검이 있습니다. ' + ({ '소방': '소화기 앞·비상구·통로에 놓인 물건을 치워 주세요.', '전기': '점검 중에는 전기가 잠시 끊길 수 있습니다. 가공 중인 작업은 미리 끝내거나 멈춰 주세요.', '설비': '점검하는 설비는 그 시간에 멈춥니다. 작업 순서를 미리 반장과 맞춰 주세요.', '가스': '점검 중에는 불을 쓰는 작업을 하지 마세요.' }[w] || '작업장 통로를 비워 주세요.') + ' 점검하는 분이 오시면 안내에 따라 주세요.'; }],
  [/대피|소방\s*훈련|훈련/, function (d) { return d + '소방 대피 훈련이 있습니다. 비상벨이 울리면 기계를 멈추고 전원을 끈 뒤, 뛰지 말고 반장 안내에 따라 모이는 곳으로 가세요.'; }],
  [/청소|정리\s*정돈|5S/i, function (d) { return d + '작업장 청소를 합니다. 기계를 끄고 칩·기름을 치운 뒤, 공구와 측정구를 제자리에 놓아 주세요. 통로에는 물건을 두지 마세요.'; }],
  [/보호구|안전화|장갑|보안경/, function () { return '작업할 때 안전화와 보안경을 꼭 착용해 주세요. 돌아가는 기계(선반·드릴) 옆에서는 장갑을 끼지 마세요. 낡은 보호구는 반장에게 말하면 바꿔 드립니다.'; }],
  [/안전/, function () { return '서두르지 말고 순서대로 작업해 주세요. 문을 열거나 칩을 치울 때는 기계를 먼저 멈추세요. 위험한 곳이 보이면 바로 반장에게 알려 주세요.'; }],
  [/휴무|쉬는\s*날|휴일|연휴/, function (d) { return d + '회사가 쉽니다. 퇴근할 때 기계 전원·에어·창문을 확인해 주세요.'; }],
  [/특근|잔업|연장/, function (d) { return d + '추가 근무가 필요합니다. 나올 수 있는 분은 반장에게 말해 주세요. 근무 시간은 근태에 적어 수당으로 지급합니다.'; }],
  [/건강\s*검진/, function (d) { return d + '건강검진이 있습니다. 전날 밤 9시부터 물 말고는 드시지 말고, 신분증을 가져와 주세요.'; }],
  [/회식/, function (d) { return d + '회식이 있습니다. 원하는 분만 오시면 됩니다. 못 먹는 음식이 있으면 미리 알려 주세요.'; }],
  [/급여|월급/, function () { return '급여 명세서를 확인해 주세요. 시간이나 금액이 다르면 사무실로 말해 주세요.'; }],
  [/사진|보안|휴대폰|도면/, function () { return '작업장에서 도면과 제품 사진을 찍지 마세요. 도면 출력물은 쓴 뒤 바로 돌려주세요. 밖으로 가지고 나갈 때는 반출 승인을 받으세요.'; }],
  [/불량|품질/, function () { return '첫 제품은 꼭 재어 보고 이상이 없을 때 이어서 작업해 주세요. 이상하면 바로 멈추고 반장에게 알려 주세요. 불량은 숨기지 말고 작업일보에 적어 주세요.'; }]
];
function cbMore32(q) {
  var t = today(), id = function (x) { return x; }, mgr = roleIn('adm ceo fm'), co = S.co.name || '당사', me = ME && (ME.name || (staffOf(ME.staff) || {}).name) || '○○○', wr = /(써|쓰|적어|만들|작성|초안|양식|문구|글)/.test(q), wo = cbWoIn(q)[0];
  // 공지 글
  if (/(공지|안내문|게시글)/.test(q) && (wr || /올려|띄워|돌려/.test(q)) && !/공지\s*[:：]/.test(q) && !/어떻게|방법|어디/.test(q)) {
    if (!mgr) return { h: '공지는 관리자·공장장이 올립니다. 알리고 싶은 내용은 반장에게 말해 주세요.' };
    var k = CB_NOT32.find(function (x) { return x[0].test(q); }), w = q.match(/(오늘|내일|모레|이번\s*주\s*[월화수목금토일]요일|[월화수목금토일]요일|[0-9]{1,2}월\s*[0-9]{1,2}일)(\s*(오전|오후)?\s*[0-9]{1,2}\s*시(\s*[0-9]{1,2}분)?)?/), d = w ? w[0].replace(/\s+/g, ' ') : '';
    if (w && /^(내일|모레|오늘)/.test(d)) { var dd = addDays(t, { '오늘': 0, '내일': 1, '모레': 2 }[w[1]]); d = (+dd.slice(5, 7)) + '월 ' + (+dd.slice(8)) + '일(' + cbDow31(dd) + ')' + (w[2] || ''); }
    var body = k ? k[1](d ? d + '에 ' : '', q) : q.replace(/(공지|안내문|게시글)(를|을|글|로|문)?/g, '').replace(/(하나|좀|로)?\s*(써|적어|만들어|작성해|올려|띄워|돌려)\s*(줘|주세요|줄래|라|놔)?.*$/, '').trim();
    if (body.length < 4) return { h: '무엇을 알릴까요? 예) 「내일 8시 청소 공지 써줘」' + cbSug(['안전 공지 써줘', '지각 공지 써줘', '내일 청소 공지 써줘', '보안 공지 써줘']) };
    body = body.replace(/(\S*)(말|하|오|가|보)(라고|자고|라|자)$/, function (m0, a, v) { return a + { '말': '말아', '하': '해', '오': '와', '가': '가', '보': '봐' }[v] + ' 주세요'; }).replace(/(\S+?)라고?$/, '$1 주세요');
    return cbPend('notice', { urg: /긴급/.test(q), body: body }, '<b>' + (/긴급/.test(q) ? '긴급 ' : '') + '공지 올리기</b> — 전체 직원에게<div style="margin:4px 0;padding:8px 10px;background:#F6F7F8;line-height:1.6">' + esc(body) + '</div><div class="sub">고치려면 「취소」 뒤 「공지: 고친 글」처럼 적어 주세요.</div>');
  }
  // 납기 지연 안내·사과문
  if (/(납기|늦|지연|연기)/.test(q) && /(메일|편지|문자|안내|사과|공문|글)/.test(q) && (wr || /보내/.test(q)) || /사과문|사과\s*(메일|글|편지)/.test(q)) {
    if (!cbCan('sales') || !roleIn('adm ceo fm')) return cbNo('sales');
    if (/불량|클레임|품질/.test(q)) return cbDraft32('품질 문제 사과·조치 안내', ['안녕하십니까. ' + co + '입니다.', '', '납품해 드린 ○○○(품번)에서 문제가 생겨 불편을 드린 점 깊이 사과드립니다.', '', '1. 바로 한 일: 같은 로트 사용을 멈추고 재고를 따로 두었습니다. 대신 쓸 제품은 ○월 ○일까지 보내 드리겠습니다.', '2. 원인: 지금 확인하고 있으며 ○월 ○일까지 알려 드리겠습니다.', '3. 다시 생기지 않게: 원인이 확인되는 대로 대책과 확인 결과를 문서로 드리겠습니다.', '', '문의: ' + co + ' ' + (S.co.tel || ''), me + ' 드림'], '원인이 확인되기 전에는 짐작해서 적지 마세요. 고객이 정한 양식(8D 등)이 있으면 그것을 씁니다.', ['불량 나오면 어떻게 해', '부적합 보고']);
    var x = wo || L('wo').filter(function (y) { return y.status !== 'done' && y.status !== 'cancel'; }).map(function (y) { return { w: y, f: woForecast(y) }; }).filter(function (y) { return y.f.late > 0; }).sort(function (a, b) { return b.f.late - a.f.late; }).map(function (y) { return y.w; })[0], f = x && woForecast(x), hid = x && x.sec && x.sec !== '일반';
    return cbDraft32('납기 지연 안내' + (x ? ' — ' + x.no : ''), [(x ? custName(x.cust) + ' ' : '') + '담당자님, 안녕하십니까. ' + co + '입니다.', '', (x ? (hid ? '주문번호 ' + ((L('sorder').find(function (o) { return (o.lines || []).some(function (l) { return (l.wo || []).indexOf(x.id) >= 0; }); }) || {}).custPo || '○○○') + '로 주문하신 물품 ' : '주문하신 ' + x.code + ' ' + x.name + ' ') + num(x.qty) + '개' : '주문하신 ○○○ ○개') + '의 납기(' + (x ? x.due : '○월 ○일') + ')를 맞추기 어려울 것으로 보여 미리 알려 드립니다. 죄송합니다.', '', '- 늦어지는 이유: (한 줄로 사실대로)', '- 새 납품 예정일: ' + (f && f.late > 0 ? f.end + ' (확인 후 확정)' : '○월 ○일'), '- 먼저 보내 드릴 수 있는 수량: ○개 (○월 ○일)', '', '급하신 수량이 있으면 말씀해 주십시오. 나눠서 먼저 보내 드리겠습니다.', '', co + ' ' + (S.co.tel || ''), me + ' 드림'], (hid ? '<b>대외비 품목</b>이라 품번·품명을 뺐습니다. ' : '') + '날짜는 지금 작업 속도로 어림한 것이라 공장장과 확인한 뒤 보내세요. 방산 품목은 품명·도면번호를 일반 메일에 적지 말고 고객이 정한 방법을 쓰세요.', x ? [x.no + ' 왜 늦어', x.no + ' 납기 맞추려면'] : null);
  }
  if (/경위서|시말서|사유서/.test(q)) return cbDraft32('경위서', ['경 위 서', '', '소속: ' + (myStaff() ? lineName(myStaff().ln) || '' : ''), '이름: ' + me, '', '1. 언제·어디서: ' + t + ' ○시쯤, ○○에서', '2. 무슨 일이 있었나: (본 것·한 일만 순서대로)', '3. 왜 그랬나:', '4. 바로 한 조치:', '5. 앞으로 어떻게 하겠는가:', '', '위 내용은 사실과 같습니다.', t + '   이름            (서명)'], '사실만 적고, 억지로 「반성합니다」를 쓰게 하지 마세요. 사고면 119·병원이 먼저입니다. 문서·결재의 「일반 기안」에 붙여 넣으면 기록이 남습니다.');
  if (/회의록/.test(q)) return cbDraft32('회의록', ['회 의 록', '', '일시: ' + t + ' ○시', '장소: ', '참석: ' + me + ', ', '', '1. 지난번 정한 일 확인', '   - ', '2. 오늘 이야기한 것', '   - ', '3. 정한 일 (누가 / 언제까지)', '   - ', '   - ', '4. 다음 회의: '], '「정한 일」은 공지·지시의 「지시」로 넣으면 기한이 되었을 때 알려 줍니다.', ['회의 때 할 말', '지시 내리는 법']);
  // 회의·조회 때 할 말
  if (/(조회|회의|TBM|미팅).{0,8}(할\s*말|말씀|멘트|안건|자료|뭐라)|훈시/i.test(q)) {
    if (!roleIn('adm ceo fm lead')) return { h: '조회 말씀은 반장·관리자 화면에서 만들어 드립니다.' };
    var y1 = addDays(t, -1); while (!L('prod').some(function (p) { return p.date === y1; }) && dayDiff(y1, t) < 7) y1 = addDays(y1, -1);
    var g = 0, b = 0; L('prod').forEach(function (p) { if (p.date === y1) { g += +p.good || 0; b += +p.bad || 0; } });
    var live = L('wo').filter(function (y) { return y.status !== 'done' && y.status !== 'cancel'; }).sort(function (a, c) { return a.due < c.due ? -1 : 1; }), ns = L('notice').filter(function (n) { return n.kind === 'notice' && (!n.until || n.until >= t); }).slice(0, 2), nc = L('ncr').filter(function (n) { return n.status !== 'done' && n.status !== 'closed'; }).length;
    return cbDraft32('조회·회의 때 할 말', ['좋은 아침입니다.', '', (g + b ? '1. ' + (+y1.slice(5, 7)) + '월 ' + (+y1.slice(8)) + '일 실적은 양품 ' + num(g) + '개, 불량 ' + num(b) + '개입니다. 수고하셨습니다.' : '1. 최근 일주일 작업일보가 없습니다. 오늘부터 꼭 적어 주세요.'), live.length ? '2. 가장 급한 일은 ' + live[0].no + ' ' + live[0].name + '이고, 납기는 ' + live[0].due + '(' + dayDiff(t, live[0].due) + '일 남음)입니다.' : '2. 진행 중인 작업지시가 없습니다.', nc ? '3. 처리 안 끝난 품질 문제가 ' + nc + '건 있습니다. 첫 제품은 꼭 재고 시작해 주세요.' : '3. 첫 제품은 꼭 재고 시작해 주세요.', '4. 기계 문을 열거나 칩을 치울 때는 먼저 멈추세요. 몸이 안 좋은 분은 지금 말해 주세요.'].concat(ns.map(function (n, i) { return (5 + i) + '. 알림: ' + n.title; })).concat(['', '오늘도 안전하게 부탁드립니다.']), '', ['이번 주 납기 예정', '처리 안 된 부적합', '오늘 출근']);
  }
  if (/(회사|업체)\s*(소개|개요)|소개서/.test(q)) {
    var as = activeStaff(), certs = L('equip').length;
    return cbDraft32('회사 소개', [co, '', '- 대표: ' + (S.co.ceo || ''), '- 하는 일: ' + (S.co.industry || ''), '- 소재지: ' + (S.co.addr || ''), '- 인원: ' + as.length + '명 (작업반 ' + L('_line').length + '개)', '- 설비: ' + certs + '대', mgr && cbCan('sales') ? '- 매출: (재무제표 숫자를 넣으세요)' : null, '- 품질: 품번·로트별로 소재 밀시트부터 출하 검사까지 추적 관리', '- 인증: (가진 인증만 적으세요)', '', '연락처: ' + (S.co.tel || '')], '밖에 낼 때는 고객사 이름·납품 품목을 허락 없이 적지 마세요 (방산은 특히). 매출은 이 프로그램 숫자가 아니라 재무제표 숫자를 쓰세요.');
  }
  if (/(감사|인사)\s*(메일|편지|문자|글)|연말\s*인사|새해\s*인사|명절\s*인사/.test(q)) return cbDraft32('인사 글', ['안녕하십니까. ' + co + ' ' + me + '입니다.', '', '올 한 해 보내 주신 믿음과 도움에 깊이 감사드립니다.', '덕분에 맡겨 주신 일을 무사히 마칠 수 있었습니다.', '', '새해에도 약속한 날짜와 품질을 지키는 것으로 보답하겠습니다.', '건강하시고 하시는 일 모두 잘되시기를 바랍니다.', '', co + ' ' + me + ' 드림']);
  if (/(메일|편지|문자)\s*(하나\s*)?(써|보내|작성)/.test(q)) return { h: '글은 써 드리고, <b>보내는 것은 직접</b> 하셔야 합니다 (이 프로그램은 밖으로 나가는 선이 없습니다). 어떤 글이 필요하세요?' + cbSug(['납기 늦는다고 메일 써줘', '불량 사과문 써줘', '연말 인사 글 써줘', '회사 소개 써줘']) };
  if (/(카톡|카카오톡|문자)(으?로)?\s*(보내|전송)/.test(q)) return { h: '밖의 메신저로는 보내지 않습니다 (보안). 회사 안에서는 <b>공지·지시</b>로 보내면 각자 화면에 뜨고 읽었는지도 보입니다.' + cbSug(['공지 써줘', '안 읽은 공지']) };
  // 회사 상태
  if (/회사\s*(상태|현황|형편|요즘|어때|괜찮|사정|분위기)|잘\s*(벌|되|돌아가)고?\s*(있|고\s*있|가)|잘한\s*점|못한\s*점|강점|약점|요즘\s*(회사|공장)\s*어때/.test(q)) {
    if (!mgr) return { h: '회사 전체 숫자는 공장장·관리자가 봅니다.' };
    var gd = [], bdL = [], m0 = t.slice(0, 7), pm = monthPrev(m0, -1), sm = function (a, z) { var v = 0; L('ship').forEach(function (s) { if (s.status === 'done' && s.date >= a && s.date <= z) v += shipAmt(s).sup; }); return v; }, br = function (a, z) { var G = 0, B = 0; L('prod').forEach(function (p) { if (p.date >= a && p.date <= z) { G += +p.good || 0; B += +p.bad || 0; } }); return G + B ? B / (G + B) * 100 : null; };
    var sdd = pm + t.slice(7), pe = monthEnd(pm); if (sdd > pe) sdd = pe;
    if (cbCan('sales')) { var s1 = sm(m0 + '-01', t), s0 = sm(pm + '-01', sdd); (s1 >= s0 ? gd : bdL).push('매출 ' + cbMoney(s1) + ' (지난달 같은 날까지 ' + cbMoney(s0) + ')'); var od = cbOtd32(addDays(t, -90), t); if (od.n) (od.ok / od.n >= 0.95 ? gd : bdL).push('최근 90일 납기 지킴 ' + Math.round(od.ok / od.n * 100) + '% (' + od.ok + '/' + od.n + ')'); }
    var b1 = br(m0 + '-01', t), b2 = br(pm + '-01', pe); if (b1 != null) (b2 != null ? (b1 <= b2 ? gd : bdL) : b1 < 2 ? gd : bdL).push('불량률 ' + b1.toFixed(1) + '%' + (b2 != null ? ' (지난달 ' + b2.toFixed(1) + '%)' : ''));
    var lt = L('wo').filter(function (y) { return y.status !== 'done' && y.status !== 'cancel' && woForecast(y).late > 0; }); (lt.length ? bdL : gd).push(lt.length ? '늦을 듯한 작업 ' + lt.length + '건 (' + lt.slice(0, 3).map(function (y) { return esc(y.no); }).join(', ') + ')' : '늦을 듯한 작업 없음');
    var lo = stockLow().length; (lo ? bdL : gd).push(lo ? '안전재고 모자란 품목 ' + lo + '개' : '재고 부족 없음');
    var on = L('ncr').filter(function (n) { return n.status !== 'done' && n.status !== 'closed'; }).length; if (on) bdL.push('처리 안 끝난 품질 문제 ' + on + '건');
    return { h: '<b>좋은 것</b>' + (gd.length ? cbList(gd, id) : '<div>없음</div>') + '<b>챙길 것</b>' + (bdL.length ? cbList(bdL, id) : '<div>없음</div>') + '<div class="sub">프로그램에 적힌 숫자로만 본 것입니다. 통장·빚·세금은 들어 있지 않습니다.</div>' + cbSug(['이번 달 남는 돈', '늦을 것 같은 작업', '이번 달 보고서 써줘']) };
  }
  if (/(이번|지난|저번|한|올해|[0-9]{1,2}월).{0,4}(달|주|해)?\s*요약(\s*보고)?\s*$/.test(q) && !wr) return cbAnswer32(q.replace(/한\s*달/, '이번 달').replace(/\s*보고$/, '') + ' 보고서 써줘');
  if (/(납기\s*(준수|지킨|지켰|지키)|납기율|정시\s*납품|OTD)/i.test(q) && !/방법|어떻게|하려면/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales'); var pr = CB_PER26.test(q) ? cbRange(q) : { from: addDays(t, -180), to: t, lb: '최근 6개월' }, o3 = cbOtd32(pr.from, pr.to);
    return { h: o3.n ? '<b>' + pr.lb + ' 납기 준수율 ' + Math.round(o3.ok / o3.n * 100) + '%</b> (' + o3.n + '줄 중 ' + o3.ok + '줄)' + (o3.late.length ? cbList(o3.late.slice(0, 5), function (y) { return esc(y.s.no + ' ' + y.x.code) + ' · ' + esc(custName(y.o.cust)) + ' · ' + y.d + '일 늦음'; }, Math.max(0, o3.late.length - 5)) : '<div>늦은 출하가 없습니다.</div>') + '<div class="sub">출하 확정한 날과 수주의 납기를 견준 값입니다. 아직 안 보낸 것은 빠집니다.</div>' : pr.lb + '에 견줄 출하 기록이 없습니다.' };
  }
  // 줄이는 방법
  if (/(줄이|줄일|낮추|아끼|절감|올리|높이|개선)/.test(q) && /(법|방법|려면|까|어떻게|\?|을까)/.test(q)) {
    if (/야근|잔업|연장|특근/.test(q)) { if (!roleIn('adm ceo fm lead')) return { h: '작업이 몰리면 반장에게 먼저 말해 주세요.' }; return { h: '<b>연장 근무 줄이기</b>' + cbList(['밀린 반부터 보기 — 사람이나 일을 옮길 수 있는지', '셋팅 시간: 비슷한 품번을 이어서, 공구·지그를 미리 준비', '멈춘 시간 큰 이유부터 없애기 (공구 대기·소재 대기)', '급한 주문을 받을 때 지금 일정부터 확인하고 날짜 약속', '주 12시간을 넘을 것 같은 사람은 주 중반에 미리 확인'], id) + cbSug(['반별 밀린 일', '이번 주 연장 많은 사람', '멈춘 이유']) }; }
    if (/원가|비용|경비/.test(q)) { if (!mgr) return cbNo('bom'); var pc = []; try { pc = profitByCode(); } catch (e) { } return { h: '<b>원가 줄이기 — 큰 것부터</b>' + cbList(['남는 것이 적은 품번부터: 시간이 많이 드는 공정과 단가를 같이 보기', '불량 = 소재 + 이미 쓴 시간. 불량 많은 공정 하나만 먼저', '셋팅 줄이기: 다품종 소량은 깎는 시간보다 준비 시간이 큼', '외주: 같은 공정을 업체별 단가로 견주기', '소재: 자투리 쓰기, 절단 길이 다시 보기, 묶어서 사기'], id) + cbSug(['이익률 낮은 품번', '불량 제일 많은 공정', '외주 단가 비교']) }; }
    if (/재고/.test(q)) { if (!cbCan('stock')) return cbNo('stock'); return { h: '<b>재고 줄이기</b>' + cbList(['오래 안 움직인 것부터: 쓸 곳을 찾거나 반품·처분', '비싼 소재는 수주가 있을 때만 사기', '안전재고를 쓰는 양에 맞게 낮추기 (늘 남는 것)', '제품 재고는 나눠 보낼 수 있는지 고객에게 묻기'], id) + cbSug(['안 쓰는 재고', '재고 금액', '제일 비싼 재고']) }; }
    if (/생산성|효율|가동/.test(q)) { if (!roleIn('adm ceo fm lead')) return { h: '작업하다 불편한 점이 있으면 반장에게 말해 주세요.' }; return { h: '<b>생산성 올리기</b>' + cbList(['멈춘 이유 1위부터 — 대부분 공구·소재·도면 기다림', '비슷한 품번을 이어 작업해 셋팅 줄이기', '처음 만드는 품번은 셋팅 값·공구 목록을 적어 두고 다음에 그대로', '병목 설비는 쉬는 시간에도 돌 수 있게 교대', '첫 제품 검사를 빨리 해 기다리는 시간 없애기'], id) + cbSug(['멈춘 이유', '설비 가동률', '밀린 공정']) }; }
    if (/매출/.test(q)) { if (!cbCan('sales')) return cbNo('sales'); return { h: '<b>매출 올리기</b>' + cbList(['납기 지키기가 먼저 — 다음 주문이 여기서 갈림', '남는 것이 적은 품번은 단가를 다시 이야기', '노는 설비로 할 수 있는 일 찾기', '한 고객에 쏠려 있으면 두 번째 고객 늘리기'], id) + cbSug(['납기 준수율', '단가 올려야 할 품번', '놀고 있는 설비', '거래처 비중']) }; }
  }
  // 사람 판단
  if (/(잘라|해고|내보내).{0,6}(할|될|돼|되|사람|까)|누구\s*(잘라|해고|내보)/.test(q)) return { h: '누구를 내보낼지는 제가 고르지 않습니다.<div class="sub">해고는 정당한 이유가 있어야 하고(근로기준법 제23조), 30일 전에 알리거나 30일분 통상임금을 주고(제26조), 이유와 날짜를 글로 알려야 합니다(제27조). 5인 미만은 일부만 적용됩니다. 참고용 — 먼저 노무사와 의논하세요.</div>' };
  if (/(칭찬|표창|포상|상\s*줄)/.test(q) && /(사람|직원|누구)/.test(q)) return { h: '누구를 칭찬할지는 제가 정하지 않지만, 근거가 될 기록은 보여 드릴 수 있습니다.' + cbList(['빠지지 않고 나온 사람 — 근태 집계', '불량 없이 많이 만든 사람 — 맡은 일이 다르면 견주지 않기', '아차사고를 알린 사람'], id) + cbSug(['이번 달 지각한 사람', '사람별 생산', '아차사고 몇 건']) };
  if (/(월급|급여|임금)\s*(올려|인상).{0,6}(사람|누구|까|줘야)/.test(q)) return mgr ? { h: '누구를 올릴지는 제가 정하지 않습니다. 정할 때 볼 것:' + cbList(['최저임금보다 낮아지지 않는지', '같은 일을 하는데 차이가 큰 사람은 없는지', '맡은 일·자격·근속이 바뀐 사람', '올리면 4대보험·퇴직금·연장 단가도 함께 오름'], id) + cbSug(['급여 합계', '최저임금', '입사일 오래된 사람']) } : { h: '급여 이야기는 대표·사무실과 하시면 됩니다. 내 급여는 「내 월급」이라고 물어보세요.' };
  if (/너.*(AI|에이아이|인공지능|사람)|AI\s*(야|니|맞)/i.test(q)) return { h: '사람도, 인터넷의 큰 AI도 아닙니다. <b>이 프로그램 안의 자료와 정해 둔 규칙</b>으로 답합니다. 그래서 자료가 밖으로 나가지 않고 빠르지만, 규칙에 없는 말은 못 알아듣습니다.<div class="sub">회사 안에 AI 서버를 두면 설정에서 연결해 더 자유롭게 묻고 답할 수 있습니다.</div>' };
  if (/(네가|니가|답이|그거|그건)?\s*(틀렸|틀린|아니야|아닌데|이상해)\s*(어|다|네|거|것|잖아|는데|음)?\s*(야|같아|아)?\s*[.!?~]*$/.test(q) && q.length < 14) return { h: '죄송합니다. 어떤 점이 달랐는지 알려 주시면 다시 찾겠습니다. 이름·번호·날짜를 넣어 물으면 더 정확합니다. 답 밑의 「이 답이 틀렸어요」를 누르면 관리자가 볼 수 있게 남습니다.' };
  if (/알림.{0,4}(꺼|끄|그만|안\s*오게)/.test(q)) return { h: '알림을 끄는 단추는 따로 없습니다. 무엇을 알릴지(불량률·납기 며칠 전 등)는 <b>아침 보고의 「알림 기준」</b>에서 관리자가 정합니다. 처리한 일은 목록에서 저절로 사라집니다.' };
  return null;
}
var cbAnswer32 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  if (!CB.slot) { try { r = cbMore32(q); } catch (e) { r = null; } }
  if (!r) return cbAnswer32(q0);
  CB.prevQ = q; CB.lastQ = q; CB.wantAgent = false; CB.t22 = null;
  return r;
};
