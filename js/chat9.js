// 팩토리ONE © 2026 이상호 — 젬마봇 9단계 (chat8.js 다음에 읽음)
// 외국인 작업자: 영어·베트남어·네팔어로 물으면 그 말로 「내」 연차·급여·근무 시간·작업·공지·체류 기한을 답함
// (번역 문장은 쉬운 말로 짧게 — 원어민 확인 필요, lang 파일과 같음)
'use strict';
var CB_ML = {
  en: { leave: 'Annual leave: {e} days given, {u} used, <b>{r} days left</b> (until {to}).', pay: 'Pay this month (estimate until today): total {g} won, deductions {d} won, <b>take-home {n} won</b>. The final amount is on your pay slip.', hours: 'This month: worked {days} days, overtime {ot} hours.', work: 'Your team ({ln}) has {n} jobs now.', notice: '{n} unread notices.', visa: 'Stay permit: {a} · Work permit: {b} · Contract: {c}', none: 'no date', req: 'To ask for leave, open "Leave request" in Documents·Approval. Tap the button below.', hello: 'Hello {name}. You can ask: leave, pay, hours, work, notice, visa.', unk: 'Sorry, I did not understand. Ask: leave, pay, hours, work, notice, visa.', nolink: 'Your account is not linked to staff info. Please ask the office.', open: 'Open' },
  vi: { leave: 'Phép năm: có {e} ngày, đã dùng {u}, <b>còn {r} ngày</b> (đến {to}).', pay: 'Lương tháng này (tạm tính đến hôm nay): tổng {g} won, khấu trừ {d} won, <b>thực nhận {n} won</b>. Số chính xác xem trên phiếu lương.', hours: 'Tháng này: đi làm {days} ngày, tăng ca {ot} giờ.', work: 'Tổ của bạn ({ln}) đang có {n} việc.', notice: 'Có {n} thông báo chưa đọc.', visa: 'Hạn lưu trú: {a} · Giấy phép lao động: {b} · Hợp đồng: {c}', none: 'chưa có', req: 'Để xin nghỉ, mở "Xin nghỉ phép" trong mục Văn bản·Phê duyệt. Bấm nút bên dưới.', hello: 'Xin chào {name}. Bạn có thể hỏi: phép, lương, giờ làm, công việc, thông báo, visa.', unk: 'Xin lỗi, tôi chưa hiểu. Hãy hỏi: phép, lương, giờ làm, công việc, thông báo, visa.', nolink: 'Tài khoản chưa nối với thông tin nhân viên. Hãy hỏi văn phòng.', open: 'Mở' },
  ne: { leave: 'वार्षिक बिदा: {e} दिन, प्रयोग {u} दिन, <b>बाँकी {r} दिन</b> ({to} सम्म)।', pay: 'यो महिनाको तलब (आजसम्मको अनुमान): जम्मा {g} वोन, कट्टी {d} वोन, <b>हातमा {n} वोन</b>। सही रकम तलब पर्चीमा हेर्नुहोस्।', hours: 'यो महिना: {days} दिन काम, ओभरटाइम {ot} घण्टा।', work: 'तपाईंको टोली ({ln}) मा अहिले {n} वटा काम छन्।', notice: '{n} वटा नपढेको सूचना छ।', visa: 'बसोबास अनुमति: {a} · रोजगार अनुमति: {b} · सम्झौता: {c}', none: 'छैन', req: 'बिदा माग्न "कागजात·स्वीकृति" मा "बिदा अनुरोध" खोल्नुहोस्। तलको बटन थिच्नुहोस्।', hello: 'नमस्ते {name}। सोध्न सक्नुहुन्छ: बिदा, तलब, घण्टा, काम, सूचना, भिसा।', unk: 'माफ गर्नुहोस्, बुझिनँ। सोध्नुहोस्: बिदा, तलब, घण्टा, काम, सूचना, भिसा।', nolink: 'तपाईंको खाता कर्मचारी जानकारीसँग जोडिएको छैन। अफिसमा सोध्नुहोस्।', open: 'खोल्नुहोस्' }
};
var CB_MLK = [   // [의도, 영어, 베트남어, 네팔어]
  ['req', /(request|apply|ask|take|want).{0,12}(leave|days?\s*off|holiday)/i, /xin\s*nghỉ|đăng\s*ký\s*nghỉ|muốn\s*nghỉ/i, /बिदा.{0,8}(माग|लिन|चाहि)/],
  ['leave', /\b(annual\s*leave|leave|holidays?|vacation|days?\s*off)\b/i, /phép|ngày\s*nghỉ/i, /बिदा|छुट्टी/],
  ['pay', /\b(salary|pay|wage|money|payslip)\b/i, /lương|tiền\s*công/i, /तलब|ज्याला|पैसा/],
  ['hours', /\b(hours?|overtime|attendance|worked)\b/i, /giờ\s*làm|tăng\s*ca|chấm\s*công|ngày\s*làm/i, /घण्टा|ओभरटाइम|हाजिर/],
  ['work', /\b(work|job|task)s?\b/i, /công\s*việc|việc/i, /काम/],
  ['notice', /\b(notice|announcement|news)s?\b/i, /thông\s*báo/i, /सूचना/],
  ['visa', /\b(visa|permit|contract|stay)\b/i, /visa|thị\s*thực|hợp\s*đồng|lưu\s*trú|giấy\s*phép/i, /भिसा|अनुमति|सम्झौता|करार/],
  ['hello', /^(hi|hello|hey)\b/i, /xin\s*chào|chào/i, /नमस्ते|नमस्कार/]
];
function cbMlLang(q) {
  if (/[가-힣]/.test(q)) return null;
  if (/[ऀ-ॿ]/.test(q)) return 'ne';
  if (/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(q)) return 'vi';
  if (/[a-z]/i.test(q)) return 'en';
  return null;
}
function cbMlF(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
function cbMl(q) {
  var lg = cbMlLang(q); if (!lg) return null;
  var col = { en: 1, vi: 2, ne: 3 }[lg], hit = CB_MLK.find(function (k) { return k[col].test(q); });
  if (!hit) return lg === 'en' ? null : { h: CB_ML[lg].unk };   // 영어는 품번(RM-0113 등)일 수 있어 그냥 넘김
  var T = CB_ML[lg], it = hit[0], s = ME && staffOf(ME.staff), t = today(), mon = t.slice(0, 8) + '01', nm = s ? s.name : (ME ? ME.name || '' : '');
  var link = function (r) { return cbCan(r) ? '<div style="margin-top:6px"><button class="btn sm" onclick="cbGo(\'' + r + '\')">' + T.open + '</button></div>' : ''; };
  if (it === 'hello') return { h: cbMlF(T.hello, { name: esc(nm) }) };
  if (it === 'req') return { h: T.req + link('appr') };
  if (it === 'notice') {
    var ns = L('notice').filter(function (n) { return (typeof noticeFor !== 'function' || noticeFor(n)) && (typeof readOf !== 'function' || !readOf(n)); });
    return { h: cbMlF(T.notice, { n: ns.length }) + (ns.length ? cbList(ns.slice(0, 5), function (n) { var tr = n.tr && n.tr[lg]; return esc(tr && tr.t || n.title || ''); }) : '') + link('notice') };
  }
  if (!s) return { h: T.nolink };
  if (it === 'leave') { var e = lvEntitle(s); if (!e) return { h: T.nolink }; var u = lvUsed(s, e.from, e.to); return { h: cbMlF(T.leave, { e: e.days, u: u, r: e.days - u, to: e.to }) }; }
  if (it === 'pay') { var c; try { c = payCalc(s, t.slice(0, 7)); } catch (er) { return { h: T.nolink }; } return { h: cbMlF(T.pay, { g: num(Math.round(c.gross)), d: num(Math.round(c.dedT)), n: num(Math.round(c.net)) }) + link('me') }; }
  if (it === 'hours') { var sm = attSum(attRange(s.id, mon, t)); return { h: cbMlF(T.hours, { days: sm.days, ot: Math.round(sm.ot / 6) / 10 }) }; }
  if (it === 'work') { var ws = L('wo').filter(function (w) { if (w.status === 'done' || w.status === 'cancel') return false; var c2 = woCur(w); return c2 && c2.ln === s.ln; }); return { h: cbMlF(T.work, { ln: esc(lineName(s.ln) || '-'), n: ws.length }) + (ws.length ? cbList(ws.slice(0, 5), function (w) { return esc(w.no) + ' · ' + (w.due || ''); }) : '') }; }
  if (it === 'visa') return { h: cbMlF(T.visa, { a: s.stayExp || T.none, b: s.permitExp || T.none, c: s.contractEnd || T.none }) };
  return null;
}

/* 외국어 화면이면 젬마봇 입력 안내도 그 말로 */
var CB_MLPH = { en: 'e.g. my leave / my pay / notice', vi: 'VD: phép của tôi / lương / thông báo', ne: 'जस्तै: मेरो बिदा / तलब / सूचना' };
var cbOpen9 = cbOpen;
cbOpen = function () {
  var r = cbOpen9.apply(this, arguments);
  try { var lg = curLang(); if (lg !== 'ko' && CB_MLPH[lg]) { var i = document.getElementById('cbIn'); if (i) i.placeholder = CB_MLPH[lg]; } } catch (e) { }
  return r;
};

/* ---------- 감싸기 ---------- */
var cbAnswer9 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  try { r = cbMl(q); } catch (e) { r = null; }
  if (!r) {
    r = cbAnswer9(q0);
    try { var lg = curLang(); if (lg !== 'ko' && CB_ML[lg] && r && /딱 맞는 답을 찾지 못했습니다/.test(r.h || '')) r = { h: CB_ML[lg].unk + '<div class="sub" style="margin-top:4px">' + r.h + '</div>' }; } catch (e) { }
    return r;
  }
  CB.prevQ = q; CB.wantAgent = false; CB.lastQ = q;
  r.say = '';
  return r;
};
