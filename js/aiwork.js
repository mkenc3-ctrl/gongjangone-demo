// 팩토리ONE © 2026 이상호 — 일 맡기기 (chat42.js 다음에 읽음)
// 여러 단계 일을 말로 시키면: 말을 나눔 → 자료 조사 → 문서 작성 → 실행안 준비 → 사람이 확인하면 실행(기록·되돌리기).
// AI 서버 없이 자체 엔진만으로 돌아감. 사내 AI가 이어져 있으면 같은 도구로 문서를 다듬고 못 한 것을 이어서 함(실행은 똑같이 사람 확인 뒤).
'use strict';
var AW = { sel: {}, busy: {}, in: 0 };
function awD(d) { return d ? (+d.slice(5, 7)) + '/' + (+d.slice(8, 10)) + '(' + cbDow31(d) + ')' : '날짜 없음'; }
function awLines(a, n) { n = n || 15; return a.slice(0, n).map(function (x) { return '- ' + x; }).join('\n') + (a.length > n ? '\n- 외 ' + (a.length - n) + '건' : ''); }
function awItem(code) { code = String(code || '').trim().toUpperCase(); return L('item').find(function (i) { return String(i.code).toUpperCase() === code; }); }
function awWo(no) { no = String(no || '').trim().toUpperCase(); return L('wo').find(function (w) { return String(w.no).toUpperCase() === no; }); }
function awMgr() { return roleIn('adm ceo fm'); }
function awDate(s) { s = String(s || ''); var m = s.match(/(20[0-9]{2})-([0-9]{2})-([0-9]{2})/); return m ? m[0] : cbDate1(s) || ''; }
function awCut(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

/* ---------- 실행할 수 있는 일: from(사람 말 값) → prep(확인 글) → run(실행, 되돌리기 값) ---------- */
var AW_ACT = {
  purchase_order: { nm: '발주서 초안', can: function () { return cbCan('buy'); }, d: '발주서 초안. data={lines:[{item:"품목코드",qty:수량}],due:"YYYY-MM-DD"}. 거래처는 품목에 정해진 곳',
    from: function (d) { var ls = (d.lines || [{ item: d.item, qty: d.qty }]).map(function (l) { var i = awItem(l.item); if (!i) throw new Error('없는 품목 ' + l.item); if (!(+l.qty > 0)) throw new Error('수량 없음'); return { i: i.id, q: +l.qty }; }); var v = {}; ls.forEach(function (l) { v[(byId('item', l.i) || {}).vendor || ''] = 1; }); if (Object.keys(v).length > 1) throw new Error('거래처가 다른 품목은 발주서를 나눠 주세요'); return { v: Object.keys(v)[0], ls: ls, due: awDate(d.due) || addDays(today(), 5) }; },
    prep: function (a) { var s = 0; return { t: (a.v ? custName(a.v) : '거래처 안 정함') + ' 발주서 초안 ' + a.ls.length + '품목', l: a.ls.map(function (l) { var i = byId('item', l.i) || {}; s += l.q * (+i.price || 0); return i.code + ' ' + i.name + ' ' + (i.spec || '') + ' ' + num(l.q) + (i.unit || '') + (awMgr() && i.price ? ' · ' + num(l.q * i.price) + '원' : ''); }).concat(['납기 ' + a.due + (s ? ' · 합계 ' + num(s) + '원 (부가세 별도)' : ''), '보내는 것은 발주서 화면에서 사람이 합니다']) }; },
    run: function (a) { var p = put('po', { id: uid('po'), no: poNextNo(), vendor: a.v, date: today(), due: a.due, lines: a.ls.map(function (l) { return { item: l.i, qty: l.q, price: (byId('item', l.i) || {}).price || 0, recv: 0 }; }), status: 'draft', memo: '맡긴 일에서 만듦' }); chg('po', p.id, '발주서 초안 ' + p.no, '맡긴 일'); return { m: '발주서 초안 ' + p.no, r: 'buy/po/' + p.id, u: [['po', p.id]] }; } },
  work_order: { nm: '작업지시', can: function () { return awMgr() && cbCan('work'); }, d: '새 작업지시(대기). data={code:"품번",qty:수량,due:"YYYY-MM-DD",cust:"고객 이름(선택)"}. BOM이 있는 품번만',
    from: function (d) { var i = awItem(d.code); if (!i || !bomOf(i.code)) throw new Error('BOM이 있는 품번이 아님: ' + d.code); if (!(+d.qty > 0)) throw new Error('수량 없음'); var due = awDate(d.due); if (!due || due < today()) throw new Error('납기가 없거나 지난 날짜'); var c = d.cust ? L('cust').find(function (x) { return x.kind === '매출' && x.name.indexOf(d.cust) >= 0; }) : null;
      var so = null, li = -1; L('sorder').slice().reverse().some(function (o) { if (o.status === 'cancel' || o.del || (c && o.cust !== c.id)) return false; var k = o.lines.findIndex(function (l) { return (l.item === i.id || l.code === i.code) && !(l.wo || []).length; }); if (k >= 0) { so = o; li = k; return true; } return false; });
      return { code: i.code, q: Math.round(+d.qty), due: due, cust: c ? c.id : so ? so.cust : '', so: so ? so.id : '', li: li, sono: so ? so.no : '', sec: so && so.sec }; },
    prep: function (a) { var i = awItem(a.code), b = bomOf(a.code), h = b.steps.reduce(function (s, x) { return s + (x.ln === 'OUT' ? 0 : +stepPlanHrs(x, a.q) || 0); }, 0), w = []; return { t: a.code + ' ' + i.name + ' ' + num(a.q) + '개 작업지시', l: ['납기 ' + a.due + (a.cust ? ' · ' + custName(a.cust) : '') + (a.sono ? ' · 수주 ' + a.sono : ''), '공정 ' + b.steps.length + '개 (BOM 순서) · 계획 ' + num(Math.round(h)) + '시간', '상태는 「대기」로 만듭니다'], w: w }; },
    run: function (a) {
      var i = awItem(a.code), b = bomOf(a.code), so = a.so ? byId('sorder', a.so) : null, sl = so && so.lines[a.li]; if (sl && (sl.wo || []).length) throw new Error('이미 작업지시가 있는 수주입니다');
      var tk = Object.keys(S.cfg.stepTpl || {}), w = { id: uid('wo'), no: woNextNo(), status: 'wait', code: i.code, item: i.id, name: i.name, cust: a.cust || '', kind: b.steps.some(function (s) { return /5축/.test(s.name); }) ? tk[0] : b.steps.some(function (s) { return /선반/.test(s.name); }) ? tk[1] || tk[0] : tk[0], qty: a.q, unit: i.unit || '개', start: today(), due: a.due, sec: a.sec || i.sec || '일반', mat: i.spec || '', matLot: '', note: '맡긴 일에서 만듦', steps: b.steps.map(function (s, n) { return { id: 'st' + (n + 1), name: s.name, ln: s.ln, plan: s.ln === 'OUT' ? 0 : stepPlanHrs(s, a.q), done: false, doneAt: '', vendor: s.vendor || '' }; }) };
      w.lot = 'LT' + today().replace(/-/g, '').slice(2) + '-' + (L('wo').length + 1); w.ln = (woCur(w) || {}).ln || ''; if (sl) { w.so = so.id; w.soLine = a.li; } put('wo', w); chg('wo', w.id, '작업지시 만듦 ' + w.no, '맡긴 일');
      if (sl) { sl.wo = (sl.wo || []).concat([w.id]); if (!sl.item) sl.item = i.id; put('sorder', so); chg('sorder', so.id, '작업지시 연결 ' + w.no, '맡긴 일'); }
      return { m: '작업지시 ' + w.no, r: 'work/' + w.id, u: [['wo', w.id]], so: sl ? [so.id, a.li, w.id] : null }; } },
  change_due: { nm: '납기 변경', can: function () { return awMgr() && cbCan('work'); }, d: '작업지시 납기 변경. data={wo:"W26-204",due:"YYYY-MM-DD",why:"이유"}',
    from: function (d) { var w = awWo(d.wo); if (!w) throw new Error('없는 작업지시 ' + d.wo); if (w.status === 'done') throw new Error('끝난 작업지시'); var u = awDate(d.due); if (!u) throw new Error('날짜 없음'); return { w: w.id, due: u, why: awCut(d.why, 80) }; },
    prep: function (a) { var w = byId('wo', a.w), f = woForecast(w); return { t: w.no + ' 납기 ' + w.due + ' → ' + a.due, l: [w.name + ' · ' + custName(w.cust), '예상 완료 ' + f.end + (f.end > a.due ? ' — 새 납기에도 늦을 것으로 봄' : '')], w: ['고객과 정한 납기라면 먼저 고객 확인이 필요합니다'].concat(a.due < today() ? ['지난 날짜입니다'] : []) }; },
    run: function (a) { var w = byId('wo', a.w), o = { due: w.due }; w.due = a.due; chg('wo', w.id, '납기 ' + o.due + ' → ' + a.due, a.why || '맡긴 일'); put('wo', w); return { m: w.no + ' 납기 ' + a.due, r: 'work/' + w.id, b: [['wo', w.id, o]] }; } },
  hold_work: { nm: '작업 보류·재개', can: function () { return awMgr() && cbCan('work'); }, d: '작업지시 보류 또는 재개. data={wo:"W26-204",status:"보류" 또는 "진행"}',
    from: function (d) { var w = awWo(d.wo); if (!w || w.status === 'done') throw new Error('진행 중인 작업지시가 아님 ' + d.wo); var st = /보류|hold/.test(d.status) ? 'hold' : 'run'; if (w.status === st) throw new Error(w.no + '은 이미 ' + (st === 'hold' ? '보류 중' : '진행 중')); return { w: w.id, st: st }; },
    prep: function (a) { var w = byId('wo', a.w); return { t: w.no + ' ' + (a.st === 'hold' ? '보류' : '다시 진행'), l: [w.name + ' · 납기 ' + w.due + ' · ' + woPct(w) + '%'] }; },
    run: function (a) { var w = byId('wo', a.w), o = { status: w.status }; w.status = a.st; chg('wo', w.id, '상태 → ' + (a.st === 'hold' ? '보류' : '진행'), '맡긴 일'); put('wo', w); return { m: w.no + (a.st === 'hold' ? ' 보류' : ' 진행'), r: 'work/' + w.id, b: [['wo', w.id, o]] }; } },
  instruct: { nm: '작업반 지시', can: function () { return roleIn('adm ceo fm lead'); }, d: '작업반에 지시(읽음·완료 확인됨). data={team:"작업반 이름 또는 전체",title:"제목",body:"내용",due:"YYYY-MM-DD"}',
    from: function (d) { var ls = lines().filter(function (l) { return /전체|모든/.test(d.team || '') || String(d.team || '').indexOf(l.name) >= 0 || (d.team && l.name.indexOf(d.team) >= 0); }).map(function (l) { return l.id; }); if (ME.role === 'lead') ls = ls.filter(function (l) { return (ME.lines || []).indexOf(l) >= 0; }); if (!ls.length) throw new Error('작업반을 찾지 못함 ' + (d.team || '')); if (!d.body) throw new Error('내용 없음'); return { ls: ls, t: awCut(d.title || d.body, 40), b: String(d.body).slice(0, 1500), due: awDate(d.due) || addDays(today(), 1) }; },
    prep: function (a) { return { t: a.ls.map(lineName).join('·') + ' 지시: ' + a.t, l: a.b.split('\n').slice(0, 8).concat(['기한 ' + a.due + ' · 읽음과 완료를 확인할 수 있습니다']) }; },
    run: function (a) { var n = put('notice', { id: uid('n'), by: ME.id, kind: 'order', level: 'normal', title: a.t, body: a.b, to: { lines: a.ls }, due: a.due, until: '', tr: {} }); chg('notice', n.id, '지시 내림', '맡긴 일'); return { m: '지시 「' + a.t + '」', r: 'notice/' + n.id, u: [['notice', n.id]] }; } },
  notice: { nm: '공지', can: function () { return awMgr(); }, d: '전체 공지. data={title:"제목",body:"내용"}',
    from: function (d) { if (!d.body && !d.title) throw new Error('내용 없음'); return { t: awCut(d.title || d.body, 40), b: String(d.body || d.title).slice(0, 1500) }; },
    prep: function (a) { return { t: '전체 공지: ' + a.t, l: a.b.split('\n').slice(0, 8) }; },
    run: function (a) { var n = put('notice', { id: uid('n'), by: ME.id, kind: 'notice', level: 'normal', title: a.t, body: a.b, to: { all: true }, due: '', until: '', tr: {} }); chg('notice', n.id, '공지 올림', '맡긴 일'); return { m: '공지 「' + a.t + '」', r: 'notice/' + n.id, u: [['notice', n.id]] }; } },
  ncr_fill: { nm: '부적합 원인·대책', can: function () { return cbCan('qc'); }, d: '부적합 보고서의 빈 원인·시정조치·재발 방지 칸 채우기(초안). data={ncr:"NCR-2612-004",cause:"",action:"",prevent:""}',
    from: function (d) { var n = L('ncr').find(function (x) { return String(x.no).toUpperCase() === String(d.ncr || '').toUpperCase(); }); if (!n) throw new Error('없는 부적합 번호 ' + d.ncr); if (n.status === 'closed') throw new Error('이미 끝난 부적합'); if (!d.cause && !d.action && !d.prevent) throw new Error('내용 없음'); return { n: n.id, cause: awCut(d.cause, 300), action: awCut(d.action, 300), prevent: awCut(d.prevent, 300) }; },
    prep: function (a) { var n = byId('ncr', a.n); return { t: n.no + ' 원인·대책 초안 넣기', l: [(n.code || '') + ' · ' + (n.type || '') + ' ' + (n.qty || 0) + '개 · ' + (n.step || ''), '원인: ' + (n.cause || a.cause || '-'), '시정조치: ' + (n.action || a.action || '-'), '재발 방지: ' + (n.prevent || a.prevent || '-')], w: ['이미 적힌 칸은 바꾸지 않습니다. 「확인 필요」 표시는 현장 확인 뒤 지우세요'] }; },
    run: function (a) { var n = byId('ncr', a.n), o = { cause: n.cause, action: n.action, prevent: n.prevent }; ['cause', 'action', 'prevent'].forEach(function (k) { if (!n[k] && a[k]) n[k] = a[k].indexOf('[확인 필요]') === 0 ? a[k] : '[확인 필요] ' + a[k]; }); put('ncr', n); chg('ncr', n.id, '원인·대책 초안', '맡긴 일'); return { m: n.no + ' 초안', r: 'qc/ncr/' + n.id, b: [['ncr', n.id, o]] }; } },
  tbm: { nm: 'TBM 준비', can: function () { return cbCan('safety') && roleIn('adm ceo fm lead'); }, d: '작업 전 안전 모임 주제 준비. data={team:"작업반 이름 또는 전체",date:"YYYY-MM-DD",topics:["주제"]}',
    from: function (d) { var b = AW_ACT.instruct.from({ team: d.team || '전체', body: '-' }); if (!(d.topics || []).length) throw new Error('주제 없음'); return { ls: b.ls, d: awDate(d.date) || today(), tp: d.topics.slice(0, 5).map(function (x) { return awCut(x, 120); }) }; },
    prep: function (a) { return { t: awD(a.d) + ' TBM 주제 — ' + a.ls.map(lineName).join('·'), l: a.tp }; },
    run: function (a) { var u = []; a.ls.forEach(function (l) { if (tbmOf(a.d, l)) return; var x = put('tbm', { id: 'tbm' + a.d.replace(/-/g, '') + l, date: a.d, ln: l, leader: '', topics: a.tp.slice(), memo: '', ack: [] }); u.push(['tbm', x.id]); }); if (!u.length) throw new Error('이미 TBM이 적혀 있습니다'); chg('tbm', a.d, 'TBM 주제 준비', '맡긴 일'); return { m: 'TBM ' + u.length + '개 반', r: 'safety', u: u }; } },
  approval: { nm: '결재 올리기', can: function () { return cbCan('appr') && ME.role !== 'wk'; }, d: '일반 기안을 결재로 올림. data={title:"제목",body:"본문"}. 본문에 "문서"라고만 쓰면 이번에 쓴 문서를 넣음',
    from: function (d) { if (!d.title) throw new Error('제목 없음'); return { t: awCut(d.title, 60), b: String(d.body || '문서').slice(0, 6000) }; },
    prep: function (a) { var ln = apLine('일반 기안', 0, ME); return { t: '일반 기안 「' + a.t + '」 결재 올리기', l: ['결재선: ' + (ln.length ? ln.map(function (x) { return (byId('_user', x.u) || {}).name; }).join(' → ') : '없음 (올리면 바로 승인)'), a.b === '문서' ? '본문: 아래 문서' : awCut(a.b, 120)] }; },
    run: function (a, j) { var x = { id: uid('ap'), no: apNo(), kind: '일반 기안', by: ME.id, at: nowIso(), status: 'wait', title: a.t, body: a.b === '문서' ? j.doc : a.b }; x.line = apLine('일반 기안', 0, ME); if (!x.line.length) { x.status = 'ok'; x.doneAt = nowIso(); } put('appr', x); chg('appr', x.id, '결재 올림 ' + x.no + ' ' + x.title, '맡긴 일'); return { m: '결재 ' + x.no, r: 'appr/d/' + x.id, u: [['appr', x.id]] }; } },
  command: { nm: '기록 입력', can: function () { return true; }, d: '그 밖의 기록. data={text:"한 문장"}. 예: 「(직원 이름) 12월 20일 연차 신청」, 「W26-209 5축 정삭 완료」, 「W26-209 MCT 황삭 양품 10 불량 1 5시간」, 「5축 MCT 2호기 고장 이상 소음」, 「RM-0001 10장 출고」',
    from: function (d) { var t = String(d.text || '').slice(0, 200), p = awPend(t); if (!p) throw new Error('처리할 수 있는 말이 아니거나 내용이 모자람'); delete CB.pend[p.id]; return { t: t }; },
    prep: function (a) { var p = awPend(a.t); if (!p) throw new Error('지금은 처리할 수 없음'); delete CB.pend[p.id]; var l = p.h.split('\n').filter(function (x) { return x && !/^(이대로 하기|취소)/.test(x); }); return { t: awCut(a.t, 60), l: l.slice(0, 7) }; },
    run: function (a) { var p = awPend(a.t); if (!p) throw new Error('지금은 처리할 수 없음 (이미 했거나 상태가 바뀜)'); var n = CB.log.length; cbDo(p.id); var m = CB.log.splice(n).map(function (x) { return cbPlain39(x[1]); }).join(' '); if (/못했습니다|않았습니다/.test(m)) throw new Error(m); return { m: awCut(m.replace(/\s*\S*\s?화면으로/g, ''), 120) }; } }
};
function awPend(t) { var i0 = AW.in, r; AW.in = 1; try { r = cbQuiet39(t, true); } catch (e) { r = null; } AW.in = i0; var m = r && String(r.h).match(/cbDo\('([^']+)'\)/); return m ? { id: m[1], h: cbPlain39(r.h.replace(/<button[\s\S]*?<\/button>/g, '')) } : null; }
function awMake(k, d, raw) { var A = AW_ACT[k]; if (!A) throw new Error('없는 일 종류 ' + k); if (!A.can()) throw new Error('권한이 없는 일: ' + A.nm); var a = raw ? d : A.from(d || {}), p = A.prep(a); return { k: k, a: a, t: p.t, l: p.l || [], w: p.w || [], st: '' }; }

/* ---------- 말 나누기 ---------- */
var AWV = /(줘|주세요|해라|하고|해$|할\s*것|써|쓰|만들|작성|찾|뽑|정리|알려|알리|지시|발주|신청|공지|올려|올리|확인|바꿔|변경|미뤄|미루|당겨|잡아|계산|요약|비교|준비|등록|입력|보류|재개|보내|세워|세우|내려|골라|주문|시켜)/;
function awSplit(s) {
  var M = '\n';
  s = String(s || '').replace(/\r/g, '').replace(/^\s*([0-9]{1,2}[.)]|[-·•*])\s+/gm, '').replace(/(그리고|그\s*다음에?|그런\s*다음|이어서|마지막으로|끝으로)\s+/g, M)
    .replace(/(하|쓰|만들|보내|올리|알리|찾|뽑|잡|세우|넣|적|바꾸|내리|고르|나누|놓|모으|미루|주)고\s+(나서\s+)?(?!있|싶)/g, '$1' + M)
    .replace(/(찾아|골라|모아|뽑아|정리해|확인해|만들어|적어|계산해|조사해|작성해|써)서\s+/g, '$1' + M).replace(/(한|쓴|만든|찾은|뽑은|보낸|정리한)\s+(뒤에?|다음에?|후에?)\s+/g, '$1' + M).replace(/[.;!]\s+/g, M);
  var out = []; s.split('\n').forEach(function (p) {
    var q = p.split(/,\s+/), buf = ''; q.forEach(function (x, i) { x = x.trim(); if (!x) return; buf = buf ? buf + ', ' + x : x; if (AWV.test(x) && i < q.length - 1) { out.push(buf); buf = ''; } }); if (buf) out.push(buf);
  });
  return out.map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; }).slice(0, 12);
}

