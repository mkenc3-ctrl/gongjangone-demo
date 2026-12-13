// 팩토리ONE © 2026 이상호 — 공지·긴급공지·라인 지시 (언어별 번역문, 읽음·완료 확인)
'use strict';
function ntext(n, lang) {
  lang = lang || curLang();
  var tr = n.tr && n.tr[lang];
  if (lang !== 'ko' && tr && (tr.t || tr.b)) return { t: tr.t || n.title, b: tr.b || n.body, tr: true };
  return { t: n.title, b: n.body, tr: lang === 'ko' };
}
function nBadge(n) { return (n.level === 'urgent' ? '<span class="tag bad">' + t('urgent') + '</span> ' : '') + (n.kind === 'order' ? '<span class="tag acc">' + t('order') + '</span>' : '<span class="tag info">' + t('notice') + '</span>'); }
function noticeLine(n) {
  var x = ntext(n), rd = readOf(n);
  return '<div class="li" style="cursor:pointer" onclick="go(\'notice/' + n.id + '\')"><div class="x"><b>' + nBadge(n) + ' ' + esc(x.t) + '</b><span class="sub">' + n.at.slice(0, 10) + ' ' + tm(n.at) + ' · ' + esc(userName(n.by)) + (n.due ? ' · ' + t('due') + ' ' + n.due : '') + '</span></div>' +
    (rd ? (n.kind === 'order' && rd.done ? '<span class="tag ok">' + t('done') + '</span>' : '<span class="tag">' + t('read') + '</span>') : '<span class="tag bad">' + t('unread') + '</span>') + '</div>';
}
function targetUsers(n) {
  return L('_user').filter(function (u) {
    if (u.off || u.id === n.by) return false;
    if (!n.to || n.to.all) return true;
    var s = staffOf(u.staff), ls = (u.lines || []).concat(s && s.ln ? [s.ln] : []);
    return (n.to.lines || []).some(function (x) { return ls.indexOf(x) >= 0; });
  });
}
function readStat(n) {
  var tu = targetUsers(n), o = { all: tu.length, read: 0, done: 0, unread: [] };
  tu.forEach(function (u) { var r = readOf(n, u); if (r) { o.read++; if (r.done) o.done++; } else o.unread.push(u); });
  return o;
}
function canWriteNotice() { return roleIn('adm fm ceo lead'); }
function canEditNotice(n) { return n.by === ME.id || roleIn('adm'); }

