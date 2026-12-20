// 팩토리ONE © 2026 이상호 — 젬마봇 4단계 (chat3.js 다음에 읽음)
// 「내」 질문(내 연차·근무·급여·작업·결재·교육), 추이(6개월 막대), 전체 기록 검색, 요약 보고문 쓰기(AI 없이 자료로 문장 만듦)
'use strict';

/* ---------- 내 일 ---------- */
function cbMe(q) {
  var m = q.match(/(^|\s)(나의|내|제)(\s+|(?=연차|근무|급여|월급|작업|결재|교육|출근|휴가|할))(연차|근무|급여|월급|작업|할\s*일|일|결재|교육|출근|휴가)/);
  if (!m || /신청|올려|쓸게|낼게/.test(q) || !ME) return null;
  var s = staffOf(ME.staff), k = m[4].replace(/\s/g, ''), t = today(), mon = t.slice(0, 8) + '01';
  if (/결재/.test(k)) { var ap = typeof apMine === 'function' ? apMine() : []; return { h: '<b>내가 결재할 문서 ' + ap.length + '건</b>' + cbList(ap, function (x) { return esc((x.no || '') + ' ' + (x.title || x.kind || '')) + ' <a href="#" onclick="cbGo(\'appr/d/' + x.id + '\');return false">열기</a>'; }) + cbLink('appr'), say: '내가 결재할 문서는 ' + ap.length + '건입니다.' }; }
  if (!s) return { h: '내 계정에 직원 정보가 연결되어 있지 않습니다. 설정 → 계정에서 직원을 연결해 주세요.' };
  if (/연차|휴가/.test(k)) {
    if (cbCan('staff')) return cbAnswerBase(s.name + ' 연차');
    var e = lvEntitle(s); if (!e) return { h: '입사일이 없어 연차를 계산할 수 없습니다. 사무실에 문의하세요.' };
    var u = lvUsed(s, e.from, e.to);
    return { h: '<b>' + esc(s.name) + '님 연차</b> ' + e.days + '일 중 ' + u + '일 사용, <b>남은 ' + (e.days - u) + '일</b> <span class="sub">(' + esc(e.kind) + ', ' + e.from + ' ~ ' + e.to + ')</span>', say: '남은 연차는 ' + (e.days - u) + '일입니다.' };
  }
  if (/근무|출근/.test(k)) {
    var r = attRange(s.id, mon, t), sm = attSum(r), td = attOfStaff(s.id, t, t)[0];
    return { h: '<b>' + esc(s.name) + '님 이번 달 근무</b> (' + mon.slice(5) + ' ~ ' + t.slice(5) + ')' + cbList(['출근한 날 ' + sm.days + '일', '일한 시간 ' + (sm.work / 60).toFixed(1) + '시간', '연장 ' + (sm.ot / 60).toFixed(1) + '시간 · 야간 ' + (sm.night / 60).toFixed(1) + '시간', '오늘: ' + (td && td.in ? '출근 ' + String(td.in).slice(-5) + (td.out ? ' · 퇴근 ' + String(td.out).slice(-5) : ' · 근무 중') : '출근 기록 없음')], function (x) { return x; }) + cbLink('att'),
      say: '이번 달 ' + sm.days + '일 출근, 연장 ' + Math.round(sm.ot / 60) + '시간입니다.' };
  }
  if (/급여|월급/.test(k)) {
    var mm = t.slice(0, 7), c; try { c = payCalc(s, mm); } catch (e) { return { h: '급여를 계산하지 못했습니다. 급여명세서 화면에서 확인하세요.' + cbLink('payslip') }; }
    return { h: '<b>' + esc(s.name) + '님 ' + (+mm.slice(5)) + '월 급여 예상</b> <span class="sub">오늘까지 출퇴근 기준 · 확정은 급여명세서</span>' + cbList(['지급 합계 ' + num(Math.round(c.gross)) + '원', '공제 합계 ' + num(Math.round(c.dedT)) + '원', '<b>실지급 예상 ' + num(Math.round(c.net)) + '원</b>', '연장 ' + (c.min.ot / 60).toFixed(1) + '시간 · 야간 ' + (c.min.night / 60).toFixed(1) + '시간'], function (x) { return x; }) + cbLink(cbCan('payslip') ? 'payslip' : 'me', '급여명세서'), say: '이번 달 실지급 예상은 ' + Math.round(c.net / 10000) + '만 원입니다.' };
  }
  if (/교육/.test(k)) {
    try { var h = half(t), got = eduHrs(s.id, h), need = eduNeed(s); return { h: '<b>' + esc(s.name) + '님 안전교육 (이번 반기)</b> ' + got + '시간 / 필요 ' + need + '시간' + (got >= need ? ' <span class="tag ok">채움</span>' : ' <span class="tag warn">' + (need - got) + '시간 남음</span>') + cbLink(cbCan('mysafe') ? 'mysafe' : 'safety') }; } catch (e) { return null; }
  }
  if (/작업|일/.test(k)) {
    var ws = L('wo').filter(function (w) { if (w.status === 'done' || w.status === 'cancel') return false; var c2 = woCur(w); return c2 && c2.ln === s.ln; }).sort(function (a, b) { return (a.due || '') < (b.due || '') ? -1 : 1; });
    return { h: '<b>' + esc(lineName(s.ln)) + ' 작업반 지금 할 작업 ' + ws.length + '건</b> <span class="sub">납기 빠른 순</span>' + (ws.length ? cbList(ws, function (w) { var c3 = woCur(w); return esc(w.no + ' ' + (w.name || '')) + ' — 「' + esc(c3.name) + '」 · ' + num(w.qty) + '개 · 납기 ' + (w.due || '').slice(5); }) : ' 없습니다.') + cbLink('work'), say: '지금 할 작업은 ' + ws.length + '건입니다.' + (ws[0] ? ' 가장 급한 것은 ' + ws[0].no + '입니다.' : '') };
  }
  return null;
}

