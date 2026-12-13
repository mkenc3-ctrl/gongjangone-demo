// 팩토리ONE © 2026 이상호 — 개인정보 금고
// 주민등록번호·외국인등록번호·여권번호·계좌번호·신분증 사본을 「열람 암호」로 암호화해서 저장 (브라우저 안 AES-GCM 256, 키는 PBKDF2 20만 번)
// 관리자·대표만, 연 뒤 설정 분(기본 10분) 지나면 잠김, 열람·수정·내려받기는 모두 기록(pilog).
// 서버판: fo_pi 표는 fo_pi_get/fo_pi_put 함수로만 읽고 쓰며 함수가 기록을 남김 (db/schema.sql)
'use strict';
var PI_KEY = null, PI_UNTIL = 0, PI_TIMER = null;
var PI_FIELDS = [['rrn', '주민등록번호'], ['arc', '외국인등록번호'], ['passport', '여권번호'], ['passExp', '여권 만료일'], ['bank', '은행'], ['acct', '계좌번호'], ['holder', '예금주']];
var b64 = { e: function (buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }, d: function (s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; } };
function piOk() { return !!(window.crypto && crypto.subtle); }
async function piDerive(pw, salt) {
  var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function piEnc(data) { var iv = crypto.getRandomValues(new Uint8Array(12)); var ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, PI_KEY, typeof data === 'string' ? new TextEncoder().encode(data) : data); return { iv: b64.e(iv), ct: b64.e(ct) }; }
async function piDec(o, raw) { var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64.d(o.iv) }, PI_KEY, b64.d(o.ct)); return raw ? new Uint8Array(pt) : new TextDecoder().decode(pt); }
function piLog(staff, what) { R('pilog').push({ id: uid('pl'), staff: staff, what: what, by: ME.id, at: nowIso() }); save(); }
function piMin() { return S.cfg.piMinutes || 10; }
function piOpen() { return PI_KEY && Date.now() < PI_UNTIL; }
function piLock(msg) { PI_KEY = null; PI_UNTIL = 0; clearTimeout(PI_TIMER); if (msg) toast(msg); if ((location.hash || '').indexOf('#pi') === 0) render(); }
function piTouch() { PI_UNTIL = Date.now() + piMin() * 60000; clearTimeout(PI_TIMER); PI_TIMER = setTimeout(function () { piLock('개인정보 금고가 잠겼습니다 (' + piMin() + '분 지남)'); }, piMin() * 60000); }
function piMask(k, v) { if (!v) return ''; if (k === 'rrn' || k === 'arc') return v.slice(0, 6) + '-' + v.replace(/\D/g, '').slice(6, 7) + '******'; if (k === 'acct') return v.slice(0, 3) + '****' + v.slice(-3); if (k === 'passport') return v.slice(0, 2) + '*****' + v.slice(-2); return v; }

