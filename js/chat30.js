// 팩토리ONE © 2026 이상호 — 젬마봇 30단계 (chat29.js 다음에 읽음)
// 외국인 작업자: 급여일·내일 쉬는지·기계 고장·일찍 가기·반장 번호·작업일보·보호구·기숙사·고마워 를 영어·베트남어·네팔어로
// 인도네시아·우즈베크·크메르어는 다쳤을 때 안내와 물어볼 곳만. (번역 문장은 쉬운 말로 짧게 — 원어민 확인 필요)
'use strict';
var CB_ML30 = {
  en: { payday: 'Pay day is the <b>{d}th</b> of every month (for the month before). Next: <b>{n}</b>.', off: '{d} is a <b>day off</b>. If there is extra work, your leader will tell you.', on: '{d} is a <b>work day</b>. {s} – {e}', broken: '<b>Press the emergency stop</b> and do not put your hand in. Tell your team leader now.', early: 'Tell your team leader first. When you leave, press "퇴근" (clock out).', lead: 'Your team leader: <b>{l}</b> {p}', report: 'Open the work report, choose the job and machine, enter hours, good and bad parts, then save.', ppe: 'Ask your team leader for gloves, shoes or glasses. Do not work without them.', dorm: 'Your room: <b>{r}</b>. For repairs, ask the office.', nodorm: 'No dormitory record. Please ask the office.', thx: 'You are welcome.', unk: 'Sorry, I did not understand. You can ask: leave, pay, pay day, hours, work, notice, visa, leader, dormitory. Help in your language: <b>1345</b>.' },
  vi: { payday: 'Ngày trả lương là ngày <b>{d}</b> hằng tháng (lương của tháng trước). Lần tới: <b>{n}</b>.', off: '{d} là <b>ngày nghỉ</b>. Nếu có làm thêm, tổ trưởng sẽ báo.', on: '{d} là <b>ngày đi làm</b>. {s} – {e}', broken: '<b>Nhấn nút dừng khẩn cấp</b>, không đưa tay vào máy. Báo ngay cho tổ trưởng.', early: 'Hãy báo tổ trưởng trước. Khi về, bấm "퇴근" (chấm công ra về).', lead: 'Tổ trưởng của bạn: <b>{l}</b> {p}', report: 'Mở báo cáo công việc, chọn lệnh sản xuất và máy, nhập số giờ, số hàng tốt và hàng lỗi, rồi lưu.', ppe: 'Hỏi tổ trưởng để nhận găng tay, giày, kính bảo hộ. Không làm việc khi không có đồ bảo hộ.', dorm: 'Phòng của bạn: <b>{r}</b>. Cần sửa chữa, hãy hỏi văn phòng.', nodorm: 'Không có thông tin ký túc xá. Hãy hỏi văn phòng.', thx: 'Không có gì.', unk: 'Xin lỗi, tôi chưa hiểu. Hãy hỏi: phép, lương, ngày trả lương, giờ làm, công việc, thông báo, visa, tổ trưởng, ký túc xá. Tư vấn tiếng Việt: <b>1345</b>.' },
  ne: { payday: 'तलब दिने दिन हरेक महिनाको <b>{d}</b> तारिख हो (अघिल्लो महिनाको तलब)। अर्को: <b>{n}</b>।', off: '{d} <b>बिदाको दिन</b> हो। थप काम भए टोली प्रमुखले भन्नुहुनेछ।', on: '{d} <b>काम गर्ने दिन</b> हो। {s} – {e}', broken: '<b>आपतकालीन बटन थिचेर मेसिन रोक्नुहोस्</b>, हात नहाल्नुहोस्। तुरुन्त टोली प्रमुखलाई भन्नुहोस्।', early: 'पहिले टोली प्रमुखलाई भन्नुहोस्। जाँदा "퇴근" थिच्नुहोस्।', lead: 'तपाईंको टोली प्रमुख: <b>{l}</b> {p}', report: 'काम रिपोर्ट खोल्नुहोस्, काम र मेसिन छान्नुहोस्, घण्टा, राम्रो र बिग्रेको संख्या लेखेर सेभ गर्नुहोस्।', ppe: 'पन्जा, जुत्ता, चस्मा टोली प्रमुखसँग माग्नुहोस्। नलगाई काम नगर्नुहोस्।', dorm: 'तपाईंको कोठा: <b>{r}</b>। मर्मतका लागि अफिसमा भन्नुहोस्।', nodorm: 'कोठाको विवरण छैन। अफिसमा सोध्नुहोस्।', thx: 'स्वागत छ।', unk: 'माफ गर्नुहोस्, बुझिनँ। सोध्नुहोस्: बिदा, तलब, घण्टा, काम, सूचना, भिसा, टोली प्रमुख। सहायता: <b>1345</b>।' }
};
var CB_MLK30 = [   // [의도, 영어, 베트남어, 네팔어]
  ['thx', /^(thanks?|thank\s*you|ok\s*thanks?)\b/i, /cảm\s*ơn|cám\s*ơn/i, /धन्यवाद/],
  ['payday', /pay\s*day|when.{0,20}(paid|pay|salary|money|wage)|(salary|pay)\s*date/i, /(lương|tiền).{0,15}(bao\s*giờ|khi\s*nào|ngày\s*nào|ngày\s*mấy)|(bao\s*giờ|khi\s*nào|ngày\s*nào).{0,20}lương|ngày\s*(trả|nhận)\s*lương/i, /तलब.{0,10}(कहिले|कति\s*तारिख)|(कहिले).{0,10}तलब/],
  ['day', /(today|tomorrow|saturday|sunday).{0,20}(holiday|off|work(ing)?\s*day|rest)|(holiday|day\s*off|rest|work).{0,12}(today|tomorrow|saturday|sunday)\s*\??$/i, /(hôm\s*nay|ngày\s*mai|mai|thứ\s*bảy|chủ\s*nhật).{0,15}(nghỉ|đi\s*làm|làm\s*không)/i, /(आज|भोलि|शनिबार|आइतबार).{0,10}(बिदा|छुट्टी)/],
  ['broken', /(machine|equipment|lathe|mct|cnc).{0,20}(broken|broke|stop|problem|noise|smoke|not\s*work|error|down)|(broken|strange\s*noise|smoke)/i, /máy.{0,15}(hỏng|hư|dừng|lỗi|kêu|khói|không\s*chạy)/i, /(मेसिन|मेशिन).{0,15}(बिग्र|रोक|आवाज|धुवाँ|चल्दैन)/],
  ['early', /(go|leave|going).{0,10}(home|early)|early\s*leave/i, /về\s*(sớm|nhà)/i, /(घर\s*जान|चाँडो\s*जान)/],
  ['lead', /(leader|foreman|boss|manager).{0,15}(phone|number|call|who|name)?|who.{0,10}(leader|foreman)/i, /tổ\s*trưởng/i, /(टोली\s*प्रमुख|लिडर|फोरम्यान)/],
  ['report', /(work|daily)\s*report|how.{0,15}report/i, /báo\s*cáo/i, /रिपोर्ट/],
  ['ppe', /\b(gloves?|safety\s*shoes|goggles?|safety\s*glasses|helmet|mask|ear\s*plugs?)\b/i, /găng\s*tay|bao\s*tay|giày\s*bảo\s*hộ|kính\s*bảo\s*hộ|mũ\s*bảo\s*hộ|khẩu\s*trang/i, /पन्जा|जुत्ता|चस्मा|हेल्मेट|मास्क/],
  ['dorm', /dorm(itory)?|my\s*room/i, /ký\s*túc|phòng\s*(ở|của\s*tôi)/i, /(होस्टल|डोर्म|कोठा)/],
  ['hoursvi', /^$/, /(bao\s*nhiêu|mấy)\s*(giờ|tiếng)/i, /^$/], ['workvi', /what.{0,15}(do|work).{0,10}(today|now)|today.{0,10}(work|job)/i, /làm\s*(gì|việc\s*gì)/i, /के\s*गर्ने/]
];
var CB_OT30 = [   // 화면 언어가 없는 나라 말
  [/[ក-៿]/, /ឈឺ|របួស|គ្រោះ/, 'ឈប់ធ្វើការ ហើយប្រាប់ប្រធានក្រុមភ្លាម។ បើធ្ងន់ធ្ងរ សូមទូរស័ព្ទទៅ <b>119</b>។', 'សូមសួរជាភាសាអង់គ្លេស ឬកូរ៉េ។ ជំនួយ៖ <b>1345</b>'],
  [/\b(saya|gaji|mesin|kapan|libur|sakit|luka|kerja|apa|rusak|besok|cuti|terima\s*kasih)\b/i, /\b(sakit|luka|kecelakaan)\b/i, 'Berhenti bekerja dan segera beri tahu ketua tim. Jika parah, telepon <b>119</b>.', 'Silakan bertanya dalam bahasa Inggris atau Korea. Bantuan: <b>1345</b>'],
  [/\b(oylik|qachon|bugun|ertaga|stanok|kasal\w*|ish|maosh|ta'?til|rahmat|jarohat\w*|og'?ri\w*)\b/i, /\b(kasal\w*|jarohat\w*|og'?ri\w*)\b/i, "Ishni to'xtating va darhol guruh boshlig'iga ayting. Ahvol og'ir bo'lsa, <b>119</b> ga qo'ng'iroq qiling.", "Iltimos, ingliz yoki koreys tilida so'rang. Yordam: <b>1345</b>"]
];
function cbMl30(q) {
  if (/[가-힣]/.test(q) || /^[A-Z]{1,3}-?[A-Z]?[0-9]/i.test(q)) return null;
  for (var i = 0; i < CB_OT30.length; i++) if (CB_OT30[i][0].test(q) && !/[ăâđêôơưạảấầậếềệ]/i.test(q)) return { h: CB_OT30[i][1].test(q) ? CB_OT30[i][2] : CB_OT30[i][3] };
  var lg = cbMlLang(q); if (/^(bao tay|luong|may hong)\b|[áàíìúùóòýéèãõĩũ]/i.test(q)) lg = 'vi'; if (!lg || !CB_ML30[lg]) return null;
  var col = { en: 1, vi: 2, ne: 3 }[lg], T = CB_ML30[lg], s = myStaff(), t = today();
  if (lg === 'en' ? /hurt|injur|sick|pain|bleed/i.test(q) : lg === 'vi' ? /thương|ốm|đau|bệnh|chảy\s*máu/i.test(q) : /बिरामी|चोट|दुख/.test(q)) return null;   // 다침·아픔은 앞 단계가 먼저 안내
  var k = CB_MLK30.find(function (x) { return x[col].test(q); }); if (!k) return null; k = k[0];
  if (k === 'hoursvi') return cbAnswer30('tăng ca');
  if (k === 'workvi') return cbAnswer30({ en: 'my work', vi: 'công việc', ne: 'काम' }[lg]);
  if (k === 'payday') { var m = t.slice(0, 7), n = payDate(monthPrev(m, -1)); if (n < t) n = payDate(m); return { h: cbMlF(T.payday, { d: +(payCfg().payDay || 10), n: n }) }; }
  if (k === 'day') { var d = t, sat = /saturday|thứ\s*bảy|शनिबार/i.test(q), sun = /sunday|chủ\s*nhật|आइतबार/i.test(q); if (/tomorrow|mai|भोलि/i.test(q)) d = addDays(t, 1); else if (sat || sun) while (pd(d).getDay() !== (sat ? 6 : 0)) d = addDays(d, 1); return { h: cbMlF(isHol(d) ? T.off : T.on, { d: d, s: W().start, e: W().end }) }; }
  if (k === 'lead') { var l = s && byId('_line', s.ln), ld = l && staffOf(l.lead); return ld ? { h: cbMlF(T.lead, { l: esc(ld.name), p: ld.phone ? '<a href="tel:' + esc(ld.phone) + '">' + esc(ld.phone) + '</a>' : '' }) } : { h: T.unk }; }
  if (k === 'dorm') { var r = s && L('dorm').find(function (x) { return x.staff === s.id && !x.to; }); return { h: r ? cbMlF(T.dorm, { r: esc(r.room) }) : T.nodorm }; }
  return { h: T[k] };
}
var cbAnswer30 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  if (!/[가-힣]/.test(q) && q) { try { r = cbMl30(q); } catch (e) { r = null; } if (r) { CB.prevQ = q; CB.lastQ = q; CB.wantAgent = false; return r; } }
  r = cbAnswer30(q0);
  // 외국어로 물었는데 못 찾으면 한국어 대신 그 말로
  if (q && !/[가-힣0-9]/.test(q) && (ME && ME.role === 'wk' ? q.length >= 4 && !/^[A-Z]{2,6}$/.test(q) : /\s/.test(q)) && cbMiss26(r) && !/기록 [0-9]+건/.test(String(r && r.h).replace(/<[^>]+>/g, ''))) { var lg = cbMlLang(q); if (lg && CB_ML30[lg]) return { h: CB_ML30[lg].unk }; }
  return r;
};
