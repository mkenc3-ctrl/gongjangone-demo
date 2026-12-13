// 팩토리ONE © 2026 이상호 — 2단계 기본 설정·체험 자료 (BOM·품질·설비·안전·결재·일일보고)
// 체험 자료는 모두 지어 낸 값입니다. 설비 제조사·모델은 실제 회사 이름을 쓰지 않습니다.
// 법 기준이 들어간 값(교육 시간·보고 기한 등)은 「예시」 — 회사가 확인해 고칩니다.
'use strict';
function defaultCfg2() {
  return {
    cost: { labor: 32000, line: { L1: 15000, L2: 55000, L3: 38000, L4: 12000 }, ovh: 18, outDays: 7 },
    ncrSrc: ['공정', '수입 검사', '출하 검사', '고객 클레임', '외주처'],
    eqCheck: {
      'MCT·5축': ['절삭유 양·농도', '윤활유 양', '공압 압력', '척·클램프 상태', '칩 정리', '이상 소음·진동', '비상정지 작동', '안전문 연동'],
      'CNC 선반': ['절삭유 양·농도', '윤활유 양', '척 압력', '칩 정리', '이상 소음·진동', '비상정지 작동', '안전문 연동'],
      '측정기': ['기준구 확인(영점)', '정반 청결', '실내 온도 20±1℃', '프로브 상태'],
      '톱·세척·기타': ['덮개·방호장치', '이상 소음', '주변 청결'],
      '기타': []
    },
    safety: {
      note: '예시값 — 산업안전보건법 시행규칙 별표 4 기준으로 넣어 둔 값입니다. 법 개정·업종에 따라 다르니 회사가 확인해 고치세요.',
      eduField: 12, eduOffice: 6,
      eduKinds: ['정기교육', '채용 시 교육', '작업내용 변경 시 교육', '특별교육', '관리감독자 교육', '기타'],
      riskFreq: 5, riskSev: 4, riskMid: 6, riskHigh: 12,
      tbmTopics: ['회전체(주축·척) 끼임 주의 — 장갑 끼고 회전체 만지지 않기', '칩 제거는 설비를 멈춘 뒤 갈고리·솔로', '안전문 열고 가동 금지 — 연동장치 임의 해제 금지', '보안경·안전화 착용', '20kg 넘는 소재는 2인 작업·호이스트 사용', '절삭유로 바닥 미끄러움 — 바로 닦기', '공작물·공구 고정 확인 뒤 가동', '이상 소음·진동이 나면 바로 멈추고 반장에게', '세척제·절삭유 피부 접촉 주의 (물질안전보건자료 확인)', '지게차·대차 통로 비우기'],
      records: [{ name: '위험성평가 정기 평가', every: 365 }, { name: '안전보건관리체계 이행 점검 (반기)', every: 182 }, { name: '사업장 순회 점검', every: 30 }, { name: '소화기·비상구·비상조명 점검', every: 30 }, { name: '물질안전보건자료(MSDS) 게시·교육', every: 365 }, { name: '보호구 지급·상태 점검', every: 90 }, { name: '작업환경측정 (해당 시)', every: 182 }, { name: '특수건강진단 (해당 시)', every: 365 }],
      recNote: '예시 항목입니다. 50인 미만 사업장도 위험성평가·안전보건교육 의무가 있고, 상시 5인 이상이면 중대재해처벌법 의무도 있습니다. 회사 설비·유해물질에 맞게 「항목 고치기」로 바꾸세요.',
      accNote: '예시 안내 — 사망 또는 3일 이상 휴업이 필요한 재해는 1개월 안에 산업재해조사표를 관할 지방고용노동관서에 냅니다(산업안전보건법 시행규칙 제73조). 중대재해는 지체 없이 보고합니다. 회사가 확인해 따르세요.'
    },
    appr: { lines: { '휴가': ['lead', 'fm'], '구매 요청': ['lead', 'fm'], '지출결의': ['adm', 'fm'], '일반 기안': ['fm', 'ceo'] }, ceoOver: 1000000 }
  };
}

