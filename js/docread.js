// 팩토리ONE © 2026 이상호 — 자체 판독 (외부 AI 없이 이 PC 안에서)
// ① 사진·스캔 다듬기: 크기 맞춤(작으면 키움) → 흑백 → 명암 늘리기 → 오츠 이진화(글자/바탕 자동 문턱)
// ② 글자 읽기 신뢰도가 낮으면 90·180·270도 돌려 다시 읽고 가장 잘 읽힌 것을 씀 (옆으로·거꾸로 찍은 사진)
// ③ 거래명세서·세금계산서·영수증에서 거래처·사업자번호·날짜·공급가액·세액·합계·품목 줄을 뽑음 (규칙, 참고용 — 사람이 확인)
'use strict';
function drImg(blob) { return new Promise(function (ok, no) { var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); ok(im); }; im.onerror = function () { URL.revokeObjectURL(u); no(new Error('그림을 열지 못했습니다')); }; im.src = u; }); }
function drPrep(im, rot) {   // 다듬은 캔버스 → png blob
  var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, L2 = Math.max(w, h);
  var k = L2 < 1800 ? Math.min(3, 2200 / L2) : (L2 > 3400 ? 3400 / L2 : 1);
  var W = Math.round(w * k), H = Math.round(h * k), sw = rot % 180 ? H : W, sh = rot % 180 ? W : H;
  var c = document.createElement('canvas'); c.width = sw; c.height = sh;
  var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, sw, sh);
  g.translate(sw / 2, sh / 2); g.rotate(rot * Math.PI / 180); g.imageSmoothingQuality = 'high'; g.drawImage(im, -W / 2, -H / 2, W, H);
  var d = g.getImageData(0, 0, sw, sh), p = d.data, n = sw * sh, hist = new Array(256).fill(0), gray = new Uint8Array(n), lo = 255, hi = 0;
  for (var i = 0; i < n; i++) { var v = (p[i * 4] * 299 + p[i * 4 + 1] * 587 + p[i * 4 + 2] * 114) / 1000 | 0; gray[i] = v; }
  // 명암 늘리기: 아래위 1%를 잘라 0~255로
  for (i = 0; i < n; i++) hist[gray[i]]++;
  var cut = n * 0.01, s = 0; for (lo = 0; lo < 255 && (s += hist[lo]) < cut; lo++); s = 0; for (hi = 255; hi > 0 && (s += hist[hi]) < cut; hi--);
  var rg = Math.max(1, hi - lo); hist.fill(0);
  for (i = 0; i < n; i++) { v = Math.max(0, Math.min(255, (gray[i] - lo) * 255 / rg | 0)); gray[i] = v; hist[v]++; }
  // 오츠 문턱
  var sum = 0, sB = 0, wB = 0, best = 0, th = 128; for (i = 0; i < 256; i++) sum += i * hist[i];
  for (i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; var wF = n - wB; if (!wF) break; sB += i * hist[i]; var mB = sB / wB, mF = (sum - sB) / wF, bt = wB * wF * (mB - mF) * (mB - mF); if (bt > best) { best = bt; th = i; } }
  th = Math.min(225, th + 8);   // 옅은 글자를 살리려고 조금 밝게
  for (i = 0; i < n; i++) { v = gray[i] > th ? 255 : 0; p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v; p[i * 4 + 3] = 255; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(d, 0, 0);
  return new Promise(function (ok) { c.toBlob(ok, 'image/png'); });
}
function drOcr(blob) {   // → { text, conf, rot }
  return Promise.all([arWorker(), drImg(blob)]).then(function (a) {
    var w = a[0], im = a[1], best = null;
    function one(rot) { return drPrep(im, rot).then(function (b) { return w.recognize(b); }).then(function (r) { var o = { text: (r.data.text || '').replace(/[ \t]+\n/g, '\n'), conf: r.data.confidence || 0, rot: rot }; if (!best || o.conf > best.conf) best = o; return o; }); }
    return one(0).then(function (o) {
      if (o.conf >= 62) return best;
      return [90, 270, 180].reduce(function (p, rot) { return p.then(function () { if (best.conf >= 72) return; return one(rot); }); }, Promise.resolve()).then(function () { return best; });
    });
  });
}

