// 팩토리ONE © 2026 이상호 — 젬마봇 17단계 (chat16.js 다음에 읽음)
// 작업자 일상 질문: 근무 시간·점심, 아파요·못 와요·늦어요, 다쳤어요(안전 먼저), 기계 이상, 불량 났어요, 보호구, 내 비자, 잔업·특근·토요일, 기숙사·통역, 한국어 몰라요
'use strict';
function cbW17() { return S.cfg.work || {}; }
function cbMyEqs17() { var me = myStaff(), l = me && lineOf(me.ln); var ids = l && l.eqs || []; var es = L('equip').filter(function (e) { return ids.indexOf(e.id) >= 0 || ids.indexOf(e.name) >= 0 || (me && e.ln === me.ln); }); return es.length ? es : L('equip').slice(0, 6); }
function cbMore17(q) {
  var w = cbW17();
  // 다침·위험: 안전 먼저
  if (/다쳤|다치|베었|베였|베임|베인|찔렸|삐었|(손|발|팔|다리|머리|허리|얼굴|손가락)[가-힣]{0,2}\s.{0,12}(찢어|찍혔|긁혔|떨어졌|맞았|찧|눌렸)|눈에\s*(칩|뭐|쇳|들어)|어지러|숨이|감전|피\s*나|부러|화상|데었|쓰러|끼였|끼임|사고\s*(났|남)|위험해|위험\s*해요|119/.test(q) && !/몇|통계|건수|이번\s*달|목록|많은/.test(q)) {
    return { h: '<b style="color:#B42318">먼저 작업을 멈추고 반장·관리자에게 바로 알리세요.</b>' + cbList(['피가 많이 나거나 의식이 없으면 <b>119</b>', '기계는 비상 정지 버튼으로 멈춤 — 손 넣지 않기', '작은 상처도 숨기지 말고 알리기 (나중에 산재 처리에 필요)', '다치지 않았지만 위험했던 일은 「아차사고」로 알리면 같은 사고를 막습니다 (이름 없이도 됨)'], function (x) { return x; }) + (cbCan('mysafe') ? cbLink('mysafe', '안전 (아차사고 알리기)') : cbCan('safety') ? cbLink('safety', '안전관리') : ''), say: '먼저 작업을 멈추고 반장에게 바로 알리세요. 심하면 119에 전화하세요.' };
  }
  // 사고·아차사고 건수
  if (/(사고|아차\s*사고|재해)\s*(몇|건수|얼마|현황|기록|목록)|(이번|지난|올해).{0,4}(사고|아차)/.test(q)) {
    if (!cbCan('safety')) return cbNo('safety');
    var y = today().slice(0, 4), m = today().slice(0, 7), ac = L('acc'), ay = ac.filter(function (a) { return String(a.date).slice(0, 4) === y; }), am = ac.filter(function (a) { return String(a.date).slice(0, 7) === m; });
    var by = {}; ay.forEach(function (a) { by[a.kind || '기타'] = (by[a.kind || '기타'] || 0) + 1; });
    return { h: '<b>사고·아차사고</b> 이번 달 ' + am.length + '건 · 올해 ' + ay.length + '건' + (Object.keys(by).length ? cbList(Object.keys(by), function (k) { return esc(k) + ' ' + by[k] + '건'; }) : '') + (am.length ? '<div class="sub">최근: ' + am.slice(-3).map(function (a) { return a.date + ' ' + esc((a.place ? a.place + ' — ' : '') + (a.desc || '').slice(0, 30)); }).join(' / ') + '</div>' : '') + cbLink('safety', '안전관리') };
  }
  // 아파요·병원
  if (/아파|아프|몸이\s*안\s*좋|병원|열\s*나|감기|몸살|두통|배\s*아/.test(q) && !/법|병가\s*규정/.test(q)) {
    return { h: '<b>몸이 안 좋으면 반장에게 먼저 말하세요.</b>' + cbList(['오늘 일찍 가야 하면: 반장에게 말하고 퇴근 찍기', '내일 쉬어야 하면: 「내일 연차 신청」이라고 말하면 휴가 결재를 올립니다', '일하다 아파진 것(소음·화학물질 등)이면 반장·관리자에게 꼭 알리기'], function (x) { return x; }) + cbSug(['내일 연차 신청', '내 연차']) };
  }
  // 못 와요·늦어요 (작업 지연 질문은 빼고)
  if (/(내일|오늘|모레)?\s*(못\s*(와|나와|가|나가|출근)|결근|빠져야)/.test(q) && !/누가|몇\s*명|사람/.test(q)) {
    var d = /모레/.test(q) ? addDays(today(), 2) : /오늘/.test(q) ? today() : addDays(today(), 1);
    if (isHol(d) && !/오늘/.test(q)) return { h: cbDayLb(d) + '은 회사 쉬는 날입니다. 휴가를 낼 필요가 없습니다.' };
    return { h: '<b>' + cbDayLb(d) + ' 못 나오면</b> 반장에게 먼저 연락하고, 휴가 결재를 올리세요.' + cbSug([(d === today() ? '오늘' : d === addDays(today(), 1) ? '내일' : (+d.slice(5, 7)) + '월 ' + (+d.slice(8, 10)) + '일') + ' 연차 신청', '내 연차']) + '<div class="sub">연락 없이 안 나오면 결근으로 처리될 수 있습니다.</div>' };
  }
  if (/^(좀\s*)?(늦어요|늦을\s*(것|거)\s*같|늦게\s*(가|와|도착)|지각\s*(했|할\s*것|할\s*거)|지각이에요)/.test(q)) {
    return { h: '반장에게 먼저 연락하세요. 도착하면 바로 <b>출근</b>을 찍으세요 (「출근」이라고 말해도 됩니다).' + (w.start ? '<div class="sub">회사 시작 시각 ' + w.start + '</div>' : '') };
  }
  // 근무 시간·점심
  if (/(몇\s*시|언제)\s*(까지|부터)?\s*(일|근무|퇴근|출근|끝나|시작)|퇴근\s*(몇\s*시|시간|언제)|출근\s*(몇\s*시|시간)|점심\s*(몇\s*시|시간|언제)|쉬는\s*시간|휴게\s*시간|근무\s*시간\s*(이|은|몇|언제)/.test(q) && !/이번\s*달|지난|내\s*근무|일한|비자|체류|계약|허가|정비|납기|휴가|연차|몇\s*분|법|기준|원래|작업\s*지시|W\d{2}-?\d{3}/i.test(q)) {
    var br = (w.breaks || []).map(function (b) { return b[0] + '~' + b[1]; }).join(', ');
    return { h: '<b>회사 근무 시간</b>' + cbList(['시작 ' + (w.start || '-') + ' · 끝 ' + (w.end || '-'), '쉬는 시간(점심 등): ' + (br || '-'), '하루 소정 ' + Math.round((w.day || 480) / 60) + '시간 · 주 ' + Math.round((w.week || 2400) / 60) + '시간', '매주 쉬는 요일: ' + ((S.cfg.holWeekdays || []).map(function (i) { return '일월화수목금토'[i]; }).join('·') || '없음')], function (x) { return x; }) + '<div class="sub">작업반마다 다르면 반장에게 확인하세요.</div>', say: '시작 ' + (w.start || '') + ', 끝 ' + (w.end || '') + '입니다.' };
  }
  // 토요일·특근·잔업
  if (/(토요일|일요일|주말)\s*(에|도)?\s*(일|근무|출근|나와)/.test(q) && !/수당|가산|얼마/.test(q)) {
    var sat = (S.cfg.holWeekdays || []).indexOf(6) < 0, sun = (S.cfg.holWeekdays || []).indexOf(0) < 0, isSun = /일요일/.test(q);
    var work = isSun ? sun : sat;
    return { h: (isSun ? '일요일' : '토요일') + '은 회사 설정상 <b>' + (work ? '근무일' : '쉬는 날') + '</b>입니다.' + (work ? '' : ' 일이 있으면 반장이 따로 알려 줍니다(휴일근로는 가산 수당 대상).') + '<div class="sub">이번 주 특별 일정은 「이번 주 일정」으로 확인하세요.</div>' };
  }
  if (/(잔업|특근|연장\s*(근무|근로)|야근)\s*(하고\s*싶|할\s*수\s*있|있어|있나|있어요|해도|시켜)/.test(q)) {
    return { h: '잔업·특근은 <b>반장에게</b> 말하세요. 회사 일정과 본인 동의로 정합니다.' + cbList(['연장근로는 1주 12시간까지 (근로기준법 제53조)', '연장·야간·휴일근로는 50% 더 받음 (제56조)'], function (x) { return x; }) + '<div class="sub">참고용</div>' };
  }
  // 불량 났어요 (작업자)
  if (/^(불량|불량품)\s*(났|나왔|생겼|발견)|불량이\s*(났|나왔|생겼)/.test(q)) {
    return { h: '<b>불량이 나오면</b>' + cbList(['그 부품은 따로 빼 두고 반장에게 보여 주기', '작업일보에 불량 수량·유형 넣기 — 「W26-204 양품 10 불량 2 3시간」처럼 말해도 됨', '여러 개거나 원인을 모르면 「W26-204 치수 불량 3개 부적합 보고」로 올리기'], function (x) { return x; }) };
  }
  // 기계 이상 (설비 이름 없이)
  if (/(기계|설비|장비)\s*(가|이)?\s*(이상|고장|멈|안\s*돌|소리|떨|연기|냄새)/.test(q)) {
    var es = cbMyEqs17().slice(0, 6), sym = q.replace(/^(기계|설비|장비)\s*((가|이)\s+)?/, '').trim();
    return { h: '<b>위험하면 먼저 비상 정지</b>하고 반장에게 알리세요. 어느 설비인가요? 누르면 고장 신고 확인이 나옵니다.' + cbSug(es.map(function (e) { return e.name + ' ' + sym + ' 신고'; })) };
  }
  // 보호구
  if (/(안전화|장갑|보안경|귀마개|마스크|안전모|보호구|앞치마|토시)/.test(q) && /(없|주세요|줘|필요|달라|찢|떨어|헤졌|구멍|어디)/.test(q)) {
    return { h: '보호구는 <b>반장이나 사무실</b>에 말하면 받을 수 있습니다. 회사는 작업에 맞는 보호구를 지급해야 합니다 (산업안전보건기준에 관한 규칙 제32조, 참고용).<div class="sub">해지거나 맞지 않는 보호구는 바꿔 달라고 하세요. 없이 일하지 마세요.</div>' };
  }
  // 내 비자·체류
  if (/(비자|체류|고용\s*허가|외국인\s*등록)\s*(언제|만료|끝|기한|며칠)|내\s*(비자|체류)/.test(q) && !cbFStaff(q)) {
    var s = myStaff(); if (!s) return null;
    if (!s.foreign) return { h: '외국인 직원으로 등록되어 있지 않아 체류 기한 정보가 없습니다.' };
    var left = s.stayExp ? dayDiff(today(), s.stayExp) : null;
    return { h: '<b>' + esc(s.name) + '님</b>' + cbList(['체류 만료: ' + (s.stayExp || '없음') + (left != null ? ' (D-' + left + ')' : ''), '고용허가 만료: ' + (s.permitExp || '없음'), '근로계약 만료: ' + (s.contractEnd || '없음')], function (x) { return x; }) + (left != null && left <= 90 ? '<div class="note w" style="margin-top:6px">90일 안에 끝납니다. 사무실에 연장 준비를 말하세요.</div>' : '') };
  }
  // 기숙사·통역·상담
  if (/기숙사|숙소|통역|상담\s*(센터|전화)|외국인\s*(상담|센터)/.test(q)) {
    return { h: '기숙사·통역은 이 프로그램에 정보가 없습니다. <b>사무실</b>에 물어보세요.<div style="margin-top:4px">회사 밖 상담: 고용노동부 외국인력상담센터 <b>1577-0071</b> (여러 나라 말, 참고용)</div>' };
  }
  // 한국어 몰라요
  if (/한국어\s*(몰라|못|어려)|한국말\s*(몰라|못|어려)|말\s*(몰라|못\s*알아)/.test(q)) {
    var on = (S.cfg.langs || ['ko']).filter(function (k) { return LANGS[k] && k !== 'ko'; });
    return { h: '화면을 내 나라 말로 바꿀 수 있습니다. 젬마봇에도 영어·베트남어·네팔어로 물어도 됩니다.' + (useLang() ? '<div style="margin-top:6px">' + on.map(function (k) { return '<button class="btn sm" onclick="setLang(\'' + k + '\');cbClose()">' + esc(LANG_NAMES[k]) + '</button>'; }).join(' ') + '</div>' : '') };
  }
  return null;
}
CB_RW16.push([/^(돈|월급|급여)\s*(언제|며칠)\s*(줘|주나|주세요|들어와|나와|받아)/, '급여일 언제']);

