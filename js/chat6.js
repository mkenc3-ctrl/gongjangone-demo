// 팩토리ONE © 2026 이상호 — 젬마봇 6단계 (chat5.js 다음에 읽음)
// 「어떻게 계산했어?」 근거 풀이, 「하루 2시간 더 하면?」 가정 계산, 「A랑 B 비교」
'use strict';
function cbL6(a) { return cbList(a, function (x) { return x; }); }
function cbWoIn(q) { var u = q.toUpperCase(); return L('wo').filter(function (w) { return w.no && u.indexOf(String(w.no).toUpperCase()) >= 0; }); }
function cbStaffAll(q) { return activeStaff().filter(function (s) { return s.name && s.name.length >= 2 && q.indexOf(s.name) >= 0; }); }

/* ---------- 근거 풀이 ---------- */
function cbWhy(q, prev) {
  if (!/어떻게\s*(계산|나왔|나온|구했|셌)|계산\s*(근거|방법|식)|근거(가|는|\s*뭐|$)|왜\s*(그\s*)?(숫자|값)|산식/.test(q)) return null;
  var own = /납기|늦|끝나|예측|연차|휴가|급여|월급|불량/.test(q) || cbWoIn(q).length || cbStaffAll(q).length, src = own ? q : q + ' ' + (prev || '');
  var ws = cbWoIn(src);
  if (/납기|늦|끝나|예측/.test(src) && ws.length && cbCan('work')) {
    var w = ws[0], f = woForecast(w);
    return { h: '<b>' + esc(w.no) + ' 끝나는 날 예측 근거</b>' + cbL6(['남은 계획 시간: 끝나지 않은 공정의 계획 시간 − 이미 기록한 작업 시간 = <b>' + f.left + '시간</b>', '하루 평균 작업 시간: 최근 2주 이 작업지시 작업 기록 ÷ 일하는 날 = <b>' + f.rate + '시간</b> (기록이 없으면 회사 전체 평균으로 봄)', '외주 공정은 하나에 3일로 봄', '남은 시간 ÷ 하루 평균 → 일하는 날만 세어 <b>' + f.end + '</b>' + (w.due ? ' (납기 ' + w.due + ', ' + (f.late > 0 ? f.late + '일 늦음' : '맞춤') + ')' : '')]) + '<div class="sub">작업일보를 꼬박꼬박 넣을수록 정확해집니다.</div>', say: '남은 ' + f.left + '시간을 하루 평균 ' + f.rate + '시간으로 나눠 계산했습니다.' };
  }
  var st = cbStaffAll(src)[0] || (/내\s|나의|제\s/.test(src) && ME && staffOf(ME.staff));
  if (st && !(ME && st.id === ME.staff) && !cbCan('staff')) return cbNo('staff');
  if (/연차|휴가/.test(src) && st) {
    var e = lvEntitle(st); if (!e) return { h: esc(st.name) + '님은 입사일이 없어 연차를 계산할 수 없습니다. 직원 정보에 입사일을 넣어 주세요.' };
    var u = lvUsed(st, e.from, e.to);
    return { h: '<b>' + esc(st.name) + '님 연차 계산 근거</b>' + cbL6(['입사일 ' + esc(st.hire) + ' → ' + esc(e.kind), '이번 연차 기간 ' + e.from + ' ~ ' + e.to, '생긴 날 ' + e.days + '일 = ' + (/미만/.test(e.kind) ? '입사 뒤 채운 달 수 (최대 11일)' : '15일 + 3년 이상 근속은 2년마다 1일 (최대 25일)'), '쓴 날 ' + u + '일 = 승인된 휴가 결재 + 출퇴근에 적힌 연차·반차', '남은 날 ' + (e.days - u) + '일']) + '<div class="sub">출근율 80% 이상으로 본 값 · 근로기준법 제60조 · 참고용</div>', say: '생긴 ' + e.days + '일에서 쓴 ' + u + '일을 빼 남은 ' + (e.days - u) + '일입니다.' };
  }
  if (/급여|월급/.test(src) && st && (cbCan('pay') || ME && st.id === ME.staff)) {
    var m = today().slice(0, 7), c; try { c = payCalc(st, m); } catch (er) { return null; }
    var row = function (x) { return esc(x[0]) + ' <b>' + num(Math.round(x[1] || 0)) + '원</b>' + (x[2] ? ' <span class="sub">' + esc(x[2]) + '</span>' : ''); };
    return { h: '<b>' + esc(st.name) + '님 ' + (+m.slice(5)) + '월 급여 계산 근거</b> <span class="sub">오늘까지 출퇴근 기준</span>' + cbL6((c.earn || []).filter(function (x) { return x[1]; }).map(row)) +
      '<div style="margin-top:4px">지급 합계 <b>' + num(Math.round(c.gross)) + '원</b> − 공제 <b>' + num(Math.round(c.dedT)) + '원</b> = 실지급 <b>' + num(Math.round(c.net)) + '원</b></div>' + ((c.ded || []).length ? '<div class="sub" style="margin-top:4px">공제: ' + c.ded.filter(function (x) { return x[1]; }).map(function (x) { return esc(x[0]) + ' ' + num(Math.round(x[1])); }).join(', ') + '</div>' : ''), say: '지급 ' + Math.round(c.gross) + '원에서 공제 ' + Math.round(c.dedT) + '원을 빼 ' + Math.round(c.net) + '원입니다.' };
  }
  if (/불량/.test(src) && cbCan('qc')) {
    var mm = today().slice(0, 7), g = 0, b = 0; L('prod').forEach(function (x) { if (x.date.slice(0, 7) === mm) { g += x.good || 0; b += x.bad || 0; } });
    return { h: '<b>불량률 계산 근거</b>' + cbL6(['이번 달 작업일보의 양품 ' + num(g) + '개, 불량 ' + num(b) + '개', '불량률 = 불량 ÷ (양품 + 불량) × 100 = ' + num(b) + ' ÷ ' + num(g + b) + ' × 100 = <b>' + (g + b ? (b * 100 / (g + b)).toFixed(1) : 0) + '%</b>']) + '<div class="sub">작업일보에 넣은 수량만 셉니다. 검사에서 나중에 찾은 불량은 부적합 보고에 따로 있습니다.</div>', say: '불량 ' + b + '개를 전체 ' + (g + b) + '개로 나눈 값입니다.' };
  }
  return { h: '어떤 숫자의 근거를 볼까요? 예) 「W26-204 납기 예측 어떻게 계산했어?」, 「최영호 연차 근거」, 「불량률 어떻게 나왔어?」, 「내 급여 계산 근거」' };
}

