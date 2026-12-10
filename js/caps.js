/* 캡스 근태 → 노무사 양식 변환 (2026-12-10)
   캡스(출입·근태 기기)에서 내려받은 엑셀을 읽어 사람·날짜별 출퇴근으로 바꾸고,
   이상한 곳만 고친 뒤 노무사가 받는 엑셀 모양으로 내보냅니다.
   - 캡스 칸 이름·노무사 양식은 회사마다 달라서 설정(S.cfg.caps · S.cfg.nomu)으로 맞춥니다. 견본을 받으면 설정만 바꿉니다.
   - 저장: S.r.capsmon (달마다 한 줄: 읽은 출퇴근·고친 내용·사유). 원본 엑셀 파일은 저장하지 않습니다. */
var CP = { aoa: null, file: '', m: '' };
var CAPS_SYN = {
  no: ['사번', '사원번호', '직원번호', '사원코드', '사용자id', '사용자번호', '개인번호', 'id'],
  name: ['이름', '성명', '사원명', '직원명', '사용자', '사용자명', '성 명'],
  dept: ['부서', '소속', '부서명', '그룹'],
  date: ['날짜', '일자', '근무일', '근무일자', '출근일', '출근일자', '기준일', '발생일자', '출입일자'],
  in: ['출근', '출근시간', '출근시각', '최초출입', '첫출입', '최초인증', '출근기록'],
  out: ['퇴근', '퇴근시간', '퇴근시각', '최종출입', '마지막출입', '최종인증', '퇴근기록'],
  dt: ['일시', '출입일시', '인증일시', '발생일시', '이벤트일시', '기록일시', '출입시각', '인증시간'],
  time: ['시간', '시각', '출입시간', '발생시간', '이벤트시간'],
  kind: ['구분', '출입구분', '모드', '인증모드', '상태', '이벤트', '근태구분', '출퇴근구분', '기능키']
};
var CAPS_FLD = { no: '사번', name: '이름', dept: '부서', date: '날짜', in: '출근 시각', out: '퇴근 시각', dt: '일시(날짜+시각)', time: '시각', kind: '출입 구분' };
var NOMU_F = [['no', '사번'], ['name', '이름'], ['dept', '부서·작업반'], ['pos', '직위'], ['hire', '입사일'], ['date', '날짜'], ['dow', '요일'], ['in', '출근'], ['out', '퇴근'], ['inout', '출퇴근 (08:30~17:30)'],
  ['work', '근무시간'], ['reg', '소정근로'], ['ot', '연장'], ['night', '야간'], ['hol', '휴일근로'], ['late', '지각(시간)'], ['early', '조퇴(시간)'], ['leave', '휴가'], ['why', '비고(고친 사유)'], ['flag', '확인 필요'],
  ['days', '근무일수 (합계용)'], ['lateN', '지각 횟수 (합계용)'], ['blank', '(빈 칸)']];
var NOMU_SYN = { no: ['사번', '사원번호', '직원번호'], name: ['성명', '이름', '사원명'], dept: ['부서', '소속', '작업반'], pos: ['직위', '직급', '직책'], hire: ['입사일'], date: ['일자', '날짜', '근무일'], dow: ['요일'],
  in: ['출근'], out: ['퇴근'], work: ['근무시간', '실근로', '총근로', '근로시간', '총근무'], reg: ['소정', '기본근로', '기본시간'], ot: ['연장'], night: ['야간'], hol: ['휴일'], late: ['지각'], early: ['조퇴'],
  leave: ['휴가', '연차'], why: ['비고', '사유', '메모'], days: ['근무일수', '출근일수', '일수'] };
