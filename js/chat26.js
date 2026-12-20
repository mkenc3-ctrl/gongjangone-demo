// 팩토리ONE © 2026 이상호 — 젬마봇 26단계 (chat25.js 다음에 읽음)
// 대화 주어 기억: 사람·품번·설비·거래처·작업지시를 한 번 말하면 「재고는?」「수리비는?」「지난달은?」「누가 하고 있어」처럼 이어 물음
// 오타 고쳐 듣기(매츨→매출), 매출 왜 줄었나(거래처별), 납기 맞추려면, 제일 급한 납기, 할 수 있는 일
'use strict';
var CB_AT26 = {
  staff: /연차|휴가|급여|월급|시급|입사|계약|전화|연락처|근태|출근|퇴근|지각|실적|작업|무슨\s*반|어느\s*반|야근|몇\s*시|뭐\s*했/,
  item: /재고|단가|가격|공정|BOM|도면|몇\s*개|만들/i,
  wo: /납기|왜|누가|언제|원가|불량|지금\s*공정|어느\s*공정|진행|얼마나|맞출|맞추/,
  equip: /고장|수리비?|상태|누가|언제|몇\s*번|이력/,
  cust: /매출|남은|물량|전화|번호|담당|주소|발주|시켰|결제/
};
function cbSubj26(q) {   // 질문 속 주어 찾기
  var w = cbWoIn(q)[0]; if (w) return { k: 'wo', nm: w.no };
  var s = activeStaff().find(function (x) { return x.name && x.name.length >= 2 && q.indexOf(x.name) >= 0; }); if (s) return { k: 'staff', nm: s.name };
  var i = cbItem23(q); if (i) return { k: 'item', nm: i.code };
  var e = cbEq23(q); if (e) return { k: 'equip', nm: e.name };
  var c = cbCust23(q); if (c) return { k: 'cust', nm: String(c.name).replace(/\(.*?\)/g, '').trim() };
  return null;
}
var CB_PER26 = /(이번|지난|저번|다음)\s*(달|주|분기)|올해|작년|오늘|어제|그저께|그제|[0-9]{1,2}월(\s*[0-9]{1,2}일)?|최근\s*[0-9]+\s*(일|주|개월)|[1-4]분기|상반기|하반기/;
function cbRe26(q, last) {   // 이어 묻기를 온전한 질문으로
  if (!last || q.length > 22 || /(^|\s)(내|나|제|저|우리|전체|회사|다른|모든|제일|가장)(\s|가|는|의|$)/.test(q) || cbSubj26(q)) return null;
  var core = q.replace(/[?？.!~]+$/, '').replace(/^(그럼|그러면|그리고|근데|그런데|아\s*그럼)\s*/, '').replace(/^(그\s*(사람|분|직원|품번|제품|설비|기계|거래처|업체|작업|거)|그거|그것|걔|얘)(의|은|는|이|가|도)?\s*/, '').trim();
  var bare = core.replace(/(은|는|이|가|도|요|이요)$/, '').trim(); if (!bare) return null;
  // 기간만 바꿔 묻기
  var pm = bare.match(CB_PER26);
  if (pm && bare.replace(pm[0], '').replace(/\s|꺼|거|에|도/g, '') === '') { if (!/매출|실적|작업|연장|야근|지각|급여|뭐\s*했|출근|생산/.test(last.q)) return null; return pm[0] + ' ' + last.q.replace(CB_PER26, '').replace(/\s+/g, ' ').trim(); }
  if (!last.nm || core.length > 16) return null;
  var rx = CB_AT26[last.k]; if (!rx || !rx.test(core)) return null;
  var left = core.replace(new RegExp(rx.source, 'gi'), '').replace(CB_PER26, '').replace(/어떻게|하려면|하면|알려|얼마|방법|\s|은|는|이|가|도|요|을|를|에|야|지|나|어|아|해|했|하고|있|됐|돼|얼마|알려|줘|수|좀|늦|끝|몇|번|시|왔|갔|율|률|일|날|액|호|자|방법|어떻게|하면|려면/g, '');
  if (left.length > 1) return null;
  return last.nm + ' ' + (/[가-힣]{2,}(은|는)$/.test(core) && !/(하|있|없|되|나)는$/.test(core) ? core.slice(0, -1) : core);
}
/* 오타: 자모 한 개 차이까지 */
var CB_VOC26 = ['매출', '불량률', '불량', '납기', '급여', '월급', '재고', '연차', '출근', '퇴근', '결재', '발주', '생산량', '생산', '외주', '단가', '원가', '공지', '휴가', '퇴직금', '설비', '고장', '안전재고', '교정', '작업일보', '작업지시', '거래처', '지각', '공정', '출하', '부적합', '근로계약서', '명세서', '직원', '회사', '언제', '얼마'];
function cbJa26(s) { var o = ''; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) - 44032; if (c < 0 || c > 11171) { o += s[i]; continue; } var f = c % 28; o += String.fromCharCode(0x1100 + Math.floor(c / 588), 0x1161 + Math.floor(c % 588 / 28)) + (f ? String.fromCharCode(0x11A7 + f) : ''); } return o; }
function cbDist26(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j; for (i = 1; i <= a.length; i++) { var x = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { var y = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, x + (a[i - 1] === b[j - 1] ? 0 : 1)); x = y; } } return p[b.length]; }
function cbTypo26(q) {
  var ch = false, out = q.split(/\s+/).map(function (w) {
    var m = w.match(/^([가-힣]{2,6}?)(은|는|이|가|을|를|도|에|의)?([?.!]*)$/); if (!m) return w;
    for (var k = 0; k < 2; k++) {
      var b = k ? m[1] + (m[2] || '') : m[1], tail = k ? m[3] : (m[2] || '') + m[3]; if (CB_VOC26.indexOf(b) >= 0 || /^(계정|설치|공장|결정|결과|회의|이사|실비|발표|배출|대출|지급|지갑|직업|직인|언니|고정|과정|생선|선산|회수|교육|출장|출고|입고|수출|단기|장기|원본|원인|급식|급수|휴게|야근|공구|공사|외부|내부|안내|연락|연장|연말|안전|거래|작업|수리|검사|소재|소리)$/.test(b)) return w;
      var jb = cbJa26(b), best = null, bd = 9; CB_VOC26.forEach(function (v) { if (v.length !== b.length) return; var d = cbDist26(jb, cbJa26(v)); if (d < bd) { bd = d; best = v; } });
      if (best && bd <= (b.length >= 4 ? 2 : 1)) { ch = true; return best + tail; }
    }
    return w;
  }).join(' ');
  return ch ? out : null;
}
function cbMiss26(r) { return !r || !r.h || /딱 맞는 답(을 찾지|이 없어)|이 화면들에서 할 수 있습니다/.test(r.h); }
function cbMore26(q) {
  var t = today();
  // 제일 급한 납기
  if (/납기/.test(q) && /(제일|가장|젤)\s*(급|빠|가까|먼저)|급한/.test(q) && !cbWoIn(q).length) {
    if (!cbCan('work')) return cbNo('work');
    var ws = L('wo').filter(function (w) { return w.status === 'run' || w.status === 'wait'; }).map(function (w) { return { w: w, f: woForecast(w) }; }).sort(function (a, b) { return a.w.due < b.w.due ? -1 : 1; });
    if (!ws.length) return { h: '진행 중인 작업지시가 없습니다.' };
    var late = ws.filter(function (x) { return x.f && x.f.late > 0; }).sort(function (a, b) { return b.f.late - a.f.late; })[0];
    return { sub: { k: 'wo', nm: (late || ws[0]).w.no }, h: '<b>납기가 가까운 순서</b>' + cbList(ws.slice(0, 5), function (x) { return esc(x.w.no + ' ' + x.w.name) + ' · 납기 <b>' + x.w.due + '</b> (D' + (dayDiff(t, x.w.due) >= 0 ? '-' + dayDiff(t, x.w.due) : '+' + -dayDiff(t, x.w.due)) + ') · 진행 ' + woPct(x.w) + '%' + (x.f && x.f.late > 0 ? ' <b style="color:#B42318">' + x.f.late + '일 늦을 듯</b>' : ''); }) + (late ? '<div>가장 걱정되는 것은 <b>' + esc(late.w.no) + '</b>입니다. 「왜 늦어」「맞추려면」이라고 이어서 물어보세요.</div>' : '') + cbLink('work') };
  }
  // 납기 맞추려면
  var w = /맞출|맞추|앞당|당기/.test(q) ? cbWoIn(q)[0] : null;
  if (w) {
    if (!cbCan('work')) return cbNo('work');
    var f = woForecast(w), out = (w.steps || []).filter(function (s) { return !s.done && s.ln === 'OUT'; }).length, days = 0; for (var d = addDays(t, 1); d <= w.due; d = addDays(d, 1)) if (!isHol(d)) days++;
    var net = days - out * 3, need = net > 0 ? f.left / net : 0;
    if (f.late <= 0) return { h: '<b>' + esc(w.no) + '</b>는 지금 속도면 ' + f.end + '에 끝나 납기(' + w.due + ')에 맞습니다.' };
    return { h: '<b>' + esc(w.no) + ' 납기 맞추려면</b>' + cbList([
      '남은 일 ' + num(f.left) + '시간 · 납기까지 근무일 ' + days + '일' + (out ? ' (외주 ' + out + '공정에 ' + out * 3 + '일 빼면 ' + Math.max(0, net) + '일)' : ''),
      net > 0 ? '하루 <b>' + Math.ceil(need) + '시간</b>씩 해야 함 — 최근에는 하루 ' + f.rate + '시간' + (need > f.rate ? ', 하루 ' + Math.ceil(need - f.rate) + '시간(약 ' + Math.ceil((need - f.rate) / 8) + '명) 더 붙여야 함' : '') : '남은 날로는 사내 작업만 늘려서 맞추기 어려움',
      '여유 있는 사람·설비를 돌리기, 외주를 먼저 보낼 수 있는지 보기', '그래도 안 되면 고객에게 먼저 알리고 나눠 보내기(분할 납품) 협의'], function (x) { return x; }) + '<div class="sub">작업지시의 계획 시간과 최근 2주 작업일보로 어림했습니다. 외주는 공정당 3일로 봤습니다.</div>' + cbSug(['한가한 사람', '놀고 있는 설비']) + cbLink('work/' + w.id, w.no) };
  }
  // 매출 왜 바뀌었나
  if (/매출/.test(q) && /왜|원인|이유|때문/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales');
    var m0 = t.slice(0, 7), pm = monthPrev(m0, -1), dd = t.slice(8), a = {}, sum = function (f0, t0, i) { L('ship').forEach(function (x) { if (x.status !== 'done' || x.date < f0 || x.date > t0) return; var r = a[x.cust] = a[x.cust] || [0, 0]; r[i] += shipAmt(x).sup; }); };
    sum(m0 + '-01', t, 0); sum(pm + '-01', pm + '-' + dd, 1);
    var ks = Object.keys(a).sort(function (x, y) { return Math.abs(a[y][0] - a[y][1]) - Math.abs(a[x][0] - a[x][1]); }), s0 = 0, s1 = 0; ks.forEach(function (k) { s0 += a[k][0]; s1 += a[k][1]; });
    return { h: '<b>이번 달 매출 ' + cbMoney(s0) + ' · 지난달 같은 기간 ' + cbMoney(s1) + ' → ' + (s0 >= s1 ? cbMoney(s0 - s1) + ' 늘었습니다' : cbMoney(s1 - s0) + ' 줄었습니다') + '</b>' + cbList(ks.slice(0, 5), function (k) { var v = a[k][0] - a[k][1]; return esc(custName(k)) + ' ' + (v >= 0 ? '▲ ' : '▼ ') + cbMoney(Math.abs(v)) + ' <span class="sub">(' + cbMoney(a[k][1]) + ' → ' + cbMoney(a[k][0]) + ')</span>'; }) + '<div class="sub">출하 확정 날짜 기준이라, 출하가 달을 넘기면 크게 달라 보입니다.</div>' + cbLink('sales') };
  }
  if (/(요즘|지금|우리|회사)?.*(제일|가장|큰)\s*(문제|걱정|고민)|뭐가\s*문제|신경\s*(써야|쓸)/.test(q)) return cbAnswer26('오늘 챙길 일');
  if (/오늘.*(몇\s*명|누가|누구)\s*(쉬|휴가|안\s*나)/.test(q)) return cbAnswer26('오늘 휴가자');
  if (/(부족|모자란).*(발주|시켜|주문)/.test(q) && cbCan('buy')) { var r0 = cbMore25('자재 뭐 시켜야 해'); if (r0) return { h: r0.h + '<div class="sub">구매·발주 화면의 「발주 추천」 탭에서 거래처별로 묶어 발주서를 만들 수 있습니다. 한 가지만이면 「RM-0113 10개 발주」처럼 말해도 됩니다.</div>' }; }
  if (/(뭐|무엇|뭘|어떤\s*(거|것|일))\s*(을|를)?\s*(할|해|물어|도와)\s*(수|줄|볼|봐)?/.test(q) && /프로그램|물어|도와/.test(q)) return { h: '<b>이런 것을 물어보거나 시킬 수 있습니다</b>' + cbList(['찾기 — 「이번 달 매출」「최영호 어제 뭐 했어」「S45C 재고」', '이유·예측 — 「W26-210 왜 늦어」「맞추려면」「매출 왜 줄었어」', '하는 법 — 「출하 어떻게 해」「급여 마감하는 법」', '시키기 — 「12월 20일 연차 신청」「RM-0113 10개 발주」 (확인 단추를 눌러야 실행)', '법 — 「연장 수당」「퇴직금」 (참고용)'], function (x) { return x; }) + '<div class="sub">회사 자료는 이 안에서만 찾고 밖으로 보내지 않습니다. 권한이 없는 내용은 나오지 않습니다.</div>' };
  return null;
}
var cbAnswer26 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), last = CB.s26 || null, nq = null, r = null, pend = !!CB.slot;
  if (!pend) { try { if (/^왜(\s*(그래|그렇지|그런\s*거야))?[?？]*$|^(원인|이유)(이|가|은|는)?\s*(뭐야|뭔데|뭐지)?[?？]*$/.test(q) && last && /매출/.test(last.q) && !last.nm) nq = '매출 왜 바뀌었어'; else if (last && (last.nm || !CB.t22)) nq = cbRe26(q, last); } catch (e) { nq = null; } }
  var run = function (x) { var y = null; if (/그저께|그제|[0-9]일/.test(x)) x = x.replace(/생산량/, '생산'); try { y = cbMore26(x); } catch (e) { y = null; } if (y) { CB.prevQ = x; CB.lastQ = x; CB.t22 = null; CB.wantAgent = false; return y; } return cbAnswer26(x); };
  if (nq && nq !== q) { r = run(nq); if (cbMiss26(r)) { r = null; nq = null; } else r = Object.assign({}, r, { h: (/알아들었습니다/.test(r.h) ? '' : '<div class="sub" style="margin-bottom:4px">「' + esc(nq) + '」(으)로 알아들었습니다.</div>') + r.h }); } else nq = null;
  if (!r) {
    r = run(q);
    if (!pend && /[가-힣]/.test(q) && cbMiss26(r)) { var tq = cbTypo26(q); if (tq && tq !== q) { var r2 = run(tq); if (!cbMiss26(r2)) { r = Object.assign({}, r2, { h: '<div class="sub" style="margin-bottom:4px">「' + esc(tq) + '」(으)로 알아들었습니다.</div>' + r2.h }); nq = tq; } } }
  }
  var fq = nq || q, sb = null; try { sb = (r && r.sub) || cbSubj26(fq); } catch (e) { }
  if (sb) CB.s26 = { q: fq, k: sb.k, nm: sb.nm }; else if (!/^(고마|감사|안녕|네|응|예|아니)/.test(q)) CB.s26 = cbMiss26(r) ? null : { q: fq, k: '', nm: '' };
  return r;
};