/* ---------- 가정 계산: 하루 N시간 더 / 주말에도 ---------- */
function cbWhatIf(q) {
  var hm = q.match(/하루\s*(\d+(?:\.\d+)?)\s*시간\s*(더|씩\s*더|추가)/), sat = /(토요일|일요일|주말|휴일)(에도|도|까지)/.test(q) && /하면|돌리면|일하면|작업하면/.test(q);
  if (!hm && !sat) return null;
  if (!cbCan('work')) return cbNo('work');
  var ws = cbWoIn(q); if (!ws.length && CB.ctx && CB.ctx.wo) { var w0 = CB.ctx.wo.id ? CB.ctx.wo : byId('wo', CB.ctx.wo); if (w0) ws = [w0]; }
  if (!ws.length) ws = L('wo').filter(function (w) { return w.status !== 'done' && w.status !== 'cancel' && w.due && woForecast(w).late > 0; });
  if (!ws.length) return { h: '늦어질 것으로 보이는 작업지시가 없습니다. 작업지시 번호를 넣어 물어 주세요. 예) 「W26-204 하루 2시간 더 하면?」' };
  var add = hm ? +hm[1] : 0;
  var rows = ws.slice(0, 6).map(function (w) {
    var f = woForecast(w), outLeft = (w.steps || []).filter(function (s) { return !s.done && s.ln === 'OUT'; }).length * 3;
    var rate = (f.rate || 4) + add, need = Math.ceil(f.left / rate) + outLeft, d = w.start && w.start > today() ? w.start : today(), k = 0;
    while (k < need) { d = addDays(d, 1); if (!isHol(d) || sat && (S.cfg.holidays || []).indexOf(d) < 0) k++; }
    var late = w.due ? dayDiff(w.due, d) : 0;
    return [w, f, d, late];
  });
  var lb = (add ? '하루 ' + add + '시간 더' : '') + (add && sat ? ' + ' : '') + (sat ? '쉬는 요일(주말)에도' : '');
  return { h: '<b>가정: ' + esc(lb) + ' 작업하면</b>' + cbL6(rows.map(function (r) { return esc(r[0].no) + ' ' + esc(r[0].name || '') + ' — 지금 예측 ' + r[1].end + (r[1].late > 0 ? ' (' + r[1].late + '일 늦음)' : '') + ' → <b>' + r[2] + '</b> ' + (r[3] > 0 ? '<span style="color:#B42318">아직 ' + r[3] + '일 늦음</span>' : '<span style="color:#1F7A3D">납기 맞춤</span>'); })) + '<div class="sub">남은 계획 시간과 최근 작업 속도로 본 단순 계산입니다. 사람·설비 사정은 반영하지 않습니다. 연장근로는 1주 12시간 한도(근로기준법 제53조)를 지켜야 합니다.</div>',
    say: rows.map(function (r) { return r[0].no + ' ' + (r[3] > 0 ? r[3] + '일 늦음' : '납기 맞춤'); }).join(', ') };
}

