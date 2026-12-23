// 팩토리ONE © 2026 이상호 — 화면 편의: 자주 보는 화면(사람마다 고름)·메뉴 접기·첫 화면 카드 접기
// 저장은 이 기기(브라우저)에 사람별로 — 업무 자료가 아니라 화면 모양이라 기록(chg)에 남기지 않음
'use strict';
var FAV_MAX = 8, FAV_BAR = 3;   // 8개까지, 앞의 3개는 휴대폰 아래 막대
function uiKey() { return 'gongjangone-ui-' + (ME ? ME.id : ''); }
function uiGet() { try { return JSON.parse(localStorage.getItem(uiKey()) || '{}') || {}; } catch (e) { return {}; } }
function uiSet(o) { try { localStorage.setItem(uiKey(), JSON.stringify(o)); } catch (e) { } }

/* ---------- 자주 보는 화면 ---------- */
var FAV_DEF = {   // 처음 상태 (사람이 고치기 전)
  wk: ['att', 'prod', 'notice', 'mysafe', 'payslip'],
  lead: ['prod', 'close', 'notice', 'work', 'dreport'],
  adm: ['att', 'staff', 'stock', 'appr', 'attsum', 'pay'],
  fm: ['work', 'prod', 'qc', 'equip', 'safety', 'dreport'],
  ceo: ['sales', 'month', 'appr', 'dreport', 'qc', 'pay']
};
function favCanAdd(k) { var n = navOf(k); return !!n && k !== 'home' && k !== 'fav' && canSee(n) && n[6] !== 2; }
function favList() {
  var u = uiGet(), a = Array.isArray(u.fav) ? u.fav : (FAV_DEF[ME.role] || FAV_DEF.adm);
  return a.filter(favCanAdd).slice(0, FAV_MAX);
}
function favSave(a) { var u = uiGet(); u.fav = a; uiSet(u); }
function favHas(k) { return favList().indexOf(k) >= 0; }
function favToggle(k) {
  var a = favList(), i = a.indexOf(k);
  if (i >= 0) { a.splice(i, 1); favSave(a); toast(t('favRemoved')); }
  else { if (a.length >= FAV_MAX) { toast(t('favMax')); return; } a.push(k); favSave(a); toast(t('favAdded')); }
  render();
}
function favMove(k, d) { var a = favList(), i = a.indexOf(k), j = i + d; if (i < 0 || j < 0 || j >= a.length) return; a[i] = a[j]; a[j] = k; favSave(a); render(); }
function favReset() { var u = uiGet(); delete u.fav; uiSet(u); toast(t('favResetDone')); render(); }
// 머리줄 별 단추
function favBtn(r) {
  if (!favCanAdd(r)) return '';
  var on = favHas(r);
  return '<button class="btn sm fvb' + (on ? ' on' : '') + '" onclick="favToggle(\'' + r + '\')" title="' + t(on ? 'favDel' : 'favAdd') + '" aria-label="' + t(on ? 'favDel' : 'favAdd') + '">' + ic(on ? 'starf' : 'star') + '<span>' + t(on ? 'favOn' : 'favAdd') + '</span></button>';
}
// 첫 화면 바로가기 줄
function favRow() {
  var a = favList();
  var h = '<div class="favrow"><div class="fvh"><b>' + ic('starf') + t('favTitle') + '</b><a onclick="go(\'fav\')">' + ic('pen') + t('favEdit') + '</a></div>';
  if (!a.length) return h + '<div class="sub">' + t('favNone') + '</div></div>';
  return h + '<div class="fvl">' + a.map(function (k) { var n = navOf(k); return '<a onclick="go(\'' + k + '\')">' + ic(n[2]) + '<span>' + navLabel(n) + '</span></a>'; }).join('') + '</div></div>';
}
// 옆 메뉴 맨 위 묶음
function favSide(r) {
  var a = favList();
  var h = '<div class="ngrp fv"><span>' + t('favTitle') + '</span><a onclick="sideClose();go(\'fav\')">' + t('edit') + '</a></div>';
  if (!a.length) return h + '<a class="nit dim" onclick="sideClose();go(\'fav\')">' + ic('star') + '<span>' + t('favAdd') + '</span></a>';
  return h + a.map(function (k) { var n = navOf(k); return '<a class="nit' + (k === r ? ' on' : '') + '" title="' + esc(navLabel(n)) + '" onclick="sideClose();go(\'' + k + '\')">' + ic(n[2]) + '<span>' + navLabel(n) + '</span></a>'; }).join('');
}
// 휴대폰 아래 막대: 처음 + 자주 보는 화면 앞 3개 + 전체 메뉴
function favBar() { return ['home'].concat(favList().slice(0, FAV_BAR)).concat(['@menu']); }

