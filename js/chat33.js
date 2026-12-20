// 팩토리ONE © 2026 이상호 — 젬마봇 33단계 (chat32.js 다음에 읽음)
// 짧게 이어 묻기: 기간·묶음만 바꾸기(지난달은?·설비별로는?), 그중 제일 나쁜 것, 둘이 비교, 매출 목표까지, 소재 더 시킬지·얼마어치·어디서,
// 그 나라 사람들 체류 기한, 외주 언제 돌아오나·얼마, 설비 하나의 고장·수리비·지금 상태, 그 작업 고객에게 쓸 글
'use strict';
var CB33 = { q: '', h: '', nm: [], at: 0 };   // 바로 앞 물음 (화면을 새로 고치면 비움)
function cbTxt33(h) { return String(h || '').replace(/<li[^>]*>/g, '\n• ').replace(/<[^>]+>/g, ''); }
function cbRun33(q) { var r = cbAnswer33(q); if (r && r.h) r.h = '<div class="sub">「' + esc(q) + '」(으)로 알아들었습니다.</div>' + r.h; CB33.q = q; return r; }
function cbNat33(q) { var N = { '베트남': 'VN', '네팔': 'NP', '캄보디아': 'KH', '우즈벡': 'UZ', '우즈베키스탄': 'UZ', '인도네시아': 'ID', '태국': 'TH', '필리핀': 'PH', '미얀마': 'MM', '스리랑카': 'LK', '몽골': 'MN', '중국': 'CN' }, k = Object.keys(N).find(function (x) { return q.indexOf(x) >= 0; }); return k ? { nm: k, cd: N[k] } : null; }
function cbEqs33(q) { var e = cbEq23(q); if (e) return [e]; var m = q.toUpperCase().match(/(5축|수직|복합|자동)?\s*(MCT|선반|밴드쏘|세척기|측정기)\s*([0-9])?\s*(호기|호|번)?/); if (!m) return []; return L('equip').filter(function (x) { var n = x.name.toUpperCase(); return n.indexOf(m[2]) >= 0 && (!m[1] || n.indexOf(m[1]) >= 0) && (!m[3] || n.indexOf(m[3] + '호기') >= 0); }); }
function cbMats33(q) { var m = q.toUpperCase().match(/S[0-9]{2}C|SCM[0-9]+|SUS\s*[0-9]+L?|AL\s*[0-9]{4}|TI-?[0-9A-Z-]+|INCONEL\s*[0-9]*|SKD[0-9]+|SS[0-9]{3}|RM-[0-9]{4}/); if (!m) return null; var k = m[0].replace(/\s/g, ''); return { k: m[0], xs: L('item').filter(function (i) { return (i.code + i.name).toUpperCase().replace(/\s/g, '').indexOf(k) >= 0 && i.kind !== '제품'; }) }; }
function cbGoal33() {
  var g = CB.goal33, t = today(), m = t.slice(0, 7), s = 0; L('ship').forEach(function (x) { if (x.status === 'done' && x.date >= m + '-01' && x.date <= t) s += shipAmt(x).sup; });
  var left = g - s, wd = 0, d = t; while (d <= monthEnd(m)) { if (!isHol(d)) wd++; d = addDays(d, 1); }
  var pl = 0; L('sorder').forEach(function (o) { (o.lines || []).forEach(function (l, i) { if (l.due && l.due <= monthEnd(m)) pl += Math.max(0, (+l.qty || 0) - shippedQty(o.id, i)) * (+l.price || 0); }); });
  return { h: '<b>이번 달 목표 ' + cbMoney(g) + '</b> · 지금 ' + cbMoney(s) + ' (<b>' + Math.round(s / g * 100) + '%</b>)' + (left <= 0 ? '<div>목표를 ' + cbMoney(-left) + ' 넘겼습니다.</div>' : cbList(['남은 금액 <b>' + cbMoney(left) + '</b>', '남은 근무일 ' + wd + '일 → 하루 <b>' + cbMoney(left / Math.max(1, wd)) + '</b>', '이달 안에 나갈 수주 남은 것 ' + cbMoney(pl) + (pl >= left ? ' — 다 나가면 목표를 채웁니다' : ' — 다 나가도 ' + cbMoney(left - pl) + ' 모자랍니다')], function (x) { return x; })) + '<div class="sub">목표는 이 대화에서만 기억합니다.</div>' };
}
function cbMore33(q) {
  var t = today(), id = function (x) { return x; }, p = CB33.q, sh = q.replace(/^(그럼|그러면|그리고|아니|음|자)\s*/, '').replace(/[?？!.~\s]+$/, ''), m;
  // 설비 하나
  var fail = /고장|수리|멈췄|멈춤|이력/.test(q), eqs = (fail || /지금|돌아가|상태|가동|돌고/.test(q)) ? cbEqs33(q) : [];
  if (!eqs.length && p && sh.length < 16 && /(수리비|고장|지금|돌아가|언제.*고쳤|상태)/.test(sh) && !/밀린|작업|재고|매출/.test(sh)) eqs = cbEqs33(p);
  if (eqs.length && (fail || /수리비|돌아가|돌고|상태|가동\s*중/.test(q)) && !/율|제일|등록|방법|어떻게/.test(q) && !(/상태/.test(q) && !fail && cbEq23(q))) {
    if (!cbCan('equip')) return cbNo('equip');
    var ids = eqs.map(function (e) { return e.id; }), fs = L('eqfail').filter(function (f) { return ids.indexOf(f.eq) >= 0 && f.kind !== 'pm'; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }), cost = fs.reduce(function (a, f) { return a + (+(f.repair || {}).cost || 0); }, 0);
    return { h: '<b>' + eqs.slice(0, 4).map(function (e) { var op = fs.some(function (f) { return f.eq === e.id && f.status !== 'done'; }); return esc(e.name) + ' — ' + (e.status === 'run' ? op ? '가동 중 (고장 접수된 것 있음)' : '가동 중' : e.status === 'stop' || e.status === 'down' ? '멈춤' : '수리·대기'); }).join('<br>') + '</b>' + (fs.length ? '<div>고장 기록 ' + fs.length + '건 · 수리비 합계 <b>' + num(cost) + '원</b></div>' + cbList(fs.slice(0, 6), function (f) { var r = f.repair || {}, e = byId('equip', f.eq) || {}; return String(f.at).slice(0, 10) + (eqs.length > 1 ? ' ' + esc(e.name) : '') + ' ' + esc(f.symptom || '') + (r.cause ? ' → ' + esc(r.cause) : '') + (+r.cost ? ' · ' + num(r.cost) + '원' : '') + (f.status !== 'done' ? ' · <b>안 끝남</b>' : ''); }) : '<div>고장 기록이 없습니다.</div>') + cbLink('equip') };
  }
  // 매출 목표
  m = q.match(/목표(는|가|를|액은|액)?\s*(매출\s*)?([0-9][0-9.,]*\s*(억|천만|백만|만)(\s*[0-9]+\s*천)?)/) || (/목표/.test(q) ? q.match(/(매출)()\s*([0-9][0-9.,]*\s*(억|천만|백만|만))/) : null);
  if (m && (/매출/.test(q) || /매출/.test(p))) { if (!cbCan('sales')) return cbNo('sales'); CB.goal33 = cbNum31(m[3]); CB33.goal = 1; return cbGoal33(); }
  if (/(목표\s*(매출)?\s*(달성|까지|대비|얼마)|매출\s*목표|달성률)/.test(q) || (CB33.goal && /^(이제\s*)?(얼마\s*(나\s*)?남았|하루에?\s*얼마|며칠\s*남았|채울\s*수|가능)/.test(sh))) { if (!cbCan('sales')) return cbNo('sales'); return CB.goal33 ? cbGoal33() : { h: '매출 목표를 적어 두는 칸은 없습니다. 「매출 목표 2억」처럼 말하면 남은 금액과 하루에 얼마씩 필요한지 셈해 드립니다.' }; }
  if (!p) return null;
  // 소재: 더 시킬지·얼마어치·어디서
  var mt = !cbItem23(q) && sh.length < 16 ? cbMats33(p) : null;
  if (mt && mt.xs.length && /(더\s*)?(시켜|사야|주문해|발주해|넣어).{0,5}|모자라|부족|얼마\s*어치|금액|얼마야|어디서\s*(사|시)|어느\s*업체|업체는|누구한테\s*사|단가/.test(sh)) {
    if (!cbCan('stock')) return cbNo('stock'); var sm = stockMap(), qy = function (i) { var v = sm[i.id]; return typeof v === 'object' ? +(v || {}).qty || 0 : +v || 0; };
    if (/얼마|금액|단가/.test(sh)) { if (!roleIn('adm fm ceo')) return { h: '금액은 공장장·관리자가 봅니다.' }; var tot = 0; mt.xs.forEach(function (i) { tot += qy(i) * (+i.price || 0); }); return { h: '<b>' + esc(mt.k) + ' 재고 약 ' + cbMoney(tot) + '</b> (' + mt.xs.length + '품목)' + cbList(mt.xs.slice().sort(function (a, b) { return qy(b) * b.price - qy(a) * a.price; }).slice(0, 5), function (i) { return esc(i.code + ' ' + (i.spec || '')) + ' — ' + num(qy(i)) + esc(i.unit || '') + ' × ' + num(i.price) + '원'; }, Math.max(0, mt.xs.length - 5)) }; }
    if (/어디서|업체|누구/.test(sh)) { var vs = {}; mt.xs.forEach(function (i) { var v = i.vendor ? custName(i.vendor) : '거래처 안 적음'; vs[v] = (vs[v] || 0) + 1; }); return { h: '<b>' + esc(mt.k) + ' 사는 곳</b>' + cbList(Object.keys(vs), function (v) { return esc(v) + ' (' + vs[v] + '품목)'; }) + cbLink('cust', '거래처') }; }
    var lw = mt.xs.filter(function (i) { return +i.safe && qy(i) < +i.safe; }); return { h: lw.length ? '<b>' + esc(mt.k) + ' 중 시켜야 할 것 ' + lw.length + '가지</b>' + cbList(lw, function (i) { return esc(i.code + ' ' + (i.spec || '')) + ' — 지금 ' + num(qy(i)) + ' / 안전 ' + num(i.safe) + ' → ' + num(i.safe - qy(i)) + esc(i.unit || '') + ' 모자람'; }) + cbSug(lw.slice(0, 2).map(function (i) { return i.code + ' ' + Math.max(1, i.safe - qy(i)) + '개 발주'; })) : '<b>' + esc(mt.k) + '</b> ' + mt.xs.length + '품목 모두 안전재고보다 많습니다. 지금 더 시키지 않아도 됩니다.<div class="sub">새 작업에 쓸 양은 따로 확인하세요.</div>' };
  }
  // 나라별 직원 → 체류
  var nt = cbNat33(q) || (/그\s*사람|그들|걔네|다들|이\s*사람들|^(비자|체류|언제)/.test(sh) ? cbNat33(p) : null);
  if (nt && /비자|체류|만료|언제까지|기한/.test(q)) { if (!roleIn('adm ceo fm')) return { h: '체류 기한은 관리자·공장장이 봅니다.'.replace('관리자·공장장이', '공장장·관리자가') }; var ns = activeStaff().filter(function (s) { return s.foreign && s.nat === nt.cd; }).sort(function (a, b) { return (a.stayExp || '9') < (b.stayExp || '9') ? -1 : 1; }); return { h: ns.length ? '<b>' + nt.nm + ' 직원 ' + ns.length + '명 체류 기한</b>' + cbList(ns, function (s) { var d = s.stayExp ? dayDiff(t, s.stayExp) : null; return esc(s.name) + ' — ' + (s.stayExp ? s.stayExp + ' (' + (d < 0 ? '<b>지남</b>' : d + '일 남음') + ')' : '안 적음'); }) : nt.nm + ' 직원이 없습니다.' }; }
  // 외주
  if (/외주/.test(p) && sh.length < 14 && /(언제\s*(돌아|들어|와|받|끝)|얼마|돈|비용|어디)/.test(sh)) {
    if (!cbCan('work')) return cbNo('work'); var o = []; L('wo').forEach(function (w) { if (w.status === 'done' || w.status === 'cancel') return; var c = woCur(w); if (c && c.ln === 'OUT') o.push({ w: w, s: c }); });
    if (!o.length) return { h: '지금 외주 나간 것이 없습니다.' }; var cs = roleIn('adm ceo fm');
    return { h: '<b>외주 나간 것 ' + o.length + '건</b>' + cbList(o, function (x) { var ds = []; L('wo').forEach(function (w) { (w.steps || []).forEach(function (s) { if (s.ln === 'OUT' && s.name === x.s.name && s.sent && s.doneAt) ds.push(dayDiff(s.sent, s.doneAt)); }); }); var av = ds.length ? Math.round(ds.reduce(function (a, b) { return a + b; }, 0) / ds.length) : 0; return esc(x.w.no + ' ' + x.s.name + ' · ' + custName(x.s.vendor)) + ' — ' + (x.s.sent ? '보낸 날 ' + x.s.sent + (av ? ', 보통 ' + av + '일 걸려 <b>' + addDays(x.s.sent, av) + '쯤</b>' : '') : '<b>아직 보낸 날이 안 적힘</b>' + (av ? ' (보내면 보통 ' + av + '일)' : '')) + (cs && +x.s.outPrice ? ' · ' + num(x.s.outPrice * x.w.qty) + '원' : ''); }) + '<div class="sub">걸리는 날은 지난 외주 기록의 평균입니다.</div>' };
  }
  // 그 작업 고객에게 쓸 글
  var pw = cbWoIn(p)[0];
  if (pw && !cbWoIn(q).length && /(고객|거래처|원청|업체).{0,8}(메일|문자|글|연락|알려)|^메일\s*(써|보내)/.test(q)) return cbRun33(pw.no + ' 납기 늦는다고 메일 써줘');
  // 두 사람 비교
  if (/^(둘이?|두\s*사람|둘\s*다)\s*(을|를)?\s*(비교|견줘|차이|누가)/.test(sh) && CB33.nm.length >= 2) return cbRun33(CB33.nm.slice(-2).join('랑 ') + ' 비교' + (/누가/.test(sh) ? ' 누가 더' : ''));
  // 그중 제일 …
  if (/^(그\s*중에?서?|여기서|이\s*중에?)/.test(sh) && /(제일|가장|1등|첫)/.test(sh) && !/급한/.test(sh)) { var li = CB33.h.match(/<li[^>]*>([\s\S]*?)<\/li>/); if (li) return { h: '맨 위에 나온 것: <b>' + li[1].replace(/<button[\s\S]*?<\/button>/g, '') + '</b><div class="sub">앞의 답에서 순서대로 첫 번째입니다.</div>' }; }
  // 기간·묶음만 바꾸기
  var pd1 = /^(오늘|어제|그저께|이번\s*주|지난\s*주|저번\s*주|이번\s*달|지난\s*달|저번\s*달|올해|작년|상반기|하반기|[0-9]{1,2}월|최근\s*[0-9]+\s*(일|주|개월|달))(은|는|엔|에는|도|꺼는|거는|것은)?$/, ax = /^(품번|제품|설비|유형|요일|사람|직원|작업반|반|공정|주|월|일)\s*별(로|로는|은|로도)?(\s*(보여줘|보면))?$/;
  if ((m = sh.match(pd1)) && /별|준수율|비교|수주|출하|고장/.test(p) && !/^(왜|언제)/.test(p)) { var np = p.replace(new RegExp(CB_PER26.source, 'g'), ' ').replace(/최근\s*[0-9]*\s*(일|주|개월|달)?/, ' ').replace(/\s+/g, ' ').trim(); return cbRun33(m[1].replace(/\s/g, '').replace(/^(이번|지난|저번)/, '$1 ') + ' ' + np); }
  if ((m = sh.match(ax)) && /불량|생산|실적/.test(p)) return cbRun33(/별/.test(p) ? p.replace(/(품번|제품|설비|기계|유형|요일|사람|직원|작업자|작업반|반|공정|주|월|달|날짜|일)\s*별/, m[1] + '별') : p.replace(/(불량률?|생산량?|실적)/, m[1] + '별 $1'));
  return null;
}
var cbAnswer33 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  if (!CB.slot) { try { r = cbMore33(q); } catch (e) { r = null; } }
  var mine = !!r; if (!r) r = cbAnswer33(q0);
  else { CB.prevQ = q; CB.lastQ = q; CB.wantAgent = false; CB.t22 = null; }
  try {
    var full = cbWoIn(q).length || cbEqs33(q).length || cbMats33(q) || cbNat33(q) || /별|준수율|매출|외주|불량|생산|수주|출하/.test(q);
    if ((mine ? (cbEqs33(q).length || cbNat33(q) || cbMats33(q)) && q.length > 5 : full || q.length > 9) && (mine || !cbMiss26(r))) CB33.q = q;
    if (r && r.h && !cbMiss26(r)) CB33.h = r.h;
    activeStaff().forEach(function (s) { if (s.name && s.name.length >= 2 && q.indexOf(s.name) >= 0 && CB33.nm.slice(-1)[0] !== s.name) CB33.nm.push(s.name); }); if (CB33.nm.length > 6) CB33.nm = CB33.nm.slice(-6);
  } catch (e) { }
  return r;
};
// 로그아웃·사용자 바뀜: 앞 물음도 비움
if (typeof cbWipe27 === 'function') { var cbWipe33 = cbWipe27; cbWipe27 = function () { CB33 = { q: '', h: '', nm: [], at: 0 }; CB.goal33 = 0; return cbWipe33.apply(this, arguments); }; }
