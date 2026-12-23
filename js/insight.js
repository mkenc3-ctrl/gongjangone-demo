// 팩토리ONE © 2026 이상호 — 아침 보고 한 장 · 알림 기준 · 납기 예측 · 손익(로트·품번) · 예방정비 계획표
'use strict';

/* ---------- 알림 기준 (회사가 정함) ---------- */
var ALERT_DEF = { bad: 3, due: 3, cal: 14, stay: 30, pm: 7, stock: true, loss: true };
function alertCfg() { var c = S.cfg.alerts || {}, o = {}; Object.keys(ALERT_DEF).forEach(function (k) { o[k] = c[k] != null ? c[k] : ALERT_DEF[k]; }); return o; }
function alertSave() {
  var c = {}; ['bad', 'due', 'cal', 'stay', 'pm'].forEach(function (k) { var v = +val('al_' + k); c[k] = v >= 0 ? v : ALERT_DEF[k]; });
  c.stock = document.getElementById('al_stock').checked; c.loss = document.getElementById('al_loss').checked;
  S.cfg.alerts = c; chg('cfg', 'alerts', '알림 기준 바꿈', JSON.stringify(c)); save(); toast('알림 기준을 저장했습니다'); render();
}
function alertList() {   // 기준을 넘은 것 → [수준, 글, 설명, 경로]
  var c = alertCfg(), t = today(), out = [];
  var y = addDays(t, -1), g = 0, b = 0; L('prod').forEach(function (p) { if (p.date === y) { g += p.good || 0; b += p.bad || 0; } });
  if (g + b && b * 100 / (g + b) > c.bad) out.push(['bad', '어제 불량률 ' + (b * 100 / (g + b)).toFixed(1) + '% (기준 ' + c.bad + '%)', '양품 ' + g + ' · 불량 ' + b, 'prod']);
  L('wo').forEach(function (w) { if (w.status === 'done' || !w.due) return; var n = dayDiff(t, w.due), f = woForecast(w);
    if (n <= c.due) out.push([n < 0 ? 'bad' : 'warn', '납기 ' + (n < 0 ? (-n) + '일 지남' : 'D-' + n) + ' ' + w.no + ' ' + (w.name || ''), '진행 ' + woPct(w) + '%', 'work']);
    else if (f.late > 0) out.push(['warn', '납기 지연 예상 ' + w.no + ' (' + f.late + '일)', f.why, 'work']); });
  if (c.stock && typeof stockLow === 'function') { var lo = stockLow(); if (lo.length) out.push(['warn', '안전재고 미달 ' + lo.length + '품목', lo.slice(0, 3).map(function (i) { return i.name; }).join(', '), 'buy']); }
  var cal = L('item').filter(function (i) { return i.kind === '측정구' && !i.off && i.calDue && dayDiff(t, i.calDue) <= c.cal; });
  if (cal.length) out.push([cal.some(function (i) { return i.calDue < t; }) ? 'bad' : 'warn', '측정구 교정 ' + c.cal + '일 안 ' + cal.length + '개', cal.slice(0, 3).map(function (i) { return i.name + ' ' + i.calDue; }).join(', '), 'stock']);
  var fs = []; activeStaff().forEach(function (s) { if (s.foreign) [s.stayExp, s.permitExp].forEach(function (d) { if (d && dayDiff(t, d) <= c.stay) fs.push(s.name + ' ' + d); }); });
  if (fs.length) out.push(['warn', '외국인 체류·고용허가 ' + c.stay + '일 안 ' + fs.length + '건', fs.slice(0, 3).join(', '), 'foreign']);
  var pm = eqPmPlan(c.pm).filter(function (x) { return x.d <= addDays(t, c.pm); });
  if (pm.length) out.push(['', '예방정비 ' + c.pm + '일 안 ' + pm.length + '건', pm.slice(0, 3).map(function (x) { return x.e.name + ' ' + x.d; }).join(', '), 'pmplan']);
  if (c.loss) { var ls = lossLots(30); if (ls.length) out.push(['warn', '최근 30일 손해 로트 ' + ls.length + '건', ls.slice(0, 3).map(function (x) { return x.w.no + ' ' + (x.w.name || ''); }).join(', '), 'bom/cost']); }
  return out;
}
function alertTodo() { return alertList().filter(function (x) { return /불량률|지연 예상|손해/.test(x[1]); }).map(function (x) { return [x[0] || 'warn', x[1], x[2], x[3]]; }); }   // 첫 화면 「오늘 챙길 일」에 더함 (다른 것은 이미 있음)