/* ---------- 추이 (최근 6개월 막대) ---------- */
function cbTrend(q) {
  if (!/추이|추세|흐름|월별|달마다|달별|변화/.test(q) || !/매출|불량|생산|양품|출하|고장/.test(q)) return null;
  var n = /12\s*개월|1년|일\s*년/.test(q) ? 12 : 6, t = today(), ms = [], i;
  for (i = n - 1; i >= 0; i--) { var d = new Date(+t.slice(0, 4), +t.slice(5, 7) - 1 - i, 1); ms.push(d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2)); }
  var nm, rt, unit, val;
  if (/매출|출하/.test(q)) { nm = '매출'; rt = 'sales'; unit = cbMoney; val = function (m) { var s = 0; L('ship').forEach(function (x) { if (x.status === 'done' && (x.date || '').slice(0, 7) === m) s += shipAmt(x).sup; }); return s; }; }
  else if (/불량/.test(q)) { nm = '불량률'; rt = 'qc'; unit = function (v) { return v.toFixed(1) + '%'; }; val = function (m) { var g = 0, b = 0; L('prod').forEach(function (p) { if ((p.date || '').slice(0, 7) === m) { g += p.good || 0; b += p.bad || 0; } }); return g + b ? b * 100 / (g + b) : 0; }; }
  else if (/고장/.test(q)) { nm = '설비 고장'; rt = 'equip'; unit = function (v) { return v + '건'; }; val = function (m) { return L('eqfail').filter(function (f) { return f.kind !== 'pm' && String(f.at || '').slice(0, 7) === m; }).length; }; }
  else { nm = '양품 생산'; rt = 'prod'; unit = function (v) { return num(v) + '개'; }; val = function (m) { var g = 0; L('prod').forEach(function (p) { if ((p.date || '').slice(0, 7) === m) g += p.good || 0; }); return g; }; }
  if (!cbCan(rt)) return cbNo(rt);
  var vs = ms.map(val); while (vs.length > 2 && !vs[0]) { vs.shift(); ms.shift(); } n = vs.length; var mx = Math.max.apply(null, vs) || 1, last = vs[vs.length - 1], prev = vs[vs.length - 2];
  var rows = ms.map(function (m, k) { return '<div style="display:flex;align-items:center;gap:6px;font-size:13px"><span style="width:34px">' + (+m.slice(5)) + '월</span><span style="flex:1;background:#EEF1F5;height:12px"><span style="display:block;height:12px;width:' + Math.round(vs[k] / mx * 100) + '%;background:' + (k === ms.length - 1 ? '#E8730C' : '#1E3A4C') + '"></span></span><span style="width:86px;text-align:right">' + unit(vs[k]) + '</span></div>'; }).join('');
  var avg = vs.slice(0, -1).reduce(function (a, b) { return a + b; }, 0) / Math.max(1, vs.length - 1);
  var word = /불량|고장/.test(nm) ? (last > avg ? '평균보다 나쁩니다' : '평균보다 좋습니다') : (last > avg ? '평균보다 많습니다' : '평균보다 적습니다');
  return { h: '<b>최근 ' + n + '개월 ' + nm + '</b><div style="margin:6px 0">' + rows + '</div><div class="sub">이번 달(진행 중) ' + unit(last) + ' — 앞 ' + (n - 1) + '개월 평균 ' + unit(avg) + '보다 ' + word.split('보다 ')[1] + '</div>' + cbLink(rt), say: '이번 달 ' + nm + '은 앞 달들 평균' + word.replace('평균', '') };
}

