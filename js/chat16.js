// 팩토리ONE © 2026 이상호 — 젬마봇 16단계 (chat15.js 다음에 읽음)
// 말 다듬기: 줄표 없는 번호(W26204·RM0113), 「연차 몇일 남았노」=내 연차, 급여명세서, 「월급 얼마 들어와」, 아주 짧은 말
'use strict';
var CB_RW16 = [
  [/^(?!.*(법|기준|원래|몇\s*일\s*생기)).*(연차|휴가).{0,8}(몇|며칠|몇일|얼마).{0,6}(남았|남은|남아)/, '내 연차'],
  [/^(?!.*[가-힣]{2,4}\s*(의|님)?\s*(급여|월급)\s*명세).*(급여|월급|임금|봉급)\s*명세(서)?|명세서\s*(급여|월급)/, '#payslip'],
  [/^(월급|급여|봉급)\s*(얼마|몇|언제)?\s*(들어와|나와|받아|받나|들어오)/, '내 월급'],
  [/^(ㅎㅇ|하이|hi|헬로|ㅎㅇㅎㅇ)$/i, '안녕'],
  [/^(뭐\s*해|뭐하니|뭐\s*하노|머\s*하노|심심해)\s*\??$/, '너 뭐 할 수 있어'],
  [/^[?？!.\s]+$/, '너 뭐 할 수 있어']
];
function cbFixCodes(q) {
  return String(q).replace(/(^|[^A-Za-z0-9])([Ww])\s*-?\s*(\d{2})\s*-?\s*(\d{3})(?!\d)/g, function (m, a, w, y, n) { return a + 'W' + y + '-' + n; })
    .replace(/(^|[^A-Za-z0-9])([A-Za-z]{2})\s*-?\s*(\d{4})(?!\d)/g, function (m, a, p, n) { var c = (p + '-' + n).toUpperCase(); return byId('item', c) || L('item').some(function (i) { return i.code === c; }) ? a + c : m; });
}
var cbAnswer16 = cbAnswer;
cbAnswer = function (q0) {
  var q = cbFixCodes(String(q0 || '').trim());
  if (/^[ㄱ-ㅎㅏ-ㅣ]{1,3}$/.test(q) && !/^ㅎㅇ$/.test(q)) return { h: '글자가 덜 쳐진 것 같습니다. 예) 「내 연차」, 「오늘 챙길 일」, 「W26-204 진행」' };
  if (/[가-힣][ㄱ-ㅎㅏ-ㅣ]$/.test(q) && q.length <= 6) return { h: '글자가 덜 쳐진 것 같습니다. 예) 「내 연차」, 「오늘 챙길 일」, 「W26-204 진행」' };
  var named = typeof cbFStaff === 'function' && cbFStaff(q);
  for (var i = 0; i < CB_RW16.length; i++) if (CB_RW16[i][0].test(q) && !(named && CB_RW16[i][1] !== '#payslip')) {
    if (CB_RW16[i][1] === '#payslip') {
      var s = myStaff();
      return { h: '<b>급여명세서</b>는 「내 정보 → 내 급여명세서」에서 달마다 봅니다 (마감한 달만).' + (s ? '<div style="margin-top:4px">이번 달 예상은 「내 월급」이라고 물어보세요.</div>' : '') + cbLink('payslip', '내 급여명세서') + (cbCan('pay') ? cbLink('pay', '급여 (전체 명세서 인쇄)') : '') };
    }
    return cbAnswer16(CB_RW16[i][1]);
  }
  return cbAnswer16(q);
};