/* ---------- 납기 예측: 남은 계획 시간 ÷ 최근 하루 작업 시간 ---------- */
function woForecast(w) {
  var t = today(), left = 0, mine = prodOfWo(w.id);
  (w.steps || []).forEach(function (s) { if (s.done || s.ln === 'OUT') return; var used = mine.filter(function (p) { return p.step === s.id; }).reduce(function (q, p) { return q + (+p.hrs || 0); }, 0); left += Math.max(0, (+s.plan || 0) - used); });
  var outLeft = (w.steps || []).filter(function (s) { return !s.done && s.ln === 'OUT'; }).length * 3;   // 외주 공정은 3일로 봄
  var from = addDays(t, -14), hrs = 0, days = {}; mine.forEach(function (p) { if (p.date >= from) { hrs += +p.hrs || 0; days[p.date] = 1; } });
  var nd = Object.keys(days).length, rate = nd ? hrs / 14 * 7 / 5 : 0;   // 일하는 날 하루 평균 시간
  if (!rate) {   // 이 작업지시 기록이 없으면 회사 전체 최근 2주 작업 시간 ÷ 진행 중 작업지시 수
    var lc = lcFresh(), fk = '__fc' + from;   // 회사 전체 값은 자료가 바뀔 때까지 한 번만 셈
    if (lc[fk] == null) { var all = 0; R('prod').forEach(function (p) { if (!p.del && p.date >= from) all += +p.hrs || 0; }); var act = L('wo').filter(function (x) { return x.status !== 'done'; }).length || 1; lc[fk] = Math.max(4, all / 14 * 7 / 5 / act); }
    rate = lc[fk];
  }
  var st0 = w.start && w.start > t ? w.start : t;
  var need = Math.ceil(left / rate) + outLeft, d = st0, k = 0;
  while (k < need) { d = addDays(d, 1); if (!isHol(d)) k++; }
  var late = w.due ? dayDiff(w.due, d) : 0;
  return { end: d, late: late, left: Math.round(left), rate: Math.round(rate * 10) / 10,
    why: '남은 계획 ' + Math.round(left) + '시간' + (outLeft ? ' + 외주 ' + outLeft / 3 + '공정' : '') + ', 최근 2주 하루 평균 ' + (Math.round(rate * 10) / 10) + '시간 → ' + d + ' 끝날 것으로 봄' };
}

/* ---------- 손익: 끝난 로트의 실제 원가 vs 수주 단가 ---------- */
function lossLots(days) {
  var from = addDays(today(), -(days || 3650));
  return L('wo').filter(function (w) { return w.status === 'done' && (w.doneAt || '') >= from; }).map(function (w) { var c = woCost(w); return { w: w, c: c, m: c.price && c.unit ? (c.price - c.unit) / c.price * 100 : null }; })
    .filter(function (x) { return x.m != null && x.m < 0; }).sort(function (a, b) { return a.m - b.m; });
}
function profitByCode() {
  var by = {}; L('wo').filter(function (w) { return w.status === 'done'; }).forEach(function (w) { var c = woCost(w); if (!c.price || !c.good) return; var k = w.code || w.name; by[k] = by[k] || { code: k, name: w.name, sales: 0, cost: 0, n: 0 }; by[k].sales += c.price * c.good; by[k].cost += c.tot; by[k].n++; });
  return Object.keys(by).map(function (k) { var x = by[k]; x.m = x.sales ? (x.sales - x.cost) / x.sales * 100 : 0; return x; }).sort(function (a, b) { return a.m - b.m; });
}

