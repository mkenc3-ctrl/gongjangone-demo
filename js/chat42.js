// 팩토리ONE © 2026 이상호 — 젬마봇 42단계 (chat41.js 다음에 읽음)
// 이어 묻기 공통 방식: 짧은 말에 든 값(기간·수량·사람·품번·작업지시·규격·재질·설비·거래처·년수)을 앞 물음의 같은 자리에 바꿔 넣고 다시 물음
'use strict';
var CB_PERW42 = '오늘|어제|그저께|내일|모레|이번\\s*주|지난\\s*주|저번\\s*주|다음\\s*주|이번\\s*달|지난\\s*달|저번\\s*달|지지난\\s*달|다음\\s*달|올해|작년|상반기|하반기|[0-9]{1,2}월';
function cbSlots42(s) {   // 문장 속 값들: [종류, 글자]
  var o = [], a = function (k, v) { if (v) o.push([k, v]); }, m, u = s;
  var w = cbWoIn(u)[0]; if (w) { m = u.match(/W[0-9]{2}-?[0-9]{3}/i); a('wo', m ? m[0] : ''); if (m) u = u.replace(m[0], ' '); }
  var it = cbItem23(u); if (it) { var i0 = u.toUpperCase().indexOf(String(it.code).toUpperCase()); if (i0 >= 0) { a('item', u.substr(i0, it.code.length)); u = u.slice(0, i0) + ' ' + u.slice(i0 + it.code.length); } }
  var st = activeStaff().filter(function (x) { return x.name && x.name.length >= 2 && u.indexOf(x.name) >= 0; }).sort(function (x, y) { return y.name.length - x.name.length; })[0]; if (st) { a('who', st.name); u = u.replace(st.name, ' '); }
  var cu = L('cust').map(function (c) { return String(c.name || '').replace(/\s*\(.*?\)\s*/g, ''); }).filter(function (n) { return n.length >= 3 && u.indexOf(n) >= 0; }).sort(function (x, y) { return y.length - x.length; })[0]; if (cu) { a('cust', cu); u = u.replace(cu, ' '); }
  var eq = L('equip').map(function (e) { return e.name || ''; }).filter(function (n) { return n.length >= 3 && u.indexOf(n) >= 0; }).sort(function (x, y) { return y.length - x.length; })[0]; if (eq) { a('eq', eq); u = u.replace(eq, ' '); }
  if ((m = u.match(/AL\s*-?[0-9]{4}(-T[0-9]+)?|SM?45C|SCM\s*4[0-9]{2}|SUS\s*[0-9]{3}L?|티타늄|인코넬(\s*718)?|황동|구리|알루미늄|스테인리스|서스/i))) { a('mat', m[0]); u = u.replace(m[0], ' '); }
  if ((m = u.match(/M\s*[0-9]+(\.[0-9]+)?(\s*[x×]\s*[0-9.]+)?(?![0-9])/i))) { a('thr', m[0]); u = u.replace(m[0], ' '); }
  if ((m = u.match(/[Øφ]\s*[0-9.]+|[0-9.]+\s*파이/))) { a('dia', m[0]); u = u.replace(m[0], ' '); }
  if ((m = u.match(/[0-9][0-9,]*\s*(개|장|본|EA)/i))) { a('qty', m[0]); u = u.replace(m[0], ' '); }
  if ((m = u.match(/[0-9.]+\s*(%|퍼센트|프로)/))) { a('pct', m[0]); u = u.replace(m[0], ' '); }
  if ((m = u.match(/[0-9]+\s*년/))) { a('yr', m[0]); u = u.replace(m[0], ' '); }
  if ((m = u.match(new RegExp(CB_PERW42)))) { a('per', m[0]); u = u.replace(m[0], ' '); }
  if ((m = u.match(/[HhGg]\s*[6-9](?![0-9])/))) { a('tol', m[0]); u = u.replace(m[0], ' '); }
  return { v: o, rest: u.replace(/\s+/g, ' ').trim() };
}
var CB_TAIL42 = /^(그럼|그러면|그리고)?\s*(은|는|이|가|도|이면|면|로|으로|로는|로\s*하면|으로\s*하면|만들면|하면|이라면|라면|의|것은|거는|건|이요|요|어때|\s)*[?？]?$/;
function cbFollow42(q) {   // 값만 바꾼 물음이면 새 물음을 돌려줌
  var p = CB33.q || ''; if (!p || q.length > 22 || Date.now() - (CB33.at || Date.now()) > 30 * 60000) return '';
  var f = cbSlots42(q); if (f.v.some(function (x) { return x[0] === 'pct'; }) && /견적/.test(p)) f.rest = f.rest.replace(/이익률?|마진/, ' ').trim();
  if (!f.v.length || !CB_TAIL42.test(f.rest)) return '';
  var g = cbSlots42(p), s = p, hit = 0;
  f.v.forEach(function (x) {
    var y = g.v.find(function (z) { return z[0] === x[0]; }) || (x[0] === 'item' || x[0] === 'wo' ? g.v.find(function (z) { return z[0] === 'item' || z[0] === 'wo'; }) : null);
    if (y) { s = s.replace(y[1], x[1]); hit++; return; }
    if (x[0] === 'per' && /매출|불량|생산|입고|출고|출하|주문|납기|근무|발주|수리비|휴가|지각|연장|멈춘|공정|사고|야간|특근|실적/.test(p)) { s = x[1] + ' ' + s; hit++; return; }
    if (x[0] === 'qty' && /견적|만들|며칠|무게/.test(p)) { s = s + ' ' + x[1]; hit++; return; }
    if (x[0] === 'pct' && /견적/.test(p)) { s = s + ' 이익 ' + x[1]; hit++; }
  });
  return hit === f.v.length && s !== p ? s : '';
}
function cbMore42(q) {
  var t = today(), p = CB33.q || '', m, sh = q.replace(/[?？.!\s]+$/, ''), mgr = roleIn('adm ceo fm');
  if (p && /^(다시|한\s*번\s*더|또)\s*(알려|말해|보여|해)?\s*(줘|봐|주세요)?$/.test(sh)) return cbRun42(p);
  var g = p && sh.length < 18 ? cbSlots42(p) : { v: [] }, sv = function (k) { return (g.v.find(function (x) { return x[0] === k; }) || [])[1]; }, self = sh.length < 18 && p ? cbSlots42(sh).v.filter(function (x) { return x[0] !== 'per'; }).length : 1;
  if (p && !self) {
    if (/^(그건|그거|그게)?\s*(왜|이유|원인)/.test(sh) && sh.length < 12) {
      if (/불량/.test(p)) return cbRun42((sv('item') ? sv('item') + ' ' : '') + '불량 왜 생겼어');
      if (/수리비/.test(p)) return { h: '<b>수리한 설비의 고장 원인</b>' + cbList(L('eqfail').filter(function (x) { return x.repair && +x.repair.cost; }).sort(function (a, b) { return b.repair.cost - a.repair.cost; }).slice(0, 5), function (x) { return esc((byId('equip', x.eq) || {}).name || '') + ' — ' + esc(x.symptom || x.memo || '증상 안 적힘') + (x.repair.memo ? ' <span class="sub">' + esc(x.repair.memo) + '</span>' : ''); }) + (cbCan('equip') ? cbLink('equip') : ''), keep: 1 };
    }
    if (/수리비/.test(p) && /(제일|가장).{0,6}(많|큰|비싼)/.test(sh)) return { h: cbFirst42(CB33.h, '수리비가 가장 많이 든 것'), keep: 1 };
    if (/^누가\s*(만들|했|작업|깎)/.test(sh) && (sv('item') || sv('wo'))) { var w0 = sv('wo') ? cbWoIn(sv('wo'))[0] : L('wo').filter(function (w) { return w.code === String(sv('item')).toUpperCase() && w.status !== 'cancel'; }).sort(function (a, b) { return (a.start || '') < (b.start || '') ? 1 : -1; })[0]; if (w0) return cbRun42(w0.no + ' 누가 하고 있어'); }
    if (/^(납품|납기|출하)(은|는|이)?\s*(언제|며칠)/.test(sh) && sv('item')) return cbRun42(sv('item') + ' 납품 언제');
  }
  var pi = cbItem23(q);
  if (pi && pi.kind === '제품' && /(납품|출하|납기).{0,4}(언제|며칠|예정)/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales'); var rw = []; L('sorder').forEach(function (so) { var s0 = soState(so); if (s0 === 'done' || s0 === 'cancel') return; so.lines.forEach(function (l, i) { var lf = l.qty - shippedQty(so.id, i); if (l.code === pi.code && lf > 0) rw.push([l.due || so.due || '', so, lf]); }); }); rw.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
    return { h: '<b>' + esc(pi.code + ' ' + pi.name) + ' 보낼 것 ' + rw.length + '건</b>' + (rw.length ? cbList(rw, function (x) { return (x[0] || '납기 없음') + ' · ' + esc(custName(x[1].cust)) + ' ' + num(x[2]) + '개 <span class="sub">' + esc(x[1].no) + '</span>'; }) : '<div>남은 주문이 없습니다.</div>') + cbLink('sales') };
  }
  if (/견적/.test(q) && (m = q.match(/([0-9.]+)\s*(%|퍼센트|프로)/)) && pi && mgr && cbCan('bom')) {
    var qn = Math.max(1, +((q.replace(pi.code, '').match(/([0-9]+)\s*(개|EA)/i) || [])[1] || 10)), e = cbEst40(pi.code, qn); if (!e || +m[1] >= 90) return null;
    return { h: '<b>' + esc(pi.code) + ' ' + num(qn) + '개, 이익 ' + m[1] + '%면 개당 ' + num(Math.round(e.sum / (1 - m[1] / 100) / 100) * 100) + '원</b><div>어림 원가 ' + num(Math.round(e.sum / 100) * 100) + '원 · 합계 ' + cbMoney(Math.round(e.sum / (1 - m[1] / 100) / 100) * 100 * qn) + '</div><div class="sub">이익률은 판매 단가에서 이익이 차지하는 몫입니다. BOM 표준 시간으로 어림했습니다.</div>' };
  }
  if (/(야근|연장|잔업|특근|휴일|일요일|밤).{0,12}(얼마|더\s*(받|주|줘)|수당|몇\s*배|1\.5)/.test(q) && !/총|합계|회사|이번|지난|몇\s*시간|비용|줄이/.test(q)) {
    var w = W(); return { h: '<b>시간당 통상임금에 더 붙는 몫</b>' + cbL40(['연장(하루 8시간·1주 40시간 넘음): <b>+' + w.rOt + '%</b> — 모두 ' + (1 + w.rOt / 100) + '배', '밤 10시~아침 6시: <b>+' + w.rNight + '%</b> 더', '휴일: 8시간까지 <b>+' + w.rHol + '%</b>, 넘은 시간은 <b>+' + w.rHol8 + '%</b>']) + '<div class="sub">회사 설정 값입니다. 근로기준법 제56조(직원 5명 이상) 기준 · 참고용. 내 시간은 「이번 달 내 근무 시간」이라고 물어보세요.</div>' };
  }
  if (/(칼|날|공구|엔드밀|드릴|인서트|팁|탭).{0,6}(닳|마모|무뎌|안\s*들|다\s*됐|수명)/.test(q) && !/언제|교체\s*주기|몇/.test(q)) return { h: '<b>공구가 닳았을 때</b>' + cbL40(['멈추고 마지막 제품 치수·표면부터 재기', '같은 규격 새 공구인지 확인하고 바꾼 뒤 길이·지름 보정 다시 넣기', '첫 제품을 다시 재고 이어 가기', '남은 공구 수 확인 — 모자라면 반장에게']) + cbSug(['엔드밀 재고', '재고 부족']) };
  if (ME && ME.role === 'wk' && /오늘.{0,6}(몇\s*개|뭐|무엇).{0,6}(만들|해야|깎)/.test(q)) return cbAnswer42('나 오늘 뭐 해야 돼');
  return null;
}
function cbFirst42(h, lb) { var x = String(h || '').match(/<li[^>]*>([\s\S]*?)<\/li>/) || String(h || '').match(/<div class="cbl[^"]*"[^>]*>([\s\S]*?)<\/div>/); return x ? lb + ': <b>' + x[1].replace(/<[^>]+>/g, ' ').trim() + '</b>' : lb + '은 앞 답의 맨 위에 있습니다.'; }
function cbRun42(s) { var r = null; if (!CB.d42) { CB.d42 = 1; try { r = cbMore42(s); } finally { CB.d42 = 0; } } r = r || cbAnswer42(s); if (!cbMiss26(r) && r && r.h && !/알아들었습니다/.test(r.h)) r = { h: '<div class="sub">「' + esc(s) + '」(으)로 알아들었습니다.</div>' + r.h }; CB33.q = s; CB33.h = r ? r.h : ''; return r; }
var cbAnswer42 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  if (/[가-힣?？A-Za-z0-9]/.test(q) && !CB.slot && !/^공지\s*[:：]/.test(q)) {
    var keep = { q: CB33.q, h: CB33.h, nm: CB33.nm, at: CB33.at };
    try { var s = cbFollow42(q); if (s) { r = cbRun42(s); if (cbMiss26(r) || /화면들에서 할 수/.test(r.h)) { r = null; CB33 = keep; } } if (!r) { r = cbMore42(cbClean38(q) || q); if (r && !/알아들었습니다/.test(r.h)) { CB33.q = r.keep ? keep.q : cbClean38(q) || q; CB33.h = r.keep ? keep.h : r.h; } } } catch (e) { r = null; CB33 = keep; }
  }
  if (r) { CB.prevQ = CB33.q; CB.lastQ = CB33.q; CB.wantAgent = false; CB.t22 = null; return r; }
  return cbAnswer42(q0);
};
