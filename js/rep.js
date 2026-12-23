// 팩토리ONE © 2026 이상호 — 보고·전달 (2026-12-20 사장님 「피라미드식 보고 메시지 보내기 · 직원 골라 보내기 · 보고 체계 느낌으로」)
// 위로 보고: 작업자 → 반장 → 공장장·관리자 → 대표 (한 단계씩, 받은 사람이 「위로 올리기」). 긴급은 위 단계 모두에게 바로.
// 아래로 전달: 대표 → 공장장·관리자 → 반장 → 그 반 작업자 (모두 또는 골라서). 사람 골라 보내기도 됨.
// 자료 칸 rep: {no, kind:up|down|pick, from, fromName, cat, lv:보통|중요|긴급, text, to:[사용자], read:{id:시각}, state:올림|처리 끝, log:[{by,name,act,text,at}]}
'use strict';
var REP_CAT = ['설비 고장', '불량·품질', '안전', '자재 부족', '납기', '사람·근무', '건의', '기타'];
var REP_LV = { '긴급': 'bad', '중요': 'acc', '보통': '' };
function repRank(u) { return { wk: 0, lead: 1, fm: 2, adm: 2, ceo: 3 }[u && u.role] || 0; }
function repUsers() { return L('_user').filter(function (u) { return !u.off; }); }
function repLines(u) { var s = staffOf(u.staff); return (u.lines || []).concat(s && s.ln ? [s.ln] : []); }
function repUp(u) {   // 바로 위 사람들
  var us = repUsers();
  if (u.role === 'wk') { var s = staffOf(u.staff), ld = us.filter(function (x) { return x.role === 'lead' && s && s.ln && (x.lines || []).indexOf(s.ln) >= 0; }); if (ld.length) return ld; }
  if (u.role === 'wk' || u.role === 'lead') { var fm = us.filter(function (x) { return x.role === 'fm' || x.role === 'adm'; }); if (fm.length) return fm; }
  return us.filter(function (x) { return x.role === 'ceo' && x.id !== u.id; });
}
function repAllUp(u) { return repUsers().filter(function (x) { return x.id !== u.id && repRank(x) > repRank(u); }); }
function repDown(u) {   // 바로 아래 사람들
  var us = repUsers();
  if (u.role === 'ceo') return us.filter(function (x) { return x.role === 'fm' || x.role === 'adm'; });
  if (u.role === 'fm' || u.role === 'adm') return us.filter(function (x) { return x.role === 'lead'; });
  if (u.role === 'lead') return us.filter(function (x) { return x.role === 'wk' && repLines(x).some(function (l) { return (u.lines || []).indexOf(l) >= 0; }); });
  return [];
}
function repPickable(u) { return u.role === 'wk' ? repAllUp(u) : repUsers().filter(function (x) { return x.id !== u.id; }); }
function repName(id) { var u = userOf(id); return u ? u.name + ' ' + t('role_' + u.role) : '?'; }
function repMine() { return L('rep').filter(function (x) { return (x.to || []).indexOf(ME.id) >= 0; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }
function repUnread() { return repMine().filter(function (x) { return !(x.read || {})[ME.id]; }); }
function repSent() { return L('rep').filter(function (x) { return x.from === ME.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }); }
function repUids(arr) { var o = {}; return arr.map(function (u) { return u.id || u; }).filter(function (id) { if (o[id] || id === ME.id) return false; o[id] = 1; return true; }); }

/* ---------- 보내기 창 ---------- */
var REP_PH = [];   // 2026-12-23 사진 (최대 3장, 1000px로 줄여 기록에 넣음 → NAS로 함께 감)
function repPhoto(e) { var fs = [].slice.call(e.files || []).slice(0, 3 - REP_PH.length); if (!fs.length) return toast('사진은 3장까지입니다'); var n = fs.length; fs.forEach(function (f) { shrinkImg(f, 1000, function (d) { if (d) REP_PH.push(d); if (--n === 0) repPhDraw(); }); }); e.value = ''; }
function repPhDraw() { var b = document.getElementById('rpPv'); if (b) b.innerHTML = REP_PH.map(function (d, i) { return '<span class="rpph"><img src="' + d + '"><a onclick="REP_PH.splice(' + i + ',1);repPhDraw()">빼기</a></span>'; }).join(''); }
function repNew(kind) {
  if (!document.getElementById('rpTx')) REP_PH = [];
  kind = kind || (ME.role === 'wk' ? 'up' : 'up');
  var up = repUp(ME), dn = repDown(ME), pk = repPickable(ME);
  var tabs = [['up', '위로 보고'], ['down', '아래로 전달'], ['pick', '사람 골라 보내기']].filter(function (x) { return x[0] !== 'down' || dn.length; }).filter(function (x) { return x[0] !== 'up' || up.length; });
  if (!tabs.some(function (x) { return x[0] === kind; })) kind = tabs[0] ? tabs[0][0] : 'pick';
  var who = kind === 'up' ? '<div class="note">받는 사람: <b>' + up.map(function (u) { return esc(repName(u.id)); }).join(', ') + '</b><br><span class="sub">긴급으로 보내면 대표까지 위 단계 모두에게 바로 갑니다.</span></div>'
    : '<div class="rpk">' + (kind === 'down' ? dn : pk).map(function (u) { return '<label><input type="checkbox" class="rpu" value="' + u.id + '"' + (kind === 'down' ? ' checked' : '') + '> ' + esc(repName(u.id)) + '</label>'; }).join('') + '</div>' +
      '<div class="row" style="margin-top:6px"><button class="btn sm" onclick="document.querySelectorAll(\'.rpu\').forEach(function(c){c.checked=true})">모두 고르기</button><button class="btn sm" onclick="document.querySelectorAll(\'.rpu\').forEach(function(c){c.checked=false})">모두 빼기</button></div>';
  var tx0 = (document.getElementById('rpTx') || {}).value || '';
  modal('<h3>' + ic('flag') + '보고·전달 보내기</h3>' +
    '<div class="tabs">' + tabs.map(function (x) { return '<a class="' + (x[0] === kind ? 'on' : '') + '" onclick="repNew(\'' + x[0] + '\')">' + x[1] + '</a>'; }).join('') + '</div>' + who +
    '<div class="fm" style="margin-top:12px"><label>1. 무엇에 대한 것인가요 <b style="color:var(--bad)">*</b><select id="rpCat">' + REP_CAT.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></label>' +
    '<label>2. 얼마나 급한가요<select id="rpLv"><option>보통</option><option>중요</option><option>긴급</option></select></label>' +
    '<label>3. 내용 <b style="color:var(--bad)">*</b><textarea id="rpTx" rows="4" placeholder="예) 2번 MCT 주축에서 소리가 납니다. 오후 작업 멈추고 점검이 필요합니다."></textarea></label>' +
    '<label>4. 사진 (있으면, 3장까지)<input type="file" accept="image/*" capture="environment" multiple onchange="repPhoto(this)"></label><div id="rpPv" class="rpk"></div>' +
    '<div class="sub">도면·대외비 제품은 찍지 마세요.</div></div>' +
    '<div class="row" style="margin-top:12px"><button class="btn pri" onclick="repSave(\'' + kind + '\')">' + ic('check') + '보내기</button><button class="btn" onclick="closeModal()">닫기</button></div>');
  if (tx0) document.getElementById('rpTx').value = tx0; repPhDraw();   // 탭을 바꿔도 쓴 글·사진 그대로
}
function repSave(kind) {
  var tx = (document.getElementById('rpTx').value || '').trim(), lv = document.getElementById('rpLv').value, cat = document.getElementById('rpCat').value;
  if (!tx) return toast('내용을 적어 주세요');
  var to = kind === 'up' ? (lv === '긴급' ? repAllUp(ME) : repUp(ME)) : [].slice.call(document.querySelectorAll('.rpu:checked')).map(function (c) { return c.value; });
  to = repUids(to); if (!to.length) return toast('받을 사람을 골라 주세요');
  var n = L('rep').length + 1, x = put('rep', { no: 'RP-' + today().replace(/-/g, '').slice(2) + '-' + String(n).padStart(3, '0'), kind: kind, from: ME.id, fromName: ME.name, cat: cat, lv: lv, text: tx, photos: REP_PH.slice(0, 3), to: to, read: {}, state: '올림', log: [] }); REP_PH = [];
  chg('rep', x.id, (kind === 'up' ? '보고 올림 ' : '전달 보냄 ') + x.no + ' (' + lv + ')', to.length + '명');
  closeModal(); toast(to.length + '명에게 보냈습니다'); go('rep/sent');
}

/* ---------- 받은 사람이 하는 일 ---------- */
function repAct(id, a) {
  var x = byId('rep', id); if (!x) return;
  var tx = '';
  if (a === 'reply') { tx = prompt('답을 적어 주세요'); if (!tx) return; }
  if (a === 'upward') { var up = repUids(repUp(ME)).filter(function (u) { return x.to.indexOf(u) < 0; }); if (!up.length) return toast('더 올릴 윗사람이 없습니다'); x.to = x.to.concat(up); tx = up.map(repName).join(', '); }
  if (a === 'downward') { var dn = repUids(repDown(ME)).filter(function (u) { return x.to.indexOf(u) < 0; }); if (!dn.length) return toast('전달할 아랫사람이 없습니다'); if (!confirm(dn.map(repName).join(', ') + '에게 전달할까요?')) return; x.to = x.to.concat(dn); tx = dn.map(repName).join(', '); }
  if (a === 'done') { x.state = '처리 끝'; }
  x.log = (x.log || []).concat([{ by: ME.id, name: ME.name, act: { reply: '답', upward: '위로 올림', downward: '아래로 전달', done: '처리 끝' }[a], text: tx, at: nowIso() }]);
  put('rep', x); chg('rep', x.id, x.no + ' ' + x.log[x.log.length - 1].act, tx.slice(0, 40)); render();
}
function repCard(x, mine) {
  var rd = x.read || {}, nRead = (x.to || []).filter(function (u) { return rd[u]; }).length;
  var h = '<div class="card rpc' + (x.lv === '긴급' ? ' urg' : '') + '"><div class="rph">' + (x.lv !== '보통' ? '<span class="tag ' + REP_LV[x.lv] + '">' + x.lv + '</span> ' : '') +
    '<span class="tag">' + esc(x.cat) + '</span> <b>' + (x.kind === 'up' ? '보고' : '전달') + '</b> <span class="sub">' + esc(x.no) + ' · ' + esc(repName(x.from)) + ' → ' + (x.to || []).map(function (u) { return esc(repName(u).split(' ')[0]); }).join(', ') + ' · ' + esc(String(x.at).slice(5, 16).replace('T', ' ')) + '</span>' +
    (x.state === '처리 끝' ? ' <span class="tag ok">처리 끝</span>' : '') + '<span class="r sub">읽음 ' + nRead + '/' + (x.to || []).length + '</span></div>' +
    '<div class="rpt">' + esc(x.text).replace(/\n/g, '<br>') + '</div>' + ((x.photos || []).length ? '<div class="rpk" style="margin-top:6px">' + x.photos.map(function (d) { return /^data:image\//.test(d) ? '<a onclick="modal(\'<img src=&quot;' + d + '&quot; style=&quot;max-width:100%&quot;><div class=&quot;row&quot; style=&quot;margin-top:8px&quot;><button class=&quot;btn&quot; onclick=&quot;closeModal()&quot;>닫기</button></div>\')"><img src="' + d + '" style="width:96px;height:72px;object-fit:cover;border:1px solid var(--line)"></a>' : ''; }).join('') + '</div>' : '');
  (x.log || []).forEach(function (l) { h += '<div class="rpl"><b>' + esc(l.name) + '</b> ' + esc(l.act) + (l.text ? ': ' + esc(l.text) : '') + ' <span class="sub">' + esc(String(l.at).slice(5, 16).replace('T', ' ')) + '</span></div>'; });
  if (!mine && x.state !== '처리 끝') h += '<div class="row" style="margin-top:10px"><button class="btn sm pri" onclick="repAct(\'' + x.id + '\',\'reply\')">' + ic('pen') + '답 달기</button>' +
    (repUp(ME).length ? '<button class="btn sm" onclick="repAct(\'' + x.id + '\',\'upward\')">' + ic('arru') + '위로 올리기</button>' : '') +
    (repDown(ME).length ? '<button class="btn sm" onclick="repAct(\'' + x.id + '\',\'downward\')">' + ic('arrd') + '아래로 전달</button>' : '') +
    (repRank(ME) >= 1 ? '<button class="btn sm" onclick="repAct(\'' + x.id + '\',\'done\')">' + ic('check') + '처리 끝</button>' : '') + '</div>';
  return h + '</div>';
}
V.rep = function (arg) {
  var f = arg || 'in', mine = repMine(), sent = repSent(), un = repUnread();
  if (f === 'in') un.forEach(function (x) { x.read = x.read || {}; x.read[ME.id] = nowIso(); put('rep', x); });   // 열면 읽음
  var list = f === 'sent' ? sent : f === 'all' ? L('rep').sort(function (a, b) { return a.at < b.at ? 1 : -1; }) : mine;
  var tb = function (k, l, n) { return '<a class="' + (f === k ? 'on' : '') + '" onclick="go(\'rep/' + k + '\')">' + l + (n ? ' <span class="tag bad">' + n + '</span>' : '') + '</a>'; };
  var h = '<div class="bar"><button class="btn pri" onclick="repNew(\'up\')">' + ic('arru') + '위로 보고</button>' + (repDown(ME).length ? '<button class="btn" onclick="repNew(\'down\')">' + ic('arrd') + '아래로 전달</button>' : '') +
    '<button class="btn" onclick="repNew(\'pick\')">' + ic('users') + '사람 골라 보내기</button><span class="sp"></span><span class="sub">작업자 → 반장 → 공장장·관리자 → 대표 · 긴급은 대표까지 바로</span></div>';
  h += '<div class="tabs">' + tb('in', '받은 것', un.length) + tb('sent', '보낸 것') + (roleIn('adm ceo') ? tb('all', '전체') : '') + '</div>';
  h += list.length ? list.slice(0, 80).map(function (x) { return repCard(x, f === 'sent' || x.from === ME.id); }).join('') : empty(f === 'sent' ? '보낸 것이 없습니다' : '받은 보고·전달이 없습니다');
  return { title: '보고·전달', html: h };
};

/* ---------- 메뉴 · 첫 화면 줄 · 긴급 소리 ---------- */
(function () {
  if (typeof NAV === 'undefined') return;
  var i = NAV.findIndex(function (n) { return n[0] === 'dreport'; });
  NAV.splice(i >= 0 ? i : NAV.length, 0, ['rep', '보고·전달', 'flag', '*', '결재·보고']);
  var oh = V.home;
  V.home = function () {
    var o = oh.apply(this, arguments); if (!ME || SOLO) return o;
    var un = repUnread(), urg = un.filter(function (x) { return x.lv === '긴급'; });
    var bar = '<div class="m6bar rpbar' + (urg.length ? '' : ' calm') + '" onclick="go(\'rep\')"><b>보고·전달 ' + (un.length ? un.length + '건 새로' : '') + '</b><span>' +
      (un.length ? un.slice(0, 3).map(function (x) { return esc((x.lv !== '보통' ? '[' + x.lv + '] ' : '') + x.fromName + ': ' + x.text.slice(0, 24)); }).join(' · ') : '새로 받은 것이 없습니다') +
      '</span><em onclick="event.stopPropagation();repNew(\'up\')">' + (ME.role === 'wk' ? '보고하기 ＋' : '보내기 ＋') + '</em></div>';
    var k = o.html.indexOf('<div class="m6bar');
    o.html = k >= 0 ? o.html.slice(0, k) + bar + o.html.slice(k) : bar + o.html;
    var said = JSON.parse(sessionStorage.getItem('fo-rpsaid') || '[]'), nw = urg.filter(function (x) { return said.indexOf(x.id) < 0; });
    if (nw.length && typeof voiceSay === 'function') { setTimeout(function () { try { voiceSay(['긴급 보고가 있습니다. ' + nw[0].fromName + '. ' + nw[0].text.slice(0, 60)]); } catch (e) { } }, 900); sessionStorage.setItem('fo-rpsaid', JSON.stringify(said.concat(nw.map(function (x) { return x.id; })))); }
    return o;
  };
})();
