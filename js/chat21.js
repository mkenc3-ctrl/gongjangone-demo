// 팩토리ONE © 2026 이상호 — 젬마봇 21단계 (chat20.js 다음에 읽음)
// 기간 알아듣기 넓힘(분기·상반기·작년 N월·최근 N개월·그저께·지난 금요일·N일·N월 N일부터 M일까지), 두 기간·두 작업반 비교,
// 날짜·시각·요일·남은 날·근무일, 간단 계산(부가세·시급→월급·연장 수당)
'use strict';
function cbPad21(n) { return (n < 10 ? '0' : '') + n; }
function cbMEnd21(y, m) { return addDays((m === 12 ? (y + 1) + '-01' : y + '-' + cbPad21(m + 1)) + '-01', -1); }
function cbRangeX(q) {
  var t = today(), y = +t.slice(0, 4), m = +t.slice(5, 7), d = +t.slice(8, 10), r;
  // N월 N일부터 (N월) M일까지
  r = q.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일\s*(부터|~|-|에서)\s*(?:(\d{1,2})\s*월\s*)?(\d{1,2})\s*일/);
  if (r) { var m1 = +r[1], m2 = r[4] ? +r[4] : m1, y1 = m1 > m ? y - 1 : y, y2 = m2 > m ? y - 1 : y, a = y1 + '-' + cbPad21(m1) + '-' + cbPad21(+r[2]), b = y2 + '-' + cbPad21(m2) + '-' + cbPad21(+r[5]); if (b > t) b = t; return { from: a, to: b, lb: m1 + '/' + (+r[2]) + '~' + m2 + '/' + (+r[5]) }; }
  r = q.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/); if (r && +r[1] <= 12 && +r[2] <= 31) { var yd = +r[1] > m ? y - 1 : y, sd = yd + '-' + cbPad21(+r[1]) + '-' + cbPad21(+r[2]); return { from: sd, to: sd, lb: cbDayLb(sd) }; }
  if (/그저께|그제/.test(q)) { var g = addDays(t, -2); return { from: g, to: g, lb: '그저께' }; }
  r = q.match(/(지난|저번|이번|다음)\s*(주\s*)?(월|화|수|목|금|토|일)\s*요일/);
  if (r) { var idx = '월화수목금토일'.indexOf(r[3]), mon = monday(t), dd = addDays(mon, idx); if (r[1] === '다음') dd = addDays(dd, 7); else if (r[1] !== '이번') dd = addDays(dd, -7); return { from: dd, to: dd, lb: cbDayLb(dd) }; }
  // 분기
  r = q.match(/([1-4])\s*분기/);
  if (r || /(지난|이번|저번)\s*분기/.test(q)) {
    var cq = Math.ceil(m / 3), qn = r ? +r[1] : /이번/.test(q) ? cq : cq - 1, qy = /작년|지난\s*해|전년/.test(q) ? y - 1 : y;
    if (qn < 1) { qn = 4; qy--; } if (r && qn > cq && qy === y) qy--;
    var a2 = qy + '-' + cbPad21(qn * 3 - 2) + '-01', b2 = cbMEnd21(qy, qn * 3); if (b2 > t) b2 = t;
    return { from: a2, to: b2, lb: (qy !== y ? qy + '년 ' : '') + qn + '분기' };
  }
  if (/상반기|하반기/.test(q)) {
    var h2 = /하반기/.test(q), hy = /작년|지난\s*해|전년/.test(q) ? y - 1 : y; if (h2 && hy === y && m < 7) hy--;
    var a3 = hy + (h2 ? '-07-01' : '-01-01'), b3 = h2 ? hy + '-12-31' : hy + '-06-30'; if (b3 > t) b3 = t;
    return { from: a3, to: b3, lb: (hy !== y ? hy + '년 ' : '') + (h2 ? '하반기' : '상반기') };
  }
  // 작년 N월 / 작년
  if (/작년|지난\s*해|전년/.test(q) && !/대비|보다/.test(q)) {
    var mm = q.match(/(\d{1,2})\s*월/);
    if (mm && +mm[1] >= 1 && +mm[1] <= 12) return { from: (y - 1) + '-' + cbPad21(+mm[1]) + '-01', to: cbMEnd21(y - 1, +mm[1]), lb: (y - 1) + '년 ' + (+mm[1]) + '월' };
    return { from: (y - 1) + '-01-01', to: (y - 1) + '-12-31', lb: (y - 1) + '년' };
  }
  // 최근 N개월 / N일 / N주
  r = q.match(/최근\s*(\d{1,2})\s*(개월|달|일|주)/);
  if (r) { var n = +r[1], u = r[2]; if (u === '일') return { from: addDays(t, -n + 1), to: t, lb: '최근 ' + n + '일' }; if (u === '주') return { from: addDays(t, -n * 7 + 1), to: t, lb: '최근 ' + n + '주' }; var sy = y, sm = m - n + 1; while (sm < 1) { sm += 12; sy--; } return { from: sy + '-' + cbPad21(sm) + '-01', to: t, lb: '최근 ' + n + '개월' }; }
  // (이번 달) N일 — 월 없이
  r = q.match(/(^|[^\d월])(\d{1,2})\s*일(?!\s*(남|째|동안|간|치|분|이내|안에|전|후|뒤))/);
  if (r && !/\d\s*월/.test(q) && +r[2] >= 1 && +r[2] <= 31) { var dd2 = t.slice(0, 8) + cbPad21(+r[2]); return { from: dd2, to: dd2, lb: cbDayLb(dd2) }; }
  return null;
}
var cbRange20 = cbRange;
cbRange = function (q, def) { var x = null; try { x = cbRangeX(String(q || '')); } catch (e) { x = null; } return x || cbRange20(q, def); };

