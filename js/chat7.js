// 팩토리ONE © 2026 이상호 — 젬마봇 7단계 (chat6.js 다음에 읽음)
// 여러 말투 알아듣기(바꿔 묻기), 급여 총액·4대보험, 계약 만료, 최근 공지, 거래처 수·매입 많은 곳, 작년 대비, 미수금 안내, 가벼운 말
'use strict';
function cbL7(a) { return cbList(a, function (x) { return x; }); }

/* 같은 뜻 다른 말투 → 이미 아는 질문으로 바꿈 */
var CB_RW = [
  [/(오늘\s*)?몇\s*명\s*(나왔|출근|왔)|출근\s*(인원|몇\s*명)|오늘\s*인원/, '오늘 출근'],
  [/발주\s*(넣어야|해야|필요)|사야\s*(할|될|하는)|살\s*거\s*(뭐|있)|주문해야/, '재고 부족'],
  [/(이번\s*주|다음\s*주|담주)\s*출하/, '$1 납기 예정'],
  [/납품\s*(예정|일정|언제)/, '납기 예정'],
  [/(기계|장비)\s*(고장|이상|멈춘)/, '설비 고장'],
  [/교육\s*(안|못)\s*(받|들)/, '안전교육 미이수자']
];
function cbRewrite(q) { for (var i = 0; i < CB_RW.length; i++) if (CB_RW[i][0].test(q)) return q.replace(CB_RW[i][0], CB_RW[i][1]); return q; }