function seedStage2(r, T) {
  var x0 = 991; var rnd = function () { x0 = (x0 * 16807) % 2147483647; return x0 / 2147483647; }, ri = function (a, b) { return a + Math.floor(rnd() * (b - a + 1)); };
  var st = function (d, h, m) { return d + 'T' + p2(h) + ':' + p2(m || 0) + ':00'; };
  var hol = function (d) { var w = new Date(d + 'T00:00:00').getDay(); return w === 0 || w === 6; };
  var wdays = function (n) { var a = [], d = T; while (a.length < n) { d = addDays(d, -1); if (!hol(d)) a.push(d); } return a; };
  var sid = function (name) { return (r.staff.find(function (s) { return s.name === name; }) || {}).id || ''; }, uOf = function (s) { return 'u' + s.slice(1); };
  var cfg2 = defaultCfg2();
  var item = function (code) { return r.item.find(function (i) { return i.code === code; }); };
  ['bom', 'ncr', 'insp', 'fai', 'equip', 'eqcheck', 'eqfail', 'tbm', 'risk', 'sedu', 'acc', 'srec', 'appr', 'dreport'].forEach(function (k) { r[k] = r[k] || []; });

  /* BOM·외주 단가·소재 출고 */
  if (!r.bom.length) {
    var tpl = { '5축 가공품': 'plate', '선반 가공품': 'bar', '시제품(초도품)': 'plate' }, heli = r.item.find(function (i) { return i.name === '헬리코일 인서트' && /^M5/.test(i.spec); }), pack = r.item.find(function (i) { return i.kind === '포장재' && /VCI/.test(i.name); });
    var outP = { '열처리': 6500, '표면처리(아노다이징)': 9000, '표면처리(부동태)': 5500 };
    var seen = {};
    r.wo.forEach(function (w) {
      if (seen[w.code]) return; seen[w.code] = 1;
      var raw = r.item.find(function (i) { return i.kind === '원자재' && i.name.indexOf(w.mat) === 0 && i.name.indexOf(tpl[w.kind] === 'bar' ? '환봉' : '판재') > 0; }) || r.item.find(function (i) { return i.kind === '원자재' && i.name.indexOf(w.mat) === 0; });
      var parts = []; if (raw) parts.push({ item: raw.id, qty: tpl[w.kind] === 'bar' ? 0.1 : 0.2, memo: tpl[w.kind] === 'bar' ? '환봉 1본에서 10개' : '판재 1장에서 5개' });
      if (heli && /하우징|마운트|브래킷/.test(w.name)) parts.push({ item: heli.id, qty: 4, memo: '나사부 보강' }); if (pack) parts.push({ item: pack.id, qty: 1, memo: '개별 포장' });
      var steps = (S && S.cfg && S.cfg.stepTpl ? S.cfg.stepTpl : defaultCfg().stepTpl)[w.kind].map(function (s) { if (s[1] === 'OUT') { var v = /열처리/.test(s[0]) ? 'cV06' : 'cV07'; return { name: s[0], ln: 'OUT', vendor: v, outPrice: outP[s[0]] || 7000 }; } return { name: s[0], ln: s[1], setup: Math.max(0.5, Math.round(s[2] / 4 * 2) / 2), cyc: Math.round(s[2] * 2.2) }; });
      r.bom.push({ id: 'bom' + w.code.replace(/[^A-Za-z0-9]/g, ''), code: w.code, item: w.item, ver: '1', memo: '체험용 예시 BOM', parts: parts, steps: steps, at: T + 'T08:00:00', by: 'u006' });
    });
    var bal = {}; r.stockio.forEach(function (x) { bal[x.item] = (bal[x.item] || 0) + (x.io === 'in' ? +x.qty : -x.qty); });
    r.wo.forEach(function (w, k) {
      var b = r.bom.find(function (b2) { return b2.code === w.code; }); if (!b) return;
      (w.steps || []).forEach(function (s) { var bs = b.steps.find(function (q) { return q.name === s.name; }); if (s.ln === 'OUT' && bs) { s.vendor = s.vendor || bs.vendor; s.outPrice = bs.outPrice; if (s.done) { s.sent = s.sent || addDays(s.doneAt || T, -4); s.outCost = Math.round(bs.outPrice * (+s.good || w.qty)); } } });
      if (w.status === 'wait' || !b.parts[0] || !w.start || w.start > T) return;
      var p = b.parts[0], q = Math.ceil(w.qty * p.qty), raw2 = r.item.find(function (i) { return i.id === p.item; }) || {};
      if ((bal[p.item] || 0) < q) { r.stockio.push({ id: 'sioB2in' + k, date: addDays(w.start, -2), item: p.item, io: 'in', qty: q, price: raw2.price, lot: w.matLot || 'HT' + ri(10000, 99999), cert: '밀시트 MS-' + ri(1000, 9999), vendor: raw2.vendor, ref: '입고', at: st(addDays(w.start, -2), 10), by: 'u004' }); bal[p.item] = (bal[p.item] || 0) + q; }
      r.stockio.push({ id: 'sioB2out' + k, date: w.start, item: p.item, io: 'out', qty: q, lot: w.matLot || '', wo: w.id, price: raw2.price, ref: '소재 출고 ' + w.no, ln: 'L2', at: st(w.start, 8, 40), by: 'u004' }); bal[p.item] -= q;
      w.matIssued = w.start;
    });
  }

  /* 설비 */
  if (!r.equip.length) {
    var kindOf = function (n) { return /MCT|5축/.test(n) ? 'MCT·5축' : /선반/.test(n) ? 'CNC 선반' : /측정기|정반/.test(n) ? '측정기' : /밴드쏘|세척기/.test(n) ? '톱·세척·기타' : '기타'; };
    var mk = { 'MCT·5축': ['국내 A사', '해외 B사'], 'CNC 선반': ['국내 A사', '국내 C사'], '측정기': ['해외 D사'], '톱·세척·기타': ['국내 E사'], '기타': [''] }, n = 0;
    r._line.forEach(function (l) { (l.eqs || []).forEach(function (nm) { n++; var k = kindOf(nm), pm = { 'MCT·5축': 90, 'CNC 선반': 90, '측정기': 180, '톱·세척·기타': 180 }[k] || 0; r.equip.push({ id: 'eq' + String(n).padStart(3, '0'), code: 'EQ-' + String(n).padStart(3, '0'), name: nm, ln: l.id, kind: k, maker: mk[k][n % mk[k].length], model: k === '기타' ? '' : '예시 모델 ' + (100 + n * 7), year: k === '기타' ? '' : String(ri(2012, 2024)), installed: '', pmEvery: pm, lastPm: pm ? addDays(T, -ri(20, pm + 12)) : '', status: 'run', at: T + 'T07:00:00', by: 'u002' }); }); });
    var eqN = function (nm) { return (r.equip.find(function (e) { return e.name === nm; }) || {}).id; };
    var leadOf = function (ln) { var l = r._line.find(function (x) { return x.id === ln; }); return l ? l.lead : ''; };
    wdays(10).concat([T]).forEach(function (d) { r.equip.forEach(function (e) { if (!cfg2.eqCheck[e.kind] || !cfg2.eqCheck[e.kind].length) return; if (d === T && e.ln !== 'L2') return; var items = {}, ng = 0; cfg2.eqCheck[e.kind].forEach(function (k) { var ok = rnd() > 0.02; items[k] = ok; if (!ok) ng++; }); r.eqcheck.push({ id: 'ec' + d.replace(/-/g, '') + e.id, eq: e.id, date: d, items: items, ng: ng, memo: ng ? '보충·정리함' : '', staff: leadOf(e.ln), at: st(d, 8, 35 + ri(0, 15)) }); }); });
    var F = [
      [-38, '5축 MCT 2호기', '주축 회전 때 이상음, 가공면 떨림', 1, 'done', 1380, '주축 베어링 마모', '주축 베어링 교체·주축 정렬', '', '제조사 A/S', '주축 베어링 세트', 3800000],
      [-26, '수직 MCT 1호기', '공구 교환(ATC) 에러로 멈춤', 1, 'done', 95, '공구 매거진 위치 센서 오염', '센서 청소·원점 재설정', 's005', '', '', 0],
      [-17, 'CNC 선반 2호기', '척 물림 압력 떨어짐', 1, 'done', 140, '유압 실린더 실 손상', '실 교체', 's007', '', '유압 실 키트', 85000],
      [-9, '3차원 측정기', '프로브 충돌 — 측정값 튐', 1, 'done', 960, '측정 프로그램 경로 오류로 충돌', '스타일러스 교체·교정 확인', '', '측정기 대리점', '스타일러스', 650000],
      [-2, '밴드쏘', '톱날 끊어짐', 1, 'repair', 0, '', '', '', '', '', 0],
      [0, '복합 선반', '절삭유 펌프에서 소리가 큼', 0, 'open', 0, '', '', '', '', '', 0]
    ];
    F.forEach(function (f, k) {
      var d = addDays(T, f[0]), e = eqN(f[1]); if (!e) return; var at = st(d, 9 + k % 5, 10 * k % 60), by = f[0] === 0 ? sid('Pham Minh Tuan') || sid('류대성') : r.staff.find(function (s) { return s.ln === (r.equip.find(function (q) { return q.id === e; }) || {}).ln && /반장|팀장/.test(s.pos); }).id;
      var x = { id: 'efS' + k, no: 'BD-' + d.replace(/-/g, '').slice(2, 6) + '-' + String(k + 1).padStart(3, '0'), eq: e, at: at, stop: !!f[3], symptom: f[2], by: uOf(by), staff: by, status: f[4] };
      if (f[4] !== 'open') x.repair = { start: at.slice(0, 16) };
      if (f[4] === 'done') { var end = new Date(new Date(at).getTime() + f[5] * 60000); x.repair = { start: at.slice(0, 16), down: at.slice(0, 16), end: end.getFullYear() + '-' + p2(end.getMonth() + 1) + '-' + p2(end.getDate()) + 'T' + p2(end.getHours()) + ':' + p2(end.getMinutes()), cause: f[6], memo: f[7], by: f[8], vendor: f[9], parts: f[10], cost: f[11] }; x.downMin = f[5]; }
      r.eqfail.push(x);
    });
  }

  /* 품질: 부적합·검사·초도품 */
  if (!r.ncr.length) {
    var bads = r.prod.filter(function (p) { return +p.bad > 0 && p.date >= addDays(T, -25); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var pickB = [bads[0], bads[Math.floor(bads.length / 3)], bads[Math.floor(bads.length * 2 / 3)], bads[bads.length - 1]].filter(Boolean);
    var A = [['closed', '공구 마모로 치수 변화 — 난삭재 공구 수명 관리 없음', '재작업', '해당 로트 전수 측정, 불량 재가공', '티타늄 정삭 엔드밀 60분마다 교체·교체 기록표', '다음 로트 5개 측정 이상 없음'], ['act', '클램프 위치가 도면 기준면과 달라 형상 공차 초과', '폐기', '클램프 지그 위치 표시', '지그에 기준면 맞춤 핀 추가', ''], ['act', '디버링 공구로 모서리 찍힘', '재작업', '보호 캡 사용', '디버링 작업 표준 사진 게시', ''], ['open', '', '', '', '', '']];
    pickB.forEach(function (p, k) { var w = r.wo.find(function (x) { return x.id === p.wo; }) || {}, a = A[k]; var n = { id: 'ncS' + k, no: 'NCR-' + p.date.replace(/-/g, '').slice(2, 6) + '-' + String(k + 1).padStart(3, '0'), date: p.date, src: '공정', prod: p.id, wo: p.wo, code: w.code, lot: w.lot, ln: p.ln, step: p.stepName, qty: p.bad, type: p.badType || '치수 불량(공차 초과)', desc: (p.badType || '불량') + ' ' + p.bad + '개 — ' + p.stepName + ' 공정에서 발견', finder: p.staff, status: a[0], cause: a[1], disp: a[2] || p.badAct, dispQty: p.bad, action: a[3], prevent: a[4], owner: a[0] === 'open' ? '' : 's008', due: addDays(p.date, 10), cost: a[2] === '폐기' ? 420000 : 0, at: st(p.date, 16) }; if (a[0] === 'closed') { n.closedBy = 'u002'; n.closedAt = st(addDays(p.date, 6), 17); n.effect = a[5]; } r.ncr.push(n); });
    var rawIn = r.stockio.filter(function (x) { return x.io === 'in' && x.cert && x.date >= addDays(T, -30); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    rawIn.forEach(function (x, k) { if (k >= rawIn.length - 2) return; var bad = k === 1; r.insp.push({ id: 'ipS' + k, date: x.date, kind: '수입', sio: x.id, item: x.item, lot: x.lot, vendor: x.vendor, qty: x.qty, sample: Math.min(x.qty, 2), res: bad ? '불합격' : '합격', memo: bad ? '밀시트 경도값이 주문 규격 밖 — 공급처 반품 요청' : '밀시트 성분·경도 확인, 외관·치수 이상 없음', by: 'u008', at: st(x.date, 14), ncr: bad ? 'ncS9' : '' }); if (bad) r.ncr.push({ id: 'ncS9', no: 'NCR-' + x.date.replace(/-/g, '').slice(2, 6) + '-009', date: x.date, src: '수입 검사', code: (r.item.find(function (i) { return i.id === x.item; }) || {}).code, lot: x.lot, qty: x.qty, type: '재료 결함', desc: '밀시트 경도값이 주문 규격 밖', status: 'closed', cause: '공급처 열처리 조건 오류', disp: '반품(공급처)', dispQty: x.qty, action: '공급처 반품·재입고 요청', prevent: '이 공급처 다음 3회 입고는 경도 직접 측정', owner: 's003', due: addDays(x.date, 7), closedBy: 'u002', closedAt: st(addDays(x.date, 5), 15), effect: '재입고분 경도 측정 합격', finder: 's024', at: st(x.date, 14) }); });
    r.wo.filter(function (w) { return w.status === 'run'; }).slice(0, 5).forEach(function (w, k) { r.insp.push({ id: 'ipP' + k, date: addDays(T, -k - 1), kind: '공정', wo: w.id, item: w.item, lot: w.lot, qty: 5, sample: 5, res: '합격', memo: '정삭 뒤 주요 치수 5개 측정', by: 'u008', at: st(addDays(T, -k - 1), 15) }); });
    var mkF = function (id, w, no, d, why, meas, ok) { var ch = [[1, '전체 길이', 120, -0.05, 0.05, '디지털 버니어 캘리퍼스'], [2, '구멍 Ø12H7', 12, 0, 0.018, '삼점식 내경 측정기'], [3, '구멍 위치 (기준 A)', 35, -0.02, 0.02, '3차원 측정기'], [4, '평면도', 0, 0, 0.02, '3차원 측정기'], [5, '표면 거칠기 Ra', 0, 0, 1.6, '조도계'], [6, '나사 M5 (게이지)', '', '', '', '나사 게이지'], [7, '외관 (버·찍힘)', '', '', '', '육안']]; return { id: id, no: no, date: d, wo: w.id, code: w.code, lot: w.lot, dwg: 'DWG-' + w.code, rev: 'A', why: why, chars: ch.map(function (c, k) { return { bal: String(c[0]), name: c[1], kind: c[2] === '' ? 'ok' : 'num', nom: c[2], lo: c[3], hi: c[4], tool: c[5], meas: meas[k] == null ? '' : meas[k] }; }), by: 'u008', okBy: ok ? 'u002' : '', okAt: ok ? st(d, 17) : '', at: st(d, 16) }; };
    var wF = r.wo.find(function (w) { return w.no === 'W26-209'; }), wF2 = r.wo.find(function (w) { return w.no === 'W26-206'; });
    if (wF2) r.fai.push(mkF('faS1', wF2, 'FAI-' + wF2.start.replace(/-/g, '').slice(2, 6) + '-001', addDays(wF2.start, 3), '신규 품번', ['120.02', '12.009', '35.004', '0.008', '0.8', '이상 없음', '이상 없음'], true));
    if (wF) r.fai.push(mkF('faS2', wF, 'FAI-' + T.replace(/-/g, '').slice(2, 6) + '-002', T, '신규 품번', ['119.98', '12.021', '35.011', '', '', '', ''], false));
  }

  /* 안전 */
  if (!r.risk.length) {
    [['5축 MCT 소재 장착', '25kg 소재 수작업 장착 중 허리 부상·발 끼임', '호이스트 없음', 4, 3, '호이스트 설치, 20kg 넘는 소재 2인 작업', 's002', -20, 1], ['CNC 선반 작업', '회전하는 척에 장갑·소매 말려 들어감', '장갑 끼고 칩 제거', 3, 4, '회전체 근처 장갑 금지·칩 갈고리 비치, TBM 매일', 's007', 14, 0], ['MCT 가공', '안전문 연동 해제 상태로 가동', '측정하려고 연동 임시 해제', 2, 4, '연동 해제 열쇠 반장 보관, 해제 기록', 's005', 7, 0], ['절삭유 사용 구역', '바닥 절삭유로 미끄러짐', '칩·절삭유 튐', 4, 2, '미끄럼 방지 매트, 청소 주기 2시간', 's005', -40, 1], ['세척기', '세척제 피부 접촉·흡입', '보호장갑 미착용', 3, 2, '내화학 장갑 비치·물질안전보건자료 게시', 's008', 21, 0], ['밴드쏘', '톱날 파손 때 파편', '톱날 덮개 일부 없음', 2, 3, '덮개 보수', 's005', 3, 0], ['측정실', '정반 위 중량물 낙하', '', 1, 2, '', '', 0, 0], ['지게차 통로', '대차·지게차와 사람 충돌', '통로에 자재 적치', 3, 3, '통로 선 다시 긋기·적치 금지 표시', 's002', -10, 1]].forEach(function (x, k) { var o = { id: 'rkS' + k, date: addDays(T, -60), process: x[0], hazard: x[1], cause: x[2], freq: x[3], sev: x[4], measure: x[5], owner: x[6], due: x[6] ? addDays(T, x[7]) : '', at: st(addDays(T, -60), 10) }; if (x[8]) { o.done = true; o.doneAt = addDays(T, x[7] - 3); o.doneMemo = '대책 시행'; o.after = { freq: 1, sev: x[4] }; } r.risk.push(o); });
    var mat = {
      ko: '1. 회전하는 주축·척 근처에서는 장갑을 끼지 않습니다.\n2. 칩은 설비를 멈춘 뒤 갈고리·솔로 치웁니다.\n3. 안전문을 연 채로 가동하지 않습니다. 연동장치를 임의로 풀지 않습니다.\n4. 이상한 소리·진동이 나면 바로 멈추고 반장에게 알립니다.',
      vi: '1. Không đeo găng tay gần trục chính, mâm cặp đang quay.\n2. Dọn phoi bằng móc, chổi sau khi dừng máy.\n3. Không chạy máy khi cửa an toàn mở. Không tự ý tháo khóa liên động.\n4. Có tiếng lạ hoặc rung thì dừng máy ngay và báo tổ trưởng.',
      ne: '१. घुमिरहेको स्पिन्डल र चकको नजिक पन्जा नलगाउनुहोस्।\n२. मेसिन रोकेपछि मात्र हुक वा ब्रसले चिप सफा गर्नुहोस्।\n३. सुरक्षा ढोका खोलेर मेसिन नचलाउनुहोस्। इन्टरलक आफैं नखोल्नुहोस्।\n४. अनौठो आवाज वा कम्पन भए तुरुन्त रोकेर टोली प्रमुखलाई भन्नुहोस्।',
      en: '1. Do not wear gloves near a rotating spindle or chuck.\n2. Remove chips with a hook or brush only after stopping the machine.\n3. Never run the machine with the safety door open. Do not bypass the interlock.\n4. If you hear strange noise or vibration, stop at once and tell your team leader.'
    };
    var field = r.staff.filter(function (s) { return s.ln && s.status === 'on'; }), all = r.staff.filter(function (s) { return s.status === 'on' && s.pos !== '대표'; });
    var h1 = T.slice(5, 7) <= '06' ? T.slice(0, 4) + '-01-' : T.slice(0, 4) + '-07-';
    [[h1 + '20', '정기교육', '회전체 끼임 예방·안전문', 4, 'all', mat, 1], [addDays(T, -80), '정기교육', '화재·비상 대피·소화기 사용', 4, 'all', { ko: '1. 불이 나면 「불이야」 외치고 비상벨을 누릅니다.\n2. 소화기는 안전핀 뽑기 → 불 쪽으로 → 손잡이 누르기.\n3. 대피는 비상구 표시를 따라 모이는 곳(정문 앞)으로.', vi: '1. Có cháy thì hô to và bấm chuông báo động.\n2. Bình chữa cháy: rút chốt → hướng vào lửa → bóp tay cầm.\n3. Thoát theo biển lối thoát, tập trung trước cổng chính.', ne: '१. आगो लागे "आगो" भनेर कराउनुहोस् र घण्टी थिच्नुहोस्।\n२. अग्निनियन्त्रक: पिन निकाल्नुहोस् → आगोतिर → ह्यान्डल थिच्नुहोस्।\n३. निकास चिन्ह पछ्याएर मूल ढोका अगाडि भेला हुनुहोस्।', en: '1. If there is a fire, shout and press the alarm.\n2. Extinguisher: pull the pin, aim at the fire, squeeze the handle.\n3. Follow exit signs to the meeting point in front of the main gate.' }, 1], [addDays(T, -40), '정기교육', '중량물 취급·보호구', 4, 'field', { ko: '1. 20kg 넘는 소재는 2인 작업 또는 호이스트를 씁니다.\n2. 안전화·보안경은 현장에서 항상 착용합니다.\n3. 허리를 굽히지 말고 무릎을 굽혀 듭니다.', vi: '1. Phôi trên 20kg làm 2 người hoặc dùng palăng.\n2. Luôn mang giày bảo hộ, kính bảo hộ trong xưởng.\n3. Nâng bằng cách gập gối, không cúi lưng.', en: '1. Use two people or the hoist for material over 20kg.\n2. Always wear safety shoes and glasses on the floor.\n3. Lift by bending your knees, not your back.' }, 1], [addDays(T, -3), '정기교육', '절삭유·세척제 취급 (물질안전보건자료)', 2, 'field', { ko: '1. 절삭유·세척제가 피부에 닿으면 물로 씻습니다.\n2. 세척기에서는 내화학 장갑을 낍니다.\n3. 물질안전보건자료는 측정실 옆 게시판에 있습니다.', vi: '1. Dầu cắt gọt, chất tẩy rửa dính da thì rửa ngay bằng nước.\n2. Đeo găng tay chống hóa chất ở máy rửa.\n3. Bảng MSDS ở cạnh phòng đo.', ne: '१. कटिङ तेल वा सफा गर्ने रसायन छालामा लागे पानीले धुनुहोस्।\n२. धुने मेसिनमा रसायनरोधी पन्जा लगाउनुहोस्।\n३. MSDS मापन कोठा छेउको सूचना पाटीमा छ।', en: '1. Wash with water if cutting oil or cleaner touches your skin.\n2. Wear chemical gloves at the washer.\n3. MSDS sheets are on the board next to the measuring room.' }, 0]].forEach(function (e, k) {
      var tg = e[4] === 'field' ? field : all, att = [];
      tg.forEach(function (s, j) { if (e[6] || j % 3) att.push({ staff: s.id, at: st(e[0] > T ? T : e[0], 16, j % 50), lang: s.lang || 'ko' }); });
      if (!e[6]) att = att.filter(function (a) { return a.staff !== sid('Nguyen Van Hung') && a.staff !== sid('Ram Bahadur Thapa'); });
      r.sedu.push({ id: 'seS' + k, date: e[0] > T ? T : e[0], kind: e[1], title: e[2], hours: e[3], target: e[4], teacher: '박상철 공장장', mat: e[5], att: att, at: st(e[0] > T ? T : e[0], 9) });
    });
    var topics = cfg2.safety.tbmTopics;
    wdays(9).concat([T]).forEach(function (d, k) { r._line.forEach(function (l, j) { if (d === T && l.id === 'L3') return; if (!l.lead) return; var ack = r.att.filter(function (a) { return a.date === d && a.in && a.ln === l.id; }).map(function (a) { return a.staff; }); if (d === T) ack = ack.filter(function (s) { return s !== sid('Nguyen Van Hung') && s !== sid('Ram Bahadur Thapa'); }); r.tbm.push({ id: 'tbm' + d.replace(/-/g, '') + l.id, date: d, ln: l.id, leader: l.lead, topics: [topics[(k + j) % topics.length], topics[(k + j + 3) % topics.length]], memo: d === T && l.id === 'L2' ? '밴드쏘 톱날 수리 중 — 소재 절단은 반장 확인 뒤' : '', ack: ack.map(function (s) { return { staff: s, at: st(d, 8, 32) }; }), at: st(d, 8, 30) }); }); });
    [[-33, '아차사고', 'CNC 선반 1호기 앞', '척 돌아가는 중 칩 걷다가 장갑이 끌려 들어갈 뻔함', '', 0, '회전체 근처 장갑 금지 TBM·칩 갈고리 비치'], [-19, '아차사고', '자재창고 통로', '대차에 실은 환봉이 굴러 떨어짐 (다친 사람 없음)', '', 0, '대차 고정 띠 비치'], [-12, '경상(치료)', '디버링 작업대', '버 제거 중 손가락 베임 — 사내 응급처치', 's024', 0, '절단 방지 장갑 지급'], [-4, '아차사고', '5축 MCT 2호기', '소재 장착 중 미끄러져 발 옆으로 떨어짐', '', 0, '']].forEach(function (a, k) { r.acc.push({ id: 'acS' + k, date: addDays(T, a[0]), kind: a[1], place: a[2], desc: a[3], staff: a[4], lost: a[5], action: a[6], by: k === 3 ? '' : 'u00' + (5 + k), anon: k === 3, at: st(addDays(T, a[0]), 11) }); });
    [['사업장 순회 점검', -26, '통로 적치 2곳 정리'], ['소화기·비상구·비상조명 점검', -24, '소화기 압력 정상, 비상구 앞 적치 없음'], ['보호구 지급·상태 점검', -70, '안전화 5켤레 교체'], ['위험성평가 정기 평가', -60, '8개 요인 평가'], ['안전보건관리체계 이행 점검 (반기)', -150, '반기 점검 회의']].forEach(function (x, k) { r.srec.push({ id: 'srS' + k, item: x[0], date: addDays(T, x[1]), memo: x[2], by: 'u003', at: st(addDays(T, x[1]), 15) }); });
  }

  /* 결재·일일보고 */
  if (!r.appr.length) {
    var ng = sid('Nguyen Van Hung'), lineU = { L1: 'u006', L2: 'u005', L3: 'u007', L4: 'u008' }, pk = function (c) { return item(c) || r.item.find(function (i) { return i.kind === '공구'; }); };
    var tl = r.item.filter(function (i) { return i.kind === '공구'; }).slice(0, 3);
    var A2 = [
      { id: 'apS1', no: 'AP-S-001', kind: '휴가', by: uOf(ng), at: st(addDays(T, -1), 17, 20), status: 'wait', title: 'Nguyen Van Hung 연차 ' + addDays(T, 9), body: '가족 행사', leave: { type: '연차', from: addDays(T, 9), to: addDays(T, 9), days: 1, staff: ng }, line: [{ u: 'u005', role: 'lead', st: '', at: '', memo: '' }, { u: 'u002', role: 'fm', st: '', at: '', memo: '' }] },
      { id: 'apS2', no: 'AP-S-002', kind: '구매 요청', by: 'u005', at: st(T, 8, 50), status: 'wait', urgent: true, title: '5축 정삭용 엔드밀 보충', body: '티타늄 로트(W26-211) 시작 전 보충 필요', items: tl.map(function (i, k) { return { name: i.name + ' ' + (i.spec || ''), item: i.id, qty: 10 - k * 3, price: i.price }; }), line: [{ u: 'u002', role: 'fm', st: '', at: '', memo: '' }] },
      { id: 'apS3', no: 'AP-S-003', kind: '지출결의', by: 'u004', at: st(addDays(T, -2), 10), status: 'wait', title: '5축 MCT 2호기 주축 베어링 수리비', body: '고장 BD 기록 참고, 제조사 A/S 청구', items: [{ name: '주축 베어링 교체·정렬 (A/S)', item: '', qty: 1, price: 3800000 }], line: [{ u: 'u003', role: 'adm', st: 'ok', at: st(addDays(T, -2), 13), memo: '' }, { u: 'u002', role: 'fm', st: 'ok', at: st(addDays(T, -1), 9), memo: '수리 완료 확인' }, { u: 'u001', role: 'ceo', st: '', at: '', memo: '' }] },
      { id: 'apS4', no: 'AP-S-004', kind: '휴가', by: 'u013', at: st(addDays(T, -12), 9), status: 'ok', doneAt: st(addDays(T, -11), 10), attDone: true, title: '조현우 반차(오전) ' + addDays(T, -6), body: '병원', leave: { type: '반차(오전)', from: addDays(T, -6), to: addDays(T, -6), days: 0.5, staff: 's013' }, line: [{ u: 'u005', role: 'lead', st: 'ok', at: st(addDays(T, -12), 11), memo: '' }, { u: 'u002', role: 'fm', st: 'ok', at: st(addDays(T, -11), 10), memo: '' }] },
      { id: 'apS5', no: 'AP-S-005', kind: '구매 요청', by: 'u007', at: st(addDays(T, -8), 14), status: 'no', title: '선반용 고압 절삭유 장치', body: '', items: [{ name: '고압 절삭유 장치', item: '', qty: 1, price: 6200000 }], line: [{ u: 'u002', role: 'fm', st: 'no', at: st(addDays(T, -7), 9), memo: '내년 설비 계획에 넣어 대표 보고 예정' }, { u: 'u001', role: 'ceo', st: '', at: '', memo: '' }] },
      { id: 'apS6', no: 'AP-S-006', kind: '일반 기안', by: 'u003', at: st(addDays(T, -5), 11), status: 'ok', doneAt: st(addDays(T, -4), 16), title: '외국인 직원 한국어 교실 (주 1회)', body: '퇴근 뒤 1시간, 사내 교육실, 강사비 월 40만 원', line: [{ u: 'u002', role: 'fm', st: 'ok', at: st(addDays(T, -5), 15), memo: '' }, { u: 'u001', role: 'ceo', st: 'ok', at: st(addDays(T, -4), 16), memo: '좋습니다' }] }
    ];
    A2.forEach(function (x) { if (x.leave && x.attDone) { var d = x.leave.from, a = r.att.find(function (q) { return q.staff === x.leave.staff && q.date === d; }); if (a) { a.leave = x.leave.type; a.memo = '결재 ' + x.no; } } r.appr.push(x); });
    var yd = wdays(1)[0];
    var auto = function (d, ln) { var ps = r.prod.filter(function (p) { return p.date === d && (!ln || p.ln === ln); }), x = { ln: ln || '', good: 0, bad: 0, hrs: 0, delay: 0, n: ps.length, inN: r.att.filter(function (a) { return a.date === d && a.in && (!ln || a.ln === ln); }).length, lv: 0, mem: r.staff.filter(function (s) { return s.status === 'on' && s.pos !== '대표' && (!ln || s.ln === ln); }).length, down: 0, ncr: 0, done: [] }; ps.forEach(function (p) { x.good += +p.good || 0; x.bad += +p.bad || 0; x.hrs += +p.hrs || 0; x.delay += +p.delay || 0; }); x.hrs = Math.round(x.hrs * 10) / 10; return x; };
    [['L2', 'u005', 'W26-208 5축 정삭 진행, W26-211 소재 준비', '밴드쏘 톱날 파손으로 절단 2시간 지연', '', 'W26-211 황삭 시작'], ['L3', 'u007', 'W26-210 선반 1차 진행', '', '', 'W26-210 2차 들어감'], ['L4', 'u008', '출하 검사 2건, 초도품 W26-209 측정 준비', '', '3차원 측정기 프로브 예비품 1세트 구매 여부', '초도품 측정']].forEach(function (x, k) { r.dreport.push({ id: 'dr' + yd.replace(/-/g, '') + x[1], date: yd, by: x[1], role: 'lead', to: 'fm', did: x[2], issue: x[3], ask: x[4], next: x[5], auto: auto(yd, x[0]), sent: st(yd, 17, 20 + k * 5), reads: [{ u: 'u002', at: st(yd, 17, 50), memo: k === 2 ? '대표 보고에 넣겠습니다' : '' }] }); });
    r.dreport.push({ id: 'dr' + yd.replace(/-/g, '') + 'u002', date: yd, by: 'u002', role: 'fm', to: 'ceo', did: '반장 보고 3건 정리. 납기 위험 없음', issue: '밴드쏘 톱날 파손 — 오늘 수리', ask: '3차원 측정기 프로브 예비품 구매 (약 65만 원) 승인 부탁드립니다', next: 'W26-209 초도품 검사', urgent: false, auto: auto(yd, ''), sent: st(yd, 18, 5), reads: [] });
    if (new Date().getHours() >= 12) r.dreport.push({ id: 'dr' + T.replace(/-/g, '') + 'u005', date: T, by: 'u005', role: 'lead', to: 'fm', did: '오전 W26-211 황삭 시작', issue: '복합 선반 절삭유 펌프 소음 신고 들어옴 (L3)', ask: '', next: '', urgent: true, auto: auto(T, 'L2'), sent: st(T, 12, 10), reads: [] });
  }
}

// 대외비 문서 대장 체험 자료 (제목·번호 모두 가상)
function seedSec(r, T) {
  r.secdoc = []; r.secmov = []; r.secaudit = [];
  var at = function (d, hm) { return addDays(T, d) + 'T' + hm + ':00'; }, seq = {}, n = 0;
  var no = function (d) { var ym = addDays(T, d).replace(/-/g, '').slice(2, 6); seq[ym] = (seq[ym] || 0) + 1; return 'SD-' + ym + '-' + String(seq[ym]).padStart(3, '0'); };
  var mv = function (o) { n++; o.id = 'smS' + n; o.at = o.at || T + 'T09:00:00'; o.by = o.by || 'u003'; r.secmov.push(o); return o; };
  var L1 = '문서고 잠금 캐비닛 A', L2 = '문서고 잠금 캐비닛 B', LQ = '품질 측정실 캐비닛', LS = '사내 서버 보안 폴더';
  // [키, 접수(일), 제목, 등급, 종류, 형태, 출처, 고객 문서번호, 부수, 위치, 관리 책임자, 작업반, 사람, 작업지시, 보존·반납(일)]
  var D = [
    ['d5', -150, '고객 A 납품 포장·표시 사양서', '사내한정', '사양서·규격', '파일', 'cC01', 'A-SPEC-PK-07', 1, LS, 's003', ['L4'], [], [], 0],
    ['d6', -130, '5축 가공 공정 조건표 (자체)', '사내한정', '공정 조건·작업표준', '파일', '', '', 1, LS, 's006', ['L1', 'L2'], [], [], 0],
    ['d1', -120, '고객 A 하우징 도면 3장', '대외비', '도면', '종이·파일', 'cC01', 'A-DWG-2301 Rev.B', 2, L1, 's006', ['L1', 'L2', 'L4'], [], ['woW26201', 'woW26208'], 400],
    ['d7', -110, '고객 C 검사 기준서 (옛 판 Rev.A)', '대외비', '검사 기준·성적서', '종이', 'cC03', 'C-QS-0410 Rev.A', 1, LQ, 's008', ['L4'], [], [], 0],
    ['d2', -95, '고객 A 센서 마운트 브래킷 도면 2장', '대외비', '도면', '종이·파일', 'cC01', 'A-DWG-1120 Rev.C', 2, L1, 's006', ['L1', 'L2', 'L4'], [], ['woW26202', 'woW26211'], 400],
    ['d8', -70, '고객 B 견적용 도면 4장', '대외비', '계약·견적', '종이', 'cC02', 'B-RFQ-2209', 1, L2, 's002', [], [], [], 0],
    ['d3', -60, '고객 A 노즐 어댑터 도면·검사 기준', '대외비', '도면', '종이', 'cC01', 'A-DWG-0140 Rev.A', 1, LQ, 's008', ['L3', 'L4'], [], ['woW26207'], 300],
    ['d4', -12, '시제 개발사 D 지지 링 시제 도면', '대외비', '도면', '종이', 'cC04', 'D-PT-0003 시제', 1, L2, 's006', ['L1', 'L2'], ['s008'], ['woW26209'], 60]
  ];
  var by = {};
  D.forEach(function (x) {
    var d = { id: 'sd' + x[0], no: no(x[1]), title: x[2], grade: x[3], kind: x[4], form: x[5], src: x[6], srcRef: x[7], copies: x[8], recv: addDays(T, x[1]), loc: x[9], owner: x[10], lines: x[11], people: x[12], wos: x[13].filter(function (w) { return r.wo.some(function (o) { return o.id === w; }); }), keep: x[14] ? addDays(T, x[14]) : '', note: '', status: 'in', at: at(x[1], '09:00'), by: 'u003' };
    r.secdoc.push(d); by[x[0]] = d;
    mv({ doc: d.id, kind: '접수', note: (x[6] ? '고객사 받음' : '자체 작성') + ' · ' + x[8] + '부 · ' + x[9], at: at(x[1], '09:05') });
  });
  // 위치 이동 · 사본
  mv({ doc: 'sdd6', kind: '위치 이동', note: L1 + ' → ' + LS + ' · 종이 폐기하고 파일만 보관', at: at(-40, '15:20') });
  by.d4.copies = 2; mv({ doc: 'sdd4', kind: '사본', note: '1부 늘림 (모두 2부) · 측정실용', at: at(-11, '10:10'), by: 'u002' });
  // 지난 대출·반납
  [['d1', 's009', -10, 'W26-201 작업'], ['d2', 's010', -5, 'W26-202 작업'], ['d3', 's019', -8, 'W26-207 작업'], ['d1', 's015', -3, '프로그램(CAM) 작성'], ['d4', 's015', -11, '프로그램(CAM) 작성']].forEach(function (p, k) {
    var m = mv({ doc: 'sd' + p[0], kind: '대출', who: p[1], purpose: p[3], due: addDays(T, p[2]), at: at(p[2], '08:2' + k), by: k % 2 ? 'u006' : 'u005' });
    m.backAt = at(p[2], '17:4' + k); m.backBy = m.by;
    mv({ doc: 'sd' + p[0], kind: '반납', who: p[1], cond: '이상 없음 (부수 맞음)', at: m.backAt, by: m.by });
  });
  // 지금 대출 중: 오늘 2건, 어제 반납 안 된 1건 (기한 지남)
  mv({ doc: 'sdd1', kind: '대출', who: 's009', purpose: 'W26-208 작업', due: T, at: at(0, '08:15'), by: 'u005' });
  mv({ doc: 'sdd4', kind: '대출', who: 's015', purpose: '프로그램(CAM) 작성', due: T, at: at(0, '09:00'), by: 'u006' });
  mv({ doc: 'sdd3', kind: '대출', who: 's019', purpose: 'W26-207 작업', due: addDays(T, -1), at: at(-1, '08:30'), by: 'u007' });
  // 파기 · 고객 반납
  by.d7.status = 'gone'; by.d7.end = { date: addDays(T, -30), how: '세단 (문서 세단기)', witness: 's003', why: '개정판 받음 (옛 판) · 1부 세단', by: 'u002' };
  mv({ doc: 'sdd7', kind: '파기', who: 's003', note: '세단 (문서 세단기) · 입회 이은정 · 개정판 받음 (옛 판)', at: at(-30, '16:00'), by: 'u002' });
  by.d8.status = 'ret'; by.d8.end = { date: addDays(T, -20), how: '고객사에 반납', witness: 's004', why: '수주 안 됨 · 4장 등기 반송', by: 'u003' };
  mv({ doc: 'sdd8', kind: '고객 반납', who: 's004', note: '고객사에 반납 · 입회 정수빈 · 수주 안 됨', at: at(-20, '11:30') });
  // 대장 열람
  mv({ doc: 'sdd1', kind: '대장 열람', who: 's002', at: at(-2, '13:10'), by: 'u002' });
  mv({ doc: 'sdd4', kind: '대장 열람', who: 's001', at: at(-1, '10:40'), by: 'u001' });
  // 지난 분기 점검 (75일 전)
  var ok = ['sdd5', 'sdd6', 'sdd1', 'sdd7', 'sdd2', 'sdd8'];
  r.secaudit.push({ id: 'saS1', date: addDays(T, -75), by: 'u003', ok: ok, miss: [], note: '캐비닛 A·B 잠금 이상 없음', at: at(-75, '16:30') });
  ok.forEach(function (id) { mv({ doc: id, kind: '점검 확인', note: addDays(T, -75) + ' 분기 점검', at: at(-75, '16:30') }); });
}
