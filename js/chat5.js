// 팩토리ONE © 2026 이상호 — 젬마봇 5단계 (chat4.js 다음에 읽음)
// 일정 묻기(휴가자·교육·정비·납기·휴일), 빠진 내용 되묻기, 「이 답이 틀렸어요」, 노무 기본 상식(참고용)
'use strict';
function cbList5(a) { return cbList(a, function (x) { return x; }); }

/* ---------- 일정 ---------- */
function cbSchRange(q) {
  var t = today(), wd = (pd(t).getDay() + 6) % 7, mon = addDays(t, -wd);
  if (/다음\s*주|담주/.test(q)) return { a: addDays(mon, 7), b: addDays(mon, 13), lb: '다음 주' };
  if (/이번\s*주|금주/.test(q)) return { a: t, b: addDays(mon, 6), lb: '이번 주' };
  if (/모레/.test(q)) return { a: addDays(t, 2), b: addDays(t, 2), lb: '모레' };
  if (/내일/.test(q)) return { a: addDays(t, 1), b: addDays(t, 1), lb: '내일' };
  if (/오늘/.test(q)) return { a: t, b: t, lb: '오늘' };
  var d = cbDate1(q); if (d) return { a: d, b: d, lb: d.slice(5).replace('-', '월 ') + '일' };
  return { a: t, b: addDays(t, 6), lb: '앞으로 7일' };
}
function cbLeaves(a, b) {   // [날짜, 직원, 종류, 결재중?]
  var out = [], seen = {};
  L('appr').forEach(function (x) {
    if (!x.leave || x.status === 'rej' || x.status === 'cancel' || x.status === 'draft') return;
    var f = x.leave.from, e = x.leave.to || f;
    for (var d = f; d <= e; d = addDays(d, 1)) if (d >= a && d <= b && !isHol(d)) { var k = x.leave.staff + d; if (!seen[k]) { seen[k] = 1; out.push([d, x.leave.staff, x.leave.type || '휴가', x.status !== 'ok']); } }
  });
  L('att').forEach(function (x) { if (x.leave && x.date >= a && x.date <= b) { var k = x.staff + x.date; if (!seen[k]) { seen[k] = 1; out.push([x.date, x.staff, x.leave, false]); } } });
  return out.filter(function (r) { var s = staffOf(r[1]); return s && s.status !== 'off'; }).sort(function (x, y) { return x[0] < y[0] ? -1 : 1; });
}
function cbDayLb(d) { return (+d.slice(5, 7)) + '/' + (+d.slice(8)) + '(' + '일월화수목금토'[dow(d)] + ')'; }
function cbSched(q) {
  var who = /누가\s*(쉬|휴가|안\s*나와|빠져)|휴가자|쉬는\s*사람|연차\s*(쓰는|낸)\s*사람|결근|부재/.test(q);
  var all = /일정|스케줄|계획|뭐\s*있|할\s*일/.test(q) && /오늘|내일|모레|이번\s*주|다음\s*주|담주|금주|\d+\s*일/.test(q);
  if (!who && !all) return null;
  var r = cbSchRange(q), parts = [], say = [];
  if (cbCan('attsum') || cbCan('staff') || roleIn('adm ceo fm lead')) {
    var lv = cbLeaves(r.a, r.b);
    parts.push('<div style="margin-top:6px"><b>휴가자 ' + lv.length + (r.a === r.b ? '명' : '건 <span class="sub">(사람×날)</span>') + '</b>' + (r.a === r.b && isHol(r.a) ? ' <span class="sub">· 회사 쉬는 날</span>' : '') + (lv.length ? cbList5(lv.slice(0, CB.full ? 99 : 10).map(function (x) { var s = staffOf(x[1]); return cbDayLb(x[0]) + ' ' + esc(s.name) + ' · ' + esc(x[2]) + (x[3] ? ' <span class="sub">(결재 중)</span>' : ''); })) : '<div class="sub">없음</div>') + '</div>');
    say.push(r.lb + ' 휴가자 ' + lv.length + '명');
  }
  if (all) {
    var hol = []; for (var d = r.a; d <= r.b; d = addDays(d, 1)) if ((S.cfg.holidays || []).indexOf(d) >= 0) hol.push(cbDayLb(d));
    if (hol.length) parts.push('<div style="margin-top:6px"><b>회사 휴일</b> ' + hol.join(', ') + '</div>');
    if (cbCan('safety')) { var ed = L('sedu').filter(function (e) { return e.date >= r.a && e.date <= r.b; }); if (ed.length) { parts.push('<div style="margin-top:6px"><b>안전교육 ' + ed.length + '건</b>' + cbList5(ed.map(function (e) { return cbDayLb(e.date) + ' ' + esc(e.title || e.kind || '교육'); })) + '</div>'); say.push('교육 ' + ed.length + '건'); } }
    if (cbCan('equip') && typeof eqPmPlan === 'function') { var pm = eqPmPlan(dayDiff(today(), r.b) + 1).filter(function (x) { return x.d >= r.a && x.d <= r.b || x.over; }); if (pm.length) { parts.push('<div style="margin-top:6px"><b>예방정비 ' + pm.length + '대</b>' + cbList5(pm.slice(0, 8).map(function (x) { return (x.over ? '<b style="color:#B42318">기한 지남</b> ' : cbDayLb(x.d) + ' ') + esc(x.e.name || x.e.no || ''); })) + '</div>'); say.push('예방정비 ' + pm.length + '대'); } }
    if (cbCan('work')) { var dw = L('wo').filter(function (w) { return w.due && w.due >= r.a && w.due <= r.b && w.status !== 'done' && w.status !== 'cancel'; }).sort(function (x, y) { return x.due < y.due ? -1 : 1; }); if (dw.length) { parts.push('<div style="margin-top:6px"><b>납기 ' + dw.length + '건</b>' + cbList5(dw.slice(0, 8).map(function (w) { return cbDayLb(w.due) + ' ' + esc(w.no) + ' ' + esc(w.name || '') + ' · ' + woPct(w) + '%'; })) + '</div>'); say.push('납기 ' + dw.length + '건'); } }
    if (cbCan('appr') && typeof apMine === 'function') { var am = apMine().length; if (am) { parts.push('<div style="margin-top:6px"><b>내가 결재할 문서 ' + am + '건</b></div>'); say.push('결재 ' + am + '건'); } }
  }
  if (!parts.length) return { h: '볼 수 있는 일정 자료가 없습니다. 권한이 있는 사람에게 물어 주세요.' };
  CB.last = { r: who ? 'att' : 'home' };
  return { h: '<b>' + esc(r.lb) + (r.a !== r.b ? ' (' + cbDayLb(r.a) + ' ~ ' + cbDayLb(r.b) + ')' : ' ' + cbDayLb(r.a)) + (who ? ' 휴가자' : ' 일정') + '</b>' + parts.join(''), say: say.join(', ') + '입니다.' };
}