V.notice = function (arg) {
  if (arg && arg.indexOf('f:') !== 0) return noticeDetail(arg);
  var f = (arg || 'f:all').slice(2);
  var list = L('notice').filter(function (n) { return noticeFor(n); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  var cnt = { all: list.length, unread: list.filter(function (n) { return !readOf(n) && targetUsers(n).some(function (u) { return u.id === ME.id; }); }).length, order: list.filter(function (n) { return n.kind === 'order'; }).length, urgent: list.filter(function (n) { return n.level === 'urgent'; }).length };
  if (f === 'unread') list = list.filter(function (n) { return !readOf(n) && targetUsers(n).some(function (u) { return u.id === ME.id; }); });
  if (f === 'order') list = list.filter(function (n) { return n.kind === 'order'; });
  if (f === 'urgent') list = list.filter(function (n) { return n.level === 'urgent'; });
  var tb = function (k, lb) { return '<a class="' + (f === k ? 'on' : '') + '" onclick="go(\'notice/f:' + k + '\')">' + lb + ' ' + cnt[k] + '</a>'; };
  var h = '';
  if (canWriteNotice()) h += '<div class="bar">' + (roleIn('adm fm ceo') ? '<button class="btn pri" onclick="noticeNew(\'notice\')">' + ic('plus') + '공지 쓰기</button>' : '') + '<button class="btn' + (ME.role === 'lead' ? ' pri' : '') + '" onclick="noticeNew(\'order\')">' + ic('plus') + '지시 내리기</button><span class="sp"></span><span class="sub">긴급공지는 대상자 휴대폰 맨 위에 읽을 때까지 고정됩니다.</span></div>';
  h += '<div class="tabs">' + tb('all', useLang() ? t('notices') : '전체') + tb('unread', t('unread')) + tb('order', t('order')) + tb('urgent', t('urgent')) + '</div>';
  if (isMgr() || ME.role === 'lead') {
    h += '<div class="card"><div class="tw"><table class="t"><thead><tr><th>구분</th><th>제목</th><th>대상</th><th>쓴 사람</th><th>날짜</th><th class="n">읽음</th><th class="n">완료</th></tr></thead><tbody>' +
      (list.length ? list.map(function (n) { var st = readStat(n); return '<tr style="cursor:pointer" onclick="go(\'notice/' + n.id + '\')"><td>' + nBadge(n) + '</td><td><b>' + esc(n.title) + '</b>' + transMark(n) + '</td><td class="sub">' + toLabel(n) + '</td><td>' + esc(userName(n.by)) + '</td><td class="sub">' + n.at.slice(0, 10) + '</td><td class="n">' + st.read + '/' + st.all + '</td><td class="n">' + (n.kind === 'order' ? st.done + '/' + st.all : '-') + '</td></tr>'; }).join('') : '<tr><td colspan="7">' + empty(t('noNotice')) + '</td></tr>') + '</tbody></table></div></div>';
  } else h += '<div class="card">' + (list.length ? list.map(noticeLine).join('') : empty(t('noNotice'))) + '</div>';
  return { title: t('notices'), html: h };
};
function toLabel(n) { return !n.to || n.to.all ? '전체' : (n.to.lines || []).map(lineName).join(', '); }
function transMark(n) { var ks = Object.keys(n.tr || {}).filter(function (k) { return n.tr[k] && (n.tr[k].t || n.tr[k].b); }); return ks.length ? ' <span class="sub">· 번역 ' + ks.map(function (k) { return LANG_NAMES[k] || k; }).join('·') + '</span>' : ' <span class="sub">· 한국어만</span>'; }

function noticeDetail(id) {
  var n = byId('notice', id);
  if (!n || n.del || !noticeFor(n)) return { title: t('notices'), html: empty(t('noNotice')), back: 'notice' };
  var x = ntext(n), rd = readOf(n), mine = targetUsers(n).some(function (u) { return u.id === ME.id; });
  var h = '<div class="card"><div style="margin-bottom:8px">' + nBadge(n) + '</div><h2 style="margin:0 0 6px;font-size:22px;line-height:1.35">' + esc(x.t) + '</h2>' +
    '<div class="sub">' + n.at.slice(0, 10) + ' ' + tm(n.at) + ' · ' + esc(userName(n.by)) + (n.due ? ' · ' + t('due') + ' <b>' + n.due + '</b>' : '') + (isMgr() || ME.role === 'lead' ? ' · 대상 ' + toLabel(n) : '') + '</div>' +
    (!x.tr ? '<div class="note w">' + t('origKo') + '</div>' : '') +
    '<div style="white-space:pre-wrap;font-size:1.08em;margin:16px 0;line-height:1.7">' + esc(x.b) + '</div>' +
    (curLang() !== 'ko' && x.tr ? '<details><summary class="sub" style="cursor:pointer">' + t('showKo') + '</summary><div style="white-space:pre-wrap;margin-top:8px;padding:10px;background:#F7F7F4;border-radius:6px"><b>' + esc(n.title) + '</b>\n' + esc(n.body) + '</div></details>' : '');
  if (mine) {
    h += '<div class="row" style="margin-top:16px">';
    if (!rd) h += '<button class="big-btn in" style="max-width:420px" onclick="markRead(\'' + n.id + '\')">' + ic('check') + '<span>' + t('confirmRead') + '</span></button>';
    else if (n.kind === 'order' && !rd.done) h += '<span class="tag">' + t('read') + ' ' + tm(rd.at) + '</span><button class="big-btn out" style="max-width:420px" onclick="markDone(\'' + n.id + '\')">' + ic('check') + '<span>' + t('reportDone') + '</span></button>';
    else h += '<span class="tag ok" style="font-size:15px;padding:4px 12px">' + (rd.done ? t('done') + ' ' + tm(rd.doneAt) : t('read') + ' ' + rd.at.slice(0, 10) + ' ' + tm(rd.at)) + '</span>';
    h += '</div>';
  }
  if (canEditNotice(n)) h += '<div class="row" style="margin-top:16px;border-top:1px solid var(--line2);padding-top:12px"><button class="btn sm" onclick="noticeNew(\'' + n.kind + '\',\'' + n.id + '\')">' + ic('pen') + '고치기</button><button class="btn sm bad" onclick="noticeDel(\'' + n.id + '\')">' + ic('x') + '지우기</button></div>';
  h += '</div>';
  if (isMgr() || n.by === ME.id || (ME.role === 'lead' && n.to && n.to.lines && n.to.lines.some(function (l) { return (ME.lines || []).indexOf(l) >= 0; }))) {
    var st = readStat(n), tu = targetUsers(n);
    h += '<div class="card"><h3>' + ic('users') + '읽음 확인 · ' + st.read + ' / ' + st.all + '명' + (n.kind === 'order' ? ' · 완료 ' + st.done + '명' : '') + '</h3>';
    if (st.unread.length) h += '<div class="note w"><b>안 읽은 사람 ' + st.unread.length + '명</b>: ' + st.unread.map(function (u) { return esc(u.name); }).join(', ') + '<div style="margin-top:6px"><button class="btn sm" onclick="toast(\'휴대폰 알림은 서버 연결 뒤에 보낼 수 있습니다. 지금은 반장이 직접 알려 주세요.\')">다시 알리기</button></div></div>';
    h += '<div class="tw"><table class="t"><thead><tr><th>이름</th><th>라인</th><th>언어</th><th>읽은 때</th>' + (n.kind === 'order' ? '<th>완료</th>' : '') + '</tr></thead><tbody>' +
      tu.sort(function (a, b) { return (readOf(n, a) ? 1 : 0) - (readOf(n, b) ? 1 : 0); }).map(function (u) { var r = readOf(n, u), s = staffOf(u.staff); return '<tr><td><b>' + esc(u.name) + '</b> <span class="sub">' + ROLES[u.role] + '</span></td><td>' + esc(s ? lineName(s.ln) : '') + '</td><td class="sub">' + (LANG_NAMES[u.lang] || '') + (u.lang && u.lang !== 'ko' && !(n.tr && n.tr[u.lang] && n.tr[u.lang].t) ? ' <span class="tag warn">번역 없음</span>' : '') + '</td><td>' + (r ? r.at.slice(0, 10) + ' ' + tm(r.at) : '<span class="tag bad">안 읽음</span>') + '</td>' + (n.kind === 'order' ? '<td>' + (r && r.done ? '<span class="tag ok">완료 ' + tm(r.doneAt) + '</span>' + (r.memo ? ' <span class="sub">' + esc(r.memo) + '</span>' : '') : '-') + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div></div>';
  }
  return { title: t('notices'), html: h, back: 'notice' };
}
function markRead(id) { put('nread', { id: id + '_' + ME.id, notice: id, user: ME.id, at: nowIso() }); toast(t('saved')); render(); }
function markDone(id) { var r = byId('nread', id + '_' + ME.id) || { id: id + '_' + ME.id, notice: id, user: ME.id, at: nowIso() }; r.done = true; r.doneAt = nowIso(); put('nread', r); toast(t('saved')); render(); }
function noticeDel(id) { if (!confirm('이 공지를 지울까요? (기록은 남습니다)')) return; delRow('notice', id, '공지 지움'); go('notice'); }

function noticeNew(kind, id) {
  var n = id ? byId('notice', id) : null, isLead = ME.role === 'lead';
  n = n || { kind: kind || 'notice', level: 'normal', to: isLead ? { lines: (ME.lines || []).slice() } : { all: true }, title: '', body: '', tr: {}, due: kind === 'order' ? today() : '', until: today() };
  var lnOpts = isLead ? lines().filter(function (l) { return (ME.lines || []).indexOf(l.id) >= 0; }) : lines();
  var all = !n.to || n.to.all;
  var langs = (S.cfg.langs || []).filter(function (k) { return k !== 'ko' && LANGS[k]; });
  var h = '<h2>' + (id ? '고치기' : n.kind === 'order' ? '지시 내리기' : '공지 쓰기') + '</h2><div class="fl">' +
    fld('구분', '<select id="nKind" onchange="document.getElementById(\'nDueW\').style.display=this.value===\'order\'?\'\':\'none\'">' + sel(isLead ? [['order', '지시 (완료 보고 받음)']] : [['notice', '공지'], ['order', '지시 (완료 보고 받음)']], n.kind) + '</select>') +
    fld('중요도', '<select id="nLevel">' + sel(isLead ? [['normal', '일반']] : [['normal', '일반'], ['urgent', '긴급 (휴대폰 맨 위 고정)']], n.level) + '</select>', { hint: isLead ? '긴급공지는 관리자·공장장이 씁니다.' : '' }) +
    '<div class="f wf"><label>받는 사람 <span class="req">*</span></label>' + (isLead ? '' : '<label class="chk"><input type="radio" name="nTo" value="all"' + (all ? ' checked' : '') + '> 전체 직원</label><label class="chk"><input type="radio" name="nTo" value="lines"' + (all ? '' : ' checked') + '> 라인 고르기:</label>') +
    lnOpts.map(function (l) { return '<label class="chk"><input type="checkbox" class="nLn" value="' + l.id + '"' + (!all && n.to.lines.indexOf(l.id) >= 0 ? ' checked' : '') + '> ' + esc(l.name) + '</label>'; }).join('') + '</div>' +
    fld('제목 (한국어)', inp('nTitle', n.title, { ph: '예) 프레스 2호기 점검으로 14시까지 사용 금지' }), { req: 1, cls: 'wf' }) +
    fld('내용 (한국어)', '<textarea id="nBody" placeholder="쉬운 말로 짧게 써 주세요">' + esc(n.body) + '</textarea>', { req: 1, cls: 'wf' }) +
    '<div class="f" id="nDueW"' + (n.kind === 'order' ? '' : ' style="display:none"') + '><label>기한</label>' + inp('nDue', n.due, { type: 'date' }) + '</div>' +
    fld('긴급 고정 끝나는 날', inp('nUntil', n.until || today(), { type: 'date' }), { hint: '긴급일 때만 씀' }) + '</div>' +
    '<h3 style="margin:18px 0 6px;font-size:15px">번역문 (선택)</h3><div class="sub" style="margin-bottom:8px">넣지 않은 언어는 한국어 원문이 나갑니다. 자동 번역은 2차 개발에서 붙입니다.</div>' +
    langs.map(function (k) { var tr = (n.tr || {})[k] || {}; return '<details' + (tr.t ? ' open' : '') + ' style="border:1px solid var(--line);border-radius:6px;padding:8px 12px;margin-bottom:8px"><summary style="cursor:pointer;font-weight:700">' + LANG_NAMES[k] + (tr.t ? ' <span class="tag ok">있음</span>' : '') + '</summary><div class="fl" style="margin-top:8px">' + fld('제목', inp('nT_' + k, tr.t || ''), { cls: 'wf' }) + fld('내용', '<textarea id="nB_' + k + '">' + esc(tr.b || '') + '</textarea>', { cls: 'wf' }) + '</div></details>'; }).join('') +
    '<div class="acts"><button class="btn" onclick="closeModal()">취소</button><button class="btn pri" onclick="noticeSave(\'' + (id || '') + '\')">' + ic('check') + '올리기</button></div>';
  modal(h);
}
function noticeSave(id) {
  var n = id ? byId('notice', id) : { id: uid('n'), by: ME.id };
  var title = val('nTitle'), body = val('nBody');
  if (!title || !body) { toast('제목과 내용을 넣어 주세요'); return; }
  var toAll = ME.role !== 'lead' && (document.querySelector('input[name=nTo]:checked') || {}).value === 'all';
  var lns = [].slice.call(document.querySelectorAll('.nLn:checked')).map(function (e) { return e.value; });
  if (!toAll && !lns.length) { toast('받을 라인을 하나 이상 골라 주세요'); return; }
  n.kind = val('nKind'); n.level = val('nLevel'); n.title = title; n.body = body; n.to = toAll ? { all: true } : { lines: lns };
  n.due = n.kind === 'order' ? val('nDue') : ''; n.until = n.level === 'urgent' ? (val('nUntil') || today()) : '';
  n.tr = {};
  (S.cfg.langs || []).forEach(function (k) { if (k === 'ko') return; var tt = val('nT_' + k), bb = val('nB_' + k); if (tt || bb) n.tr[k] = { t: tt, b: bb }; });
  if (id) chg('notice', id, '공지 고침', '');
  put('notice', n); closeModal(); toast('올렸습니다'); go('notice/' + n.id);
}