/* ---------- 문서 만들기 부품 ---------- */
function awFact(q) { var i0 = AW.in, s; AW.in = 1; try { s = cbToolRun('ask_factory', { question: q }); } catch (e) { s = ''; } AW.in = i0; if (!s || /^(자료 없음|일을 시키는|급여·개인정보)/.test(s) || /화면들에서 할 수|기록에서 「|권한이 있는 사람만|딱 맞는 답/.test(s)) return ''; return s.replace(/\n?이 답이 틀렸어요/g, '').replace(/「[^」]*」\(으\)로 알아들었습니다\.\n?/g, '').split('\n').filter(function (x) { return x && !/화면으로$/.test(x); }).join('\n').trim(); }
function awWorkdays(a, b) { var n = 0, d = a; while (d < b && n < 400) { d = addDays(d, 1); if (!isHol(d)) n++; } return n; }
function awLateRow(x) { var w = x.w, c = woCur(w) || {}; return w.no + ' ' + w.name + ' — ' + custName(w.cust) + ' · 납기 ' + awD(w.due) + ' → 예상 ' + awD(x.f.end) + ' (' + x.f.late + '일 늦음) · 지금 「' + (c.name || '-') + '」 · 남은 ' + num(x.f.left) + '시간'; }
function awPlanB(x) {   // 만회 방안: 납기를 맞추려면 하루 몇 시간이 필요한가
  var w = x.w, out = (w.steps || []).filter(function (s) { return !s.done && s.ln === 'OUT'; }), od = out.length * (+costCfg().outDays || 5), days = awWorkdays(today(), w.due) - Math.round(od * 5 / 7), r = x.f.rate || 1;
  if (w.due < today()) return w.no + ': 이미 납기가 지남 — 된 수량부터 나눠 납품하고 새 날짜를 고객과 정하기';
  if (days <= 0) return w.no + ': 외주 기간(' + od + '일)만으로도 납기를 넘김 — 외주 급행·나눠 보내기를 묻고, 안 되면 납기 협의';
  var need = x.f.left / days, k = need / r, s = w.no + ': 납기까지 일할 날 ' + days + '일, 하루 ' + cbR40(need) + '시간 필요 (지금 하루 ' + cbR40(r) + '시간) — ';
  return s + (k <= 1.25 ? '잔업이나 점심 교대로 맞출 수 있는 정도' : k <= 2 ? '설비 한 대를 더 붙이거나 야간 한 조가 필요' : '지금 인원·설비로는 어려움, 나눠 납품하거나 납기 협의') + (out.length ? ' · 외주 ' + out.map(function (o) { return o.name; }).join(', ') + ' 날짜를 지금 잡기' : '');
}
function awLetter(cust, xs) {
  var c = byId('cust', cust) || {}, nm = String(c.name || '고객사').replace(/\s*\(.*?\)\s*/g, '');
  return '[' + nm + '] 납기 안내 (초안 — 보내기 전에 날짜를 확인하세요)\n\n' + nm + ' ' + (c.person ? c.person.replace(/^담당\s*/, '') + '님' : '담당자님') + ', 안녕하십니까. ' + (S.co.name || '') + '입니다.\n아래 품목의 납기가 늦어질 것으로 보여 미리 알려 드립니다.\n' + xs.map(function (x) { return '- ' + x.w.code + (x.w.sec && x.w.sec !== '일반' ? '' : ' ' + x.w.name) + ' ' + num(x.w.qty) + '개: 약속 ' + x.w.due + ' → 예상 ' + x.f.end; }).join('\n') + '\n먼저 끝나는 수량부터 나눠 보내 드리는 방법도 준비하겠습니다. 급한 수량과 날짜를 알려 주시면 그것부터 맞추겠습니다.\n불편을 드려 죄송합니다.';
}
function awReorder() {   // 부족 품목 → 안전재고의 2배까지 채우는 수량 (오는 중인 것 뺌)
  var m = stockMap(); return stockLow().map(function (i) { var h = m[i.id] || 0, o = onOrder(i.id); return { i: i, h: h, o: o, q: Math.ceil(i.safe * 2 - h - o) }; });
}
var AW_CAUSE = { '치수': ['공구 마모 또는 보정값 실수, 소재 고정 흔들림 — 공구 사용 시간·보정 기록·첫 제품 측정값을 확인', '같은 로트 전수 측정, 공구 교체·보정값 다시 넣기', '공구 교체 시간 기준 정하기, 첫·중간·끝 제품 측정 기록'], '거칠기': ['공구 날 마모, 떨림, 절삭유 부족 — 날 상태와 공구 물린 길이를 확인', '날 교체 뒤 다시 정삭, 표면 전수 확인', '정삭 공구 교체 주기 정하기, 작업표준서 조건 지키기'], '형상': ['기준면 맞춤 또는 고정 위치 어긋남, 얇은 벽 변형 — 지그 기준면과 조임 힘을 확인', '지그 점검 뒤 3차원 측정으로 전수 확인', '지그에 맞춤 핀·위치 표시, 조임 순서를 작업표준서에 적기'], '버': ['사상 빠뜨림, 옮길 때 부딪힘 — 작업 순서와 포장 상태를 확인', '전수 육안 확인 뒤 다시 사상', '모서리 확인 사진 게시, 칸막이 상자 쓰기'], '나사': ['밑구멍 지름·탭 마모·깊이 부족 — 게이지로 확인', '나사 게이지 전수 확인, 못 쓰는 것은 고객 승인 뒤 인서트 보수', '탭 교체 개수 정하기, 나사 게이지 확인 칸 넣기'], '재료': ['소재 결함 또는 다른 소재 섞임 — 밀시트·히트 번호를 확인', '같은 로트 사용 멈춤, 공급처에 알리고 반품·재입고', '수입 검사 항목 늘리기, 소재에 로트 표시'] };
function awNcrDraft(n) {
  var pa = L('ncr').filter(function (x) { return x.id !== n.id && x.type === n.type && x.cause && x.cause.indexOf('[확인 필요]') < 0; }).sort(function (a, b) { return (b.step === n.step ? 1 : 0) - (a.step === n.step ? 1 : 0) || (a.date < b.date ? 1 : -1); })[0];
  var k = Object.keys(AW_CAUSE).find(function (x) { return String(n.type || '').indexOf(x) >= 0; }), g = AW_CAUSE[k] || ['작업 순서·소재·공구·사람·측정 다섯 가지를 차례로 확인', '같은 로트 전수 확인', '확인한 원인을 작업표준서에 적기'];
  return { cause: pa ? pa.cause : g[0], action: pa && pa.action ? pa.action : g[1], prevent: pa && pa.prevent ? pa.prevent : g[2], src: pa ? '비슷한 부적합 ' + pa.no + '의 기록' : '불량 유형별 확인 목록' };
}
function awSay(c) {   // 시키는 말에서 전할 내용만
  var m = c.match(/[「"“']([^」"”']{2,})[」"”']/); if (m) return m[1];
  var s = c.replace(/(전\s*직원|전체|모든\s*반|각\s*반|모두)\s*(한테|에게)?/g, ' ').replace(/[^\s,]*(반장|작업반)(님)?(들)?\s*(한테|에게|께)?/g, ' '); lines().forEach(function (l) { s = s.split(l.name).join(' '); });
  s = s.replace(/(공지|지시)\s*(로|를|을|사항)?\s*[:：]?\s*(으로)?\s*(올려|올리|내려|내리|해|하|써|쓰|남겨|띄워)?\s*(줘|주세요|라|기)?/g, ' ').replace(/(라고|다고|하라고)\s*(알려|알리|전해|말해|해)?\s*(줘|주세요)?\s*$/g, '').replace(/(알려|알리|전해|전달해)\s*(줘|주세요|기)?\s*$/g, '').replace(/^\s*(반|에|한테|에게|이거|그거|그것|이걸|그걸|내용|결과|이\s*내용|그\s*내용)(을|를|도|은|는)?\s*/g, '').replace(/\s+/g, ' ').trim();
  return s.length >= 4 ? s : '';
}
var AW_REP = [[/아침|오늘\s*보고|일일/, '아침 보고', ['어제 생산', '늦을 것 같은 작업', '재고 부족', '수리 안 끝난 고장', '오늘 휴가자', '결재 대기']], [/품질|불량/, '품질 보고', ['{p} 불량률', '{p} 품번별 불량률', '불량 왜 생겼어', '부적합 몇 건']], [/안전/, '안전 보고', ['무재해 며칠째', '안전교육 안 받은 사람', '위험성평가 안 끝난 거']], [/영업|매출|수주/, '영업 보고', ['{p} 매출', '지난달보다 매출 늘었어?', '출하 안 된 거', '늦을 것 같은 작업']], [/설비|정비/, '설비 보고', ['수리 안 끝난 고장', '올해 수리비', '고장 제일 많은 설비', '지금 놀고 있는 기계']], [/자재|재고|구매/, '자재 보고', ['재고 부족', '소재 언제 들어와', '거래처별 발주 금액', '안 쓰는 재고']], [/./, '종합 보고', ['{p} 생산', '{p} 불량률', '늦을 것 같은 작업', '{p} 매출', '재고 부족', '수리 안 끝난 고장', '무재해 며칠째']]];