/* ---------- 노무 기본 상식 (참고용) ---------- */
var CB_LAW = [
  [/연차.*(생기|발생|며칠|몇\s*일|계산|기준|법)|(법|법정).*연차/, '연차 유급휴가 (근로기준법 제60조)', ['1년간 80% 이상 출근하면 15일', '입사 1년 미만은 1개월 개근마다 1일 (최대 11일)', '3년 이상 근속하면 2년마다 1일 더함 (최대 25일)', '회사가 사용을 권했는데도 안 쓰면 수당 의무가 없어질 수 있음 (제61조 사용 촉진)'], 'staff'],
  [/주휴/, '주휴일 (근로기준법 제55조, 시행령 제30조)', ['1주 정해진 근로일을 개근하면 1일 유급휴일', '1주 소정근로시간 15시간 미만이면 해당 없음 (제18조 제3항)'], 'pay'],
  [/(연장|야간|휴일)\s*(근로|근무|수당)?.*(가산|몇\s*%|퍼센트|수당|계산)|가산\s*(수당|임금)/, '연장·야간·휴일 가산 (근로기준법 제56조)', ['연장근로: 통상임금의 50% 더 지급', '야간(밤 10시 ~ 아침 6시): 50% 더 지급', '휴일근로: 8시간까지 50%, 8시간 넘는 부분 100% 더 지급', '상시 5명 미만 사업장은 가산 규정 적용 안 됨 (제11조)'], 'pay'],
  [/(근로|근무)\s*시간.*(법|최대|한도|몇\s*시간)|주\s*52|52\s*시간/, '근로시간 (근로기준법 제50조, 제53조)', ['1주 40시간, 1일 8시간 (휴게시간 뺌)', '합의하면 1주 12시간까지 연장 가능 → 1주 최대 52시간'], 'att'],
  [/휴게/, '휴게시간 (근로기준법 제54조)', ['4시간 일하면 30분 이상, 8시간 일하면 1시간 이상', '근로시간 도중에 주고, 자유롭게 쓸 수 있어야 함'], 'att'],
  [/퇴직금/, '퇴직금 (근로자퇴직급여 보장법 제4조, 제8조)', ['계속 1년 이상 일한 근로자에게 1년마다 30일분 이상의 평균임금', '1주 소정근로시간 15시간 미만은 해당 없음', '퇴직 후 14일 안에 지급 (근로기준법 제36조)'], 'pay'],
  [/해고\s*(예고|통보|할\s*때)|해고하려/, '해고 예고 (근로기준법 제26조, 제27조)', ['적어도 30일 전에 예고, 안 하면 30일분 이상의 통상임금 지급', '해고 사유와 날짜는 서면으로 알려야 효력이 있음'], 'staff'],
  [/근로\s*계약서.*(써야|필수|안\s*쓰|법)|계약서\s*(꼭|안)/, '근로계약서 (근로기준법 제17조)', ['임금, 소정근로시간, 휴일, 연차 등은 서면으로 명시해 근로자에게 줘야 함'], 'staff'],
  [/출산\s*(휴가|전후)/, '출산전후휴가 (근로기준법 제74조)', ['90일 (한 번에 둘 이상 임신하면 120일)', '출산 후에 45일 이상 (둘 이상이면 60일 이상)이 남도록 써야 함'], 'staff'],
  [/최저\s*(임금|급여|시급)/, '최저임금', null, 'pay']
];
function cbLaw(q) {
  if (activeStaff().some(function (s) { return s.name && q.indexOf(s.name) >= 0; }) || /^(내|나의|제)\s/.test(q) || /신청|올려|써\s*줘|만들어/.test(q)) return null;
  var lawish = /법|법적|법정|기준|원래|보통|몇\s*(일|시간|%)|얼마|계산|해야|되나|돼\?|인가|생기|발생|주나|줘야|퍼센트|가산|최대/.test(q);
  var hit = CB_LAW.find(function (x) { return x[0].test(q); });
  if (!hit || !lawish && !/주휴|퇴직금|휴게|최저\s*(임금|급여|시급)/.test(q)) return null;
  if (!hit[2]) {
    var mw = +S.cfg.minWage || 0;
    return { h: '<b>최저임금</b>' + (mw ? cbList5(['회사 설정에 넣은 값: 시간당 ' + num(mw) + '원', '월급제는 월급 ÷ 월 소정근로시간(유급 주휴 포함, 보통 209시간)과 비교']) : '<div class="sub">설정에 최저임금이 아직 없습니다.</div>') +
      '<div class="sub" style="margin-top:4px">해마다 고용노동부 고시로 바뀝니다. 고시 금액을 확인해 설정 → 법정 기준에 넣어 주세요.</div>' + (cbCan('setup') ? cbLink('setup') : ''), say: mw ? '회사 설정 최저임금은 시간당 ' + mw + '원입니다.' : '설정에 최저임금이 없습니다.' };
  }
  CB.last = { r: hit[3] };
  var five = S.cfg.over5 === false && /가산|연차/.test(hit[1]) ? '<div class="note w" style="margin-top:6px">이 회사는 설정에 상시 5명 미만으로 되어 있어 일부 규정이 적용되지 않을 수 있습니다.</div>' : '';
  return { h: '<b>' + esc(hit[1]) + '</b>' + cbList5(hit[2].map(esc)) + five + '<div class="sub" style="margin-top:4px">참고용 기본 내용입니다. 실제 적용은 회사 규정·노무사 확인이 필요합니다.</div>' + (cbCan(hit[3]) ? cbLink(hit[3]) : ''), say: hit[1] + '. ' + hit[2][0] };
}

