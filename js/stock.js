// 팩토리ONE © 2026 이상호 — 자재·재고(500품목 기준) / 구매·발주 / 현장 자재 요청
// 원칙: 품목코드는 만든 뒤 못 바꿈 · 재고는 입출고 기록을 더해서 계산(직접 숫자 고치지 않음) · 실사는 「세기 → 조정 확정」 두 단계
// 원자재는 소재 로트(히트 번호)·밀시트 번호를 같이 기록 → 작업지시·완제품까지 추적
'use strict';
var SK = { q: '', kind: '', cat: '', low: false, page: 0 }, SK_MAP = null, SK_AT = 0;
function stockMap() {
  var at = DATA_VER + '|' + R('stockio').length;
  if (SK_MAP && SK_AT === at) return SK_MAP;
  var m = {}; L('stockio').forEach(function (x) { var q = +x.qty || 0; m[x.item] = (m[x.item] || 0) + (x.io === 'out' ? -q : q); });
  SK_MAP = m; SK_AT = at; return m;
}
function stockOf(id) { return stockMap()[id] || 0; }
function lotStock(id) { var m = {}; L('stockio').filter(function (x) { return x.item === id && x.lot; }).forEach(function (x) { var q = +x.qty || 0; m[x.lot] = (m[x.lot] || 0) + (x.io === 'out' ? -q : q); }); return m; }
function stockLow() { var m = stockMap(); return L('item').filter(function (i) { return i.kind !== '제품' && i.kind !== '측정구' && !i.off && i.safe > 0 && (m[i.id] || 0) < i.safe; }); }
function onOrder(id) { return L('po').filter(function (p) { return p.status === 'sent' || p.status === 'part'; }).reduce(function (a, p) { (p.lines || []).forEach(function (l) { if (l.item === id) a += Math.max(0, l.qty - (l.recv || 0)); }); return a; }, 0); }
function itemLabel(i) { return i ? i.code + ' ' + i.name + (i.spec ? ' ' + i.spec : '') : ''; }
function vendName(id) { var c = byId('cust', id); return c ? c.name : ''; }
function ioName(x) { return { base: '기초', in: '입고', out: '출고', adj: '조정' }[x.io] || x.io; }