V.fav = function () {
  var a = favList(), mine = {};
  a.forEach(function (k) { mine[k] = 1; });
  var h = '<div class="card"><h3>' + ic('starf') + t('favTitle') + ' <span class="mut" style="font-weight:500">' + a.length + ' / ' + FAV_MAX + '</span></h3>' +
    '<div class="sub" style="margin-bottom:10px">' + t('favHint') + '</div>';
  h += a.length ? '<div class="fved">' + a.map(function (k, i) {
    var n = navOf(k);
    return '<div class="fvi"><span class="no' + (i < FAV_BAR ? ' bar' : '') + '">' + (i + 1) + '</span>' + ic(n[2]) + '<b>' + navLabel(n) + '</b>' + (i < FAV_BAR ? '<span class="tag">' + t('favBarTag') + '</span>' : '') + '<span class="sp"></span>' +
      '<button class="btn sm" onclick="favMove(\'' + k + '\',-1)" ' + (i ? '' : 'disabled') + ' aria-label="' + t('moveUp') + '">' + ic('arru') + '</button>' +
      '<button class="btn sm" onclick="favMove(\'' + k + '\',1)" ' + (i < a.length - 1 ? '' : 'disabled') + ' aria-label="' + t('moveDown') + '">' + ic('arrd') + '</button>' +
      '<button class="btn sm" onclick="favToggle(\'' + k + '\')">' + t('favOut') + '</button></div>';
  }).join('') + '</div>' : empty(t('favNone'));
  h += '<div style="margin-top:12px"><button class="btn" onclick="if(confirm(\'' + t('favResetQ') + '\'))favReset()">' + t('favReset') + '</button></div></div>';
  // 넣을 수 있는 화면 (메뉴 묶음별)
  var g = '', body = '';
  NAV.forEach(function (n) {
    if (!favCanAdd(n[0]) || mine[n[0]]) return;
    if (n[4] !== g) { g = n[4]; body += '<div class="fvg">' + esc(useLang() ? '' : g) + '</div>'; }
    body += '<div class="fvi">' + ic(n[2]) + '<b>' + navLabel(n) + '</b><span class="sp"></span><button class="btn sm pri" onclick="favToggle(\'' + n[0] + '\')" ' + (a.length >= FAV_MAX ? 'disabled' : '') + '>' + ic('plus') + t('favIn') + '</button></div>';
  });
  h += '<div class="card"><h3>' + ic('list') + t('favOthers') + '</h3>' + (a.length >= FAV_MAX ? '<div class="note">' + t('favMax') + '</div>' : '') + '<div class="fved">' + (body || empty('-')) + '</div></div>';
  return { title: t('favEdit'), html: '<div style="max-width:720px">' + h + '</div>', back: 'home' };
};

