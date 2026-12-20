// 팩토리ONE © 2026 이상호 — 젬마봇 8단계 (chat7.js 다음에 읽음)
// 지금 하는 작업, 연장·주 52시간 순위, 이번 달 휴가 쓴 사람, 신입·퇴사자, 설비 하나 상태, 고객 클레임,
// 반려·내가 올린 결재, 이번 달 지출, 보안 현황·접속 기록, 못 찾으면 기록 검색으로 다시 찾기
'use strict';
function cbL8(a) { return cbList(a, function (x) { return x; }); }
function cbJo(w, a, b) { var c = String(w).charCodeAt(String(w).length - 1); return w + ((c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28) ? a : b); }
function cbNs(s) { return String(s || '').replace(/\s+/g, '').toUpperCase(); }
CB_RW.push([/외주\s*(맡긴|보낸|준|나간)/, '외주 나간 것'], [/누가\s*지각|지각한\s*사람/, '지각 제일 많은 사람'], [/점검\s*(안\s*한|안한|밀린|못\s*한)\s*설비|정비\s*(밀린|안\s*한)/, '예방정비 계획']);

function cbMore8(q) {
  var t = today(), mon = t.slice(0, 8) + '01';
  // 지금 하는 작업
  if (/(지금|현재|요즘)\s*(뭐|무엇|무슨\s*작업)\s*(만들|작업|하고|진행)|진행\s*중(인)?\s*작업\s*(뭐|목록|알려|보여)/.test(q)) {
    if (!cbCan('work')) return cbNo('work');
    var ws = L('wo').filter(function (w) { return w.status !== 'done' && w.status !== 'cancel'; }).sort(function (a, b) { return (a.due || '9') < (b.due || '9') ? -1 : 1; });
    return { h: '<b>진행 중 작업지시 ' + ws.length + '건</b> <span class="sub">납기 빠른 순</span>' + cbL8(ws.slice(0, cbN()).map(function (w) { var c = woCur(w); return esc(w.no) + ' ' + esc(w.name || '') + ' — ' + woPct(w) + '%' + (c ? ' · 지금 「' + esc(c.name || '') + '」' : '') + (w.due ? ' · 납기 ' + w.due.slice(5) : ''); })) + cbLink('work'), say: '진행 중 작업지시 ' + ws.length + '건입니다.' };
  }
  // 연장 많은 사람·주 52시간
  if (/(연장|야근|잔업|초과\s*근무).*(많|순위|제일|가장)|(많이|제일|가장).*(연장|야근|잔업)|52\s*시간\s*(넘|초과)|주\s*52/.test(q)) {
    if (!cbCan('attsum')) return cbNo('attsum');
    if (/52/.test(q)) {
      var wd = (pd(t).getDay() + 6) % 7, ws0 = addDays(t, -wd), lw = /지난\s*주/.test(q), a = lw ? addDays(ws0, -7) : ws0, b = lw ? addDays(ws0, -1) : t;
      var over = activeStaff().map(function (s) { var sm = attSum(attRange(s.id, a, b)); return [s, Math.round((sm.work || 0) / 6) / 10]; }).filter(function (x) { return x[1] > 40; }).sort(function (x, y) { return y[1] - x[1]; });
      var o52 = over.filter(function (x) { return x[1] > 52; });
      return { h: '<b>' + (lw ? '지난 주' : '이번 주') + ' (' + a.slice(5) + ' ~ ' + b.slice(5) + ') 주 52시간</b>' + cbL8(['52시간 넘은 사람 <b style="color:' + (o52.length ? '#B42318' : '#1F7A3D') + '">' + o52.length + '명</b>', '40시간 넘은 사람 ' + over.length + '명']) + (over.length ? cbL8(over.slice(0, 8).map(function (x) { return esc(x[0].name) + ' — ' + x[1] + '시간' + (x[1] > 52 ? ' <b style="color:#B42318">초과</b>' : ''); })) : '') + '<div class="sub">출퇴근 기록의 근무+연장 시간 기준 · 1주 연장 12시간 한도(근로기준법 제53조)</div>' + cbLink('attsum'), say: '주 52시간 넘은 사람 ' + o52.length + '명입니다.' };
    }
    var rank = activeStaff().map(function (s) { return [s, attSum(attRange(s.id, mon, t)).ot || 0]; }).filter(function (x) { return x[1] > 0; }).sort(function (x, y) { return y[1] - x[1]; });
    return { h: '<b>이번 달 연장근로 많은 사람</b>' + (rank.length ? cbL8(rank.slice(0, 8).map(function (x, i) { return (i + 1) + '. ' + esc(x[0].name) + ' — ' + Math.round(x[1] / 6) / 10 + '시간'; })) : '<div class="sub">이번 달 연장 기록이 없습니다.</div>') + cbLink('attsum'), say: rank.length ? '가장 많은 사람은 ' + rank[0][0].name + '입니다.' : '연장 기록이 없습니다.' };
  }
  // 이번 달 휴가 쓴 사람
  if (/휴가\s*(쓴|간|낸)\s*사람|연차\s*(쓴|낸)\s*사람|휴가\s*현황/.test(q) && typeof cbLeaves === 'function') {
    if (!cbCan('attsum') && !cbCan('staff')) return cbNo('staff');
    var lv = cbLeaves(/지난\s*달/.test(q) ? addDays(mon, -1).slice(0, 8) + '01' : mon, /지난\s*달/.test(q) ? addDays(mon, -1) : t), by = {};
    lv.forEach(function (x) { by[x[1]] = by[x[1]] || []; by[x[1]].push(x); });
    var ks = Object.keys(by);
    return { h: '<b>' + (/지난\s*달/.test(q) ? '지난달' : '이번 달') + ' 휴가 쓴 사람 ' + ks.length + '명</b>' + (ks.length ? cbL8(ks.map(function (k) { return esc(staffName(k)) + ' — ' + by[k].map(function (x) { return x[0].slice(5) + ' ' + esc(x[2]); }).join(', '); })) : '<div class="sub">없음</div>'), say: '휴가 쓴 사람 ' + ks.length + '명입니다.' };
  }
  // 신입·퇴사자
  if (/신입|최근\s*입사|새로\s*(온|들어온)|입사자/.test(q)) {
    if (!cbCan('staff')) return cbNo('staff');
    var nw = activeStaff().filter(function (s) { return s.hire && s.hire >= addDays(t, -90); }).sort(function (a, b) { return a.hire < b.hire ? 1 : -1; });
    return { h: '<b>최근 90일 입사 ' + nw.length + '명</b>' + (nw.length ? cbL8(nw.map(function (s) { return esc(s.name) + ' — ' + s.hire + ' · ' + esc(lineName(s.ln) || s.pos || ''); })) : '<div class="sub">없음</div>') + '<div class="sub">신규 채용자는 채용 시 안전교육(산업안전보건법 제29조)을 챙기세요.</div>' + cbLink('staff'), say: '최근 90일 입사자는 ' + nw.length + '명입니다.' };
  }
  if (/퇴사(자|한|했)|그만\s*둔/.test(q)) {
    if (!cbCan('staff')) return cbNo('staff');
    var off = L('staff').filter(function (s) { return s.status === 'off'; });
    return { h: '<b>퇴사 처리된 직원 ' + off.length + '명</b>' + (off.length ? cbL8(off.slice(0, 10).map(function (s) { return esc(s.name) + (s.hire ? ' <span class="sub">입사 ' + s.hire + '</span>' : ''); })) : '<div class="sub">없음</div>') + '<div class="sub">퇴직금은 퇴직 후 14일 안에 지급(근로기준법 제36조).</div>' + cbLink('staff') };
  }
  // 설비 하나 상태
  var cand = cbNs(q.replace(/상태|어때|어떻게|돼|됐어|알려\s*줘?|지금|요즘|\?/g, ''));
  if (cand.length >= 3 && cbCan('equip')) {
    var eqs = L('equip').filter(function (e) { var n = cbNs(e.name); return n && (n.indexOf(cand) >= 0 || cand.indexOf(n) >= 0); });
    if (eqs.length && eqs.length <= 4) {
      return { h: eqs.map(function (e) {
        var fs = L('eqfail').filter(function (f) { return f.eq === e.id && f.kind !== 'pm'; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }), open = fs.filter(function (f) { return f.status !== 'done'; });
        var pm = typeof eqPmPlan === 'function' ? eqPmPlan(365).find(function (x) { return x.e.id === e.id; }) : null;
        return '<div style="margin-top:4px"><b>' + esc(e.name) + '</b> ' + (open.length ? '<b style="color:#B42318">고장 수리 중</b>' : e.status === 'idle' ? '쉬는 중' : '정상') + cbL8([open.length ? '수리 안 끝남: ' + open.map(function (f) { return esc(f.symptom || f.sym || ''); }).join(', ') : '최근 고장 ' + (fs[0] ? fs[0].at.slice(0, 10) + ' ' + esc(fs[0].symptom || fs[0].sym || '') : '기록 없음'), '최근 1년 고장 ' + fs.filter(function (f) { return f.at >= addDays(t, -365); }).length + '번', '예방정비 ' + (pm ? (pm.over ? '<b style="color:#B42318">기한 지남</b>' : pm.d) : '주기 없음') + (e.lastPm ? ' · 마지막 ' + e.lastPm : '')]) + '</div>';
      }).join('') + cbLink('equip'), say: eqs.map(function (e) { return e.name; }).join(', ') + ' 상태입니다.' };
    }
  }
  // 고객 클레임
  if (/클레임|고객\s*불만|반품/.test(q)) {
    if (!cbCan('qc')) return cbNo('qc');
    var cl = L('ncr').filter(function (x) { return /고객|클레임/.test(x.src || ''); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return { h: '<b>고객 클레임 ' + cl.length + '건</b> <span class="sub">부적합 보고 중 「어디서 발견」이 고객</span>' + (cl.length ? cbL8(cl.slice(0, 8).map(function (x) { var it = byId('item', x.item); return x.date + ' ' + esc(it ? it.code + ' ' + it.name : '') + ' ' + num(x.qty || 0) + '개 ' + (x.status === 'closed' ? '<span class="sub">종결</span>' : '<b>처리 중</b>'); })) : '<div class="sub">없음</div>') + cbLink('qc'), say: '고객 클레임 ' + cl.length + '건입니다.' };
  }
  // 반려·내가 올린 결재
  if (/결재/.test(q) && /반려|거절|돌려/.test(q)) {
    if (!cbCan('appr')) return cbNo('appr');
    var rj = L('appr').filter(function (a) { return a.status === 'no' && cbApSee(a); }).sort(function (a, b) { return (a.at || '') < (b.at || '') ? 1 : -1; });
    return { h: '<b>반려된 결재 ' + rj.length + '건</b>' + (rj.length ? cbL8(rj.slice(0, 8).map(function (a) { return esc((a.kind || '') + ' · ' + (a.title || '')) + ' <span class="sub">' + esc(userName(a.by)) + '</span>'; })) : '<div class="sub">없음</div>') + cbLink('appr') };
  }
  if (/(내가|제가)\s*(올린|낸|신청한|요청한)\s*(결재|문서|휴가|구매)/.test(q) && ME) {
    if (!cbCan('appr')) return cbNo('appr');
    var mine = L('appr').filter(function (a) { return a.by === ME.id; }).sort(function (a, b) { return (a.at || '') < (b.at || '') ? 1 : -1; });
    var st = { ok: '승인', no: '반려', wait: '결재 중', draft: '임시 저장', cancel: '취소' };
    return { h: '<b>내가 올린 문서 ' + mine.length + '건</b>' + (mine.length ? cbL8(mine.slice(0, 8).map(function (a) { return esc((a.kind || '') + ' · ' + (a.title || '')) + ' — <b>' + (st[a.status] || a.status) + '</b>'; })) : '<div class="sub">없음</div>') + cbLink('appr') };
  }
  // 이번 달 지출
  if (/(이번\s*달|이달|지난\s*달)\s*(지출|비용|돈\s*나간|쓴\s*돈)|지출\s*(얼마|합계|총액)/.test(q)) {
    if (!cbCan('buy') && !roleIn('adm ceo')) return cbNo('buy');
    var lm = /지난\s*달/.test(q), a1 = lm ? addDays(mon, -1).slice(0, 8) + '01' : mon, b1 = lm ? addDays(mon, -1) : t, ex = 0, ne = 0, po = 0, np = 0;
    L('appr').forEach(function (a) { var d = String(a.at || a.date || '').slice(0, 10); if (/지출/.test(a.kind || '') && a.status === 'ok' && d >= a1 && d <= b1) { ex += +a.amount || 0; ne++; } });
    L('po').forEach(function (p) { if (p.status !== 'cancel' && p.date >= a1 && p.date <= b1) { po += (p.lines || []).reduce(function (s, l) { return s + (+l.qty || 0) * (+l.price || 0); }, 0); np++; } });
    return { h: '<b>' + (lm ? '지난달' : '이번 달') + ' 지출</b> <span class="sub">' + a1.slice(5) + ' ~ ' + b1.slice(5) + '</span>' + cbL8(['승인된 지출결의 ' + ne + '건 ' + cbMoney(ex), '발주서 ' + np + '건 ' + cbMoney(po) + ' (공급가)', '<span class="sub">급여·4대보험은 「급여 합계」로 따로 물어보세요.</span>']), say: '지출결의 ' + Math.round(ex / 10000) + '만 원, 발주 ' + Math.round(po / 10000) + '만 원입니다.' };
  }
  // 보안 현황
  if (/대외비\s*(문서)?\s*(몇|얼마|개수|현황)|보안\s*서약\s*(안|미)|서약\s*안\s*한/.test(q)) {
    if (!cbCan('secdoc') && !cbCan('staff')) return cbNo('secdoc');
    var sd = L('secdoc'), np2 = activeStaff().filter(function (s) { return !s.secPledge; });
    return { h: '<b>보안 현황</b>' + cbL8([(cbCan('secdoc') ? '대외비 문서 대장 ' + sd.length + '건' : '대외비 문서: 권한 없음'), '보안 서약 안 한 직원 <b>' + np2.length + '명</b>' + (np2.length ? ': ' + np2.slice(0, 8).map(function (s) { return esc(s.name); }).join(', ') + (np2.length > 8 ? ' 외' : '') : '')]) + (cbCan('secdoc') ? cbLink('secdoc') : ''), say: '대외비 문서 ' + sd.length + '건, 서약 안 한 직원 ' + np2.length + '명입니다.' };
  }
  if (/접속\s*기록|누가\s*(로그인|접속|들어왔)|로그인\s*(기록|실패)/.test(q)) {
    if (!roleIn('adm ceo') && !SOLO) return { h: '접속 기록은 관리자·대표만 볼 수 있습니다.' };
    var al = R('acclog').slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }), fail = al.filter(function (x) { return /실패/.test(x.kind) && x.at >= addDays(t, -7); });
    var kn = { login: '로그인', logout: '로그아웃', fail: '로그인 실패', lock: '화면 잠금', unlock: '잠금 풀기' };
    return { h: '<b>최근 접속 기록</b>' + (al.length ? cbL8(al.slice(0, 8).map(function (x) { return String(x.at).slice(5, 16).replace('T', ' ') + ' ' + esc(userName(x.by) || x.by || '') + ' · ' + esc(kn[x.kind] || x.kind); })) : '<div class="sub">기록 없음</div>') + '<div class="sub">최근 7일 로그인 실패 ' + fail.length + '번 · 고칠 수 없는 기록</div>' + (cbCan('log') ? cbLink('log') : ''), say: '최근 칠일 로그인 실패는 ' + fail.length + '번입니다.' };
  }
  return null;
}

