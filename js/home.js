// 팩토리ONE © 2026 이상호 — 첫 화면: 작업자·반장(내 작업) / 관리자·공장장·대표(업무 현황)
'use strict';
V.home = function () {
  if (ME.role === 'wk') return { title: t('nav_home'), html: homeBanner() + favRow() + wkHome() };
  if (ME.role === 'lead') return { title: t('nav_home'), html: homeBanner() + favRow() + leadPanel().replace('margin:24px 0 10px', 'margin:4px 0 10px') + '<h2 style="font-size:18px;margin:24px 0 10px">내 작업</h2>' + wkHome() };   // 반장: 내 작업반을 먼저
  var hh = typeof M6 !== 'undefined' ? homeTop() : homeBanner() + favRow() + mgrHome();   // 2026-12-20 역할별: 알림 → 오늘 숫자(접힘) → 메뉴 6칸
  setTimeout(voiceAuto, 600);
  return { title: '업무 현황', html: hh };
};
// 첫 화면 맨 위 이름 띠 (예: OO정밀 팩토리)
function homeBanner() {
  var d = today();
  return '<div class="hbn"><div class="mk">' + ic('factory') + '</div><div class="tx"><b>' + esc(brandName()) + '</b><span>' + dlabel(d) + ' · ' + nowHM() + (S.co.addr ? ' · ' + esc(S.co.addr) : '') + '</span></div><div class="who2">' + esc(ME.name) + '<small>' + t('role_' + ME.role) + '</small></div></div>';
}
function LW() { return S.co.lineWord || '라인'; }

/* ---------- 출퇴근 단추 ---------- */
function clockCard() {
  var s = myStaff(); if (!s) return '<div class="note w">직원 정보와 연결되지 않은 계정입니다. 관리자에게 알려 주세요.</div>';
  var o = attOpen(s.id), d = attOn(s.id, today());
  if (o) return '<button class="big-btn out" onclick="clockOut()">' + ic('logout') + '<span>' + t('clockOut') + '<small>' + t('inAt', { t: tm(o.in) }) + ' · ' + t('clockOutHint') + '</small></span></button>';
  if (d && d.out) { var c = attCalc(d); return '<button class="big-btn done" disabled>' + ic('check') + '<span>' + t('doneToday') + '<small>' + t('inAt', { t: tm(d.in) }) + ' · ' + t('outAt', { t: tm(d.out) }) + ' · ' + t('workTime') + ' ' + hmTxt(c.work) + (c.ot ? ' · ' + t('overtime') + ' ' + hmTxt(c.ot) : '') + '</small></span></button>'; }
  return '<button class="big-btn in" onclick="clockIn()">' + ic('login') + '<span>' + t('clockIn') + '<small>' + t('clockInHint') + '</small></span></button>';
}
function clockIn() {
  var s = myStaff(); if (!s) return;
  if (attOpen(s.id)) { toast(t('alreadyIn')); return; }
  var d = today(), ex = attOn(s.id, d);
  if (ex && ex.out) { toast(t('doneToday')); return; }
  put('att', { id: 'at' + d.replace(/-/g, '').slice(2) + s.id.slice(1), staff: s.id, date: d, ln: s.ln || '', in: isoNow() });
  toast(t('recorded') + ' · ' + t('inAt', { t: nowHM() })); render();
}
function clockOut() {
  var s = myStaff(), o = s && attOpen(s.id); if (!o) return;
  if (!confirm(t('confirmOut'))) return;
  o.out = isoNow(); put('att', o);
  toast(t('recorded') + ' · ' + t('outAt', { t: nowHM() })); render();
}

/* ---------- 작업지시(금형) 도구 ---------- */
function woCur(w) { return (w.steps || []).find(function (s) { return !s.done; }) || null; }
function woHrs(w, stepId) { return prodOfWo(w.id).filter(function (p) { return !stepId || p.step === stepId; }).reduce(function (a, p) { return a + (+p.hrs || 0); }, 0); }
function woPct(w) {
  var st = w.steps || []; if (!st.length) return w.status === 'done' ? 100 : 0;
  var tot = 0, got = 0;
  st.forEach(function (s) { var pl = s.plan || 4; tot += pl; got += s.done ? pl : Math.min(pl * 0.95, woHrs(w, s.id)); });
  return Math.round(got / tot * 100);
}
function woDday(w) { var n = dayDiff(today(), w.due); return n < 0 ? '<span class="tag bad">납기 ' + (-n) + '일 지남</span>' : n <= 7 ? '<span class="tag warn">D-' + n + '</span>' : '<span class="tag">D-' + n + '</span>'; }
function woRisk(w) { if (w.status === 'done') return false; var n = dayDiff(today(), w.due); if (n < 0) return true; var p = woPct(w); return n <= 7 && p < 80 || n <= 14 && p < 55; }
function stepLabel(s) { return s ? tOpt(s.name) + (s.ln === 'OUT' ? ' (' + (useLang() ? 'OUT' : '외주') + ')' : '') : (useLang() ? t('done') : '완료'); }
function stepsBar(w) {
  return '<div style="display:flex;gap:2px;margin:6px 0 2px">' + (w.steps || []).map(function (s) {
    var cur = woCur(w) === s, h = woHrs(w, s.id);
    return '<div title="' + esc(s.name) + (s.plan ? ' · ' + num(h) + '/' + s.plan + '시간' : '') + '" style="flex:' + Math.max(1, s.plan || 4) + ';height:9px;border-radius:2px;background:' + (s.done ? 'var(--ok)' : cur ? 'var(--acc)' : '#E3E2DC') + '"></div>';
  }).join('') + '</div>';
}
function secHide(x) { return !!(S.co.opts && S.co.opts.sec && x && x.sec === '대외비' && ME && ME.role === 'wk'); }
function woTitle(w) { return secHide(w) ? esc(w.code || w.no) : esc(w.code ? w.code + ' ' + w.name : w.name); }
function woName(id) { var w = byId('wo', id); return w ? esc(w.no) + ' ' + woTitle(w) : esc(id); }
function custName(id) { var c = byId('cust', id); return c ? c.name : (id || ''); }

