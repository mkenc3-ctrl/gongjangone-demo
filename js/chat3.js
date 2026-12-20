// 팩토리ONE © 2026 이상호 — 젬마봇 3단계 (chat2.js 다음에 읽음)
// 먼저 알려 주기(열면 오늘 꼭 볼 것), 「이 화면」 설명, 몇 명·몇 건, 예정 목록(납기·출하·외주), 수주 잔량, 손해 로트, 다음 질문 추천
'use strict';

/* ---------- 열면 먼저 알려 주기 (그날 처음 한 번) ---------- */
var cbOpen2 = cbOpen;
cbOpen = function () {
  var first = !CB.open && CB.greet !== today();
  cbOpen2();
  if (!first || !CB.open) return;
  CB.greet = today();
  var al = []; try { if (typeof alertList === 'function' && cbCan('brief')) al = alertList().slice(0, 4); } catch (e) { }
  var mine = cbMine();
  if (!al.length && !mine) return;
  CB.log.push(['b', '<b>' + esc(ME ? ME.name : '') + '님, 오늘 먼저 보실 것</b>' +
    (al.length ? cbList(al, function (a) { return '<span class="tag ' + (a[0] === 'bad' ? 'bad' : 'warn') + '">' + (a[0] === 'bad' ? '급함' : '확인') + '</span> ' + esc(a[1]) + (a[3] ? ' <a href="#" onclick="cbGo(\'' + a[3] + '\');return false">열기</a>' : ''); }) : '') +
    (mine ? '<div style="margin-top:4px">' + mine + '</div>' : '') + cbSug(['오늘 챙길 일', '이번 주 납기 예정', '이 화면 설명'])]);
  cbDraw();
};
function cbMine() {   // 내 일: 내 결재 차례, 내 남은 연차
  if (!ME) return ''; var out = [];
  try { var ap = typeof apMine === 'function' ? apMine().length : 0; if (ap) out.push('내가 결재할 문서 <b>' + ap + '건</b>'); } catch (e) { }
  try { var s = staffOf(ME.staff); if (s) { var e = lvEntitle(s); if (e) out.push('내 남은 연차 <b>' + (e.days - lvUsed(s, e.from, e.to)) + '일</b>'); } } catch (e) { }
  return out.join(' · ');
}

