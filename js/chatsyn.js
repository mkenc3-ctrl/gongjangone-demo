// 현장 말투 고르기 (2026-12-24): 「작지」「오더」「컨펌」「실적 넣어」처럼 현장에서 흔히 하는 말을
// 젬마봇이 원래 알아듣는 말로 바꿔서 넘긴다. 문답 중(무엇을 묻고 있을 때)에는 바꾸지 않는다.
var WO_RE = /W[0-9]{2}-[0-9]+/i;
var SYN_ASK = /어떻게|방법|어디서|왜|뭐야|보여|얼마|몇|언제|누가|[?？]\s*$/;
var SYN_W = [   // 낱말 바꾸기 (뜻이 같은 말)
  [/작지(?=\s|$|를|좀|하나)/g, '작업지시'], [/생산\s*지시/g, '작업지시'], [/작업\s*지시\s*(내려|내려\s*줘|내려라)/g, '작업지시 만들어줘'],
  [/오더/g, '수주'], [/컨펌/g, '확정'], [/주보(?=\s|$|를|좀)/g, '주간 보고서'],
  [/앗차\s*사고|아찔\s*사고|니어\s*미스|아차\s*사건/g, '아차사고'], [/일\s*마감(?!\s*됐)/g, '일일 마감'], [/하루\s*마감/g, '일일 마감'],
  [/출고\s*(준비|검사)/g, '출하 $1'], [/납품\s*검사/g, '출하 검사'], [/품번\s*(추가|등록)/g, '품목 $1'],
  [/(업체|협력사|협력\s*업체)\s*(추가|등록)/g, '거래처 $2'], [/자재\s*신청/g, '자재 요청'], [/부적합\s*마무리/g, '부적합 종결'],
  [/불량\s*보고\s*(종결|닫아|마무리)/g, '부적합 종결'], [/NCR\s*(올려|등록|보고|써)/gi, '부적합 보고 올려'],
  [/안전\s*교육\s*(일지)?\s*(써|작성)/g, '안전교육 기록해'], [/(설비\s*)?정기\s*점검\s*(한\s*거|했어|했다|끝)/g, '예방정비 했어'], [/\bPM\s*(했|끝|완료)/g, '예방정비 $1'],
  [/결재\s*(넣어|올려\s*놔)/g, '결재 올려'],
  [/결재\s*(오케이|OK|ok|통과\s*시켜|통과|사인)\s*(해\s*줘|해)?/g, '결재 승인해줘']
];
var SYN_S = [   // 문장 통째로 바꾸기 [알아볼 모양, 바꾼 문장 만들기]
  [/작업\s*지시/, function (q) { if (/(만들|등록|새로|발행|목록|내역|보여|어디|완료|보류|납기)/.test(q) || !/[0-9]+\s*개/.test(q)) return null; return q.replace(/작업\s*지시/, ' ') + ' 작업지시 만들어줘'; }],
  [/^(재고|자재)?\s*(모자란|모자라는|부족한?)\s*(재고|자재)?\s*(거|것)?\s*(좀\s*)?(주문|발주|구매)\s*(요청)?\s*(좀)?\s*(넣어|해|해\s*줘|해\s*주세요|좀|넣어\s*줘)?/, function () { return '부족한 재고 찾아서 발주해줘'; }],
  [/수리\s*(불러|요청|접수|해\s*달라)/, function (q) { return q.replace(/수리\s*(불러|요청|접수|해\s*달라)\s*(줘)?/, '').replace(/이상해|이상하다|이상함/, '이상') + ' 고장 신고해줘'; }],
  [/(생산\s*)?실적\s*(넣어|입력|등록|올려|잡아)?\s*(줘)?/, function (q) { if (!WO_RE.test(q)) return null; return q.replace(/(생산\s*)?실적\s*(넣어|입력|등록|올려|잡아)?\s*(줘)?/, ' ').replace(/양품\s*([0-9]+)/, '양품 $1개').replace(/불량\s*([0-9]+)(?!\s*개)/, '불량 $1개').replace(/(^|\s)([0-9]+)\s*개\s*했(어|다)/, '$1양품 $2개').replace(/([0-9]+(\.[0-9]+)?)\s*시간\s*작업/, '$1시간') + ' 작업일보 넣어줘'; }],
  [/불량\s*[0-9]+\s*개?\s*(나왔|났|발생|생겼)/, function (q) { if (!WO_RE.test(q)) return null; return q.replace(/\s*(나왔|났|발생|생겼)(어|다|음|습니다)?\s*(보고해|보고)?\s*(줘)?/, ' ') + ' 부적합 보고해줘'; }],
  [/(직원\s*들?|전\s*직원|전체|다들|모두|모든\s*직원)\s*(한테|에게|들한테)?\s*(공지)?\s*[:：]?\s*(.+?)\s*(있다고|한다고|라고)?\s*(알려\s*줘|알려|공지\s*해\s*줘|공지\s*올려\s*줘|전해\s*줘)?$/, function (q, m) { var b = m[4]; if (!b || b.length < 4) return null; if (!m[5] && !m[6] && !m[3] && !/[:：]/.test(q)) return null; return b + ' 있다고 전체 공지 올려줘'; }],
  [/^(.+?)\s*공지\s*(띄워|띄워\s*줘|돌려|돌려\s*줘|내\s*줘|해\s*줘)$/, function (q, m) { return m[1] + ' 있다고 전체 공지 올려줘'; }],
  [/^(.+?)\s*(을|를)?\s*거래처로\s*(넣어|등록|추가)\s*(해)?\s*(줘)?$/, function (q, m) { return '거래처 추가해줘 ' + m[1]; }],
  [/^(.+?)\s*(을|를)?\s*품목으로\s*(넣어|등록|추가)\s*(해)?\s*(줘)?$/, function (q, m) { return '품목 추가해줘 ' + m[1]; }],
  [/(휴가|연차)\s*(낼래|낼게|내고\s*싶|낼\s*게요|쓸래|쓰고\s*싶)/, function (q) { return q.replace(/(휴가|연차)\s*(낼래|낼게|내고\s*싶어?|낼\s*게요|쓸래|쓰고\s*싶어?)/, '') + ' 연차 휴가 신청해줘'; }],
  [/(자재|주문한\s*(거|것|물건|자재)|물건)\s*(들어왔|왔어|왔다|도착).{0,8}|자재\s*입고\s*(처리|해|잡아)/, function () { return '발주 입고 처리해줘'; }],
  [/(다\s*)?고쳤(어|다|음|습니다)|수리\s*(끝났|끝|완료)\s*(어|다)?\s*(완료\s*처리)?/, function (q) { if (/수리\s*완료\s*해/.test(q)) return null; var r = q.replace(/고장\s*난\s*(거|것)\s*/, '').replace(/(다\s*)?고쳤(어|다|음|습니다)|수리\s*(끝났|끝|완료)\s*(어|다)?\s*(완료\s*처리)?/, '').trim(); return '고장 수리 완료해줘' + (r && !/^설비$/.test(r) ? ' ' + r.replace(/^설비\s*/, '') : ''); }],
  [/(물건|제품)\s*(내보낼|보낼)\s*준비/, function () { return '출하 준비해줘'; }],
  [/(이번\s*)?공정\s*(끝났|다\s*했|다\s*됐|끝)|다음\s*공정으로\s*(넘겨|넘기|보내)/, function (q) { if (!WO_RE.test(q)) return null; return q.match(WO_RE)[0] + ' 공정 완료해줘'; }],
  [/(잠깐\s*)?(멈춰|멈추|홀드|중지|스톱|세워)\s*(걸어)?\s*(해)?\s*(줘)?/, function (q) { if (!WO_RE.test(q)) return null; var r = q.replace(WO_RE, '').replace(/(잠깐\s*)?(멈춰|멈추|홀드|중지|스톱|세워)\s*(걸어)?\s*(해)?\s*(줘)?/, '').replace(/없음/, '대기').trim(); return q.match(WO_RE)[0] + ' 작업 보류해줘' + (r ? ' ' + r : ''); }],
  [/납기/, function (q) { var w = q.match(WO_RE), d = q.match(/20[0-9]{2}-[0-9]{2}-[0-9]{2}/); if (!w || !d || /바꿔/.test(q)) return null; if (!/(미뤄|미루|변경|연장|당겨|늦춰|로\s*해)/.test(q)) return null; return w[0] + ' 납기 ' + d[0] + '으로 바꿔줘'; }],
  [/^(반장\s*들?|작업\s*반|현장|라인)\s*(에|에게|한테|들한테)?\s*(지시\s*(사항)?)?\s*[:：]?\s*(.+?)\s*(하라고\s*(해|전해)?\s*(줘)?|해\s*달라고\s*해)?$/, function (q, m) { if (!m[3] && !m[6]) return null; var b = m[5].replace(/^(지시\s*(사항)?)\s*/, ''); return b.length >= 2 ? '작업반에 지시해줘 ' + b : null; }],
  [/자재\s*(좀)?\s*(주세요|줘|갖다\s*줘|갖다\s*주세요|필요)/, function (q) { var r = q.replace(/자재\s*(좀)?\s*(주세요|줘|갖다\s*줘|갖다\s*주세요|필요(해요|해)?)/, '').trim(); return r ? r + ' 자재 요청 올려줘' : null; }],
  [/(필요해요|필요해|필요합니다|갖다\s*주세요|갖다\s*줘)$/, function (q) { if (!/[0-9]+\s*(개|EA|ea|박스|롤|통)/.test(q) || WO_RE.test(q)) return null; return q.replace(/(필요해요|필요해|필요합니다|갖다\s*주세요|갖다\s*줘)$/, '').trim() + ' 자재 요청 올려줘'; }],
  [/^요청\s*(들어온\s*)?(자재|공구)\s*(내\s*줘|줘|지급)/, function () { return '자재 요청 처리해줘'; }],
  [/자재\s*요청\s*(들어온\s*(거|것))?\s*처리$/, function () { return '자재 요청 처리해줘'; }],
  [/위험성\s*평가\s*에\s*(.+?)\s*(넣어|추가|등록)\s*(해)?\s*(줘)?$/, function (q, m) { return '위험성평가 추가해줘 ' + m[1].replace(/튀는\s*(거|것)/, '비산'); }],
  [/^(방금|아까|조금\s*전)\s*(한\s*)?(거|것|일)?\s*(취소|원래대로|되돌려|돌려\s*놔|없던\s*걸로)|^(실수|잘못)\s*했(어|다|네).{0,4}(되돌려|취소|원래대로)/, function () { return '방금 한 거 되돌려줘'; }]
];
var SYN_Q = [   // 묻는 말 고르기 (현장 말투 → 젬마봇이 아는 묻는 말)
  [/누구\s*(안|아직\s*안)\s*(왔|나왔|출근)|안\s*(나온|온|나왔던)\s*사람|아직\s*안\s*(온|나온)\s*사람/, '출근 안 한 사람'],
  [/^오늘\s*(뭐|머|무엇)\s*(해야|할까|하지|부터|해)|^오늘\s*할\s*(거|것)|^(오늘\s*)?(뭐|머)부터\s*(해|할까)/, '오늘 할 일'],
  [/자재\s*요청.{0,8}(들어온\s*(거|것)?\s*(있어|뭐|있나|봐)|온\s*(거|것)|뭐\s*있어|있어|와\s*있어|쌓인)/, '자재 요청 목록', /처리|내\s*줘|지급|반려|올려/]
];
function cbSyn(q0) {
  var q = String(q0 || '').trim(); if (!q) return q;
  for (var k = 0; k < SYN_Q.length; k++) if (SYN_Q[k][0].test(q) && !(SYN_Q[k][2] && SYN_Q[k][2].test(q))) return SYN_Q[k][1];
  if (SYN_ASK.test(q)) return q;
  SYN_W.forEach(function (w) { q = q.replace(w[0], w[1]); });
  for (var i = 0; i < SYN_S.length; i++) { var m = q.match(SYN_S[i][0]); if (m) { var r = SYN_S[i][1](q, m); if (r) { q = r.replace(/\s+/g, ' ').trim(); break; } } }
  return q;
}
var cbAnswerSyn0 = cbAnswer;
cbAnswer = function (q0) {
  var busy = CB.dlg || (typeof AW !== 'undefined' && AW.in) || CB.slot;
  if (busy) return cbAnswerSyn0(q0);
  var q = cbSyn(q0), rt = cbRetire(q); if (rt) return rt;
  return cbAnswerSyn0(q);
};

