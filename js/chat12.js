// 팩토리ONE © 2026 이상호 — 젬마봇 12단계 (chat11.js 다음에 읽음)
// 지금 공장 안 인원, 휴일(이번 주·올해), 생일(칸 없음 안내), 건강진단(참고용), 저장 공간
'use strict';
function cbMore12(q) {
  // 지금 공장 안
  if (/(지금|현재)\s*(공장|회사|현장)?\s*(에|안에)?\s*(몇\s*명|누구|누가)|지금\s*일하는\s*사람|안\s*나간\s*사람|퇴근\s*안\s*한/.test(q)) {
    if (!cbCan('attsum') && !cbCan('staff') && !roleIn('adm ceo fm lead')) return cbNo('attsum');
    var d = today(), on = L('att').filter(function (a) { return a.date === d && a.in && !a.out && !a.leave; });
    var by = {}; on.forEach(function (a) { var k = lineName((staffOf(a.staff) || {}).ln) || '-'; by[k] = (by[k] || 0) + 1; });
    return { h: '<b>지금 출근해 있는 사람 ' + on.length + '명</b> (퇴근 안 찍은 사람 기준)' + (on.length ? cbList(Object.keys(by), function (k) { return esc(k) + ' ' + by[k] + '명'; }) + '<div class="sub">' + on.slice(0, 20).map(function (a) { return esc(staffName(a.staff)) + ' ' + tm(a.in); }).join(' · ') + (on.length > 20 ? ' 외' : '') + '</div>' : ''), say: '지금 ' + on.length + '명 출근해 있습니다.' };
  }
  // 휴일
  if (/휴일|공휴일|쉬는\s*날|노는\s*날|빨간\s*날/.test(q) && !/근무|수당|일하|출근/.test(q)) {
    var a, b, lb;
    if (/이번\s*주/.test(q)) { a = monday(today()); b = addDays(a, 6); lb = '이번 주'; }
    else if (/다음\s*주/.test(q)) { a = addDays(monday(today()), 7); b = addDays(a, 6); lb = '다음 주'; }
    else if (/이번\s*달|이달/.test(q)) { a = today().slice(0, 8) + '01'; var nm = new Date(+a.slice(0, 4), +a.slice(5, 7), 1); b = addDays(nm.getFullYear() + '-' + String(nm.getMonth() + 1).padStart(2, '0') + '-01', -1); lb = '이번 달'; }
    else if (/내년/.test(q)) { var y1 = +today().slice(0, 4) + 1; a = y1 + '-01-01'; b = y1 + '-12-31'; lb = y1 + '년'; }
    else { a = today(); b = today().slice(0, 4) + '-12-31'; lb = '올해 남은'; }
    var hs = (S.cfg.holidays || []).filter(function (d) { return d >= a && d <= b; }).sort(), wk = (S.cfg.holWeekdays || []).map(function (i) { return '일월화수목금토'[i]; }).join('·');
    return { h: '<b>' + lb + ' 회사 휴일 ' + hs.length + '일</b>' + (hs.length ? cbList(hs.slice(0, 20), function (d) { return cbDayLb(d); }) : '') + '<div class="sub">매주 쉬는 요일: ' + (wk || '없음') + ' · 휴일 목록은 설정 → 근무 규칙에서 고칩니다.</div>' + (cbCan('setup') ? cbLink('setup', '설정') : '') };
  }
  // 생일
  if (/생일|생신/.test(q)) return { h: '직원 정보에 생일 칸이 없습니다. 개인정보를 줄이려고 주민번호·생년월일을 받지 않습니다. 필요하면 직원 메모에 적어 두세요.' };
  // 건강진단
  if (/건강\s*(검진|진단)/.test(q)) {
    var hire = L('staff').filter(function (s) { return s.status !== 'off' && s.hire && s.hire >= addDays(today(), -90); });
    return { h: '<b>근로자 건강진단</b> <span class="sub">참고용</span>' + cbList(['일반건강진단 — 사무직 2년에 1번, 그 밖 근로자 1년에 1번 (산업안전보건법 제129조, 시행규칙 제197조)', '소음·금속가공유 등 유해인자에 노출되는 작업자는 특수건강진단 대상일 수 있음 (같은 법 제130조) — 작업환경측정 결과로 확인', '배치 전 건강진단 — 특수건강진단 대상 업무에 새로 배치할 때'], function (x) { return x; }) + (hire.length ? '<div style="margin-top:4px">최근 90일 입사자 ' + hire.length + '명: ' + hire.map(function (s) { return esc(s.name); }).join(', ') + ' — 배치 전 진단 대상인지 확인</div>' : '') + '<div class="sub">결과표는 기존 자료 올리기에 넣으면 「안전·교육」으로 자동 분류됩니다. 대상·주기는 노무사·보건관리자와 확인하세요.</div>' };
  }
  // 저장 공간
  if (/저장\s*(공간|용량)|용량|자료\s*크기|데이터\s*크기/.test(q)) {
    var sz = 0; try { sz = JSON.stringify(S.r).length * 2; } catch (e) { }
    var n = 0; Object.keys(S.r || {}).forEach(function (c) { n += (S.r[c] || []).length; });
    return { h: '<b>자료 크기</b> 약 ' + (Math.round(sz / 1048576 * 10) / 10) + 'MB · 기록 ' + num(n) + '건<div class="sub">파일(사진·PDF)은 따로 저장되어 이 숫자에 안 들어갑니다. 남은 공간과 「저장소 보호됨」 여부는 설정 → 자료에서 봅니다.</div>' + (cbCan('setup') ? cbLink('setup/data', '설정 → 자료') : '') };
  }
  return null;
}

var cbAnswer12 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMore12(q); } catch (e) { r = null; }
  if (!r) return cbAnswer12(q0);
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  return r;
};