function capsCfg() { var c = S.cfg.caps || (S.cfg.caps = {}); c.map = c.map || {}; c.alias = c.alias || {}; c.grace = c.grace == null ? 0 : c.grace; return c; }
function nomuCfg() {
  var n = S.cfg.nomu;
  if (!n) n = S.cfg.nomu = { layout: 'list', tf: 'hm', zeroBlank: true, title: '{회사} {년}년 {월}월 근태', cols: '사번 | no\n성명 | name\n부서 | dept\n일자 | date\n요일 | dow\n출근 | in\n퇴근 | out\n근무시간 | work\n연장 | ot\n야간 | night\n휴일 | hol\n비고 | why', left: '사번 | no\n성명 | name\n부서 | dept', day: 'work', tot: '근무일수 | days\n총근무 | work\n연장 | ot\n야간 | night\n휴일 | hol\n지각 | lateN', sample: false };
  return n;
}
function capsNorm(s) { return String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase(); }
function capsGuess(head, syn) {
  var map = {};
  Object.keys(syn).forEach(function (k) {
    var best = -1, bl = 0;
    head.forEach(function (h, i) {
      var n = capsNorm(h); if (!n) return;
      syn[k].forEach(function (w) { var ww = capsNorm(w); if (n === ww && 100 > bl) { best = i; bl = 100; } else if (n.indexOf(ww) >= 0 && ww.length > bl && bl < 100) { best = i; bl = ww.length; } });
    });
    if (best >= 0) map[k] = best;
  });
  // 같은 칸을 둘이 가져가면 (예: 「출근일자」가 date·in) 더 맞는 쪽만
  if (map.date != null && map.in === map.date) delete map.in;
  if (map.dt != null && map.time === map.dt) delete map.time;
  if (map.in != null && map.time === map.in) delete map.time;
  if (map.out != null && map.time === map.out) delete map.time;
  return map;
}
function capsXlsx(cb) {
  if (window.XLSX) return cb();
  toast('엑셀 읽는 부품을 불러옵니다…');
  var s = document.createElement('script'); s.src = libUrl('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'); s.onload = cb;
  s.onerror = function () { toast('인터넷 연결이 없어 엑셀 부품을 못 불러옵니다. 엑셀에서 「CSV로 저장」 뒤 올려 주세요.'); };
  document.head.appendChild(s);
}
function capsCsv(t) {
  var lines = String(t).replace(/^﻿/, '').split(/\r?\n/), d = (lines[0] || '').indexOf('\t') >= 0 ? '\t' : ',';
  return lines.filter(function (l) { return l.trim(); }).map(function (l) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < l.length; i++) { var ch = l[i]; if (q) { if (ch === '"') { if (l[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === d) { out.push(cur); cur = ''; } else cur += ch; }
    out.push(cur); return out;
  });
}
function capsReadFile(inp, cb) {
  var f = inp.files && inp.files[0]; if (!f) return;
  if (/\.xlsx?$/i.test(f.name)) capsXlsx(function () { f.arrayBuffer().then(function (b) { var wb = XLSX.read(b, { type: 'array', cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]]; cb(XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, dateNF: 'yyyy-mm-dd hh:mm', defval: '' }), f.name); }); });
  else { var r = new FileReader(); r.onload = function () { cb(capsCsv(r.result), f.name); }; r.readAsText(f, 'utf-8'); }
}
// 머리글 줄 찾기: 앞 15줄 중 아는 낱말이 가장 많은 줄
function capsHead(aoa, syn) {
  var best = 0, bn = -1;
  aoa.slice(0, 15).forEach(function (r, i) { var n = Object.keys(capsGuess(r, syn)).length; if (n > bn) { bn = n; best = i; } });
  return best;
}
function capsDate(v, m) {
  var s = String(v == null ? '' : v).trim(), x;
  if ((x = s.match(/(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})/))) return x[1] + '-' + p2(+x[2]) + '-' + p2(+x[3]);
  if ((x = s.match(/^(\d{4})(\d{2})(\d{2})/))) return x[1] + '-' + x[2] + '-' + x[3];
  if ((x = s.match(/^(\d{1,2})[-./](\d{1,2})(?!\d)/)) && m) return m.slice(0, 4) + '-' + p2(+x[1]) + '-' + p2(+x[2]);
  if ((x = s.match(/^(\d{1,2})(일)?$/)) && m) return m + '-' + p2(+x[1]);
  if (/^\d{5}(\.\d+)?$/.test(s)) { var d = new Date(Math.round((+s - 25569) * 864e5)); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); }
  return '';
}
function capsTime(v) {
  var s = String(v == null ? '' : v).trim(), x = s.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM|오전|오후)?/i);
  if (x) { var h = +x[1], pm = /pm|오후/i.test(s), am = /am|오전/i.test(s); if (pm && h < 12) h += 12; if (am && h === 12) h = 0; return p2(h) + ':' + x[2]; }
  if ((x = s.match(/^(\d{1,2})(\d{2})$/))) return p2(+x[1]) + ':' + x[2];
  if (/^0?\.\d+$/.test(s)) { var mn = Math.round(+s * 1440); return p2(Math.floor(mn / 60) % 24) + ':' + p2(mn % 60); }
  return '';
}
function capsStaff(no, name) {
  var c = capsCfg(), st = L('staff'), n = String(name || '').replace(/\s+/g, ''), k = String(no || '').trim();
  if (c.alias[n]) return staffOf(c.alias[n]);
  if (k) { var s = st.find(function (x) { return x.no === k || (x.no && x.no.replace(/\D/g, '') !== '' && +x.no.replace(/\D/g, '') === +k.replace(/\D/g, '') && /^\D*\d+$/.test(k)); }); if (s && (!n || s.name.replace(/\s+/g, '') === n)) return s; }
  return st.find(function (x) { return x.name.replace(/\s+/g, '') === n; }) || null;
}
// 읽은 표 → 사람·날짜별 줄
function capsBuild(aoa, m) {
  var c = capsCfg(), hi = c.hRow != null && c.useSaved ? c.hRow : capsHead(aoa, CAPS_SYN), head = aoa[hi] || [];
  var map = c.useSaved && Object.keys(c.map).length ? c.map : capsGuess(head, CAPS_SYN);
  var ev = map.in == null && map.out == null, grp = {}, skip = 0;
  aoa.slice(hi + 1).forEach(function (r) {
    var g = function (k) { return map[k] != null ? r[map[k]] : ''; };
    var name = String(g('name') || '').trim(), no = String(g('no') || '').trim();
    if (!name && !no) { skip++; return; }
    var date = capsDate(g('date') || g('dt'), m), t1 = '', t2 = '';
    if (!date) { skip++; return; }
    var key = (no || name) + '|' + date, o = grp[key] || (grp[key] = { no: no, name: name, dept: String(g('dept') || ''), date: date, ins: [], outs: [], all: [] });
    if (!ev) { t1 = capsTime(g('in')); t2 = capsTime(g('out')); if (t1) o.ins.push(t1); if (t2) o.outs.push(t2); }
    else {
      var tm = capsTime(map.dt != null ? g('dt') : g('time')); if (!tm) { skip++; return; }
      var kd = String(g('kind') || '');
      if (/퇴근|퇴실|out|off/i.test(kd)) o.outs.push(tm); else if (/출근|입실|in\b|^in|on/i.test(kd)) o.ins.push(tm); else o.all.push(tm);
    }
  });
  var rows = Object.keys(grp).map(function (k) {
    var o = grp[k], all = o.all.slice().sort(), ins = o.ins.slice().sort(), outs = o.outs.slice().sort();
    var tin = ins[0] || all[0] || '', tout = outs[outs.length - 1] || (all.length > 1 ? all[all.length - 1] : '');
    if (!ins.length && !outs.length && all.length === 1) { tin = all[0]; tout = ''; }
    var s = capsStaff(o.no, o.name);
    return { k: k, staff: s ? s.id : '', cno: o.no, cname: o.name, cdept: o.dept, date: o.date, in: tin, out: tout, next: !!(tin && tout && tout < tin), why: '' };
  }).sort(function (a, b) { return (a.cno + a.cname + a.date) < (b.cno + b.cname + b.date) ? -1 : 1; });
  return { rows: rows, head: head, hRow: hi, map: map, mode: ev ? 'event' : 'daily', skip: skip, n: aoa.length - hi - 1 };
}
function capsRec(m) { return L('capsmon').find(function (x) { return x.month === m; }) || null; }
function capsA(r) { return { date: r.date, in: r.in ? r.date + 'T' + r.in : '', out: r.out ? (r.next ? addDays(r.date, 1) : r.date) + 'T' + r.out : '' }; }
function capsCalc(r) {
  var w = W(), c = attCalc(capsA(r)), late = 0, early = 0, fl = [];
  if (!r.staff) fl.push('직원 못 찾음');
  if (r.in && !r.out) fl.push('퇴근 기록 없음'); if (!r.in && r.out) fl.push('출근 기록 없음');
  if (r.in && !isHol(r.date) && r.in > w.start) { late = (+r.in.slice(0, 2) * 60 + +r.in.slice(3)) - (+w.start.slice(0, 2) * 60 + +w.start.slice(3)); if (late > (capsCfg().grace || 0)) fl.push('지각 ' + late + '분'); else late = 0; }
  if (r.out && !r.next && !isHol(r.date) && w.end && r.out < w.end) { early = (+w.end.slice(0, 2) * 60 + +w.end.slice(3)) - (+r.out.slice(0, 2) * 60 + +r.out.slice(3)); fl.push('조퇴 ' + early + '분'); }
  if (c.work > 12 * 60) fl.push('12시간 넘음');
  if (isHol(r.date) && r.in) fl.push('휴일 근무');
  var s = r.staff && staffOf(r.staff); if (s && s.intern && (c.night > 0 || isHol(r.date))) fl.push('실습생 야간·휴일');
  return { c: c, late: late, early: early, fl: fl };
}
function capsSum(rows) {
  var by = {};
  rows.forEach(function (r) {
    var k = r.staff || ('?' + r.cname), x = by[k] || (by[k] = { staff: r.staff, cname: r.cname, cno: r.cno, days: 0, work: 0, reg: 0, ot: 0, night: 0, hol: 0, late: 0, lateN: 0, early: 0, fl: 0, rows: [] }), q = capsCalc(r);
    x.rows.push(r); if (r.in) x.days++; x.work += q.c.work; x.reg += q.c.reg; x.ot += q.c.ot; x.night += q.c.night; x.hol += q.c.hol; x.late += q.late; if (q.late) x.lateN++; x.early += q.early; if (q.fl.length) x.fl++;
  });
  return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { var sa = staffOf(a.staff), sb = staffOf(b.staff); return ((sa && sa.no) || 'Z' + a.cname) < ((sb && sb.no) || 'Z' + b.cname) ? -1 : 1; });
}
function hmm(n) { n = Math.round(n || 0); return Math.floor(n / 60) + ':' + p2(n % 60); }

