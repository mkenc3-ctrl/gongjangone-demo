// 팩토리ONE © 2026 이상호 — 젬마봇 두뇌 (chat.js 다음에 읽음)
// ① 자체 엔진(인터넷·AI 없음): 맥락(그 사람·그거), 오타, 여러 질문 한 번에, 비교(지난달보다), 순위(제일 많은), 이유(왜), 계산, 일 처리(확인 뒤 실행)
// ② 사내 AI 연결 시: 회사 안 AI(Ollama)에 이 프로그램을 들여다보는 「도구」를 주고, AI가 골라 써서 답함 — 자료는 회사 밖으로 나가지 않음.
//    직원 이름·대외비 품명은 가명으로 바꿔 보내고 답을 받으면 되돌림. 일 처리는 AI도 「제안」만, 실행은 사람이 단추로.
'use strict';
CB.ctx = {};   // 마지막으로 말한 사람·품목·작업지시·거래처·설비
CB.pend = {};  // 확인 기다리는 일

/* ---------- 작은 도구 ---------- */
function cbTxt(h) { var d = document.createElement('div'); d.innerHTML = h; return d.innerText.replace(/\n{2,}/g, '\n').trim(); }
function cbLev(a, b) { if (Math.abs(a.length - b.length) > 1) return 9; var m = [], i, j; for (i = 0; i <= a.length; i++) { m[i] = [i]; } for (j = 0; j <= b.length; j++) m[0][j] = j;
  for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return m[a.length][b.length]; }
function cbFuzzyName(q, list, key) {   // 오타 한 글자까지 (3글자 이상 이름)
  var words = q.replace(/[^가-힣A-Za-z0-9]/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 2; });
  for (var i = 0; i < list.length; i++) { var n = list[i][key] || ''; if (n.length < 3) continue;
    for (var k = 0; k < words.length; k++) { var w = words[k].replace(/(씨|님|이|가|은|는|을|를|의|에게|한테)$/, ''); if (w.length >= n.length - 1 && w.length <= n.length + 1 && cbLev(w, n) === 1) return list[i]; } }
  return null;
}
function cbDate1(s) {   // 「내일」「12월 20일」「12/20」「20일」 → yyyy-mm-dd
  var t = today(), y = +t.slice(0, 4), p = function (n) { return (n < 10 ? '0' : '') + n; }, m;
  var wm = s.match(/(다음\s*주|담주|이번\s*주)?\s*([월화수목금토일])요일/); if (wm) { var wi = '월화수목금토일'.indexOf(wm[2]), cur = (pd(t).getDay() + 6) % 7, mon = addDays(t, -cur), dd = addDays(mon, wi + (wm[1] && /다음|담/.test(wm[1]) ? 7 : 0)); return !wm[1] && dd <= t ? addDays(dd, 7) : dd; }
  if (/모레/.test(s)) return addDays(t, 2); if (/내일/.test(s)) return addDays(t, 1); if (/오늘/.test(s)) return t;
  m = s.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/); if (m) return m[1] + '-' + p(+m[2]) + '-' + p(+m[3]);
  m = s.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일?/) || s.match(/(\d{1,2})\/(\d{1,2})/); if (m) { var d = y + '-' + p(+m[1]) + '-' + p(+m[2]); return d < addDays(t, -60) ? (y + 1) + d.slice(4) : d; }
  m = s.match(/(\d{1,2})\s*일/); if (m) { var d2 = t.slice(0, 8) + p(+m[1]); return d2 < t ? addDays(d2.slice(0, 8) + '01', 32).slice(0, 8) + p(+m[1]) : d2; }
  return '';
}
function cbDates(q) { var parts = q.split(/~|부터|에서/); var a = cbDate1(parts[0]), b = parts.length > 1 ? cbDate1(parts[1]) : ''; return a ? { from: a, to: b && b >= a ? b : a } : null; }
function cbStaffIn(q) { var st = activeStaff(); return st.find(function (s) { return s.name && s.name.length >= 2 && q.indexOf(s.name) >= 0; }) || cbFuzzyName(q, st, 'name'); }

/* ---------- 맥락: 「그 사람」「그거」 ---------- */
function cbCtxFill(q) {
  var c = CB.ctx;
  if (c.staff && /그\s*(사람|분|직원)|걔|그 친구/.test(q)) q = q.replace(/그\s*(사람|분|직원)|걔|그 친구/, c.staff.name);
  if (c.wo && /그\s*(작업|작업지시|로트)/.test(q)) q = q.replace(/그\s*(작업지시|작업|로트)/, c.wo.no);
  if (c.item && /그\s*(품목|자재|품번|거)\b|그거/.test(q) && !c.wo) q = q.replace(/그\s*(품목|자재|품번|거)|그거/, c.item.code || c.item.name);
  if (c.cust && /그\s*(거래처|회사|업체)/.test(q)) q = q.replace(/그\s*(거래처|회사|업체)/, c.cust.name);
  return q;
}
function cbCtxSave(q) {
  var U = q.toUpperCase(), w = L('wo').find(function (x) { return x.no && U.indexOf(x.no.toUpperCase()) >= 0; }); if (w) CB.ctx.wo = w;
  var s = cbStaffIn(q); if (s) CB.ctx.staff = s;
  var it = L('item').find(function (i) { return i.code && U.indexOf(i.code.toUpperCase()) >= 0; }); if (it) { CB.ctx.item = it; CB.ctx.wo = w || null; }
  var cu = L('cust').find(function (c) { var n = (c.name || '').replace(/\(주\)|주식회사|\s/g, ''); return n.length >= 2 && q.replace(/\s/g, '').indexOf(n) >= 0; }); if (cu) CB.ctx.cust = cu;
}

