// 팩토리ONE © 2026 이상호 — 젬마봇 15단계 (chat14.js 다음에 읽음)
// 이어 묻기: 바로 전에 말한 사람·작업지시·설비·재고 부족 목록을 기억해 「그 사람 급여는?」「담당자는?」「마지막 정비는?」「발주해 줘」에 답함
'use strict';
CB.f = CB.f || null;   // { t: 'staff'|'wo'|'eq'|'low', id }
function cbFEq(q) {
  var qn = String(q).replace(/\s+/g, '').toUpperCase(), best = null, bl = 0;
  L('equip').forEach(function (e) { var n = String(e.name || '').replace(/\s+/g, '').toUpperCase(); if (n.length >= 3 && qn.indexOf(n) >= 0 && n.length > bl) { best = e; bl = n.length; } });
  return best;
}
function cbFStaff(q) { var s = activeStaff().filter(function (x) { return x.name && x.name.length >= 2 && q.indexOf(x.name) >= 0; }); return s.length === 1 ? s[0] : null; }
function cbFSet(q) {   // 질문에 나온 대상을 기억
  CB.fN = (CB.fN || 0) + 1; var f0 = CB.f;
  var s = cbFStaff(q), w = cbWoIn(q)[0], e = cbFEq(q);
  if (w) CB.f = { t: 'wo', id: w.id }; else if (s) CB.f = { t: 'staff', id: s.id }; else if (e) CB.f = { t: 'eq', id: e.id }; else if (/재고\s*(부족|미달)|안전\s*재고/.test(q)) CB.f = { t: 'low' };
  if (CB.f !== f0) CB.fN = 0;
}
function cbFollow15(q) {
  if (!CB.f || q.length > 22 || (CB.fN || 0) > 3) return null;
  if (cbFStaff(q) || cbWoIn(q).length || cbFEq(q)) return null;   // 새 대상이 나오면 이어 묻기 아님
  var ref = /그\s*(사람|분|친구|거|것|작업|설비|기계|중|품목)|그거|그것|거기|그럼|걔|이\s*사람/.test(q), bare = q.replace(/[?？.!\s]|(은|는|이|가|도)$/g, '').length <= 8;
  if (!ref && !bare) return null;
  if (/(^|\s)(내|나|제|저)(\s|$)|^내|우리\s*(반|팀|회사)/.test(q)) return null;
  if (!ref && /제일|가장|몇\s*(군데|곳|명|개|건)|어떻게|계산|추이|전체|모든|목록/.test(q) && CB.f.t !== 'low') return null;
  var f = CB.f, s, w, e;
  if (f.t === 'staff' && (s = staffOf(f.id))) {
    var nm = s.name;
    if (/급여|월급|임금|얼마\s*받/.test(q)) return cbPerson15(nm + ' ' + q);
    if (/연차|휴가/.test(q)) return cbAnswer15(nm + ' 연차');
    if (/근무\s*시간|일한\s*시간|출근\s*(며칠|몇)|연장|잔업|근태|지각/.test(q)) return cbPerson15(nm + ' ' + q);
    if (/전화|연락처|번호|핸드폰|휴대폰/.test(q)) {
      if (!cbCan('staff') && s.id !== ME.staff) return cbNo('staff');
      return { h: esc(nm) + ' 연락처: ' + (s.phone ? '<b>' + esc(s.phone) + '</b>' : '등록 안 됨') + '<div class="sub">개인 연락처는 업무에만 쓰세요.</div>' };
    }
    if (/어느\s*반|무슨\s*반|부서|소속|라인|작업반|직책|직급/.test(q)) return { h: esc(nm) + ' — ' + esc(s.pos || '') + ' · ' + esc(lineName(s.ln)) };
    if (/입사|들어온|근속/.test(q)) { if (!cbCan('staff') && s.id !== ME.staff) return cbNo('staff'); return { h: esc(nm) + ' 입사일 ' + (s.hire || '등록 안 됨') + (s.hire ? ' (' + Math.floor(dayDiff(s.hire, today()) / 365) + '년 ' + Math.floor(dayDiff(s.hire, today()) % 365 / 30) + '개월)' : '') }; }
    if (/계약|비자|체류/.test(q)) { if (!cbCan('staff') && s.id !== ME.staff) return cbNo('staff'); return { h: esc(nm) + ' — 계약 만료 ' + (s.contractEnd || '없음') + (s.foreign ? ' · 체류 만료 ' + (s.stayExp || '없음') + ' · 고용허가 ' + (s.permitExp || '없음') : '') }; }
    if (/출근\s*했|왔어|있어|오늘/.test(q)) return cbAnswer15(nm);
  }
  if (f.t === 'wo' && (w = byId('wo', f.id))) {
    var cur = woCur(w), ln = cur && lineOf(cur.ln);
    if (/담당|누가\s*(해|하|맡)|반장|작업자/.test(q)) return { h: esc(w.no) + ' 지금 공정 「' + esc(cur ? cur.name : '끝남') + '」 — ' + (cur ? esc(lineName(cur.ln)) + (ln && ln.lead ? ' · 반장 ' + esc(staffName(ln.lead)) : '') : '') + (cur && cur.ln === 'OUT' ? ' (외주)' : '') };
    if (/납기|언제까지|마감/.test(q)) return { h: esc(w.no) + ' 납기 <b>' + (w.due || '없음') + '</b>' + (w.due ? ' (D' + (dayDiff(today(), w.due) >= 0 ? '-' + dayDiff(today(), w.due) : '+' + (-dayDiff(today(), w.due))) + ')' : '') };
    if (/고객|거래처|어디\s*(꺼|것|거)|누구\s*(꺼|것|거)/.test(q)) { if (!cbCan('sales') && !cbCan('work')) return cbNo('sales'); return { h: esc(w.no) + ' 고객: ' + esc(custName(w.cust) || '없음') }; }
    if (/수량|몇\s*개/.test(q)) return { h: esc(w.no) + ' ' + esc(w.name || '') + ' ' + num(w.qty || 0) + '개' };
    if (/남은\s*공정|공정\s*(뭐|몇)|다음\s*공정/.test(q)) { var left = (w.steps || []).filter(function (x) { return !x.done; }); return { h: esc(w.no) + ' 남은 공정 ' + left.length + '개' + cbList(left, function (x) { return esc(x.name) + ' · ' + esc(lineName(x.ln)) + (x.plan ? ' · ' + x.plan + '시간' : ''); }) }; }
    if (/진행|어디까지|몇\s*%|얼마나/.test(q)) return cbAnswer15(w.no + ' 진행');
    if (/불량|부적합/.test(q)) { var nc = L('ncr').filter(function (n) { return n.wo === w.id; }); return { h: esc(w.no) + ' 부적합 ' + nc.length + '건' + (nc.length ? cbList(nc.slice(0, 5), function (n) { return esc(n.no) + ' ' + esc(n.desc || n.type || '') + ' · ' + n.qty + '개 · ' + (n.status === 'closed' ? '종결' : '처리 중'); }) : '') }; }
  }
  if (f.t === 'eq' && (e = byId('equip', f.id))) {
    if (/마지막\s*(정비|점검)|정비\s*(언제|했)|점검\s*(언제|했)/.test(q)) return { h: esc(e.name) + ' 마지막 예방정비 <b>' + (e.lastPm || '기록 없음') + '</b>' + (e.lastPm ? ' (' + dayDiff(e.lastPm, today()) + '일 전)' : '') };
    if (/다음\s*(정비|점검)/.test(q)) return cbAnswer15(e.name + ' 다음 정비');
    if (/고장|이력|수리/.test(q)) { var fs = L('eqfail').filter(function (x) { return x.eq === e.id && x.kind !== 'pm'; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }); return { h: esc(e.name) + ' 고장 ' + fs.length + '번' + (fs.length ? cbList(fs.slice(0, 5), function (x) { return String(x.at).slice(0, 10) + ' ' + esc(x.symptom || x.sym || '') + (x.downMin ? ' · 멈춤 ' + Math.round(x.downMin / 6) / 10 + '시간' : ''); }) : '') }; }
    if (/신고|멈췄|고장\s*났/.test(q)) return cbAnswer15(e.name + ' ' + q);
  }
  if (f.t === 'low' && !/불량|매출|품번|거래처|직원|설비|작업|공정|휴가|급여/.test(q)) {
    var lo = []; try { lo = stockLow(); } catch (er) { }
    var m = stockMap(); lo.sort(function (a, b) { return (m[a.id] || 0) / (a.safe || 1) - (m[b.id] || 0) / (b.safe || 1); });
    if (/급한|제일|가장|먼저/.test(q) && lo.length) { var i = lo[0]; return { h: '가장 급한 것: <b>' + esc((i.code ? i.code + ' ' : '') + i.name) + '</b> — 현재 ' + num(m[i.id] || 0) + ' / 안전 ' + num(i.safe || 0) + '<div class="sub">「발주해 줘」라고 하면 발주서 초안을 만듭니다.</div>' }; }
    if (/발주|주문|사\s*줘|채워/.test(q) && lo.length) { var i2 = lo[0], need = Math.max(1, (i2.safe || 1) * 2 - (m[i2.id] || 0)); return cbAnswer15((i2.code || i2.name) + ' ' + need + '개 발주'); }
  }
  return null;
}

