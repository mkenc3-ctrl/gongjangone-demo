// 팩토리ONE © 2026 이상호 — 기존 자료 자동 분류 (NAS에서 무엇을 올려도 알아서 나눔)
// 근거 세 가지를 점수로 합침: ① NAS 폴더 위치(01_공용…06_보안, 폴더 이름 낱말) ② 파일 이름 ③ 서류 속 글자(글자 읽기 뒤 다시 분류)
// 정하는 것: 분류·보안 등급·관련 직원·서류 날짜. 점수가 낮으면 「확인 필요」. 사람이 고치면 그 뒤로 자동으로 바꾸지 않음. AI 아님(낱말 규칙).
'use strict';
var AA_KW = {   // [낱말, 무게]
  hr: [['근로계약', 4], ['근로 계약', 4], ['이력서', 4], ['사직서', 4], ['입사', 2], ['퇴사', 2], ['인사', 1], ['연봉', 3], ['재직증명', 4], ['경력증명', 4], ['인사기록', 4], ['채용', 2]],
  pay: [['급여', 4], ['임금', 3], ['근태', 4], ['출근', 2], ['퇴근', 2], ['노무', 2], ['4대보험', 3], ['보험료', 2], ['명세서', 1], ['연장근로', 3], ['연차', 3], ['원천징수', 4], ['상여', 2], ['퇴직금', 4]],
  fw: [['외국인', 4], ['비자', 4], ['체류', 4], ['고용허가', 5], ['여권', 4], ['외국인등록', 5], ['출입국', 4], ['E-9', 5], ['E9', 3], ['사업장 변경', 3], ['재고용', 3]],
  safe: [['안전', 3], ['교육일지', 4], ['안전교육', 5], ['TBM', 4], ['MSDS', 5], ['물질안전', 5], ['위험성평가', 5], ['건강검진', 4], ['보호구', 3], ['산업재해', 4], ['소방', 3], ['중대재해', 5]],
  qc: [['검사', 3], ['성적서', 4], ['밀시트', 5], ['MILL SHEET', 5], ['부적합', 5], ['NCR', 4], ['교정', 3], ['측정', 2], ['초도품', 4], ['품질', 3], ['공차', 2], ['FAI', 3], ['ISIR', 4], ['시정조치', 4]],
  eq: [['설비', 4], ['점검표', 3], ['수리', 3], ['정비', 3], ['기계', 1], ['예방보전', 5], ['고장', 3], ['CNC', 1], ['MCT', 1], ['윤활', 3]],
  cust: [['견적', 4], ['계약서', 3], ['거래처', 3], ['수주', 4], ['발주서', 3], ['구매주문', 3], ['PO', 1], ['납품', 2], ['단가', 2], ['협약', 2]],
  buy: [['세금계산서', 5], ['거래명세', 5], ['영수증', 4], ['구매', 2], ['입고', 2], ['청구서', 3], ['카드매출', 4], ['공급가액', 3], ['부가세', 2]],
  cert: [['사업자등록', 5], ['공장등록', 5], ['ISO', 4], ['인증서', 4], ['허가증', 4], ['등록증', 2], ['면허', 3], ['방산업체', 3], ['지정서', 3], ['KS', 2], ['AS9100', 5]],
  dwg: [['도면', 5], ['작업표준', 5], ['DWG', 5], ['DXF', 5], ['STEP', 2], ['도번', 4], ['REV', 2], ['사양서', 4], ['공정도', 3], ['가공조건', 4], ['NC 프로그램', 4]]
};
var AA_DIR = [   // NAS 폴더 이름 → 분류 가산점·등급
  [/01_?공용|공용|양식|교육자료|공지/, { etc: 2, cert: 2, safe: 1 }, '4'],
  [/02_?경영지원|경영지원|인사|급여|총무|경리|회계/, { hr: 3, pay: 3, fw: 2, cust: 2, buy: 3 }, '3'],
  [/03_?생산|생산|작업지시|설비/, { eq: 3, safe: 2, dwg: 1 }, '3'],
  [/04_?품질|품질|검사|성적서/, { qc: 6 }, '3'],
  [/05_?기술자료|기술자료|도면|사양/, { dwg: 7 }, '2'],
  [/06_?보안|보안/, { safe: 1, cert: 1 }, '2'],
  [/99_?보존|보존/, {}, '']
];
var AA_LV2 = /대외비|기술자료|방산\s*기술|국방|군\s*납품|사양서|시험\s*성적|(?<!근로\s?)계약서|도면|CONFIDENTIAL/i;
var AA_LV1 = /군사\s*기밀|[ⅡⅢ2-3]\s*급\s*비밀|비밀\s*(문서|등급|취급)|SECRET/i;
function aaNorm(s) { return (s || '').toUpperCase(); }
function aaDate(s) {
  var m = s.match(/(20\d{2})\s*[-._년\/]\s*(\d{1,2})\s*[-._월\/]\s*(\d{1,2})/) || s.match(/(20\d{2})(\d{2})(\d{2})/);
  if (!m) { m = s.match(/(?<![\d,.\-])([23]\d)\s*[.\/]\s*(\d{1,2})\s*[.\/]\s*(\d{1,2})(?![\d,])/); if (m) m[1] = '20' + m[1]; }   // 26.12.03 처럼 두 자리 해
  if (!m) return '';
  var mo = +m[2], d = +m[3]; if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  return m[1] + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
}
function arAuto(name, path, text) {
  var nm = aaNorm(name), pth = aaNorm(path), tx = aaNorm((text || '').slice(0, 8000)), txs = tx.replace(/\s+/g, ''), sc = {}, why = [], lv = '';
  Object.keys(AA_KW).forEach(function (c) {
    sc[c] = 0;
    AA_KW[c].forEach(function (k) {
      var w = k[1], kk = k[0].toUpperCase();
      if (nm.indexOf(kk) >= 0) sc[c] += w * 2;
      if (tx) { var n = Math.max(tx.split(kk).length, txs.split(kk.replace(/\s+/g, '')).length) - 1; if (n) sc[c] += w * Math.min(n, 3) * 0.6; }
    });
  });
  // 서류 제목 줄 (스캔·사진에서 맨 위 몇 줄): 서식 이름이 나오면 크게 가산 — 「거래명세표」「검사성적서」「근로계약서」 등
  var head = aaNorm((text || '').split(/\n/).map(function (l) { return l.replace(/\s+/g, ''); }).filter(function (l) { return l.length >= 2; }).slice(0, 4).join(' ')), docT = '';
  if (head) Object.keys(AA_KW).forEach(function (c) { AA_KW[c].forEach(function (k) { var kk = k[0].toUpperCase().replace(/\s+/g, ''); if (k[1] >= 4 && head.indexOf(kk) >= 0) { sc[c] += k[1] * 3; if (!docT) docT = k[0]; } }); });
  if (docT) why.push('서류 제목 「' + docT + '」');
  AA_DIR.forEach(function (d) { if (d[0].test(path || '')) { Object.keys(d[1]).forEach(function (c) { sc[c] = (sc[c] || 0) + d[1][c] * 2; }); if (d[2] && (!lv || d[2] < lv)) lv = d[2]; why.push('NAS 폴더'); } });
  // 사업자번호가 거래처 목록에 있으면: 매입처 → 구매 서류, 매출처 → 거래처·계약
  (text || '').replace(/\s/g, '').replace(/(\d{3}-\d{2}-\d{5})/g, function (b) { var c = L('cust').find(function (x) { return (x.bizno || '').replace(/\s/g, '') === b; }); if (c) { if (c.kind === '매입' || c.kind === '외주') { sc.buy += 8; why.push('매입처 사업자번호'); } else sc.cust += 4; } return b; });
  if (/공급가액/.test(tx) && /세액/.test(tx)) { sc.buy += 6; }
  // 사람이 전에 고친 분류 (같은 서식 제목·거래처 사업자번호·폴더·파일 이름 모양)
  var lm = S.cfg.arLearn || {}, lh = 0;
  aaSigs(name, path, text).forEach(function (k) { var o = lm[k]; if (!o) return; Object.keys(o).forEach(function (c) { var w = (k[0] === 'b' || k[0] === 'h' ? 9 : 6) * Math.min(o[c], 3); sc[c] = (sc[c] || 0) + w; lh += w; }); });
  if (lh) why.push('전에 고친 분류');
  var cats = arCats().map(function (c) { return c[0]; }).filter(function (c) { return c !== 'etc'; });
  var rank = cats.map(function (c) { return [c, sc[c] || 0]; }).sort(function (a, b) { return b[1] - a[1]; });
  var cat = rank[0][1] >= 3 ? rank[0][0] : 'etc', top = rank[0][1], gap = top - rank[1][1];
  if (cat !== 'etc') why.push((nm && AA_KW[cat].some(function (k) { return nm.indexOf(k[0].toUpperCase()) >= 0; })) ? '파일 이름' : (tx ? '서류 글자' : 'NAS 폴더'));
  // 보안 등급: 폴더 등급 → 분류 기본값, 글자에 대외비·기술자료 표시가 있으면 2등급, 비밀 표시는 1등급 경고
  var all = nm + ' ' + pth + ' ' + tx, lv1 = AA_LV1.test(all);
  if (!lv) lv = (typeof LV_DEF !== 'undefined' && LV_DEF[cat]) || '3';
  if (AA_LV2.test(all) && lv > '2') { lv = '2'; why.push('대외비 표시'); }
  if (/\d{6}\s*-\s*[1-4]\d{6}/.test(text || '') && lv > '3') lv = '3';
  // 직원: 이름(2자 이상)이 파일 이름·폴더·글자에 있으면 (여러 명이면 이름·폴더에 있는 사람 먼저)
  var st = '', act = activeStaff().filter(function (s) { return s.name && s.name.length >= 2; });
  var hitN = act.filter(function (s) { return (name + ' ' + path).indexOf(s.name) >= 0; });
  var hitT = text ? act.filter(function (s) { return s.name.length >= 3 && text.indexOf(s.name) >= 0; }) : [];
  if (hitN.length === 1) st = hitN[0].id; else if (!hitN.length && hitT.length === 1) st = hitT[0].id;
  if (st && ['hr', 'pay', 'fw', 'safe', 'etc'].indexOf(cat) < 0 && !hitN.length) st = '';   // 품질·거래 서류에 이름이 스친 것은 직원 서류로 보지 않음
  if (st) why.push('직원 이름');
  var date = aaDate(name) || aaDate(path || '') || aaDate(text || '');
  var conf = cat === 'etc' || top < 5 || gap < 2 ? 'low' : 'ok';
  return { doc: docT, cat: cat, lv: lv, staff: st, date: date, conf: conf, lv1: lv1, score: top, why: Array.from(new Set(why)).join('·') };
}
function arAutoTag(x) {
  if (!x.auto || x.fixed) return '';
  if (x.lv1) return ' <span class="tag bad" style="font-size:11px" title="비밀 표시가 있음 — 팩토리ONE·NAS에 두지 않는 자료일 수 있음">비밀 의심</span>';
  return x.conf === 'low' ? ' <span class="tag warn" style="font-size:11px" title="자동 분류 점수가 낮음">확인 필요</span>' : ' <span class="tag" style="font-size:11px" title="' + esc(x.why || '') + '">자동</span>';
}
function arNeedCheck(x) { return x.auto && !x.fixed && (x.conf === 'low' || x.lv1); }
function arReclass(x) {   // 글자 읽기 뒤: 사람이 안 고친 자동 분류만 다시
  if (!x.auto || x.fixed) return;
  var r = arAuto(x.name, x.path || '', x.text || '');
  if (r.score >= (x.score || 0)) { x.cat = r.cat; x.lv = r.lv; if (r.staff) x.staff = r.staff; if (!x.dateFile && r.date) x.date = r.date; x.conf = r.conf; x.score = r.score; x.why = r.why; if (r.doc) x.doc = r.doc; }
  if (r.lv1) x.lv1 = true;
}
function aaBlindName(n) { return /^(scan|스캔|img|image|dsc|kakaotalk|photo|사진|문서|document|cam|복사본|\d+)[\s_\-\d.()]*\./i.test(n || ''); }

