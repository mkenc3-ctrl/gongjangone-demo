// 팩토리ONE © 2026 이상호 — 체험용 예시 자료
// 기준: 창원 「승산정밀」 공개 정보 — 창원시 성산구, 우주·항공기 부품, 난삭재·초정밀·동시 다축(5축) 가공
// 공개 정보 말고는 모두 지어 낸 값입니다: 직원 40명(외국인 15명)·이름·전화·품번·품명·거래처·실적·자재 500개·금액.
// 실제 방산 품목명·도면·고객사 이름은 넣지 않습니다. 날짜는 오늘 기준으로 만들어 언제 열어도 최근 자료처럼 보입니다.
'use strict';
function defaultCfg() {
  var c = {
    work: { start: '08:30', end: '17:30', breaks: [['12:00', '13:00']], day: 480, week: 2400, nightFrom: '22:00', nightTo: '06:00', rOt: 50, rNight: 50, rHol: 50, rHol8: 100, round: 1, fromStart: true, otWeek: 720 },
    leaveTypes: ['연차', '반차(오전)', '반차(오후)', '병가', '경조사', '결근', '기타'],
    piMinutes: 10,
    holWeekdays: [0],
    holidays: ['2026-01-01', '2026-02-16', '2026-02-17', '2026-02-18', '2026-03-02', '2026-05-01', '2026-05-05', '2026-05-25', '2026-06-03', '2026-08-17', '2026-09-24', '2026-09-25', '2026-09-26', '2026-10-05', '2026-10-09', '2026-12-25', '2027-01-01'],
    over5: true, minWage: 10320,
    alertDays: [90, 60, 30],
    langs: ['ko', 'en', 'vi', 'ne'],
    badTypes: ['치수 불량(공차 초과)', '표면 거칠기 불량', '형상·위치 공차 불량', '버·찍힘', '나사 불량', '재료 결함', '기타'],
    badAct: ['재작업', '폐기', '특채(고객 승인)', '보류'],
    delayWhy: ['설비 고장', '소재 대기', '공구 파손·교체', '도면·사양 변경', '앞 공정 지연', '외주 지연', '검사 대기', '기타'],
    visas: ['E-9', 'H-2', 'E-7', 'F-2', 'F-4', 'F-5', 'F-6', 'D-2', 'D-4', '기타'],
    // 품목 종류별 공정 순서 [공정, 작업반(OUT=외주), 로트당 계획 시간]
    stepTpl: {
      '5축 가공품': [['CAM 프로그램', 'L1', 6], ['소재 절단', 'L2', 3], ['MCT 황삭', 'L2', 18], ['5축 정삭', 'L2', 28], ['디버링', 'L4', 8], ['열처리', 'OUT', 0], ['표면처리(아노다이징)', 'OUT', 0], ['3차원 측정 검사', 'L4', 6], ['포장·출하', 'L4', 2]],
      '선반 가공품': [['CAM 프로그램', 'L1', 3], ['소재 절단', 'L2', 2], ['CNC 선반 1차', 'L3', 14], ['CNC 선반 2차', 'L3', 10], ['MCT 부가공', 'L2', 8], ['디버링', 'L4', 4], ['열처리', 'OUT', 0], ['3차원 측정 검사', 'L4', 4], ['포장·출하', 'L4', 2]],
      '시제품(초도품)': [['CAM 프로그램', 'L1', 10], ['MCT 황삭', 'L2', 10], ['5축 정삭', 'L2', 20], ['디버링', 'L4', 4], ['초도품 검사(FAI)', 'L4', 8], ['포장·출하', 'L4', 2]]
    },
    secLevels: ['일반', '대외비'],
    sec: { eduEvery: 365, pledgeEvery: 365, note: '예시값 — 회사 보안 규정·보안 담당자 기준으로 고치세요' },
    calWarn: 30,
    insItems: [
      { name: '출국만기보험', who: '사업주', note: '예시 — 가입 기한은 확인 후 입력', days: 15 },
      { name: '임금체불 보증보험', who: '사업주', note: '예시', days: 15 },
      { name: '귀국비용보험', who: '근로자', note: '예시', days: 80 },
      { name: '상해보험', who: '근로자', note: '예시', days: 15 }
    ],
    checklist: [
      { name: '체류기간 연장 허가 신청', base: 'stayExp', before: 30, note: '예시값 — 관할 출입국·외국인관서 기준으로 확인' },
      { name: '취업활동 기간 연장(재고용) 신청', base: 'permitExp', before: 60, note: '예시값 — 관할 고용센터 기준으로 확인' },
      { name: '근로계약 갱신', base: 'contractEnd', before: 30, note: '예시값' }
    ],
    itemKinds: ['원자재', '표준부품', '공구', '측정구', '소모품', '포장재', '제품'],
    pay: { note: '예시값 — 2026년 기준으로 넣어 둔 값입니다. 매년 국민연금공단·건강보험공단·근로복지공단·국세청 고시를 확인해 고치세요.', np: 4.75, npMin: 400000, npMax: 6370000, hi: 3.595, ltc: 13.14, ei: 0.9, localTax: 10, monthHours: 209, payDay: 10, juhyu: true, otFree: true, otFreeCap: 2600000, otFreeYear: 2400000,
      paidLeave: { '연차': 480, '반차(오전)': 240, '반차(오후)': 240, '경조사': 480 }, allow: [{ name: '식대', taxFree: true, cap: 200000 }, { name: '직책수당' }, { name: '자격수당' }, { name: '보안수당' }] },
    vat: 10,
    soTerms: ['출하검사 성적서', '밀시트 사본', '초도품 검사(FAI) 보고서', '적합성 확인서(CoC)', '3차원 측정 성적서'],
    shipChecks: ['외관 (찍힘·버·녹) 이상 없음', '수량 확인', '로트 번호 식별 표시', '방청 포장 (VCI)', '치수 측정 성적서 첨부', '밀시트 사본 첨부', '보안 봉인 (대외비 품목)'],
    shipWays: ['직접 납품', '화물', '택배', '고객 인수'],
    whs: ['자재창고', '공구실', '측정실', '현장 보관대', '완제품 창고'],
    pi: null
  };
  return typeof defaultCfg2 === 'function' ? Object.assign(c, defaultCfg2()) : c;
}