V.caps = function (arg) {
  var a = String(arg || '').split('/'), tab = a[0] || 'run', m = a[1] || CP.m || monthOf(addDays(today(), -today().slice(8) * 1));
  CP.m = m;
  if (tab === 'run') return { title: '캡스 → 노무사', html: capsRunView(m), back: 'attsum' };
  // 설정 (처음 한 번만)
  var tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'caps/' + k + '/' + m + '\')">' + lb + '</a>'; };
  var h = '<div class="row" style="margin-bottom:8px"><button class="btn" onclick="go(\'caps/run/' + m + '\')">' + ic('back') + '돌아가기</button></div>' +
    '<div class="tabs">' + tb('send', '노무사 메일·인사말') + tb('nomu', '노무사 양식') + tb('src', '캡스 칸') + '</div>';
  h += tab === 'send' ? capsMailView() : tab === 'nomu' ? capsNomuView() : capsSrcView();
  return { title: '설정 — 처음 한 번만', html: h, back: 'caps/run/' + m };
};
function capsRunView(m) {
  var rec = capsRec(m), c = mailCfg(), last = c.sent.filter(function (x) { return x.m === m; }).pop();
  var big = 'font-size:17px;padding:14px 22px';
  var step = function (no, title, on) { return '<h3 style="font-size:18px;display:flex;gap:10px;align-items:center"><span style="display:inline-flex;width:28px;height:28px;align-items:center;justify-content:center;background:' + (on ? '#1E2A38' : '#B8BEC6') + ';color:#fff;font-size:15px">' + no + '</span>' + title + '</h3>'; };
  // ① 넣기
  var h = '<div class="card">' + step(1, '캡스 자료 넣기', true) +
    '<div class="row" style="gap:10px;align-items:center;flex-wrap:wrap"><input type="month" id="cpM" value="' + m + '" onchange="CP.m=this.value;go(\'caps/run/\'+this.value)" style="width:auto;font-size:16px">' +
    '<label class="btn pri" style="' + big + ';cursor:pointer">' + ic('down') + (rec ? '캡스 엑셀 다시 넣기' : '캡스 엑셀 넣기') + '<input type="file" accept=".xlsx,.xls,.csv,.txt" onchange="capsUp(this)" style="display:none"></label>' +
    (rec ? '<span class="sub">넣은 파일: ' + esc(rec.file || '') + '</span>' : '<span class="sub">캡스에서 내려받은 엑셀을 그대로 고르세요</span>') + '</div></div>';
  if (!rec) return h + '<div class="card" style="opacity:.55">' + step(2, '확인·수정', false) + '</div><div class="card" style="opacity:.55">' + step(3, '노무사에게 보내기', false) + '</div>' + capsSetLink(m);
  // ② 확인·수정
  var sum = capsSum(rec.rows), un = {}, need = 0;
  rec.rows.forEach(function (r) { if (!r.staff) un[r.cname || r.cno] = (un[r.cname || r.cno] || 0) + 1; else if (capsCalc(r).fl.length) need++; });
  h += '<div class="card">' + step(2, '확인·수정', true) +
    (need || Object.keys(un).length ? '<div class="note" style="margin-bottom:10px;font-size:15px">확인할 곳 <b>' + need + '건</b> (출퇴근 빠짐·지각 등) — 이름 옆 「고치기」를 눌러 고치세요. 그대로 보내도 됩니다.</div>' : '<div class="note" style="margin-bottom:10px;font-size:15px;border-left-color:#2E7D32">확인할 곳이 없습니다. 바로 보내면 됩니다.</div>');
  if (Object.keys(un).length) h += '<div class="note" style="margin-bottom:10px"><b>누구인지 모르는 이름</b> — 한 번 골라 두면 다음 달부터 자동입니다.' + Object.keys(un).map(function (nm) {
      return '<div class="row" style="gap:6px;margin:6px 0;align-items:center"><b style="min-width:80px">' + esc(nm) + '</b><select onchange="capsAlias(\'' + esc(nm).replace(/'/g, '') + '\',this.value)" style="width:auto">' + sel(activeStaff().map(function (s) { return [s.id, s.name + ' (' + s.no + ')']; }), '', '직원 고르기') + '</select></div>';
    }).join('') + '</div>';
  h += '<div style="overflow:auto"><table class="t" style="font-size:15px"><thead><tr><th>이름</th><th>출근일</th><th>연장</th><th>확인할 곳</th><th></th></tr></thead><tbody>' +
    sum.filter(function (x) { return x.staff; }).map(function (x) { var s = staffOf(x.staff), ed = x.rows.filter(function (r) { return r.edited; }).length;
      return '<tr><td><b>' + esc(s.name) + '</b></td><td>' + x.days + '일</td><td>' + (x.ot ? hmm(x.ot) : '') + '</td><td>' + (x.fl ? '<span class="tag warn">' + x.fl + '건</span>' : '') + (ed ? ' <span class="tag ok">고침 ' + ed + '</span>' : '') + '</td><td><button class="btn sm" onclick="capsPerson(\'' + x.staff + '\')">고치기</button></td></tr>'; }).join('') +
    '</tbody></table></div></div>';
  // ③ 보내기
  h += '<div class="card">' + step(3, '노무사에게 보내기', true);
  if (!c.to && !c.who) h += '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px">' + fld('노무사 이름', inp('mlWho2', '', { ph: '예: 김OO 노무사' })) + fld('노무사 메일 (카톡으로 보내면 비워도 됨)', inp('mlTo2', '', { type: 'email', ph: '예: labor@example.com' })) + '<button class="btn" onclick="capsQuickSave()">저장</button></div>';
  h += '<div class="row" style="gap:10px;align-items:center;flex-wrap:wrap"><button class="btn pri" style="' + big + '" onclick="capsSend(\'' + m + '\')">' + ic('down') + (last ? '다시 보내기' : '노무사에게 보내기') + '</button>' +
    '<a style="cursor:pointer" onclick="capsExport(\'' + m + '\',\'xlsx\')">엑셀만 받기</a></div>' +
    '<div class="sub" style="margin-top:8px">' + (last ? '<span class="tag ok">' + esc(String(last.at).replace('T', ' ').slice(5, 16)) + ' 보냄</span> ' : '') + (c.who || c.to ? '받는 곳: ' + esc(c.who || '') + ' ' + esc(c.to || '') + ' · ' : '') + '누르면 카톡·메일 고르는 창이 뜨고 파일이 붙어 있습니다.</div></div>';
  return h + capsSetLink(m);
}
function capsSetLink(m) { return '<div style="text-align:right;margin:6px 4px 20px"><a class="sub" style="cursor:pointer" onclick="go(\'caps/send/' + m + '\')">' + ic('gear') + ' 설정 (노무사 메일·양식, 처음 한 번만)</a></div>'; }
function capsQuickSave() { var c = mailCfg(), to = document.getElementById('mlTo2').value.trim(); if (to && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return toast('메일 모양이 아닙니다'); c.who = document.getElementById('mlWho2').value.trim(); c.to = to; chg('cfg', 'mail', '노무사 저장'); save(); toast('저장했습니다'); render(); }
function capsUp(inp) {
  var m = (document.getElementById('cpM') || {}).value || CP.m;
  capsReadFile(inp, function (aoa, fname) {
    if (!aoa || !aoa.length) return toast('파일에서 읽은 줄이 없습니다');
    CP.aoa = aoa; CP.file = fname;
    var b = capsBuild(aoa, m);
    if (!b.rows.length) { toast('이름·날짜·시각 칸을 못 찾았습니다. 「캡스 칸 맞추기」에서 골라 주세요.'); go('caps/src/' + m); return; }
    var old = capsRec(m);
    if (old && !confirm(m + ' 변환 기록이 이미 있습니다. 새 파일로 바꿀까요? (고친 내용도 다시 시작)')) return;
    var c = capsCfg(); c.lastHead = b.head.map(String); c.lastMap = b.map; c.hRowLast = b.hRow;
    put('capsmon', { id: old ? old.id : 'cm' + m.replace('-', ''), month: m, file: fname, at: nowIso(), by: ME.id, mode: b.mode, rows: b.rows });
    chg('capsmon', m, '캡스 파일 읽음 ' + fname + ' · ' + b.rows.length + '줄' + (b.skip ? ' · 건너뛴 줄 ' + b.skip : ''));
    toast(b.rows.length + '줄 읽었습니다' + (b.skip ? ' (건너뛴 줄 ' + b.skip + ')' : '')); go('caps/run/' + m); render(); capsAuto(m);
  });
}
function capsAlias(nm, sid) {
  if (!sid) return; var c = capsCfg(); c.alias[String(nm).replace(/\s+/g, '')] = sid;
  L('capsmon').forEach(function (rec) { var ch = false; rec.rows.forEach(function (r) { if (!r.staff && (r.cname || r.cno) === nm) { r.staff = sid; ch = true; } }); if (ch) put('capsmon', rec); });
  save(); toast('이었습니다. 다음 달부터 자동으로 맞춥니다'); render();
}
function capsPerson(k) {
  var rec = capsRec(CP.m); if (!rec) return;
  var rows = rec.rows.filter(function (r) { return k.charAt(0) === '?' ? !r.staff && r.cname === k.slice(1) : r.staff === k; }), s = staffOf(k);
  modal('<h3>' + esc(s ? s.no + ' ' + s.name : k.slice(1)) + ' — ' + esc(CP.m) + '</h3><div style="max-height:62vh;overflow:auto"><table class="t"><thead><tr><th>날짜</th><th>출근</th><th>퇴근</th><th>근무</th><th>연장</th><th>확인</th><th></th></tr></thead><tbody>' +
    rows.map(function (r) { var q = capsCalc(r), i = rec.rows.indexOf(r); return '<tr><td>' + r.date.slice(5) + ' (' + '일월화수목금토'[dow(r.date)] + ')</td><td>' + esc(r.in || '-') + '</td><td>' + esc(r.out ? (r.next ? '다음날 ' : '') + r.out : '-') + '</td><td>' + hmm(q.c.work) + '</td><td>' + (q.c.ot ? hmm(q.c.ot) : '') + '</td><td>' + q.fl.map(function (f) { return '<span class="tag warn">' + esc(f) + '</span>'; }).join(' ') + (r.edited ? ' <span class="tag">고침: ' + esc(r.why) + '</span>' : '') + '</td><td><button class="btn sm" onclick="capsEdit(' + i + ')">고치기</button></td></tr>'; }).join('') +
    '</tbody></table></div><div class="row" style="margin-top:10px;justify-content:flex-end"><button class="btn" onclick="capsAddDay(\'' + k + '\')">날짜 더하기 (기록 없는 날)</button><button class="btn" onclick="closeModal()">닫기</button></div>');
}
function capsEdit(i) {
  var rec = capsRec(CP.m), r = rec && rec.rows[i]; if (!r) return;
  modal('<h3>' + esc(r.date) + ' 출퇴근 고치기</h3>' + fld('출근', inp('ceIn', r.in, { type: 'time' })) + fld('퇴근', inp('ceOut', r.out, { type: 'time' })) +
    '<label class="ck" style="display:block;margin:6px 0"><input type="checkbox" id="ceNx"' + (r.next ? ' checked' : '') + '> 퇴근이 다음날 (야간 근무)</label>' +
    fld('휴가·결근 (있으면)', '<select id="ceLv">' + sel(['연차', '반차', '병가', '경조', '결근', '교육·실습'], r.leave || '', '없음') + '</select>') +
    fld('야간특근 (시간, 있으면)', inp('ceNx', r.nx || '', { type: 'number', im: 'decimal', attr: ' step="0.5"' })) +
    fld('고친 이유', inp('ceWhy', r.why, { ph: '예: 카드 안 찍음 — 반장 확인' }), { req: true }) +
    '<div class="acts"><button class="btn" onclick="capsPerson(\'' + (r.staff || '?' + r.cname) + '\')">취소</button><button class="btn pri" onclick="capsEditSave(' + i + ')">저장</button></div>');
}
function capsEditSave(i) {
  var rec = capsRec(CP.m), r = rec.rows[i], v = function (id) { return document.getElementById(id).value.trim(); }, why = v('ceWhy');
  if (!why) return toast('고친 이유를 적어 주세요');
  var before = (r.in || '-') + '~' + (r.out || '-'); r.in = v('ceIn'); r.out = v('ceOut'); r.next = document.getElementById('ceNx').checked; r.leave = v('ceLv'); r.nx = v('ceNx') ? +v('ceNx') : ''; r.why = why; r.edited = true;
  r.hist = (r.hist || []).concat([{ at: nowIso(), by: ME.id, before: before, after: (r.in || '-') + '~' + (r.out || '-'), why: why }]);
  put('capsmon', rec); chg('capsmon', CP.m + ' ' + r.date, before + ' → ' + (r.in || '-') + '~' + (r.out || '-'), why); toast('고쳤습니다'); capsPerson(r.staff || '?' + r.cname); render();
}
function capsAddDay(k) {
  var d = prompt('기록이 없는 날짜 (예: ' + CP.m + '-05)'); if (!d) return; d = capsDate(d, CP.m); if (!d) return toast('날짜 모양이 아닙니다');
  var rec = capsRec(CP.m), s = staffOf(k);
  rec.rows.push({ k: k + '|' + d, staff: s ? s.id : '', cno: s ? s.no : '', cname: s ? s.name : k.slice(1), date: d, in: '', out: '', why: '', added: true });
  rec.rows.sort(function (a, b) { return (a.cno + a.cname + a.date) < (b.cno + b.cname + b.date) ? -1 : 1; });
  put('capsmon', rec); capsEdit(rec.rows.findIndex(function (r) { return r.k === k + '|' + d; }));
}
function capsDel(m) { var rec = capsRec(m); if (!rec || !confirm(m + ' 변환 기록을 지울까요? (출퇴근에 반영한 것은 그대로 남습니다)')) return; delRow('capsmon', rec.id); chg('capsmon', m, '변환 기록 지움'); render(); }
function capsToAtt(m) {
  var rec = capsRec(m); if (!rec) return; var add = 0, keep = 0, miss = 0;
  rec.rows.forEach(function (r) {
    if (!r.staff || !r.in) { if (!r.staff) miss++; return; }
    var s = staffOf(r.staff), id = 'at' + r.date.replace(/-/g, '').slice(2) + s.id.slice(1), old = byId('att', id) || attOn(s.id, r.date), a = capsA(r);
    if (old && old.in && old.src !== 'caps') { keep++; return; }
    put('att', { id: old ? old.id : id, staff: s.id, date: r.date, ln: s.ln || '', in: a.in, out: a.out, leave: r.leave || '', src: 'caps', memo: r.edited ? '캡스 고침: ' + r.why : '캡스' }); add++;
  });
  chg('att', m, '캡스 출퇴근 반영 ' + add + '줄'); save();
  toast('출퇴근 ' + add + '줄 반영' + (keep ? ' · 손으로 넣은 ' + keep + '줄은 그대로' : '') + (miss ? ' · 직원 못 찾은 ' + miss + '줄 빠짐' : '')); render();
}
function capsFixCsv(m) {
  var rec = capsRec(m); if (!rec) return; var rows = [['날짜', '사번', '이름', '고치기 전', '고친 뒤', '사유', '고친 사람', '고친 때']];
  rec.rows.forEach(function (r) { (r.hist || []).forEach(function (x) { var s = staffOf(r.staff) || {}, u = userOf(x.by) || {}; rows.push([r.date, s.no || r.cno, s.name || r.cname, x.before, x.after, x.why, u.name || '', String(x.at).replace('T', ' ').slice(0, 16)]); }); });
  csvDown('캡스_고친내역_' + m + '.csv', rows);
}
/* ---------- 노무사 양식 ---------- */
function nomuLines(t) { return String(t || '').split(/\n/).map(function (l) { var p = l.split('|'); return [p[0].trim(), (p[1] || '').trim()]; }).filter(function (x) { return x[0] || x[1]; }); }
function nomuVal(k, r, q, s, n) {
  var t = function (v) { v = Math.round(v || 0); if (!v && n.zeroBlank) return ''; return n.tf === 'h' ? Math.round(v / 60 * 100) / 100 : n.tf === 'm' ? v : hmm(v); };
  s = s || {};
  switch (k) {
    case 'no': return s.no || r.cno || ''; case 'name': return s.name || r.cname || ''; case 'dept': return s.ln ? lineName(s.ln) : ((s.pos || '').match(/\((.*)\)/) || [, r.cdept || ''])[1];
    case 'pos': return String(s.pos || '').replace(/\s*\(.*\)/, ''); case 'hire': return s.hire || '';
    case 'date': return r.date || ''; case 'dow': return r.date ? '일월화수목금토'[dow(r.date)] : '';
    case 'in': return r.in || ''; case 'out': return r.out ? (r.next ? '(익일)' : '') + r.out : ''; case 'inout': return r.in || r.out ? (r.in || '') + '~' + (r.out || '') : (r.leave || '');
    case 'work': return t(q.c.work); case 'reg': return t(q.c.reg); case 'ot': return t(q.c.ot); case 'night': return t(q.c.night); case 'hol': return t(q.c.hol);
    case 'late': return t(q.late); case 'early': return t(q.early); case 'leave': return r.leave || ''; case 'why': return r.why || ''; case 'flag': return q.fl.join(', ');
    default: return '';
  }
}
function nomuTitle(n, m) { return String(n.title || '').replace('{회사}', S.co.name || '').replace('{년}', m.slice(0, 4)).replace('{월}', +m.slice(5)); }
function nomuAoa(m) {
  var rec = capsRec(m), n = nomuCfg(), aoa = []; if (!rec) return aoa;
  var rows = rec.rows.filter(function (r) { return r.staff; });
  if (n.title) aoa.push([nomuTitle(n, m)]);
  if (n.layout === 'block') return aoa.concat(nomuBlock(m).aoa);
  if (n.layout !== 'grid') {
    var cols = nomuLines(n.cols); aoa.push(cols.map(function (c) { return c[0]; }));
    rows.forEach(function (r) { var q = capsCalc(r), s = staffOf(r.staff); aoa.push(cols.map(function (c) { return nomuVal(c[1], r, q, s, n); })); });
    return aoa;
  }
  var left = nomuLines(n.left), tot = nomuLines(n.tot), days = monthDays(m);
  aoa.push(left.map(function (c) { return c[0]; }).concat(days.map(function (d) { return +d.slice(8); })).concat(tot.map(function (c) { return c[0]; })));
  capsSum(rows).forEach(function (x) {
    var s = staffOf(x.staff), by = {}; x.rows.forEach(function (r) { by[r.date] = r; });
    var first = x.rows[0], tf = function (v) { v = Math.round(v || 0); if (!v && n.zeroBlank) return ''; return n.tf === 'h' ? Math.round(v / 60 * 100) / 100 : n.tf === 'm' ? v : hmm(v); };
    aoa.push(left.map(function (c) { return nomuVal(c[1], first, capsCalc(first), s, n); })
      .concat(days.map(function (d) { var r = by[d]; return r ? nomuVal(n.day, r, capsCalc(r), s, n) : ''; }))
      .concat(tot.map(function (c) { var k = c[1]; return k === 'days' ? x.days : k === 'lateN' ? (x.lateN || (n.zeroBlank ? '' : 0)) : ['work', 'reg', 'ot', 'night', 'hol', 'late', 'early'].indexOf(k) >= 0 ? tf(x[k]) : nomuVal(k, first, capsCalc(first), s, n); })));
  });
  return aoa;
}
function capsExport(m, kind) {
  var aoa = nomuAoa(m); if (aoa.length < 2) return toast('내보낼 줄이 없습니다 (직원을 못 찾은 줄은 빠집니다)');
  var name = (nomuCfg().file || '근태_노무사') + '_' + m;
  chg('capsmon', m, '노무사 양식 내보냄 (' + kind + ')'); save();
  if (kind === 'csv') return csvDown(name + '.csv', aoa);
  if (nomuCfg().layout === 'block') return nomuBlockXlsx(m, function (blob, fn) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fn; a.click(); });
  capsXlsx(function () { var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = (aoa[nomuCfg().title ? 1 : 0] || []).map(function (h) { return { wch: Math.max(4, String(h).length * 2 + 2) }; }); XLSX.utils.book_append_sheet(wb, ws, m); XLSX.writeFile(wb, name + '.xlsx'); });
}
function capsNomuView() {
  var n = nomuCfg(), fl = NOMU_F.map(function (f) { return '<code>' + f[0] + '</code> ' + esc(f[1]); }).join(' · ');
  var prev = nomuAoa(CP.m).slice(0, 6), h = '<div class="card"><h3>' + ic('doc') + '노무사가 받는 엑셀 모양</h3>' +
    '<div class="sub" style="margin-bottom:8px">노무사 양식 파일을 올리면 머리글을 읽어 자동으로 맞춥니다 (날짜가 1~31로 옆으로 늘어선 표면 「월간 근태표」로 알아봄). 그 뒤 아래 글에서 고칠 수 있습니다. 한 줄에 <b>머리글 | 항목</b>.</div>' +
    '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px">' + fld('노무사 양식 파일에서 읽기', '<input type="file" accept=".xlsx,.xls,.csv" onchange="nomuFromFile(this)" style="width:auto">') + '</div>' +
    '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">' +
    fld('모양', '<select id="nmL" onchange="nomuSave(true)">' + sel([['block', '사람마다 여러 줄 (정상·연장·야간… 날짜가 옆으로, 승산정밀 노무사 양식)'], ['list', '사람·날짜마다 한 줄'], ['grid', '월간 근태표 (사람마다 한 줄, 날짜가 옆으로)']], n.layout) + '</select>') +
    fld('시간 적는 법', '<select id="nmT">' + sel([['hm', '8:30 (시:분)'], ['h', '8.5 (시간, 소수)'], ['m', '510 (분)']], n.tf) + '</select>') +
    fld('맨 위 제목 줄', inp('nmTi', n.title, { ph: '비우면 제목 없음' }), { hint: '{회사} {년} {월} 이 바뀜' }) + fld('파일 이름 앞부분', inp('nmFi', n.file || '근태_노무사')) + '</div>' +
    '<label class="ck" style="display:block;margin:6px 0"><input type="checkbox" id="nmZ"' + (n.zeroBlank ? ' checked' : '') + '> 0은 빈칸으로</label>';
  if (n.layout === 'block') {
    h += fld('사람마다 줄 (머리글 | 항목), 위에서 아래로', '<textarea id="nmBk" style="min-height:220px;font-family:monospace">' + esc(n.blk || NOMU_BLK) + '</textarea>', { hint: '항목: date 날짜 · dow 요일 · reg 정상 · ot 연장 · night 야간 · nightx 야간특근 · hol 휴일근무(토·일·공휴일 근무) · phol 공휴일유급 · leave 연차사용 · wkhol 주휴일(일요일 8) — 모두 시간, 0.5시간 단위' }) +
      fld('사람 순서 (한 줄에 한 명, 비우면 사번 순)', '<textarea id="nmOr" style="min-height:90px">' + esc((n.order || []).join('\n')) + '</textarea>', { hint: '노무사 양식 파일을 올리면 그 순서를 그대로 가져옵니다. 없는 사람은 뒤에 붙습니다.' });
  } else if (n.layout === 'grid') {
    h += '<div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">' + fld('왼쪽 칸 (머리글 | 항목)', '<textarea id="nmLe" style="min-height:120px;font-family:monospace">' + esc(n.left) + '</textarea>') +
      fld('오른쪽 합계 칸 (머리글 | 항목)', '<textarea id="nmTo" style="min-height:120px;font-family:monospace">' + esc(n.tot) + '</textarea>') + '</div>' +
      fld('날짜 칸에 넣을 것', '<select id="nmD">' + sel([['work', '근무시간'], ['inout', '출퇴근 시각 (08:30~17:30)'], ['in', '출근 시각'], ['ot', '연장 시간'], ['leave', '휴가 이름']], n.day) + '</select>');
  } else h += fld('칸 (머리글 | 항목), 위에서부터 왼쪽→오른쪽', '<textarea id="nmC" style="min-height:200px;font-family:monospace">' + esc(n.cols) + '</textarea>');
  h += '<div class="sub" style="margin:6px 0 10px;line-height:1.8">항목: ' + fl + '</div><button class="btn pri" onclick="nomuSave()">저장</button></div>';
  h += '<div class="card"><h3>미리 보기 — ' + esc(CP.m) + ' (앞 몇 줄)</h3>' + (prev.length > 1 ? '<div style="overflow:auto"><table class="t">' + prev.map(function (r, i) { var tg = i === (n.title ? 1 : 0) ? 'th' : 'td'; return '<tr>' + r.map(function (c) { return '<' + tg + ' style="white-space:nowrap">' + esc(c) + '</' + tg + '>'; }).join('') + '</tr>'; }).join('') + '</table></div>' : '<div class="sub">이 달 변환 기록이 없어 미리 볼 수 없습니다.</div>') + '</div>';
  return h;
}
function nomuSave(relayout) {
  var n = nomuCfg(), g = function (id) { var e = document.getElementById(id); return e ? e.value : null; };
  if (g('nmL') != null) n.layout = g('nmL'); if (g('nmT') != null) n.tf = g('nmT'); if (g('nmTi') != null) n.title = g('nmTi'); if (g('nmFi') != null) n.file = g('nmFi') || '근태_노무사';
  var z = document.getElementById('nmZ'); if (z) n.zeroBlank = z.checked;
  if (g('nmC') != null) n.cols = g('nmC'); if (g('nmLe') != null) n.left = g('nmLe'); if (g('nmTo') != null) n.tot = g('nmTo'); if (g('nmD') != null) n.day = g('nmD'); if (g('nmBk') != null) n.blk = g('nmBk'); if (g('nmOr') != null) n.order = g('nmOr').split(/\n/).map(function (x) { return x.trim(); }).filter(String);
  chg('cfg', 'nomu', '노무사 양식 설정 바꿈'); save(); if (!relayout) toast('저장했습니다'); render();
}
function nomuGuess(hd) { var n = capsNorm(hd), best = 'blank', bl = 0; Object.keys(NOMU_SYN).forEach(function (k) { NOMU_SYN[k].forEach(function (w) { var ww = capsNorm(w); if (n.indexOf(ww) >= 0 && ww.length + (n === ww ? 50 : 0) > bl) { bl = ww.length + (n === ww ? 50 : 0); best = k; } }); }); return best; }
function nomuFromFile(inp) {
  capsReadFile(inp, function (aoa, fname) {
    var hi = capsHead(aoa, NOMU_SYN), head = (aoa[hi] || []).map(function (x) { return String(x).trim(); }), n = nomuCfg();
    var dayIdx = head.map(function (x, i) { return /^(\d{1,2})(일)?$/.test(x) && +x.replace('일', '') >= 1 && +x.replace('일', '') <= 31 ? i : -1; }).filter(function (i) { return i >= 0; });
    var ln = function (x) { return x + ' | ' + nomuGuess(x); };
    var bk = nomuBlockRead(aoa); if (bk) { n.layout = 'block'; n.blk = bk.blk; n.order = bk.order; n.title = bk.title; n.file = fname.replace(/\.[^.]+$/, '').replace(/^\d+월\s*/, '{월}월 ').trim(); n.sample = true; chg('cfg', 'nomu', '노무사 양식 파일에서 읽음 ' + fname + ' (사람마다 ' + bk.n + '줄, ' + bk.order.length + '명)'); save(); toast('노무사 양식을 읽었습니다: 사람마다 ' + bk.n + '줄 · ' + bk.order.length + '명 순서'); render(); return; }
    if (dayIdx.length >= 28) { n.layout = 'grid'; n.left = head.slice(0, dayIdx[0]).filter(String).map(ln).join('\n'); n.tot = head.slice(dayIdx[dayIdx.length - 1] + 1).filter(String).map(ln).join('\n'); }
    else { n.layout = 'list'; n.cols = head.filter(String).map(ln).join('\n'); }
    if (hi > 0) { var t = (aoa[0] || []).filter(String).join(' '); if (t) n.title = t; }
    n.file = fname.replace(/\.[^.]+$/, '').replace(/[\d-]+$/, '').trim() || n.file; n.sample = true;
    chg('cfg', 'nomu', '노무사 양식 파일에서 읽음 ' + fname); save(); toast('양식을 읽었습니다. 항목이 맞는지 확인하세요'); render();
  });
}
/* ---------- 캡스 칸 ---------- */
function capsSrcView() {
  var c = capsCfg(), head = CP.aoa ? (CP.aoa[c.hRowLast || 0] || []) : (c.lastHead || []), map = c.useSaved && Object.keys(c.map).length ? c.map : (c.lastMap || {});
  var h = '<div class="card"><h3>' + ic('gear') + '캡스 엑셀의 어느 칸이 무엇인지</h3><div class="sub" style="margin-bottom:8px">보통은 자동으로 찾습니다. 못 찾거나 틀리면 여기서 고르고 「이대로 고정」하세요. 일별 출퇴근 표면 「출근 시각·퇴근 시각」을, 찍을 때마다 한 줄씩 나오는 출입 기록이면 「일시」(또는 날짜+시각)와 「출입 구분」을 고릅니다.</div>';
  if (!head.length) return h + '<div class="sub">먼저 「변환」에서 캡스 파일을 한 번 올려 주세요.</div></div>';
  h += '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">' + Object.keys(CAPS_FLD).map(function (k) {
    return fld(CAPS_FLD[k], '<select id="cs_' + k + '">' + sel(head.map(function (x, i) { return [i, (i + 1) + '. ' + x]; }), map[k] != null ? map[k] : '', '없음') + '</select>');
  }).join('') + '</div>' + fld('지각으로 보지 않는 여유 (분)', inp('csG', c.grace, { type: 'number', im: 'numeric' }), { hint: '시업 ' + W().start + ' · 예: 5분이면 08:35까지 지각 아님' }) +
    '<div class="row" style="gap:8px;margin-top:8px"><button class="btn pri" onclick="capsSrcSave(true)">이대로 고정</button><button class="btn" onclick="capsSrcSave(false)">자동으로 찾기로 되돌림</button></div>' +
    (c.useSaved ? '<div class="note" style="margin-top:8px">지금은 고정한 칸으로 읽습니다 (머리글 ' + ((c.hRow || 0) + 1) + '번째 줄).</div>' : '') + '</div>';
  return h;
}
function capsSrcSave(fix) {
  var c = capsCfg(), map = {};
  Object.keys(CAPS_FLD).forEach(function (k) { var v = document.getElementById('cs_' + k).value; if (v !== '') map[k] = +v; });
  c.grace = +(document.getElementById('csG').value || 0); c.useSaved = !!fix; if (fix) { c.map = map; c.hRow = c.hRowLast || 0; }
  chg('cfg', 'caps', fix ? '캡스 칸 고정' : '캡스 칸 자동'); save();
  if (CP.aoa) { var m = CP.m, b = capsBuild(CP.aoa, m), old = capsRec(m); if (b.rows.length && confirm('지금 올린 파일을 이 설정으로 다시 읽을까요?')) { put('capsmon', { id: old ? old.id : 'cm' + m.replace('-', ''), month: m, file: CP.file, at: nowIso(), by: ME.id, mode: b.mode, rows: b.rows }); go('caps/run/' + m); } }
  toast('저장했습니다'); render();
}

/* ---------- 노무사에게 파일 보내기 (2026-12-10) ----------
   캡스 파일을 올리면 노무사 양식을 바로 만들고, 「노무사에게 보내기」 한 번으로 파일을 넘깁니다. 서버 없음.
   - 휴대폰·윈도 크롬: 공유 창이 열려 카톡·메일 등을 고르면 파일이 붙은 채로 보냄 (받는 메일·제목·본문은 미리 채움)
   - 공유 창이 없는 브라우저: 파일 내려받기 + 메일 쓰기 창(받는 사람·제목·본문 채움) → 파일만 끌어 붙임
   - 직원 개인정보가 회사 밖으로 나가므로 보내기 전 한 번 확인하고, 보낸 기록을 남김 */
function mailCfg() {
  var c = S.cfg.mail || (S.cfg.mail = {});
  if (c.subj == null) c.subj = '[{회사}] {년}년 {월}월 근태 자료';
  if (c.body == null) c.body = '{노무사}님, 안녕하세요.\n{회사} {년}년 {월}월 근태 자료를 보내 드립니다.\n\n- 인원: {인원}명\n- 고친 줄: {고친줄}줄 (사유는 비고 칸)\n\n확인 부탁드립니다.\n{보내는사람} 드림';
  c.sent = c.sent || [];
  return c;
}
function mailFill(s, m) {
  var c = mailCfg(), rec = capsRec(m) || { rows: [] }, sum = capsSum(rec.rows.filter(function (r) { return r.staff; }));
  return String(s || '').replace(/\{회사\}/g, S.co.name || '').replace(/\{년\}/g, m.slice(0, 4)).replace(/\{월\}/g, +m.slice(5)).replace(/\{노무사\}/g, c.who || '노무사')
    .replace(/\{인원\}/g, sum.length).replace(/\{고친줄\}/g, rec.rows.filter(function (r) { return r.edited; }).length).replace(/\{보내는사람\}/g, (ME && ME.name) || '');
}
function capsMailView() {
  var c = mailCfg(), h = '<div class="card"><h3>' + ic('gear') + '노무사에게 보내기</h3>' +
    '<div class="sub" style="margin-bottom:8px">캡스 파일을 올리면 노무사 양식이 바로 만들어지고, 「노무사에게 보내기」를 누르면 파일이 붙은 채로 카톡·메일 보내기 창이 열립니다. 한 번 적어 두면 매달 그대로 씁니다.</div>' +
    '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">' +
    fld('노무사(사무소) 이름', inp('mlWho', c.who, { ph: '예: OO노무법인 김OO 노무사' })) +
    fld('노무사 메일', inp('mlTo', c.to, { type: 'email', ph: '예: labor@example.com' }), { hint: '카톡으로만 보내면 비워 둬도 됩니다' }) +
    fld('참조 메일 (회사 담당자 등)', inp('mlCc', c.cc, { ph: '여러 개는 쉼표로' })) + '</div>' +
    fld('제목', inp('mlSubj', c.subj)) + fld('본문 (카톡에도 같이 붙음)', '<textarea id="mlBody" style="min-height:150px">' + esc(c.body) + '</textarea>', { hint: '{회사} {년} {월} {노무사} {인원} {고친줄} {보내는사람} 이 바뀝니다' }) +
    '<div class="row" style="gap:8px;margin-top:8px"><button class="btn pri" onclick="capsMailSave()">저장</button></div></div>';
  h += '<div class="card"><h3>보낸 기록</h3>' + (c.sent.length ? '<table class="t"><thead><tr><th>보낸 때</th><th>달</th><th>받는 곳</th><th>방법</th><th>보낸 사람</th></tr></thead><tbody>' + c.sent.slice().reverse().slice(0, 24).map(function (x) { var u = userOf(x.by) || {}; return '<tr><td>' + esc(String(x.at).replace('T', ' ').slice(0, 16)) + '</td><td>' + esc(x.m) + '</td><td>' + esc(x.to) + '</td><td>' + esc(x.how) + '</td><td>' + esc(u.name || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="sub">아직 보낸 적이 없습니다.</div>') + '</div>';
  return h;
}
function capsMailSave() {
  var c = mailCfg(), v = function (id) { return document.getElementById(id).value.trim(); };
  var to = v('mlTo'); if (to && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return toast('메일 모양이 아닙니다');
  c.who = v('mlWho'); c.to = to; c.cc = v('mlCc'); c.subj = v('mlSubj'); c.body = document.getElementById('mlBody').value;
  chg('cfg', 'mail', '노무사 보내기 설정 바꿈 (' + (c.who || to || '-') + ')'); save(); toast('저장했습니다'); render();
}
function capsSendBox(m, rec, fl, un) {
  var c = mailCfg(), last = c.sent.filter(function (x) { return x.m === m; }).pop();
  return '<div class="note" style="margin-bottom:10px;border-left-color:#C2410C"><b>노무사에게 보내기</b>' + (c.who || c.to ? ' — ' + esc(c.who || '') + ' ' + esc(c.to || '') : ' — <a style="cursor:pointer" onclick="go(\'caps/send/' + m + '\')">노무사 이름·메일 적어 두기</a>') +
    (last ? ' · <span class="tag ok">' + esc(String(last.at).replace('T', ' ').slice(5, 16)) + ' 보냄 (' + esc(last.how) + ')</span>' : '') +
    (fl || un ? '<div class="sub" style="margin-top:4px">확인 필요 ' + fl + '줄' + (un ? ' · 못 찾은 이름 ' + un : '') + ' — 고친 뒤 보내는 것을 권합니다.</div>' : '<div class="sub" style="margin-top:4px">확인 필요한 줄이 없습니다. 바로 보내도 됩니다.</div>') +
    '<div class="row" style="margin-top:8px"><button class="btn pri" onclick="capsSend(\'' + m + '\')">' + ic('down') + (last ? '다시 보내기' : '노무사에게 보내기') + '</button></div></div>';
}
function capsBlob(m, cb) {
  if (nomuCfg().layout === 'block') return nomuBlockXlsx(m, function (blob, fn) { cb(blob, fn, { block: blob }); });
  var aoa = nomuAoa(m); if (aoa.length < 2) return toast('보낼 줄이 없습니다 (직원을 못 찾은 줄은 빠집니다)');
  var n = nomuCfg(), name = (n.file || '근태_노무사') + '_' + m + '.xlsx';
  capsXlsx(function () { var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = (aoa[n.title ? 1 : 0] || []).map(function (h) { return { wch: Math.max(4, String(h).length * 2 + 2) }; }); XLSX.utils.book_append_sheet(wb, ws, m); cb(new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name, wb); });
}
function capsSendLog(m, how, to) { var c = mailCfg(); c.sent.push({ m: m, at: nowIso(), by: ME ? ME.id : '', to: to, how: how }); chg('capsmon', m, '노무사에게 보냄 (' + how + ') ' + to); save(); }
function capsSend(m) {
  var c = mailCfg(), subj = mailFill(c.subj, m), body = mailFill(c.body, m), who = c.who || c.to || '노무사';
  if (!confirm(who + ' 에게 「' + subj + '」\n직원 근태 자료(엑셀)를 보냅니다. 보낼까요?')) return;
  capsBlob(m, function (blob, name, wb) {
    var file = null; try { file = new File([blob], name, { type: blob.type }); } catch (e) { }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: subj, text: body }).then(function () { capsSendLog(m, '공유 (카톡·메일 등)', who); toast('보냈습니다'); render(); })
        .catch(function (e) { if (e && e.name === 'AbortError') toast('보내기를 취소했습니다'); else capsMailto(m, c, subj, body, name, wb); });
    } else capsMailto(m, c, subj, body, name, wb);
  });
}
function capsMailto(m, c, subj, body, name, wb) {
  if (wb && wb.block) { var a = document.createElement('a'); a.href = URL.createObjectURL(wb.block); a.download = name; a.click(); } else XLSX.writeFile(wb, name);
  if (c.to) location.href = 'mailto:' + encodeURIComponent(c.to) + '?' + (c.cc ? 'cc=' + encodeURIComponent(c.cc) + '&' : '') + 'subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body + '\n\n(붙임: ' + name + ')');
  capsSendLog(m, '파일 받기 + 메일 창', c.who || c.to || '노무사');
  modal('<h3>파일을 받았습니다 — 붙여서 보내세요</h3><div class="sub" style="line-height:1.8">' + (c.to ? '메일 쓰기 창을 열었습니다 (받는 사람·제목·본문 채움).<br>' : '') + '① 방금 받은 <b>' + esc(name) + '</b> 를 메일·카톡에 끌어다 놓고<br>② 내용을 확인한 뒤 보내세요.<br><br>아래 글은 복사해 그대로 쓰면 됩니다.</div><textarea style="min-height:120px;margin-top:8px">' + esc((c.to ? '받는 사람: ' + c.to + '\n' : '') + '제목: ' + subj + '\n\n' + body) + '</textarea><div class="acts"><button class="btn pri" onclick="closeModal();render()">닫기</button></div>');
}
function capsAuto(m) {
  toast('노무사 양식을 만들었습니다 — 확인 뒤 「노무사에게 보내기」를 누르세요');
  setTimeout(function () { var b = document.querySelector('[onclick^="capsSend("]'); if (b) b.scrollIntoView({ block: 'center' }); }, 300);
}

/* ---------- 사람마다 여러 줄 양식 (승산정밀 노무사 양식, 2026-12-10) ----------
   제목 한 줄 → 사람마다 [번호 | 이름 | 날짜·요일·정상·연장·야간·야간특근·휴일근무·공휴일유급·연차사용·주휴일(일)] 10줄
   날짜 칸 1~31 (D~AH), 끝 칸 AI 에 합계(SUM). 일요일 칸 노란 바탕, 이름·합계 칸 연두 바탕. 시간 단위, 0.5시간 */
var NOMU_BLK = '날짜 | date\n요일 | dow\n정상 | reg\n연장 | ot\n야간 | night\n야간특근 | nightx\n휴일근무 | hol\n공휴일유급 | phol\n연차사용 | leave\n주휴일(일) | wkhol';
var BLK_KEY = { '날짜': 'date', '요일': 'dow', '정상': 'reg', '연장': 'ot', '야간': 'night', '야간특근': 'nightx', '휴일근무': 'hol', '공휴일유급': 'phol', '연차사용': 'leave', '주휴일(일)': 'wkhol', '주휴일': 'wkhol', '휴일': 'hol', '연차': 'leave', '특근': 'nightx' };
function hh05(min) { var h = Math.floor((min || 0) / 30) / 2; return h > 0 ? h : ''; }
// 하루 값 (승산정밀 노무사 양식 11월분에서 확인한 규칙)
//  평일: 정상 = 시업~종업(08:30~17:30) 안에서 일한 시간(점심 뺌), 연장 = 종업 뒤 일한 시간 — 늦게 오면 정상만 줄어듦
//  토요일(무급휴무일) 근무: 모두 연장 / 일요일·공휴일 근무: 휴일근무
//  야간 = 22:00~06:00 안의 시간, 저녁에 시작하는 야간 근무자는 앞 8시간 정상·나머지 연장
//  주휴일(일) = 일요일 8시간 (입사일 전·퇴사 뒤 빼기), 공휴일유급 = 평일 공휴일 8시간
//  야간특근은 규칙을 아직 몰라 비워 둠 → 「고치기」에서 직접 넣음 (r.nx)
function mn(hm) { return +hm.slice(0, 2) * 60 + +hm.slice(3, 5); }
function blkDay(r, d, s) {
  var o = {}, w = W(), sun = dow(d) === 0, sat = dow(d) === 6, ph = (S.cfg.holidays || []).indexOf(d) >= 0, day8 = (w.day || 480) / 60;
  var hired = !s || ((!s.hire || s.hire <= d) && (!s.left || s.left >= d));
  if (sun && hired) o.wkhol = day8;
  if (ph && !sun && !sat && hired) o.phol = day8;
  if (!r) return o;
  var lv = r.leave || '';
  if (/연차|경조|병가/.test(lv) && !r.in) o.leave = day8;
  if (/반차/.test(lv)) o.leave = day8 / 2;
  if (r.nx) o.nightx = +r.nx;
  if (!(r.in && r.out)) return o;
  var a = mn(r.in), b = mn(r.out) + (r.next || r.out < r.in ? 1440 : 0), st = mn(w.start), en = mn(w.end), brk = function (x, y) { var t2 = 0; (w.breaks || []).forEach(function (k) { [0, 1440].forEach(function (o2) { t2 += Math.max(0, Math.min(y, mn(k[1]) + o2) - Math.max(x, mn(k[0]) + o2)); }); }); return t2; };
  var span = function (x, y) { return y > x ? y - x - brk(x, y) : 0; }, work = span(a, b);
  var nf = mn(w.nightFrom || '22:00'), nt = mn(w.nightTo || '06:00'), night = 0;
  [-1440, 0, 1440].forEach(function (o2) { var x = Math.max(a, nf + o2), y = Math.min(b, nt + 1440 + o2); if (y > x) night += y - x - brk(x, y); });
  if (night) o.night = hh05(night);
  if (sun || ph) { o.hol = hh05(work); return o; }
  if (sat) { o.ot = hh05(work); return o; }
  if (a >= en) { o.reg = hh05(Math.min(work, w.day || 480)); o.ot = hh05(work - Math.min(work, w.day || 480)); return o; }   // 저녁 시작 야간 근무
  o.reg = hh05(span(Math.max(a, st), Math.min(b, en))); o.ot = hh05(span(Math.max(a, en), b));
  return o;
}
function nomuBlock(m) {
  var n = nomuCfg(), rec = capsRec(m), rows = rec ? rec.rows.filter(function (r) { return r.staff; }) : [], days = monthDays(m);
  var blk = nomuLines(n.blk || NOMU_BLK), by = {};
  rows.forEach(function (r) { (by[r.staff] = by[r.staff] || {})[r.date] = r; });
  var ids = Object.keys(by), order = (n.order || []).map(function (nm) { var s = capsStaff('', nm); return s && s.id; }).filter(Boolean);
  ids.sort(function (a, b) { var ia = order.indexOf(a), ib = order.indexOf(b); if (ia < 0) ia = 999; if (ib < 0) ib = 999; if (ia !== ib) return ia - ib; return (staffOf(a).no || '') < (staffOf(b).no || '') ? -1 : 1; });
  var aoa = [], ppl = [];
  ids.forEach(function (sid, pi) {
    var s = staffOf(sid), per = days.map(function (d) { return blkDay(by[sid][d], d, s); });
    blk.forEach(function (b, bi) {
      var k = b[1], line = [bi === 0 ? pi + 1 : '', bi === 0 ? s.name : '', b[0]];
      for (var i = 0; i < 31; i++) {
        var d = days[i];
        line.push(!d ? '' : k === 'date' ? i + 1 : k === 'dow' ? '일월화수목금토'[dow(d)] : (per[i][k] == null ? '' : per[i][k]));
      }
      line.push(k === 'date' || k === 'dow' ? '' : line.slice(3).reduce(function (a, v) { return a + (typeof v === 'number' ? v : 0); }, 0));
      aoa.push(line);
    });
    ppl.push(s.name);
  });
  return { aoa: aoa, n: blk.length, ppl: ppl, days: days, keys: blk.map(function (b) { return b[1]; }) };
}
function nomuBlockRead(aoa) {
  // C열에 「날짜」「요일」「정상」 이 반복되면 이 양식
  var starts = [];
  aoa.forEach(function (r, i) { if (String(r[2] || '').trim() === '날짜' && String((aoa[i + 1] || [])[2] || '').trim() === '요일') starts.push(i); });
  if (starts.length < 1) return null;
  var n = starts.length > 1 ? starts[1] - starts[0] : 10, labels = [];
  for (var i = 0; i < n; i++) { var lb = String((aoa[starts[0] + i] || [])[2] || '').trim(); if (lb) labels.push(lb); }
  var title = starts[0] > 0 ? String((aoa[0] || []).filter(String)[0] || '') : '';
  return { n: labels.length, blk: labels.map(function (lb) { return lb + ' | ' + (BLK_KEY[lb] || BLK_KEY[lb.replace(/\(.*\)/, '')] || 'blank'); }).join('\n'), order: starts.map(function (i) { return String(aoa[i][1] || '').trim(); }).filter(String), title: title.replace(/^\d+월/, '{월}월') };
}
function exceljs(cb) {
  if (window.ExcelJS) return cb();
  toast('엑셀 만드는 부품을 불러옵니다…');
  var s = document.createElement('script'); s.src = libUrl('https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'); s.onload = cb;
  s.onerror = function () { toast('인터넷 연결이 없어 엑셀을 못 만듭니다'); }; document.head.appendChild(s);
}
function nomuBlockXlsx(m, cb) {
  var n = nomuCfg(), B = nomuBlock(m); if (!B.aoa.length) return toast('보낼 줄이 없습니다 (직원을 못 찾은 줄은 빠집니다)');
  var fname = String(n.file || '{월}월 근태정리분').replace('{월}', +m.slice(5)).replace('{년}', m.slice(0, 4)) + '.xlsx';
  exceljs(function () {
    var wb = new ExcelJS.Workbook(), ws = wb.addWorksheet((+m.slice(5)) + '월', { pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.25, right: 0.25, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }, printTitlesRow: '1:1' } });
    var F = { name: '맑은 고딕', size: 10 }, thin = { style: 'thin' }, med = { style: 'medium' };
    var fill = function (c) { return { type: 'pattern', pattern: 'solid', fgColor: { argb: c } }; }, SUN = fill('FFB4A7D6'), GRN = fill('FFFCE4D6'), LAB = fill('FFF8CBAD'), merges = [];
    ws.columns = [{ width: 4.5 }, { width: 3.4 }, { width: 9.1 }].concat(Array.from({ length: 31 }, function () { return { width: 3.6 }; })).concat([{ width: 6.2 }]);
    ws.addRow([nomuTitle({ title: n.title || '{월}월 근태계' }, m)]); ws.mergeCells(1, 1, 1, 35);
    var t = ws.getCell(1, 1); t.font = { name: '맑은 고딕', size: 24, bold: true }; t.alignment = { horizontal: 'center', vertical: 'middle' }; ws.getRow(1).height = 31.5;
    B.aoa.forEach(function (line, i) {
      var r = ws.addRow(line), bi = i % B.n, k = B.keys[bi]; r.height = 16.5;
      r.eachCell({ includeEmpty: true }, function (c, ci) {
        if (ci > 35) return;
        c.font = F; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: ci === 2 };
        c.border = { left: ci === 1 ? med : thin, right: ci === 35 ? med : thin, top: bi === 0 ? med : thin, bottom: bi === B.n - 1 ? med : thin };
        var d = B.days[ci - 4]; if (ci >= 4 && ci <= 34 && d && dow(d) === 0) c.fill = SUN;
        if (ci === 2 || ci === 35) c.fill = GRN;
        if (ci === 3 && /^(ot|night|nightx|hol)$/.test(k)) c.fill = LAB;
        if (ci >= 4 && ci <= 34 && k !== 'date' && k !== 'dow') c.numFmt = '0.0_);[Red]\\(0.0\\)';
      });
      var rn = r.number;
      if (k !== 'date' && k !== 'dow') { var sc = r.getCell(35); sc.value = { formula: 'SUM(D' + rn + ':AH' + rn + ')', result: line[34] || 0 }; sc.numFmt = '0.0'; sc.font = { name: '맑은 고딕', size: 11 }; }
      if (bi === 0) { merges.push([rn, 1, rn + B.n - 1, 1], [rn, 2, rn + B.n - 1, 2], [rn, 35, rn + 1, 35]); r.getCell(2).font = { name: '맑은 고딕', size: 11, bold: true }; r.getCell(1).font = { name: '맑은 고딕', size: 11 }; }
    });
    merges.forEach(function (g) { ws.mergeCells(g[0], g[1], g[2], g[3]); });
    ws.eachRow(function (r, i) { if (i > 1) r.height = 16.5; });
    ws.views = [{ state: 'frozen', xSplit: 3, ySplit: 1 }];
    wb.xlsx.writeBuffer().then(function (buf) { cb(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fname); });
  });
}