// 못 답한 질문을 프로그램 고치는 사람에게 보낼 때: 사람·거래처·품목 이름과 번호를 가린 글로 복사 (실제 자료가 밖으로 나가지 않게)
function cbMissMask(q) {
  var t = String(q || ''), rep = function (list, w) { list.filter(function (x) { return x && x.length >= 2; }).sort(function (a, b) { return b.length - a.length; }).forEach(function (n) { t = t.split(n).join(w); }); };
  rep(R('staff').map(function (x) { return x.name; }), '(직원)'); rep(R('cust').map(function (x) { return x.name; }), '(거래처)');
  rep(R('item').map(function (x) { return x.name; }), '(품목)'); rep(R('item').map(function (x) { return x.code; }), '(품번)'); rep(R('equip').map(function (x) { return x.name; }), '(설비)');
  return t.replace(/\b(?!(W|PO|SO|AP|SH|NCR)-?[0-9])[A-Za-z]{1,4}-?[0-9]{2,}/gi, '(번호)').replace(/(W|PO|SO|AP|SH|NCR)-?[0-9][0-9-]*/gi, '$1-000').replace(/[0-9]{3,}/g, '000');
}
function cbMissCopy() {
  var m = (S.cfg.cbMiss || []).slice(-50), txt = '젬마봇이 못 알아들은 말 ' + m.length + '개 (이름·번호는 가림)\n' + m.map(function (x, i) { return (i + 1) + '. ' + cbMissMask(x.q); }).join('\n');
  var done = function () { toast('복사했습니다. 붙여 넣기 전에 가려지지 않은 이름·숫자가 없는지 한 번 보세요'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { prompt('아래 글을 복사하세요', txt); }); else prompt('아래 글을 복사하세요', txt);
}

// 「○○ 퇴직금 얼마야」 → 퇴직금 미리 보기 숫자 (참고용), 「퇴직금 어떻게 계산해」 → 계산 방법
function cbRetire(q) {
  if (!/퇴직금/.test(q) || typeof retCalc !== 'function' || !roleIn('adm ceo')) return null;
  var who = L('staff').filter(function (x) { return x.name && q.indexOf(x.name) >= 0; }).sort(function (a, b) { return b.name.length - a.name.length; })[0];
  if (!who) { if (!/어떻게|계산\s*(법|방법)|공식/.test(q)) return null; return { h: '<b>퇴직금 계산 (참고용)</b><div style="margin-top:4px">1일 평균임금 × 30일 × 재직일수 ÷ 365<br>1일 평균임금 = 퇴직 전 3개월 급여 합계(+ 1년 상여·연차수당의 3/12) ÷ 그 기간 날수. 통상임금(시급 × 8시간)보다 적으면 통상임금으로 셉니다.<br>1년 이상 일한 사람만 받습니다. 직원 이름을 넣어 「○○ 퇴직금 얼마야」라고 물으면 계산해 드립니다.</div>', say: '1일 평균임금 곱하기 30일 곱하기 재직일수 나누기 365입니다.' }; }
  var r = retCalc(who, { end: who.leftAt || today() });
  return { h: '<b>' + esc(who.name) + ' 퇴직금 약 ' + num(r.amt) + '원</b> <span class="sub">참고용 · ' + esc(r.end) + ' 기준</span><div style="margin-top:4px">' + (r.ok ? '재직 ' + num(r.days) + '일 · 1일 ' + (r.useOrd ? '통상' : '평균') + '임금 ' + num(Math.round(r.daily)) + '원 × 30 × ' + num(r.days) + ' ÷ 365' : '재직 ' + num(r.days) + '일 — 1년이 안 되어 퇴직금이 없습니다') + '<br>상여·연차수당·퇴직소득세는 화면에서 넣어 다시 계산하세요.</div>' + cbLink('pay/ret/' + who.id), say: who.name + ' 퇴직금은 약 ' + num(r.amt) + '원입니다.' };
}