V.pi = function (arg) {
  if (!piOk()) return { title: '개인정보 금고', html: '<div class="note w">이 브라우저(또는 주소)에서는 암호화 기능을 쓸 수 없습니다. https 주소나 이 컴퓨터(localhost)에서 열어 주세요.</div>' };
  if (!S.cfg.pi) return { title: '개인정보 금고 만들기', html: piSetupView() };
  if (!piOpen()) return { title: '개인정보 금고', html: piUnlockView(arg) };
  if (arg && arg !== 'log') return { title: '개인정보 금고 · ' + esc(staffName(arg)), html: '<div id="piBox">' + empty('여는 중…') + '</div>', back: 'pi', after: function () { piStaffView(arg); } };
  if (arg === 'log') return { title: '금고 열람 기록', html: piLogView(), back: 'pi' };
  var st = L('staff').sort(function (a, b) { return a.no < b.no ? -1 : 1; });
  var h = '<div class="bar"><span class="tag ok">' + ic('lock') + ' 열림 · <span id="piLeft"></span></span><span class="sp"></span><button class="btn" onclick="go(\'pi/log\')">' + ic('log') + '열람 기록</button><button class="btn" onclick="piPwChange()">열람 암호 바꾸기</button><button class="btn dk" onclick="piLock(\'잠갔습니다\')">' + ic('lock') + '지금 잠그기</button></div>';
  h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>사번</th><th>이름</th><th>구분</th>' + PI_FIELDS.filter(function (f) { return f[0] !== 'holder' && f[0] !== 'passExp'; }).map(function (f) { return '<th>' + f[1] + '</th>'; }).join('') + '<th>사본</th></tr></thead><tbody>' +
    st.map(function (s) { var p = byId('pi', 'pi' + s.id), has = (p && p.has) || {}; return '<tr style="cursor:pointer" onclick="go(\'pi/' + s.id + '\')"><td class="sub">' + esc(s.no) + '</td><td><b>' + esc(s.name) + '</b>' + (s.status === 'off' ? ' <span class="tag">퇴사</span>' : '') + '</td><td class="sub">' + (s.foreign ? '외국인' : '내국인') + '</td>' + ['rrn', 'arc', 'passport', 'bank', 'acct'].map(function (k) { return '<td>' + (has[k] ? '<span class="tag ok">저장됨</span>' : (k === 'rrn' && !s.foreign) || (k === 'arc' && s.foreign) || k === 'acct' ? '<span class="tag warn">없음</span>' : '<span class="mut">-</span>') + '</td>'; }).join('') + '<td>' + (p && p.files && p.files.length ? p.files.length + '개' : '<span class="mut">-</span>') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  h += '<div class="sub">목록에는 「저장됨」 여부만 보입니다. 이름을 눌러 열면 그때마다 열람 기록이 남습니다.</div>';
  return { title: '개인정보 금고', html: h, after: piTick };
};
function piTick() { var e = document.getElementById('piLeft'); if (!e || !piOpen()) return; var s = Math.max(0, Math.round((PI_UNTIL - Date.now()) / 1000)); e.textContent = Math.floor(s / 60) + '분 ' + p2(s % 60) + '초 뒤 잠김'; setTimeout(piTick, 1000); }
function piSetupView() {
  return '<div class="card" style="max-width:640px" data-pi><h3>' + ic('lock') + '처음 한 번 — 열람 암호 정하기</h3><div class="note">이 암호로 개인정보를 잠급니다. <b>암호를 잊으면 금고 안 자료를 되살릴 수 없습니다.</b> 대표와 관리자 두 사람만 알고, 종이에 적어 금고에 보관하세요. 로그인 비밀번호와 다르게 정하세요.</div><div class="fl" style="grid-template-columns:1fr">' +
    fld('열람 암호 (10자 이상, 숫자·글자 섞어서)', inp('psA', '', { type: 'password', attr: ' autocomplete="new-password"' }), { req: 1 }) + fld('한 번 더', inp('psB', '', { type: 'password', attr: ' autocomplete="new-password"' }), { req: 1 }) +
    '</div><div style="margin-top:12px"><button class="btn pri" onclick="piSetup()">' + ic('lock') + '금고 만들기</button></div></div>';
}
async function piSetup() {
  var a = val('psA'), b = val('psB');
  if (a.length < 10 || !/\d/.test(a) || !/\D/.test(a)) { toast('10자 이상, 숫자와 글자를 섞어 주세요'); return; }
  if (a !== b) { toast('두 암호가 다릅니다'); return; }
  var salt = crypto.getRandomValues(new Uint8Array(16));
  PI_KEY = await piDerive(a, salt);
  var chk = await piEnc('gongjangone-ok');
  S.cfg.pi = { salt: b64.e(salt), chk: chk, at: nowIso(), by: ME.id }; save();
  piTouch(); piLog('', '금고 만듦'); toast('금고를 만들었습니다'); render();
}
function piUnlockView(arg) {
  return '<div class="card" style="max-width:520px" data-pi><h3>' + ic('lock') + '잠겨 있습니다</h3><div class="sub" style="margin-bottom:10px">열면 ' + piMin() + '분 동안 열려 있고, 무엇을 봤는지 기록에 남습니다.</div>' + fld('열람 암호', inp('puP', '', { type: 'password', attr: ' autocomplete="off" onkeydown="if(event.key===\'Enter\')piUnlock(\'' + (arg || '') + '\')"' })) + '<div style="margin-top:12px"><button class="btn pri" onclick="piUnlock(\'' + (arg || '') + '\')">' + ic('eye') + '열기</button></div></div>';
}
var PI_FAIL = 0, PI_WAIT = 0;
async function piUnlock(arg) {
  if (Date.now() < PI_WAIT) { toast('잠시 뒤 다시 해 주세요 (' + Math.ceil((PI_WAIT - Date.now()) / 1000) + '초)'); return; }
  var p = val('puP'); if (!p) return;
  try { PI_KEY = await piDerive(p, b64.d(S.cfg.pi.salt)); if (await piDec(S.cfg.pi.chk) !== 'gongjangone-ok') throw 0; }
  catch (e) { PI_KEY = null; PI_FAIL++; piLog('', '열기 실패'); if (PI_FAIL >= 5) { PI_WAIT = Date.now() + 300000; PI_FAIL = 0; toast('5번 틀려 5분 동안 막습니다'); } else toast('암호가 맞지 않습니다 (' + PI_FAIL + '/5)'); return; }
  PI_FAIL = 0; piTouch(); piLog('', '금고 열기'); go('pi' + (arg ? '/' + arg : ''));
}
async function piGet(sid) { var p = byId('pi', 'pi' + sid); if (!p || !p.enc) return {}; return JSON.parse(await piDec(p.enc)); }
async function piStaffView(sid) {
  var box = document.getElementById('piBox'), s = staffOf(sid); if (!box) return;
  var v; try { v = await piGet(sid); } catch (e) { box.innerHTML = '<div class="note w">풀 수 없습니다 (암호가 바뀌었거나 자료가 손상됨)</div>'; return; }
  piTouch(); piLog(sid, '열람');
  var p = byId('pi', 'pi' + sid) || {}, files = p.files || [];
  var h = '<div class="card" data-pi><h3>' + ic('lock') + esc(s.name) + ' <span class="sub">' + esc(s.no) + ' · ' + (s.foreign ? natName(s.nat) + ' · ' + esc(s.visa || '') : '내국인') + '</span><span class="r"><span class="tag ok"><span id="piLeft"></span></span></span></h3><div class="fl">' +
    PI_FIELDS.map(function (f) { var k = f[0]; if (k === 'rrn' && s.foreign) return ''; if (k === 'arc' && !s.foreign) return ''; return fld(f[1], inp('pv_' + k, v[k] || '', { type: k === 'passExp' ? 'date' : 'text', attr: ' autocomplete="off"' })); }).join('') +
    '</div><div class="row" style="margin-top:12px"><button class="btn pri" onclick="piSave(\'' + sid + '\')">' + ic('lock') + '암호화해서 저장</button><span class="sub">저장하면 화면에 보이던 값은 지워지고 「저장됨」만 남습니다.</span></div></div>';
  h += '<div class="card" data-pi><h3>' + ic('card') + '신분증·통장 사본 ' + files.length + '개</h3>' + (files.length ? files.map(function (f, i) { return '<div class="li"><div class="x"><b>' + esc(f.kind) + '</b><span class="sub">' + esc(f.name) + ' · ' + num(Math.round(f.size / 1024)) + 'KB · ' + f.at.slice(0, 10) + ' · ' + esc(userName(f.by)) + '</span></div><button class="btn sm" onclick="piFileOpen(\'' + sid + '\',' + i + ')">' + ic('eye') + '보기</button><button class="btn sm bad" onclick="piFileDel(\'' + sid + '\',' + i + ')">지우기</button></div>'; }).join('') : empty('없음')) +
    '<div class="row" style="margin-top:10px"><select id="pfK" style="width:auto">' + sel(s.foreign ? ['외국인등록증 앞', '외국인등록증 뒤', '여권 사진면', '통장 사본', '기타'] : ['신분증 앞', '신분증 뒤', '통장 사본', '기타']) + '</select><input type="file" id="pfF" accept="image/*,application/pdf" style="width:auto"><button class="btn" onclick="piFileAdd(\'' + sid + '\')">' + ic('plus') + '암호화해서 올리기</button></div><div class="sub" style="margin-top:6px">사진은 긴 변 1,600픽셀로 줄여 저장합니다. 체험판은 이 기기 저장 공간이 작아 파일 1개 2MB까지입니다.</div></div>';
  box.innerHTML = h; piTick();
}
async function piSave(sid) {
  if (!piOpen()) { piLock('잠겼습니다. 다시 열어 주세요'); return; }
  var v = {}, has = {};
  PI_FIELDS.forEach(function (f) { var e = document.getElementById('pv_' + f[0]); if (!e) return; var x = e.value.trim(); if (x) { v[f[0]] = x; has[f[0]] = 1; } });
  if (v.rrn && !/^\d{6}-?\d{7}$/.test(v.rrn)) { toast('주민등록번호 모양이 아닙니다 (13자리)'); return; }
  if (v.arc && !/^\d{6}-?\d{7}$/.test(v.arc)) { toast('외국인등록번호 모양이 아닙니다 (13자리)'); return; }
  var p = byId('pi', 'pi' + sid) || { id: 'pi' + sid, staff: sid, files: [] };
  p.enc = await piEnc(JSON.stringify(v)); p.has = has; put('pi', p); piTouch(); piLog(sid, '수정 (' + Object.keys(has).map(function (k) { return PI_FIELDS.find(function (f) { return f[0] === k; })[1]; }).join(', ') + ')');
  toast('암호화해서 저장했습니다'); go('pi');
}
function piShrink(file) {
  return new Promise(function (ok) {
    if (!/^image\//.test(file.type)) { file.arrayBuffer().then(function (b) { ok({ buf: new Uint8Array(b), type: file.type }); }); return; }
    var img = new Image(); img.onload = function () { var k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); c.toBlob(function (bl) { bl.arrayBuffer().then(function (b) { ok({ buf: new Uint8Array(b), type: 'image/jpeg' }); }); URL.revokeObjectURL(img.src); }, 'image/jpeg', 0.82); };
    img.src = URL.createObjectURL(file);
  });
}
async function piFileAdd(sid) {
  if (!piOpen()) { piLock('잠겼습니다'); return; }
  var f = document.getElementById('pfF').files[0]; if (!f) { toast('파일을 골라 주세요'); return; }
  var x = await piShrink(f); if (x.buf.length > 2 * 1024 * 1024) { toast('2MB가 넘습니다'); return; }
  var p = byId('pi', 'pi' + sid) || { id: 'pi' + sid, staff: sid, files: [], has: {} };
  if (!p.enc) p.enc = await piEnc('{}');
  p.files = (p.files || []).concat([{ kind: val('pfK'), name: f.name, type: x.type, size: x.buf.length, data: await piEnc(x.buf), at: nowIso(), by: ME.id }]);
  put('pi', p); piTouch(); piLog(sid, '사본 올림: ' + val('pfK')); toast('암호화해서 올렸습니다'); piStaffView(sid);
}
async function piFileOpen(sid, i) {
  if (!piOpen()) { piLock('잠겼습니다'); return; }
  var f = byId('pi', 'pi' + sid).files[i], buf = await piDec(f.data, true), url = URL.createObjectURL(new Blob([buf], { type: f.type }));
  piTouch(); piLog(sid, '사본 열람: ' + f.kind);
  modal('<h2>' + esc(f.kind) + ' <span class="sub">' + esc(staffName(sid)) + '</span></h2>' + (/pdf/.test(f.type) ? '<iframe src="' + url + '" style="width:100%;height:65vh;border:0"></iframe>' : '<img src="' + url + '" style="max-width:100%;max-height:65vh;display:block;margin:auto" oncontextmenu="return false">') + '<div class="note">화면을 찍거나 내려받지 마세요. 본 기록이 남았습니다.</div><div class="acts"><button class="btn" onclick="closeModal()">닫기</button></div>');
}
function piFileDel(sid, i) { var p = byId('pi', 'pi' + sid), f = p.files[i]; if (!confirm(f.kind + ' 사본을 지울까요?')) return; p.files.splice(i, 1); put('pi', p); piLog(sid, '사본 지움: ' + f.kind); piStaffView(sid); }
async function piPwChange() {
  var a = prompt('새 열람 암호 (10자 이상, 숫자·글자 섞어서)'); if (a === null) return;
  if (a.length < 10 || !/\d/.test(a) || !/\D/.test(a)) { toast('10자 이상, 숫자와 글자를 섞어 주세요'); return; }
  if (prompt('한 번 더') !== a) { toast('두 암호가 다릅니다'); return; }
  var rows = L('pi'), plain = [];
  for (var i = 0; i < rows.length; i++) { var r2 = rows[i], o = { v: r2.enc ? await piDec(r2.enc) : null, f: [] }; for (var j = 0; j < (r2.files || []).length; j++) o.f.push(await piDec(r2.files[j].data, true)); plain.push(o); }
  var salt = crypto.getRandomValues(new Uint8Array(16)); PI_KEY = await piDerive(a, salt);
  for (i = 0; i < rows.length; i++) { if (plain[i].v != null) rows[i].enc = await piEnc(plain[i].v); for (j = 0; j < plain[i].f.length; j++) rows[i].files[j].data = await piEnc(plain[i].f[j]); rows[i].up = nowIso(); }
  S.cfg.pi = { salt: b64.e(salt), chk: await piEnc('gongjangone-ok'), at: nowIso(), by: ME.id }; save(); piTouch(); piLog('', '열람 암호 바꿈 (' + rows.length + '명 다시 암호화)'); toast('바꿨습니다'); render();
}
function piLogView() {
  var lg = L('pilog').slice().reverse();
  return '<div class="bar"><span class="sp"></span><button class="btn" onclick="piLogCsv()">' + ic('down') + 'CSV</button></div><div class="card"><div class="tw"><table class="t"><thead><tr><th>시각</th><th>누가</th><th>누구 자료</th><th>무엇</th></tr></thead><tbody>' + (lg.length ? lg.slice(0, 300).map(function (l) { return '<tr><td class="sub">' + l.at.slice(0, 19).replace('T', ' ') + '</td><td>' + esc(userName(l.by)) + '</td><td>' + (l.staff ? esc(staffName(l.staff)) : '-') + '</td><td>' + esc(l.what) + '</td></tr>'; }).join('') : '<tr><td colspan="4">' + empty('기록 없음') + '</td></tr>') + '</tbody></table></div></div><div class="sub">이 기록은 고치거나 지울 수 없게 만들 예정입니다 (서버판: fo_pi_log 표, 함수로만 씀).</div>';
}
function piLogCsv() { var rows = [['시각', '열람자', '대상', '내용']]; L('pilog').forEach(function (l) { rows.push([l.at.replace('T', ' '), userName(l.by), staffName(l.staff), l.what]); }); csvDown('개인정보열람기록_' + today(), rows); }