// 사람이 고친 분류를 기억 → 다음부터 같은 서식·거래처·폴더·이름 모양이면 그 분류로 (이 기기 S.cfg.arLearn, 외부 전송 없음)
function aaSigs(name, path, text) {
  var s = [], t = text || '', mine = (S.co.bizno || '').replace(/\s/g, '');
  var h = t.split(/\n/).map(function (l) { return l.replace(/[\s\d.,:;\-_/()|\[\]]+/g, ''); }).filter(function (l) { return l.length >= 3 && l.length <= 20; })[0];
  if (h) s.push('h:' + h);
  (t.replace(/\s/g, '').match(/\d{3}-\d{2}-\d{5}/g) || []).forEach(function (b) { if (b !== mine) s.push('b:' + b); });
  var d = String(path || '').split(/[\\/]/).filter(Boolean); d.pop(); if (d.length) s.push('d:' + d[d.length - 1]);
  var nm = String(name || '').replace(/\.[^.]+$/, ''), nk = nm.replace(/[\d\s_\-.()]+/g, '');
  if (nk.length >= 3 && !aaBlindName(nm + '.x')) s.push('n:' + nk);
  return Array.from(new Set(s)).slice(0, 6);
}
function aaLearn(x, cat) {
  var m = S.cfg.arLearn = S.cfg.arLearn || {};
  aaSigs(x.name || x.title, x.path, x.text).forEach(function (k) { var o = m[k] || (m[k] = {}); o[cat] = (o[cat] || 0) + 1; });
  var ks = Object.keys(m); if (ks.length > 3000) ks.slice(0, ks.length - 3000).forEach(function (k) { delete m[k]; });
  // 아직 사람이 안 본 애매한 자료는 바로 다시 나눔
  var n = 0; L('arch').forEach(function (a) { if (a.id !== x.id && a.auto && !a.fixed && a.conf === 'low') { var c0 = a.cat; a.score = 0; arReclass(a); if (a.cat !== c0) { put('arch', a); n++; } } });
  if (n) toast('고친 분류를 배웠습니다. 비슷한 자료 ' + n + '건도 다시 나눴습니다');
}
function aaLearnCount() { return Object.keys(S.cfg.arLearn || {}).length; }