/* ---------- 한 단계 처리 ---------- */
function awStep(c, C) {
  var sec = function (t, x) { C.doc.push([t, x]); C.last = [t, x]; }, act = function (k, d, raw) { try { C.acts.push(awMake(k, d, raw)); return true; } catch (e) { C.miss.push(c + ' — ' + (e.message || e)); return false; } };
  var wos = cbWoIn(c), wo = wos[0], m, dt = cbDate1(c), hit = false, t = today();
  if (CB_PRIV39.test(c) && !/결재|기안/.test(c)) { C.miss.push(c + ' — 급여·개인정보는 해당 화면에서 직접 처리하세요'); return true; }
  // 바꾸는 일 (번호가 있는 것)
  if (wo && /납기/.test(c) && /바꿔|변경|미뤄|미루|늦춰|연기|당겨|옮겨|로\s*해/.test(c)) { m = c.match(/([0-9]+)\s*(일|주)\s*(더\s*)?(미뤄|미루|늦춰|연기|뒤로|당겨|앞)/); wos.forEach(function (w) { var d = m ? addDays(w.due, (/당겨|앞/.test(m[4]) ? -1 : 1) * m[1] * (m[2] === '주' ? 7 : 1)) : dt; if (!d) C.miss.push(c + ' — 새 날짜를 넣어 주세요'); else act('change_due', { wo: w.no, due: d, why: '맡긴 일: ' + awCut(c, 50) }); }); return true; }
  if (wo && /보류|중지\s*(해|시)|재개|다시\s*시작/.test(c) && !/왜|이유|언제/.test(c)) { wos.forEach(function (w) { act('hold_work', { wo: w.no, status: /보류|중지/.test(c) ? '보류' : '진행' }); }); return true; }
  // 작업지시 만들기
  if (/작업\s*지시서?/.test(c) && /만들|등록|발행|끊|내려|잡아/.test(c) && !wo) {
    var its = L('item').filter(function (i) { return i.kind === '제품' && c.toUpperCase().indexOf(String(i.code).toUpperCase()) >= 0; }); if (!its.length) { var nn = cbItem23(cbName38(c)); if (nn && nn.kind === '제품') its = [nn]; }
    if (its.length) { its.forEach(function (i) { var p = c.toUpperCase().indexOf(i.code.toUpperCase()), r = p >= 0 ? c.slice(p + i.code.length) : c, q = (r.match(/([0-9][0-9,]*)\s*(개|EA|대)/i) || [])[1]; act('work_order', { code: i.code, qty: q ? +q.replace(/,/g, '') : 0, due: dt || addDays(t, 30), cust: (cbCust23(c) || {}).name }); if (!dt && q) C.note.push(i.code + ' 납기를 말하지 않아 30일 뒤로 넣었습니다'); }); return true; }
    var n0 = C.acts.length; L('sorder').forEach(function (so) { if (so.cancel || soState(so) === 'done') return; so.lines.forEach(function (l, i) { if ((l.wo || []).length || !bomOf(l.code) || l.qty - shippedQty(so.id, i) <= 0) return; act('work_order', { code: l.code, q: l.qty - shippedQty(so.id, i), due: l.due || addDays(t, 30), cust: so.cust, so: so.id, li: i, sono: so.no, sec: so.sec }, true); }); });
    if (C.acts.length === n0) sec('작업지시가 없는 수주', '모든 수주에 작업지시가 있습니다. 새로 만들 것이 없습니다.'); return true;
  }
  // 늦는 작업
  var letter = /(고객|거래처|업체|발주처).{0,14}(안내|메일|편지|문자|공문|알려|알리|연락|문안|써|쓰)|안내문|(지연|연장|양해).{0,8}(메일|문안|공문|편지)/.test(c);
  if (/(늦|지연|밀린|밀리|납기\s*(못|어려|위험|넘|급한|촉박))/.test(c) && !wo && !/지각|결재|미수|입금|사람|직원|출근/.test(c)) {
    if (!cbCan('work')) { C.miss.push(c + ' — 작업지시 화면 권한이 없습니다'); return true; } C.late = cbLate38();
    if (!letter || !C.seenLate) { sec('납기가 늦을 것으로 보이는 작업 ' + C.late.length + '건', C.late.length ? awLines(C.late.map(awLateRow)) : '지금 계획과 최근 작업 속도로 보면 늦을 작업이 없습니다.'); C.sum.push('늦을 것으로 보이는 작업 ' + C.late.length + '건'); C.seenLate = true; }
    hit = true;
  }
  if (/대책|방안|만회|해결|맞추려면|어떻게\s*해야/.test(c) && C.late && !/불량|부적합/.test(c)) { if (C.late.length) sec('만회 방안', awLines(C.late.map(awPlanB)) + '\n(계획 시간과 최근 2주 작업 속도로 셈한 참고값입니다. 설비·인원 배치는 공장장·반장이 정합니다.)'); hit = true; }
  if (letter) { var ws = wos.length ? wos.map(function (w) { return { w: w, f: woForecast(w) }; }) : (C.late || (C.late = cbLate38())), cc = cbCust23(c), by = {}; ws.forEach(function (x) { if (cc && x.w.cust !== cc.id) return; (by[x.w.cust] = by[x.w.cust] || []).push(x); }); var ks = Object.keys(by); if (!ks.length) sec('고객 안내문', '안내할 늦는 작업이 없습니다.'); ks.forEach(function (k) { sec('고객 안내문 — ' + custName(k), awLetter(k, by[k])); }); if (ks.length) C.sum.push('고객 안내문 ' + ks.length + '통'); return true; }
  // 부적합 원인·대책
  if (/(부적합|불량|NCR)/i.test(c) && /원인|대책|시정|재발|조치/.test(c) && /(써|쓰|작성|초안|정리|세워|세우|만들|채워|준비)/.test(c)) {
    if (!cbCan('qc')) { C.miss.push(c + ' — 품질관리 화면 권한이 없습니다'); return true; } var no = (c.match(/NCR-?[0-9]{4}-?[0-9]{3}/i) || [])[0], ns = L('ncr').filter(function (n) { return no ? n.no.toUpperCase() === no.toUpperCase() : n.status !== 'closed' && (!n.cause || !n.action || !n.prevent); });
    if (!ns.length) sec('부적합 원인·대책', no ? no + ' 부적합을 찾지 못했습니다.' : '원인·대책이 빈 부적합이 없습니다.');
    ns.slice(0, 8).forEach(function (n) { var d = awNcrDraft(n); sec(n.no + ' 원인·대책 초안', '- 내용: ' + (n.code || '') + ' ' + (n.type || '') + ' ' + (n.qty || 0) + '개, ' + (n.step || n.src || '') + '\n- 원인(추정): ' + (n.cause || d.cause) + '\n- 시정조치: ' + (n.action || d.action) + '\n- 재발 방지: ' + (n.prevent || d.prevent) + '\n- 근거: ' + d.src + ' — 실제 원인은 현장에서 확인해야 합니다'); act('ncr_fill', { ncr: n.no, cause: d.cause, action: d.action, prevent: d.prevent }); }); if (ns.length) C.sum.push('부적합 원인·대책 초안 ' + ns.length + '건'); return true;
  }
  // 부족 재고·발주
  var its2 = L('item').filter(function (i) { return c.toUpperCase().indexOf(String(i.code).toUpperCase()) >= 0; }), buy = /발주|주문\s*(해|하|넣)|시켜|구매\s*(해|하)/.test(c);
  if (!its2.length && (/(부족|모자라|모자란|떨어진|안전\s*재고)/.test(c) || (buy && C.low && /그거|그것|그걸|모두|다\s|전부|^발주|필요한/.test(c + ' ')))) {
    if (!cbCan('stock')) { C.miss.push(c + ' — 재고 화면 권한이 없습니다'); return true; }
    if (!C.low) { C.low = awReorder(); sec('안전재고보다 적은 품목 ' + C.low.length + '가지', C.low.length ? awLines(C.low.map(function (x) { return x.i.code + ' ' + x.i.name + ' ' + (x.i.spec || '') + ' — 지금 ' + num(x.h) + (x.i.unit || '') + ' / 안전 ' + num(x.i.safe) + (x.o ? ' · 오는 중 ' + num(x.o) : ''); }), 20) : '부족한 품목이 없습니다.'); C.sum.push('부족한 품목 ' + C.low.length + '가지'); }
    if (buy) { var bv = {}; C.low.forEach(function (x) { if (x.q > 0) (bv[x.i.vendor || ''] = bv[x.i.vendor || ''] || []).push({ i: x.i.id, q: x.q }); }); Object.keys(bv).forEach(function (v) { act('purchase_order', { v: v, ls: bv[v], due: dt || addDays(t, 5) }, true); }); if (C.low.length) C.note.push('발주 수량은 안전재고의 2배까지 채우는 양으로 잡았습니다 (오는 중인 것은 뺌)'); }
    return true;
  }
  if (its2.length > 1 && buy) { var bv2 = {}; its2.forEach(function (i) { var r = c.slice(c.toUpperCase().indexOf(i.code.toUpperCase()) + i.code.length), q = +((r.match(/([0-9]+)\s*(개|장|본|EA|kg|통|박스)/i) || [])[1] || 0); if (!q) C.miss.push(i.code + ' 수량을 넣어 주세요'); else (bv2[i.vendor || ''] = bv2[i.vendor || ''] || []).push({ i: i.id, q: q }); }); Object.keys(bv2).forEach(function (v) { act('purchase_order', { v: v, ls: bv2[v], due: dt || addDays(t, 5) }, true); }); return true; }
  // TBM
  if (/TBM|안전\s*(모임|조회)/i.test(c) && /준비|만들|정해|써|주제|짜/.test(c)) { var tp = ((S.cfg.safety || {}).tbmTopics || []), bd = +t.slice(8), ac = L('acc').sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0], pk = tp.length ? [tp[bd % tp.length], tp[(bd + 3) % tp.length]] : []; if (ac) pk.unshift('최근 ' + (ac.kind || '사고') + ' 되짚기 — ' + awCut(ac.desc, 50)); act('tbm', { team: (lines().find(function (l) { return c.indexOf(l.name) >= 0; }) || {}).name || '전체', date: dt || t, topics: pk }); return true; }
  // 지시·공지
  if (/지시\s*(해|하|를|내려|로|사항|올려)|(반장|작업반)[^\s]*\s*(한테|에게|께)?.{0,20}(알려|알리|전해|전달|말해|지시)/.test(c) && !/작업\s*지시서?\s*(만들|목록|몇)/.test(c) && !wo) {
    if (/작업\s*지시/.test(c) && !/반장|반에|지시해/.test(c)) return false; var lz = lines().filter(function (l) { return c.indexOf(l.name) >= 0 || L('_user').some(function (u) { return u.role === 'lead' && (u.lines || []).indexOf(l.id) >= 0 && c.indexOf(u.name) >= 0; }); }), say = awSay(c);
    if (!say && C.late && C.late.length) { var bl = {}; C.late.forEach(function (x) { var ln = (woCur(x.w) || {}).ln; if (!ln || ln === 'OUT') return; if (lz.length && !lz.some(function (l) { return l.id === ln; })) return; (bl[ln] = bl[ln] || []).push(x); }); Object.keys(bl).forEach(function (ln) { act('instruct', { team: (lineOf(ln) || {}).name, title: '납기 급한 작업 먼저 (' + bl[ln].length + '건)', body: '아래 작업을 먼저 해 주세요. 어려운 점이 있으면 바로 알려 주세요.\n' + bl[ln].map(function (x) { return '- ' + x.w.no + ' 「' + woCur(x.w).name + '」 납기 ' + x.w.due + ' (' + x.f.late + '일 늦을 것으로 봄)'; }).join('\n'), due: dt }); }); if (!Object.keys(bl).length) C.miss.push(c + ' — 지금 사내 공정에 걸린 늦는 작업이 없습니다 (외주 중)'); return true; }
    var body = say || (C.last ? C.last[0] + '\n' + awCut(C.last[1], 900) : ''); if (!body) { C.miss.push(c + ' — 지시할 내용을 넣어 주세요'); return true; } act('instruct', { team: lz.length ? lz.map(function (l) { return l.name; }).join(' ') : '전체', title: say ? awCut(say, 40) : C.last[0], body: body, due: dt }); return true;
  }
  if (/공지/.test(c) && /올려|올리|해|하|띄워|써|쓰|알려/.test(c) && !/안\s*읽|읽은|목록|뭐|몇/.test(c)) { var s2 = awSay(c.replace(/^공지\s*[:：]\s*/, '공지 ')); if (!s2 && !C.last) C.miss.push(c + ' — 공지할 내용을 넣어 주세요'); else act('notice', { title: s2 ? awCut(s2, 40) : C.last[0], body: s2 || awCut(C.last[1], 900) }); return true; }
  // 결재·보고서
  if (/(기안|품의|결재)/.test(c) && /올려|올리|작성|써|쓰|만들/.test(c) && !/휴가|연차|반차/.test(c)) { C.appr = c; return true; }
  if (/(보고서?|보고문|회의\s*자료|브리핑|현황)/.test(c) && /써|쓰|작성|만들|정리|준비|뽑|해\s*줘|줘$/.test(c)) {
    var rp = AW_REP.find(function (x) { return x[0].test(c); }), p = /주간|이번\s*주/.test(c) ? '이번 주' : /지난\s*주/.test(c) ? '지난주' : /지난\s*달|저번\s*달|전월/.test(c) ? '지난달' : (c.match(/[0-9]{1,2}월(?!\s*[0-9])/) || [])[0] || '이번 달', k = 0; C.title = p + ' ' + rp[1];
    rp[2].forEach(function (q) { var x = awFact(q.replace('{p}', p)); if (x) { k++; sec(q.replace('{p} ', '').replace(/\?$/, ''), x); } }); if (!k) C.miss.push(c + ' — 볼 수 있는 자료가 없습니다'); else C.sum.push(p + ' ' + rp[1] + ' ' + k + '개 항목'); return true;
  }
  if (hit) return true;
  // 그 밖: 자체 엔진에 시키거나 묻기 (앞 단계의 대상이 빠졌으면 채움)
  var q = c; if (!wo && C.wo && /^(그|이)\s*(작업|거|것)|그건|그거/.test(c)) q = C.wo + ' ' + c.replace(/^(그|이)\s*(작업|거|것)(은|는|이|을|를)?\s*/, '');
  if (awPend(q)) { act('command', { text: q }); if (wo) C.wo = wo.no; return true; }
  var f = awFact(q.replace(/(찾|정리하|확인하|알아보|조사하|계산하|비교하|뽑|요약하)$/, '')) || awFact(q); if (wo) C.wo = wo.no;
  if (f) { sec(c.replace(/\s*(좀|을|를)?\s*(알려|찾아|정리해|확인해|보여|뽑아|계산해|비교해|요약해|찾|정리하|확인하|뽑)?\s*(줘|주세요|봐)?$/, '') || c, f); return true; }
  C.miss.push(c); return true;
}
function awPlan(ask) {
  var C = { doc: [], acts: [], miss: [], note: [], sum: [], title: '' }, i0 = AW.in, p0 = CB.pend; AW.in = 1; CB.pend = {};
  var cs = awSplit(ask); try { cs.forEach(function (c) { try { awStep(c, C); } catch (e) { C.miss.push(c + ' — 처리 중 오류 ' + (e.message || e)); } }); } finally { AW.in = i0; CB.pend = p0; }
  C.steps = cs; C.title = C.title || awCut(ask.replace(/\s+/g, ' '), 36); C.txt = awDoc(C);
  if (C.appr) try { C.acts.push(awMake('approval', { title: (C.appr.match(/[「"“']([^」"”']{2,})[」"”']/) || [])[1] || (C.doc[0] ? C.title : awCut(C.appr, 40)), body: C.doc.length ? '문서' : C.appr })); } catch (e) { C.miss.push(C.appr + ' — ' + e.message); }
  return C;
}
function awDoc(C) { var o = []; if (C.sum.length > 1) o.push('■ 한눈에\n' + C.sum.map(function (x) { return '- ' + x; }).join('\n')); C.doc.forEach(function (d) { o.push('■ ' + d[0] + '\n' + d[1]); }); return o.join('\n\n'); }

