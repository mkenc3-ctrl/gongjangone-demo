// 팩토리ONE © 2026 이상호 — 젬마봇 11단계 (chat10.js 다음에 읽음)
// 방금 젬마봇으로 넣은 것 되돌리기(10분 안, 내가 넣은 것만), 우리 반 오늘 실적, 내 실적(오늘·이번 주·이번 달)
'use strict';
CB.done = CB.done || [];   // 젬마봇으로 넣은 기록 [{c, id, at, t}]
var cbDo11 = cbDo;
cbDo = function (id) {
  var p = CB.pend[id], kind = p && p.kind, before = {};
  var map = { in: 'att', prod: 'prod', eqfail: 'eqfail', ncr: 'ncr', leave: 'appr', po: 'po', notice: 'notice' }, c = map[kind];
  if (c) R(c).forEach(function (x) { if (!x.del) before[x.id] = 1; });
  cbDo11(id);
  if (c) { var nw = R(c).filter(function (x) { return !x.del && !before[x.id]; }); nw.forEach(function (x) { CB.done.push({ c: c, id: x.id, at: Date.now(), k: kind }); }); }
};
var CB_DONE_NM = { att: '출근 기록', prod: '작업일보', eqfail: '고장 신고', ncr: '부적합 보고', appr: '결재', po: '발주서 초안', notice: '공지' };
function cbUndoLast(q) {
  if (!/(방금|아까|조금\s*전|마지막).{0,12}(취소|되돌|지워|없던\s*걸로|잘못)|^(취소|되돌려|없던\s*걸로)\s*(해\s*줘|해)?$/.test(q)) return null;
  var lim = Date.now() - 10 * 60000, d = CB.done.filter(function (x) { var r0 = byId(x.c, x.id); return x.at >= lim && r0 && !r0.del; });
  if (!d.length) return { h: '최근 10분 안에 젬마봇으로 넣은 기록이 없습니다. 그 전 것은 해당 화면에서 고치거나 지워 주세요.' };
  var x = d[d.length - 1], r = byId(x.c, x.id), nm = CB_DONE_NM[x.c] || '기록';
  if (x.c === 'appr' && r.status !== 'wait') return { h: '그 결재는 이미 처리(' + esc(r.status === 'ok' ? '승인' : r.status) + ')되어 되돌릴 수 없습니다. 결재 화면에서 취소 요청을 하세요.' };
  if (x.c === 'prod' && r.ok) return { h: '그 작업일보는 반장이 이미 확인해서 되돌릴 수 없습니다. 반장에게 말해 주세요.' };
  if (x.c === 'eqfail' && r.status !== 'open') return { h: '그 고장 신고는 이미 수리가 시작되어 되돌릴 수 없습니다.' };
  if (x.c === 'po' && r.status !== 'draft') return { h: '그 발주서는 이미 보냈거나 처리되어 되돌릴 수 없습니다.' };
  return cbPend('undo', { c: x.c, id: x.id }, '<b>되돌리기</b> — 방금 넣은 ' + nm + (r.no ? ' ' + esc(r.no) : '') + '을 지웁니다.<div class="sub">지운 일은 열람·수정 기록에 남습니다.</div>');
}
var cbDo11b = cbDo;
cbDo = function (id) {
  var p = CB.pend[id]; if (!p || p.kind !== 'undo') return cbDo11b(id);
  delete CB.pend[id]; var a = p.a, msg;
  try {
    var r = byId(a.c, a.id); if (!r || r.del) throw new Error('이미 없어졌습니다');
    if (a.c === 'appr') { r.status = 'cancel'; put('appr', r); chg('appr', a.id, '젬마봇으로 올린 결재 되돌림', '젬마봇'); }
    else delRow(a.c, a.id, '젬마봇으로 넣은 ' + (CB_DONE_NM[a.c] || '기록') + ' 되돌림');
    CB.done = CB.done.filter(function (x) { return x.id !== a.id; });
    msg = '되돌렸습니다.';
  } catch (e) { msg = '되돌리지 못했습니다: ' + esc(e.message || e); }
  CB.log.push(['b', msg]); cbDraw(); try { save(); } catch (e) { }
};

