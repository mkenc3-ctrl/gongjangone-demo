// 팩토리ONE © 2026 이상호 — 젬마봇 14단계 (chat13.js 다음에 읽음)
// 프로그램 사용 질문: 글자 크기, 언어 바꾸기(바로 바꿈), 인터넷 없이, 문의, 판 날짜, MSDS, 8D·폐기, 바코드·지문 등 없는 기능 솔직하게, 연말정산
'use strict';
var CB_LNAME = { ko: /한국어|한글|korean/i, en: /영어|english/i, vi: /베트남|vietnam|tiếng\s*việt/i, ne: /네팔|nepal|नेपाली/i };
function cbMore14(q) {
  // 언어 바꾸기 (내 화면만)
  if (/(언어|말|화면).{0,8}(바꿔|바꾸|변경|선택)|(어|글)로\s*(바꿔|보여|해)\s*(줘|주세요)?|language|đổi\s*ngôn\s*ngữ|भाषा/i.test(q)) {
    var on = (S.cfg.langs || ['ko']).filter(function (k) { return LANGS[k]; }), want = Object.keys(CB_LNAME).find(function (k) { return CB_LNAME[k].test(q); });
    if (!useLang()) return { h: '언어 바꾸기는 작업자·반장 화면에서 씁니다. 관리자 화면은 한국어로 나옵니다. 회사가 쓸 언어는 설정 → 회사 정보에서 고릅니다.' + (cbCan('setup') ? cbLink('setup/co', '설정') : '') };
    if (want && on.indexOf(want) >= 0) { setLang(want); return { h: '화면을 <b>' + esc(LANG_NAMES[want]) + '</b>로 바꿨습니다. 다시 바꾸려면 「한국어로 바꿔 줘」라고 하세요.' }; }
    return { h: '쓸 수 있는 언어: ' + on.map(function (k) { return '<button class="btn sm" onclick="setLang(\'' + k + '\');cbClose()">' + esc(LANG_NAMES[k]) + '</button>'; }).join(' ') + (want ? '<div class="sub">' + esc(LANG_NAMES[want] || want) + '는 회사 설정에서 켜져 있지 않습니다.</div>' : '') };
  }
  // 글자 크기
  if (/글자|글씨|폰트/.test(q) && /크게|작게|키워|줄여|크기|안\s*보여|잘\s*안/.test(q)) return { h: '<b>글자 크기</b>' + cbList(['키보드 Ctrl 누른 채 + (크게) / − (작게) / 0 (원래대로)', '마우스: Ctrl 누른 채 바퀴 굴리기', '바탕화면 「팩토리ONE」 앱도 같은 방법이고, 한 번 바꾸면 기억합니다'], function (x) { return x; }) };
  // 인터넷 없이
  if (/오프라인|인터넷\s*(없이|끊|안\s*되|안돼)|와이파이\s*(없|끊)|폐쇄망|사내망만/.test(q)) return { h: '<b>인터넷 없이 됩니다.</b>' + cbList(['이 PC 저장: 인터넷이 전혀 없어도 모든 화면·계산·글자 읽기·젬마봇이 동작', 'NAS 모드: 사내망(회사 안 네트워크)만 있으면 여러 PC가 같은 자료를 씀', 'NAS가 잠깐 꺼져도 열어 둔 화면에서 계속 쓰고, 켜지면 자동으로 맞춤', '외부 인터넷으로 나가는 요청 없음 (자체 시험에서 확인)'], function (x) { return x; }) };
  // 문의·관리자
  if (/(문의|물어볼\s*곳|담당자|관리자).{0,6}(어디|누구|누가)|누구한테\s*(물어|말해)|관리자\s*누구/.test(q)) {
    var ad = L('_user').filter(function (u) { return u.role === 'adm' && !u.off; }).map(function (u) { return esc(userName ? userName(u.id) : u.name || ''); }).filter(Boolean);
    return { h: '<b>프로그램 관리자</b>: ' + (ad.length ? ad.join(', ') : '등록 안 됨') + '<div class="sub">계정·권한·비밀번호는 관리자에게, 프로그램 오류는 「이 답이 틀렸어요」나 관리자를 통해 알려 주세요.</div>' };
  }
  // 판 날짜
  if (/^버전|버전\s*(뭐|몇|확인)|업데이트\s*(언제|날짜)|최신\s*판/.test(q)) { var lm = ''; try { lm = new Date(document.lastModified); lm = ymd(lm); } catch (e) { lm = ''; } return { h: '<b>팩토리ONE</b> (검사ONE 포함)' + (lm ? ' · 지금 쓰는 판 날짜 ' + lm : '') + '<div class="sub">NAS 모드는 NAS에 새 판을 올리면 모든 PC가 다음에 열 때 바뀝니다.</div>' }; }
  // MSDS
  if (/MSDS|물질\s*안전\s*보건\s*자료/i.test(q)) return { h: '<b>MSDS(물질안전보건자료)</b> <span class="sub">참고용</span>' + cbList(['절삭유·세척제·도료 등 화학제품마다 MSDS를 작업장에 게시하거나 갖춰 두고, 해당 작업자에게 교육 (산업안전보건법 제114조)', 'MSDS 파일은 「기존 자료 올리기」에 넣으면 「안전·교육」으로 자동 분류', '교육 기록은 안전관리 → 안전교육에'], function (x) { return x; }) + (cbCan('safety') ? cbLink('safety', '안전관리') : '') };
  // 8D·폐기·특채·반품
  if (/^8D|8D\s*(보고|리포트)|^(폐기|특채|재작업|반품)\s*(처리|어떻게|방법)?\s*\??$/i.test(q)) return { h: '<b>부적합 처리 순서</b> (품질관리 → 부적합)' + cbList(['1. 등록 — 품번·로트·수량·사진', '2. 원인·처리 — 재작업 · 폐기 · 특채(그대로 씀, 고객 승인) · 반품 중 고름', '3. 시정조치 — 다시 안 생기게 할 일·담당·기한', '4. 종결 — 효과 확인 뒤 닫음'], function (x) { return x; }) + '<div class="sub">고객이 8D 양식을 요구하면 같은 내용(원인·임시 조치·영구 대책·효과 확인)으로 옮겨 쓰면 됩니다. 말로 「W26-204 치수 불량 3개 부적합 보고」라고 해도 등록됩니다.</div>' + (cbCan('qc') ? cbLink('qc', '품질관리') : '') };
  // 없는 기능
  if (/^(바코드|QR|큐알|시리얼|지문|얼굴\s*인식|생체|RFID|NFC)/i.test(q)) return { h: '지금 팩토리ONE에는 <b>' + esc(q.replace(/\s*(돼|되나|있어|기능|\?).*/, '')) + '</b> 기능이 없습니다.' + cbList(['제품 추적: 작업지시마다 로트 번호(예 W26-204)로 자재·작업일보·검사·출하를 묶어 봄', '출퇴근: 현장 PC에서 이름 고르고 누름 (지문·얼굴 같은 생체정보는 민감정보라 받지 않음)'], function (x) { return x; }) + (cbCan('stock') ? cbLink('stock/lot', '로트 추적') : '') };
  // 연말정산
  if (/연말\s*정산|원천세|근로소득\s*(원천|지급명세)/.test(q)) {
    if (!cbCan('pay')) return { h: '연말정산 서류는 회사(사무실)가 준비합니다. 내 급여명세서는 「내 정보」에서 봅니다.' + cbLink('me', '내 정보') };
    return { h: '<b>연말정산·원천세 대조</b>' + cbList(['급여 → 연간 합계: 마감한 달의 직원별 지급·비과세·4대보험·소득세 합계', '세무사·홈택스 신고 자료와 맞춰 보는 용도 (신고 자체는 홈택스·세무사)', '엑셀로 받아 세무사에게 전달'], function (x) { return x; }) + cbLink('pay/year', '연간 합계') };
  }
  return null;
}

var cbAnswer14 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMore14(q); } catch (e) { r = null; }
  if (!r) return cbAnswer14(q0);
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  return r;
};