/* ---------- 되묻기: 빠진 날짜·수량·이름을 다음 말에서 채움 ---------- */
var CB_ASKPAT = /날짜를 알려 주세요|몇 개를 발주할까요|이름을 넣어 주세요|품번이나 품목 이름을 넣어|날짜를 다시 알려/;
function cbSlotFill(q) {
  var s = CB.slot; if (!s) return q;
  CB.slot = null;
  if (q.length > 30 || /신청|발주|공지|완료|찾아|추이|보고/.test(q)) return q;
  var fits = cbDate1(q) || /^\s*\d+\s*(개|ea|EA|장|본|kg)?\s*$/.test(q) || cbStaffIn(q) || (typeof cbItemIn === 'function' && cbItemIn(q)) || L('item').some(function (i) { return i.code && q.indexOf(i.code) >= 0; });
  if (!fits) return q;
  var base = s.replace(/\b날짜\b/, '');
  if (/^\s*\d+\s*$/.test(q)) q = q.trim() + '개';
  return base + ' ' + q;
}

/* ---------- 「이 답이 틀렸어요」 ---------- */
function cbBad(n) {
  var q = (CB.qmap || {})[n] || ''; if (!q) { toast('예전 답이라 질문을 찾지 못했습니다. 다시 물어봐 주세요'); return; }
  cbMiss(q); CB.log.push(['b', '알려 주셔서 고맙습니다. 「' + esc(q) + '」 질문을 기록했습니다.' + (cbTeachOk() ? ' 맞는 답을 가르쳐 두면 다음부터 그대로 답합니다. <button class="btn sm" onclick="cbTeach()">답 가르치기</button>' : ' 관리자가 맞는 답을 가르치면 다음부터 반영됩니다.')]);
  cbDraw();
}

