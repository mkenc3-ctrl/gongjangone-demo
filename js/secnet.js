// 공장ONE © 2026 이상호 — 방산 사내망(폐쇄망) 운영 (「사내 NAS·AI 구축 및 공장ONE 연계 방향」 보고서 2026-12-10 반영)
// 보안 회사(운영 방식)일 때: ① 인터넷 주소를 부르지 않음 — 도구는 app/vendor/ 반입 묶음에서 ② 문서 보안 등급·NAS 보관 위치
// ③ 사내 AI 서버(내부 주소만)로 요약·초안 — 결과는 초안, 담당자 확인 ④ 도입 단계(1·2·3)별 메뉴 ⑤ NAS 백업 알림
'use strict';
var CDN = 'https://cdn.jsdelivr.net/npm/';
function libUrl(u) {
  var sec = typeof S !== 'undefined' && S && S.co && S.co.opts && S.co.opts.sec;
  return sec && u.indexOf(CDN) === 0 ? new URL('vendor/' + u.slice(CDN.length), location.href).href : u;
}

/* ---------- 문서 보안 등급 (보고서 4-1) ---------- */
var SEC_LV = [
  ['1', '1등급 비밀', '군사기밀 — 공장ONE·NAS에 두지 않음 (회사 비밀관리 규정의 별도 장비·장소)'],
  ['2', '2등급 대외비', '방산 기술자료·도면·시험 원본·계약서 — 담당자만, AI 연결 안 함'],
  ['3', '3등급 사내 한정', '품질문서·작업표준·인사·급여·사내 규정 — 부서 권한 안에서'],
  ['4', '4등급 일반', '공지·양식·교육자료 — 공용']
];
var NAS_DIR = { hr: '02_경영지원', pay: '02_경영지원', fw: '02_경영지원', cust: '02_경영지원', buy: '02_경영지원', safe: '03_생산', eq: '03_생산', qc: '04_품질', dwg: '05_기술자료', cert: '01_공용', etc: '01_공용' };
var LV_DEF = { cust: '2', dwg: '2', cert: '4', etc: '4' };
function secLvOf(x) { return x.lv || LV_DEF[x.cat] || '3'; }
function secLvTag(x) { var l = secLvOf(x); return '<span class="tag' + (l === '2' ? ' bad' : l === '4' ? '' : ' warn') + '" style="font-size:11px">' + SEC_LV[+l - 1][1].slice(0, 3) + ' ' + SEC_LV[+l - 1][1].slice(4) + '</span>'; }
function nasRoot() { return (S.cfg.nas && S.cfg.nas.root) || '\\\\NAS'; }
function nasPath(cat) { return nasRoot() + '\\' + (NAS_DIR[cat] || '01_공용'); }
function secPickFields(cat) {   // 올리기 창에 들어가는 칸 (보안 회사일 때만)
  if (!secMode()) return '';
  return fld('보안 등급', '<select id="arLv">' + sel(SEC_LV.slice(1).map(function (l) { return [l[0], l[1] + ' — ' + l[2]]; }), LV_DEF[cat] || '3') + '</select>', { req: 1, cls: 'wf', hint: '1등급(비밀)은 올리지 마세요. 2등급은 AI 요약·초안에 쓰지 않습니다.' }) +
    fld('NAS 보관 위치 (원본)', inp('arNas', nasPath(cat), { ph: nasRoot() + '\\04_품질\\…' }), { cls: 'wf', hint: '원본은 NAS가 단일 보관소입니다. 여기는 찾기 쉽게 사본·목록으로 둡니다.' });
}