/* ---------- 예방정비 계획 (주기 반복) ---------- */
function eqPmPlan(days) {
  var t = today(), end = addDays(t, days || 60), out = [];
  eqList().forEach(function (e) { if (!e.pmEvery) return; var d = e.lastPm ? addDays(e.lastPm, +e.pmEvery) : t, n = 0; if (d < t) out.push({ e: e, d: d, over: true });
    while (d < t) d = addDays(d, +e.pmEvery); while (d <= end && n < 20) { out.push({ e: e, d: d }); d = addDays(d, +e.pmEvery); n++; } });
  return out.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
}
V.pmplan = function (arg) {
  var n = +(arg || 60), pl = eqPmPlan(n), t = today();
  var bar = '<div class="bar noprint"><select style="width:auto" onchange="go(\'pmplan/\'+this.value)">' + sel([['30', '30일'], ['60', '60일'], ['90', '90일']], String(n)) + '</select><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄</button><button class="btn" onclick="go(\'equip\')">설비관리로</button></div>';
  var byM = {}; pl.forEach(function (x) { var m = x.over ? '지남' : x.d.slice(0, 7); (byM[m] = byM[m] || []).push(x); });
  var h = bar + '<div class="note">설비마다 정한 예방정비 주기와 마지막 정비일로 앞으로 ' + n + '일 정비 일정을 만듭니다. 정비를 하면 설비관리 → 예방정비에서 「했음」을 누르세요.</div>';
  h += Object.keys(byM).sort().map(function (m) { return '<div class="card"><h3>' + (m === '지남' ? '<span style="color:#b91c1c">기한 지남</span>' : m.replace('-', '년 ') + '월') + ' <span class="sub">' + byM[m].length + '건</span></h3><table class="t"><thead><tr><th style="width:110px">날짜</th><th>설비</th><th>' + LW() + '</th><th class="n">주기(일)</th><th style="width:90px">확인</th></tr></thead><tbody>' +
    byM[m].map(function (x) { return '<tr><td>' + x.d + ' <span class="sub">' + '일월화수목금토'[dow(x.d)] + '</span></td><td><b>' + esc(x.e.name) + '</b> <span class="sub">' + esc(x.e.code || '') + '</span></td><td>' + esc(lineName(x.e.ln)) + '</td><td class="n">' + x.e.pmEvery + '</td><td style="border-bottom:1px solid #999"></td></tr>'; }).join('') + '</tbody></table></div>'; }).join('') || empty('예방정비 주기가 정해진 설비가 없습니다');
  return { title: '예방정비 계획표', html: h };
};

