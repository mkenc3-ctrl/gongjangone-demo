// 팩토리ONE © 2026 이상호 — 젬마봇 27단계 (chat26.js 다음에 읽음)
// 작업자 본인: 나 몇 시간 일했어, 내 야근, 내일 쉬는 날인가, 오늘 뭐 해, 월급 얼마·언제, 가불, 일찍 가고 싶어, 반장 번호, 작업일보 쓰는 법, 비자 연장, 고향 휴가
// 사무: 계정·비밀번호·로그아웃·설치, 도면 안 돌려준 것, 누가 바꿨나, 관리비처럼 칸이 없는 돈, 이번 달 큰 지출, 다음 달 일정, 나이·성별
'use strict';
function cbMore27(q) {
  var t = today(), wk = !!ME && ME.role === 'wk', me = myStaff(), id = function (x) { return x; }, mine = /(^|\s)(내|나|나는|난|제|제가|저|저는|내가)(\s|$)/.test(q), self = (wk || mine) && me && !activeStaff().some(function (s) { return s.name && s.name.length >= 2 && s.id !== me.id && q.indexOf(s.name) >= 0; });
  if (self && (/몇\s*시간/.test(q) || /(근무|일한)\s*시간/.test(q) || (/(야근|잔업|연장)/.test(q) && /(몇|얼마|내|나)/.test(q) && !/수당|신청/.test(q))) && /일했|근무|일한|야근|잔업|연장/.test(q) && !/까지|법|쉬/.test(q)) {
    var r = cbRange(q), m = attSum(attRange(me.id, r.from, r.to > t ? t : r.to)), hh = function (x) { return Math.round(x / 6) / 10 + '시간'; };
    return { h: '<b>' + esc(me.name) + '님 ' + r.lb + '</b>' + cbList(['출근 ' + m.days + '일 · 일한 시간 <b>' + hh(m.work) + '</b>', '연장 ' + hh(m.ot) + ' · 밤 ' + hh(m.night) + (m.hol ? ' · 쉬는 날 ' + hh(m.hol) : '')], id) + '<div class="sub">출퇴근 찍은 기록 기준입니다. 다르면 반장에게 말하세요.</div>' };
  }
  if (/(오늘|내일|모레)\s*(은|는)?\s*(쉬는\s*날|쉬어|쉬나|쉽니까|일해|일하나|출근\s*(해|하나)|회사\s*(와|가|나가))/.test(q) && !/누가|몇\s*명/.test(q)) {
    var n = /모레/.test(q) ? 2 : /내일/.test(q) ? 1 : 0, d = addDays(t, n), lb = ['오늘', '내일', '모레'][n], at = me && attOn(me.id, d);
    return { h: lb + ' ' + cbDayLb(d) + '은 <b>' + (isHol(d) ? '회사 쉬는 날' : '일하는 날') + '</b>입니다.' + (at && at.leave ? ' ' + esc(me.name) + '님은 ' + esc(at.leave) + '입니다.' : '') + (isHol(d) ? '<div class="sub">특근이 있으면 반장이 따로 알려 줍니다.</div>' : '<div class="sub">시작 ' + W().start + ' · 끝 ' + W().end + '</div>') };
  }
  if (wk && /오늘\s*(은)?\s*(뭐|무엇|무슨\s*일|할\s*일)|뭐\s*(해야|하면)\s*(돼|되|해)/.test(q)) return cbAnswer27('내 작업');
  if (wk && /^(내\s*)?(월급|급여)\s*(이|은|는)?\s*(얼마|몇)/.test(q)) return cbAnswer27('내 급여');
  if (/(월급|급여)\s*(이|은|는)?\s*(언제|며칠)|월급날|급여일/.test(q) && !/마감|올라|오르/.test(q)) return cbAnswer27('급여일 언제');
  if (/가불|미리\s*(받|주)|선지급/.test(q) && /돈|월급|급여|가불|임금/.test(q)) return { h: '<b>월급을 미리 받는 것</b>은 사무실과 상의하세요.' + cbList(['이미 일한 날의 임금은 출산·질병·재해·혼인·사망 등 법이 정한 급한 사정이 있으면 급여일 전이라도 달라고 할 수 있습니다 (근로기준법 제45조)', '그 밖의 가불은 회사가 정하기 나름입니다'], id) + '<div class="sub">참고용</div>' };
  if (/집에\s*가고|일찍\s*(가|퇴근)|조퇴/.test(q) && !/수당|법|공제/.test(q)) return { h: '<b>일찍 가야 하면</b>' + cbList(['반장에게 먼저 말하기', '나갈 때 「퇴근」 찍기', '반나절을 쉬려면 「오늘 오후 반차 신청」이라고 말하기'], id) };
  if (/반장/.test(q) && /전화|번호|연락/.test(q)) { var l = me && byId('_line', me.ln), ld = l && staffOf(l.lead); if (ld && !/모두|전체|다\s/.test(q)) return { h: '<b>' + esc(l.name) + '</b> 반장 <b>' + esc(ld.name) + '</b> ' + (ld.phone ? '<a href="tel:' + esc(ld.phone) + '">' + esc(ld.phone) + '</a>' : '번호가 없습니다') }; return cbMore25('비상연락망'); }
  if (/작업\s*일보/.test(q) && /쓰는|쓰나|써|어떻게|입력|적는|넣는/.test(q) && !/안\s*쓴|안쓴|누가|확인/.test(q)) return { h: '<b>작업일보 쓰기</b><ol style="margin:4px 0 8px;padding-left:20px"><li>작업일보(실적) 화면을 엽니다</li><li>작업지시·공정·설비를 고릅니다</li><li>시간, 양품, 불량을 넣고 저장 — 반장이 확인합니다</li></ol><div class="sub">말로도 됩니다: 「W26-204 양품 10 불량 2 3시간」</div>' + (cbCan('prod') ? cbLink('prod') : '') };
  if (wk && /비자|체류/.test(q) && /연장|갱신|어떻게/.test(q)) return { h: (me && me.stayExp ? '내 체류 기한은 <b>' + me.stayExp + '</b> (' + dayDiff(t, me.stayExp) + '일 남음)입니다.' : '') + cbList(['기한이 끝나기 전에 연장 신청을 해야 합니다. 보통 4개월 전부터 할 수 있습니다', '여권·외국인등록증을 준비하고 사무실에 말하기', '문의: 외국인종합안내센터 1345 (여러 나라 말)'], id) + '<div class="sub">참고용</div>' };
  if (/고향|본국|자기\s*나라/.test(q) && /휴가|가고|다녀|방문/.test(q)) return { h: '<b>고향에 다녀오려면</b>' + cbList(['연차로 갑니다. 「12월 21일~24일 연차 신청」처럼 말하면 올립니다 — 길게 가면 반장에게 먼저 말하기', '나가기 전에 체류 기한과 여권 기한 확인', '다시 들어올 때 필요한 것은 1345에 확인'], id) + '<div class="sub">참고용</div>' };
  if (wk && /불량\s*(을|이)?\s*(냈|내었|만들었|났)/.test(q)) return cbAnswer27('불량 났어요');
  // 계정·설치
  if (/로그\s*아웃|다른\s*사람으로\s*(들어|로그인)/.test(q)) return { h: SOLO ? '지금은 관리자 한 사람이 쓰는 방식이라 로그아웃이 없습니다. 설정 → 계정에서 1인 1계정을 켜면 생깁니다.' : '왼쪽 메뉴 맨 아래 내 이름 밑의 <b>로그아웃</b>을 누르세요. 같이 쓰는 PC에서는 쓰고 나서 꼭 나가세요.' };
  if (/^내\s*(계정|아이디)/.test(q)) return { h: '<b>' + esc((me || ME || {}).name || '') + '</b> · 권한 ' + esc(({ adm: '관리자', ceo: '대표', fm: '공장장', lead: '반장', wk: '작업자' })[(ME || {}).role] || '') + '<div class="sub">비밀번호는 「내 정보」에서 바꿉니다. 권한은 관리자가 바꿉니다.</div>' };
  if (/(앱|프로그램|휴대폰|핸드폰|폰).*(설치|깔|쓰|써|사용|보)|바탕\s*화면/.test(q) && /설치|깔|어떻게|방법|휴대폰|핸드폰|폰/.test(q) && !/찍|사진|사내망/.test(q)) return { h: '<b>앱처럼 쓰기</b>' + cbList(['PC: 크롬·엣지 주소줄 오른쪽의 「설치」 표시를 누르면 바탕화면에 생깁니다', '휴대폰: 메뉴에서 「홈 화면에 추가」', 'NAS로 쓰는 회사는 회사 안 네트워크에서만 열립니다. 방산 회사는 보안 규정상 휴대폰을 사내망에 연결하지 마세요'], id) };
  // 도면 반납·자료 바꾼 사람
  if (/(도면|문서|출력물|자료).*(반납|회수|돌려)/.test(q)) {
    if (!cbCan('secdoc')) return { h: '빌린 도면·출력물은 <b>퇴근 전에 관리 담당자에게 돌려주세요.</b> 사진 찍기·가져가기는 안 됩니다.' };
    var out = L('secout').filter(function (x) { return x.status === 'out'; });
    return { h: '<b>반출 중이라 돌려받을 자료 ' + out.length + '건</b>' + (out.length ? cbList(out.slice(0, cbN()), function (x) { return esc(x.no + ' ' + (x.name || '')) + ' · ' + esc(x.dest || '') + ' · ' + esc(userName(x.by)) + (x.ret ? ' · 돌려받을 날 ' + x.ret + (x.ret < t ? ' <b style="color:#B42318">지남</b>' : '') : ''); }, Math.max(0, out.length - cbN())) : '') + '<div class="sub">회사 안에서 돌려 보는 도면 출력물은 대외비 문서 대장에서 확인하세요.</div>' + cbLink('secdoc') };
  }
  if (/누가\s*(자료|기록|급여|이거|뭐|뭘)?\s*(을|를)?\s*(바꿨|고쳤|지웠|수정했|변경했)/.test(q)) {
    if (!roleIn('adm ceo')) return { h: '누가 무엇을 바꿨는지는 관리자·대표만 봅니다.' };
    var cs = L('chg').slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, cbN());
    return { h: '<b>최근에 바뀐 것</b>' + (cs.length ? cbList(cs, function (x) { return String(x.at).slice(5, 16).replace('T', ' ') + ' ' + esc(userName(x.by || x.u)) + ' — ' + esc(x.what || x.act || x.msg || x.k || '') + (x.why ? ' <span class="sub">' + esc(x.why) + '</span>' : ''); }) : '<div>기록이 없습니다.</div>') + (cbNav('log') ? cbLink('log') : '') };
  }
  // 칸이 없는 것
  if (/전기(세|요금)|수도(세|요금)|가스비|임대료|월세|통신비|회식비|복리\s*후생비?|차량\s*(관리|비|유지)|기름값|유류비/.test(q)) return { h: '이런 관리비를 따로 적는 칸은 없습니다. 문서·결재의 <b>지출결의</b>로 올리면 금액과 증빙이 남고, 「이번 달 지출」로 합계를 볼 수 있습니다.' + (cbCan('appr') ? cbLink('appr') : '') };
  if (/(평균\s*)?나이|연령|여자|남자|성별|여직원|남직원/.test(q) && /직원|사람|몇|평균|비율/.test(q)) return { h: '개인정보를 줄이려고 나이·생년월일·성별은 받지 않습니다. 그래서 답할 수 없습니다.' };
  if (/(큰|제일\s*많이\s*나간|가장\s*많이\s*쓴)\s*(지출|돈|비용)|어디에\s*(돈|비용).*(썼|나갔|많이)/.test(q)) {
    if (!roleIn('adm ceo')) return { h: '회사 지출은 관리자·대표만 봅니다.' };
    var rr = cbRange(q), a = []; L('po').forEach(function (p) { if (p.status !== 'cancel' && p.date >= rr.from && p.date <= rr.to) a.push([(p.lines || []).reduce(function (s, x) { return s + (+x.qty || 0) * (+x.price || 0); }, 0), '발주 ' + p.no + ' ' + custName(p.vendor)]); });
    L('appr').forEach(function (x) { var d = String(x.at || '').slice(0, 10); if (/지출/.test(x.kind || '') && x.status === 'ok' && d >= rr.from && d <= rr.to) a.push([apAmt(x), '지출결의 ' + (x.title || '')]); });
    a.sort(function (x, y) { return y[0] - x[0]; });
    return { h: '<b>' + rr.lb + ' 큰 지출</b> <span class="sub">급여 빼고, 발주와 승인된 지출결의</span>' + (a.length ? cbList(a.slice(0, 6), function (x) { return esc(x[1]) + ' — <b>' + cbMoney(x[0]) + '</b>'; }) : '<div>기록이 없습니다.</div>') };
  }
  if (/보험료/.test(q) && !/언제|기한/.test(q)) { if (!cbCan('pay')) return cbAnswer27('내 급여'); return cbAnswer27('이번 달 급여 총액'); }
  if (/다음\s*달\s*(일정|할\s*일|계획)/.test(q)) {
    var f = monthPrev(t.slice(0, 7), 1), it = [], IN = function (d) { return d && String(d).slice(0, 7) === f; };
    (S.cfg.holidays || []).forEach(function (h) { if (IN(h)) it.push([h, '쉬는 날(공휴일)']); });
    if (cbCan('work')) L('wo').forEach(function (w) { if (w.status !== 'done' && w.status !== 'cancel' && IN(w.due)) it.push([w.due, '납기 ' + w.no + ' ' + w.name]); });
    if (cbCan('staff')) activeStaff().forEach(function (s) { if (IN(s.contractEnd)) it.push([s.contractEnd, '근로계약 끝 ' + s.name]); if (IN(s.stayExp)) it.push([s.stayExp, '체류 만료 ' + s.name]); });
    if (cbCan('pay')) cbTax25().forEach(function (x) { if (IN(x[0])) it.push(x); });
    it.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
    return { h: '<b>' + (+f.slice(5)) + '월 일정 ' + it.length + '건</b>' + (it.length ? cbList(it.slice(0, 15), function (x) { return x[0].slice(5) + ' ' + esc(x[1]); }, Math.max(0, it.length - 15)) : '') };
  }
  if (/(안전)?\s*교육\s*(일정|언제|있어|있나)/.test(q) && !/누가|안\s*(한|받은)/.test(q)) { var ns = L('notice').filter(function (n) { return /교육|훈련/.test((n.title || '') + (n.body || '')); }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 3); return { h: '교육 날짜만 따로 넣는 칸은 없고, 공지에서 찾았습니다.' + (ns.length ? cbList(ns, function (n) { return String(n.at).slice(5, 10) + ' <b>' + esc(n.title || '') + '</b> ' + esc(String(n.body || '').slice(0, 60)); }) : '<div>교육 공지가 없습니다.</div>') + cbLink('notice') }; }
  return null;
}
var cbAnswer27 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null, hit = false;
  if (!CB.slot) { try { r = cbMore27(q); } catch (e) { r = null; } }
  if (r) { hit = true; CB.prevQ = q; CB.lastQ = q; CB.wantAgent = false; } else r = cbAnswer27(q0);
  if (hit && CB.s26 && CB.s26.q !== q) CB.s26 = { q: q, k: '', nm: '' };
  // 작업자에게는 볼 수 없는 물음 단추를 빼 줌
  if (ME && ME.role === 'wk' && r && r.h) r = Object.assign({}, r, { h: r.h.replace(/<button[^>]*>([^<]*(제일 많|많은 사람|결재 대기|52시간|제일 많은|매출|수주 잔량|휴가자|급여 총액)[^<]*)<\/button>/g, '') });
  return r;
};
/* 사람이 바뀌면 젬마봇 대화를 지움 — 같이 쓰는 PC에서 앞사람의 급여·매출 답이 보이지 않게 */
function cbWipe27() {
  CB.log = []; CB.pend = {}; CB.slot = null; CB.ctx = {}; CB.f = null; CB.t22 = null; CB.s26 = null; CB.prevQ = ''; CB.lastQ = ''; CB.last = null; CB.hist = []; CB.hi = -1;
  try { sessionStorage.removeItem('fo-cb'); } catch (e) { }
  try { if (CB.open) cbClose(); } catch (e) { }
}
var logout27 = logout; logout = function () { cbWipe27(); return logout27.apply(this, arguments); };
var loginAs27 = loginAs; loginAs = function (id) { if (!ME || ME.id !== id) cbWipe27(); return loginAs27.apply(this, arguments); };
