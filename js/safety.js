// 팩토리ONE © 2026 이상호 — 안전관리
// TBM(작업 전 안전점검): 반장이 주제 고름 → 작업자는 휴대폰 첫 화면에서 모국어로 읽고 「확인」 (참석 기록)
// 위험성평가(가능성×중대성 → 개선 → 다시 평가) / 안전교육(모국어 자료·이수 확인·반기 시간 현황) / 사고·아차사고 / 안전보건 기록(점검 항목은 설정값)
// 교육 시간·기록 항목은 「설정」 값(예시) — 법 기준은 회사가 확인해 고침
'use strict';
var SF = {}, ACC_PHOTO = '';
function sfCfg() { return S.cfg.safety || {}; }
function tbmOf(d, ln) { return byId('tbm', 'tbm' + d.replace(/-/g, '') + ln); }
function riskLv(x) { var c = sfCfg(), v = (+x.freq || 0) * (+x.sev || 0); return v >= (+c.riskHigh || 10) ? 'high' : v >= (+c.riskMid || 5) ? 'mid' : 'low'; }
function riskTag(x) { var l = riskLv(x), v = (+x.freq || 0) * (+x.sev || 0); return '<span class="tag ' + (l === 'high' ? 'bad' : l === 'mid' ? 'warn' : 'ok') + '">' + v + ' ' + (l === 'high' ? '높음' : l === 'mid' ? '보통' : '낮음') + '</span>'; }
function half(d) { return d.slice(0, 4) + (d.slice(5, 7) <= '06' ? '-1' : '-2'); }
function isOffice(s) { return !s.ln; }
function eduNeed(s) { var c = sfCfg(); return isOffice(s) ? +c.eduOffice || 0 : +c.eduField || 0; }
function eduHrs(sid, h2) { return L('sedu').filter(function (e) { return half(e.date) === h2 && /정기/.test(e.kind); }).reduce(function (q, e) { return q + ((e.att || []).some(function (a) { return a.staff === sid; }) ? +e.hours || 0 : 0); }, 0); }
function sedTxt(e, lg) { return (e.mat || {})[lg] || (e.mat || {}).ko || ''; }

V.safety = function (arg) {
  arg = arg || ''; var a = arg.split('/');
  if (a[0] === 'edu' && a[1]) return eduDetail(a[1]);
  if (a[0] === 'risk' && a[1]) return riskDetail(a[1]);
  var tab = a[0] || 'tbm', tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'safety/' + k + '\')">' + lb + '</a>'; };
  var h = '<div class="tabs">' + tb('tbm', 'TBM (작업 전)') + tb('risk', '위험성평가') + tb('edu', '안전교육') + tb('acc', '사고·아차사고') + tb('rec', '안전보건 기록') + '</div>';
  h += tab === 'risk' ? riskList() : tab === 'edu' ? eduList() : tab === 'acc' ? accList() : tab === 'rec' ? recView() : tbmView(a[1]);
  return { title: '안전관리', html: h };
};

