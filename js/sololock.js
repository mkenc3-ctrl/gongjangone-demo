// 팩토리ONE © 2026 이상호 — 관리자 한 명 운영(SOLO)일 때 관리자 비밀번호 (2026-12-24)
// 실제 회사 자료(체험 자료가 아님)일 때만: 처음 한 번 비밀번호를 정하고, 창을 열 때·자리 비움 잠금을 풀 때 묻는다.
// 사내망의 다른 PC에서 주소만 알고 급여·명부 화면을 여는 것을 막기 위함. 잊으면 개발자 비밀번호로 풀고 새로 정함.
function soloNeed() { return typeof SOLO !== 'undefined' && SOLO && S && !S.demo && ME && ME.role === 'adm'; }
function soloBox(title, sub, btn, two) {
  var d = document.getElementById('soloScr'); if (d) d.remove();
  d = document.createElement('div'); d.id = 'soloScr';
  d.style.cssText = 'position:fixed;inset:0;z-index:2100;background:#1A2B3A;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;text-align:center';
  d.innerHTML = '<div style="font-size:24px;font-weight:700">' + esc(title) + '</div><div style="color:#C9D2DE;max-width:440px">' + sub + '</div>' +
    '<input id="soloP1" type="password" inputmode="numeric" autocomplete="off" placeholder="비밀번호 (숫자 4~8자리)" style="font-size:20px;padding:8px 12px;width:240px;text-align:center">' +
    (two ? '<input id="soloP2" type="password" inputmode="numeric" autocomplete="off" placeholder="한 번 더" style="font-size:20px;padding:8px 12px;width:240px;text-align:center">' : '') +
    '<div id="soloMsg" style="color:#FDBA74;min-height:20px"></div><button class="btn pri" id="soloGo" style="font-size:18px;padding:8px 28px">' + esc(btn) + '</button>' +
    (two ? '' : '<button class="btn sm" style="margin-top:14px" onclick="soloForgot()">비밀번호를 잊었을 때</button>');
  document.body.appendChild(d);
  var p1 = document.getElementById('soloP1'); setTimeout(function () { p1.focus(); }, 50);
  d.addEventListener('keydown', function (e) { if (e.key === 'Enter') document.getElementById('soloGo').click(); });
  return d;
}
function soloMsg(m) { var e = document.getElementById('soloMsg'); if (e) e.textContent = m; }
function soloSet(after) {
  var d = soloBox('관리자 비밀번호 정하기', '이 프로그램을 여는 비밀번호를 정해 주세요. 사내망의 다른 PC에서 급여·명부 화면을 함부로 열지 못하게 합니다.<br>정한 비밀번호는 종이에 적어 금고 등 안전한 곳에 두세요.', '정하기', true);
  document.getElementById('soloGo').onclick = function () {
    var a = document.getElementById('soloP1').value, b = document.getElementById('soloP2').value;
    if (!/^[0-9]{4,8}$/.test(a)) return soloMsg('숫자 4~8자리로 정해 주세요');
    if (/^(\d)\1+$/.test(a) || '0123456789'.indexOf(a) >= 0 || '9876543210'.indexOf(a) >= 0) return soloMsg('1111·1234처럼 쉬운 번호는 쓸 수 없습니다');
    if (a !== b) return soloMsg('두 번 넣은 번호가 다릅니다');
    ME.pin = hashPin(a); delete ME.mustPin; if (typeof chg === 'function') chg('_user', ME.id, '관리자 비밀번호 정함'); save();
    try { sessionStorage.setItem('gj_solo_ok', '1'); } catch (e) { }
    d.remove(); if (typeof toast === 'function') toast('관리자 비밀번호를 정했습니다'); if (after) after();
  };
}
function soloAsk(title, sub, after) {
  var d = soloBox(title, sub, '열기', false), bad = 0;
  document.getElementById('soloGo').onclick = function () {
    var a = document.getElementById('soloP1').value;
    if (hashPin(a) !== ME.pin) { bad++; document.getElementById('soloP1').value = ''; if (typeof accLog === 'function') accLog('로그인 실패', ME.id, '관리자 비밀번호 틀림'); return soloMsg(bad >= 5 ? '5번 틀렸습니다. 잠시 뒤 다시 해 주세요' : '비밀번호가 맞지 않습니다'); }
    try { sessionStorage.setItem('gj_solo_ok', '1'); } catch (e) { }
    if (typeof accLog === 'function') accLog('login', ME.id, '관리자 비밀번호');
    d.remove(); if (after) after();
  };
}
function soloForgot() {
  var pw = prompt('개발자 비밀번호를 넣으면 관리자 비밀번호를 지우고 새로 정할 수 있습니다.'); if (!pw) return;
  if (typeof nasFetch !== 'function') return soloMsg('NAS에 연결되어 있을 때만 됩니다');
  nasFetch('api/chop/dev', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pw: pw }) }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) {
      if (!r.ok) throw new Error(j.err || '개발자 비밀번호가 맞지 않습니다');
      nasFetch('api/chop/leave', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Dev': j.tok || '' }, body: '{}' }).catch(function () { });
      delete ME.pin; if (typeof chg === 'function') chg('_user', ME.id, '관리자 비밀번호 지움 (개발자 비밀번호로)'); save(); soloSet(function () { render(); });
    });
  }).catch(function (e) { soloMsg(e.message || '개발자 비밀번호 확인에 실패했습니다'); });
}
function soloGate() {
  if (!soloNeed()) return;
  if (!ME.pin) return soloSet(function () { render(); });
  var ok = false; try { ok = sessionStorage.getItem('gj_solo_ok') === '1'; } catch (e) { }
  if (!ok) soloAsk('팩토리ONE', esc(S.co.name || '') + ' · 관리자 비밀번호를 넣어 주세요', function () { render(); });
}
if (typeof lockOff === 'function') {   // 자리 비움 잠금도 비밀번호로 풀기
  var lockOff0 = lockOff;
  lockOff = function () {
    if (!soloNeed() || !ME.pin) return lockOff0();
    soloAsk('화면이 잠겼습니다', '관리자 비밀번호를 넣으면 다시 열립니다', function () { lockOff0(); });
  };
}