/* ---------- 다음 질문 추천 단추 ---------- */
function cbSug(a) { a = (a || []).filter(Boolean).slice(0, 3); return a.length ? '<div class="cbsg">' + a.map(function (x) { return '<button class="btn sm" onclick="cbAsk(\'' + String(x).replace(/'/g, '') + '\')">' + esc(x) + '</button>'; }).join('') + '</div>' : ''; }
var CB_NEXT = [
  [/W\d{2}-\d{3}/i, ['그 작업 왜 늦어', '이번 주 납기 예정']],
  [/매출/, ['지난달보다 매출 늘었어?', '수주 잔량']],
  [/불량|부적합/, ['불량 제일 많은 품번', '불량 왜 생겼어?']],
  [/납기|지연|늦/, ['외주 나간 것', '이번 주 출하 예정']],
  [/재고|자재/, ['이번 주 납기 예정', '결재 대기']],
  [/연차|휴가/, ['연차 제일 많이 남은 사람', '결재 대기']],
  [/이익|손해|원가/, ['손해 본 로트', '불량 제일 많은 품번']],
  [/출근|지각|근태/, ['이번 달 지각 제일 많은 사람', '오늘 챙길 일']],
  [/설비|고장|정비/, ['고장 제일 많은 설비', '예방정비 계획']],
  [/수주|출하/, ['이번 달 매출', '이번 주 출하 예정']]
];

/* ---------- 새 질문들 ---------- */
function cbMore(q) {
  var t = today(), r0 = (location.hash || '#home').slice(1).split('/')[0] || 'home';
  // 이 화면 설명
  if (/이\s*화면|여기(서|는)?\s*(뭐|무엇|어떻게)|지금\s*화면/.test(q)) {
    var n = cbNav(r0), g = (typeof GD !== 'undefined' && GD[r0]) || null;
    if (!n) return { h: '지금 화면 이름을 찾지 못했습니다.' };
    return { h: '<b>지금 화면: ' + esc(n[1]) + '</b>' + (g ? '<div style="margin-top:4px">' + esc(g[0]) + '</div>' + (g[1] ? '<div class="sub">' + esc(g[1]) + '</div>' : '') : '') +
      '<div class="sub" style="margin-top:4px">더 자세한 설명은 머리줄 「프로그램 안내」에 있습니다.</div>', say: n[1] + ' 화면입니다. ' + (g ? g[0] : '') };
  }
  // 몇 명·몇 건·몇 개
  if (/몇\s*(명|건|개|곳|대)|인원|수는|몇이야|얼마나\s*있/.test(q)) {
    if (/외국인/.test(q)) { if (!cbCan('staff')) return cbNo('staff'); var fo = activeStaff().filter(function (s) { return s.foreign; }); return { h: '외국인 직원 <b>' + fo.length + '명</b>' + cbList(fo, function (s) { return esc(s.name) + (s.stayExp ? ' — 체류 만료 ' + s.stayExp : ''); }) + cbLink('staff'), say: '외국인 직원은 ' + fo.length + '명입니다.' }; }
    if (/직원|사람|인원|근로자|작업자/.test(q)) {
      if (!cbCan('staff')) return cbNo('staff'); var st = activeStaff(), by = {}; st.forEach(function (s) { var k = lineName(s.ln); by[k] = (by[k] || 0) + 1; });
      return { h: '재직 직원 <b>' + st.length + '명</b>' + cbList(Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }), function (k) { return esc(k) + ' ' + by[k] + '명'; }) + cbLink('staff'), say: '재직 직원은 ' + st.length + '명입니다.' };
    }
    if (/작업지시|작업|로트/.test(q)) { if (!cbCan('work')) return cbNo('work'); var ws = L('wo').filter(function (w) { return w.status !== 'done' && w.status !== 'cancel'; }); var late = ws.filter(function (w) { return w.due && w.due < t; }).length;
      return { h: '진행 중 작업지시 <b>' + ws.length + '건</b>' + (late ? ' · 납기 지난 것 <b style="color:#b91c1c">' + late + '건</b>' : '') + cbLink('work'), say: '진행 중 작업지시는 ' + ws.length + '건입니다.' }; }
    if (/거래처|고객|업체/.test(q)) { var cs = L('cust'), k2 = {}; cs.forEach(function (c) { k2[c.kind || '기타'] = (k2[c.kind || '기타'] || 0) + 1; }); return { h: '거래처 <b>' + cs.length + '곳</b> · ' + Object.keys(k2).map(function (k) { return esc(k) + ' ' + k2[k]; }).join(' · ') + cbLink('sales'), say: '거래처는 ' + cs.length + '곳입니다.' }; }
    if (/설비|기계/.test(q)) { if (!cbCan('equip')) return cbNo('equip'); var eq = eqList(), dn = eq.filter(function (e) { return e.status && e.status !== 'run'; }).length; return { h: '설비 <b>' + eq.length + '대</b>' + (dn ? ' · 멈춤·점검 ' + dn + '대' : ' · 모두 가동') + cbLink('equip') }; }
    if (/품목|자재|품번/.test(q)) { if (!cbCan('stock')) return cbNo('stock'); return { h: '등록 품목 <b>' + L('item').length + '개</b> · 안전재고 미달 ' + stockLow().length + '개' + cbLink('stock') }; }
  }
  // 예정: 이번 주·다음 주 납기·출하
  if (/예정|다가오|앞으로|남은\s*납기/.test(q) && /납기|출하|작업/.test(q)) {
    if (!cbCan('work')) return cbNo('work');
    var wk = /다음\s*주/.test(q), mon = addDays(t, -((pd(t).getDay() + 6) % 7)), from = wk ? addDays(mon, 7) : t, to = wk ? addDays(mon, 13) : addDays(t, 7);
    if (/이번\s*달/.test(q)) { from = t; to = addDays(t.slice(0, 8) + '01', 32).slice(0, 8) + '01'; to = addDays(to, -1); }
    var lb = wk ? '다음 주' : /이번\s*달/.test(q) ? '이번 달 남은' : '앞으로 7일';
    var ws2 = L('wo').filter(function (w) { return w.status !== 'done' && w.status !== 'cancel' && w.due && w.due >= from && w.due <= to; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; });
    return { h: '<b>' + lb + ' 납기 예정 ' + ws2.length + '건</b> <span class="sub">' + from + ' ~ ' + to + '</span>' +
      (ws2.length ? cbList(ws2, function (w) { var f = typeof woForecast === 'function' ? woForecast(w) : null; return esc(w.no + ' ' + (w.name || '')) + ' — ' + w.due.slice(5) + '(' + '일월화수목금토'[dow(w.due)] + ') · ' + woPct(w) + '%' + (f && f.late > 0 ? ' <span class="tag bad">' + f.late + '일 늦을 듯</span>' : ''); }) : ' 없습니다.') + cbLink('work'),
      say: lb + ' 납기 예정은 ' + ws2.length + '건입니다.' };
  }
  // 외주 나간 것
  if (/외주/.test(q) && /나간|나가|진행|있|현황|중/.test(q)) {
    if (!cbCan('work')) return cbNo('work'); var out = [];
    L('wo').forEach(function (w) { if (w.status === 'done' || w.status === 'cancel') return; var c = woCur(w); if (c && c.ln === 'OUT') out.push([w, c]); });
    return { h: '<b>지금 외주 공정에 있는 작업 ' + out.length + '건</b>' + (out.length ? cbList(out, function (x) { return esc(x[0].no + ' ' + (x[0].name || '')) + ' — 「' + esc(x[1].name) + '」 · 납기 ' + (x[0].due || '').slice(5); }) : ' 없습니다.') + cbLink('work') };
  }
  // 수주 잔량
  if (/수주\s*잔|잔량|남은\s*수주|못\s*보낸|미출하/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales'); var rows = [], amt = 0;
    L('sorder').forEach(function (so) { var s = soState(so); if (s === 'done' || s === 'cancel') return; so.lines.forEach(function (l, i) { var left = l.qty - shippedQty(so.id, i); if (left > 0) { rows.push([so, l, left]); amt += left * (l.price || 0); } }); });
    rows.sort(function (a, b) { return (a[1].due || a[0].due || '') < (b[1].due || b[0].due || '') ? -1 : 1; });
    return { h: '<b>아직 안 보낸 수주 ' + rows.length + '줄 · 약 ' + cbMoney(amt) + '</b>' + cbList(rows, function (x) { var it = byId('item', x[1].item) || {}; return esc((x[0].no || '') + ' ' + custName(x[0].cust) + ' · ' + (it.code || it.name || x[1].name || '')) + ' — 남은 ' + num(x[2]) + (x[1].due || x[0].due ? ' · 납기 ' + String(x[1].due || x[0].due).slice(5) : ''); }) + cbLink('sales'), say: '아직 안 보낸 수주는 약 ' + cbMoney(amt).replace(/<[^>]+>/g, '') + '입니다.' };
  }
  // 손해 본 로트
  if (/손해|적자|마이너스/.test(q) && /로트|작업|건|봤/.test(q)) {
    if (!cbCan('bom')) return cbNo('bom'); var ls = lossLots(/올해/.test(q) ? dayDiff(t.slice(0, 4) + '-01-01', t) : 90);
    return { h: '<b>최근 ' + (/올해/.test(q) ? '올해' : '90일') + ' 손해 본 로트 ' + ls.length + '건</b> <span class="sub">실제 원가가 수주 단가보다 높음</span>' + (ls.length ? cbList(ls, function (x) { return esc(x.w.no + ' ' + (x.w.code || '') + ' ' + (x.w.name || '')) + ' — <b style="color:#b91c1c">' + x.m.toFixed(1) + '%</b> (개당 원가 ' + num(Math.round(x.c.unit)) + '원 / 단가 ' + num(x.c.price) + '원)'; }) : ' 없습니다.') + cbLink('bom/cost', '로트 원가') };
  }
  if (/예방\s*정비|정비\s*계획|정비\s*일정/.test(q)) { if (!cbCan('pmplan')) return cbNo('pmplan'); var pm = eqPmPlan(30); return { h: '<b>앞으로 30일 예방정비 ' + pm.length + '건</b>' + cbList(pm, function (x) { return esc((x.e || x.eq || {}).name || '') + ' — ' + (x.d || x.date || '') + (x.over ? ' <span class="tag bad">기한 지남</span>' : ''); }) + cbLink('pmplan') }; }
  return null;
}

/* ---------- 감싸기 ---------- */
var cbAnswer3 = cbAnswer;
cbAnswer = function (q0) {
  var q = cbCtxFill(cbNorm(q0)), r = null;
  try { r = cbMore(q); } catch (e) { r = null; }
  if (r) { cbCtxSave(q); CB.wantAgent = false; } else r = cbAnswer3(q0);
  if (!r.miss && !/cbDo\(/.test(r.h || '')) {
    var nx = CB_NEXT.find(function (x) { return x[0].test(q); });
    if (nx) r.h += cbSug(nx[1].filter(function (s) { return s !== q0; }));
  }
  return r;
};