/* 외국어: 아파요·다쳤어요 */
CB_MLK.splice(1, 0, ['sick', /\b(sick|ill|hospital|hurt|injur|pain|accident)\w*/i, /ốm|bệnh|đau|bị\s*thương|tai\s*nạn/i, /बिरामी|अस्पताल|दुख|चोट|दुर्घटना/]);
CB_ML.en.sick = 'Stop work and tell your team leader now. If it is serious, call <b>119</b>. To take sick leave, ask: "I want to take leave".';
CB_ML.vi.sick = 'Dừng làm việc và báo ngay cho tổ trưởng. Nếu nặng, gọi <b>119</b>. Để xin nghỉ, hỏi: "xin nghỉ ngày mai".';
CB_ML.ne.sick = 'काम रोक्नुहोस् र तुरुन्त टोली प्रमुखलाई भन्नुहोस्। गम्भीर भए <b>119</b> मा फोन गर्नुहोस्। बिदा माग्न: "बिदा माग्न चाहन्छु"।';
var cbMl17 = cbMl;
cbMl = function (q) {
  var lg = cbMlLang(q); if (!lg) return cbMl17(q);
  var col = { en: 1, vi: 2, ne: 3 }[lg], hit = CB_MLK.find(function (k) { return k[col].test(q); });
  if (hit && hit[0] === 'sick') return { h: CB_ML[lg].sick };
  return cbMl17(q);
};

var cbAnswer17 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMore17(q); } catch (e) { r = null; }
  if (!r) return cbAnswer17(q0);
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  return r;
};
