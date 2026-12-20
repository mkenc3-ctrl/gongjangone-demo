// 팩토리ONE © 2026 이상호 — 젬마봇 36단계 (chat35.js 다음에 읽음)
// 외국어 비상 말(불·도움·의사) → 그 말로 119 안내, 외국어 토막으로 엉뚱한 기록을 찾지 않기, 납기 미루기·어느 것인지 되묻기
'use strict';
var CB_SOS36 = [   // [말, 불, 다침·도움]
  [/\b(fire|smoke|burning|explosion)\b/i, /\b(doctor|hospital|ambulance|emergency|help\s*me|bleeding|unconscious|fainted)\b|^help\W*$/i, 'Shout and press the alarm. Leave now. Call <b><a href="tel:119">119</a></b>. Do not use water on oil or metal chips.', 'Stop the machine and tell your team leader. Emergency: call <b><a href="tel:119">119</a></b>. Ask for an interpreter in your language.'],
  [/(^|\s)(cháy|lửa|khói|hỏa\s*hoạn)/i, /(^|\s)(cứu|bác\s*sĩ|bệnh\s*viện|cấp\s*cứu|ngất|chảy\s*máu)/i, 'Hô to và bấm chuông báo cháy. Ra ngoài ngay. Gọi <b><a href="tel:119">119</a></b>. Không dội nước vào dầu hoặc phoi kim loại.', 'Dừng máy và báo tổ trưởng. Khẩn cấp: gọi <b><a href="tel:119">119</a></b>, yêu cầu phiên dịch tiếng Việt.'],
  [/आगो|आगलागी|धुवाँ/, /डाक्टर|अस्पताल|बचाउ|मद्दत|रगत/, 'ठूलो स्वरले कराउनुहोस्, अलार्म थिच्नुहोस्। तुरुन्त बाहिर जानुहोस्। <b><a href="tel:119">119</a></b> मा फोन गर्नुहोस्। तेल वा धातुको आगोमा पानी नहाल्नुहोस्।', 'मेसिन रोक्नुहोस्, टोली प्रमुखलाई भन्नुहोस्। आपतकालीन: <b><a href="tel:119">119</a></b>।'],
  [/\b(kebakaran|api|asap)\b/i, /\b(tolong|dokter|rumah\s*sakit|darah)\b/i, 'Teriak dan tekan alarm. Segera keluar. Telepon <b><a href="tel:119">119</a></b>. Jangan siram minyak atau logam dengan air.', 'Hentikan mesin dan beri tahu ketua tim. Darurat: <b><a href="tel:119">119</a></b>.'],
  [/\b(yong'?in|tutun)\b/i, /\b(yordam|shifokor|kasalxona)\b/i, "Baqiring va signalni bosing. Darhol tashqariga chiqing. <b><a href=\"tel:119\">119</a></b> ga qo'ng'iroq qiling.", "Stanokni to'xtating, guruh boshlig'iga ayting. Favqulodda: <b><a href=\"tel:119\">119</a></b>."],
  [/ភ្លើង|ឆេះ/, /ជួយ|ពេទ្យ/, 'ស្រែក ហើយចុចសំឡេងរោទ៍។ ចេញក្រៅភ្លាម។ ទូរស័ព្ទ <b><a href="tel:119">119</a></b>។', 'បញ្ឈប់ម៉ាស៊ីន ហើយប្រាប់ប្រធានក្រុម។ ទូរស័ព្ទ <b><a href="tel:119">119</a></b>។']
];
function cbMore36(q) {
  if (!/[가-힣]/.test(q)) {
    if (/drill|training|diễn\s*tập/i.test(q)) return null;
    for (var i = 0; i < CB_SOS36.length; i++) { var x = CB_SOS36[i]; if (x[0].test(q)) return { h: '<b style="color:#b91c1c">119</b><div>' + x[2] + '</div>' }; if (x[1].test(q)) return { h: '<b style="color:#b91c1c">119</b><div>' + x[3] + '</div>' }; }
    return null;
  }
  if (/납기.{0,6}(연기|미루|미뤄|늦춰|늦추|조정)/.test(q) && !/왜|이유/.test(q)) { var w = cbWoIn(q)[0]; return cbAnswer36((w ? w.no + ' ' : '') + '납기 늦는다고 메일 써줘'); }
  if (/^(소재|자재|공구|제품|부품|이거|그거)?\s*(가격|단가|값)(은|이|는)?\s*(얼마(야|예요|죠)?)?\s*[?？]?$/.test(q)) return { h: '무엇의 가격인지 알려 주세요. 품번이나 이름을 넣으면 찾아 드립니다.' + cbSug(['제일 비싼 재고', '단가 올려야 할 품번']) };
  return null;
}
var cbAnswer36 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMore36(q); } catch (e) { r = null; }
  if (r) { CB.prevQ = q; CB.lastQ = q; CB.wantAgent = false; return r; }
  r = cbAnswer36(q0);
  // 외국어 낱말의 두세 글자 토막으로 찾은 기록은 보여 주지 않음
  var m = String(r && r.h || '').replace(/<[^>]+>/g, '').match(/기록에서 「([A-Za-z]{1,3})」/);
  if (m && !/[가-힣]/.test(q) && !new RegExp('(^|[^A-Za-z])' + m[1] + '([^A-Za-z]|$)', 'i').test(q)) { var lg = cbMlLang(q) || 'en'; return { h: (CB_ML30[lg] || CB_ML30.en).unk }; }
  return r;
};
