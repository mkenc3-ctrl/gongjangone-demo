// 팩토리ONE © 2026 이상호 — 젬마봇 10단계 (chat9.js 다음에 읽음)
// 말로 기록하기(확인 뒤 실행): 출근·퇴근, 작업일보, 설비 고장 신고, 부적합 보고
'use strict';
function cbN10(s) { return String(s || '').replace(/\s+/g, '').toUpperCase(); }
function cbAct10(q) {
  if (/몇|누가|안\s*한|안한|기록\s*없|현황|어디서|방법|어떻게/.test(q)) return null;
  // 출근·퇴근
  if (/^(나\s*|저\s*)?(출근|퇴근)(\s*(해|할게|합니다|처리|기록|찍어|했어|해\s*줘|할래))*\s*[.!]?$/.test(q)) {
    var s = myStaff(); if (!s) return { h: '내 계정에 직원 정보가 연결되어 있지 않아 출퇴근을 찍을 수 없습니다.' };
    var o = attOpen(s.id), ex = attOn(s.id, today());
    if (/출근/.test(q)) {
      if (o) return { h: '이미 출근 기록이 있습니다 (' + tm(o.in) + ').' };
      if (ex && ex.out) return { h: '오늘은 이미 퇴근까지 기록했습니다.' };
      return cbPend('in', {}, '<b>출근 기록</b> — ' + esc(s.name) + ' · 지금 ' + nowHM());
    }
    if (!o) return { h: '열려 있는 출근 기록이 없습니다. 먼저 출근을 찍어 주세요.' };
    return cbPend('out', { id: o.id }, '<b>퇴근 기록</b> — ' + esc(s.name) + ' · 출근 ' + tm(o.in) + ' → 지금 ' + nowHM());
  }
  // 작업일보: 「W26-204 5축 정삭 양품 10 불량 1 3시간」
  var wo = cbWoIn(q)[0];
  if (wo && /시간/.test(q) && /양품|불량|\d+\s*개|완성|만들/.test(q) && !/더\s*하면|하면\?|왜|비교|늦|예측|근거/.test(q)) {
    if (!cbCan('prod')) return cbNo('prod');
    var hm = q.match(/(\d+(?:\.\d+)?)\s*시간/), gm = q.match(/양품\s*(\d+)|(\d+)\s*개\s*(?:양품|완성|만들|생산|했)?/), bm = q.match(/불량\s*(\d+)/);
    var hrs = hm ? +hm[1] : 0, good = gm ? +(gm[1] || gm[2]) : 0, bad = bm ? +bm[1] : 0;
    if (bm && gm && !gm[1] && +gm[2] === bad) good = 0;
    var me0 = myStaff(), qn = cbN10(q), left = (wo.steps || []).filter(function (x) { return !x.done; });
    var st = left.find(function (x) { return x.name && qn.indexOf(cbN10(x.name)) >= 0; }) || (me0 && left.find(function (x) { return x.ln === me0.ln; })) || woCur(wo);
    if (st && st.ln === 'OUT') return { h: '「' + esc(st.name) + '」은 외주 공정이라 작업일보 대신 구매·발주의 외주 입고로 기록합니다. 우리 공정이면 공정 이름을 넣어 주세요. 예) 「' + esc(wo.no) + ' ' + esc((left.find(function (x) { return x.ln !== 'OUT'; }) || {}).name || '정삭') + ' 양품 5 2시간」' };
    if (!st) return { h: esc(wo.no) + '는 남은 공정이 없습니다.' };
    if (!(hrs > 0) || hrs > 16) return { h: '작업 시간을 알려 주세요. 예) 「' + esc(wo.no) + ' 양품 10 불량 1 3시간」 (16시간 넘으면 안 됨)' };
    var me = myStaff(), who = roleIn('lead adm fm ceo') ? activeStaff().filter(function (s) { return s.name && s.name.length >= 2 && q.indexOf(s.name) >= 0; }).sort(function (a, b) { return b.name.length - a.name.length; })[0] : null;   // 2026-12-23 「오민수 작업일보…」 — 말한 사람으로
    if (who) me = who;
    return cbPend('prod', { w: wo.id, s: st.id, hrs: hrs, good: good, bad: bad, st: who ? who.id : '' }, '<b>작업일보 입력</b>' + cbList([esc(wo.no) + ' ' + esc(wo.name || '') + ' · 공정 「' + esc(st.name) + '」', '양품 ' + good + ' · 불량 ' + bad + ' · ' + hrs + '시간', '작업자 ' + esc(me ? me.name : '-') + ' · 날짜 ' + today()], function (x) { return x; }) + (bad ? '<div class="sub">불량 유형은 「기타」로 넣고, 반장이 확인 때 고칩니다.</div>' : '') + '<div class="sub">반장 확인 전까지 「확인 안 됨」으로 남습니다.</div>');
  }
  // 설비 고장 신고: 「밴드쏘 톱날 끊어졌어」「MCT 2호기 멈췄어 신고」
  var SYM = /고장|멈췄|멈춤|멈춰|안\s*돌|소리|누유|새요|새고|알람|에러|이상|끊어|부러|깨졌|터졌|연기|타는|떨림|진동|안\s*켜|안\s*돼|신고/;
  if (SYM.test(q) && !/많은|제일|이력|목록|계획|상태|어때|몇|누가|방법|어디/.test(q)) {
    var tk = q.split(/\s+/), joins = [];
    for (var a1 = 0; a1 < tk.length; a1++) for (var b1 = a1; b1 < Math.min(tk.length, a1 + 3); b1++) { var jn = cbN10(tk.slice(a1, b1 + 1).join('')); if (jn.length >= 3 && !SYM.test(tk.slice(a1, b1 + 1).join(' '))) joins.push(jn); }
    var best = 0, eqs = [];
    L('equip').forEach(function (e) { var n = cbN10(e.name); if (!n) return; var sc = 0; if (cbN10(q).indexOf(n) >= 0) sc = n.length + 100; else joins.forEach(function (jn) { if (n.indexOf(jn) >= 0 && jn.length > sc) sc = jn.length; }); if (sc > best) { best = sc; eqs = [e]; } else if (sc && sc === best) eqs.push(e); });
    if (eqs.length > 1 && eqs.length <= 5) return { h: '어느 설비인가요?' + cbSug(eqs.map(function (e) { return e.name + ' ' + q.replace(/\s+/g, ' ').split(' ').filter(function (w) { return SYM.test(w); }).join(' ') + ' 신고'; })) };
    if (eqs.length === 1) {
      if (!cbCan('equip') && !cbCan('eqfail')) return cbNo('eqfail');
      var e = eqs[0], sym = tk.filter(function (w) { var n = cbN10(w); return !(n.length >= 2 && cbN10(e.name).indexOf(n) >= 0); }).join(' ').replace(/신고(해\s*줘|할게|합니다)?|[.!?]/g, ' ').replace(/\s+/g, ' ').trim() || '고장';
      var stop = /멈|정지|안\s*돌|못\s*써|안\s*켜/.test(q);
      return cbPend('eqfail', { e: e.id, sym: sym, stop: stop }, '<b>설비 고장 신고</b>' + cbList([esc(e.name), '증상: ' + esc(sym), stop ? '<b style="color:#B42318">설비 멈춤</b>' : '돌아가는 중'], function (x) { return x; }) + '<div class="sub">신고하면 설비관리 화면에 「접수」로 올라가고 반장·공장장이 봅니다.</div>');
    }
  }
  // 부적합 보고: 「W26-204 치수 불량 3개 부적합 보고」「RM-0053 찍힘 2개 불량 신고」
  if (/부적합\s*(보고|등록|올려)|불량\s*(보고|신고|발견|등록)/.test(q)) {
    if (!cbCan('qc') && !cbCan('prod')) return cbNo('qc');
    var w2 = cbWoIn(q)[0], U = q.toUpperCase(), it = L('item').find(function (i) { return i.code && U.indexOf(String(i.code).toUpperCase()) >= 0; }), qm = q.match(/(\d+)\s*(개|ea|EA|본|장)/);
    if (!w2 && !it) return { h: '어떤 작업지시나 품번인지 넣어 주세요. 예) 「W26-204 치수 불량 3개 부적합 보고」' };
    if (!qm) return { h: '몇 개인지 넣어 주세요. 예) 「' + esc(w2 ? w2.no : it.code) + ' 치수 불량 3개 부적합 보고」' };
    var desc = q.replace(/부적합\s*(보고|등록|올려)\s*(해\s*줘)?|불량\s*(보고|신고|발견|등록)\s*(해\s*줘)?/g, '').replace(/\s+/g, ' ').trim();
    return cbPend('ncr', { w: w2 ? w2.id : '', code: w2 ? w2.code : it.code, qty: +qm[1], desc: desc }, '<b>부적합 보고</b>' + cbList([(w2 ? esc(w2.no) + ' ' + esc(w2.name || '') : esc(it.code + ' ' + it.name)), '수량 ' + qm[1] + '개 · 발견: 공정', '내용: ' + esc(desc)], function (x) { return x; }) + '<div class="sub">품질관리 화면에 「안 끝난 것」으로 올라갑니다. 사진은 화면에서 더할 수 있습니다.</div>');
  }
  return null;
}

