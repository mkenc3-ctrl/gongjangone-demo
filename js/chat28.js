// 팩토리ONE © 2026 이상호 — 젬마봇 28단계 (chat27.js 다음에 읽음)
// 반장 「우리 반」: 출근·불량률·휴가자·남은 작업·연장 / 대표·공장장: 어느 반이 바쁜가, 사람 더 뽑을까, 단가 올릴 품번, 제일 큰 고객, 이번 달 어때, 통장 잔액, 설비 멈춘 시간, 납기 위험(예상 포함)
'use strict';
function cbLoad28(ln) {   // 남은 계획 시간과 최근 2주 하루 평균
  var t = today(), from = addDays(t, -14), left = 0, hrs = 0, days = {}, n = {};
  L('wo').forEach(function (w) { if (w.status !== 'run' && w.status !== 'wait') return; (w.steps || []).forEach(function (s) { if (s.done || s.ln !== ln) return; var u = 0; L('prod').forEach(function (p) { if (p.wo === w.id && p.step === s.id) u += +p.hrs || 0; }); var x = Math.max(0, (+s.plan || 0) - u); if (x > 0) { left += x; n[w.id] = 1; } }); });
  L('prod').forEach(function (p) { if (p.ln === ln && p.date >= from && p.date < t) { hrs += +p.hrs || 0; days[p.date] = 1; } });
  var d = Object.keys(days).length, rate = d ? hrs / d : 0;
  return { left: left, rate: rate, wo: Object.keys(n).length, days: rate ? left / rate : 0 };
}
function cbMore28(q) {
  var t = today(), boss = roleIn('adm ceo'), me = myStaff(), id = function (x) { return x; };
  // 우리 반
  if (/우리\s*(반|조|팀)/.test(q) && me) {
    if (!roleIn('adm ceo fm lead')) { if (/작업|할\s*일|일\s*뭐/.test(q)) return cbAnswer28('내 작업'); if (/반장|실적/.test(q)) return null; return { h: '우리 반 숫자는 반장에게 물어보세요. 내 것은 「나 몇 시간 일했어」「내 작업」으로 볼 수 있습니다.' }; }
    var ln = me.ln, nm = lineName(ln), st = activeStaff().filter(function (s) { return s.ln === ln; });
    if (/연장|야근|잔업|52/.test(q)) {
      if (!cbCan('att')) return cbNo('att');
      var r = cbRange(q), xs = st.map(function (s) { return { s: s, m: attSum(attRange(s.id, r.from, r.to > t ? t : r.to)).ot }; }).sort(function (a, b) { return b.m - a.m; });
      return { h: '<b>' + esc(nm) + ' ' + r.lb + ' 연장근로</b>' + cbList(xs.slice(0, cbN()), function (x) { return esc(x.s.name) + ' — ' + Math.round(x.m / 6) / 10 + '시간'; }, Math.max(0, xs.length - cbN())) + '<div class="sub">1주 12시간이 한도 (근로기준법 제53조, 참고용)</div>' };
    }
    if (/쉬|휴가|연차/.test(q)) {
      var rg = cbSchRange(q), lv = cbLeaves(rg.a, rg.b).filter(function (x) { var s = staffOf(x[1]); return s && s.ln === ln; });
      return { h: '<b>' + esc(nm) + ' ' + esc(rg.lb) + ' 휴가 ' + lv.length + '건</b>' + (lv.length ? cbList(lv, function (x) { return x[0].slice(5) + ' ' + esc((staffOf(x[1]) || {}).name || '') + ' ' + esc(x[2]) + (x[3] ? ' <span class="sub">결재 중</span>' : ''); }) : '') };
    }
    if (/출근|안\s*(온|나온)|지각|인원|몇\s*명/.test(q)) {
      if (!cbCan('att')) return cbNo('att');
      var d = /어제/.test(q) ? addDays(t, -1) : t, on = [], off = [], lt = [], le = [];
      st.forEach(function (s) { var a = attOn(s.id, d); if (a && a.in) { on.push(s); if (cbTm25(a.in) > W().start && !isHol(d)) lt.push(s.name + ' ' + cbTm25(a.in)); } else if (a && a.leave) le.push(s.name + ' ' + a.leave); else off.push(s.name); });
      return { h: '<b>' + esc(nm) + ' ' + d.slice(5) + ' 출근 ' + on.length + ' / ' + st.length + '명</b>' + (isHol(d) ? ' <span class="sub">회사 쉬는 날</span>' : '') + cbList([lt.length ? '늦음: ' + lt.map(esc).join(', ') : '', le.length ? '휴가: ' + le.map(esc).join(', ') : '', off.length ? '기록 없음: ' + off.map(esc).join(', ') : ''].filter(Boolean), id) };
    }
    if (/불량|생산|실적|양품/.test(q)) {
      var r2 = cbRange(q), g = 0, b = 0, h = 0, ty = {}; L('prod').forEach(function (p) { if (p.ln !== ln || p.date < r2.from || p.date > r2.to) return; g += +p.good || 0; b += +p.bad || 0; h += +p.hrs || 0; if (+p.bad) ty[p.badType || '유형 없음'] = (ty[p.badType || '유형 없음'] || 0) + +p.bad; });
      return { h: '<b>' + esc(nm) + ' ' + r2.lb + '</b> 양품 ' + num(g) + ' · 불량 ' + num(b) + ' · 불량률 <b>' + (g + b ? Math.round(b / (g + b) * 1000) / 10 : 0) + '%</b> · 작업 ' + num(Math.round(h)) + '시간' + (b ? '<div>많은 유형: ' + Object.keys(ty).sort(function (x, y) { return ty[y] - ty[x]; }).slice(0, 3).map(function (k) { return esc(k) + ' ' + ty[k]; }).join(', ') + '</div>' : '') };
    }
    if (/작업|일|남/.test(q)) {
      var w = []; L('wo').forEach(function (x) { if (x.status !== 'run' && x.status !== 'wait') return; var c = woCur(x), nx = (x.steps || []).filter(function (s) { return !s.done && s.ln === ln; })[0]; if (nx) w.push({ w: x, s: nx, now: c && c.id === nx.id }); });
      w.sort(function (a, b) { return a.now !== b.now ? (a.now ? -1 : 1) : a.w.due < b.w.due ? -1 : 1; }); var ld = cbLoad28(ln);
      return { h: '<b>' + esc(nm) + ' 남은 작업 ' + w.length + '건</b> <span class="sub">약 ' + num(Math.round(ld.left)) + '시간 · 지금 속도로 ' + Math.ceil(ld.days) + '일치</span>' + (w.length ? cbList(w.slice(0, cbN()), function (x) { return esc(x.w.no + ' ' + x.w.name) + ' 「' + esc(x.s.name) + '」 · 납기 ' + x.w.due + (x.now ? ' <span class="tag ok">지금</span>' : ' <span class="sub">앞 공정 중</span>'); }) : '') + (cbCan('work') ? cbLink('work') : '') };
    }
  }
  // 어느 반이 바쁜가 · 더 뽑을까
  var hire = /(더\s*(뽑|채용|고용)|사람\s*(더\s*)?(뽑|필요|부족|모자)|인원\s*(부족|충원|모자|늘)|충원|채용해야)/.test(q);
  if (hire || /(어느|어떤|무슨)\s*(작업)?반.*(바쁘|바빠|밀|일\s*많|한가|여유)|반별\s*(일|부하|작업량)/.test(q)) {
    if (!roleIn('adm ceo fm')) return { h: '반별 일의 양은 공장장·관리자가 봅니다.' };
    var ls = L('_line').map(function (l) { return { l: l, d: cbLoad28(l.id), n: activeStaff().filter(function (s) { return s.ln === l.id; }).length }; }).filter(function (x) { return x.d.rate || x.d.left; }).sort(function (a, b) { return b.d.days - a.d.days; });
    var late = L('wo').filter(function (w) { return w.status === 'run' || w.status === 'wait'; }).filter(function (w) { return woForecast(w).late > 0; });
    return { h: '<b>반별 밀린 일</b>' + cbList(ls, function (x) { return esc(x.l.name) + ' ' + x.n + '명 — 남은 ' + num(Math.round(x.d.left)) + '시간, 지금 속도로 <b>' + Math.ceil(x.d.days) + '일치</b>'; }) +
      (hire ? '<div><b>판단할 때 볼 것</b></div>' + cbList([late.length ? '지금 속도면 늦는 작업 ' + late.length + '건 (' + late.slice(0, 3).map(function (w) { return esc(w.no); }).join(', ') + ')' : '지금 속도로 늦는 작업은 없음', '한 반만 밀렸으면 뽑기 전에 다른 반 지원·외주·연장으로 풀리는지 먼저 보기', '두세 달 계속 밀리고 새 수주도 있으면 채용을 검토'], id) : '') + '<div class="sub">작업지시에 잡힌 일만 본 것입니다. 앞으로 들어올 수주는 빠져 있습니다.</div>' + cbSug(['한가한 사람', '이번 주 누가 야근했어']) };
  }
  // 단가 올릴 품번
  if (/단가.*(올려|올릴|인상)|(올려|올릴|인상).*(단가|품번)/.test(q) && !/공급|자재|업체가/.test(q)) {
    if (!boss) return { h: '품번별 이익은 관리자·대표만 봅니다.' };
    var ps = profitByCode().filter(function (x) { return x.m < 15; }).slice(0, 5);
    return { h: '<b>단가를 다시 볼 품번 ' + ps.length + '가지</b> <span class="sub">끝난 작업지시의 이익률 15% 미만</span>' + (ps.length ? cbList(ps, function (x) { return esc(x.code + ' ' + x.name) + ' — 이익률 <b>' + Math.round(x.m) + '%</b> · 받은 돈 ' + cbMoney(x.sales) + ' / 든 돈 ' + cbMoney(x.cost); }) : '<div>없습니다.</div>') + '<div class="sub">단가를 올리기 전에 작업 시간이 너무 길었는지(준비·재작업)부터 보세요. 시간당 원가 기준이 맞는지도 확인하세요. 참고용</div>' + cbLink('bom/lotcost', '로트 원가') };
  }
  if (/(제일|가장)\s*(큰|중요한|많이\s*사는)\s*(고객|거래처|손님)|(고객|거래처)\s*(비중|의존)/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales');
    var y0 = addDays(t, -365), cs = {}, tot = 0; L('ship').forEach(function (x) { if (x.status !== 'done' || x.date < y0) return; var v = shipAmt(x).sup; cs[x.cust] = (cs[x.cust] || 0) + v; tot += v; });
    var ks = Object.keys(cs).sort(function (a, b) { return cs[b] - cs[a]; }), p0 = ks.length ? Math.round(cs[ks[0]] / tot * 100) : 0;
    return { h: '<b>최근 1년 고객별 매출</b>' + (ks.length ? cbList(ks.slice(0, 6), function (k) { return esc(custName(k)) + ' — ' + cbMoney(cs[k]) + ' (' + Math.round(cs[k] / tot * 100) + '%)'; }) + (p0 >= 50 ? '<div>한 고객이 절반을 넘습니다. 그 고객 물량이 줄 때를 대비해 두세요.</div>' : '') : '<div>출하 기록이 없습니다.</div>') };
  }
  if (/(이번\s*달|이달|요즘|회사)\s*(은|는)?\s*(어때|어떤가|어떻|어떠|괜찮)/.test(q) && boss) return cbAnswer28('회사 어때');
  if (/(돈|현금|통장|잔액|자금)\s*(이|은)?\s*(얼마|남았|잔액|있)/.test(q) && !/미리|월급/.test(q)) return { h: '통장 잔액·현금은 이 프로그램에 없습니다. 은행이나 회계 프로그램에서 보세요.' + (boss ? ' 여기서는 들어올 매출과 나갈 급여·발주까지 볼 수 있습니다.' + cbSug(['이번 달 매출', '이번 달 큰 지출', '이번 달 급여 총액']) : '') };
  if (/(누가|누구).*(일\s*(을)?\s*잘|제일\s*잘|우수|못\s*하)|일\s*잘하는\s*(사람|직원)/.test(q)) return { h: '누가 잘하는지 순위는 매기지 않습니다. 맡은 품번·설비·난이도가 달라 숫자만으로는 공평하지 않습니다.' + (roleIn('adm ceo fm lead') ? '<div>참고할 기록은 이름으로 물어보세요.</div>' + cbSug(['반별 불량률', '이번 주 누가 야근했어']) : '') };
  // 설비 멈춘 시간
  if (/(설비|기계).*(멈춘|정지|고장)\s*시간|비가동/.test(q)) {
    if (!cbCan('equip')) return cbNo('equip');
    var fr = /달|주|년|월/.test(q) ? cbRange(q) : { from: addDays(t, -90), to: t, lb: '최근 90일' }, dn = {}; L('eqfail').forEach(function (f) { var x = String(f.at).slice(0, 10); if (x >= fr.from && x <= fr.to) { var o = dn[f.eq] = dn[f.eq] || [0, 0]; o[0] += +f.downMin || 0; o[1]++; } });
    var ek = Object.keys(dn).sort(function (a, b) { return dn[b][0] - dn[a][0]; });
    return { h: '<b>' + fr.lb + ' 고장으로 멈춘 시간</b>' + (ek.length ? cbList(ek, function (k) { return esc((byId('equip', k) || {}).name || '') + ' — <b>' + Math.round(dn[k][0] / 6) / 10 + '시간</b> (' + dn[k][1] + '번)'; }) : '<div>고장 기록이 없습니다.</div>') + '<div class="sub">수리 끝난 시각을 넣은 것만 셉니다.</div>' + cbLink('equip') };
  }
  // 납기 위험: 예상 완료까지
  if (/납기\s*(위험|지연|늦)|늦(는|을)\s*(작업|것|거)/.test(q) && !cbWoIn(q).length && cbCan('work')) {
    var rs = L('wo').filter(function (w) { return w.status === 'run' || w.status === 'wait'; }).map(function (w) { return { w: w, f: woForecast(w) }; }).filter(function (x) { return x.f.late > 0 || woRisk(x.w); }).sort(function (a, b) { return b.f.late - a.f.late; });
    return { sub: rs.length ? { k: 'wo', nm: rs[0].w.no } : null, h: '<b>납기 위험 작업지시 ' + rs.length + '건</b>' + (rs.length ? cbList(rs, function (x) { return esc(x.w.no + ' ' + x.w.name) + ' · 납기 ' + x.w.due + ' · 진행 ' + woPct(x.w) + '%' + (x.f.late > 0 ? ' · 예상 끝 ' + x.f.end + ' <b style="color:#B42318">(' + x.f.late + '일 늦음)</b>' : ''); }) : '<div>지금 속도로 모두 맞습니다.</div>') + (rs.length ? '<div class="sub">「왜 늦어」「맞추려면」이라고 이어서 물어보세요.</div>' : '') + cbLink('work') };
  }
  return null;
}
var cbAnswer28 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  if (!CB.slot) { try { r = cbMore28(q); } catch (e) { r = null; } }
  if (!r) return cbAnswer28(q0);
  CB.prevQ = q; CB.lastQ = q; CB.wantAgent = false; CB.t22 = null; CB.s26 = { q: q, k: r.sub ? r.sub.k : '', nm: r.sub ? r.sub.nm : '' };
  return r;
};
