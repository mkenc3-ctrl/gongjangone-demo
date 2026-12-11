// 팩토리ONE © 2026 이상호 — 거래명세서·세금계산서 처리함
// 기존 자료(스캔·사진·PDF)에서 「구매·세금계산서」로 분류된 것을 모아, 읽어 낸 항목(거래처·날짜·금액·품목)을 확인하고
// 발주서와 대조 → 입고 처리 → 정리(지급·회계 넘김)까지 한곳에서. 상태: 미처리 → 대조 완료 → 입고 처리 → 정리 끝
'use strict';
var ST = { f: 'open', m: '' };
var ST_STATE = { new: ['미처리', 'warn'], chk: ['대조 완료', 'info'], in: ['입고 처리', 'info'], done: ['정리 끝', 'ok'], skip: ['처리 안 함', ''] };
function stIsDoc(x) { return !x.del && (x.cat === 'buy' || (x.f && x.f.kind) || /거래명세|세금계산서|영수증/.test(x.doc || '')); }
function stF(x) { if (!x.f && x.text) { x.f = drFields(x.text); clearTimeout(ST.sv); ST.sv = setTimeout(save, 400); } return x.f || { warn: [] }; }   // 읽은 항목은 한 번에 모아 저장 (몇백 건이어도 한 번)
function stWon(n) { return n ? num(n) : ''; }
V.stmt = function (arg) {
  if (arg && arg.indexOf('v/') === 0) return stView(arg.slice(2));
  var all = L('arch').filter(stIsDoc), mon = ST.m;
  var list = all.filter(function (x) { var s = x.st || 'new'; return (ST.f === 'all' || (ST.f === 'open' ? ['new', 'chk', 'in'].indexOf(s) >= 0 : s === ST.f)) && (!mon || (stF(x).date || x.date || '').slice(0, 7) === mon); })
    .sort(function (a, b) { return ((stF(b).date || b.date) > (stF(a).date || a.date)) ? 1 : -1; });
  var cnt = function (k) { return all.filter(function (x) { return (x.st || 'new') === k; }).length; };
  var mons = Array.from(new Set(all.map(function (x) { return (stF(x).date || x.date || '').slice(0, 7); }).filter(Boolean))).sort().reverse();
  var h = '<div class="card" style="padding:12px 14px"><div class="row" style="justify-content:space-between"><div><b>거래명세서·세금계산서 처리함</b> <span class="sub">스캔·사진을 올리면 글자를 읽어 거래처·날짜·금액·품목을 채웁니다. 확인 → 발주서와 대조 → 입고 처리 → 정리 끝.</span></div>' +
    '<div class="row"><label class="btn pri" style="cursor:pointer">' + ic('plus') + '명세서 찍기·올리기<input type="file" multiple hidden accept="image/*,.pdf" onchange="AR.force=\'buy\';arPick(this.files)"></label>' +
    '<button class="btn" onclick="stAutoLink()">' + ic('cart') + '발주서 자동 연결</button><button class="btn" onclick="stCsv()">' + ic('down') + '월 정리표(CSV)</button></div></div></div>';
  h += '<div class="tabs">' + [['open', '처리할 것 ' + (cnt('new') + cnt('chk') + cnt('in'))], ['new', '미처리 ' + cnt('new')], ['chk', '대조 완료 ' + cnt('chk')], ['in', '입고 처리 ' + cnt('in')], ['done', '정리 끝 ' + cnt('done')], ['all', '전체 ' + all.length]].map(function (t2) { return '<a class="' + (ST.f === t2[0] ? 'on' : '') + '" onclick="ST.f=\'' + t2[0] + '\';render()">' + t2[1] + '</a>'; }).join('') + '</div>';
  h += '<div class="row" style="margin-bottom:10px"><select onchange="ST.m=this.value;render()" style="max-width:150px">' + sel(mons.map(function (m) { return [m, m.replace('-', '년 ') + '월']; }), mon, '모든 달') + '</select>' +
    (all.some(function (x) { return !x.text && (x.kind === 'img' || x.kind === 'pdf'); }) ? '<button class="btn sm" onclick="arOcrQueue(L(\'arch\').filter(function(x){return stIsDoc(x)&&!x.text&&(x.kind===\'img\'||x.kind===\'pdf\')}).map(function(x){return x.id}))">' + ic('search') + '안 읽은 명세서 글자 읽기</button>' : '') + '<span class="sub" id="arOcrSt"></span></div>';
  if (!list.length) return { title: '거래명세서 처리', html: h + empty(all.length ? '이 조건의 명세서가 없습니다' : '아직 없습니다. 「명세서 찍기·올리기」로 거래명세서·세금계산서를 올려 보세요. 기존 자료 올리기에서 올린 것도 여기 모입니다.') };
  var sum = { s: 0, t: 0, a: 0 };
  h += '<div class="tw"><table class="t"><thead><tr><th>일자</th><th>거래처</th><th>종류</th><th class="n">공급가액</th><th class="n">세액</th><th class="n">합계</th><th>발주서</th><th>상태</th><th>확인</th></tr></thead><tbody>' +
    list.map(function (x) {
      var f = stF(x), s = ST_STATE[x.st || 'new'], po = x.po && byId('po', x.po);
      sum.s += +f.supply || 0; sum.t += +f.tax || 0; sum.a += +f.total || 0;
      return '<tr style="cursor:pointer" onclick="go(\'stmt/v/' + x.id + '\')"><td>' + esc(f.date || x.date || '') + '</td><td><b>' + esc(f.vname || (f.vendor ? custOf(f.vendor).name : '') || '?') + '</b></td><td class="sub">' + esc(f.kind || x.doc || '') + '</td>' +
        '<td class="n">' + stWon(f.supply) + '</td><td class="n">' + stWon(f.tax) + '</td><td class="n"><b>' + stWon(f.total) + '</b></td><td class="sub">' + (po ? esc(po.no) : '') + '</td>' +
        '<td><span class="tag ' + s[1] + '">' + s[0] + '</span>' + (stDup(x) && (x.st || 'new') !== 'skip' ? ' <span class="tag bad">중복?</span>' : '') + '</td><td>' + (!x.text ? '<span class="tag warn">글자 안 읽음</span>' : (f.warn || []).length && !x.fOk ? '<span class="tag warn" title="' + esc(f.warn.join(' / ')) + '">확인 ' + f.warn.length + '</span>' : '') + '</td></tr>';
    }).join('') + '<tr style="font-weight:700;background:#F6F7F8"><td colspan="3">합계 ' + list.length + '건</td><td class="n">' + stWon(sum.s) + '</td><td class="n">' + stWon(sum.t) + '</td><td class="n">' + stWon(sum.a) + '</td><td colspan="3"></td></tr></tbody></table></div>';
  return { title: '거래명세서 처리', html: h };
};
function stView(id) {
  var x = byId('arch', id); if (!x) return { title: '거래명세서', html: empty('없는 자료입니다') };
  var f = stF(x), vs = L('cust').filter(function (c) { return c.kind === '매입' || c.kind === '외주' || c.id === f.vendor; }), s = x.st || 'new';
  var h = '<div class="g2"><div class="card"><h3>' + ic('doc') + esc(x.title) + ' <span class="tag ' + ST_STATE[s][1] + '">' + ST_STATE[s][0] + '</span></h3>' +
    '<div class="sub" style="margin-bottom:8px">' + (x.text ? '읽은 항목입니다. 원본과 맞는지 보고 고친 뒤 저장하세요.' + (x.ocrConf ? ' (글자 인식 신뢰도 ' + Math.round(x.ocrConf) + '%)' : '') : '아직 글자를 읽지 않았습니다.') + '</div>' +
    (stDup(x) ? '<div class="note" style="margin-bottom:8px;border-color:#B42318"><b>같은 명세서로 보이는 자료가 이미 있습니다:</b> <a style="cursor:pointer" onclick="go(\'stmt/v/' + stDup(x).id + '\')">' + esc(stDup(x).title) + '</a> (' + ST_STATE[stDup(x).st || 'new'][0] + ') — 두 번 처리하지 않게 하나는 「처리 안 함」으로</div>' : '') +
    ((f.warn || []).length && !x.fOk ? '<div class="note" style="margin-bottom:8px">' + f.warn.map(esc).join('<br>') + '</div>' : '') +
    '<div class="fl">' + fld('종류', '<select id="stK">' + sel(['거래명세서', '세금계산서', '영수증', '청구서', '견적서'], f.kind || '거래명세서') + '</select>') +
    fld('일자', inp('stD', f.date || x.date, { type: 'date' })) +
    fld('거래처', '<select id="stV">' + sel(vs.map(function (c) { return [c.id, c.name]; }), f.vendor, f.vname ? '목록에 없음: ' + f.vname : '고르기') + '</select>', { cls: 'wf' }) +
    fld('사업자번호', inp('stB', f.bizno || '', { ph: '000-00-00000' })) +
    fld('공급가액', inp('stS', stWon(f.supply), { im: 'numeric' })) + fld('세액', inp('stT', stWon(f.tax), { im: 'numeric' })) + fld('합계', inp('stA', stWon(f.total), { im: 'numeric' })) +
    fld('메모', inp('stM', x.stMemo || '', { ph: '예) 단가 확인 요청, 반품 2개' }), { cls: 'wf' }) + '</div>' +
    ((f.items || []).length ? '<div class="tw" style="margin-top:8px"><table class="t"><thead><tr><th>읽은 품목</th><th class="n">수량</th><th class="n">단가</th><th class="n">금액</th></tr></thead><tbody>' + f.items.map(function (it) { return '<tr><td>' + esc(it.name) + (it.code ? ' <span class="tag">' + esc(it.code) + '</span>' : ' <span class="sub">(품목 목록에 없음)</span>') + '</td><td class="n">' + num(it.qty) + '</td><td class="n">' + stWon(it.price) + (it.was ? '<div class="sub" style="color:#B42318">전 ' + stWon(it.was) + '</div>' : '') + '</td><td class="n">' + stWon(it.amt) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
    '<div class="row" style="margin-top:12px"><button class="btn pri" onclick="stSave(\'' + id + '\')">' + ic('check') + '확인·저장</button>' +
    (x.text ? '<button class="btn" onclick="stReread(\'' + id + '\')">' + ic('search') + '항목 다시 뽑기</button>' : '<button class="btn" onclick="arOcrQueue([\'' + id + '\'])">' + ic('search') + '글자 읽기</button>') +
    '<button class="btn" onclick="go(\'archive/v/' + id + '\')">' + ic('eye') + '원본 보기</button></div></div>';
  // 오른쪽: 발주서 대조·처리
  var ms = drPoMatch({ vendor: val('stV') || f.vendor, supply: f.supply, items: f.items }), po = x.po && byId('po', x.po);
  h += '<div><div class="card"><h3>' + ic('cart') + '발주서 대조</h3>' + (po ? '<div>연결됨: <a style="cursor:pointer" onclick="go(\'buy/po/' + po.id + '\')"><b>' + esc(po.no) + '</b></a> ' + poTag(po) + ' · 발주 금액 ' + stWon((po.lines || []).reduce(function (a, l) { return a + l.qty * (l.price || 0); }, 0)) + '원' +
    (f.supply ? ' · 차이 ' + stWon(f.supply - (po.lines || []).reduce(function (a, l) { return a + l.qty * (l.price || 0); }, 0)) + '원' : '') + '</div><div class="row" style="margin-top:8px">' +
    (po.status === 'sent' || po.status === 'part' ? '<button class="btn pri" onclick="stIn(\'' + id + '\')">' + ic('box') + '입고 처리</button>' : '') + '<button class="btn" onclick="stLink(\'' + id + '\',\'\')">연결 끊기</button></div>' :
      (ms.length ? ms.map(function (m) { return '<div class="li"><div><b>' + esc(m.p.no) + '</b> ' + poTag(m.p) + '<div class="sub">' + esc(custOf(m.p.vendor).name || '') + ' · ' + m.p.date + ' · ' + stWon(m.amt) + '원</div></div><button class="btn sm" onclick="stLink(\'' + id + '\',\'' + m.p.id + '\')">이 발주서와 연결</button></div>'; }).join('') : '<div class="sub">같은 거래처의 발주서가 없습니다. 발주 없이 산 것(소모품·수리비 등)이면 바로 「정리 끝」으로 두세요.</div>')) + '</div>' +
    '<div class="card"><h3>' + ic('check') + '처리 상태</h3><div class="row">' + ['new', 'chk', 'in', 'done', 'skip'].map(function (k) { return '<button class="btn sm' + (s === k ? ' pri' : '') + '" onclick="stState(\'' + id + '\',\'' + k + '\')">' + ST_STATE[k][0] + '</button>'; }).join('') + '</div>' +
    '<div class="sub" style="margin-top:6px">정리 끝 = 지급·회계 넘김까지 마친 것. 월 정리표(CSV)로 세무사·경리에게 넘길 수 있습니다.</div></div></div></div>';
  return { title: '거래명세서', html: h, back: 'stmt' };
}
function stNum(id) { return +(val(id) || '').replace(/[^\d]/g, '') || 0; }
function stSave(id) {
  var x = byId('arch', id), f = stF(x), v = val('stV'), rd = f.vname, oc = x.cat;
  if (v && rd && drNameKey(rd) !== drNameKey(custOf(v).name) && drNameKey(rd).length >= 2) { var c1 = byId('cust', v); c1.alias = Array.from(new Set((c1.alias || []).concat([rd]))).slice(-8); put('cust', c1); }   // 읽힌 이름을 별칭으로 기억
  f.kind = val('stK'); f.date = val('stD'); f.vendor = v; if (v) f.vname = custOf(v).name; f.bizno = val('stB').trim();
  f.supply = stNum('stS'); f.tax = stNum('stT'); f.total = stNum('stA') || f.supply + f.tax;
  if (v && f.bizno) { var c = byId('cust', v); if (c && !c.bizno) { c.bizno = f.bizno; put('cust', c); } }   // 다음부터 사업자번호로 바로 알아봄
  x.f = f; x.fOk = true; x.stMemo = val('stM').trim(); x.cat = 'buy'; if (f.date) x.date = f.date; x.fixed = true;
  if ((x.st || 'new') === 'new') x.st = 'chk';
  put('arch', x); if (oc !== 'buy' && typeof aaLearn === 'function') aaLearn(x, 'buy'); chg('arch', id, '거래명세서 확인', (f.vname || '') + ' ' + stWon(f.total) + '원'); toast('저장했습니다'); render();
}
function stReread(id) { var x = byId('arch', id); x.f = drFields(x.text); x.fOk = false; put('arch', x); render(); }
function stLink(id, poId) { var x = byId('arch', id); x.po = poId || undefined; if (poId && (x.st || 'new') === 'new') x.st = 'chk'; put('arch', x); chg('arch', id, poId ? '발주서 연결 ' + byId('po', poId).no : '발주서 연결 끊음'); render(); }
function stIn(id) { var x = byId('arch', id); ST.after = id; poRecv(x.po); }
function stState(id, k) { var x = byId('arch', id); x.st = k; put('arch', x); chg('arch', id, '명세서 상태 ' + ST_STATE[k][0]); render(); }
function stCsv() {
  var rows = [['일자', '거래처', '사업자번호', '종류', '공급가액', '세액', '합계', '발주서', '상태', '메모']];
  L('arch').filter(stIsDoc).filter(function (x) { return !ST.m || (stF(x).date || x.date || '').slice(0, 7) === ST.m; }).forEach(function (x) { var f = stF(x), po = x.po && byId('po', x.po); rows.push([f.date || x.date, f.vname || '', f.bizno || '', f.kind || '', f.supply || 0, f.tax || 0, f.total || 0, po ? po.no : '', ST_STATE[x.st || 'new'][0], x.stMemo || '']); });
  csvDown('거래명세서_정리_' + (ST.m || today().slice(0, 7)) + '.csv', rows);
}

function stDup(x) {   // 같은 거래처·같은 합계·3일 안 → 같은 명세서를 두 번 올린 것일 수 있음
  var f = stF(x); if (!f.total || !(f.vendor || f.bizno)) return null;
  if (!f.date) return null;   // 날짜를 못 읽은 명세서는 비교하지 않음
  var dk = function (d) { return Math.floor(pd(d).getTime() / 864e5 / 4); };   // 4일 칸
  var m = lcFresh(); if (!m.__stTot) { var tt = {}, add = function (k, a) { (tt[k] || (tt[k] = [])).push(a); }; R('arch').forEach(function (a) { if (a.del || !a.f || !a.f.total || !a.f.date || (a.st || 'new') === 'skip') return; var q = '|' + dk(a.f.date); if (a.f.vendor) add(a.f.total + '|v' + a.f.vendor + q, a); if (a.f.bizno) add(a.f.total + '|b' + a.f.bizno + q, a); }); m.__stTot = tt; }   // 합계+거래처+날짜 찾기표
  var cand = [], b0 = dk(f.date);
  [b0 - 1, b0, b0 + 1].forEach(function (b) { if (f.vendor) cand = cand.concat(m.__stTot[f.total + '|v' + f.vendor + '|' + b] || []); if (f.bizno) cand = cand.concat(m.__stTot[f.total + '|b' + f.bizno + '|' + b] || []); });
  return cand.find(function (a) { if (a.id === x.id) return false; var g = a.f, d = f.date && g.date ? Math.abs(dayDiff(g.date, f.date)) : 99; return g.total === f.total && ((f.vendor && g.vendor === f.vendor) || (f.bizno && g.bizno === f.bizno)) && d <= 3; }) || null;
}
function stAutoLink() {   // 미처리 명세서 중 맞는 발주서가 뚜렷한 것만 자동 연결
  var n = 0, m = 0;
  L('arch').filter(function (x) { return stIsDoc(x) && (x.st || 'new') === 'new' && !x.po; }).forEach(function (x) {
    var f = stF(x), ms = drPoMatch(f); m++;
    if (f.vendor && ms[0] && ms[0].sc >= 6 && (!ms[1] || ms[0].sc - ms[1].sc >= 2)) { x.po = ms[0].p.id; x.st = 'chk'; put('arch', x); chg('arch', x.id, '발주서 자동 연결', ms[0].p.no); n++; }
  });
  toast(m ? '미처리 ' + m + '건 중 ' + n + '건을 발주서와 연결했습니다' + (m - n ? ' (나머지는 직접 골라 주세요)' : '') : '미처리 명세서가 없습니다'); render();
}