/* ---------- 감싸기 ---------- */
var cbAnswer5 = cbAnswer;
cbAnswer = function (q0) {
  var q1 = cbSlotFill(String(q0 || '').trim()), r = null, q = cbCtxFill(cbNorm(q1));
  CB.lastQ = q1;
  try { r = cbSched(q) || cbLaw(q); } catch (e) { r = null; }
  if (r) { CB.wantAgent = false; var nx = CB_NEXT.find(function (x) { return x[0].test(q); }); if (nx && !/cbsg/.test(r.h)) r.h += cbSug(nx[1]); }
  else r = cbAnswer5(q1);
  if (r && r.h && CB_ASKPAT.test(r.h)) CB.slot = q1;
  if (r && r.h && !/cbfb|이대로 하기/.test(r.h) && !/^알려 주셔서/.test(r.h)) { CB.qmap = CB.qmap || {}; CB.qn = (CB.qn || 0) + 1; CB.qmap[CB.qn] = q1; r.h += '<div class="cbfb"><button onclick="cbBad(' + CB.qn + ')">이 답이 틀렸어요</button></div>'; }
  return r;
};
CB_NEXT.unshift([/휴가자|쉬는\s*사람|누가\s*쉬/, ['다음 주 휴가자', '이번 주 일정']]);
CB_NEXT.unshift([/일정|스케줄/, ['내일 누가 쉬어?', '납기 예정']]);
CB_NEXT.push([/주휴|가산|퇴직금|휴게|근로\s*시간/, ['연차는 법적으로 며칠 생겨?', '연장근로 가산은 몇 %야?']]);
