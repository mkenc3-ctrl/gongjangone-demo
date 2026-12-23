// 팩토리ONE © 2026 이상호 — 젬마봇 31단계 (chat30.js 다음에 읽음)
// 묶어 보기(품번·설비·유형·요일·반·사람·주·달별 불량·생산), 두 사람 비교, 작업지시 다음 공정·소재·로트, 로트 추적, 출하 건수·수주 금액
// 계산(사칙·%·부가세·연봉·시급·연차·퇴직금), 명절·공휴일, 안전검사 대상·작업환경측정·인증·CCTV·지원금
'use strict';
function cbDow31(d) { return '일월화수목금토'.charAt(pd(d).getDay()); }
function cbNum31(s) { var m = String(s).replace(/,/g, '').match(/([0-9.]+)\s*(억|천만|백만|만|천)?/); return m ? parseFloat(m[1]) * ({ '억': 1e8, '천만': 1e7, '백만': 1e6, '만': 1e4, '천': 1e3 }[m[2]] || 1) : 0; }
function cbCalc31(x) {   // 사칙 계산 (eval 안 씀)
  var t = x.match(/[0-9.]+|[-+*/()]/g), i = 0; if (!t) return NaN;
  function f() { var c = t[i++]; if (c === '(') { var v = e(); i++; return v; } if (c === '-') return -f(); return parseFloat(c); }
  function m() { var v = f(); while (t[i] === '*' || t[i] === '/') { var o = t[i++], w = f(); v = o === '*' ? v * w : v / w; } return v; }
  function e() { var v = m(); while (t[i] === '+' || t[i] === '-') { var o = t[i++], w = m(); v = o === '+' ? v + w : v - w; } return v; }
  var r = e(); return i >= t.length ? r : NaN;
}
function cbMore31(q) {
  var t = today(), id = function (x) { return x; }, fore = roleIn('adm ceo fm lead'), m, won = function (v) { return num(Math.round(v)) + '원'; };
  // 날짜·전화번호 모양은 뺄셈이 아님
  if (/^20[0-9]{2}-[0-9]{1,2}-[0-9]{1,2}\s*[?？]?$/.test(q)) { var dq = ymd(pd(q.replace(/\s*[?？]/, ''))), df = dayDiff(t, dq); return { h: '<b>' + dq + ' (' + cbDow31(dq) + ')</b> · ' + (df ? Math.abs(df) + '일 ' + (df > 0 ? '뒤' : '전') : '오늘') + ' · ' + (isHol(dq) ? '쉬는 날' : '근무일') }; }
  if (/^0[0-9]{1,2}-[0-9]{3,4}-[0-9]{4}$/.test(q)) return { h: '전화번호로는 찾지 않습니다. 이름이나 거래처 이름으로 물어봐 주세요.' };
  // 계산
  var ex = q.replace(/계산기?|해\s*줘|얼마(야|지)?|은|는|=|[?？]/g, '').replace(/[x×X]|곱하기/g, '*').replace(/÷|나누기/g, '/').replace(/더하기/g, '+').replace(/빼기/g, '-').replace(/,|\s/g, '');
  if (/^[-0-9.+*/()]+$/.test(ex) && /[0-9)][-+*/][(0-9]/.test(ex) && !/^[0-9]{2,4}(-[0-9]{1,4})+$/.test(ex)) { var v = cbCalc31(ex); if (isFinite(v)) return { h: esc(ex.replace(/\*/g, ' × ').replace(/\//g, ' ÷ ')) + ' = <b>' + (Math.round(v * 10000) / 10000).toLocaleString('ko-KR') + '</b>' }; }
  if ((m = q.match(/([0-9][0-9,.]*\s*(?:억|천만|백만|만|천)?)\s*원?\s*의\s*([0-9.]+)\s*(%|퍼센트|프로)/))) { var b0 = cbNum31(m[1]); return { h: won(b0) + '의 ' + m[2] + '% = <b>' + won(b0 * +m[2] / 100) + '</b>' }; }
  if (/부가세|부가가치세|VAT/i.test(q) && (m = q.match(/([0-9][0-9,.]*\s*(?:억|천만|백만|만|천)?)/)) && cbNum31(m[1]) >= 1000) { var p = cbNum31(m[1]); return { h: cbList(['<b>' + won(p) + '</b>이 부가세 <b>뺀</b> 값이면: 부가세 ' + won(p * 0.1) + ' · 합계 <b>' + won(p * 1.1) + '</b>', '<b>' + won(p) + '</b>이 부가세 <b>넣은</b> 값이면: 공급가 <b>' + won(p / 1.1) + '</b> · 부가세 ' + won(p - p / 1.1)], id) }; }
  if ((m = q.match(/시급\s*([0-9][0-9,]*\s*(?:만|천)?)\s*원?/)) && /(잔업|연장|야근|야간|휴일|특근)/.test(q) && /([0-9.]+)\s*시간/.test(q)) {
    var w = cbNum31(m[1]), h = +q.match(/([0-9.]+)\s*시간/)[1], hol = /휴일|특근/.test(q), ng = /야간/.test(q) && !/연장|잔업/.test(q), pay = hol ? w * (Math.min(h, 8) * 1.5 + Math.max(0, h - 8) * 2) : ng ? w * h * 0.5 : w * h * 1.5;
    return { h: '시급 ' + won(w) + ' · ' + (hol ? '휴일' : ng ? '야간' : '연장') + ' ' + h + '시간 → <b>' + won(pay) + '</b><div class="sub">' + (hol ? '8시간까지 1.5배, 넘으면 2배' : ng ? '야간은 원래 받는 시급에 0.5배를 더하는 금액만 적었습니다' : '1.5배. 밤 10시~아침 6시에 걸리면 0.5배가 더 붙습니다') + ' · 근로기준법 제56조 · 참고용</div>' };
  }
  if ((m = q.match(/연봉\s*([0-9][0-9,.]*\s*(?:억|천만|백만|만|천)?)/)) && /월|얼마|실/.test(q)) { var y = cbNum31(m[1]); if (y < 100000) y *= 10000; return { h: '연봉 ' + cbMoney(y) + ' ÷ 12 = 한 달 <b>' + won(y / 12) + '</b> <span class="sub">(세금·보험 떼기 전)</span><div class="sub">퇴직금이 연봉에 들어 있다고 정하는 것은 효력이 없으니 따로 계산하세요. 통상시급은 연장이 안 들어 있다면 월급 ÷ 209시간입니다. 참고용</div>' }; }
  if (/(근속|입사|일한\s*지|다닌\s*지)?\s*([0-9]{1,2})\s*년/.test(q) && /연차/.test(q) && !cbWoIn(q).length && !/[0-9]{4}\s*년/.test(q)) { var yr = +q.match(/([0-9]{1,2})\s*년/)[1]; return { h: yr < 1 ? '1년이 안 되면 한 달 개근마다 1일씩, 최대 11일입니다.' : '근속 <b>' + yr + '년</b>이면 연차 <b>' + Math.min(25, 15 + Math.floor((yr - 1) / 2)) + '일</b>입니다.<div class="sub">1년에 80% 넘게 나온 경우 15일, 3년째부터 2년마다 1일씩 늘고 25일까지 (근로기준법 제60조) · 5인 이상 · 참고용</div>' }; }
  if (/퇴직금/.test(q) && /얼마|계산/.test(q) && (m = q.match(/([0-9]{1,2})\s*년/))) { var yy = +m[1], mw = q.match(/(월급|월)\s*([0-9][0-9,.]*\s*(?:만|백만)?)/), mp = mw ? cbNum31(mw[2]) : 0; if (mp && mp < 10000) mp *= 10000; return { h: yy < 1 ? '1년이 안 되면 퇴직금이 없습니다.' : '<b>' + yy + '년</b> 일하면 대략 <b>월급 ' + yy + '달치</b>입니다.' + (mp ? ' 월 ' + won(mp) + '이면 약 <b>' + cbMoney(mp * yy) + '</b>' : ' 「월급 300만 ' + yy + '년 퇴직금 얼마」처럼 물으면 금액도 어림합니다.') + '<div class="sub">정확히는 그만두기 전 3달 평균임금(연장 수당·상여·연차수당 포함) 30일분 × 근속 기간 (근로자퇴직급여 보장법 제8조) · 참고용</div>' }; }
  if (/(4대|사대|국민|건강|고용|산재|장기\s*요양)\s*(보험|연금|요양)?/.test(q) && /(몇\s*(프로|퍼센트|%)|요율|비율)/.test(q)) { var c = payCfg(); return { h: '<b>근로자가 내는 몫 (회사 설정값)</b>' + cbList(['국민연금 ' + c.np + '%', '건강보험 ' + c.hi + '%', '장기요양 건강보험료의 ' + c.ltc + '%', '고용보험 ' + c.ei + '%', '산재보험은 회사가 다 냄 (업종마다 다름)'], id) + '<div class="sub">국민연금·건강보험은 회사도 같은 금액을 냅니다. 해마다 바뀌니 고시를 확인하세요. 참고용</div>' }; }
  // 명절·공휴일
  if ((m = q.match(/설날|구정|추석|크리스마스|성탄절|신정|어린이날|현충일|광복절|개천절|한글날|삼일절|3\.1절|석가탄신일|부처님/)) && /언제|쉬|며칠|휴무|일해/.test(q)) {
    var F = { '크리스마스': '12-25', '성탄절': '12-25', '신정': '01-01', '어린이날': '05-05', '현충일': '06-06', '광복절': '08-15', '개천절': '10-03', '한글날': '10-09', '삼일절': '03-01', '3.1절': '03-01' }[m[0]];
    if (F) { var d = t.slice(0, 4) + '-' + F; if (d < t) d = (+t.slice(0, 4) + 1) + '-' + F; return { h: m[0] + ': <b>' + d + ' (' + cbDow31(d) + ')</b> · ' + dayDiff(t, d) + '일 남음 · ' + (isHol(d) ? '회사 <b>쉬는 날</b>로 들어 있습니다.' : '회사 휴일로 <b>들어 있지 않습니다</b>. 설정 → 휴일에서 확인하세요.') }; }
    return { h: esc(m[0]) + '은 음력이라 해마다 날짜가 바뀝니다. 회사 휴일 목록에 넣은 날짜를 보세요.' + cbList((S.cfg.holidays || []).filter(function (x) { return x >= t; }).slice(0, 12), function (x) { return x + ' (' + cbDow31(x) + ')'; }) + '<div class="sub">목록에 없으면 설정 → 휴일에서 내년 공휴일을 넣어야 급여·근태가 맞게 계산됩니다.</div>' };
  }
  // 두 사람 비교
  var two = activeStaff().filter(function (s) { return s.name && s.name.length >= 2 && q.indexOf(s.name) >= 0; });
  if (two.length === 2 && /누가|더|비교|차이/.test(q)) {
    if (!cbCan('attsum')) return cbNo('attsum'); var r2 = cbRange(q);
    var o2 = two.map(function (s) { var a = attSum(attRange(s.id, r2.from, r2.to > t ? t : r2.to)), g = 0, b = 0; L('prod').forEach(function (p) { if (p.staff === s.id && p.date >= r2.from && p.date <= r2.to) { g += +p.good || 0; b += +p.bad || 0; } }); return { s: s, a: a, g: g, b: b }; });
    return { h: '<b>' + r2.lb + ' 비교</b>' + cbList(o2, function (x) { return '<b>' + esc(x.s.name) + '</b> 출근 ' + x.a.days + '일 · ' + Math.round(x.a.work / 6) / 10 + '시간 (연장 ' + Math.round(x.a.ot / 6) / 10 + ') · 양품 ' + num(x.g) + ' · 불량 ' + num(x.b); }) + '<div class="sub">맡은 일이 다르면 수량으로 견줄 수 없습니다.</div>' };
  }
  // 묶어 보기
  m = q.match(/(품번|제품|설비|기계|유형|요일|사람|직원|작업자|작업반|반|공정|주|월|달|날짜|일)\s*별/) || (/불량.*(유형|종류)/.test(q) ? [0, '유형'] : null);
  if (m && /불량|생산|실적|양품|수량/.test(q) && !/매출/.test(q)) {
    var k = m[1].replace('제품', '품번').replace('기계', '설비').replace(/직원|작업자/, '사람').replace('작업반', '반').replace('달', '월').replace('날짜', '일');
    if (k === '반' && !fore) return { h: '작업반별 숫자는 반장·공장장이 봅니다.' };
    if (k === '사람' && !fore) return { h: '사람별 숫자는 반장·공장장이 봅니다.' };
    if (k === '반' && /불량/.test(q)) return null;
    if (!cbCan('prod')) return cbNo('prod');
    var rg = /주|월/.test(k) && !/이번|지난|올해|작년|최근|[0-9]/.test(q) ? { from: addDays(t, k === '주' ? -42 : -180), to: t, lb: k === '주' ? '최근 6주' : '최근 6개월' } : cbRange(q), A = {}, bad = /불량/.test(q);
    L('prod').forEach(function (p) { if (p.date < rg.from || p.date > rg.to) return; if (k === '유형' && !+p.bad) return; var w = byId('wo', p.wo) || {}, key = k === '품번' ? (w.code || '-') + ' ' + (w.name || '') : k === '설비' ? p.eq || '-' : k === '유형' ? p.badType || '유형 없음' : k === '요일' ? cbDow31(p.date) + '요일' : k === '사람' ? (staffOf(p.staff) || {}).name || '-' : k === '반' ? lineName(p.ln) : k === '공정' ? p.stepName || '-' : k === '주' ? monday(p.date).slice(5) + ' 주' : k === '월' ? p.date.slice(0, 7) : p.date.slice(5); var a = A[key] = A[key] || [0, 0, 0]; a[0] += +p.good || 0; a[1] += +p.bad || 0; a[2] += +p.hrs || 0; });
    var tm = /주|월|^일$/.test(k), ks = Object.keys(A).sort(function (x, y) { return tm ? (x < y ? -1 : 1) : k === '유형' ? A[y][1] - A[x][1] : bad ? A[y][1] / (A[y][0] + A[y][1] || 1) - A[x][1] / (A[x][0] + A[x][1] || 1) : A[y][0] - A[x][0]; });
    return { h: '<b>' + rg.lb + ' ' + k + '별 ' + (bad ? '불량' : '생산') + '</b>' + (ks.length ? cbList(ks.slice(0, 12), function (x) { var a = A[x]; return esc(x) + ' — ' + (k === '유형' ? '<b>' + num(a[1]) + '개</b>' : bad ? '<b>' + Math.round(a[1] / (a[0] + a[1] || 1) * 1000) / 10 + '%</b> (불량 ' + num(a[1]) + ' / 양품 ' + num(a[0]) + ')' : '<b>' + num(a[0]) + '개</b> · ' + num(Math.round(a[2])) + '시간'); }, Math.max(0, ks.length - 12)) : '<div>작업일보 기록이 없습니다.</div>') + '<div class="sub">작업일보 기준 · 공정마다 적은 수량이라 완제품 수와 다릅니다.' + (bad && k !== '유형' ? ' 수량이 적은 줄은 불량률이 크게 나올 수 있습니다.' : '') + '</div>' + cbLink('prod') };
  }
  // 로트 추적
  m = q.toUpperCase().match(/\b(LT[0-9]{6}-?[A-Z0-9]*|HT[0-9]{4,})\b/);
  if (m) {
    if (!cbCan('stock')) return cbNo('stock');
    var lot = m[1], io = L('stockio').filter(function (x) { return String(x.lot || '').toUpperCase() === lot; }), ws = L('wo').filter(function (w) { return String(w.lot || '').toUpperCase() === lot || String(w.matLot || '').toUpperCase() === lot; }), sh = L('ship').filter(function (s) { return (s.lines || []).some(function (l) { return String(l.lot || '').toUpperCase() === lot; }); });
    if (!io.length && !ws.length && !sh.length) return { h: '로트 ' + esc(lot) + '을(를) 찾지 못했습니다.' + cbLink('stock', '자재·재고') };
    var i0 = io[0] && byId('item', io[0].item), ct = io.find(function (x) { return x.cert; });
    return { h: '<b>로트 ' + esc(lot) + '</b>' + cbList([i0 ? '품목: ' + esc(i0.code + ' ' + i0.name + ' ' + (i0.spec || '')) : '', ct ? '증명: ' + esc(ct.cert) : '', ws.length ? '작업지시: ' + ws.map(function (w) { return esc(w.no + ' ' + w.name) + (String(w.matLot || '').toUpperCase() === lot ? ' (소재로 씀)' : ''); }).join(', ') : '', sh.length && cbCan('sales') ? '출하: ' + sh.map(function (s) { return s.date + ' ' + esc(custName(s.cust)); }).join(', ') : ''].filter(Boolean), id) + (io.length ? '<div class="sub">들어오고 나간 기록 ' + io.length + '건 · 자세한 것은 자재·재고의 「로트 추적」 탭</div>' : '') + cbLink('stock') };
  }
  // 작업지시 하나의 공정·소재·로트
  var wo = cbWoIn(q)[0];
  if (wo && /다음\s*공정|무슨\s*공정|남은\s*공정|공정\s*(순서|뭐)|소재|재질|로트|수량|몇\s*개/.test(q) && !/(해\s*줘|해\s*주세요|해\s*줄래|할게|하자|넣어\s*줘?|올려\s*줘?|했어|끝났어|마쳤어|완료)\s*[.!]?$/.test(q)) {   // 「…소재 절단 공정 완료해줘」 같은 시키는 말은 조회로 가로채지 않음
    if (!cbCan('work')) return cbNo('work');
    if (/공정/.test(q)) { var rest = (wo.steps || []).filter(function (s) { return !s.done; }); return { h: '<b>' + esc(wo.no + ' ' + wo.name) + '</b> ' + (rest.length ? '지금 「' + esc(rest[0].name) + '」' + (rest[1] ? ' → 다음 <b>「' + esc(rest[1].name) + '」</b> (' + esc(rest[1].ln === 'OUT' ? '외주 ' + custName(rest[1].vendor) : lineName(rest[1].ln)) + ')' : '') + '<div class="sub">남은 순서: ' + rest.map(function (s) { return esc(s.name); }).join(' → ') + '</div>' : '모든 공정이 끝났습니다.') + cbLink('work/' + wo.id, wo.no) }; }
    return { h: '<b>' + esc(wo.no + ' ' + wo.name) + '</b>' + cbList(['수량 ' + num(wo.qty) + esc(wo.unit || '개'), '소재 ' + esc(wo.mat || '-') + (wo.matLot ? ' · 소재 로트 ' + esc(wo.matLot) : ' · 소재 로트 기록 없음') + (wo.matIssued ? ' · 내준 날 ' + wo.matIssued : ''), '제품 로트 ' + esc(wo.lot || '-')], id) + cbLink('work/' + wo.id, wo.no) };
  }
  // 출하·수주
  var it = cbItem23(q);
  if (/출하/.test(q) && (it || /몇\s*건|건수/.test(q)) && !/안\s*한|준비|대기|재고/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales');
    var rs = it && !CB_PER26.test(q) ? { from: addDays(t, -365), to: t, lb: '최근 1년' } : cbRange(q), xs = L('ship').filter(function (s) { return s.status === 'done' && s.date >= rs.from && s.date <= rs.to && (!it || (s.lines || []).some(function (l) { return l.item === it.id; })); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return { h: '<b>' + (it ? esc(it.code) + ' ' : '') + rs.lb + ' 출하 ' + xs.length + '건</b>' + (xs.length ? cbList(xs.slice(0, cbN()), function (s) { return s.date + ' ' + esc(custName(s.cust)) + (it ? ' · ' + num((s.lines || []).reduce(function (a, l) { return a + (l.item === it.id ? +l.qty || 0 : 0); }, 0)) + '개' : ' · ' + cbMoney(shipAmt(s).sup)); }, Math.max(0, xs.length - cbN())) : '') + cbLink('sales/ship') };
  }
  if (it && it.kind === '제품' && /언제/.test(q) && /만든|만들|생산/.test(q)) { if (!cbCan('work')) return cbNo('work'); var wd = L('wo').filter(function (w) { return w.code === it.code; }).sort(function (a, b) { return (a.start || a.due) < (b.start || b.due) ? 1 : -1; }); return { h: '<b>' + esc(it.code + ' ' + it.name) + '</b> ' + (wd.length ? '가장 최근 작업지시 <b>' + esc(wd[0].no) + '</b> · 시작 ' + (wd[0].start || '-') + ' · ' + (wd[0].status === 'done' ? '완료' : '진행 ' + woPct(wd[0]) + '%') : '작업지시 기록이 없습니다.') }; }
  if (/(출하|납품)\s*(안|못)\s*(한|끝난|된)\s*(수주|거|것)|남은\s*수주/.test(q)) return cbAnswer31('수주 잔량');
  if (/수주\s*(총액|금액|얼마|합계|실적)|(얼마|몇\s*건).*수주/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales'); var rr = cbRange(q), so = L('sorder').filter(function (o) { return o.date >= rr.from && o.date <= rr.to; }), am = 0, bc = {}; so.forEach(function (o) { (o.lines || []).forEach(function (l) { var v = (+l.qty || 0) * (+l.price || 0); am += v; bc[o.cust] = (bc[o.cust] || 0) + v; }); });
    return { h: '<b>' + rr.lb + ' 받은 수주 ' + so.length + '건 · ' + cbMoney(am) + '</b>' + cbList(Object.keys(bc).sort(function (a, b) { return bc[b] - bc[a]; }), function (k2) { return esc(custName(k2)) + ' ' + cbMoney(bc[k2]); }) + '<div class="sub">수주 받은 날 기준 · 공급가</div>' + cbLink('sales') };
  }
  // 안전검사·측정·인증 등
  if (/(크레인|호이스트|리프트|압력\s*용기|프레스|전단기|국소\s*배기|산업용?\s*로봇|컨베이어|에어\s*탱크|안전\s*검사)/.test(q) && /검사|점검|언제|기한|^.{2,6}$/.test(q)) return { h: '<b>안전검사 받아야 하는 기계</b>' + cbList(['크레인·리프트·압력용기·프레스·전단기·국소배기장치·컨베이어·산업용 로봇 등 (크기·용량 기준 있음)', '보통 설치하고 3년 안에 첫 검사, 그 뒤 2년마다 (압력용기 중 공정안전보고서를 낸 곳은 4년)', '합격 표시를 기계에 붙이고, 검사 안 받은 것은 쓰지 않기', '날짜는 설비관리의 예방정비 주기(730일)로 넣어 두면 때가 되면 알려 줌'], id) + '<div class="sub">산업안전보건법 제93조, 시행규칙 제126조 · 참고용 — 대상인지는 안전보건공단에 확인하세요.</div>' + (cbCan('equip') ? cbLink('equip') : '') };
  if (/지게차/.test(q) && !/자격|면허/.test(q)) return { h: '<b>지게차 쓰기 전 점검</b>' + cbList(['브레이크·핸들, 포크·체인, 유압 새는 곳, 바퀴', '전조등·후미등·경보음, 후방 감지, 안전벨트', '정해진 무게 넘기지 않기, 사람 태우지 않기, 다니는 길 나누기', '자격이나 교육 이수를 확인한 사람만'], id) + '<div class="sub">산업안전보건기준에 관한 규칙 · 참고용</div>' };
  if (/작업\s*환경\s*측정|소음|분진|오일\s*미스트/.test(q)) return { h: '<b>작업환경측정</b>' + cbList(['소음·금속 먼지·절삭유 같은 유해인자가 있는 작업장은 6개월에 1번 이상 (결과에 따라 주기가 바뀜)', '지정 측정기관에 맡기고, 결과를 직원에게 알리기', '소음 85dB 이상이면 귀마개와 청력 검사', '결과표는 「기존 자료 올리기」에 보관'], id) + '<div class="sub">산업안전보건법 제125조 · 참고용</div>' };
  if (/(ISO|AS\s*9100|KDMP|국방\s*품질|인증서?|화재\s*보험|보험)\s*.{0,6}(만료|기한|갱신|언제|끝)|^(ISO\s*[0-9]*|AS\s*9100|KDMP)\s*\??$/i.test(q) && !/4대/.test(q)) return { h: '인증·보험의 만료일을 따로 넣는 칸은 없습니다. 인증서·증권은 <b>「기존 자료 올리기」</b>에 보관하고, 만료 두세 달 전 날짜를 <b>지시(기한 있는 할 일)</b>로 넣어 두면 잊지 않습니다.<div class="sub">AS9100·KDMP 같은 품질 인증 심사 준비는 「원청 감사 준비」에서 같은 목록으로 볼 수 있습니다.</div>' + cbSug(['원청 감사 준비', '측정구 교정 지난 거']) };
  if (/CCTV|씨씨티비|감시\s*카메라/i.test(q)) return { h: '<b>CCTV</b>' + cbList(['찍는 목적·장소·시간·책임자를 적은 안내판 붙이기', '탈의실·화장실·휴게실은 안 됨, 소리 녹음도 안 됨', '안전·보안 목적으로 달아 놓고 근무 태도를 살피는 데 쓰지 않기', '영상을 보거나 내준 기록 남기기'], id) + '<div class="sub">개인정보 보호법 제25조 · 참고용. 이 프로그램은 CCTV와 연결돼 있지 않습니다.</div>' };
  if (/기술\s*유출|자료\s*유출|해킹|도면.*(샜|유출|잃어|분실)/.test(q)) return { h: '<b>자료가 샜거나 잃어버린 것 같으면</b>' + cbList(['바로 보안 담당자·대표에게 알리기 — 혼자 찾다가 늦추지 않기', 'PC·USB를 끄거나 지우지 말고 그대로 두기 (인터넷 선만 뽑기)', '무엇이 언제 없어졌는지 적고, 반출입·접속 기록 확인', '방산 자료면 고객사(체계업체)와 관계 기관에 정해진 절차로 알리기', '기술 유출 신고: 국가정보원 111'], id) + '<div class="sub">참고용</div>' + (cbCan('secrep') ? cbLink('secrep') : '') };
  if (/지원\s*(금|사업)|정부\s*지원|보조금|바우처/.test(q) && !/고용\s*유지/.test(q)) return { h: '<b>지원사업 찾는 곳</b>' + cbList(['기업마당(bizinfo.go.kr) — 중앙·지자체 사업을 한곳에서', '스마트공장 — 중소벤처기업부·지역 테크노파크 공고 (보통 연초에 많음)', '안전 설비 — 안전보건공단 「클린사업장」', '고용 — 고용24·고용센터'], id) + '<div class="sub">이 프로그램은 인터넷과 연결하지 않아 지금 모집 중인 사업은 알려 드리지 못합니다. 신청 때 쓸 매출·고용 숫자는 여기서 뽑을 수 있습니다.</div>' + cbSug(['올해 매출', '직원 몇 명']) };
  return null;
}
var cbAnswer31 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  if (!CB.slot) { try { r = cbMore31(q); } catch (e) { r = null; } }
  if (!r) return cbAnswer31(q0);
  CB.prevQ = q; CB.lastQ = q; CB.wantAgent = false; CB.t22 = null; var sb = null; try { sb = cbSubj26(q); } catch (e) { } CB.s26 = { q: q, k: sb ? sb.k : '', nm: sb ? sb.nm : '' };
  return r;
};
