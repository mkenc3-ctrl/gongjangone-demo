// 팩토리ONE © 2026 이상호 — 젬마봇 22단계 (chat21.js 다음에 읽음)
// 대화 이어 묻기: 앞 질문의 「무엇(매출·불량·근태…)」「언제」「누구」를 기억해 「10월은?」「불량률은?」「서광수는?」「MCT반만」「왜?」를 알아들음
'use strict';
var CB_MET22 = /(매출|생산량?|양품|불량률|불량|출하|근태|연차|급여|월급|지각|출근|재고|수주|작업\s*시간|연장\s*근무|연장)/;
var CB_PER22 = /(작년\s*\d{1,2}\s*월|\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}\s*월|[1-4]\s*분기|(지난|이번)\s*분기|상반기|하반기|지난\s*달|저번\s*달|이번\s*달|지난\s*주|저번\s*주|이번\s*주|그저께|그제|어제|오늘|올해|작년|최근\s*\d+\s*(개월|달|일|주)|(지난|저번|이번|다음)\s*주?\s*[월화수목금토일]요일)/;
function cbT22(q) {
  var m = q.match(CB_MET22), p = q.match(CB_PER22), s = (typeof cbStaffIn === 'function') ? cbStaffIn(q) : null, l = (typeof cbLines21 === 'function') ? cbLines21(q) : [];
  return { met: m ? m[1].replace(/\s/g, '') : '', per: p ? p[1] : '', who: s ? s.name : '', ln: l.length === 1 ? l[0] : null };
}
function cbRewrite22(q, last) {
  if (!last || q.length > 16 || /W\d{2}-?\d{3}|[A-Z]{2}-\d{4}/i.test(q) || /(^|\s)(내|나|제|저|우리)(\s|가|는|의)|^(내|제)[가-힣]/.test(q)) return null;
  var c = cbT22(q), core = q.replace(/[?？.!]|은$|는$|은\?|는\?|요$|만$|그럼|그러면|그리고|그건|그거/g, '').trim();
  // 왜?·어느 공정?
  if (/^(왜|어째서|이유는?|원인은?)\s*\??$/.test(q) && /불량/.test(last.met)) return (last.per ? last.per + ' ' : '') + '불량 왜 생겼어';
  if (/^(어느|어떤|무슨)\s*(공정|품번|반|설비)/.test(q) && /불량/.test(last.met)) { var k = q.match(/공정|품번|반|설비/)[0]; return (last.per ? last.per + ' ' : '') + '불량 많은 ' + (k === '반' ? '작업반' : k); }
  // 작업반만
  if (c.ln && !c.met && last.met && /불량|생산|양품|작업시간/.test(last.met)) return '#ln';
  // 사람만 바뀜
  if (c.who && !c.met && last.met && last.who && c.who !== last.who) return (last.per ? last.per + ' ' : '') + c.who + ' ' + last.met;
  // 기간만
  if (c.per && !c.met && !c.who && last.met && core.replace(c.per, '').replace(/\s|요|도|만|꺼|거|건|것|이랑|하고/g, '').length === 0) return c.per + ' ' + (last.who ? last.who + ' ' : '') + last.met;
  // 무엇만 (기간 이어받기)
  if (c.met && !c.per && !c.who && last.per && core.replace(/\s/g, '').replace(c.met, '').replace(/^(율|률|량|도|요|만|은|는|이|가)+/, '').length === 0) return last.per + ' ' + (last.who ? last.who + ' ' : '') + c.met;
  return null;
}
var cbAnswer22 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), last = CB.t22, nq = null, r = null;
  try { nq = cbRewrite22(q, last); } catch (e) { nq = null; }
  if (nq === '#ln') {
    var ln = cbT22(q).ln, mt = cbMetric21(last.met); if (!mt || mt.nm === '매출') mt = cbMetric21('불량');
    if (!roleIn('adm ceo fm lead')) return { h: '작업반별 숫자는 반장·공장장이 봅니다.' };
    var rg = cbRange(last.per || '이번 달');
    r = { h: '<b>' + rg.lb + ' ' + esc(ln.name) + ' ' + mt.nm + ' ' + mt.u(mt.f(rg, ln.id)) + '</b><div class="sub">앞 질문(' + esc(last.q) + ')에 이어서 답했습니다.</div>' };
    CB.t22 = { q: q, met: last.met, per: last.per, who: '', ln: ln };
    return r;
  }
  if (nq) {
    r = cbAnswer22(nq);
    if (r && r.h && !/딱 맞는 답을 찾지/.test(r.h)) { r = Object.assign({}, r, { h: '<div class="sub" style="margin-bottom:4px">「' + esc(nq) + '」(으)로 알아들었습니다.</div>' + r.h }); CB.t22 = Object.assign({ q: nq }, cbT22(nq)); return r; }
  }
  r = cbAnswer22(q0);
  var c = cbT22(q);
  if (c.met || c.per || c.who) {
    // 이어받기: 이번 질문에 없는 것은 앞에서 가져옴(같은 주제일 때만)
    var keepWho = !c.who && c.met && last && last.who && q.length <= 12 && !/(^|\s)(내|나|제|우리|전체|회사)/.test(q);
    CB.t22 = { q: q, met: c.met || (last && (c.per || c.who) ? last.met : ''), per: c.per, who: c.who || (keepWho ? last.who : ''), ln: c.ln };
  } else if (!/^(고마|감사|안녕)/.test(q)) CB.t22 = null;
  return r;
};