/* ---------- 두 개 비교 ---------- */
function cbVs(q) {
  if (!/비교|랑|하고|와\s|과\s|vs|대비/i.test(q)) return null;
  var ss = cbStaffAll(q);
  if (ss.length >= 2 && /연차|휴가|근무|출근|교육/.test(q)) {
    if (!cbCan('staff') && !cbCan('attsum')) return cbNo('staff');
    var mon = today().slice(0, 8) + '01';
    return { h: '<b>' + ss.slice(0, 4).map(function (s) { return esc(s.name); }).join(' · ') + ' 비교</b><table class="t" style="margin-top:6px"><tbody><tr><th></th><th>남은 연차</th><th>이번 달 출근</th><th>연장</th></tr>' + ss.slice(0, 4).map(function (s) { var e = lvEntitle(s), u = e ? lvUsed(s, e.from, e.to) : 0, sm = attSum(attRange(s.id, mon, today())); return '<tr><td>' + esc(s.name) + '</td><td>' + (e ? (e.days - u) + '일' : '-') + '</td><td>' + sm.days + '일</td><td>' + Math.round(sm.ot / 60) + '시간</td></tr>'; }).join('') + '</tbody></table>', say: ss.map(function (s) { return s.name; }).join(', ') + ' 비교입니다.' };
  }
  var ws = cbWoIn(q);
  if (ws.length >= 2) {
    if (!cbCan('work')) return cbNo('work');
    return { h: '<b>작업지시 비교</b><table class="t" style="margin-top:6px"><tbody><tr><th></th><th>진행</th><th>납기</th><th>예측</th></tr>' + ws.slice(0, 4).map(function (w) { var f = woForecast(w); return '<tr><td>' + esc(w.no) + '<div class="sub">' + esc(w.name || '') + '</div></td><td>' + woPct(w) + '%</td><td>' + esc(w.due || '-') + '</td><td>' + f.end + (f.late > 0 ? ' <b style="color:#B42318">+' + f.late + '일</b>' : '') + '</td></tr>'; }).join('') + '</tbody></table>', say: ws.map(function (w) { return w.no + ' ' + woPct(w) + '퍼센트'; }).join(', ') };
  }
  return null;
}

/* ---------- 감싸기 ---------- */
var cbAnswer6 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), prev = CB.prevQ || '', r = null;
  try { r = cbWhy(q, prev) || cbWhatIf(q) || cbVs(q); } catch (e) { r = null; }
  if (!r) { r = cbAnswer6(q0); CB.prevQ = q; return r; }
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  CB.qmap = CB.qmap || {}; CB.qn = (CB.qn || 0) + 1; CB.qmap[CB.qn] = q;
  r.h += '<div class="cbfb"><button onclick="cbBad(' + CB.qn + ')">이 답이 틀렸어요</button></div>';
  return r;
};
CB_NEXT.push([/늦|납기|예측/, ['하루 2시간 더 하면?', '어떻게 계산했어?']]);