var cbDo10 = cbDo;
cbDo = function (id) {
  var p = CB.pend[id]; if (!p || ['in', 'out', 'prod', 'eqfail', 'ncr'].indexOf(p.kind) < 0) return cbDo10(id);
  delete CB.pend[id]; var a = p.a, msg = '';
  try {
    if (p.kind === 'in') { var s = myStaff(), d = today(); if (attOpen(s.id)) msg = '이미 출근 기록이 있습니다.'; else { put('att', { id: 'at' + d.replace(/-/g, '').slice(2) + s.id.slice(1), staff: s.id, date: d, ln: s.ln || '', in: isoNow(), via: 'chat' }); msg = '출근을 기록했습니다 (' + nowHM() + ').'; } }
    else if (p.kind === 'out') { var o = byId('att', a.id); if (!o || o.out) msg = '이미 퇴근했거나 기록이 없습니다.'; else { o.out = isoNow(); put('att', o); msg = '퇴근을 기록했습니다 (' + nowHM() + ').'; } }
    else if (p.kind === 'prod') {
      var w = byId('wo', a.w), st = w.steps.find(function (x) { return x.id === a.s; }), me = (a.st && staffOf(a.st)) || myStaff();
      if (lineClosed(today(), st.ln) && !roleIn('adm')) throw new Error('오늘 이 작업반은 마감되어 입력할 수 없습니다');
      var pr = { id: uid('pr'), ok: false, date: today(), wo: w.id, step: st.id, stepName: st.name, ln: st.ln, staff: me ? me.id : '', eq: '', hrs: a.hrs, good: a.good, bad: a.bad, badType: a.bad ? ((S.cfg.badTypes || []).indexOf('기타') >= 0 ? '기타' : (S.cfg.badTypes || ['기타'])[0]) : '', badAct: a.bad ? '반장 확인' : '', delay: 0, delayWhy: '', memo: '젬마봇 입력', lot: w.lot };
      put('prod', pr); chg('prod', pr.id, '작업일보 (젬마봇) ' + w.no + ' ' + st.name + ' 양품 ' + a.good, '젬마봇'); msg = '작업일보를 넣었습니다.' + cbLink('prod', '작업일보');
    } else if (p.kind === 'eqfail') {
      var f = put('eqfail', { id: uid('ef'), no: eqNextNo(), eq: a.e, at: nowIso(), stop: a.stop, symptom: a.sym, by: ME.id, staff: ME.staff || '', status: 'open', via: 'chat' });
      chg('eqfail', f.id, '고장 신고 (젬마봇) ' + f.no, '젬마봇'); msg = '고장 신고를 올렸습니다 (' + f.no + ').' + (cbCan('equip') ? cbLink('equip', '설비관리') : '');
    } else if (p.kind === 'ncr') {
      var n = { id: uid('nc'), no: qcNext('NCR', 'ncr', today()), status: 'open', date: today(), src: '공정', wo: a.w, code: a.code, lot: a.w ? (byId('wo', a.w) || {}).lot : '', qty: a.qty, type: '', desc: a.desc, finder: ME.staff || '' };
      put('ncr', n); chg('ncr', n.id, '부적합 등록 (젬마봇) ' + n.no, '젬마봇'); msg = '부적합 보고를 올렸습니다 (' + n.no + ').' + (cbCan('qc') ? cbLink('qc/ncr/' + n.id, '부적합') : '');
    }
  } catch (e) { msg = '처리하지 못했습니다: ' + esc(e.message || e); }
  CB.log.push(['b', msg]); cbDraw(); try { save(); } catch (e) { }
};

var cbAnswer10 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbAct10(q); } catch (e) { r = null; }
  if (!r) return cbAnswer10(q0);
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  return r;
};