/* ---------- 사내 AI (보고서 6장·7-2) : Ollama 내부 주소만 ---------- */
function aiCfg() { return S.cfg.ai || {}; }
function aiOn() { return !!aiCfg().url; }
function aiAddrOk(u) { return /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|[a-z0-9-]+)(:\d+)?\/?$/i.test(u); }
function aiAsk(kind, text, ref) {   // kind: 요약 | 초안
  var c = aiCfg(); if (!c.url) return Promise.reject(new Error('사내 AI 서버 주소가 없습니다 (설정 → 사내망·AI)'));
  var p = kind === '요약' ? '다음 회사 문서를 한국어로 5줄 이내로 요약하세요. 숫자·날짜·품번은 그대로 옮기고, 모르는 것은 지어내지 마세요.\n\n' :
    '다음 내용을 바탕으로 한국어 업무 문서 초안을 쓰세요. 사실은 주어진 내용에서만 가져오고, 확인이 필요한 곳은 [확인 필요]로 표시하세요.\n\n';
  chg('ai', ref || '', '사내 AI ' + kind + ' 요청', (ME ? ME.name : '') + ' · ' + text.length + '자');   // 보고서 7-2-5: 요청 기록
  return fetch(c.url.replace(/\/+$/, '') + '/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: c.model || 'qwen2.5:7b', prompt: p + text.slice(0, 12000), stream: false }) })
    .then(function (r) { if (!r.ok) throw new Error('AI 서버 응답 ' + r.status); return r.json(); })
    .then(function (j) { return (j.response || '').trim(); });
}
function aiShow(kind, text, ref) {
  modal('사내 AI ' + kind + ' (초안)', '<div class="sub" id="aiSt">사내 AI 서버에 묻는 중… (' + esc(aiCfg().url) + ')</div><pre id="aiOut" style="white-space:pre-wrap;font:inherit;background:#F6F7F8;padding:10px;min-height:80px;margin-top:8px"></pre>' +
    '<div class="note">AI 답변은 초안입니다. 대외 제출·기술자료·검사성적서에 쓰기 전에 담당자가 원본과 대조하고 확인하세요.</div>' +
    '<div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" onclick="aiCopy()">' + ic('doc') + '복사</button><button class="btn pri" onclick="closeModal()">닫기</button></div>');
  aiAsk(kind, text, ref).then(function (s) { var o = document.getElementById('aiOut'); if (o) o.textContent = s || '(빈 답변)'; var t = document.getElementById('aiSt'); if (t) t.textContent = '받은 시각 ' + nowIso().slice(11, 16) + ' · 모델 ' + (aiCfg().model || 'qwen2.5:7b'); })
    .catch(function (e) { var t = document.getElementById('aiSt'); if (t) t.innerHTML = '<b style="color:#b91c1c">연결하지 못했습니다</b> — ' + esc(e.message || e) + '<br>AI 서버가 켜져 있는지, Ollama에 OLLAMA_ORIGINS(공장ONE 주소 허용)가 설정됐는지 확인하세요.'; });
}
function aiCopy() { var o = document.getElementById('aiOut'); if (o && navigator.clipboard) navigator.clipboard.writeText(o.textContent).then(function () { toast('복사했습니다'); }); }
function aiArchBtn(x) {   // 기존 자료 보기 화면의 「요약」 단추
  if (!aiOn() || !x.text) return '';
  if (secMode() && secLvOf(x) === '2') return '<span class="sub" style="margin-left:8px">2등급(대외비)은 AI에 쓰지 않음</span>';
  return '<button class="btn sm" onclick="aiShow(\'요약\', byId(\'arch\',\'' + x.id + '\').text, \'' + x.id + '\')">' + ic('star') + '사내 AI 요약</button>';
}

/* ---------- 도입 단계 (보고서 7-3) ---------- */
var STAGE2 = ['qc', 'insp', 'equip', 'dreport'];
var STAGE3 = ['work', 'prod', 'close', 'month', 'bom', 'sales', 'stock', 'buy', 'req'];
function stageHide(r) {
  var st = +(S.co.opts && S.co.opts.stage) || 3;
  return (st < 2 && STAGE2.indexOf(r) >= 0) || (st < 3 && STAGE3.indexOf(r) >= 0);
}

/* ---------- NAS 백업 알림 (보고서 7-2-4) ---------- */
function bakDays() { var d = localStorage.getItem('gj_bak'); return d ? dayDiff(d, today()) : 999; }
function bakTodo() {
  var lim = secMode() ? 1 : 7, n = bakDays();
  if (n < lim) return null;
  return [secMode() ? 'bad' : 'warn', '공장ONE 자료 백업 ' + (n >= 999 ? '한 번도 안 함' : n + '일 지남'), (secMode() ? '하루 한 번 백업 파일을 NAS ' + nasRoot() + '\\07_공장ONE 에 넣으세요' : '백업 파일을 USB·NAS에 보관하세요'), 'setup/data'];
}

/* ---------- 설정 → 사내망·AI ---------- */
function secSetHtml() {
  var a = aiCfg(), st = (S.co.opts && S.co.opts.stage) || '3';
  return '<div class="note">「사내 NAS·AI 구축 및 공장ONE 연계 방향」 기준. 보안 회사로 운영하면 공장ONE은 인터넷 주소를 부르지 않고, 필요한 도구는 반입 묶음(app\\vendor)에서 읽습니다.</div><div class="fl">' +
    fld('도입 단계', '<select id="ssSt">' + sel([['1', '1단계 — 인사·근태·외국인·보안교육·서약 (기본 행정부터)'], ['2', '2단계 — + 품질 기록·검사성적서·설비'], ['3', '3단계 — + 생산·자재·발주 (전체)']], String(st)) + '</select>', { cls: 'wf', hint: '단계에 없는 메뉴는 숨깁니다. 자료는 지우지 않습니다.' }) +
    fld('NAS 주소 (폴더 맨 위)', inp('ssNas', (S.cfg.nas && S.cfg.nas.root) || '', { ph: '\\\\NAS 또는 \\\\192.168.0.5' }), { hint: '보관 위치 기본값: 01_공용·02_경영지원·03_생산·04_품질·05_기술자료·06_보안·07_공장ONE' }) +
    fld('사내 AI 서버 주소', inp('ssAi', a.url || '', { ph: '비우면 AI 안 씀 · 예 http://192.168.0.20:11434' }), { hint: '내부 주소만 받습니다 (Ollama). 1단계는 비워 두고 시작하는 것을 권장' }) +
    fld('AI 모델 이름', inp('ssAm', a.model || '', { ph: 'qwen2.5:7b' })) +
    '</div><div class="sub" style="margin-top:8px">반입 묶음 상태: <span id="ssVend">확인 중…</span></div>' +
    '<div style="margin-top:14px"><button class="btn pri" onclick="secSetSave()">' + ic('check') + '저장</button></div>';
}
function secSetSave() {
  var u = val('ssAi').trim();
  if (u && !aiAddrOk(u)) { toast('사내(내부) 주소만 넣을 수 있습니다'); return; }
  S.co.opts = S.co.opts || {}; S.co.opts.stage = val('ssSt');
  S.cfg.nas = { root: val('ssNas').trim() }; S.cfg.ai = { url: u, model: val('ssAm').trim() };
  chg('cfg', 'secnet', '사내망·AI 설정', '단계 ' + S.co.opts.stage + (u ? ' · AI ' + u : ' · AI 없음')); save(); toast('저장했습니다'); render();
}
function secVendCheck() {
  var e = document.getElementById('ssVend'); if (!e) return;
  fetch('vendor/반입목록.txt', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.text(); })
    .then(function (t) { e.textContent = '있음 — ' + (t.split('\n')[0] || ''); })
    .catch(function () { e.innerHTML = '<b style="color:#b91c1c">없음</b> — 개발용 PC에서 「반입묶음만들기.py」로 만든 vendor 폴더를 승인 매체로 옮겨 app 폴더에 넣으세요. 없으면 글자 읽기·엑셀·zip·3D 인트로가 꺼집니다.'; });
}