function cbMore7(q) {
  var t = today(), m = t.slice(0, 7);
  // 급여 총액·인건비·4대보험
  if (!/최저/.test(q) && /(급여|월급|인건비|임금)\s*(총액|합계|전체|총|얼마|다\s*합)|인건비|4\s*대\s*보험|사대\s*보험/.test(q) && !cbStaffAll(q).length && !/(^|\s)(내|나의|제)\s/.test(q)) {
    if (!cbCan('pay')) return cbNo('pay');
    var mm = /지난\s*달|전월/.test(q) ? addDays(m + '-01', -1).slice(0, 7) : m, list = typeof payStaff === 'function' ? payStaff(mm) : activeStaff(), g = 0, d = 0, n = 0, ins = 0;
    list.forEach(function (s) { try { var c = payCalc(s, mm); g += c.gross; d += c.dedT; n++; (c.ded || []).forEach(function (x) { if (/국민연금|건강|장기요양|고용/.test(x[0])) ins += +x[1] || 0; }); } catch (e) { } });
    return { h: '<b>' + (+mm.slice(5)) + '월 급여 합계</b> <span class="sub">' + n + '명 · ' + (mm === m ? '오늘까지 출퇴근 기준 예상' : '그달 기록 기준') + '</span>' + cbL7(['지급 합계 <b>' + cbMoney(g) + '</b>', '공제 합계 ' + cbMoney(d) + ' (이 중 4대보험 근로자 부담 ' + cbMoney(ins) + ')', '실지급 합계 <b>' + cbMoney(g - d) + '</b>']) + '<div class="sub">회사 부담 4대보험·퇴직금 적립은 따로입니다. 확정은 급여 화면에서 마감 뒤.</div>' + cbLink('pay'), say: (+mm.slice(5)) + '월 급여 지급 합계 ' + Math.round(g / 10000) + '만 원입니다.' };
  }
  // 계약 만료 (모든 직원)
  if (/계약\s*(끝|만료|종료)|계약\s*기간\s*(끝|만료)|재계약/.test(q) && !/외국인|체류|비자/.test(q)) {
    if (!cbCan('staff')) return cbNo('staff');
    var lim = addDays(t, 60), a = activeStaff().filter(function (s) { return s.contractEnd && s.contractEnd <= lim; }).sort(function (x, y) { return x.contractEnd < y.contractEnd ? -1 : 1; });
    CB.last = { r: 'staff' };
    return { h: '<b>60일 안 근로계약 끝나는 직원 ' + a.length + '명</b>' + (a.length ? cbL7(a.slice(0, cbN()).map(function (s) { var dd = dayDiff(t, s.contractEnd); return esc(s.name) + ' — ' + s.contractEnd + ' ' + (dd < 0 ? '<b style="color:#B42318">' + (-dd) + '일 지남</b>' : dd + '일 남음'); })) : '<div class="sub">없음</div>') + cbLink('staff'), say: '60일 안 계약 끝나는 직원 ' + a.length + '명입니다.' };
  }
  // 최근 공지
  if (/공지/.test(q) && /뭐|최근|있|목록|안\s*읽|못\s*읽|새/.test(q) && !/공지\s*[:：]|올려|보내|써\s*줘/.test(q)) {
    var ns = L('notice').filter(function (n) { return typeof noticeFor !== 'function' || noticeFor(n); }).sort(function (x, y) { return (x.at || '') < (y.at || '') ? 1 : -1; });
    var unread = typeof readOf === 'function' ? ns.filter(function (n) { return !readOf(n); }) : [];
    if (/안\s*읽|못\s*읽|새/.test(q)) ns = unread;
    CB.last = { r: 'notice' };
    return { h: '<b>' + (/안\s*읽|못\s*읽|새/.test(q) ? '안 읽은 공지 ' : '최근 공지 ') + ns.length + '건</b>' + (unread.length && !/안\s*읽|못\s*읽|새/.test(q) ? ' <span class="sub">안 읽음 ' + unread.length + '</span>' : '') + (ns.length ? cbL7(ns.slice(0, 6).map(function (n) { return (n.level === 'urgent' ? '<b style="color:#B42318">긴급</b> ' : '') + esc(n.title || String(n.body || '').slice(0, 30)) + ' <span class="sub">' + esc(String(n.at || '').slice(5, 10)) + '</span>'; })) : '') + (cbCan('notice') ? cbLink('notice') : ''), say: '공지 ' + ns.length + '건입니다.' };
  }
  // 거래처 수·매입 많은 곳
  if (/거래처|고객사|협력사|매입처|구매처/.test(q) && /몇|개수|수는|군데|곳/.test(q) && !/많/.test(q)) {
    var cs = L('cust'), sal = cs.filter(function (c) { return c.kind !== '매입'; }).length, buy = cs.filter(function (c) { return c.kind !== '매출'; }).length;
    return { h: '<b>거래처 ' + cs.length + '곳</b>' + cbL7(['매출(고객) ' + sal + '곳', '매입(협력·구매) ' + buy + '곳', '<span class="sub">매출·매입을 함께 하는 곳은 양쪽에 셉니다.</span>']), say: '거래처는 ' + cs.length + '곳입니다.' };
  }
  if (/(많이|제일|가장)\s*(산|구매|매입|사들인)|(구매|매입|발주).*(많은|제일|가장)/.test(q)) {
    if (!cbCan('buy')) return cbNo('buy');
    var y = t.slice(0, 4), by = {};
    L('po').forEach(function (p) { if (String(p.date || '').slice(0, 4) !== y || p.status === 'cancel') return; var s = (p.lines || []).reduce(function (a2, l) { return a2 + (+l.qty || 0) * (+l.price || 0); }, 0); by[p.vendor] = (by[p.vendor] || 0) + s; });
    var top = Object.keys(by).map(function (k) { return [k, by[k]]; }).sort(function (a2, b2) { return b2[1] - a2[1]; });
    return { h: '<b>올해 발주 금액 많은 거래처</b>' + (top.length ? cbL7(top.slice(0, 5).map(function (x, i) { return (i + 1) + '. ' + esc(custName(x[0])) + ' ' + cbMoney(x[1]); })) : '<div class="sub">올해 발주서가 없습니다.</div>') + cbLink('buy'), say: top.length ? '가장 많은 곳은 ' + custName(top[0][0]) + '입니다.' : '올해 발주서가 없습니다.' };
  }
  // 작년 대비 매출
  if (/작년|전년/.test(q) && /대비|보다|비교|비해|늘|줄/.test(q) && !/불량|생산/.test(q)) {
    if (!cbCan('sales')) return cbNo('sales');
    var ly = (+t.slice(0, 4) - 1) + t.slice(4), sumR = function (a3, b3) { var s3 = 0; L('ship').forEach(function (x) { if (x.status === 'done' && x.date >= a3 && x.date <= b3) s3 += shipAmt(x).sup; }); return s3; };
    var cur = sumR(t.slice(0, 4) + '-01-01', t), prv = sumR(ly.slice(0, 4) + '-01-01', ly), pct = prv ? Math.round((cur - prv) * 1000 / prv) / 10 : null;
    return { h: '<b>올해 매출 (1월 1일 ~ 오늘)</b> ' + cbMoney(cur) + cbL7(['작년 같은 기간 ' + (prv ? cbMoney(prv) : '기록 없음'), pct == null ? '작년 출하 기록이 없어 비교할 수 없습니다.' : '<b>' + (pct >= 0 ? '+' : '') + pct + '%</b> ' + (pct >= 0 ? '늘었습니다' : '줄었습니다')]) + '<div class="sub">출하 확정 공급가 기준</div>', say: pct == null ? '작년 기록이 없습니다.' : '작년 같은 기간보다 ' + Math.abs(pct) + '퍼센트 ' + (pct >= 0 ? '늘었습니다.' : '줄었습니다.') };
  }
  // 미수금
  if (/미수|수금|입금\s*(안|확인)|못\s*받은\s*돈/.test(q)) {
    return { h: '팩토리ONE은 수주·출하·매출(출하 확정)까지 관리하고, <b>입금(수금) 기록은 받지 않습니다.</b> 미수금은 회계 프로그램이나 은행 입금 내역과 맞춰 보세요.' + cbL7(['「이번 달 매출」 — 출하 확정 금액', '수주·출하·매출 화면 → 거래처별 월 매출을 엑셀로 받아 회계와 대조']) + (cbCan('sales') ? cbLink('sales') : '') };
  }
  // 연차 사용 촉진
  if (/촉진/.test(q) && /연차|휴가/.test(q)) return { h: '<b>연차 사용 촉진 (근로기준법 제61조)</b>' + cbL7(['연차 기간 끝나기 6개월 전 기준 10일 안에 남은 일수를 알리고 쓸 날을 정해 달라고 서면 요청', '근로자가 10일 안에 안 정하면, 끝나기 2개월 전까지 회사가 쓸 날을 정해 서면 통보', '이렇게 했는데도 안 쓴 연차는 수당 의무가 없어짐']) + '<div class="sub">참고용 기본 내용입니다. 입사 1년 미만 연차는 기간이 따로 정해져 있습니다. 노무사 확인 권장.</div>' + (cbCan('staff') ? cbLink('staff') : ''), say: '연차 사용 촉진은 근로기준법 제61조에 따라 서면으로 합니다.' };
  // 가벼운 말
  if (/날씨|기온|비\s*와|눈\s*와/.test(q)) return { h: '날씨는 인터넷이 없는 이 프로그램에서는 알 수 없습니다. 휴대폰·기상청 안내를 보세요. 회사 일은 무엇이든 물어봐 주세요.' };
  if (/점심|저녁|밥\s*뭐|메뉴\s*추천/.test(q)) return { h: '식사 메뉴는 제가 고를 수 없지만, 오늘 출근 인원은 알려 드릴 수 있습니다. 「오늘 출근」이라고 물어보세요.' };
  if (/^(잘\s*했|좋아|굿|최고|훌륭|멋져|수고)/.test(q)) return { h: '고맙습니다. 더 필요한 것이 있으면 물어보세요.' };
  if (/^(뭐야|모르겠|이상해|별로|틀렸)/.test(q)) return { h: '원하시는 답이 아니었다면 낱말을 바꿔 다시 물어보시거나, 답 아래 「이 답이 틀렸어요」를 눌러 주세요. 관리자가 맞는 답을 가르칠 수 있습니다.' };
  return null;
}

/* ---------- 감싸기 ---------- */
var cbAnswer7 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMore7(q); } catch (e) { r = null; }
  if (!r) { var q2 = cbRewrite(q); return cbAnswer7(q2); }
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  CB.qmap = CB.qmap || {}; CB.qn = (CB.qn || 0) + 1; CB.qmap[CB.qn] = q;
  r.h += '<div class="cbfb"><button onclick="cbBad(' + CB.qn + ')">이 답이 틀렸어요</button></div>';
  return r;
};
CB_NEXT.push([/급여\s*합계|인건비/, ['지난달 급여 합계', '연장근로 가산은 몇 %야?']]);