function seedData() {
  var rnd = (function (a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t1 = Math.imul(a ^ a >>> 15, 1 | a); t1 = t1 + Math.imul(t1 ^ t1 >>> 7, 61 | t1) ^ t1; return ((t1 ^ t1 >>> 14) >>> 0) / 4294967296; }; })(20261209);
  var ri = function (a, b) { return a + Math.floor(rnd() * (b - a + 1)); };
  var pick = function (a) { return a[Math.floor(rnd() * a.length)]; };
  var T = today(), now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
  var hm = function (m) { return p2(Math.floor(m / 60) % 24) + ':' + p2(m % 60); };
  var ymdS = function (d) { return d.replace(/-/g, '').slice(2); };
  var D = { v: 1, demo: true, co: { name: 'OO정밀', ceo: '조대표', bizNo: '000-00-00000', tel: '055-000-0000', bizType: '제조업', bizItem: '항공·방산 정밀부품', addr: '경상남도 창원시 성산구', industry: '방산·항공 정밀부품 가공 (난삭재·초정밀·5축 가공)', lineWord: '작업반', mode: 'job', opts: { lot: true, sec: true }, note: '공개 정보(소재지·업종·주력 분야)만 실제이고 나머지는 모두 예시 자료입니다' }, cfg: defaultCfg(), r: {} };
  var r = D.r; ['_line', '_user', 'staff', 'item', 'wo', 'prod', 'dclose', 'att', 'notice', 'nread', 'chg', 'pilog', 'pi', 'fwork', 'fins', 'dorm', 'fdeduct', 'cust', 'stockio', 'po', 'matreq', 'count'].forEach(function (k) { r[k] = []; });
  var stamp = addDays(T, -30) + 'T07:00:00';

  // 작업반
  [['L1', '기술·CAM', '기술', ['CAM PC 1', 'CAM PC 2', 'CAD PC']], ['L2', 'MCT·5축 가공', '가공', ['5축 MCT 1호기', '5축 MCT 2호기', '수직 MCT 1호기', '수직 MCT 2호기', '수직 MCT 3호기', '밴드쏘']],
   ['L3', 'CNC 선반', '가공', ['CNC 선반 1호기', 'CNC 선반 2호기', '복합 선반', 'CNC 자동선반']], ['L4', '사상·검사', '품질', ['디버링 작업대', '3차원 측정기', '측정실 정반', '세척기', '포장대']]]
    .forEach(function (x, i) { r._line.push({ id: x[0], name: x[1], kind: x[2], eqs: x[3], order: i + 1, at: stamp, by: 'u003' }); });

  // 직원 40명 [이름, 역할, 작업반, 직위, 국적, 언어, 체류자격, 체류 만료(오늘부터 일수)]
  var P = [
    ['조대표', 'ceo', '', '대표'], ['박상철', 'fm', '', '공장장'], ['이은정', 'adm', '', '관리과장(보안 담당)'], ['정수빈', 'adm', '', '사무(근태·급여·자재)'],
    ['최영호', 'lead', 'L2', '가공반장'], ['강동현', 'lead', 'L1', '기술팀장'], ['윤재훈', 'lead', 'L3', '선반반장'], ['장기석', 'lead', 'L4', '품질반장'],
    ['오민수', 'wk', 'L2', '주임'], ['서광수', 'wk', 'L2', '기사'], ['한지훈', 'wk', 'L2', '기사'], ['임성진', 'wk', 'L2', '사원'], ['조현우', 'wk', 'L2', '사원'], ['신병철', 'wk', 'L2', '사원'],
    ['권태식', 'wk', 'L1', '대리'], ['황경민', 'wk', 'L1', '사원'], ['안정민', 'wk', 'L1', '사원'], ['송승호', 'wk', 'L1', '사원'],
    ['류대성', 'wk', 'L3', '기사'], ['전용수', 'wk', 'L3', '기사'], ['배진우', 'wk', 'L3', '사원'],
    ['문상훈', 'wk', 'L4', '검사원'], ['노영식', 'wk', 'L4', '검사원'], ['하은숙', 'wk', 'L4', '사원'], ['구명철', 'wk', 'L4', '사원'],
    ['Nguyen Van Hung', 'wk', 'L2', '사원', 'VN', 'vi', 'E-9', 25], ['Ram Bahadur Thapa', 'wk', 'L2', '사원', 'NP', 'ne', 'E-9', 58], ['Le Van Duc', 'wk', 'L2', '사원', 'VN', 'vi', 'E-9', 400], ['Sok Dara', 'wk', 'L2', '사원', 'KH', 'en', 'E-9', 88],
    ['Pham Minh Tuan', 'wk', 'L3', '사원', 'VN', 'vi', 'E-9', 140], ['Suman Gurung', 'wk', 'L3', '사원', 'NP', 'ne', 'E-9', 12], ['Bikash Rai', 'wk', 'L3', '사원', 'NP', 'ne', 'E-9', 520], ['Chea Vanna', 'wk', 'L3', '사원', 'KH', 'en', 'E-9', 300],
    ['Tran Thi Lan', 'wk', 'L4', '사원', 'VN', 'vi', 'F-6', 700], ['Rustam Karimov', 'wk', 'L4', '사원', 'UZ', 'en', 'H-2', 45], ['Hoang Van Nam', 'wk', 'L4', '사원', 'VN', 'vi', 'E-9', 210], ['Vu Thi Mai', 'wk', 'L4', '사원', 'VN', 'vi', 'E-9', 640],
    ['Dipak Tamang', 'wk', 'L4', '사원', 'NP', 'ne', 'E-9', 75], ['Prakash Shrestha', 'wk', 'L4', '사원', 'NP', 'ne', 'E-9', 820], ['Budi Santoso', 'wk', 'L4', '사원', 'ID', 'en', 'E-9', 365]
  ];
  var KOR = ['기초 인사 가능', '간단한 대화 가능', '작업 지시 이해', '일상 대화 가능', '서툼 — 통역 필요'];
  var MON = { fm: 5400000, adm: 3300000, lead: 4100000 };
  P.forEach(function (x, i) {
    var no = 'P' + String(i + 1).padStart(3, '0'), id = 's' + String(i + 1).padStart(3, '0'), fr = !!x[4];
    var monthly = !!MON[x[1]] || ['주임', '대리', '기사', '검사원'].indexOf(x[3]) >= 0 || x[2] === 'L1' || x[1] === 'ceo';
    var s = { id: id, no: no, name: x[0], ln: x[2], pos: x[3], hire: addDays(T, -ri(150, 4200)), payType: monthly ? 'month' : 'hour',
      wage: x[1] === 'ceo' ? 0 : MON[x[1]] || (monthly ? ri(300, 380) * 10000 : (fr ? 10320 : ri(1080, 1350) * 10)),
      phone: '010-0000-' + String(1000 + i * 37).slice(0, 4), foreign: fr, status: 'on', at: stamp, by: 'u003' };
    // 보안: 서약일·보안교육 이수일·출입 구역 (외국인은 일반구역만 — 예시)
    s.secPledge = addDays(T, -ri(20, 340)); s.secEdu = addDays(T, -ri(30, 380)); s.zone = fr ? '일반구역' : (x[2] === 'L3' && i % 2 ? '일반구역' : '보호구역');
    if (fr) {
      s.nat = x[4]; s.lang = x[5]; s.visa = x[6]; s.stayExp = addDays(T, x[7]);
      if (x[6] === 'E-9') { s.permitExp = addDays(T, x[7] - ri(0, 6)); s.contractEnd = addDays(T, x[7] - ri(5, 20)); }
      s.entry = addDays(T, -ri(200, 1500)); s.workStart = addDays(s.entry, ri(3, 20)); s.hire = s.workStart;
      s.kor = KOR[i % KOR.length]; s.emer = { name: '가족(본국)', rel: '배우자·부모', phone: '+00-000-0000' };
    } else if (i === 12 || i === 20) { s.contractEnd = addDays(T, i === 12 ? 22 : 67); s.memo = '기간제 근로계약'; }
    r.staff.push(s);
    var u = { id: 'u' + id.slice(1), name: x[0], role: x[1], staff: id, lines: x[1] === 'lead' ? [x[2]] : [], lang: fr ? x[5] : 'ko', langSet: !fr, pin: hashPin('1234'), at: stamp, by: 'u003' };
    if (['ceo', 'fm'].indexOf(x[1]) >= 0 || i === 2 || i === 4 || i === 8 || i === 25 || i === 26) u.demo = true;
    if (i === 25 || i === 26) u.langSet = true;
    r._user.push(u);
  });
  r._line.forEach(function (l) { var ld = r.staff.find(function (s) { return s.ln === l.id && /반장|팀장/.test(s.pos); }); if (ld) l.lead = ld.id; });
  var leadU = function (ln) { var l = r._line.find(function (x) { return x.id === ln; }); return 'u' + l.lead.slice(1); };

  // 외국인: 보험·기숙사·숙식비·할 일
  r.staff.filter(function (s) { return s.foreign; }).forEach(function (s, k) {
    D.cfg.insItems.forEach(function (it, j) {
      if (s.visa !== 'E-9' && j < 3) return;
      var ok = !(k === 1 && j === 2) && !(k === 4 && j === 3);
      r.fins.push({ id: 'fi' + s.id.slice(1) + j, staff: s.id, kind: it.name, joined: ok, date: ok ? addDays(s.workStart, ri(3, 12)) : '', at: stamp, by: 'u003' });
    });
    if (s.visa === 'E-9') {
      r.dorm.push({ id: 'dm' + s.id.slice(1), staff: s.id, room: '기숙사 ' + (101 + Math.floor(k / 3)) + '호', from: s.workStart, to: '', at: stamp, by: 'u003' });
      [-2, -1].forEach(function (mo) { var d = pd(T); d.setDate(1); d.setMonth(d.getMonth() + mo); r.fdeduct.push({ id: 'fd' + s.id.slice(1) + (mo + 3), staff: s.id, month: ymd(d).slice(0, 7), kind: '숙식비', amount: 200000, consent: true, at: stamp, by: 'u004' }); });
    }
  });
  r.fwork.push({ id: 'fw1', staff: 's031', kind: '체류기간 연장 허가 신청', due: addDays(T, 5), done: false, memo: '서류: 여권·외국인등록증·근로계약서 사본', at: stamp, by: 'u003' });
  r.fwork.push({ id: 'fw2', staff: 's026', kind: '취업활동 기간 연장(재고용) 신청', due: addDays(T, 14), done: false, memo: '', at: stamp, by: 'u003' });
  r.fwork.push({ id: 'fw3', staff: 's035', kind: '체류기간 연장 허가 신청', due: addDays(T, -20), done: true, doneAt: addDays(T, -24), memo: '처리 완료', at: stamp, by: 'u003' });

  // 거래처 (모두 가상)
  [['C01', '방산 체계업체 A(가상)', '매출'], ['C02', '방산 부품 1차 협력사 B(가상)', '매출'], ['C03', '항공기 부품사 C(가상)', '매출'], ['C04', '시제 개발사 D(가상)', '매출'],
   ['V01', '경남특수금속(가상)', '매입'], ['V02', '창원공구상사(가상)', '매입'], ['V03', '동방기계부품(가상)', '매입'], ['V04', '정밀측정기기(가상)', '매입'], ['V05', '성산산업소모품(가상)', '매입'], ['V06', '대성열처리(가상)', '외주'], ['V07', '한빛표면처리(가상)', '외주']]
    .forEach(function (x) { r.cust.push({ id: 'c' + x[0], code: x[0], name: x[1], kind: x[2], at: stamp, by: 'u003' }); });

  // 작업지시(로트) [번호, 품번, 품명, 고객, 종류, 수량, 시작(일), 납기(일), 이미 끝난 공정 수, 보안 등급, 소재]
  var LOTS = [
    ['W26-201', 'SP-H2301', '구동부 하우징', 'cC01', '5축 가공품', 24, -34, -3, 9, '대외비', 'AL7075-T6'],
    ['W26-202', 'SP-B1120', '센서 마운트 브래킷', 'cC01', '5축 가공품', 40, -28, 4, 5, '대외비', 'Ti-6Al-4V'],
    ['W26-203', 'SP-F0450', '연결 플랜지', 'cC02', '선반 가공품', 60, -24, 6, 4, '일반', 'SUS630(17-4PH)'],
    ['W26-204', 'SP-S0310', '구동 샤프트', 'cC02', '선반 가공품', 80, -20, 10, 2, '일반', 'SCM440'],
    ['W26-205', 'AP-C0712', '커버 플레이트', 'cC03', '5축 가공품', 30, -18, 12, 2, '일반', 'AL6061-T6'],
    ['W26-206', 'AP-M0920', '마운트 피팅', 'cC03', '5축 가공품', 16, -14, 20, 1, '일반', 'Ti-6Al-4V'],
    ['W26-207', 'SP-N0140', '노즐 어댑터', 'cC01', '선반 가공품', 20, -12, 25, 1, '대외비', 'Inconel 718'],
    ['W26-208', 'SP-H2305', '하우징 커버', 'cC01', '5축 가공품', 24, -8, 30, 0, '대외비', 'AL7075-T6'],
    ['W26-209', 'PT-0003', '시제품 지지 링', 'cC04', '시제품(초도품)', 4, -5, 8, 0, '대외비', 'AL7075-T6'],
    ['W26-210', 'AP-B0333', '착륙장치 브래킷', 'cC03', '선반 가공품', 50, -3, 35, 0, '일반', 'SUS630(17-4PH)'],
    ['W26-211', 'SP-B1121', '센서 마운트 브래킷 (2차 로트)', 'cC01', '5축 가공품', 40, 1, 45, 0, '대외비', 'Ti-6Al-4V']
  ];
  makeItems(r, rnd, ri, stamp, LOTS);
  var tpl = D.cfg.stepTpl;
  var wos = LOTS.map(function (m, k) {
    var steps = tpl[m[4]].map(function (s, j) { return { id: 'st' + (j + 1), name: s[0], ln: s[1], plan: Math.max(s[2] ? 1 : 0, Math.round(s[2] * (2 + m[5] / 5))), done: false, doneAt: '', good: 0, bad: 0 }; });
    var st = addDays(T, m[6]);
    for (var j = 0; j < m[8] && j < steps.length; j++) { steps[j].done = true; steps[j].good = m[5]; steps[j].doneAt = addDays(st, Math.round((j + 1) * (dayDiff(st, addDays(T, -21)) / Math.max(1, m[8])))); }
    var it = r.item.find(function (x) { return x.code === m[1]; });
    var mat = r.stockio.find(function (x) { var i2 = r.item.find(function (y) { return y.id === x.item; }); return i2 && i2.cat === '원자재' && i2.name.indexOf(m[10]) === 0 && x.lot; });
    var w = { id: 'wo' + m[0].replace('-', ''), no: m[0], code: m[1], item: it ? it.id : '', name: m[2], cust: m[3], kind: m[4], qty: m[5], unit: '개', lot: 'LT' + ymdS(st) + '-' + (k + 1), mat: m[10], matLot: mat ? mat.lot : '', sec: m[9], start: st, due: addDays(T, m[7]), steps: steps, status: m[6] > 0 ? 'wait' : 'run', note: '', at: st + 'T09:00:00', by: 'u002' };
    if (steps.every(function (s) { return s.done; })) { w.status = 'done'; w.doneAt = steps[steps.length - 1].doneAt; }
    r.wo.push(w); return w;
  });
  var logged = {};
  var curStep = function (w) { return w.steps.find(function (s) { return !s.done; }) || null; };

  // 날짜별 출퇴근 → 작업일보 → 마감 (지난 20일 + 오늘)
  var lastSat = (function () { for (var k = 1; k < 8; k++) { var d = addDays(T, -k); if (dow(d) === 6) return d; } })();
  var lastSun = addDays(lastSat, 1) < T ? addDays(lastSat, 1) : addDays(lastSat, -6);
  for (var k = -20; k <= 0; k++) {
    var d = addDays(T, k), wd = dow(d), isT = k === 0;
    var weekday = wd >= 1 && wd <= 5 && D.cfg.holidays.indexOf(d) < 0, satMct = d === lastSat, sunRun = d === lastSun;
    if (!weekday && !satMct && !sunRun) continue;
    var otLine = {}; ['L1', 'L2', 'L3', 'L4'].forEach(function (ln) { otLine[ln] = weekday && wd <= 4 && rnd() < (ln === 'L2' ? 0.6 : ln === 'L3' ? 0.45 : 0.3) ? (ln === 'L2' && rnd() < 0.3 ? 300 : 120) : 0; });
    var present = [];
    r.staff.forEach(function (s) {
      if (s.pos === '대표') return;
      if (satMct && ['s005', 's009', 's010', 's026', 's028'].indexOf(s.id) < 0) return;
      if (sunRun && ['s019', 's020'].indexOf(s.id) < 0) return;
      if (weekday && rnd() < (isT ? 0.05 : 0.03)) return;
      var inM = satMct || sunRun ? ri(500, 515) : (rnd() < 0.03 ? ri(515, 530) : ri(485, 509));
      var outM = satMct ? ri(930, 940) : sunRun ? ri(780, 790) : (!s.ln ? ri(1050, 1090) : 1050 + ri(0, 12) + (otLine[s.ln] || 0));
      if (isT && nowM < inM) return;
      var a = { id: 'at' + ymdS(d) + s.id.slice(1), staff: s.id, date: d, ln: s.ln, in: d + 'T' + hm(inM), at: d + 'T' + hm(inM) + ':00', by: 'u' + s.id.slice(1) };
      if (!isT || nowM >= outM) a.out = (outM >= 1440 ? addDays(d, 1) : d) + 'T' + hm(outM);
      r.att.push(a);
      present.push({ s: s, hrs: isT ? Math.max(0, Math.min(8, (nowM - 510 - (nowM > 780 ? 60 : 0)) / 60)) : Math.round((outM - Math.max(inM, 510) - 60) / 30) / 2 });
    });
    // 외주 공정(열처리·표면처리): 차례가 오고 3일 뒤 돌아옴
    wos.forEach(function (w) { var c = curStep(w); if (c && c.ln === 'OUT' && w.start <= d) { c.outFrom = c.outFrom || d; if (dayDiff(c.outFrom, d) >= 3) { c.done = true; c.doneAt = d; c.good = w.qty; } } });
    if (!sunRun) present.forEach(function (p, q) {
      var s = p.s; if (!s.ln || p.hrs < 1) return;
      var left = /반장|팀장/.test(s.pos) ? Math.min(p.hrs, 4) : p.hrs, cnt = 0;
      while (left >= 0.5 && cnt < 2) {
        var av = wos.filter(function (w) { var c = curStep(w); return w.start <= d && w.status !== 'wait' && c && c.ln === s.ln; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; });
        if (!av.length) break;
        var w = av[(q + cnt) % av.length], c = curStep(w), key = w.id + '|' + c.id, rem = c.plan - (logged[key] || 0);
        var h = Math.max(0.5, Math.min(left, rem > 0 ? Math.ceil(rem * 2) / 2 : left));
        logged[key] = (logged[key] || 0) + h; left -= h; cnt++;
        var g = Math.max(0, Math.min(w.qty - c.good, Math.round(h / Math.max(1, c.plan) * w.qty))), b = g && rnd() < 0.1 ? 1 : 0; g -= b;
        c.good += g; c.bad += b;
        var dl = rnd() < 0.1, okd = !isT || rnd() < 0.3, eqs = r._line.find(function (l) { return l.id === s.ln; }).eqs;
        var eq = /5축/.test(c.name) ? eqs[q % 2] : /황삭|부가공/.test(c.name) ? eqs[2 + q % 3] : /절단/.test(c.name) ? '밴드쏘' : /측정|검사/.test(c.name) ? '3차원 측정기' : eqs[(q + cnt) % eqs.length];
        r.prod.push({ id: 'pr' + ymdS(d) + s.id.slice(1) + cnt, date: d, wo: w.id, step: c.id, stepName: c.name, ln: s.ln, staff: s.id, eq: eq, hrs: h, good: g, bad: b,
          badType: b ? pick(D.cfg.badTypes.slice(0, 5)) : '', badAct: b ? pick(['재작업', '재작업', '폐기', '보류']) : '', delay: dl ? pick([20, 30, 40, 60]) : 0, delayWhy: dl ? pick(['설비 고장', '소재 대기', '공구 파손·교체', '검사 대기']) : '', memo: '',
          lot: w.lot, ok: okd, okBy: okd ? leadU(s.ln) : '', okAt: okd ? d + 'T17:40:00' : '', at: d + 'T' + (isT ? nowHM() : '17:20') + ':00', by: 'u' + s.id.slice(1) });
        if (!isT && logged[key] >= c.plan) { c.done = true; c.doneAt = d; c.good = Math.max(c.good, w.qty - c.bad); }
      }
    });
    wos.forEach(function (w) { if (w.status !== 'done' && w.steps.every(function (s) { return s.done; })) { w.status = 'done'; w.doneAt = d; } });
    if (!isT) {
      var lnSet = satMct ? ['L2'] : sunRun ? [] : ['L1', 'L2', 'L3', 'L4'];
      lnSet.forEach(function (ln) { var x = dayLine(d, ln, r); r.dclose.push({ id: 'dc' + d.replace(/-/g, '') + ln, date: d, ln: ln, hrs: x.hrs, good: x.good, bad: x.bad, n: x.n, pend: 0, att: x.att, memo: '', at: d + 'T17:50:00', by: leadU(ln) }); });
      if (lnSet.length) { var all = dayLine(d, 'all', r); r.dclose.push({ id: 'dc' + d.replace(/-/g, '') + 'all', date: d, ln: 'all', hrs: all.hrs, good: all.good, bad: all.bad, n: all.n, pend: 0, att: all.att, memo: '', at: d + 'T18:10:00', by: 'u003' }); }
    }
  }
  wos.forEach(function (w) { var c = curStep(w); w.ln = c ? c.ln : ''; w.steps.forEach(function (s) { delete s.outFrom; }); });
  // 다 끝난 로트는 완제품 입고 기록
  wos.filter(function (w) { return w.status === 'done' && w.item; }).forEach(function (w) { var last = w.steps[w.steps.length - 1]; r.stockio.push({ id: 'sioFG' + w.id, date: w.doneAt, item: w.item, io: 'in', qty: last.good || w.qty, lot: w.lot, ref: '생산 입고 ' + w.no, at: w.doneAt + 'T17:30:00', by: 'u004' }); });

  // 고친 출퇴근 기록 (예시)
  var fx = r.att.find(function (a) { return a.staff === 's010' && a.out && a.date < T; });
  if (fx) { fx.fix = [{ at: fx.date + 'T18:30:00', by: 'u003', before: '퇴근 기록 없음', after: '퇴근 ' + tm(fx.out), why: '퇴근 단추를 누르지 못함 (반장 확인)' }]; r.chg.push({ id: 'cg0', coll: 'att', ref: fx.id, what: '퇴근 시간 넣음 ' + tm(fx.out), why: '퇴근 단추를 누르지 못함 (반장 확인)', by: 'u003', at: fx.date + 'T18:30:00' }); }

  // 현장 자재 요청 예시
  r.matreq.push({ id: 'mq1', date: T, ln: 'L2', staff: 's009', item: r.item.find(function (i) { return i.cat === '평 엔드밀'; }).id, qty: 5, memo: '5축 MCT 2호기 티타늄 정삭용', status: 'req', at: T + 'T09:20:00', by: 'u009' });
  r.matreq.push({ id: 'mq2', date: addDays(T, -1), ln: 'L3', staff: 's019', item: r.item.find(function (i) { return i.cat === '선반 인서트'; }).id, qty: 10, memo: '', status: 'po', at: addDays(T, -1) + 'T14:00:00', by: 'u019' });

  seedSales(r, T);
  seedPay(r, T);
  seedStage2(r, T);
  seedSec(r, T);
  seedNotices(r, T, rnd, ri);
  return D;
}