/* ---------- 실적 ---------- */
function cbPerf(q) {
  if (!/실적|생산량|몇\s*개\s*(했|만들)|얼마나\s*(했|만들)|작업\s*량/.test(q) || /매출|불량률\s*추이|추이|비교|왜/.test(q)) return null;
  var t = today(), a = t, lb = '오늘';
  if (/어제/.test(q)) { a = t = addDays(today(), -1); lb = '어제'; }
  else if (/이번\s*주|금주/.test(q)) { var d = new Date(today() + 'T00:00:00'), k = (d.getDay() + 6) % 7; a = addDays(today(), -k); lb = '이번 주'; }
  else if (/이번\s*달|이달|월간/.test(q)) { a = today().slice(0, 8) + '01'; lb = '이번 달'; }
  else if (/올해|금년|(20\d\d)\s*년?/.test(q)) { var yy = (q.match(/(20\d\d)/) || [0, today().slice(0, 4)])[1]; a = yy + '-01-01'; t = yy === today().slice(0, 4) ? today() : yy + '-12-31'; lb = yy + '년'; }
  else if (/지난\s*달|저번\s*달|전월/.test(q)) { var d1 = new Date(+today().slice(0, 4), +today().slice(5, 7) - 2, 1); a = d1.getFullYear() + '-' + String(d1.getMonth() + 1).padStart(2, '0') + '-01'; t = addDays(today().slice(0, 8) + '01', -1); lb = '지난달'; }
  var me = myStaff(), team = /우리\s*(반|팀|라인)|반\s*실적|팀\s*실적|라인\s*실적/.test(q), mine = !team && (/(^|\s)(내|나|제|저)\s*(실적|생산량|작업\s*량)|^(내|나|제|저)\s/.test(q) || (!cbCan('prod') && !team));
  var ps = L('prod').filter(function (p) { return p.date >= a && p.date <= t; }), who = '';
  if (mine) { if (!me) return { h: '내 계정에 직원 정보가 연결되어 있지 않습니다.' }; ps = ps.filter(function (p) { return p.staff === me.id; }); who = esc(me.name) + '님 '; }
  else if (team) {
    if (!me || !me.ln) return { h: '내 작업반이 정해져 있지 않습니다.' };
    if (!cbCan('prod') && ME.role !== 'lead') return cbNo('prod');
    ps = ps.filter(function (p) { return p.ln === me.ln; }); who = esc(lineName(me.ln) || '우리 반') + ' ';
  } else if (!cbCan('prod')) return cbNo('prod');
  else who = '전체 ';
  var g = 0, b = 0, h = 0, by = {};
  ps.forEach(function (p) { g += +p.good || 0; b += +p.bad || 0; h += +p.hrs || 0; var k = mine ? (p.stepName || '-') : staffName(p.staff); by[k] = by[k] || { g: 0, b: 0, h: 0 }; by[k].g += +p.good || 0; by[k].b += +p.bad || 0; by[k].h += +p.hrs || 0; });
  if (!ps.length) return { h: who + lb + ' 작업일보가 아직 없습니다.' + (mine ? ' 「W26-204 양품 10 3시간」처럼 말하면 바로 넣을 수 있습니다.' : '') };
  var rate = g + b ? Math.round(b / (g + b) * 1000) / 10 : 0, rows = Object.keys(by).sort(function (x, y) { return by[y].g - by[x].g; }).slice(0, 8);
  var nok = ps.filter(function (p) { return !p.ok; }).length;
  return { h: '<b>' + who + lb + ' 실적</b> (' + (a === t ? a : a + ' ~ ' + t) + ')<div style="margin:4px 0">양품 <b>' + num(g) + '</b> · 불량 ' + num(b) + ' (' + rate + '%) · 작업 ' + Math.round(h * 10) / 10 + '시간 · 일보 ' + ps.length + '건</div>' + (rows.length > 1 ? cbList(rows, function (k) { return esc(k) + ' — 양품 ' + num(by[k].g) + (by[k].b ? ' · 불량 ' + by[k].b : '') + ' · ' + Math.round(by[k].h * 10) / 10 + '시간'; }) : '') + (nok ? '<div class="sub">반장 확인 안 된 일보 ' + nok + '건</div>' : '') + (cbCan('prod') ? cbLink('prod', '작업일보') : ''), say: who.replace(/<[^>]+>/g, '') + lb + ' 양품 ' + g + '개, 불량 ' + b + '개입니다.' };
}

var cbAnswer11 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbUndoLast(q) || cbPerf(q); } catch (e) { r = null; }
  if (!r) return cbAnswer11(q0);
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  return r;
};