/* ---------- 전체 기록 검색 ---------- */
function cbApSee(x) { return SOLO || roleIn('adm ceo fm') || (!!ME && (x.by === ME.id || (x.line || []).some(function (l) { return l.u === ME.id; }))); }   // 결재 문서: 올린 사람·결재선·관리자만
function cbFind(q) {
  var m = q.match(/^(.+?)\s*(?:관련(?:된)?\s*(?:기록|것|자료)?|들어간\s*(?:기록|것|자료)?|이\s*들어간|가\s*들어간)?\s*(?:찾아\s*줘|찾아|검색해?\s*줘?|검색)\s*$/);
  if (!m) return null; var w = m[1].replace(/^(기록에서|전체에서|자료에서)\s*/, '').replace(/(을|를|이|가)$/, '').trim(); if (w.length < 2) return null;
  var W2 = w.toLowerCase(), hit = [], has = function (x) { return String(x || '').toLowerCase().indexOf(W2) >= 0; };
  var add = function (rt, lb, txt, go2) { if (cbCan(rt)) hit.push([lb, txt, go2 || rt]); };
  L('wo').forEach(function (x) { if (has(x.no) || has(x.name) || has(x.code) || has(custName(x.cust))) add('work', '작업지시', x.no + ' ' + (x.name || '') + ' · 납기 ' + (x.due || ''), 'work'); });
  L('item').forEach(function (x) { if (has(x.code) || has(x.name) || has(x.spec)) add('stock', '품목', (x.code || '') + ' ' + x.name + ' · 재고 ' + num(stockOf(x.id)), 'stock'); });
  L('cust').forEach(function (x) { if (has(x.name) || has(x.person)) add('sales', '거래처', x.name + ' · ' + (x.kind || ''), 'sales'); });
  L('notice').forEach(function (x) { if (has(x.title) || has(x.body)) add('notice', '공지', String(x.at || '').slice(0, 10) + ' ' + (x.title || ''), 'notice/' + x.id); });
  L('ncr').forEach(function (x) { if (has(x.code) || has(x.type) || has(x.cause) || has(x.act)) add('qc', '부적합', (x.date || '') + ' ' + (x.code || '') + ' ' + (x.type || ''), 'qc'); });
  L('appr').filter(cbApSee).forEach(function (x) { if (has(x.title) || has(x.body) || has(x.no)) add('appr', '결재', (x.no || '') + ' ' + (x.title || ''), 'appr/d/' + x.id); });
  L('equip').forEach(function (x) { if (has(x.name) || has(x.code) || has(x.model)) add('equip', '설비', x.name, 'equip'); });
  L('eqfail').forEach(function (x) { if (has(x.symptom) || has(x.fix)) add('equip', '고장 기록', String(x.at || '').slice(0, 10) + ' ' + ((byId('equip', x.eq) || {}).name || '') + ' · ' + (x.symptom || ''), 'equip'); });
  if (typeof sdCanSee === 'function') L('secdoc').filter(sdCanSee).forEach(function (x) { if (has(x.title) || has(x.no)) add('secdoc', '대외비 문서', x.no + ' ' + x.title, 'secdoc'); });
  activeStaff().forEach(function (x) { if (has(x.name)) add('staff', '직원', x.name + ' · ' + lineName(x.ln), 'staff/' + x.id); });
  if (!hit.length) return { h: '「' + esc(w) + '」이(가) 들어간 기록을 찾지 못했습니다. <span class="sub">작업지시·품목·거래처·공지·부적합·결재·설비·직원에서 찾았습니다.</span>' };
  var by = {}; hit.forEach(function (x) { by[x[0]] = (by[x[0]] || 0) + 1; });
  return { h: '<b>「' + esc(w) + '」 기록 ' + hit.length + '건</b> <span class="sub">' + Object.keys(by).map(function (k) { return k + ' ' + by[k]; }).join(' · ') + '</span>' + cbList(hit, function (x) { return '<span class="tag">' + esc(x[0]) + '</span> ' + esc(x[1]) + ' <a href="#" onclick="cbGo(\'' + x[2] + '\');return false">열기</a>'; }) };
}