// 자재·품목 500개 (방산·항공 정밀가공 기준) + 기초재고·최근 입출고·발주·측정구 교정일
function makeItems(r, rnd, ri, stamp, LOTS) {
  var T = today(), items = [], seq = {};
  var add = function (kind, pre, cat, name, spec, unit, price, safe, vendor, wh, ex) {
    seq[pre] = (seq[pre] || 0) + 1;
    var it = { id: 'it' + pre + String(seq[pre]).padStart(4, '0'), code: pre + '-' + String(seq[pre]).padStart(4, '0'), name: name, spec: spec, unit: unit, kind: kind, cat: cat, price: price, safe: safe, vendor: vendor, wh: wh || '자재창고', at: stamp, by: 'u004' };
    if (ex) for (var k in ex) it[k] = ex[k];
    items.push(it); return it;
  };
  // 원자재 8종 × 판재 7 + 환봉 8 = 120
  var mats = [['AL7075-T6', 1.0], ['AL6061-T6', 0.7], ['Ti-6Al-4V', 6.5], ['SUS630(17-4PH)', 2.4], ['SUS304', 1.6], ['SCM440', 0.9], ['Inconel 718', 9.0], ['S45C', 0.5]];
  var plates = ['t10×300×300', 't20×300×300', 't30×300×400', 't40×400×400', 't50×400×500', 't60×500×500', 't80×500×600'], bars = ['Ø20×1000', 'Ø30×1000', 'Ø40×1000', 'Ø50×1000', 'Ø60×1000', 'Ø80×1000', 'Ø100×1000', 'Ø120×1000'];
  mats.forEach(function (m) {
    plates.forEach(function (sz, j) { add('원자재', 'RM', '원자재', m[0] + ' 판재', sz, '장', Math.round(m[1] * (60000 + j * 45000) / 1000) * 1000, ri(1, 3), 'cV01', '자재창고', { cert: true }); });
    bars.forEach(function (sz, j) { add('원자재', 'RM', '원자재', m[0] + ' 환봉', sz, '본', Math.round(m[1] * (25000 + j * 30000) / 1000) * 1000, ri(1, 3), 'cV01', '자재창고', { cert: true }); });
  });
  // 표준부품
  ['M3', 'M4', 'M5', 'M6', 'M8', 'M10'].forEach(function (m) { ['1D', '1.5D', '2D'].forEach(function (l) { add('표준부품', 'ST', '헬리코일 인서트', '헬리코일 인서트', m + '×' + l, '개', 600 + parseInt(m.slice(1)) * 90, 50, 'cV03', '현장 보관대'); }); });
  ['M4', 'M5', 'M6', 'M8', 'M10', 'M12'].forEach(function (m) { [10, 16, 20, 25, 30, 40].forEach(function (l) { add('표준부품', 'ST', '렌치볼트', '육각 렌치볼트 SUS', m + '×' + l, '개', 150 + parseInt(m.slice(1)) * 30 + l * 3, 50, 'cV03', '현장 보관대'); }); });
  [3, 4, 5, 6, 8, 10].forEach(function (d) { [12, 20, 30].forEach(function (l) { add('표준부품', 'ST', '다웰 핀', '다웰 핀', 'Ø' + d + '×' + l, '개', 300 + d * 40 + l * 5, 30, 'cV03', '현장 보관대'); }); });
  ['AS568-010', 'AS568-012', 'AS568-014', 'AS568-016', 'AS568-018', 'AS568-020', 'AS568-022', 'AS568-024', 'AS568-026', 'AS568-028', 'AS568-030', 'AS568-110', 'AS568-112', 'AS568-114', 'AS568-116', 'AS568-118', 'AS568-120', 'AS568-210', 'AS568-214', 'AS568-220'].forEach(function (s2) { add('표준부품', 'ST', 'O-링', 'O-링 (불소고무)', s2, '개', 350, 30, 'cV03'); });
  ['바이스 조 100', '바이스 조 150', '소프트 조 AL', '5축 제로점 클램프', '제로점 핀', '토크 렌치 비트 세트', 'T볼트 M12', 'T볼트 M16', '클램프 세트', '평행 블록 세트'].forEach(function (n) { add('표준부품', 'ST', '치공구 부품', n, '', '개', 45000, 2, 'cV03', '공구실'); });
  // 공구
  [2, 3, 4, 5, 6, 8, 10, 12, 16, 20].forEach(function (d) { ['4날 알루미늄용', '5날 티타늄·난삭재용'].forEach(function (f) { add('공구', 'TL', '평 엔드밀', '초경 평 엔드밀 ' + f, 'Ø' + d, '개', 22000 + d * 4200 + (f.indexOf('티타늄') >= 0 ? 15000 : 0), d <= 6 ? 8 : 4, 'cV02', '공구실'); }); });
  [0.5, 1, 1.5, 2, 3, 4, 5, 6].forEach(function (rr) { add('공구', 'TL', '볼 엔드밀', '초경 볼 엔드밀', 'R' + rr, '개', 30000 + rr * 6000, 4, 'cV02', '공구실'); });
  ['테이퍼 볼 R1 3°', '테이퍼 볼 R2 3°', '배럴 커터 Ø12', '배럴 커터 Ø16', '고이송 커터 Ø25', '고이송 커터 Ø32', '챔퍼 밀 90°', 'T슬롯 커터 Ø20'].forEach(function (n) { add('공구', 'TL', '5축 전용 공구', n, '', '개', 120000, 2, 'cV02', '공구실'); });
  [2, 2.5, 3, 3.3, 4, 4.2, 5, 6, 6.8, 8, 8.5, 10, 12, 14, 16].forEach(function (d) { add('공구', 'TL', '드릴', '초경 드릴 (내부 급유)', 'Ø' + d, '개', 18000 + d * 2800, 3, 'cV02', '공구실'); });
  ['M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12', 'STI M5', 'STI M6', 'STI M8'].forEach(function (m) { add('공구', 'TL', '탭', '스파이럴 탭', m, '개', 15000 + (m.length > 3 ? 8000 : 0), 3, 'cV02', '공구실'); });
  ['CNMG120404', 'CNMG120408', 'DNMG150404', 'DNMG150408', 'VNMG160404', 'VNMG160408', 'TNMG160404', 'WNMG080408', 'CCMT09T304', 'DCMT11T304', '홈 가공 인서트 3mm', '나사 가공 인서트 1.5P'].forEach(function (n) { add('공구', 'TL', '선반 인서트', '선반 인서트 (난삭재용)', n, '개', 11000, 20, 'cV02', '공구실'); });
  ['APMT1135', 'APMT1604', 'RPMT10T3', 'RPMT1204', 'SEKT1204', 'LNMU0303'].forEach(function (n) { add('공구', 'TL', '밀링 인서트', '밀링 인서트', n, '개', 9500, 20, 'cV02', '공구실'); });
  ['리머 Ø4H7', '리머 Ø6H7', '리머 Ø8H7', '리머 Ø10H7', '보링바 Ø12', '보링바 Ø16', '센터 드릴 Ø3', '면취 공구 90°', '페이스 커터 Ø50', '페이스 커터 Ø63'].forEach(function (n) { add('공구', 'TL', '기타 공구', n, '', '개', 55000, 1, 'cV02', '공구실'); });
  // 측정구 (교정 유효일 관리)
  var cal = function (n, spec) { add('측정구', 'MS', '측정구', n, spec, '개', 0, 0, 'cV04', '측정실', { calDue: addDays(T, ri(-5, 330)), calNo: 'CAL-' + ri(1000, 9999) }); };
  ['디지털 버니어 캘리퍼스 150', '디지털 버니어 캘리퍼스 200', '디지털 버니어 캘리퍼스 300'].forEach(function (n) { cal(n, '0.01mm'); cal(n + ' (예비)', '0.01mm'); });
  ['외측 마이크로미터 0-25', '외측 마이크로미터 25-50', '외측 마이크로미터 50-75', '외측 마이크로미터 75-100', '외측 마이크로미터 100-125'].forEach(function (n) { cal(n, '0.001mm'); });
  ['내측 마이크로미터 5-30', '내측 마이크로미터 25-50', '삼점식 내경 측정기 20-50', '깊이 마이크로미터 0-150', '하이트 게이지 300', '하이트 게이지 600', '다이얼 게이지 0.01', '다이얼 게이지 0.001', '테스트 인디케이터', '핀 게이지 세트 Ø1-Ø5', '핀 게이지 세트 Ø5-Ø10', '블록 게이지 세트 (1급)', '표면 거칠기 측정기', '3차원 측정기 프로브', '토크 렌치 5-25Nm', '경도계 (휴대형)'].forEach(function (n) { cal(n, ''); });
  ['M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12'].forEach(function (m) { cal('나사 플러그 게이지 GO/NO', m + '-6H'); });
  // 소모품
  [['수용성 절삭유 (난삭재용)', '18L'], ['불수용성 절삭유', '20L'], ['습동면유', '20L'], ['방청유', '18L'], ['유압유 46', '20L'], ['세척제 (탈지)', '18L']].forEach(function (x) { add('소모품', 'CS', '유류', x[0], x[1], '통', 110000, 2, 'cV05'); });
  [80, 120, 180, 240, 320, 400, 600, 800].forEach(function (g) { add('소모품', 'CS', '연마재', '사포', '#' + g, '장', 400, 100, 'cV05', '현장 보관대'); });
  ['디버링 공구 (핸들)', '디버링 날 E100', '디버링 날 E200', '스크레이퍼', '줄 세트', '나일론 브러시', '에어 그라인더 휠', '연마 바퀴 (부직포)'].forEach(function (n) { add('소모품', 'CS', '디버링 공구', n, '', '개', 9000, 10, 'cV05', '현장 보관대'); });
  [['면장갑', '10켤레'], ['니트릴 장갑', '100매'], ['방진 마스크', '20개'], ['보안경', '1개'], ['귀마개', '200쌍'], ['안전화', '260mm'], ['절단 방지 장갑', '1켤레']].forEach(function (x) { add('소모품', 'CS', '보호구', x[0], x[1], '묶음', 12000, 5, 'cV05'); });
  ['마스킹 테이프 (표면처리용)', '마킹 펜 (금속용)', '레이저 각인 라벨', '청색 광명단', '에어건 노즐', '테프론 테이프', '무진 와이퍼', '알코올 (세척용)'].forEach(function (n) { add('소모품', 'CS', '현장 잡자재', n, '', '개', 6000, 10, 'cV05', '현장 보관대'); });
  // 포장재
  ['VCI 방청 봉투 소', 'VCI 방청 봉투 중', 'VCI 방청 봉투 대', '완충 폼 트레이 소', '완충 폼 트레이 대', '부품 칸막이 상자', '나무 상자 (출하용)', '결속 밴드', '스트레치 필름', '로트 식별 라벨', '검사 합격 스티커', '보안 봉인 스티커'].forEach(function (n) { add('포장재', 'PK', '포장재', n, '', '개', 3000, 20, 'cV05', '완제품 창고'); });
  // 제품 (작업지시 품번)
  LOTS.forEach(function (m) { if (!items.some(function (x) { return x.code === m[1]; })) items.push({ id: 'itFG' + m[1].replace('-', ''), code: m[1], name: m[2].replace(/ \(.+\)$/, ''), spec: m[10], unit: '개', kind: '제품', cat: '제품', price: 0, safe: 0, vendor: '', wh: '완제품 창고', sec: m[9], at: stamp, by: 'u004' }); });
  // 500개로 맞춤: 볼트·너트·와셔류
  var ms = ['M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12', 'M16'], kinds = ['육각 너트 SUS', '평 와셔 SUS', '스프링 와셔 SUS', '접시 볼트 SUS 10', '접시 볼트 SUS 16', '세트 스크루 6', '세트 스크루 10', '나비 볼트 20', '아이볼트', '육각 볼트 SUS 20'], q = 0;
  while (items.length < 500) { var m2 = ms[q % ms.length], n2 = kinds[Math.floor(q / ms.length) % kinds.length], ln2 = n2.match(/ (\d+)$/); add('표준부품', 'ST', '볼트·너트류', n2.replace(/ \d+$/, ''), m2 + (ln2 ? '×' + ln2[1] : ''), '개', 60 + q * 2, 50, 'cV03', '현장 보관대'); q++; }
  items.length = 500;
  items.forEach(function (it) { r.item.push(it); });
  // 기초재고 (30일 전) + 최근 20일 입출고 (원자재는 소재 로트=히트 번호·밀시트)
  var d0 = addDays(T, -30);
  items.forEach(function (it) {
    if (it.kind === '제품') return;
    var base = it.kind === '측정구' ? 1 : it.safe * (rnd() < 0.08 ? 1 : ri(2, 5)) + ri(0, 3);
    var row = { id: 'sio0' + it.id.slice(2), date: d0, item: it.id, io: 'base', qty: base, price: it.price, ref: '기초재고', wh: it.wh, at: d0 + 'T08:00:00', by: 'u004' };
    if (it.kind === '원자재') { row.lot = 'HT' + ri(10000, 99999); row.cert = '밀시트 MS-' + ri(1000, 9999); }
    r.stockio.push(row);
  });
  var useK = items.filter(function (it) { return /공구|소모품|표준부품/.test(it.kind); }), rawK = items.filter(function (it) { return it.kind === '원자재'; });
  for (var dd = -20; dd <= 0; dd++) {
    var d = addDays(T, dd); if (dow(d) === 0 || dow(d) === 6) continue;
    for (var j = 0; j < 9; j++) { var it = useK[ri(0, useK.length - 1)]; r.stockio.push({ id: 'sio' + d.replace(/-/g, '') + 'o' + j, date: d, item: it.id, io: 'out', qty: Math.max(1, Math.round(it.safe * (0.3 + rnd() * 0.9))), ref: '현장 사용', ln: ['L2', 'L3', 'L4'][j % 3], at: d + 'T10:' + p2(ri(0, 59)) + ':00', by: 'u004' }); }
    if (dd % 3 === 0) for (var j2 = 0; j2 < 5; j2++) { var it2 = items[ri(0, 470)]; if (it2.kind === '제품' || it2.kind === '측정구') continue; var rw = { id: 'sio' + d.replace(/-/g, '') + 'i' + j2, date: d, item: it2.id, io: 'in', qty: Math.max(1, it2.safe * ri(1, 3)), price: it2.price, ref: '구매 입고', vendor: it2.vendor, at: d + 'T14:' + p2(ri(0, 59)) + ':00', by: 'u004' }; if (it2.kind === '원자재') { rw.lot = 'HT' + ri(10000, 99999); rw.cert = '밀시트 MS-' + ri(1000, 9999); } r.stockio.push(rw); }
    if (dd % 4 === 0) { var rm = rawK[ri(0, rawK.length - 1)], lt = r.stockio.find(function (x) { return x.item === rm.id && x.lot; }); r.stockio.push({ id: 'sio' + d.replace(/-/g, '') + 'r', date: d, item: rm.id, io: 'out', qty: 1, lot: lt ? lt.lot : '', ref: '소재 출고 (작업지시)', ln: 'L2', at: d + 'T09:' + p2(ri(0, 59)) + ':00', by: 'u004' }); }
  }
  // 발주 2건 (하나는 일부 입고)
  var poIt = items.filter(function (x) { return x.vendor === 'cV02'; }).slice(10, 14), poIt2 = items.filter(function (x) { return x.vendor === 'cV01'; }).slice(14, 16);
  var mm = T.replace(/-/g, '').slice(2, 6);
  r.po.push({ id: 'po1', no: 'PO-' + mm + '-001', vendor: 'cV02', date: addDays(T, -4), due: addDays(T, 2), lines: poIt.map(function (x) { return { item: x.id, qty: x.safe * 2, price: x.price, recv: 0 }; }), status: 'sent', memo: '난삭재 공구 정기 보충', at: addDays(T, -4) + 'T11:00:00', by: 'u004' });
  r.po.push({ id: 'po2', no: 'PO-' + mm + '-002', vendor: 'cV01', date: addDays(T, -2), due: addDays(T, 1), lines: poIt2.map(function (x, i) { return { item: x.id, qty: 3, price: x.price, recv: i === 0 ? 3 : 0 }; }), status: 'part', memo: '밀시트 필수', at: addDays(T, -2) + 'T15:00:00', by: 'u004' });
}