/* ---------- 아침 보고 한 장 ---------- */
function briefData() {
  var t = today(), y = addDays(t, -1); while (isHol(y) && dayDiff(y, t) < 5) y = addDays(y, -1);
  var g = 0, b = 0, h = 0, byS = {}; L('prod').forEach(function (p) { if (p.date === y) { g += p.good || 0; b += p.bad || 0; h += +p.hrs || 0; if (p.bad) byS[p.stepName || '기타'] = (byS[p.stepName || '기타'] || 0) + p.bad; } });
  var st = activeStaff(), inn = attOfDay(t).filter(function (a) { return a.in; }).length, lv = attOfDay(t).filter(function (a) { return a.leave; }).length;
  var wo = L('wo').filter(function (w) { return w.status !== 'done'; }).map(function (w) { return { w: w, n: w.due ? dayDiff(t, w.due) : 99, f: woForecast(w) }; }).filter(function (x) { return x.n <= 7 || x.f.late > 0; }).sort(function (a, b) { return a.n - b.n; });
  var m = t.slice(0, 7), sh = 0, pm0 = addDays(m + '-01', -1).slice(0, 7), shp = 0, dd = +t.slice(8, 10);
  L('ship').forEach(function (s) { if (s.status !== 'done') return; if (s.date.slice(0, 7) === m) sh += shipAmt(s).sup; else if (s.date.slice(0, 7) === pm0 && +s.date.slice(8, 10) <= dd) shp += shipAmt(s).sup; });
  return { t: t, y: y, g: g, b: b, h: h, byS: byS, st: st.length, inn: inn, lv: lv, wo: wo, ap: typeof apMine === 'function' ? apMine() : [], al: alertList(), sh: sh, shp: shp, low: typeof stockLow === 'function' ? stockLow() : [] };
}
V.brief = function () {
  var D = briefData(), rt = D.g + D.b ? (D.b * 100 / (D.g + D.b)).toFixed(1) : '0', c = alertCfg();
  var k = function (lb, v, s, bad) { return '<div class="k"><div class="sub">' + lb + '</div><div style="font-size:26px;font-weight:700' + (bad ? ';color:#b91c1c' : '') + '">' + v + '</div><div class="sub">' + s + '</div></div>'; };
  var h = '<div class="bar noprint"><button class="btn pri" onclick="window.print()">' + ic('print') + '인쇄 (A4 한 장)</button><button class="btn" onclick="briefSay()">' + ic('play') + '소리로 듣기</button><button class="btn" onclick="alertEdit()">' + ic('gear') + '알림 기준</button></div>';
  h += '<div class="doc brief"><h2 style="margin:0 0 2px">아침 보고 <span class="sub" style="font-size:15px;font-weight:500">' + D.t + ' (' + '일월화수목금토'[dow(D.t)] + ') · ' + esc(S.co.name || '') + '</span></h2><div class="sub" style="margin-bottom:10px">자동으로 모은 숫자입니다. 기준은 「알림 기준」에서 회사가 정합니다.</div>';
  h += '<div class="kg" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">' + k(D.y === addDays(D.t, -1) ? '어제 생산' : D.y + ' 생산', num(D.g) + '개', '불량 ' + D.b + ' · ' + Math.round(D.h) + '시간') + k('불량률', rt + '%', '기준 ' + c.bad + '%', +rt > c.bad) +
    k('오늘 출근', D.inn + ' / ' + D.st, '휴가 ' + D.lv + '명') + k('이번 달 매출', cbMoney(D.sh), '지난달 같은 날까지 ' + cbMoney(D.shp)) + '</div>';
  h += '<h3 style="margin:14px 0 4px">1. 기준을 넘은 것 (' + D.al.length + ')</h3>' + (D.al.length ? '<table class="t"><tbody>' + D.al.map(function (x) { return '<tr><td style="width:60px">' + (x[0] === 'bad' ? '<span class="tag bad">급함</span>' : x[0] === 'warn' ? '<span class="tag warn">확인</span>' : '<span class="tag">참고</span>') + '</td><td><b>' + esc(x[1]) + '</b><div class="sub">' + esc(x[2] || '') + '</div></td></tr>'; }).join('') + '</tbody></table>' : '<div class="sub">없습니다.</div>');
  h += '<h3 style="margin:14px 0 4px">2. 납기 7일 안·지연 예상 작업지시 (' + D.wo.length + ')</h3>' + (D.wo.length ? '<table class="t"><thead><tr><th>작업지시</th><th>납기</th><th class="n">진행</th><th>예상 완료</th><th>지금 공정</th></tr></thead><tbody>' + D.wo.slice(0, 10).map(function (x) { var cu = woCur(x.w); return '<tr><td><b>' + esc(x.w.no) + '</b> ' + esc(x.w.name || '') + '</td><td>' + esc(x.w.due || '') + ' <span class="sub">' + (x.n < 0 ? (-x.n) + '일 지남' : 'D-' + x.n) + '</span></td><td class="n">' + woPct(x.w) + '%</td><td>' + x.f.end + (x.f.late > 0 ? ' <span class="tag bad">' + x.f.late + '일 늦음</span>' : '') + '</td><td>' + esc(cu ? cu.name : '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="sub">없습니다.</div>');
  h += '<h3 style="margin:14px 0 4px">3. 결재 대기 (' + D.ap.length + ')</h3>' + (D.ap.length ? '<div>' + D.ap.slice(0, 8).map(function (a) { return esc(a.no + ' ' + a.title); }).join(' · ') + '</div>' : '<div class="sub">없습니다.</div>');
  var ks = Object.keys(D.byS).sort(function (a, b) { return D.byS[b] - D.byS[a]; });
  h += '<h3 style="margin:14px 0 4px">4. 불량이 난 공정</h3><div>' + (ks.length ? esc(ks.map(function (k2) { return k2 + ' ' + D.byS[k2]; }).join(', ')) : '<span class="sub">없습니다.</span>') + '</div>';
  h += '<h3 style="margin:14px 0 4px">5. 재고 부족 (' + D.low.length + ')</h3><div>' + (D.low.length ? esc(D.low.slice(0, 10).map(function (i) { return i.name + ' ' + stockOf(i.id) + '/' + i.safe; }).join(', ')) : '<span class="sub">없습니다.</span>') + '</div>';
  h += '<table style="margin-top:18px;width:auto;margin-left:auto" class="t"><tbody><tr><th style="width:80px;text-align:center">공장장</th><th style="width:80px;text-align:center">대표</th></tr><tr><td style="height:48px"></td><td></td></tr></tbody></table></div>';
  return { title: '아침 보고', html: h };
};
function briefSay() {
  var D = briefData(), rt = D.g + D.b ? (D.b * 100 / (D.g + D.b)).toFixed(1) : '0', L2 = [];
  L2.push('아침 보고입니다. 어제 양품 ' + D.g + '개, 불량 ' + D.b + '개, 불량률 ' + rt + '퍼센트입니다.');
  L2.push('오늘 출근은 ' + D.inn + '명입니다.');
  if (D.al.length) { L2.push('기준을 넘은 것이 ' + D.al.length + '가지 있습니다.'); D.al.slice(0, 4).forEach(function (x, i) { L2.push((i + 1) + '번, ' + x[1] + '.'); }); }
  var late = D.wo.filter(function (x) { return x.f.late > 0; }); if (late.length) L2.push('납기 지연이 예상되는 작업지시가 ' + late.length + '건입니다.');
  if (D.ap.length) L2.push('결재 대기 ' + D.ap.length + '건입니다.');
  voiceSay(L2);
}
function alertEdit() {
  var c = alertCfg(), f = function (k, lb, u) { return fld(lb, '<div class="row"><input id="al_' + k + '" type="number" min="0" value="' + c[k] + '" style="width:90px"> <span class="sub">' + u + '</span></div>'); };
  modal('<h2>알림 기준</h2><div class="sub">넘으면 아침 보고·첫 화면 「오늘 챙길 일」·젬마봇에 나옵니다.</div><div class="fl">' + f('bad', '어제 불량률이 이보다 높으면', '%') + f('due', '납기가 이 날 수 안으로 남으면', '일') + f('cal', '측정구 교정이 이 날 수 안이면', '일') + f('stay', '외국인 체류·고용허가 만료가 이 날 수 안이면', '일') + f('pm', '예방정비가 이 날 수 안이면', '일') +
    fld('그 밖에', '<label class="ck"><input type="checkbox" id="al_stock"' + (c.stock ? ' checked' : '') + '> 안전재고 미달 알림</label><label class="ck" style="margin-left:14px"><input type="checkbox" id="al_loss"' + (c.loss ? ' checked' : '') + '> 손해 본 로트 알림</label>') +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="alertSave();closeModal()">저장</button></div>');
}
