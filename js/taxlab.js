// 팩토리ONE © 2026 이상호 — 세무·노무 자료 넘기기 (2026-12-23 사장님: 「세무노무에 자료를 한번에 전달할 수 있게」, 「세무원 프로그램 참고」)
// 달을 고르면 세무사용·노무사용 자료를 한 묶음(zip)으로 받는다. 각 파일은 원래 화면의 「엑셀 받기」와 같은 함수로 만든다(CSV_CAP으로 모음).
// 급여대장은 세무ONE 「신고 자료 취합」이 급여대장으로 알아보는 모양(파일 이름에 「급여」, 머리글에 「기본급」「지급합계」).
// 주민등록번호·계좌번호는 넣지 않음. 보내는 방법(보안 USB·회사 메일)은 회사가 정한 대로 — 이 프로그램은 밖으로 보내지 않는다.
'use strict';
var TL = { m: '' };
function tlMonth() { return TL.m || prevMonth(); }
// [파일 묶음 키, 이름, 설명, 만들기 함수, 몇 건인지]
function tlFiles(m) {
  var y = m.slice(0, 4), yy = +m.slice(5, 7) <= 3 ? String(+y - 1) : y, inM = function (d) { return String(d || '').slice(0, 7) === m; };
  var shipN = L('ship').filter(function (s) { return s.status === 'done' && inM(s.date); }).length;
  var stN = typeof stIsDoc === 'function' ? L('arch').filter(stIsDoc).filter(function (x) { return inM((stF(x).date || x.date || '')); }).length : 0;
  var outN = typeof outOpen === 'function' ? L('wo').reduce(function (a, w) { return a + (w.steps || []).filter(function (s) { return s.ln === 'OUT' && inM(s.doneAt); }).length; }, 0) : 0;
  var dayN = tlDay(m).length, payN = payStaff(m).length, attN = L('att').filter(function (a) { return inM(a.date); }).length, moves = tlMoves(m), fx = tlForeign(m);
  var tax = [
    ['pay', '급여대장', '직원별 지급·공제·실지급 (세무ONE에 그대로 넣으면 급여대장으로 알아봄)', function () { payCsv(m); }, payN],
    ['with', '원천세 신고 자료 (구분별 합계)', '상용·퇴사자·일용·연말정산 정산분의 인원·지급액·소득세 (다음 달 10일 신고)', function () { tlWithCsv(m); }, payN],
    ['ins', '4대보험 공제 내역', '직원별 보험료 기준과 공제액', function () { payInsCsv(m); }, payN],
    ['sale', '매출 명세 (출하 확정 기준)', '거래명세서와 같은 줄: 일자·거래처·사업자번호·공급가액·부가세', function () { salesCsv(m); }, shipN],
    ['salec', '거래처별 매출 합계', '세금계산서 발행분과 맞춰 보는 표', function () { salesCustCsv(m); }, shipN],
    ['buy', '매입 (거래명세서·세금계산서 정리)', '받은 거래명세서·세금계산서를 정리한 것', function () { var o = ST.m; ST.m = m; try { stCsv(); } finally { ST.m = o; } }, stN],
    ['out', '외주 가공비', '외주처·공정·수량·금액', function () { outCsv(m); }, outN],
    ['ret', '퇴직소득 지급 자료', '이 달 퇴직금을 준 사람의 근속연수·퇴직금·퇴직소득세 (지급명세서는 다음 해 3월 10일)', function () { tlRetCsv(m); }, L('retpay').filter(function (x) { return x.month === m; }).length],
    ['day', '일용근로소득 지급명세서 자료', '일용직별 근무일·지급액·소득세 (다음 달 말일까지 제출)', function () { tlDayCsv(m); }, dayN],
    ['ye', yy + '년 연말정산 준비표', '직원별 1년 총급여·낸 소득세·가족 수·받은 서류 (간소화 자료와 함께 세무사에게)', function () { yeCsv(yy); }, typeof yeRows === 'function' ? yeRows(yy).filter(function (r) { return !r.day; }).length : 0],
    ['year', y + '년 급여 합계 (마감한 달)', '연말정산·지급명세서 대조용', function () { payYearCsv(y); }, L('paymon').filter(function (p) { return p.status === 'closed' && p.month.slice(0, 4) === y; }).length]
  ];
  var labor = [
    ['att', '근태 집계', '직원별 근무일·소정·연장·야간·휴일 시간, 휴가', function () { attCsv(m); }, payN],
    ['attraw', '출퇴근 원자료', '날짜별 출근·퇴근·수정 이유', function () { attRawCsv(m); }, attN],
    ['pay2', '급여대장', '세무사용과 같은 파일', function () { payCsv(m); }, payN],
    ['dayw', '일용근로자 근로내용확인신고 자료', '일용직별 근무한 날·근무일수·보수 (다음 달 15일까지 근로복지공단)', function () { tlDayCsv(m); }, dayN],
    ['move', '입사·퇴사 명단', '4대보험 취득·상실 신고 대상 (주민번호 없음 — 노무사가 따로 확인)', function () { tlMovesCsv(m); }, moves.length],
    ['fx', '외국인 체류·고용허가 만료 (90일 안)', '연장 신청 챙길 사람', function () { tlForeignCsv(m); }, fx.length]
  ];
  if (typeof nomuAoa === 'function' && typeof capsRec === 'function' && capsRec(m)) labor.push(['nomu', '노무사 양식 (캡스 근태)', '「캡스 → 노무사」에서 맞춘 양식', function () { capsExport(m, 'csv'); }, 1]);
  return { tax: tax, labor: labor };
}
function tlMoves(m) { return L('staff').filter(function (s) { return String(s.hire || '').slice(0, 7) === m || String(s.leftAt || '').slice(0, 7) === m; }); }
function tlMovesCsv(m) {
  var rows = [['구분', '사번', '이름', '작업반', '직위', '입사일', '퇴사일', '내외국인', '급여형태', '시급·월급']];
  tlMoves(m).forEach(function (s) { rows.push([String(s.leftAt || '').slice(0, 7) === m ? '퇴사' : '입사', s.no, s.name, lineName(s.ln), s.pos || '', s.hire || '', s.leftAt || '', s.foreign ? '외국인' : '내국인', payTypeName(s), s.wage || '']); });
  csvDown('입사퇴사명단_' + m, rows);
}
function tlWith(m) {   // 원천세 신고용 구분별 합계: 상용(간이세액) · 중도 퇴사 · 일용 · 연말정산 정산분 — 신고서 칸 맞추기는 세무사
  var g = { reg: ['근로소득 — 간이세액 (A01)'], left: ['근로소득 — 이 달 퇴사자 (A02, 퇴사 정산은 세무사)'], day: ['근로소득 — 일용근로 (A03)'], ye: ['근로소득 — 연말정산 정산분 (A04)'] };
  Object.keys(g).forEach(function (k) { g[k] = { name: g[k][0], n: 0, gross: 0, free: 0, taxable: 0, it: 0, lt: 0 }; });
  payStaff(m).forEach(function (s) { var c = payOf(m, s), k = s.payType === 'day' ? 'day' : String(s.leftAt || '').slice(0, 7) === m ? 'left' : 'reg', x = g[k];
    x.n++; x.gross += +c.gross || 0; x.free += +c.taxFree || 0; x.taxable += +c.taxable || 0; x.it += dedOf(c, 'incomeTax'); x.lt += dedOf(c, 'localTax');
    var yt = dedOf(c, 'yeTax'); if (yt) { g.ye.n++; g.ye.it += yt; g.ye.lt += dedOf(c, 'yeLocal'); } });
  var rt = { name: '퇴직소득 (A20)', n: 0, gross: 0, free: 0, taxable: 0, it: 0, lt: 0 };
  L('retpay').filter(function (x) { return x.month === m; }).forEach(function (x) { rt.n++; rt.gross += +x.amt || 0; rt.taxable += +x.amt || 0; rt.it += +x.tax || 0; rt.lt += +x.ltax || 0; });
  return [g.reg, g.left, g.day, g.ye, rt];
}
function tlWithCsv(m) {
  var rows = [['귀속월', '지급일', '구분', '인원', '지급 합계', '비과세', '과세', '소득세', '지방소득세']], t = { n: 0, gross: 0, free: 0, taxable: 0, it: 0, lt: 0 };
  tlWith(m).forEach(function (x) { if (!x.n) return; rows.push([m, payDate(m), x.name, x.n, x.gross, x.free, x.taxable, x.it, x.lt]); ['gross', 'free', 'taxable', 'it', 'lt'].forEach(function (k) { t[k] += x[k]; }); });
  rows.push([m, payDate(m), '합계', '', t.gross, t.free, t.taxable, t.it, t.lt]);
  csvDown('원천세_구분별합계_' + m, rows);
}
function tlRetCsv(m) {
  var rows = [['지급월', '지급한 날', '사번', '이름', '입사일', '마지막 근무일', '근속연수', '퇴직금', '퇴직소득세', '지방소득세']];
  L('retpay').filter(function (x) { return x.month === m; }).forEach(function (x) { var s = staffOf(x.staff) || {}; rows.push([m, x.paid, s.no, s.name, s.hire || '', x.end, x.yrs, x.amt, x.tax, x.ltax]); });
  csvDown('퇴직소득_' + m, rows);
}
function tlDay(m) { return payStaff(m).filter(function (s) { return s.payType === 'day'; }); }
function tlDayCsv(m) {   // 일용직: 근무한 날(일자), 일수, 지급·공제 — 주민번호 없음, 세무사·노무사가 따로 맞춤
  var rows = [['사번', '이름', '내외국인', '국적', '일당', '근무한 날', '근무일수', '지급 합계', '비과세', '과세', '소득세', '지방소득세', '고용보험', '국민연금', '건강보험', '실지급']], a = m + '-01', b = monthEnd(m);
  tlDay(m).forEach(function (s) { var c = payOf(m, s), ds = attRange(s.id, a, b).filter(function (x) { return x.a.in; }).map(function (x) { return +x.a.date.slice(8); });
    rows.push([s.no, s.name, s.foreign ? '외국인' : '내국인', s.foreign ? ((typeof NATS === 'object' && NATS[s.nat]) || s.nat || '') : '', s.wage || '', ds.join(' '), ds.length, c.gross, c.taxFree, c.taxable, dedOf(c, 'incomeTax'), dedOf(c, 'localTax'), dedOf(c, 'empIns'), dedOf(c, 'natPension'), dedOf(c, 'healthIns'), c.net]); });
  csvDown('일용근로자_' + m, rows);
}
function tlForeign(m) { var to = addDays(monthEnd(m), 90); return activeStaff().filter(function (s) { return s.foreign && ((s.stayExp && s.stayExp <= to) || (s.permitExp && s.permitExp <= to)); }); }
function tlForeignCsv(m) {
  var rows = [['사번', '이름', '국적', '체류자격', '체류만료', '고용허가만료', '근로계약끝']];
  tlForeign(m).forEach(function (s) { rows.push([s.no, s.name, (typeof NATS === 'object' && NATS[s.nat]) || s.nat || '', s.visa || '', s.stayExp || '', s.permitExp || '', s.contractEnd || '']); });
  csvDown('외국인만료_' + m, rows);
}
// 묶음 만들기: who = 'tax' | 'labor' | 'all'. 파일 목록 { 이름: 내용 } 을 돌려주고(시험용), 화면에서는 zip으로 받음
function tlCollect(m, who) {
  var F = tlFiles(m), list = who === 'tax' ? F.tax : who === 'labor' ? F.labor : F.tax.concat(F.labor.filter(function (x) { return x[0] !== 'pay2'; })), cap = window.CSV_CAP = {}, made = [], miss = [];
  var t0 = window.toast; window.toast = function (x) { miss.push(String(x)); };
  try { list.forEach(function (x) { if (!x[4]) { miss.push(x[1] + ' — 이 달 자료 없음'); return; } var n0 = Object.keys(cap).length; try { x[3](); } catch (e) { miss.push(x[1] + ' — ' + (e.message || e)); return; } if (Object.keys(cap).length > n0) made.push(x[1]); }); }
  finally { window.CSV_CAP = null; window.toast = t0; }
  var files = {}; Object.keys(cap).forEach(function (k) { files[k.replace(/\.csv$/i, '').replace(/[\\/:*?"<>|]/g, '_') + '.csv'] = cap[k]; });
  return { files: files, made: made, miss: miss };
}
function tlGuide(m, who, r) {
  var closed = payMon(m).status === 'closed', to = who === 'tax' ? '세무사' : who === 'labor' ? '노무사' : '세무사·노무사';
  return '\ufeff' + (S.co.name || '') + ' ' + m + ' ' + to + ' 전달 자료\r\n만든 때: ' + nowIso().replace('T', ' ').slice(0, 16) + ' / ' + (ME ? ME.name : '') + '\r\n' +
    (closed ? '' : '\r\n※ 이 달 급여는 아직 마감 전입니다. 마감 뒤 숫자가 바뀔 수 있습니다.\r\n') +
    '\r\n들어 있는 파일:\r\n' + r.made.map(function (x) { return ' - ' + x; }).join('\r\n') + (r.miss.length ? '\r\n\r\n빠진 것:\r\n' + r.miss.map(function (x) { return ' - ' + x; }).join('\r\n') : '') +
    '\r\n\r\n엑셀에서 열면 됩니다 (CSV, 한글 깨지지 않게 저장함). 주민등록번호·계좌번호는 넣지 않았습니다 — 필요하면 따로 안전한 방법으로 받으세요.' +
    (who !== 'labor' ? '\r\n세무ONE을 쓰는 사무실: 「신고 자료 취합」에 급여대장 파일을 넣으면 급여대장으로 알아봅니다.' : '') +
    '\r\n이 자료는 팩토리ONE에서 만든 참고 자료입니다. 신고·계산의 최종 판단은 세무사·노무사가 합니다.\r\n';
}
function tlZip(who) {
  var m = tlMonth();
  if (!roleIn('adm ceo')) { toast('관리자·대표만 받을 수 있습니다'); return; }
  var go2 = function () {
    var r = tlCollect(m, who); if (!r.made.length) { toast('이 달에 넘길 자료가 없습니다'); return; }
    var z = new JSZip(), nm = (who === 'tax' ? '세무사' : who === 'labor' ? '노무사' : '세무노무') + '_전달자료_' + m;
    z.file('00_안내.txt', tlGuide(m, who, r)); Object.keys(r.files).forEach(function (k) { z.file(k, r.files[k]); });
    put('taxsend', { id: uid('ts'), month: m, to: who, files: r.made, at: nowIso(), by: ME.id }); chg('taxsend', m, nm + ' 내려받음', r.made.length + '개 파일');
    return z.generateAsync({ type: 'blob' }).then(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nm + '.zip'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800); toast(r.made.length + '개 파일을 묶었습니다. 회사가 정한 방법(보안 USB·회사 메일)으로 보내세요.'); render(); });
  };
  if (window.JSZip) return go2();
  var s = document.createElement('script'); s.src = libUrl('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'); s.onload = go2; s.onerror = function () { toast('압축 도구를 불러오지 못했습니다'); }; document.head.appendChild(s);
}
V.taxlab = function (arg) {
  if (arg && /^\d{4}-\d{2}$/.test(arg)) TL.m = arg;
  var m = tlMonth(), F = tlFiles(m), closed = payMon(m).status === 'closed';
  var card = function (who, title, list, sub) {
    var have = list.filter(function (x) { return x[4]; }).length;
    return '<div class="card"><h3>' + ic('doc') + title + '<span class="r sub">' + have + ' / ' + list.length + '개 자료 있음</span></h3><div class="sub" style="margin-bottom:8px">' + sub + '</div>' +
      list.map(function (x) { return '<div class="li"><div class="x"><b>' + esc(x[1]) + '</b><span class="sub">' + esc(x[2]) + '</span></div>' + (x[4] ? '<span class="tag ok">' + num(x[4]) + '건</span>' : '<span class="tag">이 달 없음</span>') + '</div>'; }).join('') +
      '<div class="row" style="margin-top:10px"><button class="btn pri" onclick="tlZip(\'' + who + '\')">' + ic('down') + title + ' 묶음 받기 (zip)</button></div></div>';
  };
  var sent = L('taxsend').filter(function (x) { return x.month === m; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  var h = '<div class="bar"><span class="sub">귀속월</span><input type="month" value="' + m + '" onchange="go(\'taxlab/\'+this.value)" style="width:auto"><span class="sp"></span><button class="btn" onclick="tlZip(\'all\')">' + ic('down') + '둘 다 한 묶음으로</button></div>' +
    (closed ? '' : '<div class="note w">' + m + ' 급여가 아직 마감 전입니다. 마감 뒤에 받으면 숫자가 바뀌지 않습니다. <a onclick="go(\'pay\')" style="cursor:pointer;text-decoration:underline">급여 화면으로</a></div>') +
    '<div class="g2">' + card('tax', '세무사에게', F.tax, '매달 원천세·부가세 신고 때 넘기는 자료입니다.') + card('labor', '노무사에게', F.labor, '급여 계산·4대보험 신고 때 넘기는 자료입니다.') + '</div>' +
    '<div class="card"><h3>' + ic('log') + m + ' 넘긴 기록</h3>' + (sent.length ? sent.map(function (x) { return '<div class="li"><div class="x"><b>' + (x.to === 'tax' ? '세무사' : x.to === 'labor' ? '노무사' : '세무사·노무사') + '</b><span class="sub">' + esc(x.files.join(', ')) + '</span></div><span class="sub">' + x.at.replace('T', ' ').slice(5, 16) + ' · ' + esc(userName(x.by)) + '</span></div>'; }).join('') : empty('아직 받지 않았습니다')) +
    '<div class="sub" style="margin-top:8px">묶음은 이 PC에 파일로만 받습니다. 밖으로 보내는 것은 회사가 정한 방법(보안 USB·회사 메일)으로 하세요. 주민등록번호·계좌번호는 넣지 않습니다.</div></div>';
  return { title: '세무·노무 자료 넘기기', html: h };
};
