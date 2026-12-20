// 팩토리ONE © 2026 이상호 — 젬마봇 19단계 (chat18.js 다음에 읽음)
// 반장·공장장 질문: 확인 안 한 작업일보, 작업일보 안 쓴 사람, 일 없는·바쁜 사람, 병목, 외주 들어올 날·늦은 외주, 출하 대기·오늘 출하, 마감 안 된 반, TBM 안 한 반, 위험성평가, 검사 대기
'use strict';
function cbMyLns19() { if (roleIn('adm ceo fm')) return null; var me = myStaff(); if (!me) return []; var ls = L('_line').filter(function (l) { return l.lead === me.id; }).map(function (l) { return l.id; }); if (!ls.length && me.ln) ls = [me.ln]; return ls; }
function cbInLn19(ln, ls) { return !ls || ls.indexOf(ln) >= 0; }
function cbWorkLns19() { return L('_line').filter(function (l) { return l.id !== 'OUT' && !/사무|기술|CAM/.test(l.name || ''); }); }
function cbMore19(q) {
  var t = today(), ls = cbMyLns19();
  // 확인 안 한 작업일보
  if (/(확인|승인|검토)\s*(안\s*한|안한|안\s*된|대기|해야\s*할|할)\s*(작업\s*일보|실적|일보)|(작업\s*일보|실적|일보)\s*(확인|승인)\s*(대기|안|해\s*줘|할\s*거|해야)/.test(q)) {
    if (!roleIn('adm ceo fm lead')) return { h: '작업일보 확인은 반장·공장장이 합니다. 내 작업일보는 작업일보 화면에서 볼 수 있습니다.' + cbLink('prod', '작업일보') };
    var ps = L('prod').filter(function (p) { return !p.ok && cbInLn19(p.ln, ls) && p.date >= addDays(t, -14); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    return { h: '<b>확인 안 한 작업일보 ' + ps.length + '건</b> <span class="sub">최근 14일' + (ls ? ' · 내 작업반' : '') + '</span>' + (ps.length ? cbList(ps.slice(0, 8), function (p) { var w = byId('wo', p.wo) || {}; return p.date.slice(5) + ' ' + esc((staffOf(p.staff) || {}).name || '') + ' · ' + esc(w.no || '') + ' 양품 ' + (p.good || 0) + ' 불량 ' + (p.bad || 0) + ' · ' + Math.round((+p.hrs || 0) * 10) / 10 + '시간'; }) + '<div class="sub">확인은 작업일보 화면에서 한 번에 할 수 있습니다 (내용을 보고 확인하세요).</div>' : ' — 모두 확인했습니다.') + cbLink('prod', '작업일보') };
  }
  // 작업일보 안 쓴 사람 (오늘 출근했는데)
  if (/(작업\s*일보|실적|일보)\s*(안\s*쓴|안쓴|안\s*올린|안\s*넣은|빠진|누락)|(안\s*쓴|안\s*올린)\s*사람/.test(q)) {
    if (!roleIn('adm ceo fm lead')) return { h: '반장·공장장이 보는 내용입니다.' };
    var d = /어제/.test(q) ? addDays(t, -1) : t, lns = cbWorkLns19().map(function (l) { return l.id; });
    var wr = {}; L('prod').forEach(function (p) { if (p.date === d) wr[p.staff] = 1; });
    var miss = activeStaff().filter(function (s) { return lns.indexOf(s.ln) >= 0 && cbInLn19(s.ln, ls) && attOn(s.id, d) && !wr[s.id]; });
    return { h: '<b>' + cbDayLb(d) + ' 출근했는데 작업일보 없는 사람 ' + miss.length + '명</b>' + (miss.length ? cbList(miss.slice(0, 12), function (s) { return esc(s.name) + ' · ' + esc(lineName(s.ln)); }) : ' — 없습니다.') + '<div class="sub">생산 작업반 기준. 교육·청소 등으로 작업이 없던 날일 수 있습니다.</div>' };
  }
  // 일 없는 사람 / 바쁜 사람
  if (/(일\s*없는|놀고\s*있는|한가한|여유\s*있는)\s*(사람|직원|작업자)|누구(한테|에게)\s*(일|작업)\s*(줘|주|맡)|(바쁜|일\s*많은|과부하)\s*(사람|직원|작업자|반)|작업\s*배정/.test(q)) {
    if (!roleIn('adm ceo fm lead')) return { h: '작업 배정은 반장·공장장이 봅니다. 내 작업은 「내 작업」으로 물어보세요.' };
    var d0 = addDays(t, -6), hr = {};
    L('prod').forEach(function (p) { if (p.date >= d0 && p.date <= t) hr[p.staff] = (hr[p.staff] || 0) + (+p.hrs || 0); });
    var lns2 = cbWorkLns19().map(function (l) { return l.id; }), ss = activeStaff().filter(function (s) { return lns2.indexOf(s.ln) >= 0 && cbInLn19(s.ln, ls); }).map(function (s) { return { s: s, h: Math.round((hr[s.id] || 0) * 10) / 10, at: !!attOn(s.id, t) }; });
    var busy = /바쁜|많은|과부하/.test(q);
    ss.sort(function (a, b) { return busy ? b.h - a.h : a.h - b.h; });
    var anyAt = ss.some(function (x) { return x.at; }), top = busy ? ss.slice(0, 6) : (anyAt ? ss.filter(function (x) { return x.at; }) : ss).slice(0, 6);
    return { h: '<b>' + (busy ? '최근 7일 작업 시간 많은 사람' : (anyAt ? '오늘 출근했고 ' : '') + '최근 7일 작업 시간 적은 사람') + '</b>' + (!busy && !anyAt ? ' <span class="sub">(오늘 출근 기록이 아직 없어 전체 기준)</span>' : '') + (top.length ? cbList(top, function (x) { return esc(x.s.name) + ' · ' + esc(lineName(x.s.ln)) + ' — ' + x.h + '시간'; }) : ' 없음') + '<div class="sub">작업일보 시간 기준입니다. 교육·설비 점검·준비 작업은 빠질 수 있으니 반장 판단으로 정하세요.</div>' };
  }
  // 병목·어디가 밀려
  if (/병목|(어디|어느\s*(공정|반))\s*(가|에서)?\s*(밀려|막혀|쌓여|늦어)|(밀린|쌓인|대기\s*중인)\s*공정|공정\s*(대기|부하)/.test(q)) {
    if (!cbCan('work')) return cbNo('work');
    var by = {}; L('wo').forEach(function (w) { if (w.status === 'done' || w.status === 'cancel') return; var c = woCur(w); if (!c) return; var k = c.ln || '?'; by[k] = by[k] || { n: 0, late: 0, ws: [] }; by[k].n++; by[k].ws.push(w.no); if (w.due && w.due < addDays(t, 7)) by[k].late++; });
    var ks = Object.keys(by).sort(function (a, b) { return by[b].n - by[a].n || by[b].late - by[a].late; });
    if (!ks.length) return { h: '진행 중인 작업이 없습니다.' };
    return { h: '<b>공정별로 기다리는 작업</b> <span class="sub">지금 그 공정 차례인 작업지시 수</span>' + cbList(ks.slice(0, 6), function (k) { return '<b>' + esc(k === 'OUT' ? '외주' : lineName(k)) + '</b> ' + by[k].n + '건' + (by[k].late ? ' · 7일 안 납기 ' + by[k].late + '건' : '') + ' <span class="sub">' + by[k].ws.slice(0, 4).join(', ') + '</span>'; }) + '<div class="sub">맨 위가 가장 많이 쌓인 곳입니다. 잔업·순서 바꾸기·외주를 검토하세요.</div>' + cbSug(['납기 위험', '외주 늦은 거']) };
  }
  // 외주 언제 들어와 / 늦은 외주
  if (/외주/.test(q) && /(언제|들어와|들어오|입고|돌아|받|늦은|지연|안\s*온|밀린)/.test(q) && !/비|금액|얼마/.test(q)) {
    if (!cbCan('work')) return cbNo('work');
    var out = []; L('wo').forEach(function (w) { if (w.status === 'done' || w.status === 'cancel') return; var s = woCur(w); if (s && s.ln === 'OUT') { var days = s.sent ? dayDiff(s.sent, t) : null; out.push({ w: w, s: s, days: days, late: (days != null && days >= 10) || (w.due && w.due <= addDays(t, 7)) }); } });
    var lateOnly = /늦은|지연|안\s*온|밀린/.test(q), xs = lateOnly ? out.filter(function (x) { return x.late; }) : out;
    xs.sort(function (a, b) { return (b.days || 0) - (a.days || 0); });
    return { h: '<b>' + (lateOnly ? '챙겨야 할 외주 ' : '지금 외주 공정에 있는 작업 ') + xs.length + '건</b>' + (xs.length ? cbList(xs.slice(0, 8), function (x) { return esc(x.w.no) + ' 「' + esc(x.s.name) + '」 ' + esc(custName(x.s.vendor) || '') + ' · ' + (x.s.sent ? '보낸 날 ' + String(x.s.sent).slice(5, 10) + ' (' + x.days + '일째)' : '<span class="sub">아직 안 보냄</span>') + ' · 납기 ' + (x.w.due || '').slice(5) + (x.late ? ' <b style="color:#B42318">확인 필요</b>' : ''); }) : '') + '<div class="sub">돌아올 날은 프로그램에 따로 적는 칸이 없어 「보낸 지 10일 이상」 또는 「납기 7일 안」을 확인 필요로 표시합니다. 업체에 전화로 확인하세요.</div>' };
  }
  // 출하 대기·오늘 출하
  if (/(출하|납품)\s*(대기|준비|예정|할\s*거|나갈|해야)|(오늘|내일|이번\s*주)\s*(출하|납품)/.test(q) && !/금액|매출|얼마|실적/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales');
    var e = /이번\s*주/.test(q) ? addDays(monday(t), 6) : /내일/.test(q) ? addDays(t, 1) : /오늘/.test(q) ? t : addDays(t, 14), s0 = /내일/.test(q) ? addDays(t, 1) : '0';
    var rd = L('ship').filter(function (x) { return x.status !== 'done' && x.status !== 'cancel' && x.date >= s0 && x.date <= e; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var dueSo = []; L('sorder').forEach(function (o) { (o.lines || []).forEach(function (l, i) { var left = (+l.qty || 0) - shippedQty(o.id, i); if (left > 0 && l.due && l.due >= s0 && l.due <= e) dueSo.push({ o: o, l: l, left: left }); }); });
    return { h: '<b>출하 준비된 것 ' + rd.length + '건</b>' + (rd.length ? cbList(rd.slice(0, 6), function (x) { return esc(x.no) + ' ' + esc(custName(x.cust)) + ' · ' + x.date.slice(5) + ' · ' + x.lines.length + '품목' + (x.insp ? '' : ' <span class="sub">(출하검사 전)</span>'); }) : '') + '<div style="margin-top:6px"><b>납기가 다가온 수주 ' + dueSo.length + '줄</b></div>' + (dueSo.length ? cbList(dueSo.slice(0, 6), function (x) { return esc(x.o.no) + ' ' + esc(custName(x.o.cust)) + ' · ' + esc(x.l.code || '') + ' 남은 ' + x.left + ' · 납기 ' + x.l.due.slice(5); }) : '') + cbLink('sales', '수주·출하·매출') };
  }
  // 마감 안 된 반
  if (/(마감|일일\s*마감)\s*(안\s*된|안된|안\s*한|안한|못\s*한|해야|현황|했어|했나)|(오늘|어제)\s*마감/.test(q) && !/급여|월\s*마감|결산/.test(q)) {
    if (!cbCan('close') && !cbCan('prod')) return cbNo('prod');
    var d2 = /어제/.test(q) ? addDays(t, -1) : t, lns3 = cbWorkLns19().filter(function (l) { return cbInLn19(l.id, ls); });
    if (isHol(d2)) return { h: cbDayLb(d2) + '은 회사 쉬는 날입니다.' };
    var no = lns3.filter(function (l) { return !lineClosed(d2, l.id); }), yes = lns3.length - no.length;
    return { h: '<b>' + cbDayLb(d2) + ' 일일 마감</b> ' + yes + '/' + lns3.length + '반 끝' + (no.length ? '<div>안 된 반: ' + no.map(function (l) { return esc(l.name); }).join(', ') + '</div>' : ' — 모두 끝났습니다.') + cbLink('close', '일일 마감') };
  }
  // TBM 안 한 반
  if (/TBM|툴\s*박스|작업\s*전\s*(회의|안전\s*회의)/i.test(q) && /(안\s*한|안한|했|현황|못\s*한|빠진|누가|어느)/.test(q)) {
    if (!cbCan('safety') && !cbCan('mysafe')) return cbNo('safety');
    var d3 = /어제/.test(q) ? addDays(t, -1) : t, lns4 = cbWorkLns19().filter(function (l) { return cbInLn19(l.id, ls); }), tb = L('tbm').filter(function (x) { return x.date === d3; });
    var done = lns4.filter(function (l) { return tb.some(function (x) { return x.ln === l.id; }); }), no2 = lns4.filter(function (l) { return done.indexOf(l) < 0; });
    return { h: '<b>' + cbDayLb(d3) + ' TBM</b> ' + done.length + '/' + lns4.length + '반' + (no2.length ? '<div>안 한 반: ' + no2.map(function (l) { return esc(l.name); }).join(', ') + '</div>' : ' — 모두 했습니다.') + (done.length ? '<div class="sub">' + done.map(function (l) { var x = tb.find(function (y) { return y.ln === l.id; }); return esc(l.name) + ' 확인 ' + ((x.ack || []).length) + '명'; }).join(' · ') + '</div>' : '') + cbLink(cbCan('safety') ? 'safety' : 'mysafe', '안전') };
  }
  // 위험성평가
  if (/위험성\s*평가/.test(q)) {
    if (!cbCan('safety')) return cbNo('safety');
    var rs = L('risk').slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }), last = rs[0], y = t.slice(0, 4), ny = rs.filter(function (r) { return String(r.date).slice(0, 4) === y; }).length;
    var hi = rs.filter(function (r) { return (+r.freq || 0) * (+r.sev || 0) >= 9; });
    return { h: '<b>위험성평가</b>' + cbList(['마지막 기록: ' + (last ? last.date + ' — ' + esc(last.hazard || last.item || last.process || '') : '없음'), '올해 기록 ' + ny + '건', '위험도 높은 것(빈도×강도 9 이상) ' + hi.length + '건 — 조치·재평가 확인'], function (x) { return x; }) + '<div class="sub">최초 평가 뒤 매년 정기 평가, 설비·공정이 바뀌거나 사고가 나면 수시 평가 (사업장 위험성평가에 관한 지침, 참고용)</div>' + cbLink('safety', '안전관리') };
  }
  // 검사 대기
  if (/(검사|출하\s*검사|품질\s*검사)\s*(대기|할\s*거|해야|안\s*한|밀린)/.test(q)) {
    var pend = L('ship').filter(function (x) { return x.status !== 'done' && x.status !== 'cancel' && !x.insp; });
    var ncr = L('ncr').filter(function (n) { return n.status !== 'closed'; });
    if (!cbCan('qc') && !cbCan('sales')) return cbNo('qc');
    return { h: '<b>검사 기다리는 것</b>' + cbList(['출하검사 전 출하 ' + pend.length + '건' + (pend.length ? ': ' + pend.slice(0, 4).map(function (x) { return esc(x.no); }).join(', ') : ''), '처리 안 끝난 부적합 ' + ncr.length + '건'], function (x) { return x; }) + '<div class="sub">도면 치수 검사·성적서는 검사ONE에서 합니다.</div>' + (cbCan('qc') ? cbLink('qc', '품질관리') : '') };
  }
  return null;
}

var cbAnswer19 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMore19(q); } catch (e) { r = null; }
  if (!r) return cbAnswer19(q0);
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  return r;
};