/* ---------- 비교·순위·이유·계산·인사 ---------- */
function cbSmart(q) {
  // 계산
  var mx = q.replace(/[×x]/g, '*').replace(/÷/g, '/').match(/^[\s\d+\-*/().,]+(=|\?|은|는|얼마)?\s*$/);
  if (mx && /\d\s*[+\-*/]\s*\d/.test(q)) { var ex = q.replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/[^\d+\-*/().]/g, ''); try { var v = Function('return (' + ex + ')')(); if (isFinite(v)) return { h: esc(ex) + ' = <b>' + num(Math.round(v * 1000) / 1000) + '</b>', say: String(Math.round(v * 1000) / 1000) }; } catch (e) { } }
  // 인사
  if (/^(안녕|하이|반가|hello)/i.test(q)) return { h: '안녕하세요' + (ME ? ', ' + esc(ME.name) + '님' : '') + '. 오늘 챙길 일을 알려 드릴까요? 「오늘 챙길 일」이라고 물어보세요.' };
  if (/^(고마|감사|땡큐|thanks)/i.test(q)) return { h: '네, 언제든 물어보세요.' };
  if (/누구|뭐\s*할\s*수|무엇을\s*할|도움말|기능/.test(q) && /너|젬마봇|챗봇|당신/.test(q)) return { h: '이 프로그램의 자료를 찾아 답하고, 확인을 받아 일도 처리합니다.' + cbList(['「지난달보다 매출 늘었어?」 — 비교', '「불량 제일 많은 품번」 — 순위', '「W26-204 왜 늦어?」 — 이유', '「최영호 12월 20일 연차 신청」 — 일 처리(확인 뒤)', '「S45C 환봉 10개 발주」 — 발주서 초안', '「공지: 내일 14시 소방훈련」 — 공지 올리기', '「아침 보고 읽어 줘」', '「매출 추이」·「이번 달 요약 보고서 써 줘」', '「다음 주 일정」·「내일 누가 쉬어?」', '「하루 2시간 더 하면?」 — 가정 계산', '「어떻게 계산했어?」 — 숫자 근거', '「연차는 법적으로 며칠 생겨?」 — 노무 기본(참고용)'], function (x) { return esc(x); }) };
  // 비교: 지난달보다 / 대비
  if (/보다|대비|비교|늘었|줄었|증가|감소/.test(q) && /매출|생산|불량|양품/.test(q)) {
    var rc = cbRange(q.replace(/지난\s*달\s*(보다|대비)|전월\s*대비|지난\s*주\s*(보다|대비)/, '')), wk = /주/.test(q), t = today();
    var cur = wk ? cbRange('이번 주') : (rc.lb === '이번 달' ? rc : rc), prv;
    if (wk) prv = { from: addDays(cur.from, -7), to: addDays(cur.to, -7), lb: '지난주 같은 기간' };
    else { var d0 = cur.from, pm = addDays(d0, -1).slice(0, 7); prv = { from: pm + '-01', to: (pm + '-' + cur.to.slice(8, 10)) > addDays(d0, -1) ? addDays(d0, -1) : pm + '-' + cur.to.slice(8, 10), lb: '지난달 같은 기간' }; }
    var f = /매출/.test(q) ? function (r) { var s = 0; L('ship').forEach(function (x) { if (x.status === 'done' && x.date >= r.from && x.date <= r.to) s += shipAmt(x).sup; }); return s; }
      : /불량/.test(q) ? function (r) { var g = 0, b = 0; L('prod').forEach(function (p) { if (p.date >= r.from && p.date <= r.to) { g += p.good || 0; b += p.bad || 0; } }); return g + b ? b * 100 / (g + b) : 0; }
        : function (r) { var g = 0; L('prod').forEach(function (p) { if (p.date >= r.from && p.date <= r.to) g += p.good || 0; }); return g; };
    var rt = /매출/.test(q) ? 'sales' : 'prod'; if (!cbCan(rt)) return cbNo(rt);
    var a = f(cur), b = f(prv), unit = /매출/.test(q) ? cbMoney : /불량/.test(q) ? function (v) { return v.toFixed(1) + '%'; } : function (v) { return num(v) + '개'; };
    var diff = /불량/.test(q) ? (a - b).toFixed(1) + '%p' : b ? ((a - b) / b * 100).toFixed(1) + '%' : '-';
    var up = a > b, word = /불량/.test(q) ? (up ? '나빠졌습니다' : '좋아졌습니다') : (up ? '늘었습니다' : '줄었습니다');
    var nm = /매출/.test(q) ? '매출' : /불량/.test(q) ? '불량률' : '양품';
    return { h: '<b>' + cur.lb + ' ' + nm + ' ' + unit(a) + '</b> · ' + prv.lb + ' ' + unit(b) + '<div>' + (a === b ? '같습니다.' : (up ? '▲ ' : '▼ ') + diff + ' ' + word) + '</div><div class="sub">' + cur.from + '~' + cur.to + ' 와 ' + prv.from + '~' + prv.to + ' 비교</div>' + cbLink(rt), say: cur.lb + ' ' + nm + '은 ' + prv.lb + '보다 ' + word };
  }
  // 순위: 제일·가장·많은·순위
  if (/제일|가장|순위|top|많은|적은|높은|낮은|나쁜/i.test(q)) {
    var r = cbRange(q, ''), t2 = today();
    if (/불량/.test(q) && /품번|품목|제품|작업지시/.test(q)) {
      if (!cbCan('prod')) return cbNo('prod'); var by = {}; L('prod').forEach(function (p) { if (p.date >= r.from && p.date <= r.to && p.bad) { var w = byId('wo', p.wo) || {}; var k = w.code || '기타'; by[k] = by[k] || { n: 0, g: 0, nm: w.name }; by[k].n += p.bad; } if (p.date >= r.from && p.date <= r.to) { var w2 = byId('wo', p.wo) || {}; var k2 = w2.code || '기타'; by[k2] = by[k2] || { n: 0, g: 0, nm: w2.name }; by[k2].g += p.good || 0; } });
      var ks = Object.keys(by).filter(function (k) { return by[k].n; }).sort(function (a, b) { return by[b].n - by[a].n; });
      return { h: '<b>' + r.lb + ' 불량 많은 품번</b>' + (ks.length ? cbList(ks.slice(0, 5), function (k) { var x = by[k]; return esc(k + ' ' + (x.nm || '')) + ' — 불량 ' + x.n + ' (' + (x.n * 100 / (x.n + x.g)).toFixed(1) + '%)'; }) : ' 없습니다.') + cbLink('qc'), say: ks.length ? r.lb + ' 불량이 가장 많은 품번은 ' + ks[0] + '입니다.' : '' };
    }
    if (/불량|공정/.test(q)) {
      if (!cbCan('prod')) return cbNo('prod'); var bs = {}; L('prod').forEach(function (p) { if (p.date >= r.from && p.date <= r.to && p.bad) bs[p.stepName || '기타'] = (bs[p.stepName || '기타'] || 0) + p.bad; });
      var k3 = Object.keys(bs).sort(function (a, b) { return bs[b] - bs[a]; });
      return { h: '<b>' + r.lb + ' 불량 많은 공정</b>' + (k3.length ? cbList(k3.slice(0, 5), function (k) { return esc(k) + ' — ' + bs[k]; }) : ' 없습니다.') + cbLink('qc') };
    }
    if (/손해|적자|이익|마진|수익/.test(q)) {
      if (!cbCan('bom')) return cbNo('bom'); var pc = profitByCode(); if (/높은|많이\s*남|좋은|잘\s*남/.test(q) && !/손해|적자|낮은/.test(q)) pc = pc.slice().reverse();
      return { h: '<b>품번별 이익률</b> <span class="sub">끝난 로트 기준(실제 원가 vs 수주 단가)</span>' + (pc.length ? cbList(pc.slice(0, 6), function (x) { return esc(x.code + ' ' + (x.name || '')) + ' — <b' + (x.m < 0 ? ' style="color:#b91c1c"' : '') + '>' + x.m.toFixed(1) + '%</b> (' + x.n + '로트)'; }) : ' 계산할 로트가 없습니다.') + cbLink('bom/cost', '로트 원가'), say: pc.length ? '이익률이 가장 낮은 품번은 ' + pc[0].code + ', ' + pc[0].m.toFixed(1) + '퍼센트입니다.' : '' };
    }
    if (/고장|설비/.test(q)) {
      if (!cbCan('equip')) return cbNo('equip'); var ef = {}; L('eqfail').forEach(function (f2) { if (f2.kind !== 'pm' && f2.at.slice(0, 10) >= addDays(t2, -365)) ef[f2.eq] = (ef[f2.eq] || 0) + 1; });
      var ke = Object.keys(ef).sort(function (a, b) { return ef[b] - ef[a]; });
      return { h: '<b>최근 1년 고장 많은 설비</b>' + (ke.length ? cbList(ke.slice(0, 5), function (k) { return esc((byId('equip', k) || {}).name || k) + ' — ' + ef[k] + '건'; }) : ' 없습니다.') + cbLink('equip') };
    }
    if (/연차/.test(q) && /남은|남은\s*사람|많이/.test(q)) {
      if (!cbCan('staff')) return cbNo('staff'); var ls = activeStaff().map(function (s) { var e = lvEntitle(s); return e ? [s, e.days - lvUsed(s, e.from, e.to)] : null; }).filter(Boolean).sort(function (a, b) { return b[1] - a[1]; });
      return { h: '<b>남은 연차 많은 사람</b>' + cbList(ls.slice(0, 8), function (x) { return esc(x[0].name) + ' — ' + x[1] + '일'; }) + '<div class="sub">연차 사용 촉진 대상인지 확인하세요.</div>' + cbLink('staff') };
    }
    if (/지각|늦게\s*온/.test(q)) {
      if (!cbCan('attsum')) return cbNo('attsum'); var lt = {}, sh0 = (S.cfg.shift || {}).start || '08:30';
      activeStaff().forEach(function (s) { attOfStaff(s.id, r.from, r.to).forEach(function (a) { if (a.in && String(a.in).slice(-5) > sh0) lt[s.id] = (lt[s.id] || 0) + 1; }); });
      var kl = Object.keys(lt).sort(function (a, b) { return lt[b] - lt[a]; });
      return { h: '<b>' + r.lb + ' 지각 많은 사람</b> <span class="sub">출근 ' + sh0 + ' 기준</span>' + (kl.length ? cbList(kl.slice(0, 8), function (k) { return esc(staffName(k)) + ' — ' + lt[k] + '번'; }) : ' 없습니다.') + cbLink('attsum') };
    }
  }
  // 이유: 왜 늦어 / 왜 부족
  if (/왜|이유|원인/.test(q)) {
    var U = q.toUpperCase(), w3 = L('wo').find(function (x) { return x.no && U.indexOf(x.no.toUpperCase()) >= 0; }) || (CB.ctx.wo && /늦|납기|지연/.test(q) ? CB.ctx.wo : null);
    if (w3) { if (!cbCan('work')) return cbNo('work'); var f3 = woForecast(w3), cu3 = woCur(w3), stuck = L('prod').filter(function (p) { return p.wo === w3.id && p.delay; });
      return { h: '<b>' + esc(w3.no + ' ' + (w3.name || '')) + '</b> 납기 ' + esc(w3.due || '') + ' · 예상 완료 ' + f3.end + (f3.late > 0 ? ' <span class="tag bad">' + f3.late + '일 늦음</span>' : ' <span class="tag ok">맞출 수 있음</span>') +
        '<div style="margin-top:4px">이유: ' + esc(f3.why) + '</div>' + (cu3 ? '<div>지금 공정 「' + esc(cu3.name) + '」 (' + esc(lineName(cu3.ln)) + ')</div>' : '') +
        (stuck.length ? '<div class="sub">멈춘 기록 ' + stuck.length + '번: ' + esc(stuck.slice(-3).map(function (p) { return (p.delayWhy || '') + ' ' + p.delay + '분'; }).join(', ')) + '</div>' : '') +
        (f3.late > 0 ? '<div class="sub">하루 ' + Math.ceil(f3.left / Math.max(1, dayDiff(today(), w3.due) * 5 / 7)) + '시간 이상 넣어야 납기를 맞춥니다.</div>' : '') + cbLink('work'),
        say: w3.no + (f3.late > 0 ? '은 ' + f3.late + '일 늦을 것으로 봅니다. ' : '은 납기를 맞출 수 있습니다. ') + f3.why };
    }
    if (/불량/.test(q)) { var nc = L('ncr').filter(function (x) { return x.date >= addDays(today(), -90) && x.cause; }); if (!cbCan('qc')) return cbNo('qc');
      return { h: '<b>최근 90일 부적합 원인</b>' + (nc.length ? cbList(nc.slice(-6).reverse(), function (x) { return esc((x.code || '') + ' ' + (x.type || '') + ' — ' + x.cause); }) : ' 원인이 적힌 보고서가 없습니다.') + cbLink('qc') };
    }
  }
  return null;
}