function cbPeriods21(q) {   // 「10월이랑 11월」「1분기 2분기」 두 기간
  var ms = q.match(/(\d{1,2})\s*월[^\d]{0,8}?(\d{1,2})\s*월/), qs = q.match(/([1-4])\s*분기[^\d]{0,8}?([1-4])\s*분기/);
  if (ms) return [cbRange(ms[1] + '월'), cbRange(ms[2] + '월')];
  if (qs) return [cbRange(qs[1] + '분기'), cbRange(qs[2] + '분기')];
  if (/작년\s*(이랑|과|와|하고|vs|대비|보다)?\s*올해|올해\s*(이랑|과|와|하고|vs)?\s*작년/.test(q)) { var y = +today().slice(0, 4), t = today(); return [{ from: (y - 1) + '-01-01', to: (y - 1) + t.slice(4), lb: (y - 1) + '년 같은 기간' }, { from: y + '-01-01', to: t, lb: '올해' }]; }
  return null;
}
function cbMetric21(q) {
  if (/매출/.test(q)) return { nm: '매출', rt: 'sales', f: function (r) { var s = 0; L('ship').forEach(function (x) { if (x.status === 'done' && x.date >= r.from && x.date <= r.to) s += shipAmt(x).sup; }); return s; }, u: cbMoney };
  if (/불량/.test(q)) return { nm: '불량률', rt: 'prod', f: function (r, ln) { var g = 0, b = 0; L('prod').forEach(function (p) { if (p.date >= r.from && p.date <= r.to && (!ln || p.ln === ln)) { g += +p.good || 0; b += +p.bad || 0; } }); return g + b ? b * 100 / (g + b) : 0; }, u: function (v) { return v.toFixed(1) + '%'; }, pct: 1 };
  if (/생산|양품|실적/.test(q)) return { nm: '양품', rt: 'prod', f: function (r, ln) { var g = 0; L('prod').forEach(function (p) { if (p.date >= r.from && p.date <= r.to && (!ln || p.ln === ln)) g += +p.good || 0; }); return g; }, u: function (v) { return num(v) + '개'; } };
  if (/작업\s*시간|시간/.test(q)) return { nm: '작업 시간', rt: 'prod', f: function (r, ln) { var h = 0; L('prod').forEach(function (p) { if (p.date >= r.from && p.date <= r.to && (!ln || p.ln === ln)) h += +p.hrs || 0; }); return h; }, u: function (v) { return num(Math.round(v)) + '시간'; } };
  return null;
}
function cbLines21(q) {   // 질문에 나온 작업반 2개 이상
  var qq = q.replace(/\s/g, ''), out = [];
  L('_line').forEach(function (l) { var keys = String(l.name || '').split(/[·\s\/]+/).filter(function (k) { return k.length >= 2; }); if (keys.some(function (k) { return qq.indexOf(k.replace(/반$/, '')) >= 0; })) out.push(l); });
  var nums = q.match(/([1-9])\s*반/g); if (out.length < 2 && nums && nums.length >= 2) { var ls = L('_line'); out = nums.map(function (x) { return ls[+x.match(/\d/)[0] - 1]; }).filter(Boolean); }
  return out;
}
function cbMore21(q) {
  var t = today();
  // 두 기간 비교
  if (/비교|vs|대비|보다|이랑|하고|랑/.test(q)) {
    var ps = cbPeriods21(q), mt = cbMetric21(q);
    if (ps && mt) {
      if (!cbCan(mt.rt)) return cbNo(mt.rt);
      var a = mt.f(ps[0]), b = mt.f(ps[1]), up = b > a, diff = mt.pct ? (b - a).toFixed(1) + '%p' : a ? ((b - a) / a * 100).toFixed(1) + '%' : '-';
      return { h: '<b>' + mt.nm + ' 비교</b>' + cbList([ps[0].lb + ' ' + mt.u(a) + ' <span class="sub">' + ps[0].from.slice(5) + '~' + ps[0].to.slice(5) + '</span>', ps[1].lb + ' ' + mt.u(b) + ' <span class="sub">' + ps[1].from.slice(5) + '~' + ps[1].to.slice(5) + '</span>'], function (x) { return x; }) + '<div>' + (a === b ? '같습니다.' : ps[1].lb + '이 ' + (up ? '▲ ' : '▼ ') + diff + ' ' + (mt.pct ? (up ? '나빠졌습니다' : '좋아졌습니다') : (up ? '많습니다' : '적습니다'))) + '</div>' };
    }
    // 작업반 비교
    var lns = cbLines21(q);
    if (lns.length >= 2 || (/반별|작업반\s*별|반\s*마다/.test(q) && (lns = L('_line').filter(function (l) { return l.id !== 'OUT'; })).length)) {
      var mt2 = cbMetric21(q) || cbMetric21('불량'); if (mt2.nm === '매출') mt2 = cbMetric21('생산');
      if (!roleIn('adm ceo fm lead')) return { h: '작업반별 비교는 반장·공장장이 봅니다.' };
      var r = cbRange(q), rows = lns.map(function (l) { return { l: l, v: mt2.f(r, l.id) }; });
      return { h: '<b>' + r.lb + ' 작업반별 ' + mt2.nm + '</b>' + cbList(rows, function (x) { return esc(x.l.name) + ' — <b>' + mt2.u(x.v) + '</b>'; }) + (mt2.pct ? '<div class="sub">불량률 = 불량 ÷ (양품 + 불량), 작업일보 기준</div>' : '') };
    }
  }
  if (/작업\s*반\s*별|반별/.test(q) && /(불량|생산|양품|실적|작업\s*시간)/.test(q)) return cbMore21(q + ' 비교');
  // 특정 날·기간 + 불량/출근/출하
  var rx = null; try { rx = cbRangeX(q) || (/어제/.test(q) ? cbRange(q) : null); } catch (e) { rx = null; }
  if (rx && /불량/.test(q) && !/품번|왜|유형|원인|공정|제일|많은|보고|부적합|났|비교/.test(q)) return cbAnswer21(q.replace(/불량(률)?/, '생산'));
  if (rx && rx.from === rx.to && /출근|퇴근|지각|근태/.test(q) && ((typeof cbStaffIn === 'function' && cbStaffIn(q)) || /(^|\s)(내|나|제)\s*(출근|퇴근|근태|지각)/.test(q))) {
    var me1 = myStaff(), ps = (/(^|\s)(내|나|제)\s*(출근|퇴근|근태|지각)/.test(q) ? me1 : cbStaffIn(q)); if (!ps) return null; if (ps !== me1 && !cbCan('attsum')) return cbNo('attsum');
    var ar = attOn(ps.id, rx.from);
    return { h: '<b>' + esc(ps.name) + ' ' + rx.lb + '</b> ' + (ar ? '출근 ' + String(ar.in || '').slice(11, 16) + (ar.out ? ' · 퇴근 ' + String(ar.out).slice(11, 16) : ' · 퇴근 기록 없음') + (ar.kind ? ' · ' + esc(ar.kind) : '') : '출근 기록 없음' + (isHol(rx.from) ? ' (회사 쉬는 날)' : '')) };
  }
  if (rx && rx.from === rx.to && rx.from < t && /출근|결근|지각|근태/.test(q) && !/[가-힣]{2,4}\s*(의\s*)?(출근|근태)/.test(q.replace(/(이번|지난|저번)\s*주|[월화수목금토일]요일|그저께|그제|어제|\d+\s*월|\d+\s*일/g, ''))) {
    if (!cbCan('attsum')) return cbNo('attsum');
    var d = rx.from, st = activeStaff(), on = st.filter(function (s) { return attOn(s.id, d); }), late = on.filter(function (s) { var a = attOn(s.id, d); return a && a.in && (S.cfg.work || {}).start && a.in.slice(11, 16) > S.cfg.work.start; });
    return { h: '<b>' + rx.lb + ' 출근 ' + on.length + ' / ' + st.length + '명</b>' + (isHol(d) ? ' <span class="sub">(회사 쉬는 날)</span>' : '') + cbList(['지각 ' + late.length + '명' + (late.length ? ': ' + late.slice(0, 6).map(function (s) { return esc(s.name); }).join(', ') : ''), '출근 기록 없는 사람 ' + (st.length - on.length) + '명'], function (x) { return x; }) + cbLink('attsum', '근태 집계') };
  }
  if (rx && rx.from === rx.to && /쉬어|쉬나|쉬는\s*날|휴일|노는\s*날|근무\s*(해|하나|일)|일\s*해/.test(q)) { var hd = rx.from, hol = isHol(hd), nm = ((S.cfg.holidays || []).find(function (h) { return (h.d || h.date || h[0]) === hd; }) || {}); return { h: rx.lb + '은 <b>' + (hol ? '회사 쉬는 날' : '근무일') + '</b>입니다.' + (hol && (nm.name || nm[1]) ? ' (' + esc(nm.name || nm[1]) + ')' : '') + '<div class="sub">설정 → 근무 규칙의 휴일 기준</div>' }; }
  if (rx && /출하|납품/.test(q) && !/매출|금액|얼마/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales');
    var sh = L('ship').filter(function (x) { return x.status !== 'cancel' && x.date >= rx.from && x.date <= rx.to; });
    return { h: '<b>' + rx.lb + ' 출하 ' + sh.length + '건</b>' + (sh.length ? cbList(sh.slice(0, 8), function (x) { return esc(x.no) + ' ' + esc(custName(x.cust)) + ' · ' + x.date.slice(5) + ' · ' + (x.status === 'done' ? '확정' : '준비') + ' · ' + cbMoney(shipAmt(x).sup).replace(/<[^>]+>/g, ''); }) : '') };
  }
  // 날짜·시각·요일
  if (/^(오늘|지금)?\s*(날짜|며칠|몇\s*일)\s*(이야|야|인가|이에요|예요)?\s*\??$|^오늘\s*(몇\s*월\s*)?며칠/.test(q)) return { h: '오늘은 <b>' + t.slice(0, 4) + '년 ' + (+t.slice(5, 7)) + '월 ' + (+t.slice(8, 10)) + '일 ' + '일월화수목금토'[dow(t)] + '요일</b>입니다.' + (isHol(t) ? ' 회사 쉬는 날입니다.' : '') };
  if (/^(지금)?\s*몇\s*시\s*(야|에요|예요|인가|지|임)?\s*\??$|지금\s*몇\s*시/.test(q) && !/까지|부터|출근|퇴근|일해|끝나|시작|점심/.test(q)) { var n = new Date(); return { h: '지금 <b>' + n.getHours() + '시 ' + n.getMinutes() + '분</b>입니다.' }; }
  if (/(무슨|몇)\s*요일/.test(q) && !/\d\s*일/.test(q)) return { h: '오늘은 <b>' + '일월화수목금토'[dow(t)] + '요일</b>입니다.' };
  // 남은 날·근무일
  if (/(이번\s*달|이달|올해|연말)\s*(까지)?\s*(며칠|몇\s*일)\s*남|(근무\s*일|일하는\s*날|영업\s*일)\s*(며칠|몇\s*일|수)|(이번\s*달|이달|다음\s*달)\s*(근무\s*일|영업\s*일|일하는\s*날)/.test(q)) {
    var yr = /올해|연말/.test(q), nx = /다음\s*달/.test(q), y = +t.slice(0, 4), mo = +t.slice(5, 7);
    if (nx) { mo++; if (mo > 12) { mo = 1; y++; } }
    var a2 = nx ? y + '-' + cbPad21(mo) + '-01' : yr ? y + '-01-01' : t.slice(0, 8) + '01', b2 = yr ? y + '-12-31' : cbMEnd21(y, mo), all = 0, left = 0;
    for (var dd = a2; dd <= b2; dd = addDays(dd, 1)) if (!isHol(dd)) { all++; if (dd >= t) left++; }
    var lb = nx ? (mo + '월') : yr ? '올해' : '이번 달';
    return { h: '<b>' + lb + ' 근무일 ' + all + '일</b>' + (nx ? '' : ' · 오늘 포함 남은 근무일 <b>' + left + '일</b> · 달력으로 남은 날 ' + (dayDiff(t, b2) + 1) + '일') + '<div class="sub">회사 쉬는 요일·휴일 설정 기준</div>' };
  }
  // 계산: 금액 부가세
  var mv = q.match(/(\d[\d,\.]*)\s*(만|억|천)?\s*원?\s*(의)?\s*(부가\s*세|부가가치세|vat)/i);
  if (mv) { var v = parseFloat(mv[1].replace(/,/g, '')) * ({ '만': 1e4, '억': 1e8, '천': 1e3 }[mv[2]] || 1), inc = /포함|합계|에서/.test(q); var sup = inc ? Math.round(v / 1.1) : v, vat = inc ? v - sup : Math.round(v * 0.1); return { h: inc ? '합계 ' + num(v) + '원 = 공급가 <b>' + num(sup) + '원</b> + 부가세 <b>' + num(vat) + '원</b>' : '공급가 ' + num(v) + '원의 부가세 <b>' + num(vat) + '원</b> · 합계 ' + num(v + vat) + '원' + '<div class="sub">부가세 포함 금액이면 「110만원 부가세 포함」처럼 물어보세요.</div>' }; }
  // 계산: 시급 → 월급
  var hw = q.match(/시급\s*(\d[\d,]*)\s*원?/);
  if (hw && /월급|한\s*달|월\s*급여|얼마/.test(q)) { var w = +hw[1].replace(/,/g, ''), mo2 = w * 209; return { h: '시급 ' + num(w) + '원 × 209시간 = 월 <b>' + num(mo2) + '원</b>' + '<div class="sub">주 40시간 + 주휴 8시간 기준 월 209시간 (참고용). 연장·야간 수당은 별도.' + (S.cfg.minWage && w < S.cfg.minWage ? ' <b style="color:#B42318">설정된 최저시급 ' + num(S.cfg.minWage) + '원보다 낮습니다.</b>' : '') + '</div>' }; }
  // 계산: N시간 연장(야간·휴일) 수당
  var oh = q.match(/(\d+(?:\.\d+)?)\s*시간\s*(연장|잔업|야간|휴일|특근)/);
  if (oh && /수당|얼마|돈/.test(q)) {
    var h = +oh[1], hw2 = (q.match(/시급\s*(\d[\d,]*)/) || [])[1], me = myStaff(), base = hw2 ? +hw2.replace(/,/g, '') : (me && me.payType === 'hour' && me.wage) ? +me.wage : 0, src = hw2 ? '말한 시급' : base ? '내 시급' : '';
    if (!base && me && me.wage) { base = Math.round(+me.wage / 209); src = '내 월급 ÷ 209시간 (어림)'; }
    if (!base) { base = S.cfg.minWage || 0; src = '최저시급(예시)'; }
    var amt = Math.round(base * 1.5 * h), five = S.cfg.over5 !== false;
    return { h: (five ? '<b>' + h + '시간 ' + oh[2] + ' 수당 약 ' + num(amt) + '원</b> <span class="sub">' + num(base) + '원(' + src + ') × 1.5 × ' + h + '시간</span>' : '상시 5인 미만 회사로 설정돼 있어 가산(50%)이 없습니다. 일한 시간만큼 ' + num(base * h) + '원') + '<div class="sub">연장·야간·휴일 근로는 통상임금의 50% 이상 가산 (근로기준법 제56조, 참고용). 야간에 연장이 겹치면 더 붙습니다. 실제 금액은 급여 화면 계산이 기준.</div>' };
  }
  return null;
}
var cbAnswer21 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMore21(q); } catch (e) { r = null; }
  if (!r) return cbAnswer21(q0);
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  return r;
};