/* ---------- 메뉴 묶음 접기 · 메뉴 좁게 ---------- */
function grpFolded(g) { var f = uiGet().fold || {}; return !!f[g]; }
function grpToggle(g) { var u = uiGet(); u.fold = u.fold || {}; if (u.fold[g]) delete u.fold[g]; else u.fold[g] = 1; uiSet(u); sideRedraw(); }
function grpAll(fold) {
  var u = uiGet(); u.fold = {};
  if (fold) NAV.forEach(function (n) { if (canSee(n) && n[0] !== 'home') u.fold[n[4]] = 1; });
  uiSet(u); sideRedraw();
}
function sideRedraw() {   // 옆 메뉴만 다시 그림 (열린 휴대폰 메뉴가 닫히지 않게)
  var s = document.getElementById('side'); if (!s) return; var open = s.classList.contains('open'), y = s.scrollTop;
  var r = ((location.hash || '#home').slice(1).split('/')[0]) || 'home';
  s.innerHTML = sideHtml(r); if (open) s.classList.add('open'); s.scrollTop = y;
}
function sideMini() { return !!uiGet().mini; }
function sideMiniToggle() { var u = uiGet(); u.mini = !u.mini; uiSet(u); render(); }
function sideHtml(r) {
  var mini = sideMini();
  var h = '<div class="brand"><div class="mk">' + ic('factory') + '</div><div class="bn"><b>' + esc(brandName()) + '</b><small>팩토리ONE' + (S.co.opts && S.co.opts.sec ? ' · 보안 운영' : '') + '</small></div>' +
    '<button class="mnb" onclick="sideMiniToggle()" title="' + t(mini ? 'sideWide' : 'sideNarrow') + '" aria-label="' + t(mini ? 'sideWide' : 'sideNarrow') + '">' + ic(mini ? 'chevr' : 'chevl') + '</button></div>';
  h += favSide(r);
  if (!useLang()) {   // 묶은 메뉴 (2026-12-10): 비슷한 화면은 한 메뉴, 화면 안 위쪽 단추로 오감
    hubMenu().forEach(function (x) {
      var on = x.items.some(function (n) { return n[0] === r; });
      h += '<a class="nit' + (on ? ' on' : '') + '" title="' + esc(x.label) + '" onclick="sideClose();go(\'' + (on ? r : x.items[0][0]) + '\')">' + ic(x.icon) + '<span>' + esc(x.label) + (x.items.length > 1 ? ' <small style="opacity:.55">' + x.items.length + '</small>' : '') + '</span></a>';
    });
    h += '<div class="me"><span>' + (SOLO ? '관리자 운영 · ' + esc(ME.name) : esc(ME.name) + ' · ' + t('role_' + ME.role)) + '</span>' + (SOLO ? '' : '<br><a style="color:#C9D2DC;cursor:pointer" onclick="logout()">' + t('logout') + '</a>') + '</div>';
    return h;
  }
  var groups = [], by = {};
  NAV.forEach(function (n) { if (!canSee(n) || n[0] === 'fav') return; if (!by[n[4]]) { by[n[4]] = []; groups.push(n[4]); } by[n[4]].push(n); });
  var anyOpen = groups.some(function (g) { return !grpFolded(g); });
  h += '<div class="ngrp tools"><span>' + t('allMenu') + '</span><a onclick="grpAll(' + (anyOpen ? 1 : 0) + ')">' + t(anyOpen ? 'foldAll' : 'unfoldAll') + '</a></div>';
  groups.forEach(function (g) {
    var f = grpFolded(g), items = by[g], hasOn = items.some(function (n) { return n[0] === r; });
    h += '<a class="ngrp gt' + (f ? ' f' : '') + '" onclick="grpToggle(\'' + esc(g).replace(/'/g, '') + '\')" aria-expanded="' + (!f) + '"><span>' + esc(g) + (f ? ' <small>' + items.length + '</small>' : '') + '</span>' + ic(f ? 'chevd' : 'chevu') + '</a>';
    items.forEach(function (n) {
      if (f && !(hasOn && n[0] === r)) return;   // 접어도 지금 보는 화면은 보임
      h += '<a class="nit' + (n[0] === r ? ' on' : '') + (n[6] === 2 ? ' dim' : '') + '" title="' + esc(navLabel(n)) + '" onclick="sideClose();go(\'' + n[0] + '\')">' + ic(n[2]) + '<span>' + navLabel(n) + '</span>' + (n[6] === 2 ? '<span class="soon">' + t('soon') + '</span>' : '') + '</a>';
    });
  });
  h += '<div class="me"><span>' + (SOLO ? '관리자 운영 · ' + esc(ME.name) : esc(ME.name) + ' · ' + t('role_' + ME.role)) + '</span>' + (SOLO ? '' : '<br><a style="color:#C9D2DC;cursor:pointer" onclick="logout()">' + t('logout') + '</a>') + '</div>';
  return h;
}

/* ---------- 첫 화면 카드 접기 (제목 줄 오른쪽 「접기」) ---------- */
function cardFoldSetup() {
  var f = uiGet().cfold || {};
  document.querySelectorAll('.cnt .card > h3').forEach(function (h3) {
    var card = h3.parentNode; if (card.dataset.nofold != null || h3.querySelector('.cfb')) return;
    if (card.children.length < 2) return;
    var key = (h3.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24); if (!key) return;
    card.classList.add('cf'); var u0 = uiGet(), dflt = !!document.querySelector('.m6bar') && !(u0.copen || {})[key]; if (f[key] || dflt) card.classList.add('fold');   // 6칸 첫 화면에서는 아래 카드를 접어 둠 (편 것은 기억)
    var b = document.createElement('button'); b.className = 'cfb'; b.type = 'button';
    var lab = function () { var on = card.classList.contains('fold'); b.innerHTML = ic(on ? 'chevd' : 'chevu') + '<span>' + t(on ? 'unfold' : 'fold') + '</span>'; b.setAttribute('aria-expanded', String(!on)); };
    b.onclick = function (e) { e.stopPropagation(); card.classList.toggle('fold'); var u = uiGet(); u.cfold = u.cfold || {}; u.copen = u.copen || {}; if (card.classList.contains('fold')) { u.cfold[key] = 1; delete u.copen[key]; } else { delete u.cfold[key]; u.copen[key] = 1; } uiSet(u); lab(); };
    lab(); h3.appendChild(b);
  });
}

/* ---------- 묶은 메뉴 (2026-12-10) ---------- */
var HUBS = [
  { label: '업무 현황', icon: 'home', items: ['home', 'brief'] },
  { label: '공지·지시', icon: 'mega', items: ['notice'] },
  { label: '생산', icon: 'box', items: ['work', 'prod', 'close', 'month', 'bom'] },
  { label: '영업·자재', icon: 'truck', items: ['sales', 'stock', 'buy', 'stmt', 'req'] },
  { label: '품질·설비·안전', icon: 'shield', items: ['qc', 'insp', 'equip', 'pmplan', 'safety', 'eqfail', 'mysafe'] },
  { label: '인사·급여', icon: 'users', items: ['staff', 'att', 'attsum', 'caps', 'pay', 'taxlab', 'foreign', 'pi'] },
  { label: '기존 자료 올리기', icon: 'down', items: ['archive'] },
  { label: '문서·결재', icon: 'doc', items: ['appr', 'dreport'] },
  { label: '보안', icon: 'lock', items: ['secdoc', 'secout', 'secrep', 'ai'] },
  { label: '설정', icon: 'gear', items: ['setup', 'import', 'log'] },
  { label: '프로그램 안내', icon: 'help', items: ['guide'] }
];
function hubMenu() {
  return HUBS.map(function (x) {
    var items = x.items.map(navOf).filter(function (n) { return n && canSee(n); });
    if (!items.length) return null;
    return { label: items.length === 1 ? navLabel(items[0]) : x.label, icon: items.length === 1 ? items[0][2] : x.icon, items: items };
  }).filter(Boolean);
}
function hubBar(r) {   // 묶음 안 화면 사이를 오가는 단추 줄
  if (useLang()) return '';
  var x = hubMenu().find(function (y) { return y.items.some(function (n) { return n[0] === r; }); });
  if (!x || x.items.length < 2) return '';
  return '<div class="hubbar" style="display:flex;gap:6px;flex-wrap:' + (innerWidth < 700 ? 'nowrap;overflow-x:auto' : 'wrap') + ';margin:0 0 14px;padding-bottom:12px;border-bottom:1px solid #DDDCD6">' + x.items.map(function (n) {
    var on = n[0] === r;
    return '<a onclick="go(\'' + n[0] + '\')" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:8px 14px;white-space:nowrap;flex:none;font-size:15px;border:1px solid ' + (on ? '#1E2A38' : '#D3D2CB') + ';background:' + (on ? '#1E2A38' : '#fff') + ';color:' + (on ? '#fff' : '#1E2A38') + ';font-weight:' + (on ? 700 : 500) + '">' + ic(n[2]) + navLabel(n) + '</a>';
  }).join('') + '</div>';
}