/* ---------- 일 처리 (확인 뒤 실행) ---------- */
function cbAct(q) {
  var t = today();
  // 화면 열기
  var mo = q.match(/(.+?)\s*(화면|메뉴)?\s*(열어|가\s*줘|보여\s*줘|띄워|이동)/);
  if (mo && !/연차|발주|공지|완료/.test(q)) { var qg = cbGrams(mo[1]); var hit = NAV.filter(function (n) { return canSee(n); }).map(function (n) { return [n, cbScore(qg, n[1]) * 2 + cbScore(qg, ((typeof GD !== 'undefined' && GD[n[0]]) || [''])[0])]; }).sort(function (a, b) { return b[1] - a[1]; })[0];
    if (hit && hit[1] >= 2) { setTimeout(function () { cbGo(hit[0][0]); }, 500); return { h: '「' + esc(hit[0][1]) + '」 화면을 엽니다.' }; } }
  if (/아침\s*보고/.test(q) && cbCan('brief')) { var rd = /읽|들려|소리/.test(q); setTimeout(function () { cbGo('brief'); if (rd) setTimeout(briefSay, 600); }, 400); return { h: '아침 보고를 엽니다' + (rd ? '. 소리로 읽어 드립니다.' : '.') }; }
  // 휴가 신청
  if (/(연차|반차|병가|휴가).*(신청|올려|낼게|쓸게|쓰고|쓸래|써|내고\s*싶)|(신청).*(연차|반차|휴가)/.test(q)) {
    if (!cbCan('appr')) return cbNo('appr');
    var s = cbStaffIn(q) || (ME && staffOf(ME.staff)), dt = cbDates(q), ty = /반차/.test(q) ? (/오후/.test(q) ? '오후 반차' : '오전 반차') : /병가/.test(q) ? '병가' : '연차';
    var tys = typeof leaveTypes === 'function' ? leaveTypes() : []; if (/반차/.test(ty) && !tys.some(function (x) { return /반차/.test(x); })) ty = '반차';
    if (s && ME && s.id !== ME.staff && !SOLO && !roleIn('adm ceo fm lead')) return { h: '다른 사람의 휴가는 본인이나 반장·관리자가 신청합니다. 내 휴가는 「12월 20일 연차 신청」처럼 이름 없이 말해 주세요.' };
    if (!s) return { h: '누구의 휴가인지 이름을 넣어 주세요. 예) 「최영호 12월 20일 연차 신청」' };
    if (!dt) return { h: esc(s.name) + '님 ' + ty + ' 날짜를 알려 주세요. 예) 「12월 20일」, 「내일」, 「12월 22일~24일」' };
    var days = 0; for (var d = dt.from; d <= dt.to; d = addDays(d, 1)) if (!isHol(d)) days++; if (/반차/.test(ty)) days = days / 2;
    if (!days) return { h: dt.from + (dt.to !== dt.from ? ' ~ ' + dt.to : '') + '는 쉬는 날(주말·공휴일)이라 휴가를 쓸 필요가 없습니다. 날짜를 다시 알려 주세요.' };
    var e = lvEntitle(s, dt.from), left = e ? e.days - lvUsed(s, e.from, e.to) : null;
    return cbPend('leave', { s: s.id, ty: ty, from: dt.from, to: dt.to, days: days },
      '<b>휴가 신청</b> — ' + esc(s.name) + ' · ' + esc(ty) + ' · ' + dt.from + (dt.to !== dt.from ? ' ~ ' + dt.to : '') + ' (' + days + '일)' + (left != null && /연차|반차/.test(ty) ? '<div class="sub">남은 연차 ' + left + '일' + (days > left ? ' — <b style="color:#b91c1c">남은 연차보다 많습니다</b>' : '') + '</div>' : '') + '<div class="sub">결재선대로 결재가 올라갑니다.</div>');
  }
  // 공정 완료
  if (/완료|끝났|끝냄|마침/.test(q) && /W\d{2}-\d{3}/i.test(q)) {
    if (!cbCan('work')) return cbNo('work');
    var U = q.toUpperCase(), w = L('wo').find(function (x) { return U.indexOf((x.no || '').toUpperCase()) >= 0; }); if (!w) return null;
    var st = (w.steps || []).filter(function (x) { return !x.done; }), s2 = st.find(function (x) { return q.replace(/\s/g, '').indexOf(x.name.replace(/\s/g, '')) >= 0; }) || (/지금|현재/.test(q) || st.length === 1 ? st[0] : null);
    if (!s2) return { h: esc(w.no) + '의 어느 공정인지 알려 주세요: ' + esc(st.map(function (x) { return x.name; }).join(', ')) };
    if (s2.ln === 'OUT') return { h: '「' + esc(s2.name) + '」은 외주 공정입니다. 「' + esc(w.no) + ' 외주 보냈어」, 돌아오면 「외주 받았어」로 기록하세요.' };
    var cw = woCur(w), skip = cw && cw.id !== s2.id ? '<div class="sub" style="color:#b91c1c">앞 공정 「' + esc(cw.name) + '」이 아직 안 끝났습니다. 순서를 건너뛰는 것이 맞는지 확인하세요.</div>' : '';
    return cbPend('step', { w: w.id, s: s2.id }, '<b>공정 완료</b> — ' + esc(w.no + ' ' + (w.name || '')) + ' 「' + esc(s2.name) + '」을 완료로 바꿉니다.<div class="sub">양품 수량은 작업일보 기록에서 가져옵니다. 마지막 공정이면 완제품 입고까지 기록됩니다.</div>' + skip + (function () { var g = s2.ln === 'OUT' ? (s2.sentQty || w.qty) : stepGood(w, s2).g; return g < w.qty ? '<div class="sub" style="color:#b91c1c">이 공정 양품 기록 ' + g + '개 / 로트 ' + w.qty + '개' + (st.length === 1 ? ' — 마지막 공정이라 ' + g + '개만 완제품으로 들어갑니다. 작업일보를 먼저 넣으세요.' : '') + '</div>' : ''; })());
  }
  // 발주서 초안
  if (/발주|주문/.test(q) && /\d/.test(q) && !/추천|부족/.test(q)) {
    if (!cbCan('buy')) return cbNo('buy');
    var U2 = q.toUpperCase(), it = L('item').find(function (i) { return i.code && U2.indexOf(i.code.toUpperCase()) >= 0; }) || L('item').find(function (i) { return i.name && i.name.length >= 3 && q.indexOf(i.name) >= 0; });
    // 같은 이름이 여럿이면 규격으로 고르고, 그래도 여럿이면 묻는다 (엉뚱한 규격을 발주하지 않게)
    var byCode = it && it.code && U2.indexOf(it.code.toUpperCase()) >= 0, sq = it && it.name ? q.split(it.name).join(' ') : q, spec = (sq.match(/(?:Ø|파이\s*|t|M)\s*[0-9]+(?:\.[0-9]+)?/gi) || []).concat((sq.match(/[0-9]+(?:\.[0-9]+)?\s*파이/g) || []).map(function (x) { return 'Ø' + parseFloat(x); })).map(function (x) { return x.replace(/\s/g, '').toUpperCase(); });
    if (it && !byCode) {
      var same = L('item').filter(function (i) { return i.name === it.name; }), hit = spec.length ? same.filter(function (i) { var sp = String(i.spec || '').replace(/\s/g, '').toUpperCase(); return spec.every(function (x) { return new RegExp('(^|[^0-9A-Z.])' + x.replace('.', '\\.') + '([^0-9.]|$)').test(sp); }); }) : same;
      if (spec.length && !hit.length) return { h: esc(it.name) + '에 ' + esc(spec.join(' ')) + ' 규격이 없습니다. 있는 규격: ' + esc(same.slice(0, 8).map(function (i) { return i.code + ' ' + (i.spec || ''); }).join(', ')) };
      if (hit.length > 1) return { h: esc(it.name) + '은(는) 규격이 여럿입니다. 규격이나 품번을 넣어 말해 주세요. 예) 「' + esc(hit[0].code) + ' 5개 발주」' + cbList(hit.slice(0, 8), function (i) { return esc(i.code + ' ' + (i.spec || '')); }, Math.max(0, hit.length - 8)) };
      it = hit[0];
    }
    // 수량: 단위가 붙은 마지막 숫자, 없으면 따로 떨어진 숫자만 (S45C의 45, Ø20의 20을 수량으로 읽지 않게)
    var qs0 = it ? q.replace(new RegExp((it.code || '~').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ').split(it.name || '~').join(' ') : q, qa = qs0.match(/[0-9][0-9,]*\s*(개|장|ea|본|kg|세트|박스)/gi), qn = qa ? null : qs0.match(/(^|\s)([0-9][0-9,]*)(?=\s|$)/), qty = qa ? +qa[qa.length - 1].replace(/[^0-9]/g, '') : qn ? +qn[2].replace(/,/g, '') : 0;
    if (!it) return { h: '어떤 품목인지 품번이나 품목 이름을 넣어 주세요. 예) 「RM-0113 10개 발주」' };
    if (!(qty > 0)) return { h: esc(it.name) + ' 몇 개를 발주할까요?' };
    var v = byId('cust', it.vendor);
    return cbPend('po', { i: it.id, q: qty }, '<b>발주서 초안</b> — ' + esc((it.code || '') + ' ' + it.name + (it.spec ? ' ' + it.spec : '')) + ' · <b>' + num(qty) + (it.unit || '개') + '</b> · 거래처 ' + esc(v ? v.name : '(품목에 거래처 없음 — 발주서에서 고르세요)') + (it.price ? ' · 약 ' + cbMoney(it.price * qty) : '') + '<div class="sub">초안으로 만들고 발주서 화면을 엽니다. 보내기 전에 확인하세요.</div>');
  }
  // 공지
  var nm = q.match(/^(긴급\s*)?(공지|알림)\s*[:：]\s*(.+)$/);
  if (nm) {
    if (!cbCan('notice') || ME.role === 'wk') return cbNo('notice');
    return cbPend('notice', { urg: !!nm[1] || /긴급/.test(nm[3]), body: nm[3].trim() }, '<b>' + (nm[1] ? '긴급 ' : '') + '공지 올리기</b> — 전체 직원에게<div style="margin-top:4px;padding:6px 8px;background:#F6F7F8">' + esc(nm[3].trim()) + '</div>');
  }
  return null;
}
function cbPend(kind, args, html) {
  var id = 'p' + Date.now().toString(36) + (CB.pn = (CB.pn || 0) + 1); CB.pend[id] = { kind: kind, a: args };
  return { h: html + '<div class="row" style="margin-top:8px;gap:6px"><button class="btn pri sm" onclick="cbDo(\'' + id + '\')">' + ic('check') + '이대로 하기</button><button class="btn sm" onclick="cbUndo(\'' + id + '\')">취소</button></div>', say: '확인해 주시면 처리하겠습니다.' };
}
function cbUndo(id) { delete CB.pend[id]; CB.log.push(['b', '취소했습니다.']); cbDraw(); }
function cbDo(id) {
  var p = CB.pend[id]; if (!p) { toast('이미 처리했거나 취소한 일입니다'); return; } delete CB.pend[id];
  var a = p.a, msg = '';
  try {
    if (p.kind === 'leave') {
      var s = staffOf(a.s), u = L('_user').find(function (x) { return x.staff === a.s; }) || ME;
      var x = { id: uid('ap'), no: apNo(), kind: '휴가', by: ME.id, at: nowIso(), status: 'wait', leave: { type: a.ty, from: a.from, to: a.to, days: a.days, staff: a.s }, title: s.name + ' ' + a.ty + ' ' + a.from + (a.to !== a.from ? ' ~ ' + a.to : ''), body: '젬마봇으로 올림' };
      x.line = apLine('휴가', 0, u).filter(function (l) { return l.u !== ME.id || u.id !== ME.id; }); if (a.s !== ME.staff) x.proxy = true;
      if (!x.line.length) { x.status = 'ok'; x.doneAt = nowIso(); }
      put('appr', x); chg('appr', x.id, '결재 올림 ' + x.no + ' ' + x.title, '젬마봇'); if (x.status === 'ok') apFinal(x);
      msg = '휴가 결재를 올렸습니다 (' + x.no + ').' + (x.status === 'ok' ? ' 결재선이 없어 바로 승인·출퇴근에 반영했습니다.' : '') + cbLink('appr/d/' + x.id, '결재 문서');
    } else if (p.kind === 'step') {
      var w = byId('wo', a.w), st = w.steps.find(function (s2) { return s2.id === a.s; }), was = st.done; stepDone(a.w, a.s, true);
      msg = byId('wo', a.w).steps.find(function (s2) { return s2.id === a.s; }).done && !was ? '「' + esc(st.name) + '」을 완료로 바꿨습니다.' + (byId('wo', a.w).status === 'done' ? ' 모든 공정이 끝나 완제품 입고를 기록했습니다.' : '') + cbLink('work') : '완료하지 않았습니다.';
    } else if (p.kind === 'po') {
      var it = byId('item', a.i), po = put('po', { id: uid('po'), no: poNextNo(), vendor: it.vendor || '', date: today(), due: addDays(today(), 3), lines: [{ item: it.id, qty: a.q, price: it.price, recv: 0 }], status: 'draft', memo: '젬마봇에서 만듦' });
      chg('po', po.id, '발주서 초안 ' + po.no, '젬마봇'); msg = '발주서 초안 ' + po.no + '을 만들었습니다.' + cbLink('buy/po/' + po.id, '발주서');
    } else if (p.kind === 'notice') {
      var n = put('notice', { id: uid('n'), by: ME.id, kind: 'notice', level: a.urg ? 'urgent' : 'normal', title: a.body.slice(0, 30), body: a.body, to: { all: true }, due: '', until: a.urg ? today() : '', tr: {} });
      chg('notice', n.id, '공지 올림', '젬마봇'); msg = (a.urg ? '긴급 ' : '') + '공지를 올렸습니다.' + cbLink('notice/' + n.id, '공지');
    }
  } catch (e) { msg = '처리하지 못했습니다: ' + esc(e.message || e); }
  CB.log.push(['b', msg]); cbDraw(); if (CB.open) try { save(); } catch (e) { }
}

/* ---------- 여러 질문 한 번에 ---------- */
function cbSplit(q) { var p = q.split(/\s*(?:그리고|하고\s|랑\s|,\s*|\s또\s)\s*/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length >= 2; }); return p.length > 1 && p.length <= 4 ? p : null; }

/* ---------- 자체 엔진을 감쌈 ---------- */
var cbAnswerBase = cbAnswer;
cbAnswer = function (q0) {
  var q = cbCtxFill(cbNorm(q0));
  var r = cbAct(q) || cbSmart(q);
  if (!r) {
    var parts = /\d{1,2}\s*월\s*\d|~/.test(q) ? null : cbSplit(q);
    if (parts) { var rs = parts.map(function (p) { return [p, cbAnswerBase(p)]; }); if (rs.filter(function (x) { return !x[1].miss; }).length >= 2) r = { h: rs.map(function (x) { return '<div style="margin-bottom:8px"><div class="sub">「' + esc(x[0]) + '」</div>' + x[1].h + '</div>'; }).join(''), say: rs.map(function (x) { return x[1].say || ''; }).join(' ') }; }
  }
  if (!r) r = cbAnswerBase(q);
  if (r.miss) { var s = cbFuzzyName(q, activeStaff(), 'name'); if (s) r = cbAnswerBase(q + ' ' + s.name); if (!r.miss) r.h = '<div class="sub">「' + esc(s.name) + '」을 찾으신 것으로 보고 답합니다.</div>' + r.h; }
  cbCtxSave(q);
  if (cbAgentOn() && (S.cfg.cbAgentAll || r.miss || /왜|분석|추천|어떻게\s*하면|요약|정리|제안|전략|개선|예측|비교해|보고서\s*써|초안/.test(q))) r.agent = true;
  return r;
};

/* ---------- 사내 AI 도구 모드 (Ollama /api/chat + tools) ---------- */
function cbAgentOn() { return typeof aiOn === 'function' && aiOn() && cbCan('ai') && S.cfg.cbAgent !== false; }
var CB_TOOLS = [
  { name: 'company_data', d: '회사 자료를 지금 숫자로 가져옴. topic: 오늘 챙길 일|재고 부족|오늘 출근|결재 대기|매출|생산|불량|미처리 명세서|납기 위험|설비 고장|반출|외국인 만료|안전교육|교정 기한|아침 보고. period(선택): 오늘|어제|이번 주|지난주|이번 달|지난달|N월|올해', p: { topic: 'string', period: 'string' }, req: ['topic'] },
  { name: 'find', d: '작업지시 번호(W26-201)·품번·자재 이름·거래처·설비·직원을 찾아 상태를 가져옴', p: { text: 'string' }, req: ['text'] },
  { name: 'analyze', d: '비교·순위·이유. 예: 「지난달보다 매출」, 「불량 제일 많은 품번」, 「W26-204 왜 늦어」, 「이익률 낮은 품번」, 「고장 많은 설비」', p: { question: 'string' }, req: ['question'] },
  { name: 'how_to', d: '프로그램 사용법·메뉴 위치를 찾음', p: { question: 'string' }, req: ['question'] },
  { name: 'propose_action', d: '사용자가 원하면 일을 「제안」함(실행은 사람이 단추로). 예: 「최영호 12월 20일 연차 신청」, 「RM-0113 10개 발주」, 「W26-209 5축 정삭 완료」, 「공지: 내용」', p: { command: 'string' }, req: ['command'] }
];
function cbToolRun(n, a) {
  a = a || {}; var r;
  if (n === 'company_data') { var tp = String(a.topic || ''); if (/아침\s*보고/.test(tp)) return cbTxt(V.brief().html).slice(0, 2500); r = cbAnswerBase(((a.period || '') + ' ' + tp).trim()); }
  else if (n === 'find') r = cbEntity(cbNorm(String(a.text || ''))) || { h: '찾지 못함' };
  else if (n === 'analyze') r = cbSmart(cbNorm(String(a.question || ''))) || cbAnswerBase(String(a.question || ''));
  else if (n === 'how_to') r = cbAnswerBase('어떻게 ' + String(a.question || ''));
  else if (n === 'propose_action') { r = cbAct(cbNorm(String(a.command || ''))) || { h: '제안할 수 있는 일이 아닙니다' }; if (r && /cbDo\(/.test(r.h)) CB.agentAct = r.h; return cbTxt(r.h).replace(/이대로 하기|취소/g, '') + '\n(사용자 화면에 확인 단추를 띄웠음)'; }
  return r ? cbTxt(r.h).slice(0, 2500) : '없음';
}
function cbMask() {   // 가명표: 직원 이름 → 직원A…, 대외비 작업지시 품명 → 대외비품목1…
  var m = [], k = 0; activeStaff().forEach(function (s) { if (s.name && s.name.length >= 2) m.push([s.name, '직원' + (k < 26 ? String.fromCharCode(65 + k) : k)]); k++; });
  L('wo').forEach(function (w, i) { if (w.sec && w.name) m.push([w.name, '대외비품목' + (i + 1)]); });
  m.sort(function (a, b) { return b[0].length - a[0].length; }); return m;
}
function cbMaskTo(s, m) { m.forEach(function (x) { s = s.split(x[0]).join(x[1]); }); return s; }
function cbMaskBack(s, m) { m.forEach(function (x) { s = s.split(x[1]).join(x[0]); }); return s; }
function cbAgent(q, el) {
  var c = aiCfg(), M = cbMask(), url = c.url.replace(/\/+$/, '') + '/api/chat', n = 0;
  var sys = '당신은 「' + (S.co.name || '회사') + '」의 공장 행정 프로그램 팩토리ONE 안에 있는 업무 도우미입니다. 오늘은 ' + today() + '입니다. ' +
    '반드시 도구로 회사 자료를 확인한 뒤 한국어로 짧고 정확하게 답하세요. 숫자는 도구 결과 그대로 쓰고, 자료에 없는 것은 지어내지 말고 「자료 없음」이라고 하세요. ' +
    '일 처리(휴가 신청·발주·공정 완료·공지)는 propose_action 으로 제안만 하고, 실행은 사용자가 단추로 합니다. 직원·품목 이름은 가명으로 보일 수 있으니 그대로 쓰세요.\n' +
    '[이 프로그램의 메뉴(사용자가 볼 수 있는 것)]\n' + NAV.filter(function (n) { return canSee(n); }).map(function (n) { var g = (typeof GD !== 'undefined' && GD[n[0]]) || ['', '']; return '- ' + n[1] + ': ' + g[0] + (g[1] ? ' — ' + g[1] : ''); }).join('\n').slice(0, 5000) +
    ((S.cfg.cbFaq || []).length ? '\n[회사에서 정한 답]\n' + S.cfg.cbFaq.map(function (x) { return '- ' + x.k + ': ' + x.a; }).join('\n').slice(0, 2000) : '');
  var msgs = [{ role: 'system', content: sys }].concat(CB.log.slice(-8).filter(function (x) { return x[0] === 'u' || x[0] === 'b'; }).slice(0, -1).map(function (x) { return { role: x[0] === 'u' ? 'user' : 'assistant', content: cbMaskTo(x[0] === 'u' ? x[1] : cbTxt(x[1]).slice(0, 600), M) }; }));
  msgs.push({ role: 'user', content: cbMaskTo(q, M) });
  var tools = CB_TOOLS.map(function (t) { var pr = {}; Object.keys(t.p).forEach(function (k) { pr[k] = { type: t.p[k] }; }); return { type: 'function', 'function': { name: t.name, description: t.d, parameters: { type: 'object', properties: pr, required: t.req } } }; });
  CB.agentAct = '';
  chg('ai', 'chat', '사내 AI 젬마봇 질문', (ME ? ME.name : '') + ' · ' + q.length + '자');
  var step = function () {
    return fetch(url, { method: 'POST', headers: aiHdr(), body: JSON.stringify({ model: c.model || 'qwen2.5:7b', messages: msgs, tools: tools, stream: false, options: { temperature: 0.2 } }) })
      .then(function (r) { if (!r.ok) throw new Error('AI 서버 응답 ' + r.status); return r.json(); })
      .then(function (j) {
        var m = j.message || {}; msgs.push(m);
        if (m.tool_calls && m.tool_calls.length && n++ < 5) {
          m.tool_calls.forEach(function (tc) { var f = tc['function'] || {}, args = f.arguments; if (typeof args === 'string') try { args = JSON.parse(args); } catch (e) { args = {}; } args = JSON.parse(JSON.stringify(args || {}));   // 복사본만 되돌림 (보낸 기록에는 가명 그대로)
            Object.keys(args || {}).forEach(function (k) { if (typeof args[k] === 'string') args[k] = cbMaskBack(args[k], M); });
            var out; try { out = cbToolRun(f.name, args); } catch (e) { out = '도구 오류: ' + e.message; }
            el.querySelector('.sub').textContent = '자료 확인 중… (' + f.name + ')';
            msgs.push({ role: 'tool', content: cbMaskTo(out, M) }); });
          return step();
        }
        return cbMaskBack(m.content || '', M);
      });
  };
  return step();
}
// 자체 답 뒤에 사내 AI 답을 붙임
var cbAskBase = cbAsk;
cbAsk = function (q) {
  cbAskBase(q);
  var last = CB.log[CB.log.length - 1], r0 = CB.lastAns;
  if (!CB.wantAgent) return; CB.wantAgent = false;
  var id = 'ag' + Date.now(); last[1] += '<div class="cbag" id="' + id + '"><div class="sub">사내 AI가 자료를 확인하는 중…</div></div>'; cbDraw();
  var el = function () { return document.getElementById(id); };
  cbAgent(cbCtxFill(cbNorm(q)), el() || document.createElement('div')).then(function (s) {
    var html = '<div class="cbag"><div class="sub" style="margin-bottom:3px">' + ic('star') + ' 사내 AI (' + esc(aiCfg().model || 'qwen2.5:7b') + ')</div>' + esc(s || '(빈 답변)').replace(/\n/g, '<br>') + (CB.agentAct ? CB.agentAct.replace(/^[\s\S]*?(<div class="row")/, '$1') : '') + '<div class="sub">AI 답은 확인 후 쓰세요.</div></div>';
    last[1] = last[1].replace(/<div class="cbag" id="[^"]+">[\s\S]*$/, html); cbDraw();
    if (CB.voice && typeof voiceSay === 'function') voiceSay([s.slice(0, 300)]);
  }).catch(function (e) { last[1] = last[1].replace(/<div class="cbag" id="[^"]+">[\s\S]*$/, '<div class="cbag sub">사내 AI에 연결하지 못했습니다 — ' + esc(e.message || e) + '</div>'); cbDraw(); });
};
var cbAnswerWrap = cbAnswer;
cbAnswer = function (q) { var r = cbAnswerWrap(q); CB.wantAgent = !!r.agent; if (r.agent && r.miss) r.h = '<div class="sub">자체 엔진으로는 딱 맞는 답이 없어 사내 AI에 묻습니다.</div>'; return r; };

/* ---------- 사내 AI 화면에 젬마봇 설정 ---------- */
var V_ai0 = V.ai;
V.ai = function (a) {
  var o = V_ai0(a), ck = function (k, lb, d, def) { var on = S.cfg[k] != null ? S.cfg[k] : def; return '<label class="ck" style="display:block;margin:4px 0"><input type="checkbox"' + (on ? ' checked' : '') + ' onchange="S.cfg.' + k + '=this.checked;chg(\'cfg\',\'' + k + '\',\'젬마봇 설정\',String(this.checked));save()"> <b>' + lb + '</b> <span class="sub">' + d + '</span></label>'; };
  o.html = '<div class="card"><h3>' + ic('help') + '젬마봇을 이 프로그램 전용 AI로</h3>' +
    '<div class="sub" style="margin-bottom:6px">사내 AI 서버가 연결되면 젬마봇이 AI에게 이 프로그램의 메뉴·사용법을 알려 주고, 자료를 직접 조회하는 도구 5가지(회사 자료·찾기·분석·사용법·일 제안)를 줍니다. AI는 도구로 확인한 숫자로만 답하고, 휴가·발주·공정 완료·공지는 제안만 합니다(실행은 사람이 단추로). 서버가 없으면 자체 엔진이 답합니다.</div>' +
    ck('cbAgent', '젬마봇에서 사내 AI 쓰기', '자체 엔진이 못 답하거나 분석·요약·추천 질문일 때', true) +
    ck('cbAgentAll', '모든 질문을 사내 AI에게도 묻기', '자체 답 아래에 AI 답을 붙임 (서버가 느리면 끄세요)', false) +
    '<div class="sub">직원 이름·대외비 품명은 가명(직원A, 대외비품목1)으로 바꿔 보내고 받은 답에서 되돌립니다. 질문 기록은 아래 「AI 요청 기록」에 남습니다. 권장 모델: 도구를 쓰는 모델(qwen2.5 7b 이상, GPU 서버면 14b·32b).</div></div>' + o.html;
  return o;
};
