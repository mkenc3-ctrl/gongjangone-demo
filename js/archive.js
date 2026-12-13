// 팩토리ONE © 2026 이상호 — 기존 자료 올리기 (스캔·사진·문서 보관함)
// 종이 서류를 휴대폰으로 찍거나 스캔한 파일·PDF·엑셀·한글 파일을 분류해 보관한다.
// 파일은 이 기기 IndexedDB(gongjangone-files)에, 목록(분류·제목·날짜·직원)은 S.r.arch 에 저장. 밖으로 보내지 않음.
// 고객사 도면·대외비 원본은 여기 올리지 않음 → 「대외비 문서 대장」에 목록만.
'use strict';
var AR = { cat: '', q: '', y: '', pend: [], url: null };
var AR_CATS = [
  ['hr', '근로계약·인사', '근로계약서, 이력서, 사직서, 인사 발령'],
  ['pay', '급여·근태', '급여대장, 근태표, 노무사 자료, 4대보험'],
  ['fw', '외국인·비자', '외국인등록증 사본, 고용허가, 체류 연장 서류'],
  ['safe', '안전·교육', '안전교육 일지, TBM, MSDS, 위험성평가, 건강검진'],
  ['qc', '품질·검사', '검사성적서, 밀시트, 부적합 보고, 교정 성적서'],
  ['eq', '설비·점검', '설비 점검표, 수리 내역, 설비 사양서'],
  ['cust', '거래처·계약', '계약서, 견적서, 거래처 등록증'],
  ['buy', '구매·세금계산서', '세금계산서, 거래명세서, 영수증'],
  ['cert', '인증·허가', '사업자등록증, 공장등록, ISO·방산 인증, 허가증'],
  ['etc', '기타', '분류하기 어려운 것']
];
var AR_GUESS = [
  ['hr', /근로계약|계약서.*(직원|근로)|이력서|사직|인사|입사|퇴사|연봉/], ['pay', /급여|임금|근태|출근|퇴근|노무|4대|보험료|명세/],
  ['fw', /외국인|비자|체류|고용허가|여권|등록증.*외국/], ['safe', /안전|교육|TBM|MSDS|위험성|건강검진|보호구/i],
  ['qc', /검사|성적서|밀시트|mill|부적합|NCR|교정|측정/i], ['eq', /설비|점검|수리|정비|기계/], ['cust', /견적|계약|거래처|수주|발주서/],
  ['buy', /세금계산서|명세서|영수증|구매|입고/], ['cert', /사업자|공장등록|ISO|인증|허가|등록증/i], ['dwg', /도면|작업표준|dwg/i]
];
function arCats() { return AR_CATS.slice(0, -1).concat([['dwg', '도면·작업표준', '도면, 작업표준서, 공정 조건'], AR_CATS[AR_CATS.length - 1]]); }
function arCat(k) { return arCats().find(function (c) { return c[0] === k; }) || (k === 'dwg' ? ['dwg', '도면·작업표준', ''] : AR_CATS[AR_CATS.length - 1]); }

/* ---------- 파일 저장 (IndexedDB) ---------- */
var AR_DB = null;
function arDb() {
  if (AR_DB) return Promise.resolve(AR_DB);
  return new Promise(function (ok, no) {
    var q = indexedDB.open('gongjangone-files', 1);
    q.onupgradeneeded = function () { q.result.createObjectStore('f'); };
    q.onsuccess = function () { AR_DB = q.result; ok(AR_DB); };
    q.onerror = function () { no(q.error); };
  });
}
function arPut(k, v) { return arDb().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('f', 'readwrite'); t.objectStore('f').put(v, k); t.oncomplete = function () { ok(); }; t.onerror = function () { no(t.error); }; }); }); }
function arGet(k) { return arDb().then(function (d) { return new Promise(function (ok, no) { var q = d.transaction('f').objectStore('f').get(k); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { no(q.error); }; }); }); }
function arDel(k) { return arDb().then(function (d) { return new Promise(function (ok) { var t = d.transaction('f', 'readwrite'); t.objectStore('f').delete(k); t.oncomplete = function () { ok(); }; }); }); }