/* ---------- TBM ---------- */
function tbmView(d) {
  d = d || today();
  var my = ME.role === 'lead' && myStaff() ? myStaff().ln : '', ls = lines().filter(function (l) { return !my || l.id === my; });
  var h = '<div class="bar"><input type="date" value="' + d + '" onchange="go(\'safety/tbm/\'+this.value)" style="width:auto"><span class="sp"></span><span class="sub">반장이 주제를 고르고 시작하면, 작업자는 휴대폰 첫 화면에서 모국어로 보고 「확인」을 누릅니다</span>' + (roleIn('adm fm ceo') ? '<button class="btn" onclick="tbmTopicEdit()">주제 목록 고치기</button>' : '') + '</div>';
  h += ls.map(function (l) {
    var x = tbmOf(d, l.id), mem = activeStaff().filter(function (s) { return s.ln === l.id; }), att = attOfDay(d).filter(function (a) { return a.date === d && a.in; }).map(function (a) { return a.staff; });
    var here = mem.filter(function (s) { return att.indexOf(s.id) >= 0; }), ok = x ? x.ack || [] : [];
    return '<div class="card"><h3>' + esc(l.name) + ' ' + (x ? '<span class="tag ok">' + esc(staffName(x.leader)) + ' · ' + (x.at || '').slice(11, 16) + '</span> <span class="tag ' + (ok.length >= here.length ? 'ok' : 'warn') + '">확인 ' + ok.length + ' / 출근 ' + here.length + '</span>' : '<span class="tag warn">아직 안 함</span>') + '</h3>' +
      (x ? '<div>' + x.topics.map(function (k) { return '<span class="tag" style="margin:2px">' + esc(k) + '</span>'; }).join('') + '</div>' + (x.memo ? '<div class="sub" style="margin-top:6px">' + esc(x.memo) + '</div>' : '') + '<div class="sub" style="margin-top:6px">확인 안 한 출근자: ' + (here.filter(function (s) { return !ok.some(function (o) { return o.staff === s.id; }); }).map(function (s) { return esc(s.name); }).join(', ') || '없음') + '</div>' : '') +
      (roleIn('lead adm fm') ? '<div class="row noprint" style="margin-top:8px"><button class="btn ' + (x ? '' : 'pri') + '" onclick="tbmEdit(\'' + d + '\',\'' + l.id + '\')">' + (x ? '고치기' : 'TBM 시작') + '</button>' + (x ? '<button class="btn" onclick="tbmAll(\'' + d + '\',\'' + l.id + '\')">출근자 모두 확인 처리</button>' : '') + '</div>' : '') + '</div>';
  }).join('');
  var n30 = {}; L('tbm').filter(function (x) { return x.date >= addDays(d, -30); }).forEach(function (x) { n30[x.ln] = (n30[x.ln] || 0) + 1; });
  h += '<div class="card"><h3>최근 30일 TBM 횟수</h3>' + lines().map(function (l) { return '<span class="tag" style="margin:2px">' + esc(l.name) + ' ' + (n30[l.id] || 0) + '회</span>'; }).join('') + '</div>';
  return h;
}
function tbmEdit(d, ln) {
  var x = tbmOf(d, ln) || { topics: [] }, tp = sfCfg().tbmTopics || [];
  modal('<h2>TBM — ' + esc(lineName(ln)) + ' · ' + d + '</h2><div class="sub">오늘 할 일에 맞는 주제를 고르세요. 작업자 화면에는 번역된 문장이 나옵니다 (새로 적은 주제는 한국어 그대로).</div><div style="margin:10px 0">' + tp.map(function (k) { return '<label class="chk" style="display:flex;min-height:40px;padding:4px 0"><input type="checkbox" class="tbT" value="' + esc(k) + '" ' + (x.topics.indexOf(k) >= 0 ? 'checked' : '') + '> ' + esc(k) + '</label>'; }).join('') + '</div><div class="fl">' + fld('그 밖에 오늘 주의할 것', '<textarea id="tbM" style="min-height:60px" placeholder="예) 2호기 주축 이상음 — 가공 중 문 열지 말 것">' + esc(x.memo || '') + '</textarea>', { cls: 'wf' }) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="tbmSave(\'' + d + '\',\'' + ln + '\')">' + ic('check') + '저장</button></div>');
}
function tbmSave(d, ln) {
  var tp = Array.prototype.map.call(document.querySelectorAll('.tbT:checked'), function (e) { return e.value; }); if (!tp.length && !val('tbM')) { toast('주제를 하나 이상 고르세요'); return; }
  var x = tbmOf(d, ln) || { id: 'tbm' + d.replace(/-/g, '') + ln, date: d, ln: ln, ack: [], leader: ME.staff || '' };
  x.topics = tp; x.memo = val('tbM'); if (!x.leader) x.leader = ME.staff || ''; put('tbm', x); closeModal(); render();
}
function tbmAll(d, ln) { var x = tbmOf(d, ln), att = attOfDay(d).filter(function (a) { return a.date === d && a.in; }).map(function (a) { return a.staff; }); activeStaff().filter(function (s) { return s.ln === ln && att.indexOf(s.id) >= 0 && !x.ack.some(function (o) { return o.staff === s.id; }); }).forEach(function (s) { x.ack.push({ staff: s.id, at: nowIso(), by: ME.id }); }); put('tbm', x); render(); }
function tbmAck(id) { var x = byId('tbm', id), s = myStaff(); if (!s) return; if (!x.ack.some(function (o) { return o.staff === s.id; })) { x.ack.push({ staff: s.id, at: nowIso(), lang: curLang() }); put('tbm', x); } toast(t('ackDone')); render(); }

// 작업자·반장 첫 화면 카드: 오늘 TBM + 받을 교육
function wkSafetyCard() {
  var s = myStaff(); if (!s || !s.ln) return '';
  var x = tbmOf(today(), s.ln), h = '';
  if (x) { var done = (x.ack || []).some(function (o) { return o.staff === s.id; }); h += '<div class="card" style="margin-top:14px;border-left:5px solid ' + (done ? 'var(--ok,#2E7D32)' : 'var(--acc)') + '"><h3>' + ic('shield') + t('tbmToday') + (done ? ' <span class="tag ok">' + t('ackDone') + '</span>' : '') + '</h3>' + x.topics.map(function (k) { return '<div style="font-size:17px;padding:4px 0">· ' + esc(tOpt(k)) + '</div>'; }).join('') + (x.memo ? '<div class="note" style="margin-top:6px">' + esc(x.memo) + '</div>' : '') + (!done ? '<button class="btn pri" style="width:100%;min-height:54px;font-size:19px;margin-top:8px" onclick="tbmAck(\'' + x.id + '\')">' + ic('check') + t('ackBtn') + '</button>' : '') + '</div>'; }
  var ed = L('sedu').filter(function (e) { return e.date <= today() && e.date >= addDays(today(), -60) && eduFor(e, s) && !(e.att || []).some(function (a) { return a.staff === s.id; }); });
  if (ed.length) h += '<div class="card" style="margin-top:14px"><h3>' + ic('doc') + t('eduTodo') + '</h3>' + ed.map(function (e) { return '<div class="li" style="cursor:pointer" onclick="go(\'mysafe/' + e.id + '\')"><div class="x"><b>' + esc(e.title) + '</b><div class="sub">' + e.date + ' · ' + e.hours + t('hours') + '</div></div><span class="tag warn">' + t('open') + '</span></div>'; }).join('') + '</div>';
  return h;
}
function eduFor(e, s) { return !e.target || e.target === 'all' || e.target === s.ln || (e.target === 'field' && !isOffice(s)) || (e.target === 'office' && isOffice(s)) || (e.target === 'new' && (s.hire || '') >= addDays(e.date, -30)); }
V.mysafe = function (id) {
  var s = myStaff(); if (id) { var e = byId('sedu', id); if (e) { var lg = curLang(), done = (e.att || []).some(function (a) { return a.staff === (s || {}).id; }); return { title: esc(e.title), back: 'mysafe', html: '<div class="card"><div class="sub">' + e.date + ' · ' + e.hours + t('hours') + ' · ' + esc(e.kind) + '</div><h2 style="font-size:21px;margin:4px 0 10px">' + esc(e.title) + '</h2><div style="font-size:17px;line-height:1.7;white-space:pre-wrap">' + esc(sedTxt(e, lg)) + '</div>' + (sedTxt(e, lg) !== sedTxt(e, 'ko') && lg !== 'ko' ? '<details style="margin-top:10px"><summary class="sub">한국어</summary><div style="white-space:pre-wrap">' + esc(sedTxt(e, 'ko')) + '</div></details>' : '') + (done ? '<div class="note" style="margin-top:10px">' + t('ackDone') + '</div>' : '<button class="btn pri" style="width:100%;min-height:54px;font-size:19px;margin-top:12px" onclick="eduAck(\'' + e.id + '\')">' + ic('check') + t('eduAck') + '</button>') + '</div>' }; } }
  var h = wkSafetyCard() || '<div class="card">' + empty(t('noRecord')) + '</div>';
  h += '<div class="card" style="margin-top:14px"><button class="btn" style="width:100%;min-height:54px;font-size:18px" onclick="accNew(1)">' + ic('alert') + t('nearMiss') + '</button><div class="sub" style="margin-top:6px">' + t('nearMissHint') + '</div></div>';
  return { title: t('nav_safe'), html: h };
};
function eduAck(id) { var e = byId('sedu', id), s = myStaff(); if (!s) return; e.att = e.att || []; if (!e.att.some(function (a) { return a.staff === s.id; })) { e.att.push({ staff: s.id, at: nowIso(), lang: curLang() }); put('sedu', e); } toast(t('ackDone')); go('mysafe'); }

/* ---------- 위험성평가 ---------- */
function riskList() {
  var c = sfCfg(), list = L('risk').sort(function (a, b) { return (b.freq * b.sev) - (a.freq * a.sev); }), open = list.filter(function (x) { return !x.done; });
  var h = '<div class="note">위험 요인마다 「가능성(1~' + (c.riskFreq || 5) + ') × 중대성(1~' + (c.riskSev || 4) + ')」으로 점수를 매기고, ' + (c.riskMid || 5) + '점 이상은 개선 대책·담당·기한을 정합니다. 개선 뒤 다시 평가해 점수를 남깁니다. 점수 기준은 설정값(예시)입니다.</div>';
  h += '<div class="bar">' + (roleIn('lead adm fm ceo') ? '<button class="btn pri" onclick="riskEdit()">' + ic('plus') + '위험 요인 추가</button>' : '') + '<span class="sp"></span><button class="btn" onclick="riskCsv()">' + ic('down') + '위험성평가표 CSV</button><button class="btn" onclick="window.print()">' + ic('print') + '인쇄</button></div>';
  var mx = '<table class="t" style="width:auto"><tbody><tr><th>가능성 \\ 중대성</th>' + [1, 2, 3, 4].map(function (s) { return '<th>' + s + '</th>'; }).join('') + '</tr>' + [5, 4, 3, 2, 1].map(function (f) { return '<tr><th>' + f + '</th>' + [1, 2, 3, 4].map(function (s) { var n = open.filter(function (x) { return +x.freq === f && +x.sev === s; }).length, l = riskLv({ freq: f, sev: s }); return '<td style="text-align:center;min-width:44px;background:' + (l === 'high' ? '#F8D7D3' : l === 'mid' ? '#FCEBD5' : '#E4F1E4') + '">' + (n || '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  h += '<div class="g2"><div class="card"><h3>안 끝난 위험 요인 분포</h3>' + mx + '</div><div class="card"><h3>요약</h3>' + kpi('개선 필요 (보통 이상)', open.filter(function (x) { return riskLv(x) !== 'low'; }).length + '<small>건</small>', '기한 지남 ' + open.filter(function (x) { return x.due && x.due < today(); }).length + '건') + '<div class="sub" style="margin-top:8px">마지막 평가 ' + (list.length ? list.map(function (x) { return x.date; }).sort().pop() : '-') + '</div></div></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>공정·장소</th><th>위험 요인</th><th>점수</th><th>개선 대책</th><th>담당·기한</th><th>개선 후</th><th>상태</th></tr></thead><tbody>' + (list.length ? list.map(function (x) { return '<tr style="cursor:pointer" onclick="go(\'safety/risk/' + x.id + '\')"><td>' + esc(x.process) + '</td><td><b>' + esc(x.hazard) + '</b><div class="sub">' + esc(x.cause || '') + '</div></td><td>' + riskTag(x) + '</td><td>' + esc(x.measure || '') + '</td><td>' + (x.owner ? esc(staffName(x.owner)) : '') + (x.due ? '<br>' + x.due + (!x.done && x.due < today() ? ' <span class="tag bad">지남</span>' : '') : '') + '</td><td>' + (x.after ? riskTag(x.after) : '') + '</td><td>' + (x.done ? '<span class="tag ok">개선 완료</span>' : riskLv(x) === 'low' ? '<span class="tag">관리</span>' : '<span class="tag warn">개선 중</span>') + '</td></tr>'; }).join('') : '<tr><td colspan="7">' + empty('위험성평가 기록이 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}
function riskEdit(id) {
  var x = id ? byId('risk', id) : { date: today(), freq: 3, sev: 2 }, c = sfCfg(), n = function (k) { var a = []; for (var i = 1; i <= k; i++) a.push([String(i), String(i)]); return a; };
  modal('<h2>' + (id ? '위험 요인 고치기' : '위험 요인 추가') + '</h2><div class="fl">' + fld('평가일', inp('rkD', x.date, { type: 'date' })) + fld('공정·장소·설비', inp('rkP', x.process, { ph: '예) 5축 MCT 1호기 소재 장착' }), { req: 1 }) + fld('위험 요인', inp('rkH', x.hazard, { ph: '예) 중량 소재(25kg) 수작업 장착 중 허리 부상·발 끼임' }), { cls: 'wf', req: 1 }) + fld('원인', inp('rkC', x.cause), { cls: 'wf' }) +
    fld('가능성', '<select id="rkF">' + sel(n(+c.riskFreq || 5), String(x.freq)) + '</select>', { hint: '1 거의 없음 ~ ' + (c.riskFreq || 5) + ' 자주' }) + fld('중대성', '<select id="rkS">' + sel(n(+c.riskSev || 4), String(x.sev)) + '</select>', { hint: '1 경미 ~ ' + (c.riskSev || 4) + ' 사망·중상' }) +
    fld('개선 대책', '<textarea id="rkM" style="min-height:60px" placeholder="예) 호이스트 설치, 20kg 넘는 소재는 2인 작업">' + esc(x.measure || '') + '</textarea>', { cls: 'wf' }) + fld('담당', '<select id="rkO">' + sel(activeStaff().map(function (s) { return [s.id, s.name]; }), x.owner, '(없음)') + '</select>') + fld('기한', inp('rkDu', x.due, { type: 'date' })) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="riskSave(\'' + (id || '') + '\')">저장</button></div>');
}
function riskSave(id) {
  var x = id ? byId('risk', id) : { id: uid('rk') }; if (!val('rkP') || !val('rkH')) { toast('공정과 위험 요인을 넣어 주세요'); return; }
  x.date = val('rkD'); x.process = val('rkP'); x.hazard = val('rkH'); x.cause = val('rkC'); x.freq = +val('rkF'); x.sev = +val('rkS'); x.measure = val('rkM'); x.owner = val('rkO'); x.due = val('rkDu');
  if (riskLv(x) !== 'low' && !x.measure) { toast('보통 이상은 개선 대책을 적어 주세요'); return; }
  put('risk', x); chg('risk', x.id, id ? '위험성평가 고침' : '위험 요인 추가'); closeModal(); render();
}
function riskDetail(id) {
  var x = byId('risk', id); if (!x) return { title: '위험성평가', html: empty('없음'), back: 'safety/risk' };
  var h = '<div class="card"><div class="sub">' + x.date + ' · ' + esc(x.process) + '</div><h2 style="font-size:21px;margin:4px 0 8px">' + esc(x.hazard) + ' ' + riskTag(x) + '</h2><table class="t"><tbody><tr><th style="width:120px">원인</th><td>' + esc(x.cause || '') + '</td></tr><tr><th>개선 대책</th><td>' + esc(x.measure || '') + '</td></tr><tr><th>담당·기한</th><td>' + (x.owner ? esc(staffName(x.owner)) : '') + ' ' + (x.due || '') + '</td></tr>' + (x.done ? '<tr><th>개선 완료</th><td>' + x.doneAt + ' · ' + esc(x.doneMemo || '') + ' · 다시 평가 ' + riskTag(x.after) + '</td></tr>' : '') + '</tbody></table><div class="row noprint" style="margin-top:10px">' + (roleIn('lead adm fm ceo') ? '<button class="btn" onclick="riskEdit(\'' + id + '\')">' + ic('pen') + '고치기</button>' + (!x.done ? '<button class="btn ok" onclick="riskDone(\'' + id + '\')">개선 완료·다시 평가</button>' : '') : '') + '</div></div>';
  return { title: '위험성평가', html: h, back: 'safety/risk' };
}
function riskDone(id) { var x = byId('risk', id), m = prompt('한 일 (예: 호이스트 설치 12/05)'); if (!m) return; var f = +prompt('개선 뒤 가능성 (1~' + (sfCfg().riskFreq || 5) + ')', '1'), s = +prompt('개선 뒤 중대성 (1~' + (sfCfg().riskSev || 4) + ')', String(x.sev)); if (!f || !s) return; x.done = true; x.doneAt = today(); x.doneMemo = m; x.after = { freq: f, sev: s }; put('risk', x); chg('risk', id, '개선 완료 ' + m); render(); }
function riskCsv() { var rows = [['평가일', '공정·장소', '위험요인', '원인', '가능성', '중대성', '점수', '등급', '개선대책', '담당', '기한', '개선완료일', '개선후가능성', '개선후중대성', '개선후점수']]; L('risk').forEach(function (x) { rows.push([x.date, x.process, x.hazard, x.cause, x.freq, x.sev, x.freq * x.sev, { high: '높음', mid: '보통', low: '낮음' }[riskLv(x)], x.measure, x.owner ? staffName(x.owner) : '', x.due, x.doneAt, x.after ? x.after.freq : '', x.after ? x.after.sev : '', x.after ? x.after.freq * x.after.sev : '']); }); csvDown('위험성평가_' + today(), rows); }

/* ---------- 안전교육 ---------- */
function eduList() {
  var c = sfCfg(), hf = half(today()), st = activeStaff().filter(function (s) { return s.pos !== '대표'; });
  var lack = st.filter(function (s) { return eduHrs(s.id, hf) < eduNeed(s); });
  var h = '<div class="note w">' + esc(c.note || '교육 시간 기준은 예시값입니다. 회사가 확인해 설정에서 고치세요.') + ' 지금 값: 현장직 반기 ' + (c.eduField || 0) + '시간 · 사무직(작업반 없음) 반기 ' + (c.eduOffice || 0) + '시간.</div>';
  h += '<div class="bar">' + (roleIn('adm fm ceo') ? '<button class="btn pri" onclick="eduEdit()">' + ic('plus') + '교육 만들기</button>' : '') + (roleIn('adm ceo') ? '<button class="btn" onclick="sfBaseEdit()">교육·위험 기준값</button>' : '') + '<span class="sp"></span><button class="btn" onclick="eduCsv()">' + ic('down') + '교육 이수 CSV</button></div>';
  h += '<div class="g2"><div class="card"><h3>이번 반기 (' + hf.replace('-1', ' 상반기').replace('-2', ' 하반기') + ') 정기교육 시간</h3><div class="tw" style="max-height:330px;overflow:auto"><table class="t"><tbody>' + st.map(function (s) { var hh3 = eduHrs(s.id, hf), nd = eduNeed(s); return '<tr><td>' + esc(s.name) + (s.foreign ? ' <span class="tag">' + esc(s.lang || '') + '</span>' : '') + '</td><td class="sub">' + (isOffice(s) ? '사무' : esc(lineName(s.ln))) + '</td><td class="n">' + hh3 + ' / ' + nd + '시간</td><td>' + (hh3 >= nd ? '<span class="tag ok">충족</span>' : '<span class="tag warn">' + (nd - hh3) + '시간 남음</span>') + '</td></tr>'; }).join('') + '</tbody></table></div><div class="sub" style="margin-top:6px">모자란 사람 ' + lack.length + '명</div></div>';
  var list = L('sedu').sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  h += '<div class="card"><h3>교육 목록</h3>' + (list.length ? '<table class="t"><tbody>' + list.map(function (e) { var tg = st.filter(function (s) { return eduFor(e, s); }).length; return '<tr style="cursor:pointer" onclick="go(\'safety/edu/' + e.id + '\')"><td>' + e.date + '</td><td><b>' + esc(e.title) + '</b><div class="sub">' + esc(e.kind) + ' · ' + e.hours + '시간 · 자료 ' + Object.keys(e.mat || {}).filter(function (k) { return e.mat[k]; }).join('·') + '</div></td><td class="n">' + (e.att || []).length + ' / ' + tg + '</td></tr>'; }).join('') + '</tbody></table>' : empty('교육 기록이 없습니다')) + '</div></div>';
  return h;
}
function eduEdit(id) {
  var e = id ? byId('sedu', id) : { date: today(), kind: (sfCfg().eduKinds || ['정기교육'])[0], hours: 2, target: 'all', mat: {} };
  modal('<h2>' + (id ? '교육 고치기' : '교육 만들기') + '</h2><div class="fl">' + fld('날짜', inp('edD', e.date, { type: 'date' })) + fld('종류', '<select id="edK">' + sel(sfCfg().eduKinds || ['정기교육'], e.kind) + '</select>') + fld('제목', inp('edT', e.title, { ph: '예) 회전체 끼임 예방·보호구' }), { req: 1, cls: 'wf' }) + fld('시간', inp('edH', e.hours, { im: 'decimal' })) + fld('대상', '<select id="edG">' + sel([['all', '전체'], ['field', '현장직'], ['office', '사무직'], ['new', '최근 입사자']].concat(lines().map(function (l) { return [l.id, l.name]; })), e.target) + '</select>') + fld('강사', inp('edB', e.teacher)) +
    ['ko', 'vi', 'ne', 'en'].map(function (lg) { return fld('교육 내용 — ' + { ko: '한국어', vi: '베트남어', ne: '네팔어', en: '영어' }[lg], '<textarea id="edM_' + lg + '" style="min-height:' + (lg === 'ko' ? 110 : 70) + 'px">' + esc((e.mat || {})[lg] || '') + '</textarea>', { cls: 'wf', hint: lg === 'ko' ? '작업자 휴대폰에 그대로 나옵니다' : '번역을 넣으면 그 언어 작업자에게 이 글이 나옵니다 (없으면 한국어)' }); }).join('') +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="eduSave(\'' + (id || '') + '\')">저장</button></div>');
}
function eduSave(id) { var e = id ? byId('sedu', id) : { id: uid('se'), att: [] }; if (!val('edT') || !val('edM_ko')) { toast('제목과 한국어 내용을 넣어 주세요'); return; } e.date = val('edD'); e.kind = val('edK'); e.title = val('edT'); e.hours = +val('edH') || 0; e.target = val('edG'); e.teacher = val('edB'); e.mat = {}; ['ko', 'vi', 'ne', 'en'].forEach(function (lg) { var v = val('edM_' + lg); if (v) e.mat[lg] = v; }); put('sedu', e); chg('sedu', e.id, id ? '교육 고침' : '교육 만듦'); closeModal(); go('safety/edu/' + e.id); }
function eduDetail(id) {
  var e = byId('sedu', id); if (!e) return { title: '교육', html: empty('없음'), back: 'safety/edu' };
  var st = activeStaff().filter(function (s) { return eduFor(e, s) && s.pos !== '대표'; }), att = e.att || [];
  var h = '<div class="card"><div class="sub">' + e.date + ' · ' + esc(e.kind) + ' · ' + e.hours + '시간' + (e.teacher ? ' · 강사 ' + esc(e.teacher) : '') + '</div><h2 style="font-size:21px;margin:4px 0 8px">' + esc(e.title) + '</h2><div style="white-space:pre-wrap">' + esc(sedTxt(e, 'ko')) + '</div><div class="row noprint" style="margin-top:10px">' + (roleIn('adm fm ceo') ? '<button class="btn" onclick="eduEdit(\'' + id + '\')">' + ic('pen') + '고치기</button>' : '') + '<button class="btn" onclick="window.print()">' + ic('print') + '교육 일지·서명부 인쇄</button></div></div>';
  h += '<div class="card"><h3>이수 ' + att.length + ' / 대상 ' + st.length + '</h3><div class="tw"><table class="t"><thead><tr><th>이름</th><th>' + LW() + '</th><th>언어</th><th>이수</th><th class="noprint"></th><th style="width:90px">서명</th></tr></thead><tbody>' + st.map(function (s) { var a = att.find(function (x) { return x.staff === s.id; }); return '<tr><td>' + esc(s.name) + '</td><td>' + esc(lineName(s.ln)) + '</td><td class="sub">' + esc(s.lang || 'ko') + '</td><td>' + (a ? '<span class="tag ok">' + a.at.slice(0, 16).replace('T', ' ') + '</span>' + (a.by ? ' <span class="sub">대신 기록</span>' : '') : '') + '</td><td class="noprint">' + (!a && roleIn('lead adm fm ceo') ? '<button class="btn sm" onclick="eduMark(\'' + id + '\',\'' + s.id + '\')">이수 처리</button>' : '') + '</td><td></td></tr>'; }).join('') + '</tbody></table></div></div>';
  return { title: '안전교육', html: h, back: 'safety/edu' };
}
function eduMark(id, sid) { var e = byId('sedu', id); e.att = e.att || []; e.att.push({ staff: sid, at: nowIso(), by: ME.id }); put('sedu', e); render(); }
function eduCsv() { var rows = [['교육일', '종류', '제목', '시간', '이름', '사번', '언어', '이수시각']]; L('sedu').forEach(function (e) { (e.att || []).forEach(function (a) { var s = staffOf(a.staff) || {}; rows.push([e.date, e.kind, e.title, e.hours, s.name, s.no, a.lang || s.lang || 'ko', a.at.replace('T', ' ').slice(0, 16)]); }); }); csvDown('안전교육이수_' + today(), rows); }

/* ---------- 사고·아차사고 ---------- */
function accList() {
  var list = L('acc').sort(function (a, b) { return a.date < b.date ? 1 : -1; }), y = today().slice(0, 4);
  var h = '<div class="note w">' + esc(sfCfg().accNote || '') + '</div><div class="bar"><button class="btn pri" onclick="accNew()">' + ic('plus') + '사고·아차사고 등록</button><span class="sp"></span><span class="sub">올해 아차사고 ' + list.filter(function (x) { return x.kind === '아차사고' && x.date.slice(0, 4) === y; }).length + ' · 재해 ' + list.filter(function (x) { return x.kind !== '아차사고' && x.date.slice(0, 4) === y; }).length + '</span></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>날짜</th><th>구분</th><th>장소·설비</th><th>내용</th><th>다친 사람</th><th>대책</th><th>신고</th></tr></thead><tbody>' + (list.length ? list.map(function (x) { return '<tr' + (roleIn('adm fm ceo lead') ? ' style="cursor:pointer" onclick="accEdit(\'' + x.id + '\')"' : '') + '><td>' + x.date + '</td><td><span class="tag ' + (x.kind === '아차사고' ? 'warn' : 'bad') + '">' + esc(x.kind) + '</span></td><td>' + esc(x.place || '') + '</td><td>' + esc(x.desc) + (x.photo ? ' <span class="tag">사진</span>' : '') + '<div class="sub">' + (x.anon ? '익명 신고' : esc(x.by ? userName(x.by) : '')) + '</div></td><td>' + (x.staff ? esc(staffName(x.staff)) : '') + (x.lost ? ' · 휴업 ' + x.lost + '일' : '') + '</td><td>' + esc(x.action || '') + '</td><td>' + (x.kind !== '아차사고' && +x.lost >= 3 ? (x.reported ? '<span class="tag ok">' + x.reported + '</span>' : '<span class="tag bad">조사표 확인</span>') : '') + '</td></tr>'; }).join('') : '<tr><td colspan="7">' + empty('기록이 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  return h;
}
function accNew(worker) {
  ACC_PHOTO = '';
  modal('<h2>' + (worker ? t('nearMiss') : '사고·아차사고 등록') + '</h2><div class="fl">' + (worker ? '' : fld('구분', '<select id="acK">' + sel(['아차사고', '경상(치료)', '휴업 재해', '중대 재해', '직업성 질병']) + '</select>')) + fld(worker ? t('where') : '장소·설비', inp('acP', '', { ph: worker ? '' : '예) CNC 선반 2호기 앞' }), { cls: 'wf' }) + fld(worker ? t('what') : '무슨 일', '<textarea id="acD" style="min-height:90px;font-size:17px"></textarea>', { cls: 'wf', req: 1 }) + fld(t('photo'), '<input type="file" accept="image/*" capture="environment" onchange="accPhoto(this)"><div id="acPv"></div>', { cls: 'wf' }) + (worker ? fld('', '<label class="chk" style="font-size:16px"><input type="checkbox" id="acA"> ' + t('anon') + '</label>', { cls: 'wf' }) : '') +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">' + t('cancel') + '</button><button class="btn pri" style="min-height:48px" onclick="accSave(' + (worker ? 1 : 0) + ')">' + t('send') + '</button></div>');
}
function accPhoto(e) { shrinkImg(e.files[0], 1200, function (d) { ACC_PHOTO = d; document.getElementById('acPv').innerHTML = d ? '<img src="' + d + '" style="max-width:160px">' : ''; }); }
function accSave(worker) { if (!val('acD')) { toast(t('needWhat')); return; } var anon = worker && document.getElementById('acA') && document.getElementById('acA').checked; put('acc', { id: uid('ac'), date: today(), kind: worker ? '아차사고' : val('acK'), place: val('acP'), desc: val('acD'), photo: ACC_PHOTO, by: anon ? '' : ME.id, anon: !!anon }); closeModal(); toast(t('sentOk')); render(); }
function accEdit(id) {
  var x = byId('acc', id);
  modal('<h2>' + esc(x.kind) + ' · ' + x.date + '</h2><div style="margin-bottom:8px">' + esc(x.desc) + '</div>' + (x.photo ? '<img src="' + x.photo + '" style="max-width:100%;max-height:240px">' : '') + '<div class="fl">' + fld('구분', '<select id="axK">' + sel(['아차사고', '경상(치료)', '휴업 재해', '중대 재해', '직업성 질병'], x.kind) + '</select>') + fld('다친 사람', '<select id="axS">' + sel(activeStaff().map(function (s) { return [s.id, s.name]; }), x.staff, '(없음)') + '</select>') + fld('휴업 일수', inp('axL', x.lost || '', { im: 'numeric' })) + fld('원인', inp('axC', x.cause), { cls: 'wf' }) + fld('대책', inp('axA', x.action), { cls: 'wf' }) + fld('산업재해조사표 제출일', inp('axR', x.reported, { type: 'date' }), { hint: '휴업 3일 이상 등 — 기준은 설정 안내 확인' }) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn" onclick="closeModal();riskFromAcc(\'' + id + '\')">위험성평가에 올리기</button><button class="btn pri" onclick="accEditSave(\'' + id + '\')">저장</button></div>');
}
function accEditSave(id) { var x = byId('acc', id); x.kind = val('axK'); x.staff = val('axS'); x.lost = nval('axL') || 0; x.cause = val('axC'); x.action = val('axA'); x.reported = val('axR'); put('acc', x); chg('acc', id, '사고 기록 고침'); closeModal(); render(); }
function riskFromAcc(id) { var x = byId('acc', id); put('risk', { id: uid('rk'), date: today(), process: x.place || '', hazard: x.desc.slice(0, 80), cause: x.cause || '', freq: 3, sev: x.kind === '아차사고' ? 2 : 3, measure: x.action || '', from: id }); go('safety/risk'); }

/* ---------- 안전보건 기록 ---------- */
function recView() {
  var items = sfCfg().records || [], recs = L('srec');
  var h = '<div class="note w">' + esc(sfCfg().recNote || '') + (roleIn('adm ceo') ? ' <button class="btn sm" onclick="recItemEdit()">항목 고치기</button>' : '') + '</div><div class="card"><div class="tw"><table class="t"><thead><tr><th>항목</th><th class="n">주기</th><th>마지막 기록</th><th>다음</th><th>내용</th><th class="noprint"></th></tr></thead><tbody>' + items.map(function (it, i) { var r = recs.filter(function (x) { return x.item === it.name; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0], nx = r && it.every ? addDays(r.date, +it.every) : ''; return '<tr><td><b>' + esc(it.name) + '</b></td><td class="n">' + (it.every ? it.every + '일' : '') + '</td><td>' + (r ? r.date + ' · ' + esc(userName(r.by)) : '<span class="tag warn">없음</span>') + '</td><td>' + (nx ? nx + (nx < today() ? ' <span class="tag bad">지남</span>' : '') : '') + '</td><td class="sub">' + esc(r ? r.memo : '') + '</td><td class="noprint">' + (roleIn('adm fm ceo') ? '<button class="btn sm" onclick="recAdd(' + i + ')">기록</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  var all = recs.sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 30);
  if (all.length) h += '<div class="card"><h3>최근 기록</h3><table class="t"><tbody>' + all.map(function (r) { return '<tr><td>' + r.date + '</td><td>' + esc(r.item) + '</td><td class="sub">' + esc(r.memo) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  return h;
}
function recAdd(i) { var it = (sfCfg().records || [])[i], m = prompt(it.name + ' — 한 일 (예: 반기 점검 회의, 개선 3건)'); if (!m) return; put('srec', { id: uid('sr'), item: it.name, date: today(), memo: m, by: ME.id }); render(); }

/* ---------- 설정 글 고치기 (목록 설정을 한 줄씩) ---------- */
var CFG_ON = null;
function cfgText(title, txt, hint, fn) { CFG_ON = fn; modal('<h2>' + esc(title) + '</h2><div class="sub" style="margin-bottom:6px">' + hint + '</div><textarea id="cfT" style="min-height:260px;width:100%">' + esc(txt) + '</textarea><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="cfgTextSave(\'' + esc(title) + '\')">' + ic('check') + '저장</button></div>'); }
function cfgTextSave(title) { var lines2 = val('cfT').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); if (CFG_ON(lines2) === false) return; chg('cfg', 'list', title + ' 고침'); save(); closeModal(); toast('저장했습니다'); render(); }
function tbmTopicEdit() { cfgText('TBM 주제 목록', (sfCfg().tbmTopics || []).join('\n'), '한 줄에 하나. 작업자 언어로 번역이 있는 주제는 번역이 나오고, 새로 적은 주제는 한국어로 나옵니다.', function (a) { if (!a.length) { toast('한 줄 이상 넣어 주세요'); return false; } S.cfg.safety.tbmTopics = a; }); }
function recItemEdit() { cfgText('안전보건 기록 항목', (sfCfg().records || []).map(function (x) { return x.name + ', ' + (x.every || 0); }).join('\n'), '한 줄에 「항목, 주기(일)」 — 주기가 없으면 0', function (a) { S.cfg.safety.records = a.map(function (x) { var c = x.split(','), n = +String(c.pop()).replace(/[^\d]/g, ''); return { name: c.join(',').trim() || x, every: c.length ? n || 0 : 0 }; }); }); }
function sfBaseEdit() { var c = sfCfg(); cfgText('안전 기준값', ['현장직 반기 정기교육 시간, ' + c.eduField, '사무직 반기 정기교육 시간, ' + c.eduOffice, '위험성 「보통」 시작 점수, ' + c.riskMid, '위험성 「높음」 시작 점수, ' + c.riskHigh, '가능성 단계 수, ' + c.riskFreq, '중대성 단계 수, ' + c.riskSev].join('\n'), '줄 순서는 그대로 두고 숫자만 바꾸세요. 법 기준은 회사가 확인합니다.', function (a) { var n = a.map(function (x) { return +String(x.split(',').pop()).replace(/[^\d.]/g, ''); }); if (n.length < 6 || n.some(function (v) { return !(v >= 0); })) { toast('숫자 6줄이 필요합니다'); return false; } var s = S.cfg.safety; s.eduField = n[0]; s.eduOffice = n[1]; s.riskMid = n[2]; s.riskHigh = n[3]; s.riskFreq = n[4] || 5; s.riskSev = n[5] || 4; }); }
function eqCheckEdit() { var m = S.cfg.eqCheck || {}; cfgText('설비 종류별 일상점검 항목', Object.keys(m).map(function (k) { return k + ': ' + m[k].join(', '); }).join('\n'), '한 줄에 「종류: 항목, 항목, …」 — 항목이 없는 종류는 점검하지 않습니다 (예: 기타:)', function (a) { var o = {}; a.forEach(function (x) { var i = x.indexOf(':'); if (i < 1) return; o[x.slice(0, i).trim()] = x.slice(i + 1).split(',').map(function (y) { return y.trim(); }).filter(Boolean); }); if (!Object.keys(o).length) { toast('형식을 확인해 주세요'); return false; } if (!o['기타']) o['기타'] = []; S.cfg.eqCheck = o; }); }

/* ---------- 관리자 첫 화면: 안전·설비 ---------- */
function sfEqCard() {
  var d = today(), out = [];
  var noTbm = lines().filter(function (l) { return l.lead && !tbmOf(d, l.id) && attOfDay(d).some(function (a) { return a.date === d && a.in && a.ln === l.id; }); });
  if (noTbm.length) out.push(['warn', '오늘 TBM 안 한 ' + LW() + ': ' + noTbm.map(function (l) { return l.name; }).join(', '), 'safety/tbm']);
  if (typeof eqList === 'function') {
    var noChk = lines().filter(function (l) { return eqList().some(function (e) { return e.ln === l.id && eqChecks(e).length && e.status !== 'idle' && !eqCheckOf(e, d); }); });
    if (noChk.length) out.push(['', '설비 일상점검 안 한 ' + LW() + ': ' + noChk.map(function (l) { return l.name; }).join(', '), 'equip/check']);
    var down = L('eqfail').filter(function (f) { return f.status !== 'done' && f.kind !== 'pm'; });
    if (down.length) out.push([down.some(function (f) { return f.stop; }) ? 'bad' : 'warn', '고장 처리 중 ' + down.length + '건: ' + down.map(function (f) { return (byId('equip', f.eq) || {}).name; }).join(', '), 'equip/fail']);
    var pm = eqList().filter(function (e) { return eqPmDue(e) && eqPmDue(e) < d; });
    if (pm.length) out.push(['warn', '예방정비 지남 ' + pm.length + '대', 'equip/pm']);
  }
  var ncr = L('ncr').filter(function (n) { return n.status !== 'closed'; });
  if (ncr.length) out.push([ncr.some(function (n) { return n.due && n.due < d; }) ? 'bad' : '', '부적합 진행 ' + ncr.length + '건' + (ncr.some(function (n) { return n.due && n.due < d; }) ? ' (기한 지남 있음)' : ''), 'qc/ncr']);
  var rk = L('risk').filter(function (x) { return !x.done && x.due && x.due < d; });
  if (rk.length) out.push(['bad', '위험성평가 개선 기한 지남 ' + rk.length + '건', 'safety/risk']);
  var hf = half(d), lack = activeStaff().filter(function (s) { return s.pos !== '대표' && eduHrs(s.id, hf) < eduNeed(s); }).length;
  if (lack) out.push(['', '이번 반기 정기교육 시간 모자란 사람 ' + lack + '명', 'safety/edu']);
  return '<div class="card"><h3>' + ic('shield') + '안전·설비·품질</h3>' + (out.length ? out.map(function (x) { return '<div class="li" style="cursor:pointer" onclick="go(\'' + x[2] + '\')"><div class="x">' + (x[0] ? '<span class="tag ' + x[0] + '">!</span> ' : '') + esc(x[1]) + '</div></div>'; }).join('') : empty('오늘 챙길 것이 없습니다')) + '</div>';
}
