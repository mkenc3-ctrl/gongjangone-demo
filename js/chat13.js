// 팩토리ONE © 2026 이상호 — 젬마봇 13단계 (chat12.js 다음에 읽음)
// 오늘 뭐부터(우선순위), 다음 정비, 급여일, 마지막 백업, 수당 질문 바로 법 기준으로
'use strict';
function cbMore13(q) {
  // 오늘 뭐부터
  if (/(뭐|무엇|어떤\s*거|어떤\s*일)\s*(부터|먼저)|우선\s*순위|급한\s*(거|일|것)|오늘\s*(할\s*일|챙길|해야\s*할)/.test(q) && !/휴가|연차|급여/.test(q)) {
    var al = []; try { al = alertList(); } catch (e) { }
    var lv = { bad: 1, late: 0, due: 2 }, mine = [];
    al = al.filter(function (x) { return !x[3] || cbCan(String(x[3]).split('/')[0]); });
    var ap = L('appr').filter(function (a) { return a.status === 'wait' && (a.line || []).some(function (l) { return l.u === ME.id && !l.done; }); });
    if (ap.length) mine.push(['', '내 결재 차례 ' + ap.length + '건', ap.slice(0, 3).map(function (a) { return a.no; }).join(' · '), 'appr']);
    var me = myStaff(); if (me && !attOn(me.id, today()) && !isHol(today())) mine.unshift(['', '아직 출근을 안 찍었습니다', '「출근」이라고 말하면 바로 찍습니다', '']);
    var all = mine.concat(al).slice(0, 8);
    if (!all.length) return { h: '지금 급하게 챙길 일이 없습니다. 기준을 넘은 알림·결재 차례가 없습니다.' + (cbCan('brief') ? cbLink('brief', '아침 보고') : '') };
    return { h: '<b>먼저 챙길 일 ' + all.length + '가지</b> (위에서부터)' + cbList(all, function (x) { return '<b>' + esc(x[1]) + '</b>' + (x[2] ? ' <span class="sub">' + esc(x[2]) + '</span>' : '') + (x[3] ? ' <a href="#' + x[3] + '" onclick="cbGo(\'' + x[3] + '\');return false">열기</a>' : ''); }), say: '먼저 챙길 일은 ' + all[0][1] + '입니다.' };
  }
  // 다음 정비
  if (/(다음|언제|예정).{0,6}(정비|점검)|(정비|점검)\s*(언제|예정|일정)/.test(q) && !/안전|소방|보안/.test(q)) {
    if (!cbCan('equip') && !cbCan('pmplan')) return cbNo('equip');
    var qn = String(q).replace(/\s+/g, '').toUpperCase(), pl = []; try { pl = eqPmPlan(90); } catch (e) { }
    var one = pl.filter(function (x) { var n = String(x.e.name).replace(/\s+/g, '').toUpperCase(); return n.length >= 3 && qn.indexOf(n) >= 0; });
    if (one.length) pl = one;
    if (!pl.length) return { h: '앞으로 90일 안에 예정된 예방정비가 없습니다. 설비마다 정비 주기를 넣으면 계획이 나옵니다.' + cbLink('pmplan', '예방정비 계획표') };
    return { h: '<b>다음 예방정비</b>' + cbList(pl.slice(0, 8), function (x) { return (x.over ? '<b style="color:#B42318">기한 지남</b> ' : cbDayLb(x.d) + ' ') + esc(x.e.name) + (x.e.lastPm ? ' <span class="sub">마지막 ' + x.e.lastPm + '</span>' : ''); }) + cbLink('pmplan', '예방정비 계획표') };
  }
  // 급여일
  if (/(급여|월급|봉급)\s*(일|날|언제|며칠|들어와|나와)|월급\s*날|급여\s*지급일/.test(q) && !/명세|얼마|총액|계산/.test(q)) {
    var m = today().slice(0, 7), pd0 = payDate(m), prev = new Date(+m.slice(0, 4), +m.slice(5, 7) - 2, 1), pm = prev.getFullYear() + '-' + String(prev.getMonth() + 1).padStart(2, '0'), pd1 = payDate(pm);
    var nx = pd1 >= today() ? [pm, pd1] : [m, pd0];
    return { h: '<b>급여일은 매달 ' + (+payCfg().payDay || 10) + '일</b> (그 전달 일한 것)<div>다음 급여일: <b>' + cbDayLb(nx[1]) + '</b> — ' + (+nx[0].slice(5, 7)) + '월분 · D-' + dayDiff(today(), nx[1]) + '</div><div class="sub">급여일이 휴일이면 회사 규정에 따라 앞당기거나 늦출 수 있습니다. 급여일은 설정 → 급여에서 바꿉니다.</div>', say: '다음 급여일은 ' + cbDayLb(nx[1]) + '입니다.' };
  }
  // 마지막 백업
  if (/백업.{0,6}(언제|마지막|했|했어|날짜)|마지막\s*백업/.test(q)) {
    var bk = ''; try { bk = localStorage.getItem('gj_bak') || ''; } catch (e) { }
    var dd = bk ? dayDiff(bk, today()) : null, nas = typeof NAS !== 'undefined' && NAS && NAS.on;
    return { h: (bk ? '<b>이 PC에서 마지막으로 내려받은 백업: ' + bk + '</b> (' + dd + '일 전)' : '<b>이 PC에서 백업을 내려받은 기록이 없습니다.</b>') + (dd == null || dd > 7 ? '<div class="note w" style="margin-top:6px">일주일 넘었습니다. 설정 → 자료 → 「전체 자료 내려받기」로 지금 받아 두세요.</div>' : '') + '<div class="sub">' + (nas ? 'NAS 모드: 매일 새벽 2시 NAS가 자동 백업(30일 보관)합니다.' : 'NAS를 쓰면 매일 새벽 자동 백업됩니다.') + '</div>' + (cbCan('setup') ? cbLink('setup/data', '설정 → 자료') : '') };
  }
  return null;
}
var CB_RW13 = [[/^(휴일|일요일|공휴일)\s*(근무|근로|출근|일하면)\s*(수당|돈|얼마|하면)?\s*\??$/, '휴일근로 가산 수당 계산 기준'], [/^(야간|밤)\s*(근무|일하면)\s*(수당|돈|얼마)?\s*\??$/, '야간근로 가산 수당 계산 기준'], [/^(잔업|연장\s*근무|특근)\s*(수당|돈|얼마)?\s*\??$/, '연장근로 가산 수당 계산 기준']];

var cbAnswer13 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  for (var i = 0; i < CB_RW13.length; i++) if (CB_RW13[i][0].test(q)) return cbAnswer13(CB_RW13[i][1]);
  try { r = cbMore13(q); } catch (e) { r = null; }
  if (!r) return cbAnswer13(q0);
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  return r;
};