/* ---------- 맡긴 일 기록 ---------- */
function awNew(ask, via, id) {
  var C = awPlan(ask), j = { id: id || uid('aj'), no: nextNo('JOB', 'aijob'), title: C.title, ask: ask.slice(0, 2000), doc: C.txt, acts: C.acts, miss: C.miss, note: C.note, steps: C.steps, st: 'ready', via: via || '', eng: '자체 엔진' };
  if (!j.acts.length && !j.doc) j.st = 'fail'; put('aijob', j); chg('aijob', j.id, '일 맡김 ' + j.no, awCut(ask, 60)); return j;
}
function awSee(j) { return !!j && !j.del && (j.by === ME.id || awMgr()); }
function awRun(j, idx) {   // 고른 실행안을 차례로 실행
  var ok = 0, ng = 0; idx.forEach(function (i) {
    var x = j.acts[i]; if (!x || x.st === 'done') return;
    try { if (!AW_ACT[x.k].can()) throw new Error('권한이 없습니다'); var i0 = AW.in, r; AW.in = 1; try { r = AW_ACT[x.k].run(x.a, j); } finally { AW.in = i0; } x.st = 'done'; x.m = r.m; x.r = r.r || ''; x.u = r.u || null; x.b = r.b || null; x.so = r.so || null; x.doneAt = nowIso(); x.doneBy = ME.id; ok++; } catch (e) { x.st = 'err'; x.m = e.message || String(e); ng++; }
  });
  if (j.acts.every(function (x) { return x.st === 'done' || x.st === 'skip'; })) j.st = 'done'; put('aijob', j); return { ok: ok, ng: ng };
}
function awGo(id) { var j = byId('aijob', id), ix = [].slice.call(document.querySelectorAll('.awC:checked')).map(function (e) { return +e.value; }); if (!ix.length) { toast('할 일을 골라 주세요'); return; } var r = awRun(j, ix); toast(r.ok + '가지 했습니다' + (r.ng ? ' · 못 한 것 ' + r.ng + '가지' : '')); render(); }
function awUndo(id, i, yes) {
  var j = byId('aijob', id), x = j.acts[i]; if (!x || x.st !== 'done' || (!yes && !confirm('「' + x.t + '」을 되돌릴까요?'))) return;
  if ((x.u || []).some(function (u) { var r = byId(u[0], u[1]); return r && ((u[0] === 'po' && r.status !== 'draft') || (u[0] === 'wo' && (r.steps || []).some(function (s) { return s.done; })) || (u[0] === 'appr' && (r.line || []).some(function (l) { return l.st; }))); })) { toast('이미 다음 단계로 넘어가 되돌릴 수 없습니다. 그 화면에서 고쳐 주세요'); return; }
  (x.u || []).forEach(function (u) { delRow(u[0], u[1], '맡긴 일 되돌림'); }); (x.b || []).forEach(function (b) { var r = byId(b[0], b[1]); if (!r) return; Object.keys(b[2]).forEach(function (k) { r[k] = b[2][k]; }); chg(b[0], b[1], '맡긴 일 되돌림'); put(b[0], r); });
  if (x.so) { var so = byId('sorder', x.so[0]), l = so && so.lines[x.so[1]]; if (l) { l.wo = (l.wo || []).filter(function (w) { return w !== x.so[2]; }); put('sorder', so); } }
  x.st = ''; x.m = ''; x.u = x.b = x.so = null; j.st = 'ready'; put('aijob', j); toast('되돌렸습니다'); render(); return true;
}