function seedNotices(r, T, rnd, ri) {
  var N = [
    { id: 'n1', kind: 'notice', level: 'urgent', title: '오늘 14시 소방 대피 훈련', body: '14시에 비상벨과 방송이 나오면 하던 작업을 멈추고 기계 전원을 끈 뒤 정문 앞 주차장으로 모입니다. 뛰지 말고 반장 안내를 따르세요.', to: { all: true }, until: T, at: T + 'T07:40:00', by: 'u002',
      tr: { en: { t: 'Fire evacuation drill today at 2 PM', b: 'At 2 PM, when the alarm and announcement start, stop your work, turn off the machine, and gather at the parking lot in front of the main gate. Do not run. Follow your team leader.' },
        vi: { t: 'Hôm nay 14 giờ diễn tập sơ tán phòng cháy', b: 'Lúc 14 giờ, khi có chuông báo và loa thông báo, hãy dừng công việc, tắt máy và tập trung ở bãi đỗ xe trước cổng chính. Không chạy. Làm theo hướng dẫn của tổ trưởng.' },
        ne: { t: 'आज दिउँसो २ बजे आगलागी अभ्यास', b: 'दिउँसो २ बजे घण्टी र घोषणा भएपछि काम रोक्नुहोस्, मेसिन बन्द गर्नुहोस् र मुख्य गेट अगाडिको पार्किङमा भेला हुनुहोस्। नदौडिनुहोस्। टोली नेताको निर्देशन पालना गर्नुहोस्।' } } },
    { id: 'n6', kind: 'notice', level: 'normal', title: '보안 점검의 날 — 도면 출력물 반납', body: '이번 주 금요일은 보안 점검의 날입니다.\n- 작업장에 둔 도면 출력물은 퇴근 전 반장에게 반납합니다.\n- 보호구역에는 출입 권한이 있는 사람만 들어갑니다.\n- 휴대폰으로 작업장·부품 사진을 찍지 않습니다.', to: { all: true }, at: addDays(T, -2) + 'T08:00:00', by: 'u003',
      tr: { en: { t: 'Security check day — return drawing printouts', b: 'This Friday is security check day.\n- Return any drawing printouts at your workplace to your team leader before going home.\n- Only people with access rights may enter protected areas.\n- Do not take photos of the workshop or parts with your phone.' },
        vi: { t: 'Ngày kiểm tra bảo mật — nộp lại bản vẽ in', b: 'Thứ Sáu tuần này là ngày kiểm tra bảo mật.\n- Bản vẽ in để ở chỗ làm, hãy nộp lại cho tổ trưởng trước khi về.\n- Chỉ người có quyền mới được vào khu vực bảo vệ.\n- Không chụp ảnh xưởng hoặc sản phẩm bằng điện thoại.' },
        ne: { t: 'सुरक्षा जाँच दिन — छापिएका नक्सा फिर्ता', b: 'यो शुक्रबार सुरक्षा जाँच दिन हो।\n- काम गर्ने ठाउँमा राखेका छापिएका नक्सा घर जानुअघि टोली नेतालाई फिर्ता दिनुहोस्।\n- सुरक्षित क्षेत्रमा अनुमति भएका मानिस मात्र जान्छन्।\n- फोनले कारखाना वा पार्टपुर्जाको फोटो नखिच्नुहोस्।' } } },
    { id: 'n2', kind: 'notice', level: 'normal', title: '12월 정기 안전교육 안내', body: '12월 정기 안전교육을 아래와 같이 합니다.\n- 날짜: ' + addDays(T, 6) + ' 16:00~17:00\n- 장소: 2층 교육실\n- 내용: 공작기계 회전체 끼임 예방, 칩(쇳밥) 맨손 제거 금지, 보호구 착용\n외국인 직원은 모국어 교육자료를 함께 나눠 드립니다.', to: { all: true }, at: addDays(T, -3) + 'T09:10:00', by: 'u003',
      tr: { en: { t: 'December safety training', b: 'Monthly safety training will be held as follows.\n- Date: ' + addDays(T, 6) + ' 16:00–17:00\n- Place: Training room, 2nd floor\n- Topics: avoiding getting caught in rotating machine parts, never removing chips with bare hands, wearing protective gear\nForeign workers will also receive materials in their own language.' },
        vi: { t: 'Đào tạo an toàn định kỳ tháng 12', b: 'Buổi đào tạo an toàn tháng 12 như sau.\n- Ngày: ' + addDays(T, 6) + ' 16:00–17:00\n- Địa điểm: phòng đào tạo tầng 2\n- Nội dung: phòng tránh bị cuốn vào bộ phận quay của máy, không dùng tay không lấy phoi kim loại, đeo đồ bảo hộ\nCông nhân nước ngoài sẽ nhận thêm tài liệu bằng tiếng mẹ đẻ.' },
        ne: { t: 'डिसेम्बरको नियमित सुरक्षा तालिम', b: 'डिसेम्बरको सुरक्षा तालिम यसरी हुनेछ।\n- मिति: ' + addDays(T, 6) + ' 16:00–17:00\n- ठाउँ: दोस्रो तलाको तालिम कोठा\n- विषय: मेसिनको घुम्ने भागमा नफस्ने, धातुको धुलो (चिप) खाली हातले ननिकाल्ने, सुरक्षा सामग्री लगाउने\nविदेशी कामदारलाई आफ्नै भाषाको सामग्री पनि दिइनेछ।' } } },
    { id: 'n3', kind: 'order', level: 'normal', title: '퇴근 전 MCT 칩 청소·절삭유 확인', body: 'MCT·5축 가공반은 퇴근 전에 기계 안 칩(쇳밥)을 치우고 절삭유 양을 확인한 뒤 「완료했습니다」를 눌러 주세요.', to: { lines: ['L2'] }, due: T, at: T + 'T08:40:00', by: 'u005',
      tr: { en: { t: 'Clean MCT chips and check coolant before leaving', b: 'MCT/5-axis team: before going home, clean the chips inside the machine and check the coolant level, then tap "I finished it".' } } },
    { id: 'n4', kind: 'notice', level: 'normal', title: '연말 휴무 안내', body: '12월 31일(오후)과 1월 1일은 휴무입니다. 12월 31일은 12시에 작업을 마치고 대청소 뒤 퇴근합니다.', to: { all: true }, at: addDays(T, -1) + 'T13:00:00', by: 'u002', tr: {} },
    { id: 'n5', kind: 'order', level: 'normal', title: '디버링 보호구 착용 점검', body: '사상·검사반은 디버링 작업 때 보안경과 절단 방지 장갑을 꼭 쓰고, 낡은 것은 반장에게 바꿔 달라고 하세요.', to: { lines: ['L4'] }, due: addDays(T, 1), at: addDays(T, -1) + 'T08:30:00', by: 'u002',
      tr: { vi: { t: 'Kiểm tra đồ bảo hộ khi mài ba via', b: 'Tổ hoàn thiện và kiểm tra: khi làm sạch ba via phải đeo kính bảo hộ và găng tay chống cắt. Đồ cũ hãy báo tổ trưởng để đổi.' }, ne: { t: 'बर हटाउँदा सुरक्षा सामग्री जाँच', b: 'फिनिसिङ र जाँच टोली: बर हटाउँदा सुरक्षा चस्मा र काट्न नसक्ने पन्जा अनिवार्य लगाउनुहोस्। पुरानो भए टोली नेतालाई फेर्न भन्नुहोस्।' } } }
  ];
  N.forEach(function (n) { r.notice.push(n); });
  r._user.forEach(function (u, i) {
    if (u.role === 'ceo') return;
    var s = r.staff.find(function (x) { return x.id === u.staff; });
    if (i !== 8 && i !== 26 && rnd() < 0.88) r.nread.push({ id: 'n2_' + u.id, notice: 'n2', user: u.id, at: addDays(T, -2) + 'T08:' + p2(ri(10, 59)) + ':00', by: u.id });
    if (i !== 26 && rnd() < 0.75) r.nread.push({ id: 'n6_' + u.id, notice: 'n6', user: u.id, at: addDays(T, -2) + 'T09:' + p2(ri(10, 59)) + ':00', by: u.id });
    if (i !== 25 && i !== 26 && rnd() < 0.55) r.nread.push({ id: 'n1_' + u.id, notice: 'n1', user: u.id, at: T + 'T08:' + p2(ri(10, 59)) + ':00', by: u.id });
    if (rnd() < 0.6 && i !== 26) r.nread.push({ id: 'n4_' + u.id, notice: 'n4', user: u.id, at: T + 'T07:' + p2(ri(10, 59)) + ':00', by: u.id });
    if (s && s.ln === 'L4' && rnd() < 0.5) r.nread.push({ id: 'n5_' + u.id, notice: 'n5', user: u.id, at: T + 'T08:' + p2(ri(10, 59)) + ':00', by: u.id, done: rnd() < 0.5, doneAt: T + 'T09:00:00' });
  });
}

