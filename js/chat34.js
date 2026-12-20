// 팩토리ONE © 2026 이상호 — 젬마봇 34단계 (chat33.js 다음에 읽음)
// 현장 가공 문제(떨림·거칠기·치수·공구 파손·칩·원점·절삭유), 작업자 생활(깜빡한 퇴근·주말 근무·밥·통근·욕설), 반장(맡길 사람·특근·소재 언제),
// 대표(한마디로·위험·고객·사람·설비 투자·나갈 돈·추세), 체류 기한 목록. 가공 조언은 일반 순서 — 값은 셋팅 시트·공구 회사 표가 먼저.
'use strict';
var CB_MC34 = [   // [말, 제목, 순서]
  [/떨림|떨려|채터|울림|진동/, '떨림(채터)이 날 때', ['공구를 짧게 물리고(돌출 줄이기), 물림 상태 확인', '소재 고정: 얇은 벽·긴 축은 받침·심압대 더하기', '회전수를 조금 바꿔 보기 (보통 내리는 쪽부터), 날당 이송은 너무 작지 않게', '깎는 폭·깊이 줄이기, 날 닳음 확인', '공구를 바꿔도 같으면 주축·베어링 소리 확인 → 고장 신고']],
  [/거칠|조도|표면.{0,6}(안\s*좋|나빠|불량|줄)|무늬|면이/, '표면이 거칠 때', ['날 닳음·깨짐 먼저 보고 교체', '정삭 여유가 고른지, 이송이 빠르지 않은지', '절삭유가 날 끝에 닿는지, 농도는 맞는지', '칩을 다시 깎고 있지 않은지 (에어·절삭유로 빼기)', '떨림 무늬면 돌출·고정부터']],
  [/치수.{0,8}(안|틀|다르|벗어|왔다|들쭉|커|작)|공차.{0,6}(벗어|안\s*나|넘)/, '치수가 안 맞을 때', ['바로 멈추고 앞에 만든 것도 재어 보기 — 언제부터 틀어졌는지', '측정구 영점·교정 날짜 확인, 소재가 식은 뒤 다시 재기', '공구 닳음 → 보정값(옵셋) 확인. 보정은 한 번에 조금씩', '원점·고정이 밀리지 않았는지', '벗어난 것은 따로 빼 두고 부적합 보고 — 그냥 섞지 않기']],
  [/(공구|드릴|엔드밀|인서트|날|탭|바이트).{0,6}(부러|깨|나갔|박혔|파손)/, '공구가 부러졌을 때', ['비상 정지 → 주축이 완전히 선 뒤에 문 열기', '부러진 조각 찾기 — 제품·고정구에 박혀 있지 않은지 (탭은 억지로 돌려 빼지 않기)', '그 제품은 따로 빼 두고 검사, 앞 제품도 확인', '왜 부러졌나: 닳음 · 칩 막힘 · 돌출 · 이송 · 밑구멍 지름(탭)', '새 공구 길이·지름 보정 다시 넣고 천천히 첫 제품 확인', '다쳤으면 작은 상처라도 반장에게']],
  [/칩.{0,6}(엉|감|막|안\s*끊|길)|칩\s*처리/, '칩이 엉키거나 감길 때', ['기계를 멈추고 갈고리로 빼기 — 손·장갑으로 잡지 않기', '이송을 조금 올리거나 깊이를 바꿔 칩이 끊기게', '칩 끊는 모양(칩 브레이커)이 맞는 인서트로', '깊은 구멍은 나눠 뚫기, 절삭유 압력 확인']],
  [/(인서트|공구|날|팁).{0,6}(교체|갈|바꾸|수명|언제)/, '인서트·공구 바꾸기', ['기계를 멈추고, 자리(시트)의 칩을 닦은 뒤 끼우기', '정해진 토크로 조이기 — 너무 세게 조이지 않기', '보정값 확인 후 첫 제품 재기', '바꾼 때와 만든 수량을 적어 두면 다음 교체 시기를 알 수 있음', '새 인서트는 「자재 요청」에서']],
  [/원점|영점|좌표.{0,4}(잡|세팅|셋팅)|터치\s*센서/, '원점 잡기', ['셋팅 시트·도면의 기준면부터 확인', '소재·바이스의 칩을 닦고 고정', 'X·Y 기준 → Z 높이 → 공구 길이 보정 순서', '공구를 높이 띄우고 싱글 블록·이송 낮춰 한 번 돌려 보기', '첫 제품 전체 치수 검사 뒤 이어서']],
  [/절삭유.{0,8}(농도|냄새|바꾸|교체|거품|색)|쿨런트/, '절삭유 관리', ['농도는 굴절계로 재기 — 맞는 값은 제품 설명서대로 (수용성은 보통 5~10% 사이)', '물만 보충하면 묽어져 녹이 나니 섞은 것을 보충', '냄새·거품·색이 변하면 알리기, 뜬 기름 걷기', '맨손으로 오래 만지지 않기, 피부가 트면 말하기']],
  [/(버|바리|burr).{0,6}(나|제거|많|생)|디버링\s*(방법|어떻게)/i, '버가 많을 때', ['날 닳음부터 확인', '빠져나가는 쪽 이송 줄이기, 깎는 방향 바꿔 보기', '도면의 모서리 지시(C·R)를 보고 같은 크기로 떼기', '나사·교차 구멍은 안쪽까지 확인, 장갑보다 도구로']],
  [/공차.{0,6}(얼마|뭐|어떻게)|일반\s*공차/, '공차 보는 법', ['도면의 그 치수에 붙은 값이 먼저', '안 적혀 있으면 도면 표제란의 「일반 공차」', '모르면 짐작하지 말고 반장·검사 담당에게', '도면은 회사 PC의 검사ONE에서 봄']],
  [/(검사|합격).{0,4}(기준|조건)/, '검사 합격 기준', ['도면의 치수·공차·거칠기 → 검사 기준서 → 고객이 따로 정한 조건 순서', '하나라도 벗어나면 「불합격」으로 두고 부적합 보고 — 검사한 사람 혼자 봐주지 않기', '고객 승인(특채) 없이 내보내지 않기']]
];
function cbLis34(a) { return cbList(a, function (x) { return x; }); }
function cbMore34(q) {
  var t = today(), wk = ME && ME.role === 'wk', mgr = roleIn('adm ceo fm'), boss = roleIn('adm ceo'), me = myStaff(), m0 = t.slice(0, 7);
  // 체류 기한 목록
  if (/(체류|비자|고용\s*허가).{0,5}(만료|기한|끝|언제)/.test(q) && mgr && cbCan('staff') && !/내|나\s/.test(q) && !cbNat33(q) && !activeStaff().some(function (s) { return s.name.length >= 2 && q.indexOf(s.name) >= 0; }) && !/법|신고|신청/.test(q) && !(CB.s26 && CB.s26.k === 'staff' && /그/.test(q))) {
    var fs = activeStaff().filter(function (s) { return s.foreign && s.stayExp; }).sort(function (a, b) { return a.stayExp < b.stayExp ? -1 : 1; });
    return { h: '<b>체류 기한 빠른 순</b>' + (fs.length ? cbList(fs.slice(0, 6), function (s) { var d = dayDiff(t, s.stayExp); return esc(s.name) + ' — ' + s.stayExp + ' (' + (d < 0 ? '<b>지남</b>' : d < 60 ? '<b>' + d + '일</b>' : d + '일') + ')'; }, Math.max(0, fs.length - 6)) : '<div>등록된 외국인 직원이 없습니다.</div>') + '<div class="sub">연장 신청은 끝나기 4달 전부터 끝나는 날까지 (참고용, 하이코리아·1345에서 확인).</div>' + cbLink('foreign', '외국인 직원') };
  }
  // 가공 문제
  if (q.length < 30 && !cbWoIn(q).length && !/(몇|얼마나|재고|통계|비율|별|순위|제일|많은|사람|주문|발주|공지|보고해|신고|교정|조도계)/.test(q)) { var mc = CB_MC34.find(function (x) { return x[0].test(q); }); if (mc && (/떨|거칠|조도|치수|공차|부러|깨|파손|박혔|나갔|칩|교체|바꾸|갈|원점|영점|좌표|절삭유|쿨런|버|바리|기준|조건|디버링/.test(q))) return { h: '<b>' + mc[1] + '</b>' + cbLis34(mc[2]) + '<div class="sub">일반적인 순서입니다. 값은 셋팅 시트와 공구 회사 표를 먼저 보고, 확실하지 않으면 반장에게 물어보세요.</div>' + cbSug(['부적합 보고', '고장 신고', '자재 요청']) }; }
  // 작업자 생활
  if (/(깜빡|까먹|잊|안\s*찍|못\s*찍).{0,12}(퇴근|출근)?/.test(q) && /(퇴근|출근|찍)/.test(q) && !/사람|누구|명/.test(q)) return { h: '<b>출퇴근을 못 찍었으면</b>' + cbLis34(['반장·사무실에 나온 시각과 간 시각을 말하기 — 관리자가 이유를 적고 고침', '혼자 지금 눌러 맞추지 않기 (시간이 틀리게 남음)', '고친 뒤 내 근무 시간이 맞는지 확인']) + cbSug(['이번 달 내 근무 시간', '반장 번호']) };
  if (/(주말|토요일|일요일|휴일|쉬는\s*날).{0,6}(나오래|나오라|나와야|일하래|출근하래)/.test(q)) return { h: '휴일에 일하면 8시간까지 시급의 <b>1.5배</b>, 넘는 시간은 <b>2배</b>입니다. 휴일·연장 근무는 본인이 동의해야 하니, 어려우면 반장에게 말하세요.<div class="sub">토요일이 회사의 휴일이 아니라 그냥 쉬는 날이면 연장근로로 셈합니다. 근로기준법 제53조, 제56조 · 참고용</div>' };
  if (/(욕|소리\s*질|때려|때렸|무시|따돌|협박).{0,8}/.test(q) && /(반장|사장|선배|관리자|사람|동료|누가|해요|했어|해$|당)/.test(q) && !/욕심/.test(q)) return cbAnswer34('괴롭힘');
  if (wk && /(이번\s*달|지난\s*달)?.{0,4}얼마\s*(받|나와|들어)/.test(q)) return cbAnswer34('내 월급');
  if (/(밥|점심|식사).{0,5}(언제|몇\s*시|시간)/.test(q)) return { h: '점심·쉬는 시간: <b>' + (W().breaks || []).map(function (b) { return b[0] + ' ~ ' + b[1]; }).join(', ') + '</b>' };
  if (/통근|셔틀|주차(장)?\s*(어디|자리)?\s*[?？]?$|화장실|정수기|물\s*어디|휴게실|흡연|담배|와이파이|비번/i.test(q) && q.length < 16) return { h: '이 내용은 프로그램에 적혀 있지 않습니다. 반장이나 사무실에 물어봐 주세요.' + (mgr ? '<div class="sub">자주 묻는 것이면 공지로 올려 두시면 젬마봇이 공지에서 찾아 답합니다.</div>' : '') + cbSug(['반장 번호', '공지 뭐 있어']) };
  // 반장·공장장
  if (/(누구|누가).{0,6}(맡기|맡길|시키|시킬|할\s*수\s*있|붙이)/.test(q) && !/설비|기계\s*뭐/.test(q)) {
    if (!roleIn('adm ceo fm lead')) return { h: '일 나누기는 반장이 정합니다.' }; var ln = roleIn('lead') && me ? me.ln : (cbWoIn(q)[0] && woCur(cbWoIn(q)[0]) || {}).ln, hrs = {}; L('prod').forEach(function (p) { if (p.date >= monday(t) && p.date <= t) hrs[p.staff] = (hrs[p.staff] || 0) + (+p.hrs || 0); });
    var ps = activeStaff().filter(function (s) { return ln && ln !== 'OUT' ? s.ln === ln : /MCT|선반|사상/.test(lineName(s.ln)); }).map(function (s) { var lw = hrs[s.id] || 0; return { s: s, h: lw }; }).sort(function (a, b) { return a.h - b.h; });
    return { h: '<b>이번 주 작업 시간이 적은 사람</b>' + cbList(ps.slice(0, 6), function (x) { return esc(x.s.name) + ' ' + Math.round(x.h * 10) / 10 + '시간 · ' + esc(lineName(x.s.ln)); }) + '<div class="sub">작업일보 기준입니다. 할 줄 아는 설비인지, 오늘 나왔는지는 반장이 확인하세요.</div>' };
  }
  if (/(특근|잔업|연장).{0,6}(시킬|할|가능|부탁).{0,6}(사람|누구|수)/.test(q) || /(누구|누가).{0,6}(특근|잔업)/.test(q) && /할|시킬|가능/.test(q)) {
    if (!roleIn('adm ceo fm lead')) return { h: '특근할 수 있으면 반장에게 말해 주세요.' }; var ln2 = roleIn('lead') && me ? me.ln : null, mo = monday(t);
    var ot = activeStaff().filter(function (s) { return (!ln2 || s.ln === ln2) && !/사무/.test(lineName(s.ln)); }).map(function (s) { return { s: s, o: attSum(attRange(s.id, mo, t)).ot / 60 }; }).sort(function (a, b) { return a.o - b.o; });
    return { h: '<b>이번 주 연장이 적은 순</b>' + cbList(ot.slice(0, 8), function (x) { return esc(x.s.name) + ' ' + Math.round(x.o * 10) / 10 + '시간' + (x.o >= 10 ? ' · <b>12시간 가까움</b>' : ''); }) + '<div class="sub">본인 동의를 받고, 연장은 주 12시간을 넘지 않게 (근로기준법 제53조) · 임신 중이거나 18세 미만은 따로 제한 · 참고용</div>' };
  }
  if (/(소재|자재|공구|발주|주문한|시킨).{0,6}(언제\s*(들어|와|오|도착)|도착|입고\s*예정)/.test(q)) {
    if (!cbCan('stock') && !roleIn('lead')) return { h: '들어올 자재 날짜는 반장·관리자가 봅니다.' }; var po = L('po').filter(function (p) { return p.status === 'sent' || p.status === 'part'; }).sort(function (a, b) { return (a.due || '9') < (b.due || '9') ? -1 : 1; });
    return { h: '<b>들어올 것 ' + po.length + '건</b>' + (po.length ? cbList(po.slice(0, 5), function (p) { var ls = (p.lines || []).filter(function (l) { return (+l.qty || 0) > (+l.recv || 0); }); return (p.due || '날짜 없음') + (p.due && p.due < t ? ' <b>지남</b>' : '') + ' · ' + esc(custName(p.vendor)) + '<div class="sub">' + ls.slice(0, 3).map(function (l) { var i = byId('item', l.item) || {}; return esc(i.name + ' ' + (i.spec || '')) + ' ' + num(l.qty - (l.recv || 0)); }).join(', ') + (ls.length > 3 ? ' 외 ' + (ls.length - 3) : '') + '</div>'; }) : '') };
  }
  // 대표·관리자 판단
  if (/^(오늘|지금)\s*(은|는)?\s*어때|한\s*마디로|간단히\s*말|지난\s*달\s*(대비|보다)\s*어때|요즘\s*어때/.test(q)) return cbAnswer34(mgr ? '회사 상태 어때' : '오늘 할 일');
  if (/얼마\s*(나\s*)?남(아|았|는|나|지)\s*\??$/.test(q) && /달|올해/.test(q) && boss) return cbAnswer34((/지난/.test(q) ? '지난달' : '이번 달') + ' 남는 돈');
  if (/(제일|가장)?\s*큰?\s*(리스크|위험|걱정|문제)(이|은|는)?\s*(뭐|큰|있)?|누가\s*문제|고객.{0,6}(떨어|잃|끊)|위험한\s*거/.test(q) && q.length < 18 && !/성\s*평가|설비|안전|작업\s*지시|납기/.test(q)) {
    if (!mgr) return { h: '회사 전체 숫자는 공장장·관리자가 봅니다. 작업장에 위험한 곳이 있으면 「아차사고 알리기」로 알려 주세요.' };
    var rk = [], cs = {}, tot = 0; if (cbCan('sales')) { L('ship').forEach(function (s) { if (s.status === 'done' && s.date >= addDays(t, -365)) { var v = shipAmt(s).sup; tot += v; cs[s.cust] = (cs[s.cust] || 0) + v; } }); var tc = Object.keys(cs).sort(function (a, b) { return cs[b] - cs[a]; })[0]; if (tc && cs[tc] / tot > 0.4) rk.push('<b>고객 쏠림</b> — ' + esc(custName(tc)) + ' 한 곳이 1년 매출의 ' + Math.round(cs[tc] / tot * 100) + '%'); }
    var lt = L('wo').filter(function (w) { return w.status !== 'done' && w.status !== 'cancel' && woForecast(w).late > 0; }); if (lt.length) rk.push('<b>납기</b> — 늦을 듯한 작업 ' + lt.map(function (w) { return esc(w.no) + ' (' + esc(custName(w.cust)) + ', ' + woForecast(w).late + '일)'; }).slice(0, 3).join(', '));
    var op = L('ncr').filter(function (n) { return n.status !== 'closed'; }); if (op.length) rk.push('<b>품질</b> — 처리 안 끝난 부적합 ' + op.length + '건');
    var fx = activeStaff().filter(function (s) { return (s.contractEnd && s.contractEnd <= addDays(t, 60)) || (s.foreign && s.stayExp && s.stayExp <= addDays(t, 60)); }); if (fx.length) rk.push('<b>사람</b> — 60일 안에 계약·체류가 끝나는 사람 ' + fx.length + '명');
    var ef = L('eqfail').filter(function (f) { return f.status !== 'done' && f.kind !== 'pm'; }); if (ef.length) rk.push('<b>설비</b> — 수리 안 끝난 고장 ' + ef.length + '건');
    return { h: '<b>지금 자료로 본 위험</b>' + (rk.length ? cbLis34(rk) : '<div>크게 눈에 띄는 것은 없습니다.</div>') + '<div class="sub">통장·빚·소송처럼 프로그램에 없는 것은 빠져 있습니다. 사람 탓보다 일의 순서를 먼저 보세요.</div>' + cbSug(['늦을 것 같은 작업', '거래처 비중', '처리 안 된 부적합']) };
  }
  if (/(나갈|그만둘|퇴사할).{0,6}(것|거|사람)/.test(q) && /사람|직원|누구/.test(q)) { if (!mgr) return { h: '공장장·관리자가 봅니다.' }; return { h: '누가 그만둘지는 짐작하지 않습니다. 대신 놓치기 쉬운 날짜와 부담은 볼 수 있습니다.' + cbLis34(['계약·체류가 곧 끝나는 사람 — 미리 이야기', '연장이 계속 많은 사람 — 일을 나누기', '1년 채우는 사람, 오래 급여가 그대로인 사람']) + cbSug(['체류 만료', '이번 주 연장 많은 사람', '입사일 오래된 사람']) }; }
  if (/(몇\s*명|사람|인원).{0,6}(필요|더\s*있어야|모자라|부족)/.test(q) && !/출근/.test(q)) { if (!roleIn('adm ceo fm lead')) return { h: '인원은 관리자가 정합니다.' }; return cbAnswer34('사람 더 뽑아야 하나'); }
  if (/(설비|기계).{0,4}(투자|살까|사야|늘릴|늘려|새로)/.test(q)) return mgr ? cbAnswer34('기계 새로 사야 되나') : { h: '설비 투자는 대표가 정합니다.' };
  if (/(앞으로|곧)?\s*(돈\s*)?(나갈|나가는)\s*(돈|거|것|비용)|돈\s*나갈/.test(q) && !/외주|출하|물건/.test(q)) {
    if (!boss) return { h: '공장장·관리자가 봅니다.'.replace('공장장·관리자가', '관리자·대표만') }; var pn = 0; activeStaff().forEach(function (s) { try { pn += payCalc(s, m0).gross || 0; } catch (e) { } }); var pr = 0; L('po').forEach(function (p) { if (p.status === 'sent' || p.status === 'part') (p.lines || []).forEach(function (l) { pr += Math.max(0, (+l.qty || 0) - (+l.recv || 0)) * (+l.price || 0); }); });
    var ap = L('appr').filter(function (a) { return (a.kind === '지출결의' || a.kind === '구매 요청') && a.status === 'wait'; }), av = ap.reduce(function (a, b) { try { return a + (+apAmt(b) || 0); } catch (e) { return a; } }, 0);
    return { h: '<b>곧 나갈 돈 (어림)</b>' + cbLis34(['이번 달 급여 <b>' + cbMoney(pn) + '</b> — ' + payDate(m0) + ' 지급 (오늘까지 근태 기준, 회사 몫 보험료 별도)', '들어올 자재 대금 ' + cbMoney(pr) + ' (발주하고 아직 안 받은 것)'].concat(ap.length ? ['결재 기다리는 지출·구매 ' + cbMoney(av) + ' · ' + ap.length + '건'] : [])) + '<div class="sub">임대료·전기·세금·대출은 이 프로그램에 없습니다.</div>' + cbSug(['세금 언제 내', '이번 달 큰 지출', '이번 달 남는 돈']) };
  }
  if (/(추세|추이|흐름)/.test(q) && !/(매출|불량|생산|출근|근태)/.test(q)) { if (!mgr) return { h: '공장장·관리자가 봅니다.' }; return { h: '무엇의 흐름을 볼까요?' + cbSug(['매출 추이', '불량률 추이', '주별 생산량', '월별 불량률']) }; }
  if (/(오래된|낡은)\s*(설비|기계)/.test(q) && cbCan('equip')) { var ey = L('equip').filter(function (e) { return e.installed || e.year; }).sort(function (a, b) { return String(a.installed || a.year) < String(b.installed || b.year) ? -1 : 1; }); return { h: ey.length ? '<b>오래된 설비</b>' + cbList(ey.slice(0, 6), function (e) { return esc(e.name) + ' — ' + esc(e.installed || e.year); }) : '설비에 들여온 날이 적혀 있지 않아 순서를 낼 수 없습니다. 설비관리에서 「설치일」을 넣어 주세요.' + cbLink('equip') }; }
  return null;
}
var cbAnswer34 = cbAnswer;
cbAnswer = function (q0) {
  var q = String(q0 || '').trim(), r = null;
  if (!CB.slot) { try { r = cbMore34(q); } catch (e) { r = null; } }
  if (!r) return cbAnswer34(q0);
  CB.prevQ = q; CB.lastQ = q; CB.wantAgent = false; CB.t22 = null; CB33.q = q; CB33.h = r.h;
  return r;
};