/* ---------- 거래명세서·세금계산서 항목 뽑기 ---------- */
function drNum(s) { s = (s || '').replace(/[oO]/g, '0').replace(/[lI|]/g, '1').replace(/[,.\s](?=\d{3}(\D|$))/g, ''); var m = s.match(/\d+/); return m ? +m[0] : 0; }
function drAfter(lines, re) {   // 이름표 뒤(같은 줄 → 다음 줄)의 첫 금액
  for (var i = 0; i < lines.length; i++) {
    var m = lines[i].replace(/\s+/g, '').match(re); if (!m) continue;
    var rest = lines[i].replace(/\s+/g, '').slice(m.index + m[0].length) + ' ' + (lines[i + 1] || '');
    var n = rest.match(/\d{1,3}(?:[,.]\d{3})+|\d{4,}/); if (n) return drNum(n[0]);
  }
  return 0;
}
function drBizOk(b) {   // 사업자등록번호 검증(국세청 검증식)
  var d = b.replace(/\D/g, ''); if (d.length !== 10) return false;
  var k = [1, 3, 7, 1, 3, 7, 1, 3, 5], s = 0; for (var i = 0; i < 9; i++) s += k[i] * +d[i];
  s += Math.floor(k[8] * +d[8] / 10); return (10 - s % 10) % 10 === +d[9];
}
function drNameKey(s) { return (s || '').replace(/\(주\)|주식회사|㈜|\(가상\)|\s/g, ''); }
function drFields(text) {
  var t = (text || '').replace(/([\d,.])[Oo]/g, '$10').replace(/([\d,.])[Oo]/g, '$10').replace(/[Oo](\d)/g, '0$1')   // 숫자 사이 O → 0 (스캔 글자 읽기에서 흔함)
    , lines = t.split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean), f = { warn: [] };
  var head = lines.slice(0, 5).join('').replace(/\s+/g, '');
  f.kind = /세금계산서/.test(head) ? '세금계산서' : /거래명세/.test(head) ? '거래명세서' : /영수증|카드매출/.test(head) ? '영수증' : /견적/.test(head) ? '견적서' : /청구/.test(head) ? '청구서' : (/세금계산서/.test(t) ? '세금계산서' : /거래명세/.test(t) ? '거래명세서' : '');
  var bz = (t.match(/\d{3}\s*-\s*\d{2}\s*-\s*\d{5}/g) || []).map(function (b) { return b.replace(/\s/g, ''); });
  var mine = (S.co.bizno || '').replace(/\s/g, '');
  f.bizList = Array.from(new Set(bz));
  var other = f.bizList.filter(function (b) { return b !== mine; });
  f.bizno = other[0] || '';
  if (f.bizno && !drBizOk(f.bizno)) f.warn.push('사업자번호 검증 안 맞음(잘못 읽었을 수 있음)');
  // 거래처: 사업자번호 → 이름 → 「상호」 줄
  var cs = L('cust'), c = f.bizno && cs.find(function (x) { return (x.bizno || '').replace(/\s/g, '') === f.bizno; });
  if (!c) { var tk = drNameKey(t); c = cs.filter(function (x) { var k = drNameKey(x.name); return [x.name].concat(x.alias || []).some(function (n) { var k = drNameKey(n); return k.length >= 2 && tk.indexOf(k) >= 0 && k !== drNameKey(S.co.name); }); }).sort(function (a, b) { return (a.kind === '매입' ? -1 : 0) - (b.kind === '매입' ? -1 : 0); })[0]; }
  if (c) { f.vendor = c.id; f.vname = c.name; }
  else { var m = t.match(/상\s*호[^\n:：]*[:：\s]\s*([^\n]{2,24})/); if (m) f.vname = m[1].replace(/\s{2,}.*/, '').replace(/[|]/g, '').trim(); }
  f.date = aaDate(t);
  f.supply = drAfter(lines, /공급가액|공급가|금액합계/);
  f.tax = drAfter(lines, /세액|부가세|부가가치세/);
  f.total = drAfter(lines, /합계금액|청구금액|총합계|총액|합계|받을금액|결제금액/);
  // 이름표를 잘못 읽어도: 숫자끼리 「공급가액 + 세액(10%) = 합계」가 맞는 세 수를 찾음
  var nums = Array.from(new Set((t.match(/\d{1,3}(?:,\d{3})+|\d{4,}/g) || []).map(drNum).filter(function (n) { return n >= 100; })));
  if (!(f.supply && f.tax && f.total && f.supply + f.tax === f.total)) {
    var hit = null;
    nums.forEach(function (s) { if (hit) return; nums.forEach(function (tx) { if (hit || tx >= s) return; if (Math.abs(tx - Math.round(s / 10)) <= Math.max(1, s * 0.001) && nums.indexOf(s + tx) >= 0) hit = [s, tx, s + tx]; }); });
    if (hit) { f.supply = hit[0]; f.tax = hit[1]; f.total = hit[2]; f.how = '금액 셈으로 맞춤'; }
  }
  if (!f.total && f.supply) f.total = f.supply + f.tax;
  if (f.total && f.supply && !f.tax && f.total > f.supply) f.tax = f.total - f.supply;
  if (f.total && !f.supply && f.tax) f.supply = f.total - f.tax;
  if (f.supply && f.tax && Math.abs(f.tax - Math.round(f.supply / 10)) > Math.max(10, f.supply * 0.002)) f.warn.push('세액이 공급가액의 10%와 다름');
  if (f.supply && f.tax && f.total && Math.abs(f.supply + f.tax - f.total) > 10) f.warn.push('공급가액 + 세액 ≠ 합계');
  // 품목 줄: 「이름 … 수량 … 단가 … 금액」에서 수량×단가≈금액인 줄
  f.items = [];
  lines.forEach(function (l) {
    var ns = (l.match(/\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?/g) || []).map(function (x) { return +x.replace(/,/g, ''); });
    var nm = l.replace(/[\d,.\s]+$/g, '').replace(/^\d+\s*/, '').trim();
    if (ns.length < 3 || nm.length < 2 || /합계|공급가|세액|사업자|등록번호|전화|팩스|계좌/.test(l)) return;
    for (var i = 0; i + 2 < ns.length; i++) { var q = ns[i], u = ns[i + 1], a = ns[i + 2]; if (q > 0 && q < 100000 && u > 0 && a > 0 && Math.abs(q * u - a) <= Math.max(2, a * 0.01)) { f.items.push({ name: nm.slice(0, 40), qty: q, price: u, amt: a }); return; } }
  });
  if (f.items.length && !f.supply) { f.supply = f.items.reduce(function (s2, x) { return s2 + x.amt; }, 0); if (!f.tax) f.tax = Math.round(f.supply / 10); f.total = f.supply + f.tax; f.how = '품목 합으로 셈'; f.warn.push('공급가액을 품목 합으로 셈 — 확인'); }
  if (f.items.length && f.supply) { var sm = f.items.reduce(function (s2, x) { return s2 + x.amt; }, 0); if (Math.abs(sm - f.supply) > Math.max(10, f.supply * 0.01)) f.warn.push('품목 합 ' + sm.toLocaleString() + '원 ≠ 공급가액'); }
  // 품목 → 품목 목록(자재) 맞춤, 단가 변동(등록 단가·지난 명세서와 3% 넘게 다르면)
  var its = f.items.length ? L('item') : [], prev = f.items.length ? L('arch').filter(function (a) { return a.fOk && a.f && a.text !== t && (!f.vendor || a.f.vendor === f.vendor); }).sort(function (a, b) { return (b.f.date || '') > (a.f.date || '') ? 1 : -1; }) : [];
  f.items.forEach(function (it) {
    var nk = drNameKey(it.name).toUpperCase(), best = null, bs = 0;
    its.forEach(function (i) { var a = drNameKey(i.name).toUpperCase(), sc = 0; if (a.length >= 2 && nk.indexOf(a) >= 0) sc = a.length; if (i.code && nk.indexOf(String(i.code).toUpperCase()) >= 0) sc = 99; if (sc && f.vendor && i.vendor === f.vendor) sc += 5; if (sc > bs) { bs = sc; best = i; } });
    if (best) { it.item = best.id; it.code = best.code; }
    var was = 0, from = '';
    prev.some(function (a) { var p = (a.f.items || []).find(function (q) { return (it.item && q.item === it.item) || drNameKey(q.name) === drNameKey(it.name); }); if (p && p.price) { was = p.price; from = '지난 명세서 ' + (a.f.date || ''); return true; } });
    if (!was && best && best.price) { was = best.price; from = '등록 단가'; }
    if (was && Math.abs(it.price - was) > was * 0.03) { it.was = was; f.warn.push('단가 변동: ' + it.name + ' ' + it.price.toLocaleString() + '원 (' + from + ' ' + was.toLocaleString() + '원)'); }
  });
  if (f.date && f.date > today()) f.warn.push('일자가 오늘보다 뒤 (' + f.date + ') — 잘못 읽었을 수 있음');
  else if (f.date && dayDiff(f.date, today()) > 400) f.warn.push('1년 넘은 일자 (' + f.date + ')');
  if (!f.total) f.warn.push('합계 금액을 못 읽음');
  if (!f.vendor) f.warn.push('거래처 목록에 없는 곳' + (f.vname ? ' (' + f.vname + ')' : ''));
  return f;
}
function drPoMatch(f) {   // 연결할 발주서 추천: 같은 거래처의 진행 중 발주 → 품목 이름·금액 가까운 순
  return L('po').filter(function (p) { return (!f.vendor || p.vendor === f.vendor) && p.status !== 'draft'; }).map(function (p) {
    var amt = (p.lines || []).reduce(function (s, l) { return s + (l.qty || 0) * (l.price || 0); }, 0), sc = 0;
    if (f.vendor && p.vendor === f.vendor) sc += 3;
    if (p.status === 'sent' || p.status === 'part') sc += 2;
    if (f.supply && amt) sc += Math.max(0, 3 - Math.abs(amt - f.supply) / Math.max(1, f.supply) * 10);
    (f.items || []).forEach(function (it) { (p.lines || []).forEach(function (l) { var i = byId('item', l.item); if (it.item && l.item === it.item) sc += 3; else if (i && it.name.indexOf(i.name) >= 0) sc += 2; }); });
    return { p: p, amt: amt, sc: sc };
  }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 4);
}