/* 못 찾으면 기록에서 낱말로 다시 찾기 */
function cbRetryFind(q) {
  var core = q.replace(/[?？!.]/g, ' ').replace(/\b(언제|뭐|무엇|어디|있어|있나요|있니|알려\s*줘|알려|해\s*줘|보여\s*줘|얼마|몇|좀|요)\b/g, ' ').replace(/(은|는|이|가|을|를|에|에서|요|야|해|했어|했나|할까)(\s|$)/g, ' ').trim();
  var toks = core.split(/\s+/).filter(function (w) { return w.length >= 2; });
  var more = []; toks.forEach(function (w) { if (w.length >= 4) { more.push(w.slice(0, 2)); more.push(w.slice(2)); } });
  var tries = toks.concat(more);
  for (var i = 0; i < tries.length; i++) { var r = null; try { r = cbFind(tries[i] + ' 찾아줘'); } catch (e) { r = null; } if (r && r.h && !/0건|찾지 못/.test(r.h)) { r.h = '<div class="sub">딱 맞는 답이 없어 기록에서 「' + esc(tries[i]) + '」' + cbJo(tries[i], '을', '를').slice(tries[i].length) + ' 찾았습니다.</div>' + r.h; return r; } }
  return null;
}

/* ---------- 감싸기 ---------- */
var cbAnswer8 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMore8(q); } catch (e) { r = null; }
  if (!r) {
    r = cbAnswer8(q0);
    if (r && /딱 맞는 답을 찾지 못했습니다/.test(r.h || '')) { var f = cbRetryFind(q); if (f) { CB.qmap = CB.qmap || {}; CB.qn = (CB.qn || 0) + 1; CB.qmap[CB.qn] = q; f.h += '<div class="cbfb"><button onclick="cbBad(' + CB.qn + ')">이 답이 틀렸어요</button></div>'; return f; } }
    return r;
  }
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  CB.qmap = CB.qmap || {}; CB.qn = (CB.qn || 0) + 1; CB.qmap[CB.qn] = q;
  r.h += '<div class="cbfb"><button onclick="cbBad(' + CB.qn + ')">이 답이 틀렸어요</button></div>';
  return r;
};
CB_NEXT.push([/연장|52/, ['주 52시간 넘는 사람', '이번 달 연장 많은 사람']]);
