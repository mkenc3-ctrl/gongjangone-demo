// 팩토리ONE © 2026 이상호. 모든 권리 보유. 저작권자의 서면 허락 없이 복제·배포·수정·재사용할 수 없습니다.
// 공통: 상태·저장·권한·메뉴·화면 틀·작은 도구
'use strict';
var APP = { key: 'gongjangone-v1', meKey: 'gongjangone-me' };
var S = null;     // 전체 상태 { v, co, cfg, r:{ 종류: [줄...] } } — 한 줄 = 서버 fo_records 한 줄
var ME = null;    // 로그인한 사용자 (_user 줄)
var SOLO = true;  // (2026-12-10) 관리자 한 명이 운영: 직원 로그인 없음. 직원 일은 관리자가 대신 입력
var SOLO_HIDE = ['me', 'payslip', 'eqfail', 'mysafe'];   // 직원 본인용 화면
var V = {};       // 화면: V.경로 = function(인자) { return { title, html } }
var ROLES = { wk: '작업자', lead: '반장', adm: '관리자', fm: '공장장', ceo: '대표' };

/* ---------- 아이콘 (선 그림) ---------- */
var ICON = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  box: '<path d="M3 7.5L12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 7.5v9L12 21l9-4.5v-9"/><path d="M12 12v9"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.5M4 12h.5M4 18h.5"/>',
  mega: '<path d="M3 10v4h4l7 4V6L7 10H3z"/><path d="M17.5 8.5a5 5 0 0 1 0 7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.2 3.6-6.5 8-6.5s8 2.3 8 6.5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-5.6 6.5-5.6s6.5 2 6.5 5.6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M21.5 20c0-3-1.7-4.9-4.3-5.4"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  truck: '<path d="M2 6h12v10H2z"/><path d="M14 10h4l3 3.5V16h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12h12l2-8.5H6.2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.7-7.7"/><path d="M14.7 6.3L17 4l3 3-2.3 2.3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
  doc: '<path d="M6 2.5h9l5 5V21.5H6z"/><path d="M14.5 2.5V8H20M9 13h8M9 17h8"/>',
  alert: '<path d="M12 3.5L22 20.5H2L12 3.5z"/><path d="M12 10v5M12 17.8v.4"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><circle cx="9" cy="11" r="2.2"/><path d="M5.5 16.5c.6-1.6 2-2.4 3.5-2.4s2.9.8 3.5 2.4M15 10h3.5M15 13.5h3.5"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  log: '<path d="M5 3h14v18H5z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  login: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M14 3h6v18h-6"/>',
  logout: '<path d="M15 17l5-5-5-5M20 12H8"/><path d="M10 3H4v18h6"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  down: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="1.5"/><path d="M7 14h10v7H7z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.4 3 14.6 0 18M12 3c-3 3.4-3 14.6 0 18"/>',
  factory: '<path d="M2 21V10l6 4V10l6 4V6h3l1 15"/><path d="M2 21h20M6 17h2M11 17h2M16 17h2"/>',
  bed: '<path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="2"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.8-2.5 2.2-2.5 4"/><path d="M12 17.2v.3"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  starf: '<path fill="currentColor" d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  chevl: '<path d="M15 5l-7 7 7 7"/>', chevr: '<path d="M9 5l7 7-7 7"/>', chevu: '<path d="M5 15l7-7 7 7"/>', chevd: '<path d="M5 9l7 7 7-7"/>',
  arru: '<path d="M12 19V5M6 11l6-6 6 6"/>', arrd: '<path d="M12 5v14M6 13l6 6 6-6"/>',
};
function ic(n, cls) { return '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[n] || ICON.list) + '</svg>'; }

/* ---------- 메뉴: [경로, 이름, 아이콘, 볼 수 있는 역할, 묶음, 번역 키, 2=2단계(준비 중)] ---------- */
var NAV = [
  ['home', '업무 현황', 'home', '*', '오늘', 'nav_home'],
  ['notice', '공지·지시', 'mega', '*', '오늘', 'nav_notice'],
  ['work', '작업지시·공정 진행', 'list', 'lead adm fm ceo', '생산', 'nav_work'],
  ['prod', '작업일보(실적)', 'box', '*', '생산', 'nav_prod'],
  ['close', '일일 마감', 'moon', 'lead adm fm ceo', '생산'],
  ['month', '월 생산 합산', 'chart', 'adm fm ceo', '생산'],
  ['bom', 'BOM·외주가공·원가', 'layers', 'adm fm ceo', '생산'],
  ['part', '품번 한눈에 보기', 'search', 'adm fm ceo', '생산'],
  ['nasbook', 'NAS 장부 (읽기만)', 'layers', 'adm fm ceo', '생산'],
  ['sales', '수주·출하·매출', 'truck', 'adm fm ceo', '영업·출하'],
  ['stock', '자재·재고', 'layers', 'lead adm fm ceo', '자재·구매'],
  ['buy', '구매·발주', 'cart', 'adm fm ceo', '자재·구매'],
  ['stmt', '거래명세서 처리', 'doc', 'adm fm ceo', '자재·구매'],
  ['req', '자재 요청', 'cart', '*', '자재·구매', 'matReq'],
  ['insp', '검사ONE (도면→성적서)', 'search', 'adm fm ceo', '현장 관리'],
  ['qc', '품질관리', 'search', 'lead adm fm ceo', '현장 관리'],
  ['equip', '설비관리', 'wrench', 'lead adm fm ceo', '현장 관리'],
  ['eqfail', '설비 고장 신고', 'wrench', 'wk', '현장 관리', 'eqFail'],
  ['safety', '안전관리', 'shield', 'lead adm fm ceo', '현장 관리'],
  ['mysafe', '안전 (TBM·교육)', 'shield', 'wk', '현장 관리', 'nav_safe'],
  ['att', '출퇴근', 'clock', '*', '사람', 'nav_att'],
  ['attsum', '근태 집계', 'chart', 'adm fm ceo', '사람'],
  ['caps', '캡스 → 노무사', 'down', 'adm fm ceo', '사람'],
  ['taxlab', '세무·노무 자료 넘기기', 'doc', 'adm ceo', '사람'],
  ['pay', '급여', 'card', 'adm ceo', '사람'],
  ['staff', '직원 정보', 'users', 'adm fm ceo', '사람'],
  ['foreign', '외국인 직원', 'globe', 'adm fm ceo', '사람'],
  ['pi', '개인정보 금고', 'lock', 'adm ceo', '사람'],
  ['appr', '문서·결재', 'doc', '*', '결재·보고', 'nav_appr'],
  ['dreport', '일일보고', 'flag', 'lead adm fm ceo', '결재·보고'],
  ['archive', '기존 자료 올리기', 'down', 'adm fm ceo', '결재·보고'],
  ['secdoc', '대외비 문서 대장', 'lock', 'lead adm fm ceo', '보안'],
  ['secout', '자료 반출입', 'shield', 'lead adm fm ceo', '보안'],
  ['secrep', '보안 점검 보고서', 'check', 'adm ceo', '보안'],
  ['brief', '아침 보고', 'doc', 'adm fm ceo', '오늘'],
  ['pmplan', '예방정비 계획표', 'wrench', 'lead adm fm ceo', '품질'],
  ['ai', '사내 AI', 'star', 'adm fm ceo', '보안'],
  ['import', '처음 자료 넣기', 'down', 'adm ceo', '설정'],
  ['setup', '기본 설정', 'gear', 'adm ceo', '설정'],
  ['log', '열람·수정 기록', 'log', 'adm ceo', '설정'],
  ['payslip', '내 급여명세서', 'card', '*', '내 정보', 'paySlip'],
  ['me', '내 정보', 'user', '*', '내 정보', 'nav_me'],
  ['fav', '자주 보는 화면 편집', 'star', '*', '내 정보', 'favEdit'],
  ['guide', '프로그램 안내', 'help', '*', '도움말', 'guide']
];
var BNAV = {
  wk: ['home', 'att', 'prod', 'notice', 'me'],
  lead: ['home', 'prod', 'close', 'notice', '@menu'],
  x: ['home', 'att', 'prod', 'notice', '@menu']
};
function navOf(r) { for (var i = 0; i < NAV.length; i++) if (NAV[i][0] === r) return NAV[i]; return null; }
function canSee(n, u) { u = u || ME; if (n && typeof stageHide === 'function' && S.co && stageHide(n[0])) return false; if (SOLO && u === ME) return !!(n && ME && SOLO_HIDE.indexOf(n[0]) < 0 && (n[0] !== 'secdoc' || !!(S.co.opts && S.co.opts.sec))); return !!(n && u && (n[3] === '*' || (' ' + n[3] + ' ').indexOf(' ' + u.role + ' ') >= 0)); }
function navLabel(n) { if (n[0] === 'home' && !useLang()) return '업무 현황'; return n[5] && useLang() ? t(n[5]) : n[1]; }

/* ---------- 저장 (지금은 이 기기. 서버를 켜면 한 줄씩 fo_records 로) ---------- */
function load() {
  try { S = JSON.parse(GJS.get(APP.key) || 'null'); } catch (e) { S = null; }
  if (!S || S.v !== 1) { S = seedData(); save(); }
  var dc = defaultCfg(); for (var k in dc) if (S.cfg[k] === undefined) S.cfg[k] = dc[k];   // 새 설정 칸은 기본값으로 채움
  if (!S.r.sorder && (S.demo || (S.r.wo || []).some(function (w) { return w.no === 'W26-201'; }))) { S.demo = true; seedSales(S.r, today()); save(); }
  if (!S.r.paymon && (S.demo || (S.r.wo || []).some(function (w) { return w.no === 'W26-201'; }))) { S.demo = true; seedPay(S.r, today()); save(); }
  if (!S.r.equip && (S.demo || (S.r.wo || []).some(function (w) { return w.no === 'W26-201'; }))) { S.demo = true; seedStage2(S.r, today()); save(); }
  if (S.demo && S.co && S.co.ceo === '조대표' && !S.co.nm26 && S.co.name !== 'OO정밀') { S.co.nm26 = 1; S.co.name = 'OO정밀'; delete S.co.brand; }   // 체험 회사 이름 (2026-12-12)
  if (!S.r.secdoc && (S.demo || (S.r.wo || []).some(function (w) { return w.no === 'W26-201'; }))) { S.demo = true; seedSec(S.r, today()); save(); }
  var id = localStorage.getItem(APP.meKey);
  ME = id ? L('_user').find(function (u) { return u.id === id && !u.off; }) || null : null;
  SOLO = !(S.co.opts && S.co.opts.sec && S.co.opts.acct);   // 보안 회사 1인 1계정을 켜면 직원 로그인
  if (SOLO) ME = soloUser();
}
function soloUser() {   // 운영 관리자 한 명 (없으면 만듦)
  var us = L('_user'), u = us.find(function (x) { return x.role === 'adm' && !x.off && x.solo; }) || us.find(function (x) { return x.role === 'adm' && !x.off; }) || us.find(function (x) { return x.role === 'ceo' && !x.off; });
  if (!u) { u = { id: 'u-admin', name: '관리자', role: 'adm', staff: '', lines: [], lang: 'ko', langSet: true }; R('_user').push(u); save(); }
  if (!u.solo) { u.solo = true; u.langSet = true; save(); }
  return u;
}
function save() { DATA_VER++; try { GJS.setLazy(APP.key, function () { return JSON.stringify(S); }); } catch (e) { toast('저장 공간이 모자랍니다: ' + e.message); } }
function R(c) { return S.r[c] || (S.r[c] = []); }
// 자료가 바뀔 때(DATA_VER)까지 걸러 둔 목록을 다시 씀 — 몇 년 치 자료에서도 화면이 빠르게
var LC = { v: -1, m: {} };
function lcFresh() { if (LC.v !== DATA_VER) { LC.v = DATA_VER; LC.m = {}; } return LC.m; }
function L(c) { var m = lcFresh(), a = m[c]; if (!a) a = m[c] = R(c).filter(function (x) { return !x.del; }); return a.slice(); }
function attIdx() {   // 출퇴근: 사람별·날짜별·사람+날짜 찾기표
  var m = lcFresh(); if (m.__att) return m.__att;
  var s = {}, d = {}, sd = {};
  R('att').forEach(function (a) { if (a.del) return; (s[a.staff] || (s[a.staff] = [])).push(a); (d[a.date] || (d[a.date] = [])).push(a); var k = a.staff + '|' + a.date; if (!sd[k]) sd[k] = a; });
  Object.keys(s).forEach(function (k) { s[k].sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }); });   // 사람별은 날짜 순
  return (m.__att = { s: s, d: d, sd: sd });
}
function prodOfWo(wo) {   // 작업 기록: 작업지시별 찾기표
  var m = lcFresh(); if (!m.__prod) { var w = {}; R('prod').forEach(function (p) { if (p.del) return; (w[p.wo] || (w[p.wo] = [])).push(p); }); m.__prod = w; }
  return m.__prod[wo] || [];
}
function attOfDay(d) { return (attIdx().d[d] || []).slice(); }
function attOfStaff(sid, from, to) {   // from·to를 주면 그 기간만 (날짜 순 목록에서 바로 찾음)
  var a = attIdx().s[sid] || []; if (!from && !to) return a.slice();
  var lo = 0, hi = a.length; if (from) while (lo < hi) { var mid = (lo + hi) >> 1; if (a[mid].date < from) lo = mid + 1; else hi = mid; }
  var e = lo; while (e < a.length && (!to || a[e].date <= to)) e++;
  return a.slice(lo, e);
}
function byId(c, id) { var a = R(c); for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
function uid(p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function put(c, row) {
  DATA_VER++;
  var a = R(c); row.id = row.id || uid(c.replace('_', '').slice(0, 2));
  row.at = row.at || nowIso(); row.up = nowIso(); if (!row.by && ME) row.by = ME.id;
  var i = a.findIndex(function (x) { return x.id === row.id; });
  if (i >= 0) a[i] = row; else a.push(row);
  save(); return row;
}
var DATA_VER = 0;   // 자료가 바뀔 때마다 올라감 (계산 캐시 비우기용)
function delRow(c, id, why) { var x = byId(c, id); if (!x) return; DATA_VER++; x.del = true; x.at = nowIso(); chg(c, id, '지움', why || ''); save(); }
function chg(c, ref, what, why) { R('chg').push({ id: uid('cg'), coll: c, ref: ref, what: what, why: why || '', by: ME ? ME.id : '', at: nowIso() }); }

/* ---------- 날짜·숫자 (날짜는 2026-12-09, 숫자는 천 단위 쉼표) ---------- */
function p2(n) { return (n < 10 ? '0' : '') + n; }
function ymd(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
function today() { return ymd(new Date()); }
function nowIso() { var d = new Date(); return ymd(d) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()); }
function nowHM() { var d = new Date(); return p2(d.getHours()) + ':' + p2(d.getMinutes()); }
function pd(s) { var a = String(s).slice(0, 10).split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
function addDays(s, n) { var d = pd(s); d.setDate(d.getDate() + n); return ymd(d); }
function dayDiff(a, b) { return Math.round((pd(b) - pd(a)) / 86400000); }
function dow(s) { return pd(s).getDay(); }
var DOW = ['일', '월', '화', '수', '목', '금', '토'];
function dlabel(s) { return s ? s + ' (' + DOW[dow(s)] + ')' : ''; }
function monthOf(s) { return String(s).slice(0, 7); }
function monthDays(m) { var a = m.split('-'), n = new Date(+a[0], +a[1], 0).getDate(), out = []; for (var i = 1; i <= n; i++) out.push(m + '-' + p2(i)); return out; }
function tm(iso) { return iso ? String(iso).slice(11, 16) : ''; }
function num(n) {   // 1,234,567.8 (toLocaleString은 자료가 많으면 느려서 직접 씀)
  n = Number(n) || 0; var neg = n < 0, r = Math.round(Math.abs(n) * 10) / 10, i = Math.floor(r), f = Math.round((r - i) * 10);
  return (neg && r ? '-' : '') + String(i).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (f ? '.' + f : '');
}
function pct(a, b) { return b ? Math.round(a / b * 1000) / 10 : 0; }
function hrs(min) { return num(Math.round((min || 0) / 6) / 10); }   // 분 → 시간 (소수 한 자리)
function hmTxt(min) { min = Math.round(min || 0); var h = Math.floor(min / 60), m = min % 60; return (h ? h + t('hours') + ' ' : '') + (m || !h ? m + t('minutes') : ''); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

/* ---------- 다국어 (작업자·반장 화면, 공지) ---------- */
function useLang() { return !SOLO && !!ME && (ME.role === 'wk' || ME.role === 'lead'); }
function curLang() { return useLang() && ME.lang && LANGS[ME.lang] ? ME.lang : 'ko'; }
function t(k, v) {
  var L1 = LANGS[curLang()] || LANGS.ko, s = L1[k] != null ? L1[k] : (LANGS.ko[k] != null ? LANGS.ko[k] : k);
  if (v) for (var x in v) s = s.split('{' + x + '}').join(v[x]);
  return s;
}
function tOpt(s) { var o = (LANGS[curLang()] || {}).opt; return o && o[s] ? o[s] : s; }   // 설정 목록 낱말(불량 유형 등)
function dual(ko, k) { return curLang() === 'ko' ? ko : t(k) + ' <span class="mut">· ' + ko + '</span>'; }

/* ---------- 사람·라인 ---------- */
function staffOf(id) { return byId('staff', id); }
function userOf(id) { return byId('_user', id); }
function userOfStaff(sid) { return L('_user').find(function (u) { return u.staff === sid; }) || null; }
function lineOf(id) { return byId('_line', id); }
function lineName(id) { var l = lineOf(id); return l ? tOpt(l.name) : (id === 'all' ? '공장 전체' : (id || '사무실')); }
function lines() { return L('_line').filter(function (l) { return !l.off; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); }
function myStaff() { return ME ? staffOf(ME.staff) : null; }
function myLines() {   // 내가 맡은(또는 일하는) 라인
  if (!ME) return [];
  if (ME.role === 'lead') return (ME.lines || []).slice();
  if (ME.role === 'wk') { var s = myStaff(); return s && s.ln ? [s.ln] : []; }
  return lines().map(function (l) { return l.id; });
}
function isMgr(u) { u = u || ME; return !!u && (u.role === 'adm' || u.role === 'fm' || u.role === 'ceo'); }
function roleIn(s, u) { u = u || ME; return !!u && (' ' + s + ' ').indexOf(' ' + u.role + ' ') >= 0; }
function activeStaff() { return L('staff').filter(function (s) { return s.status !== 'off'; }); }
function staffName(id) { var s = staffOf(id); return s ? s.name : '(없음)'; }
function userName(id) { var u = userOf(id); return u ? u.name : (id || ''); }

/* ---------- 만료 알림 (설정의 일수) ---------- */
function alertDays() { return (S.cfg.alertDays || [90, 60, 30]).slice().sort(function (a, b) { return b - a; }); }
function expTag(d) {
  if (!d) return '<span class="mut">-</span>';
  var n = dayDiff(today(), d), ad = alertDays();
  if (n < 0) return '<span class="tag bad">' + (-n) + '일 지남</span>';
  var mn = ad[ad.length - 1];
  if (n <= mn) return '<span class="tag bad">' + n + '일 남음</span>';
  if (n <= ad[0]) return '<span class="tag warn">' + n + '일 남음</span>';
  return '<span class="tag">' + n + '일 남음</span>';
}
function expSoon(d) { if (!d) return false; return dayDiff(today(), d) <= alertDays()[0]; }

/* ---------- 작은 도구 ---------- */
function toast(m) { var e = document.createElement('div'); e.className = 'toast'; e.textContent = m; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 2600); }
function modal(html) { closeModal(); var m = document.createElement('div'); m.className = 'modal'; m.id = 'mdl'; m.innerHTML = '<div class="box">' + html + '</div>'; m.addEventListener('click', function (e) { if (e.target === m) closeModal(); }); document.body.appendChild(m); var f = m.querySelector('input,select,textarea'); if (f && innerWidth > 900) f.focus(); }
function closeModal() { var m = document.getElementById('mdl'); if (m) m.remove(); }
function val(id) { var e = document.getElementById(id); return e && e.value != null ? String(e.value).trim() : ''; }
function nval(id) { var v = val(id).replace(/,/g, ''); return v === '' ? NaN : Number(v); }
function sel(opts, cur, ph) { return (ph != null ? '<option value="">' + esc(ph) + '</option>' : '') + opts.map(function (o) { var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (String(v) === String(cur == null ? '' : cur) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
function fld(label, inner, o) { o = o || {}; return '<div class="f' + (o.cls ? ' ' + o.cls : '') + '"><label>' + label + (o.req ? ' <span class="req">*</span>' : '') + '</label>' + inner + (o.hint ? '<div class="hint">' + o.hint + '</div>' : '') + '</div>'; }
function inp(id, v, o) { o = o || {}; return '<input id="' + id + '" type="' + (o.type || 'text') + '" value="' + esc(v == null ? '' : v) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.im ? ' inputmode="' + o.im + '"' : '') + (o.cls ? ' class="' + o.cls + '"' : '') + (o.attr || '') + '>'; }
function empty(m) { return '<div class="empty">' + m + '</div>'; }
function soonCard(title, what) { return '<div class="card soon"><h3>' + esc(title) + ' <span class="tag r">2단계</span></h3><div class="sub">' + what + '</div></div>'; }
// 엑셀(CSV) 내보내기 — 회계 프로그램·세무사무소로 넘길 수 있게 머리글 1줄 + 숫자는 쉼표 없이
function csvDown(name, rows) {
  var s = '﻿' + rows.map(function (r) { return r.map(function (c) { c = c == null ? '' : String(c); if (/^[=+@\t\r]/.test(c) || (/^-/.test(c) && isNaN(+c.replace(/,/g, '')))) c = "'" + c;   /* 엑셀이 수식으로 실행하지 않게 */ return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
  if (window.CSV_CAP) { window.CSV_CAP[name] = s; return; }   // 묶음 만들 때는 파일로 받지 않고 모음
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv;charset=utf-8' })); a.download = name + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
// 체험판 비밀번호 확인용 간단 해시 (서버판은 Supabase 로그인으로 바뀜)
function hashPin(s) { var h1 = 0xdeadbeef ^ 7, h2 = 0x41c6ce57 ^ 7; s = 'fo1:' + s; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }

// 주민등록번호·외국인등록번호 모양은 금고 칸(data-pi) 밖에서 막음
document.addEventListener('input', function (e) {
  var el = e.target; if (!el || !/^(INPUT|TEXTAREA)$/.test(el.tagName) || el.closest('[data-pi]')) return;
  var re = /\d{6}\s*-?\s*[1-8]\d{6}/;
  if (re.test(el.value)) { el.value = el.value.replace(re, ''); toast('주민등록번호·외국인등록번호는 여기에 넣을 수 없습니다. 「개인정보 금고」에서만 넣습니다.'); }
});

/* ---------- 공지 대상·긴급 ---------- */
function noticeFor(n, u) {
  u = u || ME; if (!u) return false;
  if (isMgr(u) || n.by === u.id) return true;
  if (!n.to || n.to.all) return true;
  var ls = u.role === 'lead' ? (u.lines || []) : []; var s = staffOf(u.staff); if (s && s.ln) ls = ls.concat([s.ln]);
  return (n.to.lines || []).some(function (x) { return ls.indexOf(x) >= 0; });
}
function readOf(n, u) { return byId('nread', n.id + '_' + (u || ME).id); }
function urgentOpen() {
  return L('notice').filter(function (n) { return n.level === 'urgent' && (!n.until || n.until >= today()) && noticeFor(n) && !readOf(n); })
    .sort(function (a, b) { return a.at < b.at ? 1 : -1; });
}

/* ---------- 화면 틀 ---------- */
function go(h) { if (location.hash === '#' + h) render(); else location.hash = h; }
function render() {
  var app = document.getElementById('app'); closeModal();
  if (!ME && SOLO) ME = soloUser();
  if (!ME) { document.body.className = 'lgb'; app.innerHTML = loginView(); if (typeof lg3dStart === 'function') lg3dStart(); return; }
  if (typeof LG3 !== 'undefined' && LG3.on) lg3dStop();
  document.body.className = useLang() ? 'big' : '';
  if (useLang() && !ME.langSet) { app.innerHTML = langView(true); return; }
  var h = (location.hash || '#home').slice(1).split('/'), r = h[0] || 'home', arg = h.slice(1).join('/');
  var n = navOf(r);
  if (!n || !canSee(n)) { r = 'home'; n = navOf('home'); arg = ''; }
  histPush('#' + r + (arg ? '/' + arg : ''));
  var out = n[6] === 2 ? soonView(n) : (V[r] ? V[r](arg) : { title: n[1], html: empty('준비 중입니다') });
  BACK_TO = out.back || (arg ? r : (r === 'home' ? '' : 'home'));
  app.innerHTML = shell(r, out.title || navLabel(n), (typeof hubBar === 'function' && !/^[a-z]{1,4}[0-9]{2,}$/i.test(arg) ? hubBar(r) : '') + out.html, out.back);
  scrollTo(0, 0);
  if (out.after) out.after();
  if (r === 'home') cardFoldSetup();
}
/* ---------- 뒤로·처음으로: 이 탭에서 지나온 화면을 기억 (브라우저 뒤로 단추와도 맞춤) ---------- */
var NAVH = (function () { try { return JSON.parse(sessionStorage.getItem('fo-hist') || '[]'); } catch (e) { return []; } })(), BACK_TO = '';
function histPush(h) {
  if (NAVH[NAVH.length - 1] === h) return;
  if (NAVH[NAVH.length - 2] === h) NAVH.pop(); else NAVH.push(h);   // 브라우저 뒤로로 온 경우
  if (NAVH.length > 60) NAVH = NAVH.slice(-60);
  try { sessionStorage.setItem('fo-hist', JSON.stringify(NAVH)); } catch (e) { }
}
function goBack() {
  closeModal();
  if (NAVH.length > 1) { NAVH.pop(); var prev = NAVH[NAVH.length - 1]; try { sessionStorage.setItem('fo-hist', JSON.stringify(NAVH)); } catch (e) { } location.hash = prev; return; }
  if (BACK_TO) { NAVH = []; go(BACK_TO); return; }
  if (typeof introRun === 'function' && !(S.cfg && S.cfg.intro === false)) { sessionStorage.removeItem('gj_intro'); introRun(); return; }   // 첫 화면: 인트로로
  toast('첫 화면입니다');
}
function goHome() { closeModal(); go('home'); }
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.getElementById('mdl')) closeModal(); });
function brandName() { return (S && S.co && (S.co.brand || (S.co.name ? S.co.name + ' 팩토리' : ''))) || '팩토리ONE'; }   // 화면 위 이름 (기본 설정 → 회사에서 고침)
function shell(r, title, body, back) {
  document.title = brandName() + ' · 팩토리ONE';
  var side = sideHtml(r);
  var u = urgentOpen(), ub = '';
  if (u.length) { var x = u[0], tx = ntext(x); ub = '<div class="urg" onclick="go(\'notice/' + x.id + '\')">' + ic('alert') + '<span>[' + t('urgent') + '] ' + esc(tx.t) + (u.length > 1 ? ' <small>+' + (u.length - 1) + '</small>' : '') + '</span><button>' + t('check') + '</button></div>'; }
  var bn = favBar().map(function (k) {
    if (k === '@menu') return '<a onclick="sideOpen()">' + ic('menu') + '<span>' + (useLang() ? '≡' : '전체 메뉴') + '</span></a>';
    var n = navOf(k); if (!canSee(n)) return '';
    var lb = n[0] === 'home' ? t('nav_home') : navLabel(n).replace(/\s*\(.*\)$/, '');   // 아래 막대는 짧게 (괄호 설명 뺌)
    return '<a class="' + (k === r ? 'on' : '') + '" onclick="go(\'' + k + '\')">' + ic(n[2]) + '<span>' + lb + '</span></a>';
  }).join('');
  var who = '<span class="who"><b>' + esc(ME.name) + '</b> · ' + t('role_' + ME.role) + ' · ' + today() + '</span>';
  var canBack = true;   // 첫 화면에서도 눌림 (갈 곳이 없으면 인트로를 다시 보여 줌)
  var bk = '<button class="btn sm bkb" onclick="goBack()" ' + (canBack ? '' : 'disabled') + ' aria-label="' + t('back') + '">' + ic('back') + '<span>' + t('back') + '</span></button>' +
    (r !== 'home' ? '<button class="btn sm bkb hb" onclick="goHome()" aria-label="' + t('toHome') + '">' + ic('home') + '<span>' + t('toHome') + '</span></button>' : '');
  return '<div class="shell' + (sideMini() ? ' mini' : '') + '"><nav class="side" id="side">' + side + '</nav><div class="main">' +
    '<div class="top"><button class="mbtn" onclick="sideOpen()" aria-label="메뉴">' + ic('menu') + '</button>' + bk + '<h1>' + title + '</h1>' + who + favBtn(r) + '<button class="btn sm gdb tourb" onclick="Tour.open()" aria-label="지금 화면 안내">' + ic('help') + '<span>안내</span></button>' + '<button class="btn sm gdb hvb" onclick="howtoOpen()" aria-label="작동법 영상">' + ic('play') + '<span>작동법 영상</span></button><button class="btn sm gdb" onclick="cbOpen()" aria-label="젬마봇">' + ic('help') + '<span>젬마봇</span></button>' + (r !== 'guide' ? '<button class="btn sm gdb" onclick="go(\'guide\')" aria-label="' + t('guide') + '">' + ic('help') + '<span>' + t('guide') + '</span></button>' : '') + '</div>' + ub +
    '<div class="cnt">' + body + '</div></div></div><div class="bnav">' + bn + '</div>';
}
function sideOpen() { var s = document.getElementById('side'); if (s) s.classList.add('open'); setTimeout(function () { document.addEventListener('click', sideAway, true); }, 0); }
function sideAway(e) { var s = document.getElementById('side'); if (s && !s.contains(e.target)) { sideClose(); } }
function sideClose() { var s = document.getElementById('side'); if (s) s.classList.remove('open'); document.removeEventListener('click', sideAway, true); }

/* ---------- 로그인 (체험판: 사번 + 비밀번호 4자리, 또는 체험 카드) ---------- */
function loginView() {
  var pick = [['ceo', '대표', '전체 조회·통계'], ['fm', '공장장', '생산·인원 총괄, 지시 하달'], ['adm', '관리자', '근태·직원·설정 관리'], ['lead', '반장', '작업반 실적 승인·마감'], ['wk', '작업자 (내국인)', '출퇴근·실적 입력'], ['wk:vi', '작업자 (베트남)', 'Tiếng Việt'], ['wk:ne', '작업자 (네팔)', 'नेपाली']];
  var cards = pick.map(function (p) {
    var a = p[0].split(':'), u = L('_user').find(function (x) { return x.role === a[0] && !x.off && (a[1] ? x.lang === a[1] : (a[0] !== 'wk' || x.lang === 'ko')) && x.demo; });
    if (!u) return '';
    return '<button class="rc" onclick="loginAs(\'' + u.id + '\')">' + ic(a[0] === 'wk' ? 'user' : a[0] === 'lead' ? 'users' : a[0] === 'adm' ? 'doc' : a[0] === 'fm' ? 'factory' : 'chart') + '<span><b>' + p[1] + '</b><span class="sub">' + esc(u.name) + ' · ' + p[2] + '</span></span></button>';
  }).join('');
  return '<div class="lg3"><canvas id="lg3c" aria-hidden="true"></canvas><div class="lg3v"></div></div>' +
    '<div class="login l3"><div class="hero"><div class="hd"><div class="mk">' + ic('factory') + '</div><div><h1>' + esc(brandName()) + '</h1><div class="sub">팩토리ONE · 50인 미만 제조공장 행정관리</div></div></div>' +
    '<p class="tg">생산·자재·사람·안전·결재를<br>' + (secMode() ? '사내망 PC 하나로.' : '휴대폰 하나로.') + '</p><div class="h3n">배경은 가상 3D 그림입니다 (실제 공장 위치·건물과 다릅니다)</div></div>' +
    '<div class="lgc"><div class="card"><h3>' + ic('login') + '사번으로 로그인</h3><div class="fl" style="grid-template-columns:1fr">' +
    fld('사번', inp('lgNo', '', { ph: '예) P012', attr: ' autocomplete="username" onkeydown="if(event.key===\'Enter\')loginPin()"' }), S.demo ? {} : { req: 1 }) +
    fld('비밀번호 (숫자 4자리)', inp('lgPin', '', { type: 'password', im: 'numeric', attr: ' autocomplete="current-password" onkeydown="if(event.key===\'Enter\')loginPin()"' }), S.demo ? { hint: '체험판은 비워 두고 「로그인」만 눌러도 들어갑니다 (사번을 넣으면 그 사람, 비우면 대표 화면).' } : { req: 1 }) +
    '</div><div style="margin-top:14px"><button class="btn pri" onclick="loginPin()">' + ic('login') + '로그인</button></div>' +
    (secMode() ? '' : '<div class="note">실제 사용 때는 작업자가 휴대폰번호로 가입 신청 → 관리자 승인 방식으로 바뀝니다 (서버 연결 뒤).</div>') + '</div>' +
    '<div class="card"><h3>' + ic('users') + '역할별로 둘러보기 (체험)</h3><div style="display:grid;gap:8px">' + cards + '</div></div></div>' +
    '<p class="sub lgf">방산·항공 정밀부품 가공 공장을 가정한 가상 예시 자료입니다. 이름·품번·거래처·숫자는 모두 지어 낸 값입니다. 실제 직원 정보를 넣지 마세요. · <a style="cursor:pointer" onclick="resetDemo()">체험 자료 처음으로</a></p></div>';
}
function loginAs(id) { var u = userOf(id); if (!u) return; ME = u; if (typeof accLog === 'function') accLog('로그인', u.id); localStorage.setItem(APP.meKey, u.id); location.hash = 'home'; render(); }
function loginPin() {
  var no = val('lgNo').toUpperCase(), pin = val('lgPin');
  var s = L('staff').find(function (x) { return String(x.no).toUpperCase() === no; }), u = s && userOfStaff(s.id);
  if (S.demo) {   // 체험판: 사번·비밀번호가 비거나 틀려도 들어감 (사번이 맞으면 그 사람, 아니면 대표)
    if (!u || u.off) u = L('_user').find(function (x) { return x.role === 'ceo' && !x.off; }) || L('_user')[0];
    if (u) loginAs(u.id); return;
  }
  if (!u || u.off || u.pin !== hashPin(pin)) { if (typeof accLog === 'function') accLog('로그인 실패', u ? u.id : '', '사번 ' + no.slice(0, 12)); toast('사번 또는 비밀번호가 맞지 않습니다'); return; }
  loginAs(u.id);
}
function logout() { if (ME && typeof accLog === 'function') accLog('로그아웃', ME.id); NAVH = []; try { sessionStorage.removeItem('fo-hist'); } catch (e) { } ME = null; localStorage.removeItem(APP.meKey); PI_KEY = null; location.hash = ''; render(); }
function resetDemo() { if (!confirm('이 기기의 체험 자료를 처음 상태로 되돌릴까요? 넣은 내용은 사라집니다.')) return; GJS.del(APP.key); localStorage.removeItem(APP.meKey); load(); render(); toast('처음 상태로 되돌렸습니다'); }

/* ---------- 언어 고르기 ---------- */
function langView(first) {
  var on = (S.cfg.langs || ['ko']).filter(function (k) { return LANGS[k]; });
  var head = first ? '언어를 고르세요 · Choose language · Chọn ngôn ngữ · भाषा छान्नुहोस्' : t('chooseLang');
  var b = '<div class="langs">' + on.map(function (k) { return '<button class="lb' + (ME.lang === k ? ' on' : '') + '" onclick="setLang(\'' + k + '\')">' + LANG_NAMES[k] + '</button>'; }).join('') + '</div>';
  if (first) return '<div class="login" style="max-width:560px"><div class="hd"><div class="mk">' + ic('globe') + '</div><div><h1 style="font-size:20px">' + head + '</h1></div></div>' + b + '</div>';
  return b;
}
function setLang(k) { ME.lang = k; ME.langSet = true; put('_user', ME); render(); }

/* ---------- 2단계 「준비 중」 화면 ---------- */
var SOON = {
  sales: ['수주 등록 → 작업지시(로트) 자동 생성', '출하 등록과 거래명세서·검사성적서 출력', '납기 관리·월 매출 집계', '이카운트·얼마에요로 넘길 엑셀'],
  bom: ['품번별 BOM(소재·표준부품·수량)', '품번별 공정 순서(라우팅)·표준 시간', '작업지시 때 소재 자동 출고', '외주(열처리·표면처리) 보냄·받음·비용'],
  qc: ['불량 등록(사진 첨부)·부적합 보고서', '불량 유형별 집계', '수입·공정·출하 검사 기록, 초도품 검사(FAI)', '검사성적서·로트 추적표'],
  equip: ['설비 목록', '일상점검 체크', '고장 신고(현장 사진) → 수리 이력'],
  safety: ['작업 전 안전점검(TBM)', '위험성평가 기록', '안전교육 이수 관리 (외국인은 모국어 교육자료 이수)', '중대재해처벌법 대응 기록 보관'],
  appr: ['구매요청·휴가·지출결의', '반장 → 관리자 → 대표 결재', '결재 대기 알림'],
  dreport: ['반장 일일보고 → 공장장 → 대표', '대표는 요약·결정 요청·긴급만 받기']
};
function soonView(n) {
  var a = SOON[n[0]] || [];
  return { title: n[1], html: '<div class="card soon"><h3>' + ic(n[2]) + esc(n[1]) + ' <span class="tag r">2단계 · 준비 중</span></h3><div class="sub" style="margin-bottom:8px">1단계 자료를 그대로 이어서 쓰도록 같은 저장 구조로 만들 예정입니다. 들어갈 기능:</div><ul style="margin:0;padding-left:20px">' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' };
}

function start() { load(); window.addEventListener('hashchange', render); render(); }

// 작동법 영상 (머리줄 단추) — 영상 파일은 media/howto.mp4, 인터넷 없이 같은 폴더에서 엶
function howtoOpen(src, title) {
  src = typeof src === 'string' ? src : 'media/howto.mp4'; title = typeof title === 'string' ? title : '팩토리ONE 작동법 영상 <span style="font-weight:400;font-size:15px;color:#C9D2DE">· 2분 40초 · 체험판 화면</span>';
  if (window.speechSynthesis) speechSynthesis.cancel();
  var d = document.createElement('div'); d.id = 'howto';
  d.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(10,14,22,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px';
  d.innerHTML = '<div style="width:min(1200px,100%);display:flex;align-items:center;justify-content:space-between;color:#fff;margin-bottom:10px"><b style="font-size:20px">' + title + '</b><button class="btn" onclick="howtoClose()">' + ic('x') + '닫기</button></div>' +
    '<div style="position:relative;width:min(1200px,100%)"><video src="' + src + '" controls playsinline preload="auto" style="display:block;width:100%;max-height:calc(100vh - 90px);background:#000"></video>' +
    '<button id="howtoPlay" style="display:none;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:18px 34px;font-size:22px;font-weight:700;color:#fff;background:#E8730C;border:0;border-radius:8px;cursor:pointer">▶ 소리와 함께 재생</button></div>' +
    '<div style="color:#C9D2DE;font-size:14px;margin-top:8px">음성 안내가 나옵니다. 소리가 안 들리면 컴퓨터 음량과 영상 아래 소리 단추를 확인하세요.</div>';
  d.onclick = function (e) { if (e.target === d) howtoClose(); };
  document.body.appendChild(d); try { localStorage.setItem('gj_howto_seen', '1'); } catch (e) { }
  var v = d.querySelector('video'), pb = d.querySelector('#howtoPlay');
  v.muted = false; v.volume = 1;
  pb.onclick = function () { pb.style.display = 'none'; v.play().catch(function () { pb.style.display = ''; }); };
  v.onplay = function () { pb.style.display = 'none'; };
  var pr = v.play(); if (pr && pr.catch) pr.catch(function () { pb.style.display = ''; });
  v.onerror = function () { v.outerHTML = '<div style="color:#fff;padding:40px;font-size:18px">영상 파일(' + src + ')을 찾지 못했습니다.</div>'; };
}
function howtoClose() { var d = document.getElementById('howto'); if (d) { var v = d.querySelector('video'); if (v) v.pause(); d.remove(); } }
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') howtoClose(); });