/* ---------- 사진 줄이기·미리보기 그림 ---------- */
function arImg(file) { return new Promise(function (ok, no) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = u; }); }
function arShrink(im, max, q) {
  var s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
  var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
  return new Promise(function (ok) { c.toBlob(function (b) { ok(b); }, 'image/jpeg', q || 0.85); });
}
function arKind(f) { var n = (f.name || '').toLowerCase(); return /^image\//.test(f.type) ? 'img' : /pdf$/.test(n) ? 'pdf' : /xlsx?$|csv$/.test(n) ? 'xls' : /hwpx?$/.test(n) ? 'hwp' : /docx?$/.test(n) ? 'doc' : 'file'; }
function arSize(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB'; }

/* ---------- 화면 ---------- */
V.archive = function (arg) {
  var a = (arg || '').split('/');
  if (a[0] === 'v' && a[1]) return arView(a[1]);
  var all = L('arch'), list = all.filter(function (x) {
    return (!AR.cat || (AR.cat === '_chk' ? arNeedCheck(x) : x.cat === AR.cat)) && (!AR.y || (x.date || '').slice(0, 4) === AR.y) &&
      (!AR.q || (x.title + ' ' + (x.memo || '') + ' ' + (x.staff ? staffName(x.staff) : '') + ' ' + x.name + ' ' + (x.text || '')).toLowerCase().indexOf(AR.q.toLowerCase()) >= 0);
  }).sort(function (x, y) { return (y.date || '') < (x.date || '') ? -1 : 1; });
  var years = Array.from(new Set(all.map(function (x) { return (x.date || '').slice(0, 4); }).filter(Boolean))).sort().reverse();
  var h = '<div class="card arup" id="arDrop" style="border:2px dashed #9AA6B2;text-align:center;padding:20px">' +
    '<div style="font-size:18px;font-weight:700;margin-bottom:6px">종이 서류·스캔 파일·사진을 여기에 올리세요</div>' +
    '<div class="sub" style="margin-bottom:12px">여러 개를 한꺼번에 올릴 수 있습니다. 사진은 자동으로 줄여 저장합니다(글자는 읽을 수 있게). PDF·엑셀·한글·워드 파일도 됩니다. 한 파일 30MB까지.</div>' +
    '<div class="row" style="justify-content:center"><label class="btn pri" style="cursor:pointer">' + ic('plus') + '사진 찍기<input type="file" accept="image/*" capture="environment" multiple hidden onchange="arPick(this.files)"></label>' +
    '<label class="btn" style="cursor:pointer">' + ic('down') + '파일 고르기<input type="file" multiple hidden accept="image/*,.pdf,.xls,.xlsx,.csv,.hwp,.hwpx,.doc,.docx,.txt" onchange="arPick(this.files)"></label>' +
    '<label class="btn" style="cursor:pointer" title="NAS 폴더를 통째로 고르면 폴더 위치·파일 이름·서류 글자로 알아서 나눕니다">' + ic('layers') + 'NAS 폴더 통째로<input type="file" webkitdirectory multiple hidden onchange="arPick(this.files)"></label></div>' +
    '<div class="sub" style="margin-top:8px">무엇을 올려도 <b>알아서 분류</b>합니다 — NAS 폴더 위치·파일 이름·서류 속 글자로 분류·보안 등급·직원·날짜를 정하고, 애매하면 「확인 필요」로 모읍니다.</div>' +
    (secMode() ? '<div class="sub" style="margin-top:10px">보안 운영: 고객사 도면·대외비 원본은 올리지 마세요 → 「대외비 문서 대장」에 목록만 적습니다.</div>' : '') + '</div>';
  h += '<div class="tabs"><a class="' + (!AR.cat ? 'on' : '') + '" onclick="AR.cat=\'\';render()">전체 ' + all.length + '</a>' + arCats().map(function (c) {
    var n = all.filter(function (x) { return x.cat === c[0]; }).length;
    return '<a class="' + (AR.cat === c[0] ? 'on' : '') + '" title="' + esc(c[2]) + '" onclick="AR.cat=\'' + c[0] + '\';render()">' + c[1] + (n ? ' ' + n : '') + '</a>';
  }).join('') + (all.some(arNeedCheck) ? '<a class="' + (AR.cat === '_chk' ? 'on' : '') + '" style="color:#b45309" onclick="AR.cat=\'_chk\';render()">확인 필요 ' + all.filter(arNeedCheck).length + '</a>' : '') + '</div>';
  h += '<div class="row" style="margin-bottom:12px">' + inp('arQ', AR.q, { ph: '제목·직원·메모·서류 속 글자로 찾기', attr: ' style="max-width:260px" onkeydown="if(event.key===\'Enter\'){AR.q=this.value;render()}"' }) +
    '<button class="btn sm" onclick="AR.q=val(\'arQ\');render()">' + ic('search') + '찾기</button>' +
    '<select onchange="AR.y=this.value;render()" style="max-width:120px">' + sel(years.map(function (y) { return [y, y + '년']; }), AR.y, '모든 해') + '</select>' +
    (all.some(arNeedOcr) ? '<button class="btn sm" onclick="arOcrAll()" title="글자를 아직 안 읽은 사진·PDF를 차례로 읽습니다">' + ic('search') + '안 읽은 자료 글자 읽기 ' + all.filter(arNeedOcr).length + '</button>' : '') + '<span class="sub" id="arUse"></span><span class="sub" id="arOcrSt"></span><span style="flex:1"></span><button class="btn sm" onclick="arCsv()">' + ic('down') + '목록 엑셀(CSV)</button><button class="btn sm" onclick="arZip()">' + ic('down') + '전체 백업(zip)</button></div>';
  h += list.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px">' + list.slice(0, 400).map(arCard).join('') + '</div>' :
    empty(all.length ? '조건에 맞는 자료가 없습니다' : '아직 올린 자료가 없습니다. 위에서 사진을 찍거나 파일을 골라 보세요.');
  setTimeout(arAfter, 0);
  return { title: '기존 자료 올리기', html: h };
};
function arCard(x) {
  var c = arCat(x.cat), ico = { pdf: 'PDF', xls: '엑셀', hwp: '한글', doc: '워드', file: '파일' }[x.kind] || '파일';
  return '<div class="card" style="padding:8px;margin:0;cursor:pointer" onclick="go(\'archive/v/' + x.id + '\')">' +
    '<div style="height:130px;background:#EEF0F2;display:flex;align-items:center;justify-content:center;overflow:hidden;margin-bottom:6px">' +
    (x.kind === 'img' ? '<img data-th="' + x.id + '" style="max-width:100%;max-height:130px" alt="">' : '<b style="font-size:20px;color:#4A5563">' + ico + '</b>') + '</div>' +
    '<div style="font-weight:700;font-size:14px;line-height:1.3;word-break:break-all">' + esc(x.title) + '</div>' +
    '<div class="sub" style="font-size:12px">' + esc(c[1]) + ' · ' + esc(x.date || '') + (x.staff ? ' · ' + esc(staffName(x.staff)) : '') + (x.pages > 1 ? ' · ' + x.pages + '장' : '') + (secMode() ? ' ' + secLvTag(x) : '') + arAutoTag(x) + '</div>' + arHit(x) + '</div>';
}
function arAfter() {
  document.querySelectorAll('img[data-th]').forEach(function (im) { arGet('t:' + im.dataset.th).then(function (b) { if (b) im.src = URL.createObjectURL(b); }); });
  var dz = document.getElementById('arDrop');
  if (dz) {
    dz.ondragover = function (e) { e.preventDefault(); dz.style.background = '#F1F5F9'; };
    dz.ondragleave = function () { dz.style.background = ''; };
    dz.ondrop = function (e) { e.preventDefault(); dz.style.background = ''; arPick(e.dataTransfer.files); };
  }
  var u = document.getElementById('arUse');
  if (u && navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (e) { u.textContent = '이 기기 사용 ' + arSize(e.usage || 0) + (e.quota ? ' / 여유 ' + arSize(e.quota - (e.usage || 0)) : ''); });
}

/* ---------- 올리기: 고르면 분류 창 ---------- */
function arPick(files, preStaff) {
  var fs = Array.from(files || []).filter(function (f) { if (f.size > 30 * 1048576) { toast(f.name + ': 30MB가 넘어 뺐습니다'); return false; } return true; });
  if (!fs.length) return;
  AR.pend = fs;
  AR.auto = fs.map(function (f) { return arAuto(f.name, (f.webkitRelativePath || '').replace(/[^\/]*$/, ''), ''); });
  if (AR.force) { AR.auto.forEach(function (a) { a.cat = AR.force; a.conf = 'ok'; a.why = '명세서 처리함에서 올림'; }); AR.force = ''; }
  var many = fs.length > 1 || fs.some(function (f) { return f.webkitRelativePath; });
  var guessTxt = fs.map(function (f) { return f.name; }).join(' '), g = AR.auto[0].cat;
  var st = preStaff || AR.auto[0].staff || '';
  var d0 = AR.auto[0].date ? [0].concat(AR.auto[0].date.split('-')) : (guessTxt.match(/(20\d{2})[-._]?(\d{2})[-._]?(\d{2})/) || []), dd = d0.length ? d0[1] + '-' + d0[2] + '-' + d0[3] : (fs[0].lastModified ? new Date(fs[0].lastModified).toISOString().slice(0, 10) : today());
  var imgs = fs.filter(function (f) { return /^image\//.test(f.type); }).length;
  modal('<h2>' + ic('down') + '자료 ' + fs.length + '개 올리기</h2>' +
    '<div class="sub" style="margin-bottom:8px">' + fs.slice(0, 8).map(function (f) { return esc(f.name) + ' (' + arSize(f.size) + ')'; }).join('<br>') + (fs.length > 8 ? '<br>외 ' + (fs.length - 8) + '개' : '') + '</div>' +
    (many ? arAutoBox(fs) : '') +
    '<div class="fl" id="arMan"' + (many ? ' style="display:none"' : '') + '>' +
    fld('분류', '<select id="arC" onchange="var l=document.getElementById(\'arLv\');if(l)l.value=LV_DEF[this.value]||\'3\';var n=document.getElementById(\'arNas\');if(n)n.value=nasPath(this.value)">' + sel(arCats().map(function (c) { return [c[0], c[1] + ' — ' + c[2]]; }), g) + '</select>', { req: 1, cls: 'wf' }) +
    fld('제목', inp('arT', fs.length === 1 ? fs[0].name.replace(/\.[^.]+$/, '') : '', { ph: fs.length > 1 ? '비우면 파일 이름을 제목으로' : '' }), { cls: 'wf' }) +
    fld('서류 날짜', inp('arD', dd, { type: 'date' })) +
    fld('관련 직원 (있으면)', '<select id="arS">' + sel(activeStaff().map(function (s) { return [s.id, s.name + ' (' + s.no + ')']; }), st, '없음') + '</select>') +
    (imgs > 1 ? fld('사진 묶기', '<label class="chk"><input type="checkbox" id="arJ"> 사진 ' + imgs + '장을 서류 한 건으로 묶기 (여러 쪽짜리 서류)</label>', { cls: 'wf' }) : '') +
    secPickFields(g) +
    fld('메모', inp('arM', '', { ph: '예) 2019년 입사 때 원본, 캐비닛 2번 칸' }), { cls: 'wf' }) +
    fld('글자 읽기', '<label class="chk"><input type="checkbox" id="arO" checked> 올린 뒤 사진·PDF 속 글자를 읽어 찾기에 쓰기 (이 PC 안에서 읽음, 장당 수 초)</label>', { cls: 'wf' }) +
    '</div><div class="note">주민등록번호가 보이는 서류는 사진에서 뒷자리를 가리고 찍는 것을 권장합니다. 파일은 이 기기에만 저장됩니다.</div>' +
    '<div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn" onclick="closeModal()">닫기</button><button class="btn pri" id="arGo" onclick="arSave()">' + ic('check') + '올리기</button></div>');
}
function arSave() {
  var fs = AR.pend, cat = val('arC'), title = val('arT').trim(), date = val('arD') || today(), staff = val('arS'), memo = val('arM').trim(), lv = val('arLv'), nas = (val('arNas') || '').trim(), useAuto = !!(document.getElementById('arA') || {}).checked;
  if (useAuto && AR.auto.some(function (a) { return a.lv1; }) && !confirm('「비밀·군사기밀」 표시가 보이는 자료가 있습니다. 1등급(비밀)은 팩토리ONE·NAS에 두지 않는 것이 원칙입니다. 그래도 올릴까요? (「확인 필요」로 표시됩니다)')) return;
  var join = document.getElementById('arJ') && document.getElementById('arJ').checked, doOcr = !!(document.getElementById('arO') || {}).checked, newIds = [];
  if (secMode() && (cat === 'dwg' || fs.some(function (f) { return /대외비|도면|dwg|도번/i.test(f.name); })) && !confirm('파일 이름에 「대외비·도면」이 있습니다. 고객사 도면·대외비 원본은 이 보관함에 올리지 않는 것이 원칙입니다. 그래도 올릴까요?')) return;
  var b = document.getElementById('arGo'); if (b) { b.disabled = true; b.textContent = '저장하는 중…'; }
  var groups = join ? [fs.filter(function (f) { return /^image\//.test(f.type); })].concat(fs.filter(function (f) { return !/^image\//.test(f.type); }).map(function (f) { return [f]; })) : fs.map(function (f) { return [f]; });
  var n = 0;
  groups.reduce(function (p, g) {
    return p.then(function () {
      var id = uid('ar'), kind = arKind(g[0]), parts = [], A = AR.auto[fs.indexOf(g[0])] || {}, rp = (g[0].webkitRelativePath || '').replace(/[^\/]*$/, ''), single = !useAuto;
      return g.reduce(function (pp, f, k) {
        return pp.then(function () {
          if (kind !== 'img') return arPut('f:' + id + ':' + k, f).then(function () { parts.push({ name: f.name, type: f.type, size: f.size }); });
          return arImg(f).then(function (im) {
            return arShrink(im, 2400, 0.85).then(function (big) {
              return arPut('f:' + id + ':' + k, big).then(function () { parts.push({ name: f.name.replace(/\.[^.]+$/, '') + '.jpg', type: 'image/jpeg', size: big.size }); return k ? null : arShrink(im, 360, 0.7).then(function (th) { return arPut('t:' + id, th); }); });
            });
          });
        });
      }, Promise.resolve()).then(function () {
        var ac = single ? cat === A.cat : true;   // 한 건 올리기에서 추천 분류 그대로면 자동으로 봄 (글자 읽은 뒤 다시 나눔)
        put('arch', { id: id, cat: single ? cat : A.cat, title: title && (groups.length === 1 || join) ? title : (title ? title + ' ' : '') + g[0].name.replace(/\.[^.]+$/, ''), date: single ? date : (A.date || (g[0].lastModified ? new Date(g[0].lastModified).toISOString().slice(0, 10) : today())), staff: single ? staff : A.staff, memo: memo,
          lv: (single ? lv : A.lv) || undefined, nas: (single ? nas : (rp ? nasRoot() + '\\' + rp.slice(Math.max(0, rp.search(/(^|\/)\d\d_/))).replace(/^\//, '').replace(/\//g, '\\').replace(/\\$/, '') : nasPath(A.cat))) || undefined, path: rp || undefined,
          auto: ac || undefined, conf: ac ? A.conf : undefined, score: ac ? A.score : undefined, why: ac ? A.why : undefined, lv1: A.lv1 || undefined, dateFile: !!aaDate(g[0].name) || undefined,
          kind: kind, name: g[0].name, pages: parts.length, size: parts.reduce(function (s, x) { return s + x.size; }, 0), parts: parts });
        chg('arch', id, '기존 자료 올림', arCat(single ? cat : A.cat)[1] + (ac ? ' (자동 분류)' : '')); newIds.push(id); n++;
      });
    });
  }, Promise.resolve()).then(function () { closeModal(); AR.pend = []; toast(n + '건 올렸습니다' + (doOcr ? ' · 글자를 읽는 중입니다' : '')); render(); if (doOcr) arOcrQueue(newIds); })
    .catch(function (e) { toast('저장하지 못했습니다: ' + (e && e.message || e)); if (b) { b.disabled = false; b.textContent = '올리기'; } });
}

/* ---------- 보기·고치기 ---------- */
function arView(id) {
  var x = byId('arch', id); if (!x || x.del) return { title: '기존 자료', html: empty('없는 자료입니다') };
  var c = arCat(x.cat), h = '<div class="card"><div class="row" style="justify-content:space-between"><div><h3 style="margin:0">' + esc(x.title) + '</h3>' +
    '<div class="sub">' + esc(c[1]) + ' · 서류 날짜 ' + esc(x.date || '') + (x.staff ? ' · 직원 <a style="cursor:pointer" onclick="go(\'staff/' + x.staff + '\')">' + esc(staffName(x.staff)) + '</a>' : '') + ' · ' + x.pages + '개 파일 · ' + arSize(x.size || 0) + ' · 올린 날 ' + (x.at || '').slice(0, 10) + '</div>' +
    (x.memo ? '<div style="margin-top:4px">' + esc(x.memo) + '</div>' : '') + (x.auto && !x.fixed ? '<div class="sub" style="margin-top:4px">자동 분류' + (x.doc ? ' · 서류 종류 「' + esc(x.doc) + '」' : '') + (x.why ? ' · 근거: ' + esc(x.why) : '') + arAutoTag(x) + ' — 틀리면 「고치기」</div>' : '') + (secMode() ? '<div style="margin-top:4px">' + secLvTag(x) + (x.nas ? ' <span class="sub">원본 NAS: ' + esc(x.nas) + '</span>' : '') + '</div>' : '') + '</div>' +
    '<div class="row"><button class="btn sm" onclick="arEdit(\'' + id + '\')">' + ic('pen') + '고치기</button><button class="btn sm" onclick="arDown(\'' + id + '\')">' + ic('down') + '내려받기</button><button class="btn sm" onclick="arPrint()">' + ic('print') + '인쇄</button><button class="btn sm" onclick="arRemove(\'' + id + '\')">' + ic('x') + '지우기</button></div></div></div>';
  h += '<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">' + ic('search') + '서류 속 글자' + (x.ocrAt ? ' <span class="sub">(' + x.ocrAt.slice(0, 10) + ' 읽음 · 틀린 글자가 있을 수 있음)</span>' : '') + '</h3>' +
    (x.kind === 'img' || x.kind === 'pdf' ? '<button class="btn sm" onclick="arOcrQueue([\'' + id + '\'])">' + ic('search') + (x.ocrAt ? '다시 읽기' : '글자 읽기') + '</button>' + aiArchBtn(x) : '') + '</div>' +
    (x.text ? '<pre style="white-space:pre-wrap;max-height:220px;overflow:auto;background:#F6F7F8;padding:10px;margin:8px 0 0;font:inherit;font-size:14px">' + arMark(esc(x.text)) + '</pre>' : '<div class="sub" style="margin-top:6px">' + (x.kind === 'img' || x.kind === 'pdf' ? '아직 안 읽었습니다. 「글자 읽기」를 누르면 서류 속 글자로도 찾을 수 있습니다.' : '사진·PDF만 글자를 읽습니다.') + '</div>') + '</div>';
  h += '<div id="arBody">' + (x.parts || []).map(function (p, k) { return '<div class="card" style="text-align:center;padding:8px" data-k="' + k + '"><div class="sub">불러오는 중…</div></div>'; }).join('') + '</div>';
  setTimeout(function () { arLoad(x); }, 0);
  if (x.staff && typeof piLog === 'function') piLog(x.staff, '기존 자료 열람: ' + x.title);   // 직원 서류는 열람 기록
  return { title: '기존 자료', html: h, back: 'archive' };
}
function arLoad(x) {
  (x.parts || []).forEach(function (p, k) {
    arGet('f:' + x.id + ':' + k).then(function (b) {
      var el = document.querySelector('#arBody [data-k="' + k + '"]'); if (!el) return;
      if (!b) { el.innerHTML = '<div class="sub">파일이 이 기기에 없습니다 (다른 기기에서 올렸거나 브라우저 저장소가 지워짐)</div>'; return; }
      var u = URL.createObjectURL(b);
      if (/^image\//.test(p.type)) el.innerHTML = '<img src="' + u + '" style="max-width:100%;height:auto" alt="' + esc(p.name) + '">';
      else if (/pdf$/i.test(p.name)) el.innerHTML = '<iframe src="' + u + '" style="width:100%;height:78vh;border:0"></iframe>';
      else el.innerHTML = '<div style="padding:24px"><b>' + esc(p.name) + '</b> <span class="sub">(' + arSize(p.size) + ')</span><div class="sub" style="margin:8px 0">이 파일은 화면에서 바로 못 엽니다. 내려받아 한글·엑셀에서 여세요.</div><a class="btn pri" href="' + u + '" download="' + esc(p.name) + '">' + ic('down') + '내려받기</a></div>';
    });
  });
}
function arDown(id) {
  var x = byId('arch', id);
  (x.parts || []).forEach(function (p, k) { arGet('f:' + id + ':' + k).then(function (b) { if (!b) return; var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (x.parts.length > 1 ? x.title + '_' + (k + 1) + '_' : '') + p.name; a.click(); }); });
}
function arPrint() {
  var imgs = Array.from(document.querySelectorAll('#arBody img')).map(function (i) { return '<img src="' + i.src + '" style="width:100%;page-break-after:always">'; }).join('');
  if (!imgs) { var f = document.querySelector('#arBody iframe'); if (f) { try { f.contentWindow.print(); } catch (e) { toast('내려받아 인쇄하세요'); } } else toast('인쇄할 그림이 없습니다'); return; }
  var w = window.open(''); if (!w) { toast('새 창이 막혀 있습니다'); return; }
  w.document.write('<html><head><title>인쇄</title><style>@page{margin:8mm}body{margin:0}</style></head><body>' + imgs + '</body></html>'); w.document.close(); setTimeout(function () { w.print(); }, 400);
}
function arEdit(id) {
  var x = byId('arch', id);
  modal('<h2>자료 고치기</h2><div class="fl">' + fld('분류', '<select id="aeC">' + sel(arCats().map(function (c) { return [c[0], c[1]]; }), x.cat) + '</select>') +
    fld('서류 날짜', inp('aeD', x.date, { type: 'date' })) + fld('제목', inp('aeT', x.title), { cls: 'wf' }) +
    fld('관련 직원', '<select id="aeS">' + sel(L('staff').map(function (s) { return [s.id, s.name + ' (' + s.no + ')']; }), x.staff, '없음') + '</select>') +
    fld('메모', inp('aeM', x.memo || ''), { cls: 'wf' }) + '</div>' +
    '<div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn" onclick="closeModal()">닫기</button><button class="btn pri" onclick="arEditSave(\'' + id + '\')">저장</button></div>');
}
function arEditSave(id) {
  var x = byId('arch', id), oc = x.cat; x.cat = val('aeC'); x.date = val('aeD'); x.title = val('aeT').trim() || x.title; x.staff = val('aeS'); x.memo = val('aeM').trim(); x.fixed = true; x.lv1 = undefined;
  put('arch', x); if (oc !== x.cat && typeof aaLearn === 'function') aaLearn(x, x.cat); chg('arch', id, '기존 자료 고침'); closeModal(); render();
}
function arRemove(id) {
  var x = byId('arch', id); if (!confirm('「' + x.title + '」을(를) 지울까요? 이 기기에 저장된 파일도 지워지고 되살릴 수 없습니다.')) return;
  var ks = (x.parts || []).map(function (p, k) { return 'f:' + id + ':' + k; }).concat(['t:' + id]);
  Promise.all(ks.map(arDel)).then(function () { delRow('arch', id, '기존 자료 지움'); toast('지웠습니다'); go('archive'); });
}
function arCsv() {
  var rows = [['분류', '제목', '서류날짜', '직원', '파일수', '크기', '메모', '올린날']];
  L('arch').forEach(function (x) { rows.push([arCat(x.cat)[1], x.title, x.date, x.staff ? staffName(x.staff) : '', x.pages, arSize(x.size || 0), x.memo || '', (x.at || '').slice(0, 10)]); });
  csvDown('기존자료_목록_' + today(), rows);
}
function arZip() {
  var all = L('arch'); if (!all.length) { toast('올린 자료가 없습니다'); return; }
  toast('백업 파일을 만드는 중입니다…');
  var go2 = function () {
    var z = new JSZip(), used = {};
    Promise.all(all.map(function (x) {
      return Promise.all((x.parts || []).map(function (p, k) {
        return arGet('f:' + x.id + ':' + k).then(function (b) {
          if (!b) return;
          var base = arCat(x.cat)[1].replace(/[\\/:*?"<>|]/g, '_') + '/' + (x.date || '') + '_' + x.title.replace(/[\\/:*?"<>|]/g, '_') + (x.parts.length > 1 ? '_' + (k + 1) : '') + (p.name.match(/\.[^.]+$/) || [''])[0];
          var nm = base, i = 2; while (used[nm]) nm = base.replace(/(\.[^.]+)?$/, '(' + (i++) + ')$1'); used[nm] = 1;
          z.file(nm, b);
        });
      }));
    })).then(function () {
      z.file('목록.json', JSON.stringify(all, null, 1));
      return z.generateAsync({ type: 'blob' });
    }).then(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '기존자료_백업_' + today() + '.zip'; a.click(); });
  };
  if (window.JSZip) return go2();
  var s = document.createElement('script'); s.src = libUrl('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'); s.onload = go2; s.onerror = function () { toast('압축 도구를 불러오지 못했습니다 (인터넷 연결 확인)'); }; document.head.appendChild(s);
}
/* 직원 상세에 붙는 칸 */
function arStaffCard(s) {
  var xs = L('arch').filter(function (x) { return x.staff === s.id; }).sort(function (a, b) { return (b.date || '') < (a.date || '') ? -1 : 1; });
  return '<div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between"><h3 style="margin:0">' + ic('doc') + '올린 서류 ' + xs.length + '건</h3>' +
    '<label class="btn sm" style="cursor:pointer">' + ic('plus') + '서류 올리기<input type="file" multiple hidden accept="image/*,.pdf,.xls,.xlsx,.hwp,.hwpx,.doc,.docx" onchange="arPick(this.files,\'' + s.id + '\')"></label></div>' +
    (xs.length ? '<table class="t" style="margin-top:8px"><tbody>' + xs.map(function (x) { return '<tr style="cursor:pointer" onclick="go(\'archive/v/' + x.id + '\')"><td class="sub" style="width:100px">' + esc(x.date || '') + '</td><td><span class="tag">' + esc(arCat(x.cat)[1]) + '</span> ' + esc(x.title) + '</td></tr>'; }).join('') + '</tbody></table>' : '<div class="sub" style="margin-top:6px">근로계약서·이력서·외국인등록증 사본 등을 찍어 올리면 여기에 모입니다.</div>') + '</div>';
}

/* ---------- 글자 읽기 (이 PC 안에서: 사진은 tesseract.js, PDF는 pdf.js 글자층 → 없으면 그림으로 읽기) ---------- */
// 그림·문서는 밖으로 보내지 않음. 처음 한 번 읽기 도구와 한글 글자 자료(약 15MB)를 인터넷에서 받아 옴.
var AR_OCR = { busy: false, q: [], w: null };
function arNeedOcr(x) { return (x.kind === 'img' || x.kind === 'pdf') && !x.ocrAt; }
function arMark(s) { var q = (AR.q || '').trim(); if (!q) return s; var e = esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return s.replace(new RegExp(e, 'gi'), function (m) { return '<mark>' + m + '</mark>'; }); }
function arHit(x) {
  var q = (AR.q || '').trim(); if (!q || !x.text) return '';
  var k = x.text.toLowerCase().indexOf(q.toLowerCase()); if (k < 0) return '';
  var s = x.text.slice(Math.max(0, k - 18), k + q.length + 24).replace(/\s+/g, ' ');
  return '<div style="font-size:12px;margin-top:4px;background:#FFF7E6;padding:3px 5px">…' + arMark(esc(s)) + '…</div>';
}
function arJs(src, ok) { if (document.querySelector('script[data-src="' + src + '"]')) return ok(); var s = document.createElement('script'); s.src = src; s.dataset.src = src; s.onload = ok; s.onerror = function () { toast('글자 읽기 도구를 불러오지 못했습니다 (처음 한 번은 인터넷이 필요합니다)'); AR_OCR.busy = false; AR_OCR.q = []; arOcrSt(''); }; document.head.appendChild(s); }
function arOcrSt(m) { var e = document.getElementById('arOcrSt'); if (e) e.textContent = m; }
function arOcrAll() { arOcrQueue(L('arch').filter(arNeedOcr).map(function (x) { return x.id; })); }
function arOcrQueue(ids) {
  ids.forEach(function (id) { if (AR_OCR.q.indexOf(id) < 0) AR_OCR.q.push(id); });
  if (!AR_OCR.busy) arOcrNext();
}
function arWorker() {
  if (AR_OCR.w) return Promise.resolve(AR_OCR.w);
  return new Promise(function (ok) { arJs(libUrl('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'), ok); })
    .then(function () { return Tesseract.createWorker(['kor', 'eng'], 1, selfHost() ? { workerPath: libUrl(CDN + 'tesseract.js@5.1.1/dist/worker.min.js'), corePath: libUrl(CDN + 'tesseract.js-core@5.1.1/'), langPath: new URL('vendor/tessdata/', location.href).href } : {}); }).then(function (w) { AR_OCR.w = w; return w; });
}
function arPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return new Promise(function (ok) { arJs(libUrl('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'), ok); }).then(function () {
    pdfjsLib.GlobalWorkerOptions.workerSrc = libUrl('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'); return pdfjsLib;
  });
}
function arOcrBlob(b) { return drOcr(b).then(function (r) { AR_OCR.conf = AR_OCR.conf == null ? r.conf : Math.min(AR_OCR.conf, r.conf); return r.text; }); }   // docread.js: 다듬기·돌려 읽기
function arOcrPdf(b) {
  return arPdfJs().then(function (lib) { return b.arrayBuffer().then(function (buf) {
    return lib.getDocument({ data: buf, cMapUrl: libUrl('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/'), cMapPacked: true }).promise; }); })
    .then(function (pdf) {
      var n = Math.min(pdf.numPages, 15), out = [], k = 0;
      function page(i) {
        if (i > n) return Promise.resolve(out.join('\n\n'));
        return pdf.getPage(i).then(function (pg) {
          return pg.getTextContent().then(function (tc) {
            var s = tc.items.map(function (it) { return it.str + (it.hasEOL ? '\n' : ' '); }).join('').trim();
            if (s.replace(/\s/g, '').length > 30) { out.push(s); return; }
            // 글자층이 없으면 (스캔 PDF) 그림으로 그려 읽기
            var vp = pg.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
            return pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise
              .then(function () { return new Promise(function (ok) { c.toBlob(ok, 'image/png'); }); })
              .then(arOcrBlob).then(function (s2) { out.push(s2); });
          });
        }).then(function () { arOcrSt('글자 읽는 중 · PDF ' + i + '/' + n + '쪽'); return page(i + 1); });
      }
      return page(1);
    });
}
function arOcrNext() {
  var id = AR_OCR.q.shift();
  if (!id) { AR_OCR.busy = false; arOcrSt(''); return; }
  AR_OCR.busy = true;
  var x = byId('arch', id); if (!x || x.del) return arOcrNext();
  arOcrSt('글자 읽는 중 · 「' + x.title + '」 (남은 ' + (AR_OCR.q.length + 1) + '건' + (AR_OCR.w ? '' : ' · 처음에는 도구를 받느라 1분쯤 걸림') + ')');
  var texts = []; AR_OCR.conf = null;
  (x.parts || []).reduce(function (p, part, k) {
    return p.then(function () {
      return arGet('f:' + id + ':' + k).then(function (b) {
        if (!b) return;
        if (/^image\//.test(part.type)) return arOcrBlob(b).then(function (s) { texts.push(s); });
        if (/pdf$/i.test(part.name)) return arOcrPdf(b).then(function (s) { texts.push(s); });
      });
    });
  }, Promise.resolve()).then(function () {
    var s = texts.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
    if (/\d{6}\s*-\s*[1-4]\d{6}/.test(s)) s = s.replace(/(\d{6}\s*-\s*[1-4])\d{6}/g, '$1******');   // 주민등록번호 뒷자리는 저장 안 함
    x.text = s.slice(0, 20000); x.ocrAt = nowIso(); if (AR_OCR.conf != null) x.ocrConf = AR_OCR.conf; arReclass(x);
    if (!x.fOk && (x.cat === 'buy' || /거래명세|세금계산서|영수증/.test(x.doc || ''))) x.f = drFields(x.text); put('arch', x);
  }).catch(function (e) { toast('「' + x.title + '」 글자를 읽지 못했습니다: ' + (e && e.message || e)); })
    .then(function () {
      var r = location.hash.replace('#', '');
      if (r === 'archive' || r === 'archive/v/' + id) render();
      if (!AR_OCR.q.length) toast('글자 읽기를 마쳤습니다');
      arOcrNext();
    });
}

/* 여러 파일·폴더: 자동 분류 미리보기 */
function arAutoBox(fs) {
  var cnt = {}, chk = 0;
  AR.auto.forEach(function (a) { cnt[a.cat] = (cnt[a.cat] || 0) + 1; if (a.conf === 'low' || a.lv1) chk++; });
  return '<label class="chk" style="font-weight:700;margin-bottom:6px;display:block"><input type="checkbox" id="arA" checked onchange="document.getElementById(\'arMan\').style.display=this.checked?\'none\':\'\'"> 파일마다 알아서 분류 (권장)</label>' +
    '<div class="sub" style="margin-bottom:6px">' + Object.keys(cnt).map(function (k) { return arCat(k)[1] + ' ' + cnt[k]; }).join(' · ') + (chk ? ' · <b style="color:#b45309">확인 필요 ' + chk + '</b>' : '') + ' — 글자를 읽은 뒤 한 번 더 나눕니다</div>' +
    '<div class="tw" style="max-height:220px;overflow:auto;margin-bottom:10px"><table class="t"><thead><tr><th>파일</th><th>분류</th>' + (secMode() ? '<th>등급</th>' : '') + '<th>직원</th><th>날짜</th></tr></thead><tbody>' +
    fs.slice(0, 60).map(function (f, i) { var a = AR.auto[i]; return '<tr><td style="word-break:break-all">' + esc((f.webkitRelativePath || f.name).slice(-48)) + '</td><td>' + esc(arCat(a.cat)[1]) + (a.conf === 'low' ? ' <span class="tag warn" style="font-size:11px">확인</span>' : '') + (a.lv1 ? ' <span class="tag bad" style="font-size:11px">비밀 의심</span>' : '') + '</td>' + (secMode() ? '<td>' + a.lv + '등급</td>' : '') + '<td>' + (a.staff ? esc(staffName(a.staff)) : '') + '</td><td class="sub">' + (a.date || '') + '</td></tr>'; }).join('') +
    (fs.length > 60 ? '<tr><td colspan="5" class="sub">외 ' + (fs.length - 60) + '개</td></tr>' : '') + '</tbody></table></div>';
}
