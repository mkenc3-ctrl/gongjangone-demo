// 팩토리ONE © 2026 이상호 — 처음 자료 넣기
// ① 무엇을 모을지 확인 → ② 양식 받기(엑셀에서 열리는 CSV) → ③ 엑셀에서 복사해 붙이기 또는 파일 올리기 → ④ 미리보기(오류·새로·같은 코드) → ⑤ 넣기 (넣기 전 자동 백업, 되돌리기 가능)
// 주민등록번호·외국인등록번호·계좌번호 모양은 넣지 않고 버림 → 개인정보 금고에서 따로 넣음
'use strict';
var IMP = { kind: 'staff', text: '', rows: null, mode: 'skip' };
var IMP_DEF = {
  staff: { name: '직원', coll: 'staff', key: 'no', cols: [['no', '사번', ['사원번호', '직원번호', '번호']], ['name', '이름', ['성명', '직원명', '영문이름']], ['ln', '작업반', ['라인', '부서', '팀', '반']], ['pos', '직위', ['직급', '직책']], ['hire', '입사일', ['입사일자', '입사']], ['payType', '급여형태', ['급여구분']], ['wage', '시급월급', ['시급', '월급', '기본급', '임금']], ['phone', '연락처', ['전화', '휴대폰', '핸드폰', '전화번호']], ['contractEnd', '근로계약끝', ['계약종료일', '계약만료']], ['nat', '국적', ['국가']], ['visa', '체류자격', ['비자']], ['stayExp', '체류만료', ['체류기간만료일', '체류기간', '체류만료일']], ['permitExp', '고용허가만료', ['취업활동만료', '취업활동기간']], ['entry', '입국일', []]], ex: ['P101', '홍길동', 'MCT·5축 가공', '사원', '2025-03-02', '시급', '10320', '010-0000-0000', '', '', '', '', '', ''] },
  item: { name: '품목(자재)', coll: 'item', key: 'code', cols: [['code', '품목코드', ['코드', '자재코드', '품번']], ['name', '품명', ['품목명', '자재명', '이름']], ['spec', '규격', ['사양', '사이즈']], ['unit', '단위', []], ['kind', '종류', ['품목구분', '구분', '계정']], ['cat', '분류', ['그룹', '품목그룹', '대분류']], ['price', '단가', ['입고단가', '구매단가']], ['safe', '안전재고', ['적정재고', '최소재고']], ['vendor', '주거래처', ['거래처', '구매처']], ['wh', '보관위치', ['창고', '위치']]], ex: ['TL-9001', '초경 평 엔드밀', 'Ø6', '개', '공구', '평 엔드밀', '35000', '5', '창원공구상사(가상)', '공구실'] },
  cust: { name: '거래처', coll: 'cust', key: 'code', cols: [['code', '거래처코드', ['코드']], ['name', '거래처명', ['상호', '업체명', '이름']], ['kind', '구분', ['매출매입', '거래구분']], ['bizno', '사업자번호', ['사업자등록번호']], ['tel', '전화', ['연락처', '전화번호']], ['person', '담당자', []], ['addr', '주소', []]], ex: ['V10', '경남특수금속(가상)', '매입', '000-00-00000', '055-000-0000', '김담당', '경남 창원시'] },
  base: { name: '기초재고', coll: 'stockio', key: '', cols: [['code', '품목코드', ['코드', '자재코드', '품번']], ['qty', '수량', ['재고', '재고수량', '현재고']], ['lot', '소재로트', ['로트', '히트번호', 'LOT']], ['cert', '밀시트', ['밀시트번호', '성적서']], ['date', '기준일', ['일자', '날짜']]], ex: ['TL-9001', '12', '', '', ''] },
  wo: { name: '작업지시(진행 중 로트)', coll: 'wo', key: 'no', cols: [['no', '작업지시번호', ['지시번호', '번호']], ['code', '품번', ['품목코드']], ['name', '품명', []], ['cust', '고객', ['거래처', '고객사']], ['kind', '종류', ['공정틀']], ['qty', '수량', []], ['start', '시작일', []], ['due', '납기', ['납기일']], ['sec', '보안등급', ['보안']], ['mat', '소재', ['재질']]], ex: ['W26-301', 'SP-X0001', '브래킷', '방산 체계업체 A(가상)', '5축 가공품', '20', '', '2027-01-31', '일반', 'AL7075-T6'] }
};
var PI_RE = /\d{6}\s*-?\s*[1-8]\d{6}/, ACCT_RE = /\d{2,6}-\d{2,6}-\d{2,8}/;
V.import = function () {
  var d = IMP_DEF[IMP.kind];
  var h = '<div class="card"><h3>' + ic('list') + '먼저 모을 자료 (회사에 이미 있는 것)</h3><div class="g2"><div>' +
    ['직원 명부 — 사번·이름·부서·입사일·시급/월급·연락처 (급여대장·4대보험 취득 명부에 거의 다 있음)', '외국인 — 외국인등록증 앞뒤(체류자격·만료일), 고용허가서, 근로계약서', '품목·자재 — 쓰던 ERP(이카운트 등) 「품목 등록 리스트」 엑셀, 없으면 거래명세서·창고 선반 라벨', '기초재고 — 시작하는 날 창고·공구실 실사 수량 (한 번은 꼭 세기)', '거래처 — 회계 프로그램 「거래처 리스트」 엑셀, 사업자등록증 사본', '진행 중 작업 — 지금 공장에 걸려 있는 작업지시·납기 (화이트보드 사진도 충분)', '측정구 — 교정 성적서 (관리번호·유효일)', '보안 — 보안서약서·보안교육 이수 명단'].map(function (x, i) { return '<div class="li"><span class="tag">' + (i + 1) + '</span><div class="x"><span>' + esc(x) + '</span></div></div>'; }).join('') +
    '</div><div class="note" style="margin-top:0">순서: 직원 → 거래처 → 품목 → 기초재고 → 작업지시. 앞의 것이 있어야 뒤의 것이 연결됩니다.<br><br>종이만 있으면: 휴대폰·스캐너로 찍어 두고, 사무 직원이 아래 양식에 옮겨 적는 것이 가장 빠릅니다 (품목 500개 기준 하루 안팎).<br><br>주민등록번호·외국인등록번호·계좌번호는 이 화면으로 넣지 않습니다. 「개인정보 금고」에서 사람별로 넣습니다.</div></div></div>';
  h += '<div class="tabs">' + Object.keys(IMP_DEF).map(function (k) { return '<a class="' + (IMP.kind === k ? 'on' : '') + '" onclick="IMP.kind=\'' + k + '\';IMP.rows=null;IMP.text=\'\';render()">' + IMP_DEF[k].name + ' (' + (k === 'base' ? L('stockio').filter(function (x) { return x.io === 'base'; }).length : L(IMP_DEF[k].coll).length) + ')</a>'; }).join('') + '</div>';
  h += '<div class="card"><h3>' + ic('down') + d.name + ' 넣기</h3><div class="row" style="margin-bottom:10px"><button class="btn" onclick="impTpl()">' + ic('down') + '① 양식 받기 (CSV)</button><span class="sub">칸 이름: ' + d.cols.map(function (c) { return c[1]; }).join(' · ') + '</span></div>' +
    '<div class="sub" style="margin-bottom:6px">② 엑셀에서 머리글 줄까지 복사해 아래에 붙이거나, 파일을 고르세요 (CSV·엑셀 xlsx). 칸 순서·이름이 조금 달라도 비슷한 말이면 맞춰 줍니다.</div>' +
    '<textarea id="impT" style="min-height:150px;font-family:monospace;font-size:13px" placeholder="여기에 붙이기 (Ctrl+V)">' + esc(IMP.text) + '</textarea><div class="row" style="margin-top:8px"><input type="file" id="impF" accept=".csv,.txt,.xlsx,.xls" onchange="impFile(this)" style="width:auto"><button class="btn pri" onclick="impParse()">' + ic('search') + '③ 미리보기</button>' +
    (d.key ? '<span class="sub">같은 ' + d.cols[0][1] + '가 있으면</span><select style="width:auto" onchange="IMP.mode=this.value;if(IMP.rows)impParse()">' + sel([['skip', '건너뛰기'], ['over', '새 값으로 덮어쓰기']], IMP.mode) + '</select>' : '') + '</div></div>';
  if (IMP.rows) h += impPreview();
  var bk = impBackups();
  if (bk.length) h += '<div class="card"><h3>' + ic('log') + '넣기 전 백업</h3>' + bk.map(function (b) { return '<div class="li"><div class="x"><b>' + b.at.replace('T', ' ').slice(0, 16) + '</b><span class="sub">' + esc(b.what) + '</span></div>' + (roleIn('adm ceo') ? '<button class="btn sm" onclick="impUndo(\'' + b.key + '\')">이 때로 되돌리기</button>' : '') + '</div>'; }).join('') + '</div>';
  return { title: '처음 자료 넣기', html: h };
};
function impTpl() { var d = IMP_DEF[IMP.kind]; csvDown('양식_' + d.name.replace(/[()]/g, ''), [d.cols.map(function (c) { return c[1]; }), d.ex]); }
function impFile(inp2) {
  var f = inp2.files[0]; if (!f) return;
  if (/\.xlsx?$/i.test(f.name)) {
    var go2 = function () { f.arrayBuffer().then(function (b) { var wb = XLSX.read(b, { type: 'array', cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]]; xlFixDates(ws); IMP.text = XLSX.utils.sheet_to_csv(ws, { FS: '\t', dateNF: 'yyyy-mm-dd' }); document.getElementById('impT').value = IMP.text; impParse(); }); };
    if (window.XLSX) go2(); else { toast('엑셀 읽는 부품을 불러옵니다…'); var s = document.createElement('script'); s.src = libUrl('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'); s.onload = go2; s.onerror = function () { toast('인터넷 연결이 없어 엑셀을 못 읽습니다. 엑셀에서 「CSV로 저장」 뒤 올려 주세요.'); }; document.head.appendChild(s); }
    return;
  }
  var rd = new FileReader(); rd.onload = function () { var t2 = rd.result; if (t2.indexOf('�') >= 0) { var r2 = new FileReader(); r2.onload = function () { IMP.text = r2.result; document.getElementById('impT').value = IMP.text; impParse(); }; r2.readAsText(f, 'euc-kr'); return; } IMP.text = t2; document.getElementById('impT').value = t2; impParse(); }; rd.readAsText(f, 'utf-8');
}
// 엑셀 날짜 칸은 기본 모양이 「2/11/16」(미국식)으로 읽힘 → 날짜 칸만 2016-02-11 (시간 있으면 2016-02-11 08:30) 로 바꿔 둠
function xlFixDates(ws) {
  Object.keys(ws).forEach(function (k) { var c = ws[k]; if (k[0] === '!' || !c || c.t !== 'd') return; var d = c.v instanceof Date ? c.v : new Date(c.v); if (isNaN(d)) return;
    var s = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()), hm = d.getHours() * 60 + d.getMinutes() + (d.getSeconds() >= 30 ? 1 : 0);
    if (/h/i.test(c.z || '') && hm % 1440) s += ' ' + p2(Math.floor(hm / 60) % 24) + ':' + p2(hm % 60); c.w = s; });
}
function impSplit(text) {
  text = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  var sep = text.split('\n').slice(0, 15).some(function (x) { return x.indexOf('\t') >= 0; }) ? '\t' : ',', rows = [], row = [], cur = '', q = false;
  for (var i = 0; i < text.length; i++) { var c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; } else if (c === '"') q = true; else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c; }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(function (r2) { return r2.some(function (x) { return String(x).trim(); }); });
}
function impNorm(s) { return String(s || '').replace(/[\s()·._\-/]/g, '').toLowerCase(); }
function impDate(v) { v = String(v || '').trim(); if (!v) return ''; var m = v.match(/^(\d{4})[.\-/년\s]*(\d{1,2})[.\-/월\s]*(\d{1,2})/); if (m) return m[1] + '-' + p2(+m[2]) + '-' + p2(+m[3]); var u = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})(\s|$)/); if (u) { var yy = +u[3]; if (yy < 100) yy += yy < 70 ? 2000 : 1900; return yy + '-' + p2(+u[1]) + '-' + p2(+u[2]); } if (/^\d{5}$/.test(v)) { var d = new Date(Date.UTC(1899, 11, 30) + (+v) * 86400000); return d.toISOString().slice(0, 10); } return 'X'; }
// 위에 제목·날짜 줄이 있는 표: 칸 이름이 가장 많이 맞는 줄을 머리글로 봄 (앞 15줄)
function impHead(rows, d) {
  var best = 0, at = 0; rows.slice(0, 15).forEach(function (r2, i) { var h = r2.map(impNorm), n = 0; d.cols.forEach(function (c) { if ([c[1]].concat(c[2]).map(impNorm).some(function (x) { return h.indexOf(x) >= 0; })) n++; }); if (n > best) { best = n; at = i; } });
  return best >= 2 ? at : 0;
}
function impParse() {
  if (!IMP.auto) IMP.text = document.getElementById('impT').value; var d = IMP_DEF[IMP.kind], rows = impSplit(IMP.text);
  if (IMP.auto && rows.length < 2) { IMP.rows = null; return; }
  if (rows.length < 2) { toast('머리글 줄과 자료를 한 줄 이상 붙여 주세요'); IMP.rows = null; render(); return; }
  var hi = impHead(rows, d); if (hi) rows = rows.slice(hi); if (rows.length < 2) { IMP.rows = null; if (IMP.auto) return; toast('머리글 줄 아래에 자료가 없습니다'); render(); return; }
  var head = rows[0].map(impNorm), map = {}, used = {}, auto = 0, cut = 0, noLn = {};
  d.cols.forEach(function (c) { var names = [c[1]].concat(c[2]).map(impNorm), k = head.findIndex(function (h2, j) { return !used[j] && names.indexOf(h2) >= 0; }); if (k < 0) k = head.findIndex(function (h2, j) { return !used[j] && h2.length >= 2 && !/주민|외국인등록|계좌|여권/.test(h2) && names.some(function (n) { return h2.indexOf(n) >= 0 || n.indexOf(h2) >= 0; }); }); if (k >= 0) { map[c[0]] = k; used[k] = 1; } });
  // 직원 명부에 사번이 없고 순번(NO)만 있으면 P01, P02…로 (이미 있는 사번은 피함)
  var seq = -1, mk = IMP.kind === 'staff' && map.no == null; if (mk) seq = head.findIndex(function (x) { return /^(no|nо|순번|연번|번호)$/.test(x); });
  var dropped = 0, out = [], run = 0;
  rows.slice(1).forEach(function (r2, n) {
    var o = {}, err = [];
    r2 = r2.map(function (x) { x = String(x).trim(); if (PI_RE.test(x) || (ACCT_RE.test(x) && !/^(19|20)\d{2}-\d{1,2}-\d{1,2}( |$)/.test(x) && !/^0\d{1,2}-\d{3,4}-\d{4}$/.test(x) && !/^\d{3}-\d{2}-\d{5}$/.test(x))) { dropped++; return ''; } return x; });
    d.cols.forEach(function (c) { o[c[0]] = map[c[0]] != null ? r2[map[c[0]]] || '' : ''; });
    if (IMP.kind === 'staff') {
      var nm9 = String(o.name || '').replace(/\s/g, ''); if ((hi || mk) && (!nm9 || /^(합?계|소계|총계|총원|인원|이하여백)$/.test(nm9))) { cut++; return; }
      if (mk) { run++; var same9 = L('staff').find(function (s) { return s.name === o.name && (!o.hire || !s.hire || s.hire === impDate(o.hire)); }), sq = seq >= 0 && /^\d{1,4}$/.test(r2[seq] || '') ? +r2[seq] : run; o.no = same9 && same9.no ? same9.no : 'P' + p2(sq); if (!same9) while (L('staff').some(function (s) { return s.no === o.no && s.name !== o.name; })) o.no = 'P' + p2(++sq + 100); auto++; }
      if (o.ln && !L('_line').some(function (l) { return l.name === o.ln || l.id === o.ln; })) { noLn[o.ln] = 1; o.ln = ''; }
    }
    var st = impCheck(IMP.kind, o, err);
    out.push({ n: n + 2 + hi, o: o, err: err, st: err.length ? 'err' : st });
  });
  var keys = {}; out.forEach(function (x) { var k = d.key && x.o[d.key]; if (!k) return; if (keys[k]) { x.err.push('표 안에 같은 ' + d.cols[0][1] + ' 중복'); x.st = 'err'; } keys[k] = 1; });
  IMP.rows = { list: out, miss: d.cols.filter(function (c) { return map[c[0]] == null; }).map(function (c) { return c[1]; }), dropped: dropped, hi: hi, auto: auto, cut: cut, noLn: Object.keys(noLn) };
  if (!IMP.auto) render();
}
function impCheck(kind, o, err) {
  var ex = null;
  if (kind === 'staff') {
    if (!o.no) err.push('사번 없음'); if (!o.name) err.push('이름 없음');
    if (o.ln && !L('_line').some(function (l) { return l.name === o.ln || l.id === o.ln; })) err.push('작업반 「' + o.ln + '」 없음 (기본 설정에서 먼저 만들기)');
    ['hire', 'contractEnd', 'stayExp', 'permitExp', 'entry'].forEach(function (k) { if (o[k] && impDate(o[k]) === 'X') err.push(k + ' 날짜 모양'); });
    if (o.wage && isNaN(+o.wage.replace(/,/g, ''))) err.push('시급월급 숫자 아님');
    if (o.nat && !o.stayExp) err.push('외국인은 체류만료 필요');
    ex = L('staff').find(function (s) { return s.no === o.no; });
  } else if (kind === 'item') {
    if (!o.code) err.push('품목코드 없음'); if (!o.name) err.push('품명 없음');
    if (o.kind && S.cfg.itemKinds.indexOf(o.kind) < 0) err.push('종류는 ' + S.cfg.itemKinds.join('·') + ' 중 하나');
    ['price', 'safe'].forEach(function (k) { if (o[k] && isNaN(+o[k].replace(/,/g, ''))) err.push(k === 'price' ? '단가 숫자 아님' : '안전재고 숫자 아님'); });
    ex = L('item').find(function (i) { return i.code === String(o.code).toUpperCase(); });
  } else if (kind === 'cust') {
    if (!o.name) err.push('거래처명 없음'); if (o.kind && ['매출', '매입', '외주'].indexOf(o.kind) < 0) err.push('구분은 매출·매입·외주');
    ex = L('cust').find(function (c) { return (o.code && c.code === o.code) || c.name === o.name; });
    if (ex && !ex.bizno && !ex.tel && !ex.person && !ex.addr && (o.bizno || o.tel || o.person || o.addr) && !err.length) return 'over';   // 품목·수주를 먼저 넣어 이름만 생긴 거래처는 빈 칸을 채움
  } else if (kind === 'base') {
    var it = L('item').find(function (i) { return i.code === String(o.code).toUpperCase(); });
    if (!it) err.push('품목코드 「' + o.code + '」 없음 (품목 먼저)'); if (isNaN(+String(o.qty).replace(/,/g, '')) || o.qty === '') err.push('수량 숫자 아님');
    if (it && it.cert && !o.lot) err.push('원자재는 소재 로트 필요');
    if (o.date && impDate(o.date) === 'X') err.push('기준일 날짜 모양');
    return 'new';
  } else if (kind === 'wo') {
    if (!o.no || !o.code || !o.name) err.push('번호·품번·품명 필요'); if (!(+o.qty > 0)) err.push('수량'); if (!o.due || impDate(o.due) === 'X') err.push('납기 날짜');
    if (o.kind && !S.cfg.stepTpl[o.kind]) err.push('종류는 ' + Object.keys(S.cfg.stepTpl).join('·') + ' 중 하나');
    ex = L('wo').find(function (w) { return w.no === o.no; });
  }
  return ex ? (IMP.mode === 'over' ? 'over' : 'same') : 'new';
}
function impPreview() {
  var R2 = IMP.rows, d = IMP_DEF[IMP.kind], cnt = { new: 0, over: 0, same: 0, err: 0 }; R2.list.forEach(function (x) { cnt[x.st]++; });
  var h = '<div class="card"><h3>④ 미리보기 — ' + R2.list.length + '줄<span class="r"><span class="tag ok">새로 ' + cnt.new + '</span> <span class="tag info">덮어쓰기 ' + cnt.over + '</span> <span class="tag">건너뜀 ' + cnt.same + '</span> <span class="tag bad">오류 ' + cnt.err + '</span></span></h3>';
  if (R2.miss.length) h += '<div class="note w">못 찾은 칸: ' + R2.miss.join(', ') + ' (비워서 넣습니다)</div>';
  if (R2.hi) h += '<div class="note">위 ' + R2.hi + '줄은 제목으로 보고 건너뛰었습니다.' + (R2.cut ? ' 합계·빈 줄 ' + R2.cut + '줄도 뺐습니다.' : '') + '</div>';
  if (R2.auto) h += '<div class="note w">사번 칸이 없어 순번으로 사번(P01, P02…)을 만들었습니다. 이름·입사일이 같은 직원은 쓰던 사번을 그대로 씁니다.</div>';
  if (R2.noLn && R2.noLn.length) h += '<div class="note w">없는 작업반 「' + esc(R2.noLn.join('」, 「')) + '」은 비워서 넣습니다. 작업반을 먼저 만들고 다시 미리보기를 누르면 이어집니다.</div>';
  if (R2.dropped) h += '<div class="note w">주민등록번호·계좌번호 모양 ' + R2.dropped + '칸은 넣지 않고 버렸습니다. 개인정보 금고에서 따로 넣으세요.</div>';
  h += '<div class="tw" style="max-height:420px;overflow:auto"><table class="t"><thead><tr><th>줄</th><th>결과</th>' + d.cols.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>' + R2.list.slice(0, 600).map(function (x) { return '<tr><td class="sub">' + x.n + '</td><td>' + { new: '<span class="tag ok">새로</span>', over: '<span class="tag info">덮어씀</span>', same: '<span class="tag">건너뜀</span>', err: '<span class="tag bad">' + esc(x.err.join(', ')) + '</span>' }[x.st] + '</td>' + d.cols.map(function (c) { return '<td>' + esc(x.o[c[0]]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  h += '<div class="row" style="margin-top:12px"><button class="btn pri" ' + (cnt.new + cnt.over ? '' : 'disabled') + ' onclick="impApply()">' + ic('check') + '⑤ ' + (cnt.new + cnt.over) + '줄 넣기</button><span class="sub">오류 줄은 빼고 넣습니다. 넣기 전 지금 자료를 이 기기에 백업합니다.</span></div></div>';
  return h;
}
function impBackups() { var a = []; GJS.keys().forEach(function (k) { if (k.indexOf(APP.key + '-bk-') === 0) { try { var m = JSON.parse(GJS.get(k + '-m')); if (m) a.push({ key: k, at: m.at, what: m.what }); } catch (e) { } } }); return a.sort(function (x, y) { return x.at < y.at ? 1 : -1; }); }
function impBackup(what) {
  var bk = impBackups(); bk.slice(2).forEach(function (b) { GJS.del(b.key); GJS.del(b.key + '-m'); });
  var k = APP.key + '-bk-' + Date.now();
  try { GJS.set(k, JSON.stringify(S)); GJS.set(k + '-m', JSON.stringify({ at: nowIso(), what: what })); return true; } catch (e) { return !IMP.auto && confirm('저장 공간이 모자라 백업을 못 했습니다. 백업 없이 넣을까요?'); }
}
function impUndo(k) { if (!confirm('이 백업 때로 모든 자료를 되돌릴까요? 그 뒤에 넣은 것은 사라집니다.')) return; var s = GJS.get(k); if (!s) return; S = JSON.parse(s); save(); chg('import', k, '백업으로 되돌림'); save(); toast('되돌렸습니다'); render(); }
function impNum(v) { return +String(v || '').replace(/,/g, '') || 0; }
function impApply() {
  var kind = IMP.kind, d = IMP_DEF[kind], list = IMP.rows.list.filter(function (x) { return x.st === 'new' || x.st === 'over'; });
  if (!impBackup(d.name + ' ' + list.length + '줄 넣기 전')) return false;
  var lnOf = function (n) { var l = L('_line').find(function (x) { return x.name === n || x.id === n; }); return l ? l.id : ''; };
  var custOf = function (n, kd) { if (!n) return ''; var c = L('cust').find(function (x) { return x.name === n || x.code === n; }); if (!c) { c = put('cust', { id: uid('c'), code: '', name: n, kind: kd }); } return c.id; };
  list.forEach(function (x) {
    var o = x.o;
    if (kind === 'staff') {
      var s = L('staff').find(function (y) { return y.no === o.no; }) || { id: uid('s'), status: 'on', zone: '일반구역' }, isNew = !s.no;
      s.no = o.no; s.name = o.name; s.ln = lnOf(o.ln); s.pos = o.pos; s.hire = impDate(o.hire); s.payType = /월/.test(o.payType) ? 'month' : /일당|일급|일용/.test(o.payType) ? 'day' : 'hour'; s.wage = impNum(o.wage); s.phone = o.phone; s.contractEnd = impDate(o.contractEnd);
      if (o.nat || o.visa || o.stayExp) { s.foreign = true; s.nat = Object.keys(NATS).find(function (k) { return NATS[k] === o.nat || k === String(o.nat).toUpperCase(); }) || o.nat; s.visa = o.visa; s.stayExp = impDate(o.stayExp); s.permitExp = impDate(o.permitExp); s.entry = impDate(o.entry); s.lang = { VN: 'vi', NP: 'ne' }[s.nat] || 'en'; }
      put('staff', s);
      if (isNew && !SOLO && !userOfStaff(s.id)) put('_user', { id: 'u' + s.id.slice(1), name: s.name, role: 'wk', staff: s.id, lines: [], lang: s.foreign ? s.lang : 'ko', langSet: false, pin: hashPin('1234'), mustPin: true });
    } else if (kind === 'item') {
      var code = String(o.code).toUpperCase(), i = L('item').find(function (y) { return y.code === code; }) || { id: uid('it'), code: code };
      i.name = o.name; i.spec = o.spec; i.unit = o.unit || '개'; i.kind = o.kind || '소모품'; i.cat = o.cat || i.kind; i.price = impNum(o.price); i.safe = impNum(o.safe); i.vendor = custOf(o.vendor, '매입'); i.wh = o.wh || S.cfg.whs[0]; if (i.kind === '원자재') i.cert = true;
      put('item', i);
    } else if (kind === 'cust') {
      var c = L('cust').find(function (y) { return (o.code && y.code === o.code) || y.name === o.name; }) || { id: uid('c') };
      c.code = o.code || c.code || ''; c.name = o.name; c.kind = o.kind || c.kind || '매입'; c.bizno = o.bizno; c.tel = o.tel; c.person = o.person; c.addr = o.addr; put('cust', c);
    } else if (kind === 'base') {
      var it = L('item').find(function (y) { return y.code === String(o.code).toUpperCase(); });
      put('stockio', { id: uid('sio'), date: impDate(o.date) || today(), item: it.id, io: 'base', qty: impNum(o.qty), price: it.price, lot: o.lot, cert: o.cert, ref: '기초재고 (처음 자료 넣기)' });
    } else if (kind === 'wo') {
      var w = L('wo').find(function (y) { return y.no === o.no; }) || { id: uid('wo'), status: 'run' }, tp = S.cfg.stepTpl[o.kind] || S.cfg.stepTpl[Object.keys(S.cfg.stepTpl)[0]], q = impNum(o.qty);
      w.no = o.no; w.code = o.code; w.name = o.name; w.cust = custOf(o.cust, '매출'); w.kind = o.kind || Object.keys(S.cfg.stepTpl)[0]; w.qty = q; w.unit = '개'; w.start = impDate(o.start) || today(); w.due = impDate(o.due); w.sec = o.sec || '일반'; w.mat = o.mat;
      if (!w.steps) w.steps = tp.map(function (s2, j) { return { id: 'st' + (j + 1), name: s2[0], ln: s2[1], plan: s2[2], done: false, doneAt: '' }; });
      w.lot = w.lot || 'LT' + w.start.replace(/-/g, '').slice(2) + '-' + (L('wo').length + 1); w.ln = (woCur(w) || {}).ln || '';
      var it2 = L('item').find(function (y) { return y.code === w.code; }) || put('item', { id: uid('it'), code: w.code, name: w.name, spec: w.mat, unit: '개', kind: '제품', cat: '제품', price: 0, safe: 0, wh: '완제품 창고', sec: w.sec }); w.item = it2.id;
      put('wo', w);
    }
  });
  chg(d.coll, 'import', d.name + ' ' + list.length + '줄 넣음 (' + (IMP.auto || '처음 자료 넣기') + ')'); save();
  if (IMP.auto) return list.length;
  IMP.rows = null; IMP.text = ''; toast(d.name + ' ' + list.length + '줄 넣었습니다'); render();
}