// 그날 작업반(또는 all) 숫자 모으기 — 마감·업무 현황이 같이 씀
function dayLine(d, ln, rr) {
  rr = rr || S.r;
  ['prod', 'att', 'staff'].forEach(function (c) { if (!rr[c]) rr[c] = []; });   // 빈 회사로 처음 열 때
  var inL = function (x) { return ln === 'all' || x.ln === ln; };
  var pr = rr.prod.filter(function (p) { return !p.del && p.date === d && inL(p); });
  var at2 = rr.att.filter(function (a) { return !a.del && a.date === d && a.in && inL(a); });
  var fr = at2.filter(function (a) { var s = rr.staff.find(function (x) { return x.id === a.staff; }); return s && s.foreign; }).length;
  var o = { hrs: 0, good: 0, bad: 0, pend: 0, delay: 0, n: pr.length, wos: {}, att: { in: at2.length, fr: fr } };
  pr.forEach(function (p) { o.hrs += +p.hrs || 0; o.good += +p.good || 0; o.bad += +p.bad || 0; o.delay += +p.delay || 0; if (!p.ok) o.pend++; o.wos[p.wo] = 1; });
  o.nwo = Object.keys(o.wos).length;
  return o;
}

// 수주·출하 예시 — 작업지시 로트를 수주에 묶고, 끝난 로트는 출하. 지난달 매출도 몇 건 (단가는 지어 낸 값)
function seedSales(r, T) {
  var PRICE = { 'SP-H2301': 1850000, 'SP-B1120': 980000, 'SP-F0450': 210000, 'SP-S0310': 145000, 'AP-C0712': 420000, 'AP-M0920': 1280000, 'SP-N0140': 2400000, 'SP-H2305': 1650000, 'PT-0003': 3500000, 'AP-B0333': 380000, 'SP-B1121': 980000 };
  r.sorder = r.sorder || []; r.ship = r.ship || [];
  if (!r.co || r.co) (r.cust || []).forEach(function (c, k) { if (c.bizno) return; c.bizno = '000-00-' + String(10001 + k).slice(1); c.ceo = '(가상 대표)'; c.addr = c.kind === '매출' ? '경상남도 (가상 주소)' : '경상남도 창원시 (가상 주소)'; c.bizType = '제조업'; c.bizItem = c.kind === '매출' ? '항공기·방산 부품' : c.kind === '외주' ? '열처리·표면처리' : '금속 소재'; c.person = '담당 ' + String.fromCharCode(44032 + k * 588).slice(0, 1) + '과장'; c.tel = '055-000-' + String(1000 + k * 11); c.terms = c.kind === '매출' ? '월말 마감 익월 말 현금' : '월말 마감 익월 15일'; });
  var mm = function (d) { return d.replace(/-/g, '').slice(2, 6); }, seq = {}, no = function (pre, d) { var k = pre + mm(d); seq[k] = (seq[k] || 0) + 1; return pre + '-' + mm(d) + '-' + String(seq[k]).padStart(3, '0'); };
  var woBy = function (n) { return r.wo.find(function (w) { return w.no === n; }); };
  var stamp = function (d) { return d + 'T10:00:00'; };
  // 지난달 매출 (이미 끝난 주문)
  var mon = function (back) { var d = pd(T); d.setDate(1); d.setMonth(d.getMonth() - back); return ymd(d).slice(0, 7); };
  [[3, 'cC01', 'SP-H2301', 10, 8], [3, 'cC02', 'SP-S0310', 60, 15], [3, 'cC03', 'AP-C0712', 20, 24], [2, 'cC01', 'SP-B1120', 16, 7], [2, 'cC02', 'SP-F0450', 50, 14], [2, 'cC03', 'AP-B0333', 30, 21], [2, 'cC01', 'SP-H2305', 12, 27],
   [1, 'cC01', 'SP-H2301', 12, 6], [1, 'cC02', 'SP-F0450', 60, 9], [1, 'cC03', 'AP-C0712', 20, 13], [1, 'cC02', 'SP-S0310', 80, 18], [1, 'cC01', 'SP-B1120', 20, 22], [1, 'cC03', 'AP-B0333', 30, 26],
   [0, 'cC02', 'SP-S0310', 40, 2], [0, 'cC03', 'AP-M0920', 8, 4], [0, 'cC01', 'SP-N0140', 6, 5]].forEach(function (y, k) {
    var x = y.slice(1), d = mon(y[0]) + '-' + p2(y[4]); if (d >= T) return;
    var it = r.item.find(function (i) { return i.code === x[1]; }); if (!it) return;
    var od = addDays(d, -35), so = { id: 'soH' + k, no: no('SO', od), cust: x[0], custPo: 'PO-' + (7000 + k * 13) + '(고객)', date: od, sec: it.sec || '일반', terms: ['출하검사 성적서', '밀시트 사본'], lines: [{ item: it.id, code: it.code, name: it.name, qty: x[2], price: PRICE[x[1]], due: d, wo: [] }], memo: '', at: stamp(od), by: 'u002' };
    r.sorder.push(so);
    var lot = 'LT' + d.replace(/-/g, '').slice(2) + '-H' + k;
    r.stockio.push({ id: 'sioHin' + k, date: addDays(d, -1), item: it.id, io: 'in', qty: x[2], lot: lot, ref: '생산 입고 (지난 로트)', at: stamp(addDays(d, -1)), by: 'u004' });
    var sh = { id: 'shH' + k, no: no('SH', d), so: so.id, cust: x[0], date: d, way: '직접 납품', lines: [{ li: 0, item: it.id, qty: x[2], price: PRICE[x[1]], lot: lot }], status: 'done', insp: { by: 'u008', at: stamp(d), res: '합격', chk: {} }, doneAt: stamp(d), at: stamp(d), by: 'u004' };
    r.ship.push(sh);
    r.stockio.push({ id: 'sioHout' + k, date: d, item: it.id, io: 'out', qty: x[2], lot: lot, ship: sh.id, ref: '출하 ' + sh.no, at: stamp(d), by: 'u004' });
  });
  // 이번 주문들 (작업지시와 연결)
  [['cC01', ['W26-201', 'W26-202'], -40, 'PO-A-2611-07(고객)'], ['cC02', ['W26-203', 'W26-204'], -30, 'B-26-0412(고객)'], ['cC03', ['W26-205', 'W26-206', 'W26-210'], -24, 'C-PO-1185(고객)'], ['cC04', ['W26-209'], -8, '시제 의뢰 D-03(고객)'], ['cC01', ['W26-207', 'W26-208', 'W26-211'], -15, 'PO-A-2612-02(고객)']].forEach(function (x, k) {
    var od = addDays(T, x[2]), ws = x[1].map(woBy).filter(Boolean);
    var so = { id: 'so' + (k + 1), no: no('SO', od), cust: x[0], custPo: x[3], date: od, sec: ws.some(function (w) { return w.sec === '대외비'; }) ? '대외비' : '일반', terms: x[0] === 'cC04' ? ['출하검사 성적서', '초도품 검사(FAI) 보고서', '3차원 측정 성적서'] : ['출하검사 성적서', '밀시트 사본', '적합성 확인서(CoC)'], lines: [], memo: x[0] === 'cC04' ? '시제품 — 초도품 검사 보고서 같이 제출' : '', at: stamp(od), by: 'u002' };
    ws.forEach(function (w, li) { so.lines.push({ item: w.item, code: w.code, name: w.name.replace(/ \(.+\)$/, ''), qty: w.qty, price: PRICE[w.code] || 0, due: w.due, wo: [w.id] }); w.so = so.id; w.soLine = li; });
    r.sorder.push(so);
  });
  // 끝난 로트 출하 — 가장 최근에 끝난 1건은 출하 준비 상태로 둠
  var done = r.wo.filter(function (w) { return w.status === 'done' && w.so; }).sort(function (a, b) { return a.doneAt < b.doneAt ? -1 : 1; });
  done.forEach(function (w, k) {
    var so = r.sorder.find(function (o) { return o.id === w.so; }), d = addDays(w.doneAt, 1) > T ? T : addDays(w.doneAt, 1), last = k === done.length - 1;
    var qty = (r.stockio.find(function (x) { return x.lot === w.lot && x.io === 'in'; }) || {}).qty || w.qty;
    var sh = { id: 'sh' + (k + 1), no: no('SH', d), so: so.id, cust: so.cust, date: d, way: '직접 납품', lines: [{ li: w.soLine, item: w.item, qty: qty, price: so.lines[w.soLine].price, lot: w.lot, wo: w.id }], status: last ? 'ready' : 'done', insp: last ? null : { by: 'u008', at: stamp(d), res: '합격', chk: {} }, memo: '', at: stamp(d), by: 'u004' };
    if (!last) { sh.doneAt = stamp(d); r.stockio.push({ id: 'sioSH' + k, date: d, item: w.item, io: 'out', qty: qty, lot: w.lot, ship: sh.id, ref: '출하 ' + sh.no, at: stamp(d), by: 'u004' }); }
    r.ship.push(sh);
  });
}