function cbPerson15(q) {
  var s = cbFStaff(q); if (!s) return null;
  var self = s.id === ME.staff, mon = today().slice(0, 7), lm = /지난\s*달|저번\s*달/.test(q);
  if (lm) { var d0 = new Date(+mon.slice(0, 4), +mon.slice(5, 7) - 2, 1); mon = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0'); }
  if (/급여|월급|임금|얼마\s*받|실수령/.test(q) && !/총액|합계|전체|최저/.test(q)) {
    if (!self && !cbCan('pay')) return cbNo('pay');
    var c = payCalc(s, mon);
    return { h: '<b>' + esc(s.name) + ' ' + (+mon.slice(5, 7)) + '월 급여' + (lm ? '' : ' 예상') + '</b>' + (lm ? '' : ' <span class="sub">오늘까지 출퇴근 기준 · 확정은 급여 마감</span>') + cbList([['지급 합계', c.gross], ['공제 합계', c.dedT], ['실지급', c.net]], function (x) { return x[0] + ' <b>' + num(Math.round(x[1])) + '원</b>'; }) + (cbCan('pay') ? cbLink('pay', '급여') : '') };
  }
  if (/근무\s*시간|일한\s*시간|근태|출근\s*(며칠|몇)|연장|잔업|야근|지각/.test(q) && !/넘는|많은|제일/.test(q)) {
    if (!self && !cbCan('attsum') && !cbCan('staff')) return cbNo('attsum');
    var a0 = mon + '-01', b0 = lm ? addDays(today().slice(0, 8) + '01', -1) : today(), rs = attRange(s.id, a0, b0), sm = attSum(rs), late = rs.filter(function (x) { return x.late; }).length;
    return { h: '<b>' + esc(s.name) + ' ' + (+mon.slice(5, 7)) + '월 근태</b> (' + a0 + ' ~ ' + b0 + ')' + cbList(['출근 ' + sm.days + '일', '일한 시간 ' + Math.round(sm.work / 6) / 10 + '시간 (소정 ' + Math.round(sm.reg / 6) / 10 + ')', '연장 ' + Math.round(sm.ot / 6) / 10 + '시간' + (sm.night ? ' · 야간 ' + Math.round(sm.night / 6) / 10 + '시간' : ''), late ? '지각 ' + late + '번' : '지각 없음'], function (x) { return x; }) + (cbCan('attsum') ? cbLink('attsum', '근태 집계') : '') };
  }
  return null;
}
var cbAnswer15 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbFollow15(q) || cbPerson15(q); } catch (e) { r = null; }
  if (r && !CB.f) try { cbFSet(q); } catch (e) { }
  if (r && cbFStaff(q)) { CB.f = { t: 'staff', id: cbFStaff(q).id }; CB.fN = -1; }
  if (!r) { r = cbAnswer15(q0); try { cbFSet(q); } catch (e) { } return r; }
  CB.fN = (CB.fN || 0) + 1; CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  return r;
};