/* ---------- 요약 보고문 (자료로 문장을 지음) ---------- */
function cbReport(q) {
  if (/정리\s*도우미|점검\s*보고서|여기에\s*넣기|확인\s*필요/.test(q)) return null;   // 도구 이름은 사용법 답으로
  if (!/(요약|보고서?|보고문|정리|브리핑)/.test(q) || !/(써|쓰|만들|작성|해\s*줘|줘|알려)/.test(q) || /아침\s*보고/.test(q)) return null;
  if (!cbCan('brief')) return cbNo('brief');
  var r = cbRange(q), g = 0, b = 0, hrs = 0, sales = 0, nShip = 0, nf = 0, apDone = 0, nc = 0, bad = {};
  L('prod').forEach(function (p) { if (p.date >= r.from && p.date <= r.to) { g += p.good || 0; b += p.bad || 0; hrs += p.hrs || 0; if (p.bad) { var w = byId('wo', p.wo) || {}; bad[w.code || '기타'] = (bad[w.code || '기타'] || 0) + p.bad; } } });
  L('ship').forEach(function (x) { if (x.status === 'done' && x.date >= r.from && x.date <= r.to) { sales += shipAmt(x).sup; nShip++; } });
  L('eqfail').forEach(function (f) { var d = String(f.at || '').slice(0, 10); if (f.kind !== 'pm' && d >= r.from && d <= r.to) nf++; });
  L('appr').forEach(function (x) { var d = String(x.doneAt || '').slice(0, 10); if (d >= r.from && d <= r.to) apDone++; });
  L('ncr').forEach(function (x) { if (x.date >= r.from && x.date <= r.to) nc++; });
  var live = L('wo').filter(function (w) { return w.status !== 'done' && w.status !== 'cancel'; }), late = typeof woForecast === 'function' ? live.filter(function (w) { return woForecast(w).late > 0; }) : [];
  var low = stockLow(), topBad = Object.keys(bad).sort(function (x, y) { return bad[y] - bad[x]; })[0], rate = g + b ? b * 100 / (g + b) : 0;
  var P = [];
  P.push((S.co.name || '당사') + '의 ' + r.lb + '(' + r.from + ' ~ ' + r.to + ') 운영 현황을 보고드립니다.');
  P.push('생산은 양품 ' + num(g) + '개, 불량 ' + num(b) + '개로 불량률 ' + rate.toFixed(1) + '%이며, 작업 시간은 ' + num(Math.round(hrs)) + '시간입니다.' + (topBad ? ' 불량이 가장 많은 품번은 ' + topBad + '(' + bad[topBad] + '개)입니다.' : ''));
  if (cbCan('sales')) P.push('출하 확정 ' + nShip + '건, 매출(공급가) ' + cbMoney(sales).replace(/<[^>]+>/g, '') + '입니다.');
  P.push('지금 진행 중인 작업지시는 ' + live.length + '건이며, ' + (late.length ? '이 중 ' + late.length + '건(' + late.slice(0, 3).map(function (w) { return w.no; }).join(', ') + ')은 지금 속도로는 납기보다 늦을 것으로 예상되어 인원·설비 조정이 필요합니다.' : '모두 납기 안에 끝날 것으로 예상됩니다.'));
  P.push('품질 부적합 ' + nc + '건, 설비 고장 ' + nf + '건이 있었고, 결재 ' + apDone + '건을 처리했습니다.');
  if (low.length) P.push('안전재고보다 적은 품목이 ' + low.length + '개 있어 발주 검토가 필요합니다.');
  P.push('이상입니다.');
  var txt = P.join('\n');
  CB.lastRep = txt;
  return { h: '<b>' + esc(r.lb) + ' 요약 보고문</b> <span class="sub">자료로 자동 작성 · 고쳐 쓰세요</span><div style="margin-top:6px;padding:8px 10px;background:#F6F7F8;white-space:pre-wrap;line-height:1.6">' + esc(txt) + '</div><div class="row" style="gap:6px;margin-top:6px"><button class="btn sm" onclick="cbCopy()">' + ic('doc') + '복사</button>' + (cbCan('brief') ? cbLink('brief') : '') + '</div>', say: P.slice(1, 4).join(' ') };
}
function cbCopy() {
  var t = CB.lastRep || ''; if (!t) return;
  var ok = function () { toast('복사했습니다'); }, fb = function () { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { toast('복사하지 못했습니다'); } a.remove(); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, fb); else fb();
}

/* ---------- 감싸기 ---------- */
var cbAnswer4 = cbAnswer;
cbAnswer = function (q0) {
  var q = cbCtxFill(cbNorm(q0)), r = null;
  try { r = cbMe(q) || cbTrend(q) || cbReport(q) || cbFind(q); } catch (e) { r = null; }
  if (!r) return cbAnswer4(q0);
  CB.wantAgent = false; cbCtxSave(q);
  var nx = CB_NEXT.find(function (x) { return x[0].test(q); }); if (nx && !/cbsg/.test(r.h)) r.h += cbSug(nx[1]);
  return r;
};
CB_NEXT.push([/추이|월별/, ['이번 달 요약 보고서 써 줘', '지난달보다 매출 늘었어?']]);
CB_NEXT.unshift([/요약|보고/, ['매출 추이', '불량률 추이']]);
