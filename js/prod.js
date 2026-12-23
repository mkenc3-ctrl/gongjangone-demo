// 팩토리ONE © 2026 이상호 — 생산: 작업지시(로트)·공정 진행 / 작업일보 / 일일 마감 / 월 합산
'use strict';
function canWo() { return roleIn('adm fm'); }
function canStep(st) { return roleIn('adm fm') || (ME.role === 'lead' && (ME.lines || []).indexOf(st.ln) >= 0); }
function wosOf(f) { return L('wo').filter(function (w) { return f === 'all' || w.status === f; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; }); }
function stepGood(w, st) { return L('prod').filter(function (p) { return p.wo === w.id && p.step === st.id; }).reduce(function (a, p) { a.g += +p.good || 0; a.b += +p.bad || 0; a.h += +p.hrs || 0; return a; }, { g: 0, b: 0, h: 0 }); }
function stName(w, sid) { var s = (w.steps || []).find(function (x) { return x.id === sid; }); return s ? s.name : sid; }

/* ================= 작업지시·공정 진행 ================= */
V.work = function (arg) {
  if (arg && arg.indexOf('f:') !== 0) return woDetail(arg);
  var f = (arg || 'f:run').slice(2), cnt = { run: wosOf('run').length, wait: wosOf('wait').length, hold: wosOf('hold').length, done: wosOf('done').length, all: L('wo').length };
  var list = wosOf(f);
  var tb = function (k, lb) { return '<a class="' + (f === k ? 'on' : '') + '" onclick="go(\'work/f:' + k + '\')">' + lb + ' ' + cnt[k] + '</a>'; };
  var h = '<div class="bar">' + (canWo() ? '<button class="btn pri" onclick="woEdit()">' + ic('plus') + '작업지시 만들기</button>' : '') + '<button class="btn" onclick="woCsv()">' + ic('down') + '엑셀(CSV)</button><span class="sp"></span><span class="sub">작업지시 1건 = 품번 1개 로트. 공정 순서대로 진행합니다.</span></div>';
  h += '<div class="tabs">' + tb('run', '진행 중') + tb('wait', '대기') + tb('hold', '보류') + tb('done', '완료') + tb('all', '전체') + '</div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>번호</th><th>품번·품명</th><th>고객</th><th class="n">수량</th><th>납기</th><th>지금 공정</th><th style="min-width:170px">공정 진행</th><th class="n">진행률</th></tr></thead><tbody>' +
    (list.length ? list.map(function (w) {
      var c = woCur(w), mine = ME.role === 'lead' && c && (ME.lines || []).indexOf(c.ln) >= 0;
      return '<tr style="cursor:pointer' + (mine ? ';background:#FFF8F3' : '') + '" onclick="go(\'work/' + w.id + '\')"><td><b>' + esc(w.no) + '</b><div class="sub">' + esc(w.lot || '') + '</div></td><td>' + woTitle(w) + (w.sec === '대외비' ? ' <span class="tag bad">대외비</span>' : '') + '<div class="sub">' + esc(w.kind || '') + '</div></td><td class="sub">' + esc(custName(w.cust)) + '</td><td class="n">' + num(w.qty) + '</td><td>' + w.due + '<br>' + (w.status === 'done' ? '<span class="tag ok">완료 ' + (w.doneAt || '') + '</span>' : w.status === 'run' ? woDday(w) : w.status === 'hold' ? '<span class="tag warn">보류</span>' : '<span class="tag">대기</span>') + '</td><td>' + (c ? esc(c.name) + (mine ? ' <span class="tag acc">내 반</span>' : '') + '<div class="sub">' + (c.ln === 'OUT' ? '외주' : esc(lineName(c.ln))) + '</div>' : '-') + '</td><td>' + stepsBar(w) + '</td><td class="n">' + woPct(w) + '%' + (woRisk(w) ? '<br><span class="tag bad">납기 위험</span>' : '') + '</td></tr>';
    }).join('') : '<tr><td colspan="8">' + empty('해당하는 작업지시가 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  return { title: '작업지시·공정 진행', html: h };
};
var WO_HOOKS = [];   // 다른 메뉴(BOM·품질 등)가 작업지시 상세에 칸을 붙임: function(w) → html
function woDetail(id) {
  var w = byId('wo', id); if (!w || w.del) return { title: '작업지시', html: empty('없는 작업지시입니다'), back: 'work' };
  var c = woCur(w), it = byId('item', w.item);
  var h = '<div class="card"><div class="row" style="justify-content:space-between"><div><div class="sub">' + esc(w.no) + ' · 로트 ' + esc(w.lot || '-') + '</div><h2 style="margin:2px 0 4px;font-size:21px">' + woTitle(w) + (w.sec === '대외비' ? ' <span class="tag bad">대외비</span>' : '') + '</h2>' +
    '<div class="sub">' + esc(w.kind || '') + ' · 수량 ' + num(w.qty) + (w.unit || '개') + ' · 고객 ' + esc(custName(w.cust)) + ' · 시작 ' + (w.start || '-') + ' · 납기 <b>' + w.due + '</b> ' + (w.status === 'run' ? woDday(w) : '') + '</div>' +
    '<div class="sub">소재 ' + esc(w.mat || '-') + (w.matLot ? ' · 소재 로트 <b>' + esc(w.matLot) + '</b>' : '') + (it ? ' · 품목 ' + esc(it.code) : '') + '</div></div>' +
    '<div style="text-align:right"><div class="kp">' + woPct(w) + '<small>%</small></div><div class="sub">투입 ' + num(woHrs(w)) + '시간</div></div></div>' + stepsBar(w);
  h += '<div class="row noprint" style="margin-top:12px">' +
    (canWo() && w.status === 'wait' ? '<button class="btn pri" onclick="woStatus(\'' + w.id + '\',\'run\')">' + ic('play') + '작업 시작</button>' : '') +
    (canWo() && w.status === 'run' ? '<button class="btn" onclick="woStatus(\'' + w.id + '\',\'hold\')">보류</button>' : '') +
    (canWo() && w.status === 'hold' ? '<button class="btn pri" onclick="woStatus(\'' + w.id + '\',\'run\')">다시 진행</button>' : '') +
    (canWo() ? '<button class="btn" onclick="woEdit(\'' + w.id + '\')">' + ic('pen') + '고치기</button>' : '') +
    '<button class="btn" onclick="window.print()">' + ic('print') + '작업지시서 인쇄</button>' +
    (canWo() ? '<button class="btn bad" onclick="woDel(\'' + w.id + '\')">' + ic('x') + '지우기</button>' : '') + '</div>';
  if (w.note) h += '<div class="note">' + esc(w.note) + '</div>';
  h += '</div>';
  // 공정표
  h += '<div class="card"><h3>' + ic('list') + '공정 순서</h3><div class="tw"><table class="t"><thead><tr><th>#</th><th>공정</th><th>' + LW() + '</th><th class="n">계획(시간)</th><th class="n">투입(시간)</th><th class="n">양품</th><th class="n">불량</th><th>상태</th><th class="noprint"></th></tr></thead><tbody>' +
    (w.steps || []).map(function (s, i) {
      var g = stepGood(w, s), cur = c === s;
      var btn = '';
      if (canStep(s) && w.status !== 'done') {
        if (!s.done && cur && s.ln === 'OUT') btn = s.sent ? '<button class="btn sm ok" onclick="stepDone(\'' + w.id + '\',\'' + s.id + '\')">받음(완료)</button>' : '<button class="btn sm" onclick="stepSend(\'' + w.id + '\',\'' + s.id + '\')">외주 보냄</button>';
        else if (!s.done && cur) btn = '<button class="btn sm ok" onclick="stepDone(\'' + w.id + '\',\'' + s.id + '\')">' + ic('check') + '공정 완료</button>';
        else if (s.done && (i === w.steps.length - 1 || !w.steps[i + 1].done)) btn = '<button class="btn sm" onclick="stepUndo(\'' + w.id + '\',\'' + s.id + '\')">완료 취소</button>';
      }
      return '<tr' + (cur ? ' style="background:#FFF8F3"' : '') + '><td>' + (i + 1) + '</td><td><b>' + esc(s.name) + '</b></td><td>' + (s.ln === 'OUT' ? '외주' + (s.vendor ? ' · ' + esc(custName(s.vendor)) : '') : esc(lineName(s.ln))) + '</td><td class="n">' + (s.plan ? num(s.plan) : '-') + '</td><td class="n">' + num(g.h) + '</td><td class="n">' + num(s.ln === 'OUT' ? (s.done ? w.qty : 0) : g.g) + '</td><td class="n">' + num(g.b) + '</td><td>' +
        (s.done ? '<span class="tag ok">완료 ' + (s.doneAt || '') + '</span>' : cur ? (s.ln === 'OUT' && s.sent ? '<span class="tag warn">외주 중 (' + s.sent + ' 보냄)</span>' : '<span class="tag acc">진행</span>') : '<span class="tag">대기</span>') + '</td><td class="noprint">' + btn + '</td></tr>';
    }).join('') + '</tbody></table></div></div>';
  // 작업일보
  var ps = L('prod').filter(function (p) { return p.wo === w.id; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  h += '<div class="card"><h3>' + ic('box') + '작업일보 ' + ps.length + '건<span class="r sub">소재 로트 → 이 로트 → 완제품 입고까지 이어서 찾을 수 있습니다</span></h3><div class="tw"><table class="t"><thead><tr><th>날짜</th><th>공정</th><th>작업자</th><th>설비</th><th class="n">시간</th><th class="n">양품</th><th class="n">불량</th><th>멈춤</th><th>승인</th></tr></thead><tbody>' +
    (ps.length ? ps.slice(0, 80).map(function (p) { return '<tr><td>' + p.date + '</td><td>' + esc(p.stepName || stName(w, p.step)) + '</td><td>' + esc(staffName(p.staff)) + '</td><td class="sub">' + esc(p.eq || '') + '</td><td class="n">' + num(p.hrs) + '</td><td class="n">' + num(p.good) + '</td><td class="n">' + (p.bad ? num(p.bad) + ' <span class="sub">' + esc(p.badType || '') + (p.badAct ? '·' + esc(p.badAct) : '') + '</span>' : '0') + '</td><td class="sub">' + (p.delay ? p.delay + '분 ' + esc(p.delayWhy || '') : '') + '</td><td>' + (p.ok ? '<span class="tag ok">승인</span>' : '<span class="tag warn">대기</span>') + '</td></tr>'; }).join('') : '<tr><td colspan="9">' + empty('아직 작업일보가 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  var fg = L('stockio').filter(function (x) { return x.lot === w.lot && x.io === 'in'; });
  WO_HOOKS.forEach(function (f) { try { h += f(w) || ''; } catch (e) { console.error(e); } });
  if (fg.length) h += '<div class="note">완제품 입고: ' + fg.map(function (x) { return x.date + ' ' + num(x.qty) + '개 (' + esc(x.ref || '') + ')'; }).join(', ') + '</div>';
  return { title: '작업지시 ' + esc(w.no), html: h, back: 'work' };
}
function woStatus(id, st) { var w = byId('wo', id); w.status = st; if (st === 'run' && !w.start) w.start = today(); chg('wo', id, '상태 → ' + { run: '진행', hold: '보류', wait: '대기', done: '완료' }[st]); put('wo', w); render(); }
function woDel(id) { var why = prompt('지우는 이유를 적어 주세요 (기록에 남습니다)'); if (why === null) return; delRow('wo', id, why); go('work'); }
function stepSend(wid, sid) {
  var w = byId('wo', wid), s = w.steps.find(function (x) { return x.id === sid; });
  var vs = L('cust').filter(function (c) { return c.kind === '외주'; });
  modal('<h2>외주 보냄 — ' + esc(s.name) + '</h2><div class="fl">' + fld('외주처', '<select id="ouV">' + sel(vs.map(function (v) { return [v.id, v.name]; }), s.vendor || (typeof bomOutVendor === 'function' ? bomOutVendor(w, s) : ''), '고르세요') + '</select>', { req: 1 }) + fld('보낸 날', inp('ouD', today(), { type: 'date' })) + fld('보낸 수량', inp('ouQ', w.qty, { type: 'number', im: 'numeric' })) + fld('외주 단가 (개당, 원)', inp('ouP', s.outPrice || (typeof bomOutPrice === 'function' ? bomOutPrice(w, s) : '') || '', { im: 'numeric' }), { hint: '받을 때 받은 수량 × 단가로 외주 비용을 기록' }) + fld('메모', inp('ouM', '', { ph: '예) 경도 HRC 40~44 요구' }), { cls: 'wf' }) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="stepSendSave(\'' + wid + '\',\'' + sid + '\')">보냄 기록</button></div>');
}
function stepSendSave(wid, sid) { var w = byId('wo', wid), s = w.steps.find(function (x) { return x.id === sid; }); if (!val('ouV')) { toast('외주처를 골라 주세요'); return; } if (nval('ouQ') < 0 || nval('ouP') < 0) { toast('수량·단가를 확인해 주세요'); return; } s.vendor = val('ouV'); s.sent = val('ouD') || today(); s.sentQty = nval('ouQ') || w.qty; s.outPrice = nval('ouP') || 0; s.memo = val('ouM'); chg('wo', wid, s.name + ' 외주 보냄 ' + custName(s.vendor)); put('wo', w); closeModal(); render(); }
function stepDone(wid, sid, yes) {
  var w = byId('wo', wid), s = w.steps.find(function (x) { return x.id === sid; }), g = stepGood(w, s);
  var good = s.ln === 'OUT' ? (s.sentQty || w.qty) : g.g;
  var msg = s.name + ' 공정을 완료로 바꿀까요?\n양품 ' + good + ' / 로트 수량 ' + w.qty + (good < w.qty && s.ln !== 'OUT' ? '\n(양품이 로트 수량보다 적습니다)' : '');
  if (!yes && !confirm(msg)) return;
  s.done = true; s.doneAt = today(); s.good = good; s.bad = g.b;
  if (s.ln === 'OUT') s.outCost = Math.round((+s.outPrice || 0) * good);
  chg('wo', wid, s.name + ' 공정 완료');
  if (w.steps.every(function (x) { return x.done; })) {
    w.status = 'done'; w.doneAt = today();
    if (w.item) put('stockio', { id: uid('sio'), date: today(), item: w.item, io: 'in', qty: good, lot: w.lot, ref: '생산 입고 ' + w.no, wh: '완제품 창고' });
    toast('모든 공정이 끝나 작업지시를 완료하고 완제품 입고를 기록했습니다');
  }
  w.ln = (woCur(w) || {}).ln || ''; put('wo', w); render();
}
function stepUndo(wid, sid) {
  var w = byId('wo', wid), s = w.steps.find(function (x) { return x.id === sid; });
  // 작업지시가 끝나 완제품 입고가 기록돼 있으면 함께 지움 (다시 완료하면 또 입고되므로). 이미 출하한 로트면 막음
  var ins = w.status === 'done' ? L('stockio').filter(function (x) { return x.io === 'in' && x.ref === '생산 입고 ' + w.no; }) : [];
  if (ins.length) { var q = ins.reduce(function (a, x) { return a + (+x.qty || 0); }, 0), have = typeof fgFree === 'function' ? (fgFree(w.item)[w.lot] || 0) : q;
    if (have < q) { toast('이 로트는 이미 출하(또는 출하 준비)해서 완료를 취소할 수 없습니다'); return; } }
  if (!confirm(s.name + ' 완료를 취소할까요?' + (ins.length ? '\n완제품 입고 기록도 함께 지웁니다.' : ''))) return;
  ins.forEach(function (x) { delRow('stockio', x.id, '공정 완료 취소 ' + w.no); });
  s.done = false; s.doneAt = ''; if (w.status === 'done') w.status = 'run'; w.ln = s.ln; chg('wo', wid, s.name + ' 완료 취소'); put('wo', w); render(); }
function woNextNo() { var y = today().slice(2, 4), n = L('wo').filter(function (w) { return String(w.no).indexOf('W' + y + '-') === 0; }).length; var no; do { n++; no = 'W' + y + '-' + String(200 + n); } while (L('wo').some(function (w) { return w.no === no; })); return no; }
var WO_PRE = null, WO_SO = null;   // 수주에서 「작업지시 만들기」로 열 때 미리 채울 값
function woEdit(id) {
  var w = id ? byId('wo', id) : null, tplK = Object.keys(S.cfg.stepTpl || {});
  var pre = !id && typeof WO_PRE === 'object' && WO_PRE ? WO_PRE : null;
  w = w || { no: woNextNo(), kind: tplK[0], qty: pre ? pre.qty : 10, start: today(), due: pre ? pre.due : addDays(today(), 30), sec: pre ? pre.sec : '일반', steps: null, cust: pre ? pre.cust : '', code: pre ? pre.code : '', name: pre ? pre.name : '', mat: pre ? pre.mat : '', matLot: '' };
  WO_SO = pre ? { so: pre.so, li: pre.li } : null; WO_PRE = null;
  var fg = L('item').filter(function (i) { return i.kind === '제품'; }), cs = L('cust').filter(function (c) { return c.kind === '매출'; });
  var lots = L('stockio').filter(function (x) { return x.lot && x.io !== 'out'; }).map(function (x) { var i = byId('item', x.item); return [x.lot, x.lot + ' · ' + (i ? i.name + ' ' + i.spec : '')]; });
  var stTxt = (w.steps || (S.cfg.stepTpl[w.kind] || []).map(function (s) { return { name: s[0], ln: s[1], plan: s[2] }; })).map(function (s) { return s.name + ', ' + (s.ln === 'OUT' ? '외주' : (lineOf(s.ln) || {}).name || s.ln) + ', ' + (s.plan || 0); }).join('\n');
  modal('<h2>' + (id ? '작업지시 고치기' : '작업지시 만들기') + '</h2><div class="fl">' +
    fld('작업지시 번호', inp('woNo', w.no), { req: 1 }) +
    fld('품번', '<input id="woCode" list="woFg" value="' + esc(w.code) + '" placeholder="예) SP-B1120" onchange="woFill()"><datalist id="woFg">' + fg.map(function (i) { return '<option value="' + esc(i.code) + '">' + esc(i.name) + '</option>'; }).join('') + '</datalist>', { req: 1, hint: '제품 품목에 있으면 품명이 자동으로 채워집니다' }) +
    fld('품명', inp('woName', w.name), { req: 1 }) +
    fld('고객', '<select id="woCust">' + sel(cs.map(function (c) { return [c.id, c.name]; }), w.cust, '고르세요') + '</select>') +
    fld('종류 (공정 순서 틀)', '<select id="woKind" onchange="woTpl()">' + sel(tplK, w.kind) + '</select>') +
    fld('수량', inp('woQty', w.qty, { type: 'number', im: 'numeric' }), { req: 1 }) +
    fld('시작일', inp('woStart', w.start, { type: 'date' })) + fld('납기', inp('woDue', w.due, { type: 'date' }), { req: 1 }) +
    fld('보안 등급', '<select id="woSec">' + sel(S.cfg.secLevels || ['일반'], w.sec) + '</select>', { hint: '대외비는 작업자 화면에 품번만 보입니다' }) +
    fld('소재', inp('woMat', w.mat, { ph: '예) Ti-6Al-4V' })) +
    fld('소재 로트 (히트 번호)', '<select id="woMatLot">' + sel(lots, w.matLot, '고르세요 (선택)') + '</select>') +
    fld('공정 순서 — 한 줄에 「공정, ' + LW() + '(또는 외주), 계획 시간」', '<textarea id="woSteps" style="min-height:170px;font-family:inherit">' + esc(stTxt) + '</textarea>', { cls: 'wf', hint: LW() + ' 이름: ' + lines().map(function (l) { return l.name; }).join(' / ') + ' / 외주' + (id ? ' · 이미 완료된 공정은 그대로 둡니다' : '') }) +
    fld('메모', inp('woNote', w.note || ''), { cls: 'wf' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="woSave(\'' + (id || '') + '\')">' + ic('check') + '저장</button></div>');
}
function woFill() { var bt = typeof bomStepsText === 'function' ? bomStepsText(val('woCode'), nval('woQty') || 1) : ''; if (bt) { document.getElementById('woSteps').value = bt; toast('BOM 공정과 계획 시간을 넣었습니다'); } var i = L('item').find(function (x) { return x.code === val('woCode'); }); if (i) { document.getElementById('woName').value = i.name; if (i.spec && !val('woMat')) document.getElementById('woMat').value = i.spec; if (i.sec) document.getElementById('woSec').value = i.sec; } }
function woTpl() { var tp = S.cfg.stepTpl[val('woKind')] || []; document.getElementById('woSteps').value = tp.map(function (s) { return s[0] + ', ' + (s[1] === 'OUT' ? '외주' : (lineOf(s[1]) || {}).name || s[1]) + ', ' + s[2]; }).join('\n'); }
function woSave(id) {
  var w = id ? byId('wo', id) : { id: uid('wo'), status: 'wait' };
  var no = val('woNo'), code = val('woCode'), name = val('woName'), qty = nval('woQty'), due = val('woDue');
  if (!no || !code || !name || !(qty > 0) || !due) { toast('번호·품번·품명·수량·납기를 넣어 주세요'); return; }
  if (L('wo').some(function (x) { return x.no === no && x.id !== w.id; })) { toast('같은 작업지시 번호가 있습니다'); return; }
  var lnBy = function (n) { n = n.trim(); if (n === '외주' || n === 'OUT') return 'OUT'; var l = L('_line').find(function (x) { return x.name === n || x.id === n; }); return l ? l.id : null; };
  var rows = val('woSteps').split('\n').map(function (x) { return x.split(',').map(function (y) { return y.trim(); }); }).filter(function (x) { return x[0]; }), bad = [];
  var newSteps = rows.map(function (x, i) { var ln = lnBy(x[1] || ''); if (!ln) bad.push((i + 1) + '번째 줄 「' + (x[1] || '') + '」'); return { id: 'st' + (i + 1), name: x[0], ln: ln || 'OUT', plan: +x[2] || 0, done: false, doneAt: '' }; });
  if (!newSteps.length) { toast('공정을 한 줄 이상 넣어 주세요'); return; }
  if (bad.length) { toast(LW() + ' 이름을 확인해 주세요: ' + bad.join(', ')); return; }
  if (w.steps) newSteps.forEach(function (s, i) { var o = w.steps[i]; if (o && o.name === s.name && o.done) { s.done = true; s.doneAt = o.doneAt; s.good = o.good; } if (o) { s.sent = o.sent; s.vendor = o.vendor; } });
  var it = L('item').find(function (x) { return x.code === code; });
  if (!it) { it = put('item', { id: 'itFG' + code.replace(/[^A-Za-z0-9]/g, ''), code: code, name: name, spec: val('woMat'), unit: '개', kind: '제품', cat: '제품', price: 0, safe: 0, wh: '완제품 창고', sec: val('woSec') }); }
  w.no = no; w.code = code; w.item = it.id; w.name = name; w.cust = val('woCust'); w.kind = val('woKind'); w.qty = qty; w.unit = '개'; w.start = val('woStart'); w.due = due; w.sec = val('woSec'); w.mat = val('woMat'); w.matLot = val('woMatLot'); w.note = val('woNote'); w.steps = newSteps;
  if (!w.lot) w.lot = 'LT' + (w.start || today()).replace(/-/g, '').slice(2) + '-' + (L('wo').length + 1);
  w.ln = (woCur(w) || {}).ln || '';
  if (id) chg('wo', id, '작업지시 고침');
  put('wo', w);
  if (!id && WO_SO) { var so = byId('sorder', WO_SO.so); if (so && so.lines[WO_SO.li]) { var sl = so.lines[WO_SO.li]; sl.wo = (sl.wo || []).concat([w.id]); if (!sl.item) sl.item = w.item; put('sorder', so); w.so = so.id; w.soLine = WO_SO.li; put('wo', w); chg('sorder', so.id, '작업지시 연결 ' + w.no); } WO_SO = null; }
  closeModal(); toast('저장했습니다'); go('work/' + w.id);
}
function woCsv() {
  var rows = [['작업지시번호', '로트', '품번', '품명', '고객', '종류', '수량', '시작일', '납기', '상태', '지금공정', '진행률', '투입시간', '보안등급']];
  L('wo').forEach(function (w) { var c = woCur(w); rows.push([w.no, w.lot, w.code, w.name, custName(w.cust), w.kind, w.qty, w.start, w.due, { run: '진행', wait: '대기', hold: '보류', done: '완료' }[w.status], c ? c.name : '', woPct(w), woHrs(w), w.sec]); });
  csvDown('작업지시_' + today(), rows);
}

/* ================= 작업일보 (실적) ================= */
V.prod = function (arg) {
  arg = arg || '';
  if (arg.indexOf('new:') === 0) { var a = arg.split(':'); return { title: t('enterResult'), html: prodForm(null, a[1], a[2]), back: 'prod' }; }
  if (arg.indexOf('edit:') === 0) return { title: t('edit'), html: prodForm(arg.slice(5)), back: 'prod' };
  if (ME.role === 'wk') return { title: t('nav_prod'), html: prodMine() };
  var d = arg.indexOf('d:') === 0 ? arg.slice(2) : today();
  return { title: '작업일보(실적)', html: prodList(d) };
};
function prodMine() {
  var s = myStaff(), d = today(), mine = L('prod').filter(function (p) { return p.staff === (s && s.id) && p.date >= addDays(d, -6); }).sort(function (a, b) { return a.date + a.at < b.date + b.at ? 1 : -1; });
  var tk = myTasks();
  var h = '<div class="card"><h3>' + ic('list') + t('todayWork') + '</h3>' + (tk.length ? tk.map(function (x) { return '<div class="li"><div class="x"><b>' + esc(x.w.no) + ' · ' + stepLabel(x.s) + '</b><span class="sub">' + woTitle(x.w) + ' · ' + num(x.w.qty) + t('pcs') + ' · ' + t('dueDate') + ' ' + x.w.due + '</span></div><button class="btn pri" onclick="go(\'prod/new:' + x.w.id + ':' + x.s.id + '\')">' + ic('pen') + t('enterResult') + '</button></div>'; }).join('') : empty(t('noWork'))) +
    '<div style="margin-top:10px"><button class="btn" onclick="go(\'prod/new::\')">' + ic('plus') + t('otherWork') + '</button></div></div>';
  h += '<div class="card"><h3>' + ic('box') + t('myEntries') + '</h3>' + (mine.length ? mine.map(function (p) {
    var w = byId('wo', p.wo) || {};
    return '<div class="li"><div class="x"><b>' + (p.date === d ? t('today') : p.date) + ' · ' + esc(w.no || '') + ' · ' + esc(tOpt(p.stepName || '')) + '</b><span class="sub">' + t('workHrs') + ' ' + num(p.hrs) + t('hours') + ' · ' + t('good') + ' ' + num(p.good) + ' · ' + t('bad') + ' ' + num(p.bad) + (p.delay ? ' · ' + t('delayMin') + ' ' + p.delay : '') + ' · ' + esc(p.eq || '') + '</span></div>' +
      (p.ok ? '<span class="tag ok">' + t('approved') + '</span>' : '<span class="tag warn">' + t('waiting') + '</span> <button class="btn sm" onclick="go(\'prod/edit:' + p.id + '\')">' + t('edit') + '</button>') + '</div>';
  }).join('') : empty(t('noRecord'))) + '</div>';
  return h;
}
function numStep(id, d) { var e = document.getElementById(id); var v = (parseFloat(String(e.value).replace(/,/g, '')) || 0) + d; e.value = Math.max(0, Math.round(v * 2) / 2); }
function nbox(id, v, stepv, cls) { return '<div class="row" style="flex-wrap:nowrap"><button type="button" class="btn" style="min-width:52px;min-height:56px;font-size:24px" onclick="numStep(\'' + id + '\',-' + stepv + ')">−</button>' + inp(id, v, { type: 'text', im: 'decimal', cls: 'numbig' + (cls ? ' ' + cls : '') }) + '<button type="button" class="btn" style="min-width:52px;min-height:56px;font-size:24px" onclick="numStep(\'' + id + '\',' + stepv + ')">+</button></div>'; }
function prodForm(pid, wid, sid) {
  var p = pid ? byId('prod', pid) : null;
  if (p && p.ok && !roleIn('adm lead')) return empty(t('approved'));
  var forOther = roleIn('lead adm fm');
  var w = byId('wo', p ? p.wo : wid), s = myStaff();
  var stf = p ? staffOf(p.staff) : s;
  var lnIds = forOther ? (ME.role === 'lead' ? ME.lines : lines().map(function (l) { return l.id; })) : myLines();
  var runs = L('wo').filter(function (x) { return x.status === 'run' && (x.steps || []).some(function (st) { return !st.done && lnIds.indexOf(st.ln) >= 0; }); });
  var h = '<div class="card" style="max-width:640px">';
  h += '<div class="fl" style="grid-template-columns:1fr">';
  if (forOther) {
    var cand = activeStaff().filter(function (x) { return x.ln && lnIds.indexOf(x.ln) >= 0; });
    h += fld('작업자', '<select id="pfStaff">' + sel(cand.map(function (x) { return [x.id, x.name + ' (' + lineName(x.ln) + ')']; }), stf ? stf.id : '') + '</select>', { req: 1 }) + fld(t('date'), inp('pfDate', p ? p.date : today(), { type: 'date' }));
  }
  h += fld(t('chooseWork'), '<select id="pfWo" onchange="pfWoCh()">' + sel(runs.map(function (x) { return [x.id, x.no + ' · ' + (secHide(x) ? x.code : x.code + ' ' + x.name)]; }), w ? w.id : '', '—') + '</select>', { req: 1 });
  h += '<div id="pfStepW">' + pfStepSel(w, p ? p.step : sid, lnIds) + '</div>';
  h += '<div id="pfEqW">' + pfEqSel(w, p ? p.step : sid, p ? p.eq : '') + '</div>';
  h += fld(t('workHrs') + ' (' + t('hours') + ')', nbox('pfHrs', p ? p.hrs : 4, 0.5), { req: 1, hint: t('hrsHint') });
  h += fld(t('good') + ' (' + t('pcs') + ')', nbox('pfGood', p ? p.good : 0, 1), { req: 1 });
  h += fld(t('bad') + ' (' + t('pcs') + ')', nbox('pfBad', p ? p.bad : 0, 1));
  h += '<div class="g2">' + fld(t('badType'), '<select id="pfBadT">' + sel(S.cfg.badTypes.map(function (x) { return [x, tOpt(x)]; }), p ? p.badType : '', '—') + '</select>') + fld(t('badAct'), '<select id="pfBadA">' + sel((S.cfg.badAct || []).map(function (x) { return [x, tOpt(x)]; }), p ? p.badAct : '', '—') + '</select>') + '</div>';
  h += '<div class="g2">' + fld(t('delayMin'), inp('pfDelay', p ? p.delay : 0, { type: 'text', im: 'numeric' })) + fld(t('delayWhy'), '<select id="pfWhy">' + sel(S.cfg.delayWhy.map(function (x) { return [x, tOpt(x)]; }), p ? p.delayWhy : '', '—') + '</select>') + '</div>';
  h += fld(t('memo'), inp('pfMemo', p ? p.memo : ''));
  h += '</div><div class="row" style="margin-top:16px"><button class="big-btn in" style="max-width:360px" onclick="prodSave(\'' + (pid || '') + '\')">' + ic('check') + '<span>' + t('save') + '</span></button>' +
    (p && !p.ok ? '<button class="btn bad" onclick="prodDel(\'' + p.id + '\')">' + t('del') + '</button>' : '') + '</div></div>';
  return h;
}
function pfStepSel(w, sid, lnIds) {
  lnIds = lnIds || (roleIn('adm fm') ? lines().map(function (l) { return l.id; }) : ME.role === 'lead' ? ME.lines : myLines());
  var st = w ? (w.steps || []).filter(function (s) { return s.ln !== 'OUT' && lnIds.indexOf(s.ln) >= 0 && !s.done; }) : [];
  if (w && sid && !st.some(function (s) { return s.id === sid; })) { var s0 = w.steps.find(function (s) { return s.id === sid; }); if (s0) st.unshift(s0); }
  var cur = w && woCur(w);
  return fld(t('step'), '<select id="pfStep" onchange="pfStepCh()">' + sel(st.map(function (s) { return [s.id, tOpt(s.name) + (cur === s ? ' ◀' : '')]; }), sid || (cur && st.indexOf(cur) >= 0 ? cur.id : (st[0] || {}).id), st.length ? null : '—') + '</select>', { req: 1 });
}
function pfEqSel(w, sid, cur) {
  var s = w && (w.steps || []).find(function (x) { return x.id === sid; }) || (w && woCur(w)), l = s && lineOf(s.ln), eqs = l ? l.eqs || [] : [];
  return fld(t('eq'), '<select id="pfEq">' + sel(eqs, cur, eqs.length ? null : '—') + '</select>');
}
function pfWoCh() { var w = byId('wo', val('pfWo')); document.getElementById('pfStepW').innerHTML = pfStepSel(w, ''); pfStepCh(); }
function pfStepCh() { var w = byId('wo', val('pfWo')); document.getElementById('pfEqW').innerHTML = pfEqSel(w, val('pfStep'), ''); }
function prodSave(pid) {
  var p = pid ? byId('prod', pid) : { id: uid('pr'), ok: false };
  var w = byId('wo', val('pfWo')), sid = val('pfStep');
  if (!w || !sid) { toast(t('chooseWork')); return; }
  var st = w.steps.find(function (x) { return x.id === sid; });
  var hrsV = nval('pfHrs'), good = nval('pfGood'), bad = nval('pfBad') || 0, delay = nval('pfDelay') || 0;
  if (!(hrsV > 0) || isNaN(good) || good < 0 || bad < 0 || delay < 0) { toast(t('needNum')); return; }
  if (hrsV > 16) { toast('작업 시간이 너무 깁니다 (16시간 넘음)'); return; }
  if (bad > 0 && (!val('pfBadT') || !val('pfBadA'))) { toast(t('needBadType')); return; }
  if (delay > 0 && !val('pfWhy')) { toast(t('needWhy')); return; }
  var sidStaff = document.getElementById('pfStaff') ? val('pfStaff') : (myStaff() || {}).id, d = document.getElementById('pfDate') ? (val('pfDate') || today()) : (p.date || today());
  if (lineClosed(d, st.ln) && !roleIn('adm')) { toast(t('closedLine')); return; }
  if (pid) chg('prod', pid, '작업일보 고침 ' + (p.good + '→' + good), '');
  p.date = d; p.wo = w.id; p.step = sid; p.stepName = st.name; p.ln = st.ln; p.staff = sidStaff; p.eq = val('pfEq'); p.hrs = hrsV; p.good = good; p.bad = bad;
  p.badType = bad ? val('pfBadT') : ''; p.badAct = bad ? val('pfBadA') : ''; p.delay = delay; p.delayWhy = delay ? val('pfWhy') : ''; p.memo = val('pfMemo'); p.lot = w.lot;
  if (ME.role === 'lead' || roleIn('adm fm')) { if (!p.ok && sidStaff !== ME.staff) { p.ok = true; p.okBy = ME.id; p.okAt = nowIso(); } }
  put('prod', p);
  var sum = stepGood(w, st);
  if (!st.done && sum.g >= w.qty) toast(t('saved') + ' — ' + st.name + ' 양품 합계가 로트 수량(' + w.qty + ')에 닿았습니다. 반장이 공정 완료를 눌러 주세요.');
  else toast(t('saved'));
  go(ME.role === 'wk' ? 'prod' : 'prod/d:' + d);
}
function prodDel(id) { if (!confirm(t('del') + '?')) return; delRow('prod', id, '작업일보 지움'); go('prod'); }
function prodList(d) {
  var lnF = ME.role === 'lead' ? ME.lines : lines().map(function (l) { return l.id; });
  var ps = L('prod').filter(function (p) { return p.date === d && lnF.indexOf(p.ln) >= 0; }).sort(function (a, b) { return a.ln < b.ln ? -1 : a.ln > b.ln ? 1 : a.at < b.at ? -1 : 1; });
  var pend = ps.filter(function (p) { return !p.ok; });
  var h = '<div class="bar"><input type="date" value="' + d + '" onchange="go(\'prod/d:\'+this.value)" style="width:auto"><button class="btn" onclick="go(\'prod/d:' + addDays(d, -1) + '\')">' + ic('back') + '전날</button>' + (d < today() ? '<button class="btn" onclick="go(\'prod/d:' + addDays(d, 1) + '\')">다음날</button>' : '') +
    '<span class="sp"></span><button class="btn" onclick="go(\'prod/new::\')">' + ic('plus') + '대신 입력</button>' + (pend.length && roleIn('lead adm fm') ? '<button class="btn pri" onclick="prodOkAll(\'' + d + '\')">' + ic('check') + '대기 ' + pend.length + '건 모두 승인</button>' : '') +
    '<button class="btn" onclick="prodCsv(\'' + d + '\',\'' + d + '\')">' + ic('down') + 'CSV</button></div>';
  lnF.forEach(function (ln) {
    var lp = ps.filter(function (p) { return p.ln === ln; }), x = dayLine(d, ln), cl = lineClosed(d, ln);
    h += '<div class="card"><h3>' + ic('factory') + esc(lineName(ln)) + ' <span class="sub">' + lp.length + '건 · ' + num(x.hrs) + '시간 · 양품 ' + num(x.good) + ' · 불량 ' + num(x.bad) + '</span>' + (cl ? '<span class="tag ok r">마감함</span>' : '') + '</h3>';
    h += lp.length ? '<div class="tw"><table class="t"><thead><tr><th>작업자</th><th>작업지시·공정</th><th>설비</th><th class="n">시간</th><th class="n">양품</th><th class="n">불량</th><th>멈춤</th><th>메모</th><th>승인</th><th></th></tr></thead><tbody>' + lp.map(function (p) {
      var w = byId('wo', p.wo) || {};
      return '<tr><td><b>' + esc(staffName(p.staff)) + '</b></td><td>' + esc(w.no || '') + ' <span class="sub">' + esc(w.code || '') + '</span><div class="sub">' + esc(p.stepName || '') + '</div></td><td class="sub">' + esc(p.eq || '') + '</td><td class="n">' + num(p.hrs) + '</td><td class="n">' + num(p.good) + '</td><td class="n">' + (p.bad ? '<span class="tag bad">' + num(p.bad) + '</span><div class="sub">' + esc(p.badType) + ' · ' + esc(p.badAct || '') + '</div>' : '0') + '</td><td class="sub">' + (p.delay ? p.delay + '분<br>' + esc(p.delayWhy) : '') + '</td><td class="sub">' + esc(p.memo || '') + '</td><td>' +
        (p.ok ? '<span class="tag ok">승인</span>' : '<span class="tag warn">대기</span>') + '</td><td style="white-space:nowrap">' +
        (cl && !roleIn('adm') ? '' : (p.ok ? (roleIn('lead adm') ? '<button class="btn sm" onclick="prodOk(\'' + p.id + '\',0)">취소</button>' : '') : '<button class="btn sm ok" onclick="prodOk(\'' + p.id + '\',1)">승인</button>') + ' <button class="btn sm" onclick="go(\'prod/edit:' + p.id + '\')">고치기</button>') + '</td></tr>';
    }).join('') + '</tbody></table></div>' : empty('이 날 작업일보가 없습니다');
    h += '</div>';
  });
  return h;
}
function prodOk(id, on) { var p = byId('prod', id); p.ok = !!on; p.okBy = on ? ME.id : ''; p.okAt = on ? nowIso() : ''; put('prod', p); render(); }
function prodOkAll(d) { var lnF = ME.role === 'lead' ? ME.lines : lines().map(function (l) { return l.id; }); var n = 0; L('prod').forEach(function (p) { if (p.date === d && !p.ok && lnF.indexOf(p.ln) >= 0) { p.ok = true; p.okBy = ME.id; p.okAt = nowIso(); p.up = nowIso(); n++; } }); save(); toast(n + '건 승인했습니다'); render(); }
function prodCsv(a, b) {
  var rows = [['날짜', LW(), '작업자사번', '작업자', '작업지시번호', '로트', '품번', '품명', '공정', '설비', '작업시간', '양품', '불량', '불량유형', '불량처리', '멈춘시간(분)', '멈춘이유', '승인', '메모']];
  L('prod').filter(function (p) { return p.date >= a && p.date <= b; }).sort(function (x, y) { return x.date < y.date ? -1 : 1; }).forEach(function (p) { var w = byId('wo', p.wo) || {}, s = staffOf(p.staff) || {}; rows.push([p.date, lineName(p.ln), s.no, s.name, w.no, p.lot || w.lot, w.code, w.name, p.stepName, p.eq, p.hrs, p.good, p.bad, p.badType, p.badAct, p.delay, p.delayWhy, p.ok ? 'Y' : 'N', p.memo]); });
  csvDown('작업일보_' + a + (a !== b ? '_' + b : ''), rows);
}

/* ================= 일일 마감 ================= */
V.close = function (arg) {
  var d = arg || today(), lnF = ME.role === 'lead' ? ME.lines : lines().map(function (l) { return l.id; });
  var h = '<div class="bar"><input type="date" value="' + d + '" onchange="go(\'close/\'+this.value)" style="width:auto"><button class="btn" onclick="go(\'close/' + addDays(d, -1) + '\')">' + ic('back') + '전날</button>' + (d < today() ? '<button class="btn" onclick="go(\'close/' + addDays(d, 1) + '\')">다음날</button>' : '') + '<span class="sp"></span><button class="btn" onclick="window.print()">' + ic('print') + '인쇄</button></div>';
  h += '<div class="note">순서: ① 작업자가 작업일보 입력 → ② 반장이 승인하고 「' + LW() + ' 마감」 → ③ 관리자가 「공장 전체 마감」. 마감한 날은 작업자가 더 고칠 수 없습니다.</div>';
  h += '<div class="grid">';
  lnF.forEach(function (ln) {
    var x = dayLine(d, ln), cl = lineClosed(d, ln), mem = activeStaff().filter(function (s) { return s.ln === ln; }).length;
    var wm = attOfDay(d).filter(function (a) { return a.date === d && a.ln === ln && a.in; }).reduce(function (a, r2) { return a + attCalc(r2).work; }, 0);
    h += '<div class="card"><h3>' + esc(lineName(ln)) + (cl ? ' <span class="tag ok">마감</span>' : '') + '</h3>' +
      '<table class="t"><tbody><tr><td>출근</td><td class="n">' + x.att.in + ' / ' + mem + '명 <span class="sub">(외국인 ' + x.att.fr + ')</span></td></tr><tr><td>작업일보</td><td class="n">' + x.n + '건 · ' + x.nwo + '개 작업지시</td></tr><tr><td>작업 기록 시간</td><td class="n">' + num(x.hrs) + '시간' + (wm ? ' <span class="sub">/ 근무 ' + hrs(wm) + '시간 (' + pct(x.hrs * 60, wm) + '%)</span>' : '') + '</td></tr><tr><td>양품 / 불량</td><td class="n">' + num(x.good) + ' / ' + num(x.bad) + '</td></tr><tr><td>멈춘 시간</td><td class="n">' + num(x.delay) + '분</td></tr><tr><td>승인 대기</td><td class="n">' + (x.pend ? '<span class="tag warn">' + x.pend + '건</span>' : '0') + '</td></tr></tbody></table>' +
      (cl ? '<div class="sub" style="margin-top:8px">' + esc(userName(cl.by)) + ' · ' + cl.at.slice(0, 16).replace('T', ' ') + (cl.memo ? '<br>메모: ' + esc(cl.memo) : '') + '</div>' + (roleIn('adm') && !lineClosed(d, 'all') ? '<button class="btn sm" style="margin-top:8px" onclick="closeUndo(\'' + d + '\',\'' + ln + '\')">마감 풀기</button>' : '')
        : (roleIn('lead adm fm') ? '<div style="margin-top:10px">' + inp('cm_' + ln, '', { ph: '특이사항 (선택)' }) + '<button class="btn pri" style="margin-top:8px;width:100%" onclick="closeLine(\'' + d + '\',\'' + ln + '\')">' + ic('moon') + LW() + ' 마감</button></div>' : '')) + '</div>';
  });
  h += '</div>';
  if (roleIn('adm fm ceo')) {
    var all = dayLine(d, 'all'), ca = lineClosed(d, 'all'), open = lines().filter(function (l) { return dayLine(d, l.id).n && !lineClosed(d, l.id); });
    h += '<div class="card" style="margin-top:14px;border-color:var(--nav)"><h3>' + ic('factory') + '공장 전체 ' + (ca ? '<span class="tag ok">마감</span>' : '') + '</h3><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">' + kpi('출근', all.att.in + '<small>명</small>', '외국인 ' + all.att.fr) + kpi('작업 기록', num(all.hrs) + '<small>시간</small>', all.n + '건') + kpi('양품 / 불량', num(all.good) + '<small>/ ' + num(all.bad) + '</small>', '불량률 ' + pct(all.bad, all.good + all.bad) + '%') + kpi('멈춘 시간', num(all.delay) + '<small>분</small>', '') + '</div>' +
      (ca ? '<div class="sub" style="margin-top:8px">' + esc(userName(ca.by)) + ' · ' + ca.at.slice(0, 16).replace('T', ' ') + (ca.memo ? ' · ' + esc(ca.memo) : '') + '</div>' + (roleIn('adm') ? '<button class="btn sm" style="margin-top:8px" onclick="closeUndo(\'' + d + '\',\'all\')">전체 마감 풀기</button>' : '')
        : (open.length ? '<div class="note w">아직 마감 안 된 ' + LW() + ': ' + open.map(function (l) { return esc(l.name); }).join(', ') + '</div>' : '') + (roleIn('adm') ? '<div class="row" style="margin-top:10px">' + inp('cm_all', '', { ph: '오늘 공장 특이사항 (선택)' }) + '<button class="btn dk" ' + (open.length ? 'disabled' : '') + ' onclick="closeLine(\'' + d + '\',\'all\')">' + ic('moon') + '공장 전체 마감</button></div>' : '')) + '</div>';
  }
  return { title: '일일 마감 · ' + dlabel(d), html: h };
};
function closeLine(d, ln) {
  var x = dayLine(d, ln);
  if (ln !== 'all' && x.pend) { if (!confirm('승인 대기 ' + x.pend + '건이 있습니다. 모두 승인하고 마감할까요?')) return; L('prod').forEach(function (p) { if (p.date === d && p.ln === ln && !p.ok) { p.ok = true; p.okBy = ME.id; p.okAt = nowIso(); } }); x = dayLine(d, ln); }
  put('dclose', { id: 'dc' + d.replace(/-/g, '') + ln, date: d, ln: ln, hrs: x.hrs, good: x.good, bad: x.bad, n: x.n, pend: 0, att: x.att, memo: val('cm_' + ln) });
  toast((ln === 'all' ? '공장 전체' : lineName(ln)) + ' 마감했습니다'); render();
}
function closeUndo(d, ln) { var why = prompt('마감을 푸는 이유'); if (!why) return; delRow('dclose', 'dc' + d.replace(/-/g, '') + ln, '마감 풀기: ' + why); render(); }

/* ================= 월 생산 합산 ================= */
V.month = function (arg) {
  var m = arg || monthOf(today()), ps = L('prod').filter(function (p) { return monthOf(p.date) === m; });
  var sum = function (a) { return a.reduce(function (o, p) { o.h += +p.hrs || 0; o.g += +p.good || 0; o.b += +p.bad || 0; o.d += +p.delay || 0; o.n++; return o; }, { h: 0, g: 0, b: 0, d: 0, n: 0 }); };
  var prevM = (function () { var d = pd(m + '-01'); d.setMonth(d.getMonth() - 1); return ymd(d).slice(0, 7); })(), nextM = (function () { var d = pd(m + '-01'); d.setMonth(d.getMonth() + 1); return ymd(d).slice(0, 7); })();
  var h = '<div class="bar"><input type="month" value="' + m + '" onchange="go(\'month/\'+this.value)" style="width:auto"><button class="btn" onclick="go(\'month/' + prevM + '\')">' + ic('back') + '전달</button>' + (m < monthOf(today()) ? '<button class="btn" onclick="go(\'month/' + nextM + '\')">다음 달</button>' : '') + '<span class="sp"></span><button class="btn" onclick="prodCsv(\'' + m + '-01\',\'' + m + '-31\')">' + ic('down') + '작업일보 전체 CSV</button><button class="btn" onclick="lotCsv(\'' + m + '\')">' + ic('down') + '로트별 공수 CSV</button></div>';
  var T0 = sum(ps), days = Object.keys(ps.reduce(function (o, p) { o[p.date] = 1; return o; }, {})).sort();
  h += '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(190px,1fr))"><div class="card">' + kpi('작업 기록', num(T0.h) + '<small>시간</small>', days.length + '일 · ' + T0.n + '건') + '</div><div class="card">' + kpi('양품', num(T0.g) + '<small>개</small>', '') + '</div><div class="card">' + kpi('불량률', pct(T0.b, T0.g + T0.b) + '<small>%</small>', '불량 ' + num(T0.b) + '개') + '</div><div class="card">' + kpi('멈춘 시간', num(T0.d) + '<small>분</small>', '') + '</div><div class="card">' + kpi('완료 로트', L('wo').filter(function (w) { return w.status === 'done' && monthOf(w.doneAt || '') === m; }).length + '<small>건</small>', '') + '</div></div>';
  // 작업반별
  h += '<div class="card" style="margin-top:14px"><h3>' + LW() + '별</h3><div class="tw"><table class="t"><thead><tr><th>' + LW() + '</th><th class="n">작업일</th><th class="n">기록 시간</th><th class="n">양품</th><th class="n">불량</th><th class="n">불량률</th><th class="n">멈춘 시간(분)</th></tr></thead><tbody>' +
    lines().map(function (l) { var a = ps.filter(function (p) { return p.ln === l.id; }), s2 = sum(a), dd = Object.keys(a.reduce(function (o, p) { o[p.date] = 1; return o; }, {})).length; return '<tr><td><b>' + esc(l.name) + '</b></td><td class="n">' + dd + '</td><td class="n">' + num(s2.h) + '</td><td class="n">' + num(s2.g) + '</td><td class="n">' + num(s2.b) + '</td><td class="n">' + pct(s2.b, s2.g + s2.b) + '%</td><td class="n">' + num(s2.d) + '</td></tr>'; }).join('') +
    '<tr class="sum"><td>합계</td><td class="n">' + days.length + '</td><td class="n">' + num(T0.h) + '</td><td class="n">' + num(T0.g) + '</td><td class="n">' + num(T0.b) + '</td><td class="n">' + pct(T0.b, T0.g + T0.b) + '%</td><td class="n">' + num(T0.d) + '</td></tr></tbody></table></div></div>';
  // 로트별 투입 공수
  var byWo = {}; ps.forEach(function (p) { (byWo[p.wo] = byWo[p.wo] || []).push(p); });
  h += '<div class="card"><h3>로트별 투입 공수 <span class="sub">원가 계산 기초자료</span></h3><div class="tw"><table class="t"><thead><tr><th>작업지시</th><th>품번·품명</th><th class="n">수량</th><th class="n">이번 달 시간</th><th class="n">누적 시간</th><th class="n">계획 시간</th><th class="n">개당 시간</th><th class="n">불량</th></tr></thead><tbody>' +
    Object.keys(byWo).map(function (id) { var w = byId('wo', id) || {}, s2 = sum(byWo[id]), tot = woHrs(w), plan = (w.steps || []).reduce(function (a, s) { return a + (s.plan || 0); }, 0); return '<tr style="cursor:pointer" onclick="go(\'work/' + id + '\')"><td><b>' + esc(w.no || '') + '</b></td><td>' + esc((w.code || '') + ' ' + (w.name || '')) + '</td><td class="n">' + num(w.qty) + '</td><td class="n">' + num(s2.h) + '</td><td class="n">' + num(tot) + '</td><td class="n">' + num(plan) + (plan && tot > plan ? ' <span class="tag bad">초과</span>' : '') + '</td><td class="n">' + num(w.qty ? tot / w.qty : 0) + '</td><td class="n">' + num(s2.b) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  // 불량 유형 · 멈춘 이유 · 설비
  var grp = function (key, valf) { var o = {}; ps.forEach(function (p) { var k = p[key]; if (!k) return; o[k] = (o[k] || 0) + valf(p); }); return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); };
  var bars = function (arr, unit) { var mx = arr.length ? arr[0][1] : 1; return arr.length ? arr.map(function (x) { return '<div style="margin:6px 0"><div class="row" style="justify-content:space-between"><span>' + esc(x[0]) + '</span><b>' + num(x[1]) + unit + '</b></div><div class="pb"><i style="width:' + pct(x[1], mx) + '%"></i></div></div>'; }).join('') : empty('기록 없음'); };
  h += '<div class="grid"><div class="card"><h3>불량 유형</h3>' + bars(grp('badType', function (p) { return +p.bad || 0; }), '개') + '</div><div class="card"><h3>멈춘 이유</h3>' + bars(grp('delayWhy', function (p) { return +p.delay || 0; }), '분') + '</div><div class="card"><h3>설비별 작업 기록</h3>' + bars(grp('eq', function (p) { return +p.hrs || 0; }), '시간') + '</div></div>';
  // 날짜별
  h += '<div class="card" style="margin-top:14px"><h3>날짜별 작업 기록 시간</h3><div class="tw"><table class="t"><thead><tr><th>날짜</th>' + lines().map(function (l) { return '<th class="n">' + esc(l.name) + '</th>'; }).join('') + '<th class="n">합계</th><th class="n">불량</th><th>마감</th></tr></thead><tbody>' +
    days.map(function (d) { var a = ps.filter(function (p) { return p.date === d; }); return '<tr style="cursor:pointer" onclick="go(\'close/' + d + '\')"><td>' + dlabel(d) + '</td>' + lines().map(function (l) { return '<td class="n">' + num(sum(a.filter(function (p) { return p.ln === l.id; })).h) + '</td>'; }).join('') + '<td class="n"><b>' + num(sum(a).h) + '</b></td><td class="n">' + num(sum(a).b) + '</td><td>' + (lineClosed(d, 'all') ? '<span class="tag ok">마감</span>' : '<span class="tag">-</span>') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  return { title: '월 생산 합산 · ' + m, html: h };
};
function lotCsv(m) {
  var rows = [['월', '작업지시번호', '로트', '품번', '품명', '고객', '수량', '이번달시간', '누적시간', '계획시간', '양품', '불량']], byWo = {};
  L('prod').filter(function (p) { return monthOf(p.date) === m; }).forEach(function (p) { var o = byWo[p.wo] = byWo[p.wo] || { h: 0, g: 0, b: 0 }; o.h += +p.hrs || 0; o.g += +p.good || 0; o.b += +p.bad || 0; });
  Object.keys(byWo).forEach(function (id) { var w = byId('wo', id) || {}, o = byWo[id]; rows.push([m, w.no, w.lot, w.code, w.name, custName(w.cust), w.qty, o.h, woHrs(w), (w.steps || []).reduce(function (a, s) { return a + (s.plan || 0); }, 0), o.g, o.b]); });
  csvDown('로트별공수_' + m, rows);
}