V.stock = function (arg) {
  arg = arg || '';
  if (arg.indexOf('it/') === 0) return itemDetail(arg.slice(3));
  var tab = arg || 'list', canW = roleIn('adm fm');
  var tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'stock/' + (k === 'list' ? '' : k) + '\')">' + lb + '</a>'; };
  var calN = L('item').filter(function (i) { return i.kind === '측정구' && i.calDue && dayDiff(today(), i.calDue) <= (S.cfg.calWarn || 30); }).length;
  var h = '<div class="tabs">' + tb('list', '품목·재고 (' + L('item').length + ')') + tb('io', '입출고 기록') + tb('count', '재고 실사') + tb('cal', '측정구 교정' + (calN ? ' (' + calN + ')' : '')) + tb('lot', '로트 추적') + '</div>';
  if (tab === 'io') h += ioView(); else if (tab === 'count') h += countView(); else if (tab === 'cal') h += calView(); else if (tab === 'lot') h += lotView(); else h += itemList(canW);
  return { title: '자재·재고', html: h };
};
function itemList(canW) {
  var m = stockMap(), q = SK.q.toLowerCase();
  var all = L('item').filter(function (i) { return (!SK.kind || i.kind === SK.kind) && (!SK.cat || i.cat === SK.cat) && (!q || (i.code + ' ' + i.name + ' ' + (i.spec || '')).toLowerCase().indexOf(q) >= 0) && (!SK.low || (i.safe > 0 && (m[i.id] || 0) < i.safe)); }).sort(function (a, b) { return a.code < b.code ? -1 : 1; });
  var cats = Object.keys(L('item').filter(function (i) { return !SK.kind || i.kind === SK.kind; }).reduce(function (o, i) { o[i.cat] = 1; return o; }, {})).sort();
  var per = 50, pages = Math.max(1, Math.ceil(all.length / per)); if (SK.page >= pages) SK.page = 0;
  var list = all.slice(SK.page * per, SK.page * per + per), low = stockLow().length, money = L('item').reduce(function (a, i) { return a + Math.max(0, m[i.id] || 0) * (i.price || 0); }, 0);
  var h = '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr));margin-bottom:12px"><div class="card">' + kpi('등록 품목', num(L('item').length) + '<small>개</small>', S.cfg.itemKinds.map(function (k) { var n = L('item').filter(function (i) { return i.kind === k; }).length; return n ? k + ' ' + n : ''; }).filter(Boolean).join(' · ')) + '</div><div class="card" style="cursor:pointer" onclick="SK.low=true;SK.kind=\'\';SK.cat=\'\';render()">' + kpi('안전재고 미달', low + '<small>개</small>', '누르면 미달만 보기') + '</div><div class="card">' + kpi('재고 금액 (단가 기준)', num(Math.round(money / 10000)) + '<small>만원</small>', '측정구·제품 제외') + '</div><div class="card" style="cursor:pointer" onclick="go(\'buy/rec\')">' + kpi('발주 추천', low + '<small>개</small>', '구매·발주 →') + '</div></div>';
  h += '<div class="bar"><input type="search" placeholder="코드·이름·규격 (예: 엔드밀 6, AL7075)" value="' + esc(SK.q) + '" oninput="SK.q=this.value;SK.page=0" onkeydown="if(event.key===\'Enter\')render()" style="max-width:280px"><button class="btn" onclick="render()">' + ic('search') + '찾기</button>' +
    '<select style="width:auto" onchange="SK.kind=this.value;SK.cat=\'\';SK.page=0;render()">' + sel(S.cfg.itemKinds, SK.kind, '종류 전체') + '</select><select style="width:auto" onchange="SK.cat=this.value;SK.page=0;render()">' + sel(cats, SK.cat, '분류 전체') + '</select>' +
    '<label class="chk"><input type="checkbox" ' + (SK.low ? 'checked' : '') + ' onchange="SK.low=this.checked;SK.page=0;render()"> 미달만</label>' + (SK.q || SK.kind || SK.cat || SK.low ? '<button class="btn sm" onclick="SK={q:\'\',kind:\'\',cat:\'\',low:false,page:0};render()">조건 지우기</button>' : '') +
    '<span class="sp"></span>' + (canW ? '<button class="btn pri" onclick="itemEdit()">' + ic('plus') + '품목 추가</button><button class="btn" onclick="ioEdit()">' + ic('box') + '입고·출고</button>' : '') + '<button class="btn" onclick="itemCsv()">' + ic('down') + '재고표 CSV</button><button class="btn" onclick="geomsaOut()" title="원자재·표준부품·공구 목록을 검사ONE 「자재 품목 불러오기」에 넣는 파일로 받기">' + ic('down') + '검사ONE용 자재 품목</button></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>품목코드</th><th>품명</th><th>규격</th><th>종류·분류</th><th>보관</th><th class="n">현재고</th><th class="n">안전재고</th><th class="n">발주 중</th><th class="n">단가</th><th></th></tr></thead><tbody>' +
    (list.length ? list.map(function (i) { var c = m[i.id] || 0, lw = i.safe > 0 && c < i.safe; return '<tr style="cursor:pointer" onclick="go(\'stock/it/' + i.id + '\')"><td class="sub">' + esc(i.code) + '</td><td><b>' + esc(i.name) + '</b>' + (i.sec === '대외비' ? ' <span class="tag bad">대외비</span>' : '') + '</td><td>' + esc(i.spec || '') + '</td><td class="sub">' + esc(i.kind) + ' · ' + esc(i.cat) + '</td><td class="sub">' + esc(i.wh || '') + '</td><td class="n"><b>' + num(c) + '</b> <span class="sub">' + esc(i.unit) + '</span></td><td class="n">' + (i.safe ? num(i.safe) : '') + '</td><td class="n">' + (onOrder(i.id) || '') + '</td><td class="n">' + (i.price ? num(i.price) : '') + '</td><td>' + (lw ? '<span class="tag bad">미달</span>' : '') + (i.kind === '측정구' && i.calDue ? expTag(i.calDue) : '') + '</td></tr>'; }).join('') : '<tr><td colspan="10">' + empty('찾는 품목이 없습니다') + '</td></tr>') + '</tbody></table></div>' +
    '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn sm" ' + (SK.page ? '' : 'disabled') + ' onclick="SK.page--;render()">◀ 앞</button><span class="sub">' + (SK.page + 1) + ' / ' + pages + ' 쪽 · ' + num(all.length) + '개</span><button class="btn sm" ' + (SK.page < pages - 1 ? '' : 'disabled') + ' onclick="SK.page++;render()">뒤 ▶</button></div></div>';
  return h;
}
function itemDetail(id) {
  var i = byId('item', id); if (!i) return { title: '품목', html: empty('없는 품목'), back: 'stock' };
  var c = stockOf(id), lots = lotStock(id), io = L('stockio').filter(function (x) { return x.item === id; }).sort(function (a, b) { return a.date + a.at < b.date + b.at ? 1 : -1; }), canW = roleIn('adm fm');
  var row = function (k, v) { return '<tr><td class="sub" style="width:120px">' + k + '</td><td>' + v + '</td></tr>'; };
  var h = '<div class="g2"><div class="card"><h3>' + esc(i.name) + ' <span class="sub">' + esc(i.spec || '') + '</span>' + (canW ? '<span class="r"><button class="btn sm" onclick="itemEdit(\'' + id + '\')">' + ic('pen') + '고치기</button></span>' : '') + '</h3><table class="t"><tbody>' + row('품목코드', '<b>' + esc(i.code) + '</b> <span class="sub">(바꿀 수 없음)</span>') + row('종류·분류', esc(i.kind) + ' · ' + esc(i.cat)) + row('단위', esc(i.unit)) + row('단가', num(i.price) + '원') + row('안전재고', num(i.safe)) + row('주 거래처', esc(vendName(i.vendor))) + row('보관 위치', esc(i.wh || '')) + (i.kind === '측정구' ? row('교정 유효일', (i.calDue || '') + ' ' + expTag(i.calDue) + (i.calNo ? ' · 성적서 ' + esc(i.calNo) : '')) : '') + (i.cert ? row('밀시트', '입고 때 필수') : '') + (i.memo ? row('메모', esc(i.memo)) : '') + '</tbody></table></div>';
  h += '<div class="card"><h3>현재고</h3><div class="kp">' + num(c) + '<small>' + esc(i.unit) + '</small></div>' + (i.safe && c < i.safe ? '<span class="tag bad">안전재고 미달 · ' + num(i.safe - c) + ' 모자람</span>' : '') + (onOrder(id) ? ' <span class="tag info">발주 중 ' + onOrder(id) + '</span>' : '') +
    (Object.keys(lots).length ? '<h3 style="margin-top:14px">로트별</h3><table class="t"><tbody>' + Object.keys(lots).filter(function (k) { return lots[k] > 0; }).map(function (k) { var cert = (L('stockio').find(function (x) { return x.item === id && x.lot === k && x.cert; }) || {}).cert; return '<tr><td>' + esc(k) + '<div class="sub">' + esc(cert || '') + '</div></td><td class="n">' + num(lots[k]) + '</td><td><a style="cursor:pointer" onclick="LT_Q=\'' + esc(k) + '\';go(\'stock/lot\')">추적 →</a></td></tr>'; }).join('') + '</tbody></table>' : '') +
    (canW ? '<div class="row" style="margin-top:12px"><button class="btn pri" onclick="ioEdit(\'' + id + '\',\'in\')">입고</button><button class="btn" onclick="ioEdit(\'' + id + '\',\'out\')">출고</button>' + (i.kind === '측정구' ? '<button class="btn" onclick="calDone(\'' + id + '\')">교정 완료 기록</button>' : '') + '</div>' : '') + '</div></div>';
  h += '<div class="card" style="margin-top:14px"><h3>입출고 기록 ' + io.length + '건</h3><div class="tw"><table class="t"><thead><tr><th>날짜</th><th>구분</th><th class="n">수량</th><th>로트·밀시트</th><th>내용</th><th>' + LW() + '·거래처</th><th>기록</th></tr></thead><tbody>' + io.slice(0, 100).map(function (x) { return '<tr><td>' + x.date + '</td><td><span class="tag ' + (x.io === 'out' ? 'warn' : x.io === 'adj' ? 'info' : 'ok') + '">' + ioName(x) + '</span></td><td class="n">' + (x.io === 'out' ? '-' : '') + num(x.qty) + '</td><td class="sub">' + esc(x.lot || '') + (x.cert ? '<br>' + esc(x.cert) : '') + '</td><td>' + esc(x.ref || '') + '</td><td class="sub">' + esc(x.ln ? lineName(x.ln) : vendName(x.vendor)) + '</td><td class="sub">' + esc(userName(x.by)) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  return { title: '품목 · ' + esc(i.code), html: h, back: 'stock' };
}
function itemNextCode(kind) { var pre = { 원자재: 'RM', 표준부품: 'ST', 공구: 'TL', 측정구: 'MS', 소모품: 'CS', 포장재: 'PK', 제품: 'FG' }[kind] || 'IT', n = L('item').filter(function (i) { return i.code.indexOf(pre + '-') === 0; }).length, c; do { n++; c = pre + '-' + String(n).padStart(4, '0'); } while (L('item').some(function (i) { return i.code === c; })); return c; }
function itemEdit(id) {
  var i = id ? byId('item', id) : { kind: '소모품', unit: '개', safe: 0, price: 0, wh: S.cfg.whs[0] };
  var vs = L('cust').filter(function (c) { return c.kind !== '매출'; });
  modal('<h2>' + (id ? '품목 고치기' : '품목 추가') + '</h2><div class="fl">' +
    fld('종류', '<select id="itK" ' + (id ? '' : 'onchange="document.getElementById(\'itC\').value=itemNextCode(this.value)"') + '>' + sel(S.cfg.itemKinds, i.kind) + '</select>') +
    fld('품목코드', inp('itC', id ? i.code : itemNextCode(i.kind), { attr: id ? ' readonly' : '' }), { req: 1, hint: id ? '품목코드는 바꿀 수 없습니다 (기록이 끊어짐). 잘못 만들었으면 「사용 안 함」 뒤 새로 만드세요.' : '만든 뒤에는 바꿀 수 없습니다. 이카운트 등 쓰던 코드가 있으면 그대로 넣으세요.' }) +
    fld('품명', inp('itN', i.name), { req: 1 }) + fld('규격', inp('itS', i.spec, { ph: '예) Ø6, t20×300×300, M8×20' })) + fld('분류', '<input id="itCat" list="itCatL" value="' + esc(i.cat || '') + '"><datalist id="itCatL">' + Object.keys(L('item').reduce(function (o, x) { o[x.cat] = 1; return o; }, {})).map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>') +
    fld('단위', inp('itU', i.unit, { ph: '개·장·본·통' })) + fld('단가(원)', inp('itP', i.price, { im: 'numeric' })) + fld('안전재고', inp('itSf', i.safe, { im: 'numeric' }), { hint: '이보다 적으면 발주 추천에 나옴' }) +
    fld('주 거래처', '<select id="itV">' + sel(vs.map(function (v) { return [v.id, v.name]; }), i.vendor, '없음') + '</select>') + fld('보관 위치', '<select id="itW">' + sel(S.cfg.whs, i.wh) + '</select>') +
    fld('교정 유효일 (측정구)', inp('itCal', i.calDue, { type: 'date' })) + fld('밀시트 필수', '<label class="chk"><input type="checkbox" id="itCert" ' + (i.cert ? 'checked' : '') + '> 입고 때 소재 로트·밀시트 번호 받기</label>') +
    fld('사용', '<select id="itOff">' + sel([['', '사용'], ['1', '사용 안 함 (목록에서 숨김)']], i.off ? '1' : '') + '</select>') + fld('메모', inp('itM', i.memo), { cls: 'wf' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="itemSave(\'' + (id || '') + '\')">저장</button></div>');
}
function itemSave(id) {
  var i = id ? byId('item', id) : { id: uid('it') }, code = val('itC').toUpperCase();
  if (!code || !val('itN')) { toast('품목코드와 품명을 넣어 주세요'); return; }
  if (!id && L('item').some(function (x) { return x.code === code; })) { toast('같은 품목코드가 있습니다'); return; }
  if (!id) i.code = code;
  i.kind = val('itK'); i.name = val('itN'); i.spec = val('itS'); i.cat = val('itCat') || i.kind; i.unit = val('itU') || '개'; i.price = nval('itP') || 0; i.safe = nval('itSf') || 0; i.vendor = val('itV'); i.wh = val('itW'); i.calDue = val('itCal'); i.cert = document.getElementById('itCert').checked; i.off = !!val('itOff'); i.memo = val('itM');
  if (id) chg('item', id, '품목 고침'); put('item', i); closeModal(); toast('저장했습니다'); go('stock/it/' + i.id);
}
function itemPick(id, cur, filter) {
  var its = L('item').filter(function (i) { return !i.off && (!filter || filter(i)); });
  return '<input id="' + id + '" list="' + id + 'L" value="' + esc(cur ? itemLabel(byId('item', cur)) : '') + '" placeholder="코드나 이름 몇 글자" autocomplete="off"><datalist id="' + id + 'L">' + its.map(function (i) { return '<option value="' + esc(itemLabel(i)) + '">'; }).join('') + '</datalist>';
}
function itemFromPick(id) { var v = val(id); if (!v) return null; var code = v.split(' ')[0]; return L('item').find(function (i) { return i.code === code; }) || null; }
function ioEdit(itemId, io) {
  var vs = L('cust').filter(function (c) { return c.kind !== '매출'; });
  modal('<h2>입고·출고 기록</h2><div class="fl">' + fld('품목', itemPick('ioI', itemId), { req: 1, cls: 'wf' }) + fld('구분', '<select id="ioK">' + sel([['in', '입고'], ['out', '출고']], io || 'in') + '</select>') + fld('날짜', inp('ioD', today(), { type: 'date' })) + fld('수량', inp('ioQ', '', { im: 'decimal' }), { req: 1 }) +
    fld('소재 로트·히트 번호', inp('ioL', '', { ph: '원자재는 필수' })) + fld('밀시트 번호', inp('ioC', '', { ph: '예) MS-1234' })) +
    fld('거래처 (입고)', '<select id="ioV">' + sel(vs.map(function (v) { return [v.id, v.name]; }), '', '-') + '</select>') + fld('쓰는 ' + LW() + ' (출고)', '<select id="ioLn">' + sel(lines().map(function (l) { return [l.id, l.name]; }), '', '-') + '</select>') +
    fld('내용', inp('ioR', '', { ph: '예) 구매 입고, 현장 사용, 작업지시 W26-205 소재' }), { cls: 'wf' }) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="ioSave()">기록</button></div>');
}
function ioSave() {
  var it = itemFromPick('ioI'), q = nval('ioQ'), k = val('ioK');
  if (!it) { toast('목록에서 품목을 골라 주세요'); return; }
  if (!(q > 0)) { toast('수량을 넣어 주세요'); return; }
  if (k === 'in' && it.cert && (!val('ioL') || !val('ioC'))) { toast('이 품목은 소재 로트와 밀시트 번호가 필요합니다'); return; }
  if (k === 'out' && q > stockOf(it.id) && !confirm('현재고(' + stockOf(it.id) + ')보다 많이 출고합니다. 그래도 기록할까요?')) return;
  if (k === 'out' && val('ioL') && (lotStock(it.id)[val('ioL')] || 0) < q && !confirm('그 로트 재고가 모자랍니다. 그래도 기록할까요?')) return;
  put('stockio', { id: uid('sio'), date: val('ioD') || today(), item: it.id, io: k, qty: q, price: it.price, lot: val('ioL'), cert: val('ioC'), vendor: k === 'in' ? val('ioV') : '', ln: k === 'out' ? val('ioLn') : '', ref: val('ioR') || (k === 'in' ? '입고' : '출고') });
  closeModal(); toast('기록했습니다'); render();
}
function ioView() {
  var d1 = SK.f || addDays(today(), -7), rows = L('stockio').filter(function (x) { return x.date >= d1 && x.io !== 'base'; }).sort(function (a, b) { return a.date + a.at < b.date + b.at ? 1 : -1; });
  return '<div class="bar"><span class="sub">시작일</span><input type="date" value="' + d1 + '" onchange="SK.f=this.value;render()" style="width:auto"><span class="sp"></span>' + (roleIn('adm fm') ? '<button class="btn pri" onclick="ioEdit()">' + ic('box') + '입고·출고</button>' : '') + '<button class="btn" onclick="ioCsv(\'' + d1 + '\')">' + ic('down') + 'CSV</button></div><div class="card"><div class="tw"><table class="t"><thead><tr><th>날짜</th><th>구분</th><th>품목</th><th class="n">수량</th><th>로트</th><th>내용</th><th>' + LW() + '·거래처</th><th>기록</th></tr></thead><tbody>' +
    (rows.length ? rows.slice(0, 300).map(function (x) { var i = byId('item', x.item); return '<tr style="cursor:pointer" onclick="go(\'stock/it/' + x.item + '\')"><td>' + x.date + '</td><td><span class="tag ' + (x.io === 'out' ? 'warn' : x.io === 'adj' ? 'info' : 'ok') + '">' + ioName(x) + '</span></td><td>' + esc(itemLabel(i)) + '</td><td class="n">' + (x.io === 'out' ? '-' : '') + num(x.qty) + '</td><td class="sub">' + esc(x.lot || '') + '</td><td>' + esc(x.ref || '') + '</td><td class="sub">' + esc(x.ln ? lineName(x.ln) : vendName(x.vendor)) + '</td><td class="sub">' + esc(userName(x.by)) + '</td></tr>'; }).join('') : '<tr><td colspan="8">' + empty('기록 없음') + '</td></tr>') + '</tbody></table></div></div>';
}
function ioCsv(d1) { var rows = [['일자', '구분', '품목코드', '품목명', '규격', '수량', '단위', '단가', '금액', '로트', '밀시트', '거래처', '작업반', '적요']]; L('stockio').filter(function (x) { return x.date >= d1; }).forEach(function (x) { var i = byId('item', x.item) || {}; rows.push([x.date, ioName(x), i.code, i.name, i.spec, (x.io === 'out' ? -1 : 1) * x.qty, i.unit, x.price || i.price, (x.price || i.price || 0) * x.qty, x.lot, x.cert, vendName(x.vendor), x.ln ? lineName(x.ln) : '', x.ref]); }); csvDown('입출고_' + d1 + '_' + today(), rows); }
function itemCsv() { var m = stockMap(), rows = [['품목코드', '품목명', '규격', '단위', '품목구분', '분류', '재고수량', '안전재고', '단가', '재고금액', '주거래처', '보관위치']]; L('item').forEach(function (i) { var c = m[i.id] || 0; rows.push([i.code, i.name, i.spec, i.unit, i.kind, i.cat, c, i.safe, i.price, c * (i.price || 0), vendName(i.vendor), i.wh]); }); csvDown('재고현황_' + today(), rows); }

// 검사ONE 연결: 원자재(판재·환봉)·표준부품(헬리코일 등)·공구 목록 + 지금 재고 → 검사ONE이 도면을 보고 소재·공구·부품을 고름
// 파일로만 주고받음(인터넷·NAS 연결 없이도 됨). 단가·거래처는 넣지 않음
function geomsaOut() {
  var m = stockMap(), kinds = { '원자재': 1, '표준부품': 1, '공구': 1 };
  var its = L('item').filter(function (i) { return kinds[i.kind] && !i.off; }).map(function (i) { return { code: i.code, name: i.name, spec: i.spec || '', kind: i.kind, cat: i.cat || '', unit: i.unit || '', stock: m[i.id] || 0 }; });
  if (!its.length) { toast('원자재·표준부품·공구 품목이 없습니다'); return; }
  var d = { from: '팩토리ONE', what: '검사ONE 자재 품목', at: today(), company: (S.co || {}).name || '', items: its };
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' })); a.download = '자재품목_검사ONE_' + today() + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  toast('자재 품목 ' + its.length + '개를 파일로 받았습니다 — 검사ONE 「설정 → 자재 품목 불러오기」에 넣으세요');
}

/* ---------- 재고 실사: ① 세기(저장) → ② 조정 확정 (관리자) ---------- */
function countView() {
  var open = L('count').find(function (c) { return c.status === 'open'; }), done = L('count').filter(function (c) { return c.status === 'done'; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var h = '<div class="note">① 실사 시작 (종류·위치 고르기) → ② 현장에서 센 수량 넣고 저장 (여러 번 나눠도 됨) → ③ 관리자가 차이를 보고 「조정 확정」. 확정하면 차이만큼 「조정」 기록이 생기고 재고가 맞춰집니다.</div>';
  if (!open) {
    h += '<div class="card"><h3>새 실사</h3><div class="row"><select id="ctK" style="width:auto">' + sel(S.cfg.itemKinds.filter(function (k) { return k !== '제품'; }), '공구', '종류 전체') + '</select><select id="ctW" style="width:auto">' + sel(S.cfg.whs, '', '위치 전체') + '</select>' + (roleIn('adm fm lead') ? '<button class="btn pri" onclick="countStart()">' + ic('play') + '실사 시작</button>' : '') + '</div></div>';
  } else {
    var its = L('item').filter(function (i) { return i.kind !== '제품' && !i.off && (!open.kind || i.kind === open.kind) && (!open.wh || i.wh === open.wh); }).sort(function (a, b) { return a.code < b.code ? -1 : 1; }), m = stockMap(), cnt = open.lines || {};
    var diffN = its.filter(function (i) { return cnt[i.id] != null && cnt[i.id] !== (m[i.id] || 0); }).length, doneN = its.filter(function (i) { return cnt[i.id] != null; }).length;
    h += '<div class="card"><h3>실사 중 · ' + open.date + ' · ' + esc(open.kind || '전체') + ' · ' + esc(open.wh || '전체 위치') + '<span class="r sub">센 품목 ' + doneN + ' / ' + its.length + ' · 차이 ' + diffN + '</span></h3><div class="bar"><button class="btn" onclick="countSave()">' + ic('check') + '센 수량 저장</button>' + (roleIn('adm') ? '<button class="btn pri" onclick="countConfirm()">' + ic('lock') + '조정 확정</button><button class="btn bad" onclick="countCancel()">실사 취소</button>' : '') + '<button class="btn" onclick="window.print()">' + ic('print') + '실사표 인쇄</button></div><div class="tw"><table class="t"><thead><tr><th>품목코드</th><th>품명·규격</th><th>위치</th><th class="n">장부 재고</th><th class="n" style="width:120px">센 수량</th><th class="n">차이</th></tr></thead><tbody>' +
      its.map(function (i) { var b = m[i.id] || 0, c = cnt[i.id], df = c == null ? '' : c - b; return '<tr><td class="sub">' + esc(i.code) + '</td><td>' + esc(i.name) + ' <span class="sub">' + esc(i.spec || '') + '</span></td><td class="sub">' + esc(i.wh || '') + '</td><td class="n">' + num(b) + '</td><td class="n"><input class="ctI" data-id="' + i.id + '" inputmode="decimal" value="' + (c == null ? '' : c) + '" style="text-align:right;min-height:36px"></td><td class="n">' + (df === '' ? '' : df ? '<span class="tag ' + (df < 0 ? 'bad' : 'info') + '">' + (df > 0 ? '+' : '') + num(df) + '</span>' : '<span class="tag ok">맞음</span>') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  }
  h += '<div class="card"><h3>지난 실사</h3>' + (done.length ? done.slice(0, 10).map(function (c) { return '<div class="li"><div class="x"><b>' + c.date + ' · ' + esc(c.kind || '전체') + ' · ' + esc(c.wh || '전체 위치') + '</b><span class="sub">센 품목 ' + Object.keys(c.lines || {}).length + ' · 조정 ' + (c.adj || 0) + '건 · 확정 ' + esc(userName(c.okBy)) + ' ' + (c.okAt || '').slice(0, 10) + '</span></div></div>'; }).join('') : empty('없음')) + '</div>';
  return h;
}
function countStart() { put('count', { id: uid('ct'), date: today(), kind: val('ctK'), wh: val('ctW'), status: 'open', lines: {} }); render(); }
function countRead() { var c = L('count').find(function (x) { return x.status === 'open'; }); document.querySelectorAll('.ctI').forEach(function (e) { var v = e.value.replace(/,/g, '').trim(); if (v === '') delete c.lines[e.dataset.id]; else if (!isNaN(+v) && +v >= 0) c.lines[e.dataset.id] = +v; else { c.bad = (c.bad || 0) + 1; e.style.background = '#FEE4E2'; } }); return c; }
function countSave() { var c = countRead(); if (c.bad) { delete c.bad; toast('센 수량은 0 이상 숫자로 넣어 주세요 (빨간 칸)'); return; } put('count', c); toast('저장했습니다'); render(); }
function countConfirm() {
  var c = countRead(), m = stockMap(), adj = [];
  if (c.bad) { delete c.bad; toast('센 수량은 0 이상 숫자로 넣어 주세요 (빨간 칸)'); return; }
  Object.keys(c.lines).forEach(function (id) { var d = c.lines[id] - (m[id] || 0); if (d) adj.push([id, d]); });
  if (!confirm('차이 ' + adj.length + '건을 조정으로 기록하고 실사를 끝낼까요?')) return;
  adj.forEach(function (a) { put('stockio', { id: uid('sio'), date: c.date, item: a[0], io: 'adj', qty: a[1], ref: '재고 실사 조정 (' + c.date + ')' }); });
  c.status = 'done'; c.adj = adj.length; c.okBy = ME.id; c.okAt = nowIso(); put('count', c); chg('count', c.id, '실사 조정 확정 ' + adj.length + '건'); toast('조정 ' + adj.length + '건을 기록했습니다'); render();
}
function countCancel() { var c = L('count').find(function (x) { return x.status === 'open'; }); if (!confirm('실사를 취소할까요? 센 수량은 버립니다.')) return; delRow('count', c.id, '실사 취소'); render(); }

/* ---------- 측정구 교정 ---------- */
function calView() {
  var its = L('item').filter(function (i) { return i.kind === '측정구'; }).sort(function (a, b) { return (a.calDue || '9') < (b.calDue || '9') ? -1 : 1; });
  return '<div class="note">교정 유효일이 ' + (S.cfg.calWarn || 30) + '일 안으로 들어오면 업무 현황 「오늘 챙길 일」에 나옵니다. 교정이 지난 측정구로 잰 검사 결과는 인정되지 않을 수 있으니 바로 빼 두세요.</div><div class="bar"><span class="sp"></span><button class="btn" onclick="calCsv()">' + ic('down') + 'CSV</button></div><div class="card"><div class="tw"><table class="t"><thead><tr><th>관리번호</th><th>측정구</th><th>규격</th><th>교정 유효일</th><th></th><th>성적서 번호</th><th></th></tr></thead><tbody>' +
    its.map(function (i) { return '<tr><td class="sub">' + esc(i.code) + '</td><td><b>' + esc(i.name) + '</b></td><td>' + esc(i.spec || '') + '</td><td>' + (i.calDue || '') + '</td><td>' + expTag(i.calDue) + '</td><td class="sub">' + esc(i.calNo || '') + '</td><td>' + (roleIn('adm fm lead') ? '<button class="btn sm" onclick="calDone(\'' + i.id + '\')">교정 완료</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
}
function calDone(id) { var i = byId('item', id); modal('<h2>교정 완료 — ' + esc(i.name) + '</h2><div class="fl">' + fld('새 교정 유효일', inp('cdD', addDays(today(), 365), { type: 'date' }), { req: 1 }) + fld('교정 성적서 번호', inp('cdN', '')) + '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" id="cdOk">저장</button></div>'); document.getElementById('cdOk').onclick = function () { if (!val('cdD')) return; chg('item', id, '교정 ' + (i.calDue || '') + ' → ' + val('cdD')); i.calDue = val('cdD'); i.calNo = val('cdN') || i.calNo; put('item', i); closeModal(); render(); }; }
function calCsv() { var rows = [['관리번호', '측정구', '규격', '교정유효일', '성적서번호']]; L('item').filter(function (i) { return i.kind === '측정구'; }).forEach(function (i) { rows.push([i.code, i.name, i.spec, i.calDue, i.calNo]); }); csvDown('측정구교정_' + today(), rows); }

/* ---------- 로트 추적: 소재 로트 ↔ 작업지시 로트 ↔ 작업일보 ↔ 완제품 입고 ---------- */
var LT_Q = '';
function lotView() {
  var h = '<div class="bar"><input type="search" placeholder="소재 히트 번호(HT…) 또는 작업 로트(LT…)" value="' + esc(LT_Q) + '" oninput="LT_Q=this.value" onkeydown="if(event.key===\'Enter\')render()" style="max-width:320px"><button class="btn pri" onclick="render()">' + ic('search') + '추적</button></div>';
  if (!LT_Q) { var ex = L('wo').filter(function (w) { return w.matLot; }).slice(0, 6); return h + '<div class="card">' + empty('번호를 넣으면 그 소재로 만든 작업지시, 작업자·설비·날짜, 완제품 입고까지 한 번에 보여 줍니다.') + '<div class="sub">예시: ' + ex.map(function (w) { return '<a style="cursor:pointer" onclick="LT_Q=\'' + w.matLot + '\';render()">' + w.matLot + '</a> · <a style="cursor:pointer" onclick="LT_Q=\'' + w.lot + '\';render()">' + w.lot + '</a>'; }).join(' / ') + '</div></div>'; }
  var q = LT_Q.trim().toUpperCase(), io = L('stockio').filter(function (x) { return (x.lot || '').toUpperCase() === q; }), wos = L('wo').filter(function (w) { return (w.matLot || '').toUpperCase() === q || (w.lot || '').toUpperCase() === q; });
  var ps = L('prod').filter(function (p) { return wos.some(function (w) { return w.id === p.wo; }); });
  h += '<div class="card"><h3>' + ic('box') + '자재 입출고 (' + io.length + ')</h3>' + (io.length ? '<div class="tw"><table class="t"><tbody>' + io.map(function (x) { return '<tr><td>' + x.date + '</td><td><span class="tag">' + ioName(x) + '</span></td><td>' + esc(itemLabel(byId('item', x.item))) + '</td><td class="n">' + num(x.qty) + '</td><td class="sub">' + esc(x.cert || '') + '</td><td>' + esc(x.ref || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : empty('없음')) + '</div>';
  h += '<div class="card"><h3>' + ic('list') + '작업지시 (' + wos.length + ')</h3>' + (wos.length ? wos.map(function (w) { return '<div class="li" style="cursor:pointer" onclick="go(\'work/' + w.id + '\')"><div class="x"><b>' + esc(w.no) + ' · ' + esc(w.code) + ' ' + esc(w.name) + '</b><span class="sub">소재 ' + esc(w.mat || '') + ' ' + esc(w.matLot || '') + ' → 로트 ' + esc(w.lot) + ' · ' + num(w.qty) + '개 · ' + esc(custName(w.cust)) + ' · ' + (w.status === 'done' ? '완료 ' + w.doneAt : '진행 ' + woPct(w) + '%') + '</span></div></div>'; }).join('') : empty('없음')) + '</div>';
  if (ps.length) h += '<div class="card"><h3>' + ic('users') + '작업 이력 (' + ps.length + ')</h3><div class="tw"><table class="t"><thead><tr><th>날짜</th><th>작업지시</th><th>공정</th><th>작업자</th><th>설비</th><th class="n">양품</th><th class="n">불량</th></tr></thead><tbody>' + ps.sort(function (a, b) { return a.date < b.date ? -1 : 1; }).map(function (p) { return '<tr><td>' + p.date + '</td><td>' + esc((byId('wo', p.wo) || {}).no) + '</td><td>' + esc(p.stepName) + '</td><td>' + esc(staffName(p.staff)) + '</td><td class="sub">' + esc(p.eq || '') + '</td><td class="n">' + num(p.good) + '</td><td class="n">' + (p.bad ? num(p.bad) + ' ' + esc(p.badAct || '') : '0') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  return h;
}

/* ================= 구매·발주 ================= */
V.buy = function (arg) {
  arg = arg || '';
  if (arg.indexOf('po/') === 0) return poDetail(arg.slice(3));
  var tab = arg || 'list', tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'buy/' + (k === 'list' ? '' : k) + '\')">' + lb + '</a>'; };
  var h = '<div class="tabs">' + tb('list', '발주서 (' + L('po').filter(function (p) { return p.status === 'sent' || p.status === 'part'; }).length + ' 진행)') + tb('rec', '발주 추천 (' + stockLow().length + ')') + '</div>';
  if (tab === 'rec') {
    var low = stockLow(), byV = {};
    low.forEach(function (i) { (byV[i.vendor || ''] = byV[i.vendor || ''] || []).push(i); });
    h += '<div class="note">현재고 + 발주 중 수량이 안전재고보다 적은 품목입니다. 추천 수량 = 안전재고 × 2 − 현재고 − 발주 중. 거래처별로 골라 발주서를 만드세요.</div>';
    h += Object.keys(byV).map(function (v) {
      var its = byV[v].map(function (i) { var c = stockOf(i.id), oo = onOrder(i.id); return { i: i, c: c, oo: oo, q: Math.max(0, i.safe * 2 - c - oo) }; });
      return '<div class="card"><h3>' + esc(vendName(v) || '거래처 미지정') + ' <span class="sub">' + its.length + '품목</span><span class="r"><button class="btn sm pri" onclick="poFromRec(\'' + v + '\')">고른 품목으로 발주서</button></span></h3><div class="tw"><table class="t"><thead><tr><th></th><th>품목</th><th class="n">현재고</th><th class="n">안전재고</th><th class="n">발주 중</th><th class="n">추천 수량</th><th class="n">단가</th></tr></thead><tbody>' +
        its.map(function (x) { return '<tr><td><input type="checkbox" class="rcC" data-v="' + v + '" data-id="' + x.i.id + '" ' + (x.q > 0 ? 'checked' : '') + '></td><td>' + esc(itemLabel(x.i)) + '</td><td class="n">' + num(x.c) + '</td><td class="n">' + num(x.i.safe) + '</td><td class="n">' + (x.oo || '') + '</td><td class="n"><input class="rcQ" data-id="' + x.i.id + '" value="' + x.q + '" inputmode="numeric" style="width:80px;text-align:right;min-height:34px"></td><td class="n">' + num(x.i.price) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    }).join('') || empty('안전재고보다 적은 품목이 없습니다');
  } else {
    var ps = L('po').sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    h += '<div class="bar"><button class="btn pri" onclick="poEdit()">' + ic('plus') + '발주서 만들기</button><span class="sp"></span><button class="btn" onclick="poCsv()">' + ic('down') + '발주 CSV</button></div><div class="card"><div class="tw"><table class="t"><thead><tr><th>발주번호</th><th>거래처</th><th>발주일</th><th>납기</th><th class="n">품목</th><th class="n">금액</th><th>상태</th></tr></thead><tbody>' +
      (ps.length ? ps.map(function (p) { var amt = (p.lines || []).reduce(function (a, l) { return a + l.qty * (l.price || 0); }, 0); return '<tr style="cursor:pointer" onclick="go(\'buy/po/' + p.id + '\')"><td><b>' + esc(p.no) + '</b></td><td>' + esc(vendName(p.vendor)) + '</td><td>' + p.date + '</td><td>' + (p.due || '') + (p.status !== 'done' && p.status !== 'cancel' && p.due && p.due < today() ? ' <span class="tag bad">늦음</span>' : '') + '</td><td class="n">' + (p.lines || []).length + '</td><td class="n">' + num(amt) + '</td><td>' + poTag(p) + '</td></tr>'; }).join('') : '<tr><td colspan="7">' + empty('발주서가 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  }
  return { title: '구매·발주', html: h };
};
function poTag(p) { return { sent: '<span class="tag info">발주함</span>', part: '<span class="tag warn">일부 입고</span>', done: '<span class="tag ok">입고 완료</span>', cancel: '<span class="tag">취소</span>', draft: '<span class="tag">작성 중</span>' }[p.status] || p.status; }
function poNextNo() { var mm = today().replace(/-/g, '').slice(2, 6), n = L('po').filter(function (p) { return p.no.indexOf('PO-' + mm) === 0; }).length, no; do { n++; no = 'PO-' + mm + '-' + String(n).padStart(3, '0'); } while (L('po').some(function (p) { return p.no === no; })); return no; }
function poFromRec(v) {
  var lines2 = []; document.querySelectorAll('.rcC:checked').forEach(function (c) { if (c.dataset.v !== v) return; var q = +(document.querySelector('.rcQ[data-id="' + c.dataset.id + '"]').value || 0), i = byId('item', c.dataset.id); if (q > 0) lines2.push({ item: i.id, qty: q, price: i.price, recv: 0 }); });
  if (!lines2.length) { toast('품목을 고르고 수량을 넣어 주세요'); return; }
  var p = put('po', { id: uid('po'), no: poNextNo(), vendor: v, date: today(), due: addDays(today(), 3), lines: lines2, status: 'draft', memo: '발주 추천에서 만듦' });
  go('buy/po/' + p.id);
}
function poEdit(id) {
  var p = id ? byId('po', id) : { no: poNextNo(), date: today(), due: addDays(today(), 5), lines: [], status: 'draft' }, vs = L('cust').filter(function (c) { return c.kind === '매입' || c.kind === '외주'; });
  modal('<h2>' + (id ? '발주서 고치기' : '발주서 만들기') + '</h2><div class="fl">' + fld('발주번호', inp('poNo', p.no), { req: 1 }) + fld('거래처', '<select id="poV">' + sel(vs.map(function (v) { return [v.id, v.name]; }), p.vendor, '고르세요') + '</select>', { req: 1 }) + fld('발주일', inp('poD', p.date, { type: 'date' })) + fld('납기', inp('poDue', p.due, { type: 'date' })) +
    fld('품목 — 한 줄에 「품목코드, 수량, 단가(비우면 품목 단가)」', '<textarea id="poL" style="min-height:140px">' + esc((p.lines || []).map(function (l) { var i = byId('item', l.item) || {}; return i.code + ', ' + l.qty + ', ' + (l.price || ''); }).join('\n')) + '</textarea>', { cls: 'wf', hint: '예) TL-0012, 10, 45000 · 엑셀에서 두 칸을 복사해 붙여도 됩니다' }) + fld('메모', inp('poM', p.memo), { cls: 'wf' }) +
    '</div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="poSave(\'' + (id || '') + '\')">저장</button></div>');
}
function poSave(id) {
  var p = id ? byId('po', id) : { id: uid('po'), status: 'draft' }, bad = [], ls = [];
  if (!val('poNo') || !val('poV')) { toast('발주번호와 거래처를 넣어 주세요'); return; }
  val('poL').split('\n').forEach(function (r2, k) { if (!r2.trim()) return; var c = r2.split(/[,\t]/).map(function (x) { return x.trim(); }), i = L('item').find(function (x) { return x.code === c[0].toUpperCase(); }); var q = +String(c[1] || '').replace(/,/g, ''); if (!i || !(q > 0)) { bad.push(k + 1); return; } var old = (p.lines || []).find(function (l) { return l.item === i.id; }); ls.push({ item: i.id, qty: q, price: +String(c[2] || '').replace(/,/g, '') || i.price, recv: old ? old.recv || 0 : 0 }); });
  if (bad.length) { toast(bad.join(', ') + '번째 줄의 품목코드나 수량을 확인해 주세요'); return; }
  if (!ls.length) { toast('품목을 한 줄 이상 넣어 주세요'); return; }
  p.no = val('poNo'); p.vendor = val('poV'); p.date = val('poD'); p.due = val('poDue'); p.lines = ls; p.memo = val('poM'); put('po', p); closeModal(); go('buy/po/' + p.id);
}
function poDetail(id) {
  var p = byId('po', id); if (!p) return { title: '발주서', html: empty('없음'), back: 'buy' };
  var amt = 0, h = '<div class="bar noprint">' + (p.status === 'draft' ? '<button class="btn pri" onclick="poSend(\'' + id + '\')">' + ic('check') + '발주 확정(보냄)</button><button class="btn" onclick="poEdit(\'' + id + '\')">' + ic('pen') + '고치기</button>' : '') + (p.status === 'sent' || p.status === 'part' ? '<button class="btn pri" onclick="poRecv(\'' + id + '\')">' + ic('box') + '입고 받기</button>' : '') + '<button class="btn" onclick="window.print()">' + ic('print') + '발주서 인쇄</button>' + (p.status !== 'done' && p.status !== 'cancel' ? '<button class="btn bad" onclick="poCancel(\'' + id + '\')">취소</button>' : '') + '</div>';
  h += '<div class="card"><div class="row" style="justify-content:space-between"><div><h2 style="margin:0">발 주 서</h2><div class="sub">' + esc(p.no) + ' · ' + poTag(p) + '</div></div><div style="text-align:right"><b>' + esc(S.co.name) + '</b><div class="sub">' + esc(S.co.addr || '') + '</div></div></div><table class="t" style="margin-top:12px"><tbody><tr><td class="sub" style="width:100px">받는 곳</td><td><b>' + esc(vendName(p.vendor)) + '</b> 귀하</td><td class="sub" style="width:100px">발주일</td><td>' + p.date + '</td></tr><tr><td class="sub">납기</td><td>' + (p.due || '') + '</td><td class="sub">담당</td><td>' + esc(userName(p.by)) + '</td></tr></tbody></table>';
  h += '<div class="tw" style="margin-top:12px"><table class="t"><thead><tr><th>#</th><th>품목코드</th><th>품명·규격</th><th class="n">수량</th><th>단위</th><th class="n">단가</th><th class="n">금액</th><th class="n">입고</th><th class="n">남음</th></tr></thead><tbody>' + p.lines.map(function (l, k) { var i = byId('item', l.item) || {}, a = l.qty * (l.price || 0); amt += a; return '<tr><td>' + (k + 1) + '</td><td class="sub">' + esc(i.code) + '</td><td>' + esc(i.name) + ' ' + esc(i.spec || '') + (i.cert ? ' <span class="tag">밀시트 필수</span>' : '') + '</td><td class="n">' + num(l.qty) + '</td><td>' + esc(i.unit) + '</td><td class="n">' + num(l.price) + '</td><td class="n">' + num(a) + '</td><td class="n">' + num(l.recv || 0) + '</td><td class="n">' + (l.qty - (l.recv || 0) > 0 ? '<b>' + num(l.qty - (l.recv || 0)) + '</b>' : '') + '</td></tr>'; }).join('') +
    '<tr class="sum"><td colspan="6">합계 (부가세 별도)</td><td class="n">' + num(amt) + '</td><td colspan="2"></td></tr></tbody></table></div>' + (p.memo ? '<div class="note">' + esc(p.memo) + '</div>' : '') + '</div>';
  var rv = L('stockio').filter(function (x) { return x.po === id; });
  if (rv.length) h += '<div class="card"><h3>입고 기록</h3>' + rv.map(function (x) { return '<div class="sub">' + x.date + ' · ' + esc(itemLabel(byId('item', x.item))) + ' · ' + num(x.qty) + (x.lot ? ' · 로트 ' + esc(x.lot) + ' ' + esc(x.cert || '') : '') + ' · ' + esc(userName(x.by)) + '</div>'; }).join('') + '</div>';
  return { title: '발주서 ' + esc(p.no), html: h, back: 'buy' };
}
function poSend(id) { var p = byId('po', id); p.status = 'sent'; chg('po', id, '발주 확정'); put('po', p); toast('발주 확정했습니다. 인쇄하거나 PDF로 저장해 거래처에 보내세요.'); render(); }
function poCancel(id) { var why = prompt('취소 이유'); if (!why) return; var p = byId('po', id); p.status = 'cancel'; chg('po', id, '발주 취소', why); put('po', p); render(); }
function poRecv(id) {
  var p = byId('po', id);
  modal('<h2>입고 받기 — ' + esc(p.no) + '</h2><div class="sub" style="margin-bottom:8px">이번에 들어온 수량만 넣으세요 (나눠서 받아도 됩니다).</div><div class="fl">' + fld('입고일', inp('rvD', today(), { type: 'date' })) + '</div><div class="tw" style="margin-top:8px"><table class="t"><thead><tr><th>품목</th><th class="n">남음</th><th class="n">이번 입고</th><th>소재 로트</th><th>밀시트</th></tr></thead><tbody>' +
    p.lines.map(function (l, k) { var i = byId('item', l.item) || {}, rem = Math.max(0, l.qty - (l.recv || 0)); return '<tr><td>' + esc(itemLabel(i)) + '</td><td class="n">' + num(rem) + '</td><td><input class="rvQ" data-k="' + k + '" value="' + rem + '" inputmode="decimal" style="width:80px;text-align:right;min-height:34px"></td><td>' + (i.cert ? '<input class="rvL" data-k="' + k + '" placeholder="HT…" style="width:110px;min-height:34px">' : '') + '</td><td>' + (i.cert ? '<input class="rvC" data-k="' + k + '" placeholder="MS-…" style="width:110px;min-height:34px">' : '') + '</td></tr>'; }).join('') + '</tbody></table></div><div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="poRecvSave(\'' + id + '\')">입고 기록</button></div>');
}
function poRecvSave(id) {
  var p = byId('po', id), d = val('rvD') || today(), rows = [], miss = false;
  document.querySelectorAll('.rvQ').forEach(function (e) { var k = +e.dataset.k, q = +e.value.replace(/,/g, '') || 0; if (q <= 0) return; var l = p.lines[k], i = byId('item', l.item), lt = document.querySelector('.rvL[data-k="' + k + '"]'), ct = document.querySelector('.rvC[data-k="' + k + '"]'); if (i.cert && (!lt.value.trim() || !ct.value.trim())) miss = true; rows.push({ l: l, i: i, q: q, lot: lt ? lt.value.trim() : '', cert: ct ? ct.value.trim() : '' }); });
  if (miss) { toast('원자재는 소재 로트와 밀시트 번호를 넣어 주세요'); return; }
  if (!rows.length) { toast('입고 수량을 넣어 주세요'); return; }
  var over = rows.filter(function (x) { return (x.l.recv || 0) + x.q > x.l.qty; });
  if (over.length && !confirm('발주 수량보다 많이 입고합니다: ' + over.map(function (x) { return itemLabel(x.i) + ' (발주 ' + x.l.qty + ', 받은 것 ' + ((x.l.recv || 0) + x.q) + ')'; }).join(', ') + '\n그래도 기록할까요?')) return;
  rows.forEach(function (x) { x.l.recv = (x.l.recv || 0) + x.q; put('stockio', { id: uid('sio'), date: d, item: x.i.id, io: 'in', qty: x.q, price: x.l.price, lot: x.lot, cert: x.cert, vendor: p.vendor, po: id, ref: '구매 입고 ' + p.no }); });
  p.status = p.lines.every(function (l) { return (l.recv || 0) >= l.qty; }) ? 'done' : 'part'; put('po', p);
  if (typeof ST !== 'undefined' && ST.after) { var sx = byId('arch', ST.after); if (sx && sx.po === id) { sx.st = 'in'; put('arch', sx); chg('arch', sx.id, '입고 처리 ' + p.no); } ST.after = ''; }
  L('matreq').filter(function (m) { return m.status === 'po' && m.po === id; }).forEach(function (m) { m.status = 'arr'; put('matreq', m); });
  closeModal(); toast('입고 ' + rows.length + '줄 기록 · ' + (p.status === 'done' ? '입고 완료' : '일부 입고')); render();
}
function poCsv() { var rows = [['발주번호', '발주일', '납기', '거래처', '품목코드', '품목명', '규격', '수량', '단가', '공급가액', '입고수량', '상태']]; L('po').forEach(function (p) { p.lines.forEach(function (l) { var i = byId('item', l.item) || {}; rows.push([p.no, p.date, p.due, vendName(p.vendor), i.code, i.name, i.spec, l.qty, l.price, l.qty * l.price, l.recv || 0, { draft: '작성중', sent: '발주', part: '일부입고', done: '입고완료', cancel: '취소' }[p.status]]); }); }); csvDown('발주내역_' + today(), rows); }

/* ================= 현장 자재 요청 ================= */
V.req = function () {
  if (!roleIn('adm fm')) return { title: t('matReq'), html: reqMine() };
  var rs = L('matreq').sort(function (a, b) { return (a.status === 'req' ? 0 : 1) - (b.status === 'req' ? 0 : 1) || (a.at < b.at ? 1 : -1); });
  var h = '<div class="bar"><button class="btn" onclick="reqForm()">' + ic('plus') + '대신 요청</button><span class="sp"></span><span class="sub">지급하면 출고가 기록되고, 「발주로」를 누르면 발주서가 만들어집니다</span></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>요청일</th><th>' + LW() + '</th><th>요청자</th><th>품목</th><th class="n">수량</th><th class="n">현재고</th><th>메모</th><th>상태</th><th></th></tr></thead><tbody>' +
    (rs.length ? rs.map(function (m) { var i = byId('item', m.item) || {}, c = stockOf(m.item); return '<tr><td>' + m.date + '</td><td>' + esc(lineName(m.ln)) + '</td><td>' + esc(staffName(m.staff)) + '</td><td>' + esc(itemLabel(i)) + '</td><td class="n">' + num(m.qty) + '</td><td class="n">' + (c < m.qty ? '<span class="tag bad">' + num(c) + '</span>' : num(c)) + '</td><td class="sub">' + esc(m.memo || '') + (m.why ? '<br>반려: ' + esc(m.why) : '') + '</td><td>' + reqTag(m) + '</td><td style="white-space:nowrap">' + (m.status === 'req' ? '<button class="btn sm ok" onclick="reqGive(\'' + m.id + '\')">지급</button> <button class="btn sm" onclick="reqPo(\'' + m.id + '\')">발주로</button> <button class="btn sm bad" onclick="reqNo(\'' + m.id + '\')">반려</button>' : m.status === 'arr' ? '<button class="btn sm ok" onclick="reqGive(\'' + m.id + '\')">지급</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="9">' + empty('요청이 없습니다') + '</td></tr>') + '</tbody></table></div></div>';
  return { title: '현장 자재 요청', html: h };
};
function reqTag(m) { return { req: '<span class="tag warn">' + t('reqStatus_req') + '</span>', ok: '<span class="tag ok">' + t('reqStatus_ok') + '</span>', po: '<span class="tag info">' + t('reqStatus_po') + '</span>', arr: '<span class="tag info">입고됨 · 지급 대기</span>', no: '<span class="tag bad">' + t('reqStatus_no') + '</span>' }[m.status] || ''; }
function reqMine() {
  var s = myStaff(), mine = L('matreq').filter(function (m) { return m.staff === (s && s.id) || (ME.role === 'lead' && (ME.lines || []).indexOf(m.ln) >= 0); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  return '<div class="card" style="max-width:640px"><h3>' + ic('cart') + t('reqNew') + '</h3>' + reqFormHtml() + '</div><div class="card"><h3>' + t('myReqs') + '</h3>' + (mine.length ? mine.slice(0, 30).map(function (m) { var i = byId('item', m.item); return '<div class="li"><div class="x"><b>' + esc(i ? i.name + ' ' + (i.spec || '') : '') + ' × ' + num(m.qty) + '</b><span class="sub">' + m.date + ' · ' + esc(staffName(m.staff)) + (m.memo ? ' · ' + esc(m.memo) : '') + (m.why ? ' · ' + esc(m.why) : '') + '</span></div>' + reqTag(m) + '</div>'; }).join('') : empty(t('noRecord'))) + '</div>';
}
function reqFormHtml() { return '<div class="fl" style="grid-template-columns:1fr">' + fld(t('item'), itemPick('rqI', '', function (i) { return /공구|소모품|표준부품|원자재|포장재/.test(i.kind); }), { req: 1, hint: t('searchItem') }) + fld(t('qty'), nbox('rqQ', 1, 1), { req: 1 }) + fld(t('memo'), inp('rqM', '', { ph: curLang() === 'ko' ? '예) 5축 2호기 정삭용' : '' })) + '</div><div style="margin-top:12px"><button class="big-btn in" style="max-width:360px" onclick="reqSave()">' + ic('check') + '<span>' + t('reqNew') + '</span></button></div>'; }
function reqForm() { modal('<h2>자재 요청 (대신)</h2>' + fld('요청자', '<select id="rqS">' + sel(activeStaff().filter(function (s) { return s.ln; }).map(function (s) { return [s.id, s.name + ' (' + lineName(s.ln) + ')']; }), '') + '</select>') + reqFormHtml() + '<div class="acts"><button class="btn" onclick="closeModal()">취소</button></div>'); }
function reqSave() {
  var it = itemFromPick('rqI'), q = nval('rqQ'); if (!it) { toast(t('pickItem')); return; } if (!(q > 0)) { toast(t('needNum')); return; }
  var sid = document.getElementById('rqS') ? val('rqS') : (myStaff() || {}).id, s = staffOf(sid) || {};
  put('matreq', { id: uid('mq'), date: today(), ln: s.ln || '', staff: sid, item: it.id, qty: q, memo: val('rqM'), status: 'req' }); closeModal(); toast(t('saved')); render();
}
function reqGive(id) { var m = byId('matreq', id), i = byId('item', m.item); if (stockOf(m.item) < m.qty && !confirm('재고가 모자랍니다 (' + stockOf(m.item) + '). 그래도 지급할까요?')) return; put('stockio', { id: uid('sio'), date: today(), item: m.item, io: 'out', qty: m.qty, ln: m.ln, ref: '현장 요청 지급 · ' + staffName(m.staff) }); m.status = 'ok'; m.okBy = ME.id; m.okAt = nowIso(); put('matreq', m); toast(i.name + ' ' + m.qty + ' 지급(출고) 기록'); render(); }
function reqNo(id) { var why = prompt('반려 이유'); if (!why) return; var m = byId('matreq', id); m.status = 'no'; m.why = why; put('matreq', m); render(); }
function reqPo(id) { var m = byId('matreq', id), i = byId('item', m.item); if (!i.vendor) { toast('이 품목에 주 거래처가 없습니다. 품목에서 거래처를 정하거나 발주서를 직접 만드세요.'); return; } var p = put('po', { id: uid('po'), no: poNextNo(), vendor: i.vendor, date: today(), due: addDays(today(), 3), lines: [{ item: i.id, qty: Math.max(m.qty, i.safe || 0), price: i.price, recv: 0 }], status: 'draft', memo: '현장 자재 요청에서 만듦 (' + staffName(m.staff) + ')' }); m.status = 'po'; m.po = p.id; put('matreq', m); go('buy/po/' + p.id); }
