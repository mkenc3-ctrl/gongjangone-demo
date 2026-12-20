// 팩토리ONE © 2026 이상호 — 젬마봇 38단계 (chat37.js 다음에 읽음)
// 길고 공손한 문장을 짧은 물음으로 다듬기, 제품 이름만 말해도 그 작업지시·품번으로, 「위험한 것 없음」 바로잡기, 방문·신입 준비
'use strict';
function cbClean38(q) {
  var s = ' ' + q.replace(/[?？!.~…]+\s*$/, '').replace(/\s+/g, ' ') + ' ';
  s = s.replace(/^ (안녕하세요|안녕하십니까|저기요?|있잖아요?|근데|그런데|혹시|음+|어+|아+|자|수고하십니다|죄송한데|미안한데)[ ,]+/, ' ').replace(/ (혹시|좀|한번|한 번|그냥|지금 당장|대충|간단하게) /g, ' ');
  s = s.replace(/ (우리|저희) (공장|회사)(에서|의|에)? /g, ' ').replace(/ (회사|공장)에서 /g, ' ');
  s = s.replace(/(을|를)?\s*(좀\s*)?(알려|보여|말해|가르쳐|찾아|확인해|뽑아)\s*(주실\s*수\s*(있나요|있을까요|있어요|있습니까)|주시겠어요|주시겠습니까|주세요|주십시오|줄래요?|줘요?|줘봐|봐)\s*$/, ' ').replace(/\s*(인지|은지|는지|ㄴ지|지)?\s*(가|를|도)?\s*(궁금합니다|궁금해요?|궁금한데요?|알고\s*싶어요?|알고\s*싶습니다)\s*$/, ' ').replace(/(있|많|적|늦|되|했|났|늘었|줄었|남았|걸리|나왔)(는|은)지\s*$/, '$1어 ').replace(/(뭔|누군|언젠|얼만|몇\s*갠)지\s*$/, function (m, a) { return { '뭔': '뭐', '누군': '누구', '언젠': '언제', '얼만': '얼마' }[a] || '몇 개'; });
  s = s.replace(/(있|없|되|하|나|했|왔|갔|됐)(나요|을까요|습니까|는가요)\s*$/, '$1어 ').replace(/얼마쯤\s*(될까요?|되나요?|돼요?)\s*$/, '얼마 ');
  s = s.replace(/이번달/g, '이번 달').replace(/지난달/g, '지난달').replace(/이번주/g, '이번 주').replace(/불냥[율률]|불량율/g, '불량률').replace(/위헌/g, '위험').replace(/알루미늄/g, 'AL').replace(/(^|\s|축 ?)장비/g, '$1설비');
  s = s.replace(/\s+/g, ' ').trim();
  // 「지난달에 비해서 이번 달 매출」 → 지난달과 이번 달 비교 (지지난달과 비교하지 않게)
  var tp = s.match(/매출|불량률?|생산량?/), mo = /이번\s*달/.test(s) && /(지난|저번)\s*달/.test(s), wk = /이번\s*주/.test(s) && /(지난|저번)\s*주/.test(s);
  if (tp && (mo || wk) && /비교|비해|대비|늘|줄|차이|보다/.test(s) && !/별|사람|왜/.test(s)) return (mo ? '지난달' : '지난주') + '보다 ' + tp[0] + ' 늘었어?';
  return s;
}
function cbDo38(q) {   // 시키는 말을 확인 단계가 알아듣는 모양으로
  var m, w = cbWoIn(q)[0];
  if (w && (m = q.match(/([0-9]+)\s*개\s*(중에?서?|중)\s*(불량\s*)?([0-9]+)\s*개?\s*(가|는|이)?\s*(불량)?/)) && /불량/.test(q) && +m[4] <= +m[1]) return w.no + ' 양품 ' + (+m[1] - +m[4]) + '개 불량 ' + m[4] + '개' + ((q.match(/[0-9.]+\s*시간/) || [''])[0] ? ' ' + q.match(/[0-9.]+\s*시간/)[0] : '');
  if (/호기/.test(q) && /고장\s*(났|나|남)|안\s*(돌아|움직)|멈췄|멈춰/.test(q) && !/신고|[?？]|언제|몇|누가|왜|있|어떻게|어떡|전에/.test(q)) return q + ' 고장 신고';
  if ((m = q.match(/^(전\s*직원|모두|직원들?|다들|전체)(에게|한테|께)?\s*(.{4,60}?)(이?라고|다고|고)\s*(알려|전해|공지|말해)/))) return '공지: ' + m[3].replace(/(하|으)$/, '$1세요');
  if ((m = q.match(/^공지\s*(올려\s*줘?|해\s*줘?|띄워\s*줘?|등록)\s*[,:]?\s+(.{5,80})$/))) return '공지: ' + m[2];
  if (w && /불량/.test(q) && /신고|보고/.test(q) && (m = q.match(/([0-9]+)\s*개/)) && !/부적합\s*보고/.test(q)) return w.no + ' ' + ((q.match(/치수|찍힘|긁힘|버|조도|나사|누락/) || [''])[0] + ' 불량 ' + m[1] + '개 부적합 보고').trim();
  if (/(휴가|연차|반차)\s*$/.test(q) && /[0-9]+\s*월\s*[0-9]+\s*일|내일|모레/.test(q) && !/누구|누가|몇/.test(q)) return q + ' 신청';
  return q;
}
function cbRun38(q) { var r = cbMore38(q) || cbAnswer38(q); if (r && r.h) r = { h: '<div class="sub">「' + esc(q) + '」(으)로 알아들었습니다.</div>' + r.h }; CB33.q = q; return r; }
function cbName38(q) {   // 제품 이름 → 작업지시 번호나 품번
  if (cbWoIn(q).length || cbItem23(q)) return q;
  var u = q.replace(/\s/g, ''), best = null; L('item').forEach(function (i) { if (i.kind !== '제품' || !i.name) return; var k = i.name.replace(/\s/g, ''); if (k.length >= 4 && u.indexOf(k) >= 0 && (!best || k.length > best.name.replace(/\s/g, '').length)) best = i; });
  if (!best) return q; var re = new RegExp(best.name.split('').filter(function (c) { return c !== ' '; }).map(function (c) { return c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('\\s*'));
  if (/재고|남았|남아|창고|이름/.test(q)) return q;
  var w = L('wo').filter(function (x) { return x.code === best.code && x.status !== 'done' && x.status !== 'cancel'; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; })[0];
  if (w && /(언제|어디|왜|누가|누구|진행|상태|몇\s*프로|끝나|늦|다\s*(돼|됐)|공정|소재|로트|메일|납기|양품|불량\s*[0-9]|했)/.test(q)) return q.replace(re, w.no);
  return q.replace(re, best.code);
}
function cbLate38() { return L('wo').filter(function (w) { return w.status !== 'done' && w.status !== 'cancel'; }).map(function (w) { return { w: w, f: woForecast(w) }; }).filter(function (x) { return x.f.late > 0; }).sort(function (a, b) { return b.f.late - a.f.late; }); }
function cbMore38(q) {
  var t = today(), mgr = roleIn('adm ceo fm'), p = CB33.q || '', sh = q.replace(/^(그럼|그러면|그리고)\s*/, '').replace(/[?？\s]+$/, ''), L1 = function (a) { return cbList(a, function (x) { return x; }); }, m;
  if (/(못\s*맞출|못\s*맞추|늦을|늦어질|밀릴|위험한).{0,10}(작업|것|거|납기)|납기\s*(위험|못\s*맞)/.test(q) && !cbWoIn(q).length && !/다음|이번|메일|글|방법/.test(q)) {
    if (!cbCan('work')) return cbNo('work'); var lt = cbLate38();
    return { h: lt.length ? '<b>늦을 것 같은 작업 ' + lt.length + '건</b>' + cbList(lt.slice(0, 6), function (x) { return esc(x.w.no + ' ' + x.w.name) + ' · 납기 ' + x.w.due + ' → 예상 ' + x.f.end + ' <b>(' + x.f.late + '일 늦음)</b>'; }) + cbSug([lt[0].w.no + ' 왜 늦어', lt[0].w.no + ' 납기 맞추려면', lt[0].w.no + ' 납기 늦는다고 메일 써줘']) : '지금 속도로는 늦을 것 같은 작업이 없습니다.<div class="sub">작업일보와 남은 계획 시간으로 어림합니다.</div>' };
  }
  if (/(월급|급여).{0,6}(총|전부|다\s*합|모두|합계)|(총|전부|모두).{0,6}(월급|급여)|나가는\s*(월급|급여)/.test(q) && !/내|세무|은행|제일|많이|별/.test(q)) return cbAnswer38((/지난/.test(q) ? '지난달' : '이번 달') + ' 급여 총액');
  if (/(고객|손님|원청|바이어).{0,14}(보러|방문|온대|온다|오는|견학)/.test(q) && !/감사|심사/.test(q)) return { h: '<b>고객이 공장을 보러 올 때</b>' + L1(['방산 구역은 미리 출입 승인 — 이름·소속을 받아 출입 기록, 휴대폰 카메라 막기', '다른 고객의 도면·제품·작업지시판이 보이지 않게 치우기', '동선 정하기: 사무실 → 소재 → 가공 → 검사 → 포장, 바닥 칩·기름 닦기', '안전모·보안경·안전화(덧신) 준비, 안내할 사람 한 명 정하기', '보여 줄 숫자: 납기 준수율, 불량률, 교정 성적서, 그 고객 작업 진행'], 0) + cbSug(['납기 준수율', '이번 달 불량률', '교정 지난 거', '원청 감사 준비']) };
  if (/(감사|심사|점검).{0,10}(나오|나온|온대|온다|받|준비|보여)/.test(q) && /(방산|원청|고객|업체|체계)/.test(q)) return cbAnswer38('원청에서 품질 감사 온대');
  if (/(신입|새로\s*온|새\s*직원|새\s*사람|첫\s*출근).{0,14}(뭐|무엇|해야|시켜|준비|교육|어떻게)/.test(q)) {
    if (!roleIn('adm ceo fm lead')) return { h: '처음이면 반장에게 안전한 길·비상구·보호구부터 물어보세요. 혼자 기계를 켜지 않습니다.' };
    return { h: '<b>새 직원이 온 첫날</b>' + L1(['근로계약서 쓰고 한 부 주기, 4대보험 신고 (14일 안)', '<b>일 시작 전 채용 시 안전교육</b> — 8시간 이상, 일용직은 1시간 이상', '보호구 주고 비상구·소화기·비상 정지 단추 자리 알려 주기', '보안 서약, 사진 찍지 않기·도면 돌려주기', '첫 주는 짝을 정해 붙이기 — 혼자 기계 돌리지 않기', '직원 정보에 등록하고 계정·출퇴근 누르는 법 알려 주기']) + '<div class="sub">산업안전보건법 제29조, 시행규칙 별표 4 · 참고용</div>' };
  }
  if (/(왜|요즘).{0,10}(바빠|바쁘|밀려|몰려)/.test(q)) return roleIn('adm ceo fm lead') ? cbAnswer38('사람 더 뽑아야 하나') : null;
  if (/누가\s*(무슨|뭔|어떤)\s*일|다들\s*뭐\s*하|각자\s*(할\s*일|무슨)/.test(q)) {
    if (!roleIn('adm ceo fm lead')) return null; var by = {}; L('wo').forEach(function (w) { if (w.status === 'done' || w.status === 'cancel') return; var c = woCur(w); if (c) (by[c.ln] = by[c.ln] || []).push(w.no + ' ' + c.name); });
    return { h: '<b>작업반별 지금 할 일</b>' + cbList(Object.keys(by), function (k) { return '<b>' + esc(k === 'OUT' ? '외주' : lineName(k)) + '</b> — ' + by[k].map(esc).join(', '); }) + '<div class="sub">사람마다 누가 하는지는 작업일보가 올라오면 보입니다.</div>' + cbSug(['작업일보 안 쓴 사람', '오늘 출근']) };
  }
  if (/재고.{0,8}(남|많|있).{0,6}왜.{0,4}(샀|사|시켰|주문)/.test(q)) { if (!cbCan('stock')) return cbNo('stock'); return { h: '산 이유는 발주서의 메모와 올린 사람에게 남아 있습니다. 많이 남는데 또 산 것이 걱정이면 오래 안 움직인 품목부터 보세요.' + cbSug(['소재 언제 들어와', '안 쓰는 재고', '재고 금액']) }; }
  if (cbNat33(q) && /비자|체류/.test(q) && /끝|만료|곧/.test(q)) { if (!CB33.q) CB33.q = q; return cbMore33(cbNat33(q).nm + ' 직원 비자 언제까지'); }
  if ((m = q.match(/(5축|MCT|CNC|선반|밴드쏘|세척기|측정기)/i)) && /고장\s*(난|나|났)/.test(q) && /지금|있|중에/.test(q) && !/어떡|어떻게|신고|[0-9]\s*호/.test(q)) {
    if (!cbCan('equip')) return null; var op = L('eqfail').filter(function (f) { return f.status !== 'done' && f.kind !== 'pm' && String((byId('equip', f.eq) || {}).name || '').toUpperCase().indexOf(m[1].toUpperCase()) >= 0; });
    return { h: op.length ? '<b>' + esc(m[1]) + ' 중 수리 안 끝난 고장 ' + op.length + '건</b>' + cbList(op, function (f) { return esc((byId('equip', f.eq) || {}).name + ' — ' + (f.symptom || '')) + ' · ' + String(f.at).slice(5, 10); }) : '지금 ' + esc(m[1]) + ' 설비에 수리 안 끝난 고장은 없습니다.' };
  }
  if (/^(반|작업반)별\s*(밀린|남은)\s*(일|작업)/.test(q)) return cbAnswer38('사람 더 뽑아야 하나');
  if (/멈춘\s*이유|왜\s*(자꾸\s*)?멈|기다린\s*이유/.test(q) && !/호기/.test(q)) {
    if (!roleIn('adm ceo fm lead')) return { h: '멈춘 이유 통계는 반장·공장장이 봅니다.' }; var R1 = cbRange(q), Y = {}, ty = 0; L('prod').forEach(function (x) { if (x.date < R1.from || x.date > R1.to || !(+x.delay)) return; var k = x.delayWhy || '이유 안 적음'; Y[k] = (Y[k] || 0) + +x.delay; ty += +x.delay; }); var yk = Object.keys(Y).sort(function (a, b) { return Y[b] - Y[a]; }), un = L('prod').some(function (x) { return +x.delay > 12; }) ? '분' : '시간';
    return { h: yk.length ? '<b>' + R1.lb + ' 작업이 멈춘 이유</b>' + cbList(yk.slice(0, 7), function (k) { return esc(k) + ' — <b>' + num(Math.round(Y[k] * 10) / 10) + un + '</b> (' + Math.round(Y[k] / ty * 100) + '%)'; }) + '<div class="sub">작업일보의 「멈춘 시간·이유」 기준</div>' : R1.lb + ' 작업일보에 적힌 멈춘 시간이 없습니다.<div class="sub">작업일보에 멈춘 시간과 이유를 적으면 여기서 큰 것부터 보입니다.</div>' };
  }
  if (/입사일?.{0,4}(오래|빠른|먼저)|오래\s*(다닌|일한)|근속\s*(긴|순)/.test(q)) { if (!cbCan('staff')) return cbNo('staff'); var os = activeStaff().filter(function (s) { return s.hire; }).sort(function (a, b) { return a.hire < b.hire ? -1 : 1; }); return { h: '<b>오래 다닌 순</b>' + cbList(os.slice(0, 8), function (s) { return esc(s.name) + ' — ' + s.hire + ' (' + Math.floor(dayDiff(s.hire, t) / 365.25) + '년)'; }, Math.max(0, os.length - 8)) }; }
  if ((m = q.match(/^(출근|퇴근)\s*(처리|기록|체크|찍)/)) && q.length < 16 && !/누락|안\s*|몇|누구|방법|어떻게/.test(q)) return cbAnswer38(m[1]);
  if (/요청/.test(q) && /[0-9]+\s*(개|장|본|켤레|박스|세트)/.test(q) && !/발주|결재/.test(q)) return cbCan('matreq') ? { h: '자재 요청은 화면에서 품목과 수량을 골라 올립니다. 자재 담당이 보고 내줍니다.' + cbLink('matreq') } : { h: '자재 요청은 현장 작업자가 휴대폰에서 올립니다. ' + (cbCan('buy') ? '사무실에서는 바로 발주할 수 있습니다. 예) 「RM-0113 5개 발주」' + cbLink('buy') : '급하면 반장에게 말하세요.') };
  if (/(승인|결재)\s*(해|처리|올려)|다\s*승인/.test(q) && /승인|결재\s*(해|처리)/.test(q) && !/대기|방법|어떻게|누가|언제|신청/.test(q)) return cbCan('appr') ? { h: '승인은 제가 대신 하지 않습니다. 문서를 보고 직접 눌러 주세요.' + cbLink('appr') + cbSug(['결재 대기']) } : null;
  if (/작업\s*일보\s*(다\s*)?(확인|승인)\s*(처리|해|하)/.test(q)) return roleIn('adm ceo fm lead') ? { h: '작업일보 확인은 반장이 수량을 보고 직접 누릅니다. 확인 전 것은 「확인 안 됨」으로 표시됩니다.' + cbLink('prod') } : null;
  // 고장 신고: 설비 이름이 하나로 정해지고 「고장·멈춤 … 신고」면 바로 확인 단계로
  if (/신고/.test(q) && /고장|멈|안\s*(돌|움직)|소리|알람|누유|진동/.test(q) && !cbWoIn(q).length && !/방법|어떻게|목록|몇|언제|이력/.test(q)) {
    var e38 = cbEqs33(q); if (e38.length === 1 && (cbCan('equip') || cbCan('eqfail'))) { var e1 = e38[0], sy = q.replace(e1.name, '').replace(/고장\s*신고\s*$|신고.*$/, '').replace(/\s+/g, ' ').trim() || '고장', sp = /멈|안\s*(돌|움직)|고장\s*(났|나)/.test(q); return cbPend('eqfail', { e: e1.id, sym: sy, stop: sp }, '<b>설비 고장 신고</b>' + cbList([esc(e1.name), '증상: ' + esc(sy), sp ? '<b style="color:#B42318">설비 멈춤</b>' : '돌아가는 중'], function (x) { return x; }) + '<div class="sub">신고하면 설비관리 화면에 「접수」로 올라가고 반장·공장장이 봅니다.</div>'); }
  }
  if ((m = cbWoIn(q)[0]) && /양품\s*[0-9]+\s*개/.test(q) && !/시간|몇|얼마/.test(q) && !/지난|이번|어제/.test(q)) return { h: '몇 시간 일했는지도 같이 말해 주세요. 예) 「' + esc(q) + ' 3시간」' };
  if (/(휴가|연차|쉬는).{0,4}(누구|누가|사람)/.test(q) && (m = q.match(/내일|모레|([0-9]+)\s*월\s*([0-9]+)\s*일/))) return cbAnswer38(m[0] + ' 휴가자');
  if (/(내일|모레|[0-9]+\s*월\s*[0-9]+\s*일|다음\s*주\s*[월화수목금]요일).{0,6}(쉬고\s*싶|쉴래|쉴게|쉬려고|쉬어야|못\s*나와요|못\s*나올)/.test(q) && (m = q.match(/내일|모레|[0-9]+\s*월\s*[0-9]+\s*일|다음\s*주\s*[월화수목금]요일/))) return cbAnswer38(m[0] + ' 연차 신청');
  if (/눈에\s*(칩|쇳|뭐|기름|절삭유|들어)/.test(q) && !/[?？]|방법/.test(q)) return { h: '<b>비비지 마세요.</b>' + L1(['기계를 멈추고 반장에게 바로 알리기', '칩·쇳가루가 박힌 것 같으면 빼려 하지 말고 눈을 가린 채 안과·응급실로', '절삭유·세척제가 들어갔으면 흐르는 물로 15분 넘게 씻고 병원', '심하면 <b>119</b>. 작은 일도 사고 기록에 남기기 (산재 처리에 필요)']) + '<div class="sub">일반 응급 안내입니다. 의사·119의 말이 먼저입니다.</div>' };
  if (/(손|발|팔|다리|머리|허리|얼굴|손가락|무릎|어깨)[가-힣]{0,2}\s.{0,14}(떨어졌|맞았|찧|눌렸|찢어|찍혔|긁혔|끼었|꼈)/.test(q) && !/[?？]/.test(q)) return cbAnswer38('다쳤어요');
  // 이어 묻기
  if (p) {
    if ((m = sh.match(/^(오늘|어제|이번\s*주|지난\s*주|저번\s*주|이번\s*달|지난\s*달|저번\s*달|다음\s*주|다음\s*달|올해|[0-9]{1,2}월)(은|는|엔)?$/)) && /입고|출고|주문|납기\s|납기$|오래\s*걸/.test(p) && !cbWoIn(p).length) { var b = p.replace(/오늘|어제|이번\s*주|지난\s*주|저번\s*주|이번\s*달|지난\s*달|저번\s*달|다음\s*주|다음\s*달|올해|[0-9]{1,2}월/g, '').replace(/\s+/g, ' ').trim(); var r1 = cbRun38(m[1].replace(/\s/g, '').replace(/^(이번|지난|저번|다음)/, '$1 ') + ' ' + b); return r1; }
    if ((m = sh.match(/^(입고|출고)(는|은)?$/)) && /입고|출고/.test(p)) return cbRun38(p.replace(/입고|출고/, m[1]));
    var w0 = cbWoIn(p)[0], i0 = w0 ? L('item').find(function (i) { return i.code === w0.code; }) : cbItem23(p);
    if (w0 && /^그\s*(고객|거래처|업체|회사)/.test(sh) && /주문|수주|매출/.test(sh)) return cbRun38(String(custName(w0.cust)).replace(/\(.*?\)/g, '') + (/매출/.test(sh) ? ' 매출' : ' 주문'));
    if (i0 && !cbWoIn(sh).length && !cbItem23(sh) && sh.length < 16) {
      if (/^원가|얼마\s*(들|남)|이익/.test(sh)) return cbRun38(i0.code + ' 원가');
      if ((m = sh.match(/([0-9][0-9,]*)\s*개.{0,6}(만들|하면|하려면)/))) return cbRun38(i0.code + ' ' + m[1] + '개 만들면 며칠');
    }
    if (w0 && /^누가\s*(하|해|맡)/.test(sh)) return cbRun38(w0.no + ' 누가 하고 있어');
  }
  return null;
}
var cbAnswer38 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null, c = q;
  // 되묻는 중이라도 작업지시·호기를 말하며 새로 시키면 그쪽이 먼저
  if (CB.slot && /(양품|불량)\s*[0-9]|[0-9]+\s*개\s*중|고장\s*(났|신고)|발주/.test(q)) { try { if (cbWoIn(cbName38(q)).length || /호기|발주/.test(q)) CB.slot = null; } catch (e) { } }
  if (/[가-힣]/.test(q) && !CB.slot && !/[:：]/.test(q)) { try { var q9 = cbDo38(q); c = q9 !== q && /^공지:/.test(q9) ? q9 : cbDo38(cbName38(cbClean38(q9))) || q; } catch (e) { c = q; } if (c.length < 2) c = q; }
  if (!CB.slot) { try { r = cbMore38(c); } catch (e) { r = null; } }
  if (r) { CB.prevQ = c; CB.lastQ = c; CB.wantAgent = false; CB.t22 = null; if (CB33.q.indexOf(c) < 0 && c.length > 7) CB33.q = c; CB33.h = r.h; return r; }
  r = cbAnswer38(c);
  if (c !== q && cbMiss26(r)) { var r2 = cbAnswer38(q0); if (!cbMiss26(r2)) r = r2; }
  // 예상으로 늦을 것이 있는데 「없습니다」라고 하지 않게
  if (r && /납기가 위험한 작업지시가 없습니다/.test(r.h)) { try { var lt = cbLate38(); if (lt.length && cbCan('work')) r = cbMore38('늦을 것 같은 작업') || r; } catch (e) { } }
  return r;
};