// 급여 예시: 개인별 기준(가족 수·고정 수당·생산직 비과세)과 지난달 전체 출퇴근 (작업일보 없이 출퇴근만)
function seedPay(r, T) {
  r.pay = r.pay || []; r.paymon = r.paymon || [];
  var rnd = (function () { var x = 77; return function () { x = (x * 16807) % 2147483647; return x / 2147483647; }; })();
  r.staff.forEach(function (s, i) {
    if (s.pay) return;
    var lead = /반장|공장장|과장|팀장/.test(s.pos || ''), al = { '식대': 200000 };
    if (lead) al['직책수당'] = /공장장/.test(s.pos) ? 300000 : 150000;
    if (!s.foreign && i % 4 === 1) al['자격수당'] = 50000;
    if (s.zone === '보호구역') al['보안수당'] = 50000;
    s.pay = { fam: s.foreign ? 1 : 1 + (i % 4), taxRate: 100, allow: al, prod: s.payType === 'hour' && ['L2', 'L3', 'L4'].indexOf(s.ln) >= 0 };
  });
  var first = (function () { var d = pd(T); d.setDate(1); d.setMonth(d.getMonth() - 1); return ymd(d); })(), have = {};
  (r.att || []).forEach(function (a) { have[a.staff + a.date] = 1; });
  var stop = addDays(T, -20);   // 지난 20일은 원래 예시 자료가 있음
  for (var d = first; d < stop; d = addDays(d, 1)) {
    var wd = dow(d); if (wd === 0 || wd === 6 || (r.cfg && (r.cfg.holidays || []).indexOf(d) >= 0)) continue;
    r.staff.forEach(function (s, i) {
      if (s.pos === '대표' || have[s.id + d] || (s.hire || '') > d) return;
      var id = 'atP' + d.replace(/-/g, '').slice(2) + s.id.slice(1);
      if (rnd() < 0.025) { r.att.push({ id: id, staff: s.id, date: d, leave: '연차', at: d + 'T08:00:00', by: 'u003' }); return; }
      var inM = 485 + Math.floor(rnd() * 24), ot = s.ln && rnd() < (s.ln === 'L2' ? 0.55 : 0.35) ? (rnd() < 0.25 ? 300 : 120) : 0, outM = s.ln ? 1050 + Math.floor(rnd() * 12) + ot : 1050 + Math.floor(rnd() * 30);
      var hm = function (x) { return String(Math.floor(x / 60) % 24).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
      r.att.push({ id: id, staff: s.id, date: d, ln: s.ln, in: d + 'T' + hm(inM), out: (outM >= 1440 ? addDays(d, 1) : d) + 'T' + hm(outM), at: d + 'T' + hm(inM) + ':00', by: 'u' + s.id.slice(1) });
    });
  }
}