/* ---------- 작업자 첫 화면 ---------- */
function myTasks() {   // 내 작업반에서 지금 할 수 있는 공정 (진행 중 작업지시, 납기 순)
  var s = myStaff(), lns = myLines(); if (!s) return [];
  var out = [];
  L('wo').filter(function (w) { return w.status === 'run'; }).forEach(function (w) {
    var c = woCur(w); if (c && lns.indexOf(c.ln) >= 0) out.push({ w: w, s: c });
  });
  return out.sort(function (a, b) { return a.w.due < b.w.due ? -1 : 1; });
}
function wkHome() {
  var s = myStaff(), h = '<div class="sub" style="margin-bottom:10px">' + t('hello', { name: esc(ME.name) }) + ' · ' + dlabel(today()) + (s && s.ln ? ' · ' + esc(lineName(s.ln)) : '') + '</div>';
  h += clockCard();
  if (typeof wkSafetyCard === 'function') h += wkSafetyCard();
  if (s && s.foreign && s.stayExp && expSoon(s.stayExp)) h += '<div class="note w" style="margin-top:12px">' + t('stayExp') + ': <b>' + s.stayExp + '</b> (' + t('daysLeft', { n: dayDiff(today(), s.stayExp) }) + ')</div>';
  var tk = myTasks(), mine = L('prod').filter(function (p) { return p.date === today() && s && p.staff === s.id; });
  var myH = mine.reduce(function (a, p) { return a + (+p.hrs || 0); }, 0);
  h += '<div class="card" style="margin-top:14px"><h3>' + ic('list') + t('todayWork') + '<span class="r sub">' + t('entered') + ' ' + num(myH) + t('hours') + '</span></h3>';
  if (!tk.length) h += empty(t('noWork'));
  tk.forEach(function (x) {
    var w = x.w, st = x.s, hh = woHrs(w, st.id), closed = lineClosed(today(), st.ln);
    h += '<div class="li"><div class="x"><b>' + esc(w.no) + ' · ' + stepLabel(st) + '</b><span class="sub">' + woTitle(w) + ' · ' + num(w.qty) + t('pcs') + (w.sec === '대외비' ? ' <span class="tag bad">' + t('secret') + '</span>' : '') + '</span>' +
      '<span class="sub">' + t('dueDate') + ' ' + w.due + ' · ' + num(hh) + ' / ' + num(st.plan) + t('hours') + '</span><div class="pb"><i style="width:' + Math.min(100, pct(hh, st.plan || 1)) + '%"></i></div></div>' +
      (closed ? '<span class="tag">' + t('done') + '</span>' : '<button class="btn pri" onclick="go(\'prod/new:' + w.id + ':' + st.id + '\')">' + ic('pen') + t('enterResult') + '</button>') + '</div>';
  });
  h += '</div>';
  var un = L('notice').filter(function (n) { return noticeFor(n) && !readOf(n) && targetUsers(n).some(function (u) { return u.id === ME.id; }) && (n.kind !== 'order' || !n.due || n.due >= addDays(today(), -3)); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  h += '<div class="card"><h3>' + ic('mega') + t('notices') + (un.length ? ' <span class="tag bad">' + t('unread') + ' ' + un.length + '</span>' : '') + '<a class="r" onclick="go(\'notice\')" style="cursor:pointer">' + t('check') + '</a></h3>';
  h += un.length ? un.slice(0, 4).map(noticeLine).join('') : empty(t('noNotice'));
  h += '</div>';
  var tl = function (r, ico, lb, n, soon) { return '<div class="tile' + (soon ? ' soon' : '') + (r === 'att' || r === 'req' ? ' t2' : '') + '" onclick="' + (soon ? 'toast(\'' + esc(t('soon')) + '\')' : 'go(\'' + r + '\')') + '">' + ic(ico) + '<span>' + lb + '</span>' + (n ? '<span class="n">' + n + '</span>' : '') + (soon ? '<span class="sub">' + t('soon') + '</span>' : '') + '</div>'; };
  h += '<div class="tiles" style="margin-top:14px">' + tl('att', 'clock', t('nav_att')) + tl('prod', 'box', t('nav_prod')) + tl('notice', 'mega', t('nav_notice'), un.length) +
    tl('req', 'cart', t('matReq')) + tl('', 'shield', t('safety'), 0, 1) + tl('', 'wrench', t('breakdown'), 0, 1) + '</div>';
  return h;
}
/* ---------- 관리자·공장장·대표 첫 화면 (2026-12-20): 알림 바로 밑에 「오늘 숫자 · 자세히 보기」 한 줄을 접어 두고, 역할에 맞게 6칸 순서를 바꿈 ---------- */
var HOME_ORDER = { ceo: ['01', '02', '04', '03', '05', '06'], fm: ['02', '04', '03', '01', '05', '06'], adm: ['01', '02', '03', '04', '05', '06'] };
function homeFirst() {   // 실제 회사로 처음 시작했을 때 「처음 할 일」 (다 하면 사라짐, 체험 자료에서는 안 보임)
  if (S.demo || ['adm', 'ceo'].indexOf(ME.role) < 0 || localStorage.getItem('fo-first-hide') === '1') return '';
  var bk = typeof NAS !== 'undefined' && NAS.info && NAS.info.backup;
  var st = [
    ['회사 정보 넣기 (상호·대표·사업자번호·주소)', !!(S.co.bizNo && S.co.ceo), "go('setup/co')"],
    [LW() + '·설비 이름 우리 회사에 맞추기', !!S.co.lineOk, "S.co.lineOk = 1; save(); go('setup/line')"],
    ['국세청 간이세액표 넣기 (안 넣으면 소득세 0원)', !!byId('taxtbl', 'taxtbl'), "go('pay/rate')"],
    ['직원 넣기 (엑셀 붙여 넣기)', L('staff').length > 1, "IMP.kind = 'staff'; go('import')"],
    ['거래처·품목 넣기', L('cust').length > 0 && L('item').length > 0, "IMP.kind = L('cust').length ? 'item' : 'cust'; go('import')"],
    ['기초재고 넣기', L('stockio').length > 0, "IMP.kind = 'base'; go('import')"],
    ['NAS 백업이 한 번 되었는지 보기', !!bk, "go('setup/net')"]
  ], n = st.filter(function (x) { return x[1]; }).length;
  if (n === st.length) return '';
  return '<div class="card" data-nofold style="border:2px solid var(--pri,#1E2A38)"><h3>처음 할 일 <span class="sub">' + n + ' / ' + st.length + ' 끝남</span></h3>' +
    '<div class="sub" style="margin-bottom:6px">위에서부터 차례로 하세요. 끝낸 것은 저절로 체크됩니다. 기존 장부·급여는 시범 기간 동안 그대로 같이 씁니다.</div>' +
    st.map(function (x, i) { return '<div class="row" style="padding:4px 0;border-top:1px solid #e5e7eb"><b style="width:22px">' + (x[1] ? '✓' : (i + 1)) + '</b><span style="flex:1' + (x[1] ? ';color:#6b7280;text-decoration:line-through' : '') + '">' + esc(x[0]) + '</span>' + (x[1] ? '' : '<button class="btn sm" onclick="' + x[2] + '">하러 가기</button>') + '</div>'; }).join('') +
    '<div style="text-align:right;margin-top:6px"><button class="btn sm" onclick="localStorage.setItem(\'fo-first-hide\', \'1\'); render()">이 목록 숨기기</button></div></div>';
}
function homeTop() {
  var keep = M6.CATS, ord = HOME_ORDER[ME.role] || HOME_ORDER.adm, m;
  M6.CATS = ord.map(function (k) { return keep.find(function (c) { return c[0] === k; }); }).filter(Boolean);
  try { m = M6.html(); } finally { M6.CATS = keep; }
  var i = m.indexOf('<div class="m6g">'), open = localStorage.getItem('fo-low-open') === '1';
  var low = '<div class="m6bar calm m6lowbar" onclick="homeLowTog()"><b>오늘 공장 현황</b><span>작업지시 · 작업 기록 · 불량률 · 출근 · 챙길 일</span><em id="m6lowtog">' + (open ? '접기 ▲' : '펴기 ▼') + '</em></div>' +
    '<div id="m6lowbox" class="m6low"' + (open ? '' : ' hidden') + '>' + mgrHome() + '</div>';
  return homeFirst() + m.slice(0, i) + low + m.slice(i);
}
function homeLowTog() { var b = document.getElementById('m6lowbox'); if (!b) return; b.hidden = !b.hidden; localStorage.setItem('fo-low-open', b.hidden ? '0' : '1'); document.getElementById('m6lowtog').textContent = b.hidden ? '펴기 ▼' : '접기 ▲'; }
function lineClosed(d, ln) { return L('dclose').find(function (x) { return x.date === d && x.ln === ln; }) || null; }

/* ---------- 반장: 내 작업반 ---------- */
function leadPanel() {
  var d = today(), h = '<h2 style="font-size:18px;margin:24px 0 10px">내 ' + LW() + ' 관리</h2>';
  (ME.lines || []).forEach(function (ln) {
    var x = dayLine(d, ln), cl = lineClosed(d, ln), mem = activeStaff().filter(function (s) { return s.ln === ln; });
    var inIds = attOfDay(d).filter(function (a) { return a.date === d && a.in; }).map(function (a) { return a.staff; });
    var absent = mem.filter(function (s) { return inIds.indexOf(s.id) < 0; });
    var wait = L('wo').filter(function (w) { var c = woCur(w); return w.status === 'run' && c && c.ln === ln; });
    h += '<div class="card"><h3>' + ic('factory') + esc(lineName(ln)) + (cl ? ' <span class="tag ok">마감함</span>' : '') + '</h3>' +
      '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">' +
      kpi('오늘 작업 기록', num(x.hrs) + '<small>시간</small>', x.n + '건 · 작업지시 ' + x.nwo + '건') +
      kpi('양품 / 불량', num(x.good) + '<small>/ ' + num(x.bad) + '</small>', '멈춘 시간 ' + num(x.delay) + '분') +
      kpi('승인 대기', x.pend + '<small>건</small>', x.pend ? '<a style="cursor:pointer" onclick="go(\'prod\')">승인하러 가기</a>' : '없음') +
      kpi('출근', x.att.in + '<small>/ ' + mem.length + '명</small>', '외국인 ' + x.att.fr + '명') + '</div>' +
      (absent.length ? '<div class="sub" style="margin-top:8px">미출근: ' + absent.map(function (s) { return esc(s.name); }).join(', ') + '</div>' : '') +
      '<div class="sub" style="margin-top:8px">이 ' + LW() + '에서 할 공정 ' + wait.length + '건: ' + wait.slice(0, 5).map(function (w) { return esc(w.no) + '(' + esc(woCur(w).name) + ')'; }).join(', ') + '</div>' +
      '<div class="row" style="margin-top:12px"><button class="btn" onclick="go(\'work\')">' + ic('list') + '작업지시</button><button class="btn" onclick="go(\'prod\')">' + ic('check') + '실적 승인</button><button class="btn' + (cl ? '' : ' pri') + '" onclick="go(\'close\')">' + ic('moon') + '일일 마감</button><button class="btn" onclick="noticeNew(\'order\')">' + ic('mega') + LW() + ' 지시</button></div></div>';
  });
  return h;
}
function kpi(label, big, sub2) { return '<div><div class="sub">' + label + '</div><div class="kp">' + big + '</div><div class="sub">' + (sub2 || '') + '</div></div>'; }

/* ---------- 관리자·공장장·대표: 업무 현황 ---------- */
function mgrHome() {
  var d = today(), all = dayLine(d, 'all'), act = activeStaff(), frAll = act.filter(function (s) { return s.foreign; }).length;
  var inRows = attOfDay(d).filter(function (a) { return a.date === d && a.in; }), inIds = inRows.map(function (a) { return a.staff; });
  var inFr = inRows.filter(function (a) { var s = staffOf(a.staff); return s && s.foreign; }).length;
  var mon = monthOf(d), mp = L('prod').filter(function (p) { return monthOf(p.date) === mon; }), mg = 0, mb = 0, mh = 0;
  mp.forEach(function (p) { mg += +p.good || 0; mb += +p.bad || 0; mh += +p.hrs || 0; });
  var run = L('wo').filter(function (w) { return w.status === 'run'; }), risk = run.filter(woRisk);
  var workMin = inRows.reduce(function (a, r2) { var c = attCalc(r2); return a + (c.open ? Math.max(0, Math.min(480, (Date.now() - dt(r2.in)) / 60000 - (new Date().getHours() >= 13 ? 60 : 0))) : c.work); }, 0);
  var h = '';
  h += '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">' +
    '<div class="card">' + kpi('진행 중 작업지시', run.length + '<small>건</small>', (risk.length ? '<span class="tag bad">납기 위험 ' + risk.length + '</span> ' : '') + '대기 ' + L('wo').filter(function (w) { return w.status === 'wait'; }).length + '건') + '</div>' +
    '<div class="card">' + kpi('오늘 작업 기록', num(all.hrs) + '<small>시간</small>', '근무 ' + hrs(workMin) + '시간 중 기록률 ' + pct(all.hrs * 60, workMin) + '% · ' + all.n + '건') + '</div>' +
    '<div class="card">' + kpi('불량률 (이번 달)', pct(mb, mg + mb) + '<small>%</small>', '양품 ' + num(mg) + ' · 불량 ' + num(mb) + ' · 오늘 불량 ' + num(all.bad)) + '</div>' +
    '<div class="card">' + kpi('출근 인원', inRows.length + '<small>/ ' + (act.length - 1) + '명</small>', '내국인 ' + (inRows.length - inFr) + ' · 외국인 ' + inFr + ' (외국인 재직 ' + frAll + ')') + '</div></div>';

  var kpiH = h; h = '';   // (2026-12-10) 관리자 운영: 숫자 → 챙길 일 → 진행표 순서로 한눈에
  // 금형 진행표
  var wl = L('wo').filter(function (w) { return w.status !== 'done' || w.doneAt >= addDays(d, -7); }).sort(function (a, b) { return a.due < b.due ? -1 : 1; });
  h += '<div class="card" style="margin-top:14px"><h3>' + ic('list') + '작업지시 진행표 (납기 순)<a class="r" style="cursor:pointer" onclick="go(\'work\')">작업지시 →</a></h3><div class="tw"><table class="t"><thead><tr><th>번호</th><th>품번·품명</th><th>고객</th><th>납기</th><th>지금 공정</th><th style="min-width:160px">공정 진행</th><th class="n">진행률</th><th class="n">투입/계획(시간)</th></tr></thead><tbody>' +
    wl.map(function (w) { var c = woCur(w), plan = (w.steps || []).reduce(function (a, s) { return a + (s.plan || 0); }, 0); return '<tr style="cursor:pointer" onclick="go(\'work/' + w.id + '\')"><td><b>' + esc(w.no) + '</b></td><td>' + esc(w.code || '') + ' ' + esc(w.name) + (w.sec === '대외비' ? ' <span class="tag bad">대외비</span>' : '') + '<div class="sub">' + esc(w.kind || '') + ' · ' + num(w.qty) + '개 · 로트 ' + esc(w.lot || '') + '</div></td><td class="sub">' + esc(custName(w.cust)) + '</td><td>' + w.due + '<br>' + (w.status === 'done' ? '<span class="tag ok">완료</span>' : w.status === 'wait' ? '<span class="tag">대기</span>' : woDday(w)) + '</td><td>' + (c ? esc(c.name) + '<div class="sub">' + (c.ln === 'OUT' ? '외주' : esc(lineName(c.ln))) + '</div>' : '-') + '</td><td>' + stepsBar(w) + '</td><td class="n">' + woPct(w) + '%' + (woRisk(w) ? '<br><span class="tag bad">위험</span>' : '') + '</td><td class="n">' + num(woHrs(w)) + ' / ' + num(plan) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';

  // 작업반별 오늘
  h += '<div class="card"><h3>' + ic('factory') + LW() + '별 오늘<a class="r" style="cursor:pointer" onclick="go(\'close\')">일일 마감 →</a></h3><div class="tw"><table class="t"><thead><tr><th>' + LW() + '</th><th class="n">출근</th><th class="n">작업 기록(시간)</th><th class="n">기록 건수</th><th class="n">양품</th><th class="n">불량</th><th class="n">멈춘 시간</th><th class="n">승인 대기</th><th>마감</th></tr></thead><tbody>';
  lines().forEach(function (l) {
    var x = dayLine(d, l.id), mem = act.filter(function (s) { return s.ln === l.id; }).length, cl = lineClosed(d, l.id);
    h += '<tr><td><b>' + esc(l.name) + '</b></td><td class="n">' + x.att.in + '/' + mem + '</td><td class="n">' + num(x.hrs) + '</td><td class="n">' + x.n + '</td><td class="n">' + num(x.good) + '</td><td class="n">' + num(x.bad) + '</td><td class="n">' + num(x.delay) + '분</td><td class="n">' + (x.pend ? '<span class="tag warn">' + x.pend + '</span>' : '0') + '</td><td>' + (cl ? '<span class="tag ok">마감</span>' : '<span class="tag">진행 중</span>') + '</td></tr>';
  });
  h += '</tbody></table></div></div>';

  var midH = h; h = '';
  // 챙길 일 · 만료 임박
  var todo = [], yd = prevWorkday(d);
  var openOld = L('att').filter(function (a) { return a.in && !a.out && a.date < d; });
  if (openOld.length) todo.push(['warn', '퇴근 기록 없음 ' + openOld.length + '건', openOld.slice(0, 4).map(function (a) { return staffName(a.staff) + ' ' + a.date; }).join(', '), 'att/' + openOld[0].date]);
  var absent = act.filter(function (s) { return s.pos !== '대표' && inIds.indexOf(s.id) < 0; });
  if (absent.length && new Date().getHours() >= 9) todo.push(['', '오늘 미출근 ' + absent.length + '명', absent.slice(0, 6).map(function (s) { return s.name; }).join(', ') + (absent.length > 6 ? ' 외' : ''), 'att']);
  risk.forEach(function (w) { todo.push(['bad', '납기 위험: ' + w.no, w.name + ' · 납기 ' + w.due + ' · 진행 ' + woPct(w) + '%', 'work/' + w.id]); });
  if (yd) { var ycl = lines().filter(function (l) { return dayLine(yd, l.id).n && !lineClosed(yd, l.id); }); if (ycl.length) todo.push(['warn', yd + ' 마감 안 된 ' + LW(), ycl.map(function (l) { return l.name; }).join(', '), 'close/' + yd]); if (!lineClosed(yd, 'all') && dayLine(yd, 'all').n) todo.push(['', yd + ' 공장 전체 마감 전', LW() + ' 마감이 끝나면 관리자가 전체 마감', 'close/' + yd]); }
  var lowN = typeof stockLow === 'function' ? stockLow().length : 0;
  if (lowN) todo.push(['warn', '안전재고 미달 자재 ' + lowN + '개', '발주 추천 목록에서 바로 발주서를 만들 수 있습니다', 'buy/rec']);
  var mq = L('matreq').filter(function (m) { return m.status === 'req'; });
  if (mq.length) todo.push(['', '현장 자재 요청 ' + mq.length + '건', mq.map(function (m) { var it = byId('item', m.item); return (it ? it.name + ' ' + it.spec : '') + ' ' + m.qty; }).join(', '), 'req']);
  L('fwork').filter(function (w) { return !w.done && dayDiff(d, w.due) <= 14; }).forEach(function (w) { todo.push([dayDiff(d, w.due) <= 7 ? 'bad' : 'warn', '외국인 업무: ' + w.kind, staffName(w.staff) + ' · 기한 ' + w.due + ' (' + dayDiff(d, w.due) + '일)', 'foreign/task']); });
  var noIns = L('fins').filter(function (f) { return !f.joined && (staffOf(f.staff) || {}).status !== 'off'; });
  var calS = L('item').filter(function (i) { return i.kind === '측정구' && i.calDue && dayDiff(d, i.calDue) <= (S.cfg.calWarn || 30); });
  if (calS.length) todo.push([calS.some(function (i) { return i.calDue < d; }) ? 'bad' : 'warn', '측정구 교정 기한 ' + calS.length + '개', calS.slice(0, 4).map(function (i) { return i.name + ' ' + i.calDue; }).join(', '), 'stock/cal']);
  var secS = secDueList().filter(function (x) { return dayDiff(d, x.d) <= 30; });
  if (secS.length) todo.push(['warn', '보안교육·서약 갱신 ' + secS.length + '건', secS.slice(0, 5).map(function (x) { return x.s.name + '(' + x.k + ')'; }).join(', '), 'staff/f:sec']);
  if (typeof openLines === 'function') {
    var shr = L('ship').filter(function (x) { return x.status === 'ready'; });
    if (shr.length) todo.push([shr.some(function (x) { return !x.insp; }) ? 'warn' : '', '출하 준비 ' + shr.length + '건 (검사·확정)', shr.slice(0, 4).map(function (x) { return x.no + ' ' + (custOf(x.cust).name || ''); }).join(', '), 'sales/ship']);
    var sLate = openLines().filter(function (x) { return x.l.due < d; });
    if (sLate.length) todo.push(['bad', '수주 납기 지남 ' + sLate.length + '건', sLate.slice(0, 3).map(function (x) { return x.l.code + ' ' + (custOf(x.so.cust).name || ''); }).join(', '), 'sales/due']);
    var noWo = openLines().filter(function (x) { return lineRisk(x) === 'nowo'; });
    if (noWo.length) todo.push(['warn', '작업지시 안 만든 수주 ' + noWo.length + '줄', noWo.slice(0, 3).map(function (x) { return x.l.code + ' 납기 ' + x.l.due; }).join(', '), 'sales/due']);
  }
  var noCt = act.filter(function (s) { return typeof ctNeed === 'function' && ctNeed(s) && !s.ctSign; });
  if (noCt.length) todo.push(['warn', '근로계약서 없음 ' + noCt.length + '명', noCt.slice(0, 6).map(function (s) { return s.name; }).join(', ') + (noCt.length > 6 ? ' 외' : '') + ' — 한꺼번에 인쇄할 수 있습니다', 'staff/f:ct']);
  var bk = typeof bakTodo === 'function' && bakTodo(); if (bk) todo.push(bk);
  if (typeof soTodo === 'function') soTodo().forEach(function (x) { todo.push(x); });
  if (typeof alertTodo === 'function') try { alertTodo().forEach(function (x) { todo.push(x); }); } catch (e) { }
  var stN = typeof stIsDoc === 'function' ? L('arch').filter(function (x) { return stIsDoc(x) && (x.st || 'new') === 'new'; }).length : 0;
  if (stN) todo.push(['warn', '거래명세서 미처리 ' + stN + '건', '확인 → 발주서 대조 → 입고 처리', 'stmt']);
  if (noIns.length) todo.push(['bad', '보험 미가입 ' + noIns.length + '건', noIns.map(function (f) { return staffName(f.staff) + '(' + f.kind + ')'; }).join(', '), 'foreign/ins']);
  HOME_TODO = todo;
  h += '<div class="g2"><div class="card"><h3>' + ic('check') + '오늘 챙길 일' + (VOICE_OK ? '<a class="r" style="cursor:pointer" onclick="voiceBrief(1)" title="중요한 일을 소리로 읽어 줍니다">' + ic('play') + '소리로 듣기</a>' : '') + '</h3>' + (todo.length ? todo.map(function (x) { return '<div class="li" style="cursor:pointer" onclick="go(\'' + x[3] + '\')"><span class="tag ' + x[0] + '">' + (x[0] === 'bad' ? '급함' : x[0] === 'warn' ? '확인' : '참고') + '</span><div class="x"><b>' + esc(x[1]) + '</b><span class="sub">' + esc(x[2]) + '</span></div></div>'; }).join('') : empty('지금 챙길 일이 없습니다')) + '</div>';
  var ex = expList().filter(function (x) { return dayDiff(d, x.d) <= alertDays()[0]; });
  h += '<div class="card"><h3>' + ic('globe') + '체류·고용허가·계약 만료 임박<a class="r" style="cursor:pointer" onclick="go(\'foreign\')">외국인 직원 →</a></h3>' + (ex.length ? '<div class="tw"><table class="t"><tbody>' + ex.slice(0, 8).map(function (x) { return '<tr style="cursor:pointer" onclick="go(\'staff/' + x.s.id + '\')"><td><b>' + esc(x.s.name) + '</b><div class="sub">' + esc(lineName(x.s.ln)) + (x.s.visa ? ' · ' + esc(x.s.visa) : '') + '</div></td><td>' + x.k + '</td><td>' + x.d + '</td><td>' + expTag(x.d) + '</td></tr>'; }).join('') + '</tbody></table></div>' : empty(alertDays()[0] + '일 안에 만료되는 사람이 없습니다')) + '<div class="sub" style="margin-top:6px">알림: ' + alertDays().join('·') + '일 전 (기본 설정에서 바꿈)</div></div></div>';

  h = kpiH + h + midH;
  var ns = L('notice').filter(function (n) { return !n.until || n.until >= addDays(d, -7); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 5);
  h += '<div class="g2" style="margin-top:14px"><div class="card"><h3>' + ic('mega') + '공지 읽음 현황<a class="r" style="cursor:pointer" onclick="go(\'notice\')">공지·지시 →</a></h3>' + (ns.length ? ns.map(function (n) { var st = readStat(n); return '<div class="li" style="cursor:pointer" onclick="go(\'notice/' + n.id + '\')"><div class="x"><b>' + nBadge(n) + ' ' + esc(n.title) + '</b><span class="sub">읽음 ' + st.read + ' / ' + st.all + '명' + (n.kind === 'order' ? ' · 완료 ' + st.done : '') + '</span><div class="pb"><i class="ok" style="width:' + pct(st.read, st.all) + '%"></i></div></div><span class="tag ' + (st.all - st.read ? 'warn' : 'ok') + '">안 읽음 ' + (st.all - st.read) + '</span></div>'; }).join('') : empty('최근 공지가 없습니다')) + '</div>';
  h += '<div>' + shipSoonCard(d) + apHomeCard() + (roleIn('fm ceo') ? drHomeCard() : '') + sdHomeCard() + sfEqCard() + '</div></div>';
  return h;
}
function prevWorkday(d) { for (var k = 1; k < 10; k++) { var x = addDays(d, -k); if (L('prod').some(function (p) { return p.date === x; })) return x; } return ''; }
function expList() {
  var out = [];
  activeStaff().forEach(function (s) {
    if (s.stayExp) out.push({ s: s, k: '체류기간', d: s.stayExp });
    if (s.permitExp) out.push({ s: s, k: '고용허가(취업활동)', d: s.permitExp });
    if (s.contractEnd) out.push({ s: s, k: '근로계약', d: s.contractEnd });
  });
  return out.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
}
function secDueList() {   // 보안교육·보안서약 다음 기한 (설정의 주기 일수)
  var c = S.cfg.sec || {}, out = [];
  if (!(S.co.opts && S.co.opts.sec)) return out;
  activeStaff().forEach(function (s) {
    if (c.eduEvery) out.push({ s: s, k: '보안교육', d: s.secEdu ? addDays(s.secEdu, c.eduEvery) : today() });
    if (c.pledgeEvery) out.push({ s: s, k: '보안서약', d: s.secPledge ? addDays(s.secPledge, c.pledgeEvery) : today() });
  });
  return out.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
}

function shipSoonCard(d) {
  if (typeof openLines !== 'function' || !roleIn('adm fm ceo')) return soonCard('출하 예정', '수주·출하 메뉴에서 볼 수 있습니다.');
  var ol = openLines().filter(function (x) { return dayDiff(d, x.l.due) <= 14; }).slice(0, 6);
  return '<div class="card"><h3>' + ic('truck') + '2주 안 납기<a class="r" style="cursor:pointer" onclick="go(\'sales/due\')">수주·출하 →</a></h3>' + (ol.length ? ol.map(function (x) { var dd = dayDiff(d, x.l.due), p = lineWoPct(x.l); return '<div class="li" style="cursor:pointer" onclick="go(\'sales/so/' + x.so.id + '\')"><span class="tag ' + (dd < 0 ? 'bad' : dd <= 7 ? 'warn' : '') + '">' + (dd < 0 ? (-dd) + '일 지남' : 'D-' + dd) + '</span><div class="x"><b>' + esc(x.l.code) + '</b> ' + esc(custOf(x.so.cust).name || '') + ' · 남은 ' + num(x.l.qty - x.sh) + '개<div class="sub">' + (p == null ? '작업지시 없음' : '생산 ' + p + '%') + (x.rdy ? ' · 출하 준비 ' + x.rdy : '') + '</div></div></div>'; }).join('') : empty('2주 안 납기가 없습니다')) + '</div>';
}

/* ---------- 중요 사항 음성 안내 (2026-12-10) ----------
   첫 화면 「오늘 챙길 일」 중 급한 것(빨강 먼저)을 소리로 읽음. 하루 한 번 처음 열 때 자동(설정에서 끌 수 있음), 「소리로 듣기」로 언제든. 브라우저 음성(이 PC 안), 인터넷 안 씀 */
var HOME_TODO = [], VOICE_OK = typeof speechSynthesis !== 'undefined';
function voiceSay(txt) {
  if (!VOICE_OK) return;
  speechSynthesis.cancel();
  var vs = speechSynthesis.getVoices().filter(function (v) { return /^ko/i.test(v.lang); });
  txt.forEach(function (s) {
    var u = new SpeechSynthesisUtterance(s.replace(/[·]/g, ', ').replace(/\(([^)]*)\)/g, ', $1,').replace(/→/g, ''));
    u.lang = 'ko-KR'; u.rate = (S.cfg.voiceRate || 1); if (vs[0]) u.voice = vs[0];
    speechSynthesis.speak(u);
  });
}
function voiceBrief(manual) {
  var ts = HOME_TODO.slice().sort(function (a, b) { var r = { bad: 0, warn: 1 }; return (r[a[0]] != null ? r[a[0]] : 2) - (r[b[0]] != null ? r[b[0]] : 2); });
  var bad = ts.filter(function (x) { return x[0] === 'bad'; }).length;
  var lines = [];
  if (!ts.length) lines.push('오늘 급하게 챙길 일은 없습니다.');
  else {
    lines.push('오늘 챙길 일 ' + ts.length + '가지' + (bad ? ', 그중 급한 일 ' + bad + '가지' : '') + '입니다.');
    ts.slice(0, 6).forEach(function (x, i) { lines.push((i + 1) + '번, ' + x[1] + '.'); });
    if (ts.length > 6) lines.push('나머지 ' + (ts.length - 6) + '가지는 화면에서 확인하세요.');
  }
  voiceSay(lines);
  if (manual) toast('소리로 읽는 중입니다 · 멈추려면 다시 누르거나 화면을 옮기세요');
}
function voiceAuto() {
  if (!VOICE_OK || S.cfg.voiceAuto === false || location.hash.replace('#', '') !== 'home' && location.hash) return;
  var k = 'gj_voice_' + today(); if (localStorage.getItem(k)) return;
  if (!HOME_TODO.some(function (x) { return x[0] === 'bad' || x[0] === 'warn'; })) return;
  localStorage.setItem(k, '1');
  // 브라우저는 사용자가 한 번 누르기 전엔 소리를 막을 수 있음 → 막히면 첫 클릭 때 읽음
  var go1 = function () { document.removeEventListener('click', go1, true); voiceBrief(); };
  voiceBrief();
  setTimeout(function () { if (!speechSynthesis.speaking && !speechSynthesis.pending) document.addEventListener('click', go1, true); }, 800);
}
window.addEventListener('hashchange', function () { if (VOICE_OK) speechSynthesis.cancel(); });
// 음성 안내 숫자는 일·이·삼·사로 읽음 (조합ONE koNum과 같음)
function koNum(t) {
  t = String(t).replace(/ONE/g, '원');
  var D = '영일이삼사오육칠팔구'.split(''), U = ['', '십', '백', '천'], B = ['', '만', '억', '조'];
  function n4(n) { var d = String(n).split('').reverse(), s = ''; for (var i = d.length - 1; i >= 0; i--) { var k = +d[i]; if (k) s += (k === 1 && i > 0 ? '' : D[k]) + U[i]; } return s; }
  function rd(x) {
    x = String(x).replace(/^0+(?=\d)/, ''); if (/^0+$/.test(x)) return '영';
    if (x.length > 16) return x.split('').map(function (c) { return D[+c]; }).join(' ');
    var o = [], g = 0; while (x.length) { var p = +x.slice(-4); x = x.slice(0, -4); if (p) o.unshift((g === 1 && p === 1 ? '' : n4(p)) + B[g]); g++; }
    return o.join(' ');
  }
  function dg(x) { return x.replace(/\d/g, function (c) { return c === '0' ? '공' : D[+c]; }).replace(/-/g, ' '); }
  function mo(m) { m = +m; return m === 6 ? '유' : m === 10 ? '시' : rd(m); }
  return String(t == null ? '' : t)
    .replace(/[①-⑳]/g, function (c) { return (c.charCodeAt(0) - 0x245F) + ' '; })
    .replace(/\b0\d{1,3}-\d{3,4}-\d{4}\b/g, dg)
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d{4})\s?\.\s?(\d{1,2})\s?\.\s?(\d{1,2})\.?/g, function (a, y, m, d) { return rd(y) + '년 ' + mo(m) + '월 ' + rd(d) + '일'; })
    .replace(/'(\d{2})\s?\.\s?(\d{1,2})\.?/g, function (a, y, m) { return rd(y) + '년 ' + mo(m) + '월'; })
    .replace(/(\d{1,2})\s?월/g, function (a, m) { return mo(m) + '월'; })
    .replace(/(\d+)\.(\d+)/g, function (a, x, y) { return rd(x) + ' 점 ' + y.split('').map(function (c) { return D[+c]; }).join(''); })
    .replace(/(\d+)\s?\/\s?(\d+)/g, function (a, x, y) { return rd(y) + '분의 ' + rd(x); })
    .replace(/\d+(?!\d|\s?시)/g, function (a) { return rd(a); })
    .replace(/%/g, ' 퍼센트');
}
(function () { try { if (!window.speechSynthesis || speechSynthesis.__ko) return; var sp = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = function (u) { try { if (u && u.text) u.text = koNum(u.text); } catch (e) {} return sp(u); }; speechSynthesis.__ko = 1; } catch (e) {} })();