/* ---------- 화면 ---------- */
var AW_EXQ = ['늦을 작업 찾아서 만회 방안 정리하고 고객 안내문 써줘. 반장들한테 지시해줘', '부족한 재고 찾아서 발주해줘', '부적합 원인 대책 초안 작성해줘', '주간 보고서 써서 결재 올려줘', '수주 중에 작업지시 없는 거 작업지시 만들어줘', '내일 TBM 주제 준비해줘'];
if (typeof NAV !== 'undefined' && !NAV.some(function (n) { return n[0] === 'aiwork'; })) { var awAt = NAV.findIndex(function (n) { return n[0] === 'brief'; }); NAV.splice(awAt + 1, 0, ['aiwork', '일 맡기기', 'star', 'lead adm fm ceo', '오늘']); }
if (typeof GD !== 'undefined') GD.aiwork = ['말로 여러 일을 한 번에 맡김', '늦는 작업 찾기·고객 안내문·발주서·작업지시·지시·보고서를 한 문장으로 시키면 문서와 실행안을 준비합니다. 확인한 것만 실행됩니다.', ['할 일을 말하듯이 적고 「맡기기」', '문서와 실행안을 읽고 필요 없는 것은 체크 빼기', '「고른 것 하기」 — 잘못했으면 「되돌리기」', '자주 시키는 일은 「매일 맡기기」로 예약']];
V.aiwork = function (arg) {
  var j = arg ? byId('aijob', arg) : null; if (arg && !awSee(j)) return { title: '일 맡기기', html: '<div class="card">볼 수 없는 일입니다.</div>', back: 'aiwork' }; if (j) return awView(j);
  var js = L('aijob').filter(awSee).sort(function (a, b) { return a.at < b.at ? 1 : -1; }), au = S.cfg.awAuto || [];
  var h = '<div class="card"><h3>' + ic('star') + '무엇을 할까요?</h3><textarea id="awQ" style="min-height:96px;font-size:17px" placeholder="예) 늦을 작업 찾아서 고객 안내문 쓰고, 반장들한테 먼저 하라고 지시해줘"></textarea><div class="row" style="margin-top:8px"><button class="btn pri" onclick="awAsk()">' + ic('check') + '맡기기</button><span class="sub">실행은 확인한 뒤에만 합니다' + (aiOn() ? ' · 사내 AI 이어짐' : '') + '</span></div><div class="cbsg" style="margin-top:10px">' + AW_EXQ.map(function (x) { return '<button class="btn sm" style="text-align:left;white-space:normal" onclick="document.getElementById(\'awQ\').value=this.textContent">' + esc(x) + '</button>'; }).join('') + '</div></div>';
  if (au.length && awMgr()) h += '<div class="card"><h3>매일 맡기는 일</h3>' + au.map(function (a, i) { return '<div class="li"><div class="x"><b>' + esc(a.t) + '</b> ' + esc(a.q) + '</div><button class="btn sm" onclick="awAutoDel(' + i + ')">' + ic('x') + '그만</button></div>'; }).join('') + '<div class="sub">일하는 날 그 시각이 지나 관리자 화면이 켜져 있으면 준비해 둡니다. 실행은 하지 않습니다.</div></div>';
  h += '<div class="card"><h3>맡긴 일</h3><div class="tw"><table class="t"><thead><tr><th>번호</th><th>시킨 말</th><th>실행안</th><th>상태</th></tr></thead><tbody>' + (js.length ? js.slice(0, 100).map(function (x) { var d = (x.acts || []).filter(function (a) { return a.st === 'done'; }).length; return '<tr style="cursor:pointer" onclick="go(\'aiwork/' + x.id + '\')"><td class="sub">' + esc(x.no) + '<br>' + x.at.slice(5, 16).replace('T', ' ') + '</td><td>' + esc(awCut(x.ask, 80)) + '</td><td>' + ((x.acts || []).length ? d + ' / ' + x.acts.length : '문서') + '</td><td>' + awTag(x) + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="sub">아직 맡긴 일이 없습니다</td></tr>') + '</tbody></table></div></div>';
  return { title: '일 맡기기', html: h };
};
function awTag(x) { return x.st === 'done' ? '<span class="tag ok">끝남</span>' : x.st === 'fail' ? '<span class="tag bad">못 함</span>' : (x.acts || []).length ? '<span class="tag warn">확인 기다림</span>' : '<span class="tag ok">문서 준비됨</span>'; }
function awAsk() { var q = val('awQ'); if (q.length < 4) { toast('시킬 일을 적어 주세요'); return; } var j = awNew(q, '화면'); go('aiwork/' + j.id); if (aiOn()) awAI(j.id); }
function awView(j) {
  var todo = j.acts.filter(function (x) { return x.st !== 'done'; }).length, b = AW.busy[j.id];
  var h = '<div class="card noprint"><div class="sub">' + esc(j.no) + ' · ' + j.at.slice(0, 16).replace('T', ' ') + ' · ' + esc((byId('_user', j.by) || {}).name || '') + ' · ' + esc(j.eng || '') + (j.sec ? ' ' + j.sec + '초' : '') + '</div><div style="white-space:pre-wrap;font-size:16px;margin:4px 0 8px"><b>' + esc(j.ask) + '</b></div>' + (b ? '<div class="note" id="awB">' + esc(b) + '</div>' : '') + (j.warn ? '<div class="note w">' + esc(j.warn) + '</div>' : '') + '<div class="row"><button class="btn sm" onclick="awRedo(\'' + j.id + '\')">다시 시키기</button>' + (aiOn() && !b ? '<button class="btn sm" onclick="awAI(\'' + j.id + '\')">' + ic('star') + '사내 AI로 다듬기</button>' : '') + (awMgr() ? '<button class="btn sm" onclick="awAutoAdd(\'' + j.id + '\')">매일 맡기기</button>' : '') + '</div></div>';
  if (j.acts.length) h += '<div class="card noprint"><h3>실행안 ' + j.acts.length + '가지</h3>' + j.acts.map(function (x, i) {
    return '<div class="li" style="align-items:flex-start">' + (x.st === 'done' ? '<span class="tag ok">했음</span>' : '<label class="chk"><input type="checkbox" class="awC" value="' + i + '" checked> </label>') + '<div class="x"><b>' + esc(x.t) + '</b> <span class="tag">' + esc((AW_ACT[x.k] || {}).nm || '') + '</span>' + (x.l.length ? '<div class="sub" style="white-space:pre-wrap">' + esc(x.l.join('\n')) + '</div>' : '') + (x.w || []).map(function (w) { return '<div class="sub" style="color:#9A5B00">' + esc(w) + '</div>'; }).join('') + (x.st === 'err' ? '<div style="color:#B42318">못 함: ' + esc(x.m) + '</div>' : '') + (x.st === 'done' ? '<div class="row" style="margin-top:4px"><span class="sub">' + esc(x.m || '') + '</span>' + (x.r ? '<button class="btn sm" onclick="go(\'' + x.r + '\')">열기</button>' : '') + (x.u || x.b ? '<button class="btn sm" onclick="awUndo(\'' + j.id + '\',' + i + ')">되돌리기</button>' : '') + '</div>' : '') + '</div></div>'; }).join('') + (todo ? '<div class="row" style="margin-top:10px"><button class="btn pri" onclick="awGo(\'' + j.id + '\')">' + ic('check') + '고른 것 하기</button></div>' : '') + '</div>';
  if (j.miss.length) h += '<div class="card noprint"><h3>못 한 것 ' + j.miss.length + '가지</h3>' + j.miss.map(function (x) { return '<div class="li"><div class="x">' + esc(x) + '</div></div>'; }).join('') + '<div class="sub">번호·수량·날짜를 넣어 다시 시켜 보세요.</div></div>';
  if (j.doc) h += '<div class="bar noprint"><button class="btn" onclick="window.print()">' + ic('print') + '인쇄</button><button class="btn" onclick="awCopy(\'' + j.id + '\')">' + ic('doc') + '복사</button><button class="btn" onclick="awEdit(\'' + j.id + '\')">' + ic('pen') + '고치기</button>' + (j.doc0 ? '<button class="btn" onclick="awSwap(\'' + j.id + '\')">' + (j.sw ? 'AI가 다듬은 글' : '프로그램 초안') + ' 보기</button>' : '') + '</div><div class="doc"><h2>' + esc(j.title) + '</h2><div class="sub">' + esc(S.co.name || '') + ' · ' + j.at.slice(0, 10) + '</div><div id="awDoc" style="white-space:pre-wrap;line-height:1.75;margin-top:12px">' + esc(j.doc).replace(/^(■ .*)$/gm, '<b style="font-size:1.06em">$1</b>') + '</div>' + (j.note.length ? '<div class="sub" style="margin-top:12px">' + j.note.map(esc).join('<br>') + '</div>' : '') + '</div>';
  return { title: '맡긴 일', html: h, back: 'aiwork' };
}
function awCopy(id) { var j = byId('aijob', id); if (navigator.clipboard) navigator.clipboard.writeText(j.title + '\n\n' + j.doc).then(function () { toast('복사했습니다'); }, function () { toast('복사하지 못했습니다'); }); }
function awEdit(id) { var j = byId('aijob', id); modal('<h2>문서 고치기</h2>' + fld('제목', inp('awT', j.title)) + fld('내용', '<textarea id="awE" style="min-height:380px;line-height:1.6">' + esc(j.doc) + '</textarea>') + '<div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="awEditS(\'' + id + '\')">' + ic('check') + '저장</button></div>'); }
function awEditS(id) { var j = byId('aijob', id); j.title = val('awT') || j.title; j.doc = document.getElementById('awE').value; put('aijob', j); closeModal(); render(); }
function awSwap(id) { var j = byId('aijob', id), d = j.doc; j.doc = j.doc0; j.doc0 = d; j.sw = !j.sw; put('aijob', j); render(); }
function awRedo(id) { var q = byId('aijob', id).ask; go('aiwork'); setTimeout(function () { var e = document.getElementById('awQ'); if (e) { e.value = q; e.focus(); } }, 200); }

/* ---------- 매일 맡기기 ---------- */
function awAutoAdd(id) { var t = prompt('일하는 날 몇 시에 준비할까요? (예: 08:00)', '08:00'); if (!t) return; if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(t)) { toast('08:00처럼 적어 주세요'); return; } var q = byId('aijob', id).ask; S.cfg.awAuto = (S.cfg.awAuto || []).filter(function (x) { return x.q !== q; }).concat([{ q: q, t: ('0' + t).slice(-5), id: uid('au'), by: ME.id }]).slice(-10); chg('cfg', 'awAuto', '매일 맡기기 ' + t, awCut(q, 50)); save(); toast('매일 ' + t + '에 준비합니다'); go('aiwork'); }
function awAutoDel(i) { S.cfg.awAuto.splice(i, 1); chg('cfg', 'awAuto', '매일 맡기기 그만'); save(); render(); }
function awTick() {
  if (typeof S === 'undefined' || !S || !S.cfg || !(S.cfg.awAuto || []).length || !ME || !awMgr() || GJS.ro || isHol(today())) return; var hm = nowIso().slice(11, 16);
  S.cfg.awAuto.forEach(function (a) { var id = 'aj' + a.id + today().replace(/-/g, ''); if (hm < a.t || R('aijob').some(function (x) { return x.id === id; })) return; awNew(a.q, '매일', id); if (aiOn()) awAI(id); });   // 번호가 날짜로 정해져 PC가 여러 대여도 하나만 남음
}
setInterval(function () { try { awTick(); } catch (e) { } }, 60000);
var alertTodoAw = typeof alertTodo === 'function' ? alertTodo : function () { return []; };
alertTodo = function () { var o = alertTodoAw(), n = L('aijob').filter(function (j) { return j.st === 'ready' && awSee(j) && (j.acts || []).length && j.at.slice(0, 10) >= addDays(today(), -7); }); if (n.length) o.push(['warn', '맡긴 일 확인 ' + n.length + '건', awCut(n[n.length - 1].ask, 40), 'aiwork']); return o; };

/* ---------- 젬마봇에서 바로 시키기 ---------- */
var AW_ONE = [/작업\s*지시서?.{0,12}(만들|발행|끊)/, /W[0-9]{2}-?[0-9]{3}.*납기.*(바꿔|변경|미뤄|늦춰|연기|당겨)/i, /W[0-9]{2}-?[0-9]{3}\s*(작업)?\s*(보류|재개)\s*(해|시켜|$)/i, /(부족|모자란|떨어진).{0,14}(발주|주문\s*(해|넣)|시켜\s*줘)/, /(부적합|불량|NCR).{0,12}(원인|대책|시정|재발).{0,12}(초안|작성|써|채워)/i, /TBM.{0,10}(준비|짜|정해)/i, /(반장|작업반)\S*\s*(한테|에게|께).{2,}(지시|알려|전해)/];
function awWant(q) {
  if (!roleIn('adm ceo fm lead') || q.length < 8 || /어떻게|방법|하는\s*법/.test(q) || /(어떻게|방법|뭐야|왜|몇|언제|누구|누가|했어|돼\s*[?？]?$|되나|있어)\s*[?？]?$/.test(q)) return false;
  var cs = awSplit(q); if (cs.length < 2) return AW_ONE.some(function (r) { return r.test(q); });
  var DO = /(발주|지시|공지|안내문|메일|편지|보고서|보고문|기안|결재|작업지시|대책|방안|초안|TBM|보류|신청|등록|완료)/i; return cs.filter(function (c) { return AWV.test(c); }).length >= 2 && cs.filter(function (c) { return DO.test(c); }).length >= 1 && /(줘|주세요|해라|하기|해|것|[.])\s*$/.test(q);
}
function awChat(j) {
  var l = j.acts.map(function (x) { return '<b>' + esc(x.t) + '</b>' + (x.l.length ? '<div class="sub">' + esc(awCut(x.l.join(' · '), 150)) + '</div>' : '') + (x.w || []).map(function (w) { return '<div class="sub" style="color:#9A5B00">' + esc(w) + '</div>'; }).join(''); }), hs = (j.doc.match(/^■ .*$/gm) || []).map(function (x) { return x.slice(2); }).filter(function (x) { return x !== '한눈에'; });
  var h = '<b>' + (j.st === 'fail' ? '이 일은 준비하지 못했습니다' : '맡기신 일을 준비했습니다') + '</b>' + (hs.length ? '<div style="margin-top:4px">문서: ' + esc(hs.slice(0, 6).join(' / ')) + (hs.length > 6 ? ' 외 ' + (hs.length - 6) : '') + '</div>' : '') + (l.length ? '<div style="margin-top:4px">실행안 ' + l.length + '가지</div>' + cbList(l.slice(0, 6), function (x) { return x; }, 0) + (l.length > 6 ? '<div class="sub">외 ' + (l.length - 6) + '가지는 결과 화면에서 봅니다</div>' : '') : '') + (j.miss.length ? '<div class="note w">못 한 것: ' + j.miss.map(esc).join(' / ') + '</div>' : '') + '<div style="margin-top:6px"><button class="btn sm cbl" onclick="cbGo(\'aiwork/' + j.id + '\')">' + ic('arru') + '문서·실행안 자세히 보기</button></div>';
  return j.acts.length ? cbPend('aw', { j: j.id }, h) : { h: h, say: '맡기신 일을 준비했습니다.' };
}
var cbDoAw = cbDo;
cbDo = function (id) { var p = CB.pend[id]; if (!p || p.kind !== 'aw') return cbDoAw.apply(this, arguments); delete CB.pend[id]; var j = byId('aijob', p.a.j), r = awRun(j, j.acts.map(function (x, i) { return i; })); CB.log.push(['b', j.acts.map(function (x) { return (x.st === 'done' ? '했습니다: ' : '못 했습니다: ') + esc(x.m || x.t); }).join('<br>') + '<div style="margin-top:6px">' + '<button class="btn sm cbl" onclick="cbGo(\'aiwork/' + j.id + '\')">' + ic('arru') + '결과·되돌리기</button></div>']); cbDraw(); };
var cbAnswerAw = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim();
  if (!AW.in && !CB.slot && awWant(q)) { var j = null; try { j = awNew(q, '젬마봇'); } catch (e) { j = null; } if (j && j.st !== 'fail') { CB.lastQ = CB.prevQ = q; CB.t22 = null; CB.wantAgent = false; var r = awChat(j); CB33.q = q; CB33.h = r.h; if (aiOn()) awAI(j.id); return r; } if (j) delRow('aijob', j.id, '준비 못 함'); }
  return cbAnswerAw(q0);
};
