// 팩토리ONE © 2026 이상호 — 프로그램 안내 (모든 화면 머리줄 「프로그램 안내」 단추)
// 메뉴 안내는 메뉴 목록(NAV)에서 바로 만들므로, 메뉴가 늘면 GD 에 한 줄만 더하면 됨
'use strict';
var GD = {
  brief: ['아침 보고 한 장', '어제 생산·불량률, 오늘 출근, 이번 달 매출, 기준을 넘은 것, 납기 지연 예상, 결재 대기, 재고 부족 — 인쇄·소리로 듣기, 알림 기준은 회사가 정함'],
  pmplan: ['예방정비 계획표', '설비마다 정한 주기로 앞으로 30·60·90일 정비 일정, 기한 지난 것, 인쇄해 현장에 붙임'],
  home: ['오늘 챙길 일을 한 화면에', '출근 인원·작업 기록률·불량률, 납기 위험 작업지시, 오늘 챙길 일, 결재 대기, 안전·설비·품질 알림'],
  notice: ['공지·작업 지시를 보내고 읽음 확인', '긴급 공지는 모든 화면 맨 위 띠, 작업자 언어로 번역, 누가 읽었는지'],
  work: ['작업지시(로트)와 공정 진행', '공정 순서·담당 작업반, 외주 보냄·받음(단가), 납기 위험 표시, BOM 공정 자동 채움'],
  caps: ['캡스 근태 엑셀을 노무사 양식으로', '캡스 엑셀 올리기 → 지각·퇴근 누락 등 확인 필요한 줄만 고침(사유 남김) → 노무사 양식 엑셀 받기. 양식은 노무사 파일을 한 번 올리면 맞춰짐'],
  prod: ['작업일보(실적) 입력', '공정·설비·시간·양품·불량·멈춘 이유 — 작업자는 자기 휴대폰에서'],
  close: ['작업반별 하루 마감', '작업 기록 누락·퇴근 누락을 확인하고 마감'],
  month: ['월 생산 합산', '작업반·품번·사람별 시간과 수량, CSV'],
  bom: ['품번별 자재·공정 기준과 원가', 'BOM(소재·부품·수량), 공정 순서·표준 시간, 소재 출고, 외주가공 현황, 로트 원가·표준 원가'],
  part: ['품번 하나의 모든 이력을 한 화면에', '도면·검사, 견적, 수주, 작업, 외주(보냄·받음·단가), 소재 입출고, 납품 단가·이력, 관련 자료, 단가 흐름 그림, 인쇄·CSV'],
  sales: ['수주부터 출하·매출까지', '수주 → 작업지시 연결, 출하 검사·확정, 거래명세서·출하검사 성적서 인쇄, 월 매출, 거래처'],
  stock: ['자재·재고', '입출고·로트·밀시트, 안전재고 미달, 측정구 교정 기한, 재고 실사'],
  buy: ['구매·발주', '발주 추천(안전재고 미달), 발주서 인쇄, 입고 처리'],
  req: ['현장 자재 요청', '작업자가 휴대폰으로 요청하면 자재 담당이 출고'],
  qc: ['품질 기록', '부적합 보고서(사진·원인·처리·재발 방지), 수입·공정 검사, 초도품 검사(FAI) 자동 판정·보고서, 불량 유형 집계'],
  equip: ['설비 관리', '설비 목록, 일상점검, 고장 신고 → 수리 기록(멈춘 시간·비용), 예방정비 주기, 고장 집계'],
  eqfail: ['설비 고장 신고', '자기 언어로 증상·사진을 보내면 반장·공장장이 받음'],
  safety: ['안전보건 기록', 'TBM(작업자가 모국어로 확인), 위험성평가, 안전교육 이수·시간, 사고·아차사고, 안전보건 점검 기록'],
  mysafe: ['오늘 TBM·받을 안전교육', '모국어로 읽고 「확인」, 아차사고 알리기(이름 없이도 가능)'],
  att: ['출퇴근', '출근·퇴근 누르기, 관리자는 고칠 때 이유를 남김'],
  attsum: ['근태 집계', '연장·야간·휴일 시간, 주 52시간 확인, 휴가'],
  pay: ['급여', '근태로 자동 계산, 4대보험·세금, 마감·급여명세서, 은행 이체 파일·CSV'],
  staff: ['직원 정보', '입사·직위·작업반·계약 기간, 보안 서약·교육'],
  foreign: ['외국인 직원', '체류·고용허가 만료 알림, 보험 가입, 기숙사·공제, 업무 체크'],
  pi: ['개인정보 금고', '주민번호·계좌 같은 정보는 금고에만, 열 때마다 기록'],
  appr: ['문서·결재', '휴가 신청(작업자 모국어)·구매 요청·지출결의·기안, 결재선 설정, 휴가 승인 → 출퇴근 자동 반영, 구매 요청 → 발주서'],
  dreport: ['일일보고', '반장 → 공장장 → 대표, 숫자는 자동, 결정 요청·급함 표시'],
  insp: ['검사ONE (도면→성적서)', '회사 PC에서 따로 도는 검사ONE 화면을 이 안에 띄움. 도면(벡터 PDF·스캔 그림·스캔 PDF)을 넣으면 치수·공차·주기를 뽑아 검사성적서·작업표준서·공정도를 만들고 사람이 확인. 스캔은 그림 판독(이 PC 안, 한 장 1~2분)이라 모두 원래 그림과 비교해 확인. 보안 운영이면 이 PC 안에서만'],
  net: ['사내망·AI (보안 회사)', '설정 → 사내망·AI. 도입 단계(1 인사·근태·보안 → 2 품질 → 3 생산·자재), NAS 주소(보관 위치 기본값), 사내 AI 서버(내부 주소만, 비우면 AI 안 씀). 보안 회사면 인터넷 주소를 부르지 않고 반입 묶음(app\\vendor)의 도구를 씀. 기존 자료마다 보안 등급(2 대외비·3 사내 한정·4 일반)과 NAS 원본 위치, 2등급은 AI 요약 안 함. 백업은 하루 한 번 NAS 07_팩토리ONE'],
  stmt: ['거래명세서 처리', '거래명세서·세금계산서·영수증을 찍거나 올리면 이 PC 안에서 글자를 읽어 거래처(사업자번호)·일자·공급가액·세액·합계·품목을 채움. 확인 → 발주서와 대조 → 입고 처리 → 정리 끝, 월 정리표(CSV)로 경리·세무사에게. 읽은 값은 참고 — 원본과 확인'],
  archive: ['기존 자료 올리기', '종이 서류를 휴대폰으로 찍거나 스캔·PDF·엑셀·한글 파일을 올려 분류(근로계약·급여·외국인·안전·품질·설비·거래처·세금계산서·인증)로 보관. 직원과 연결하면 직원 화면에도 나옴. 파일은 이 기기에만 저장 — 「전체 백업(zip)」으로 따로 보관하세요'],
  secdoc: ['대외비 문서 대장', '도면·사양서 접수 번호, 보관 위치, 열람 권한, 현장 대출·반납(기본 당일), 사본·파기(입회자), 분기 점검. 파일·내용은 넣지 않고 목록만'],
  import: ['처음 자료 넣기', '직원·품목·거래처를 엑셀에서 붙여넣기'],
  setup: ['기본 설정', '회사 정보·작업반·근무시간·휴일·법정 기준(예시값)'],
  log: ['열람·수정 기록', '누가 언제 무엇을 바꿨는지, 개인정보 열람 기록'],
  payslip: ['내 급여명세서', '마감된 달만, 작업자 언어로'],
  me: ['내 정보', '언어 바꾸기, 비밀번호, 급여명세서'],
  guide: ['프로그램 안내', '지금 보는 화면']
};
var GD_ALL = false;
// 사내 서버 설치 안내서 (docs/server-guide.html·pdf — 원본은 공장ONE/문서/사내서버_설치안내서.html)
function gdServer() {
  return '<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:12px"><div><h3 style="margin-bottom:4px">' + ic('doc') + '사내 서버 설치 안내서</h3>' +
    '<div class="sub">팩토리ONE 자료를 회사 밖 인터넷이 아니라 <b>회사 안 서버 한 대</b>(남는 PC 또는 NAS)에 저장하는 방법입니다. 설치 담당 직원이 순서대로 따라 하고 ☐에 표시하도록 만들었습니다. A4 9쪽.</div>' +
    '<div class="sub" style="margin-top:4px">순서: 보안 담당자와 정할 것 → 준비물·값 → 서버 자리·전원 → 남는 PC / NAS 준비 → 팩토리ONE 서버판 설치 → 와이파이 → 백업 → VPN(허용할 때만) → 입사·퇴사 → 점검표 → 문제가 생기면 → 설치 기록표</div></div>' +
    '<div class="row" style="flex:none"><a class="btn pri" href="docs/server-guide.html" target="_blank" rel="noopener">' + ic('eye') + '새 창으로 크게 보기</a><a class="btn" href="docs/server-guide.pdf" download="팩토리ONE_사내서버_설치안내서.pdf">' + ic('down') + 'PDF 받기</a></div></div>' +
    '<div class="note" style="margin-top:10px">서버판 설치 묶음(6장)은 제작자가 따로 드립니다. 1~5장(서버 준비·정전 대비)과 8장(백업)은 지금 바로 할 수 있습니다.</div></div>' +
    '<div class="card" style="padding:0;overflow:hidden"><iframe src="docs/server-guide.html" title="사내 서버 설치 안내서" style="width:100%;height:78vh;border:0;display:block"></iframe></div>';
}
V.guide = function (arg) {
  if (useLang() && curLang() !== 'ko') return gdWorker();
  var tab = arg || 'about', tb = function (k, lb) { return '<a class="' + (tab === k ? 'on' : '') + '" onclick="go(\'guide/' + k + '\')">' + lb + '</a>'; };
  var h = '<div class="tabs">' + tb('about', '전체 모습') + tb('menu', '메뉴 안내') + tb('data', '처음 넣을 자료') + tb('easy', '편의 기능') + tb('day', '역할별 하루') + (roleIn('adm fm ceo') ? tb('server', '사내 서버 설치') : '') + '</div>';
  h += tab === 'menu' ? gdMenu() : tab === 'data' ? gdData() : tab === 'easy' ? gdEasy() : tab === 'day' ? gdDay() : tab === 'server' && roleIn('adm fm ceo') ? gdServer() : gdAbout();
  return { title: '프로그램 안내', html: h };
};
function gdFlow(title, a) { return '<div style="margin:12px 0"><div class="sub" style="margin-bottom:4px"><b>' + title + '</b></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px">' + a.map(function (x, i) { return '<div style="border:1px solid var(--line);border-top:3px solid ' + (i ? 'var(--nav)' : 'var(--acc)') + ';background:#fff;padding:7px 9px"><span style="display:inline-block;min-width:20px;height:20px;line-height:20px;text-align:center;background:var(--nav);color:#fff;font-size:12px;font-weight:700;margin-right:5px">' + (i + 1) + '</span><b style="font-size:14px">' + x[0] + '</b><div class="sub" style="font-size:12px;margin-top:2px">' + x[1] + '</div></div>'; }).join('') + '</div></div>'; }
function gdPack() {
  return '<div class="card"><h3>' + ic('play') + '영상·설명 자료</h3><div class="row" style="flex-wrap:wrap;gap:8px">' +
    '<button class="btn pri" onclick="howtoOpen()">' + ic('play') + '작동법 영상 (3분 45초 · 젬마봇·아침 보고·보안 점검 포함)</button>' +
    '<button class="btn pri" onclick="howtoOpen(\'media/full.mp4\', \'팩토리ONE 종합 안내 영상 · 1부 사내망 NAS·로컬 AI · 2부 작동법\')">' + ic('play') + '종합 안내 영상 (1·2부)</button>' +
    '<a class="btn" href="docs/factoryone-biz.pdf" target="_blank" rel="noopener">' + ic('eye') + '사업 설명 자료 보기 (PDF)</a>' +
    '<a class="btn" href="docs/factoryone-biz.pptx" download="팩토리ONE_사업설명자료.pptx">' + ic('down') + 'PPT 받기</a>' +
    '<a class="btn" href="docs/factoryone-biz.pdf" download="팩토리ONE_사업설명자료.pdf">' + ic('down') + 'PDF 받기</a></div>' +
    '<div class="sub" style="margin-top:8px">사업 설명 자료 32쪽: 문제와 기회 · 해결 방안 · 팩토리ONE 기능 · AI 없이 읽는 기능 · 검사ONE · 로컬 AI·보안 · 도입 방법 · 검증과 차별점. 종합 영상은 1부 사내망 NAS·로컬 AI, 2부 작동법입니다. 모두 인터넷 없이 이 프로그램 안에서 열립니다.</div></div>';
}
function gdAbout() {
  var h = '<div class="card"><h3>' + esc(brandName()) + ' — 팩토리ONE</h3><p style="margin:0 0 8px;line-height:1.7">50인 미만 제조 공장의 <b>생산·자재·영업·사람·현장 안전</b>을 한 프로그램에서 관리합니다. 휴대폰·태블릿·PC에서 같은 화면을 씁니다.<br>현장 작업자는 휴대폰으로 <b>출퇴근·작업 기록·고장 신고·안전 확인·휴가 신청</b>만 하고, 사무실은 그 기록을 모아 <b>마감·급여·출하·원가·보고</b>에 씁니다. 같은 자료를 두 번 넣지 않는 것이 원칙입니다.</p>' +
    '<div class="note">지금 체험 회사는 「' + esc(S.co.name || '') + '」입니다. 이름·품번·거래처·금액은 모두 지어 낸 값이고, 실제 품목명·도면·고객사 이름은 넣지 않았습니다.</div></div>';
  h += '<div class="card"><h3>일의 흐름</h3>' +
    gdFlow('생산·영업', [['수주', '고객 주문·납기'], ['작업지시', 'BOM 공정 자동'], ['소재 출고', '로트·밀시트'], ['작업일보', '시간·양품·불량'], ['검사', '초도품·공정·출하'], ['출하', '명세서·성적서'], ['매출·원가', '월 집계·로트 원가']]) +
    gdFlow('사람', [['출퇴근', '휴대폰으로'], ['휴가 결재', '승인되면 자동 반영'], ['근태 집계', '연장·야간·휴일'], ['급여', '4대보험·세금·명세서']]) +
    gdFlow('현장', [['TBM', '작업 전 안전 확인'], ['설비 일상점검', '반장이 휴대폰으로'], ['고장·불량', '사진으로 신고'], ['수리·부적합 처리', '원인·재발 방지'], ['일일보고', '반장 → 공장장 → 대표']]) + '</div>';
  var gs = {}; NAV.forEach(function (n) { if (n[0] === 'guide') return; (gs[n[4]] = gs[n[4]] || []).push(n); });
  h += '<div class="card"><h3>메뉴 묶음 (카테고리)</h3><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">' + Object.keys(gs).map(function (g) { return '<div style="border:1px solid var(--line);padding:10px;background:#fff"><b>' + esc(g) + '</b><div class="sub" style="margin-top:4px;line-height:1.6">' + gs[g].map(function (n) { return esc(n[1]); }).join(' · ') + '</div></div>'; }).join('') + '</div><div class="sub" style="margin-top:8px">메뉴마다 하는 일은 「메뉴 안내」 탭에 있습니다. 역할에 따라 보이는 메뉴가 다릅니다.</div></div>';
  return gdPack() + h;
}
var GD_ROLE = [['wk', '작업자'], ['lead', '반장'], ['adm', '관리'], ['fm', '공장장'], ['ceo', '대표']];
function gdWho(n) { return n[3] === '*' ? '모두' : GD_ROLE.filter(function (r) { return (' ' + n[3] + ' ').indexOf(' ' + r[0] + ' ') >= 0; }).map(function (r) { return r[1]; }).join('·'); }
function gdMenu() {
  var g = '', h = '<div class="bar"><label class="chk"><input type="checkbox" ' + (GD_ALL ? 'checked' : '') + ' onchange="GD_ALL=this.checked;render()"> 내가 못 보는 메뉴도 보기</label></div><div class="card"><div class="tw"><table class="t"><thead><tr><th style="width:190px">메뉴</th><th>하는 일 · 주요 기능</th><th style="width:150px">쓰는 사람</th></tr></thead><tbody>';
  NAV.forEach(function (n) {
    var see = canSee(n); if (!see && !GD_ALL) return; var d = GD[n[0]] || ['', ''];
    if (n[4] !== g) { g = n[4]; h += '<tr><th colspan="3" style="background:#EEF0F2">' + esc(g) + '</th></tr>'; }
    h += '<tr' + (see ? ' style="cursor:pointer" onclick="go(\'' + n[0] + '\')"' : ' class="mut"') + '><td>' + ic(n[2]) + ' <b>' + esc(n[1]) + '</b></td><td><b>' + esc(d[0]) + '</b><div class="sub">' + esc(d[1]) + '</div></td><td class="sub">' + gdWho(n) + '</td></tr>';
  });
  return h + '</tbody></table></div><div class="sub" style="margin-top:6px">줄을 누르면 그 메뉴로 갑니다.</div></div>';
}
function gdData() {
  var R2 = [
    ['회사 정보·화면 위 이름', '기본 설정 → 회사', '필수', '사업자번호·주소는 거래명세서에 찍힘'],
    ['작업반·설비 이름', '기본 설정 → 작업반', '필수', '작업일보 「설비」 칸과 설비관리 목록이 같은 이름'],
    ['근무시간·휴게·휴일', '기본 설정', '필수', '연장·야간·휴일 계산 기준'],
    ['직원 명단 (이름·작업반·역할·입사일·시급/월급)', '처음 자료 넣기', '필수', '주민번호·계좌는 「개인정보 금고」에만'],
    ['품목 (자재·공구·제품 코드·규격·단위·안전재고)', '처음 자료 넣기', '재고를 쓸 때', '엑셀에서 복사해 붙여넣기'],
    ['거래처 (매출·매입·외주)', '처음 자료 넣기 / 수주·출하 → 거래처', '수주·발주를 쓸 때', ''],
    ['품번별 BOM·공정 순서', 'BOM·외주가공·원가', '원가·소재 출고를 쓸 때', '한 줄씩 붙여넣기, 비슷한 품번은 복사'],
    ['원가 기준 (사람·설비 시간당 비용, 간접비)', 'BOM → 원가 기준', '원가를 볼 때', '예시값 — 회사 값으로'],
    ['설비 점검 항목·예방정비 주기', '설비관리', '점검을 쓸 때', '종류별 항목은 「점검 항목 고치기」'],
    ['급여 기준 (4대보험 요율·간이세액표)', '급여 → 요율·세액표', '급여를 쓸 때', '매년 고시 확인'],
    ['결재선', '문서·결재 → 결재선 설정', '기본값 있음', '종류별 역할 순서, 대표까지 가는 금액'],
    ['안전 기준값 (교육 시간·위험성 점수)', '안전관리 → 교육·위험 기준값', '기본값 있음', '법 기준은 회사가 확인']
  ];
  return '<div class="note">위에서부터 차례로 넣으면 됩니다. 필수 3~4가지만 넣어도 출퇴근·작업일보는 바로 쓸 수 있고, 나머지는 쓰기 시작할 때 넣어도 됩니다.</div><div class="card"><div class="tw"><table class="t"><thead><tr><th style="width:36px"></th><th>무엇</th><th>어디서</th><th>꼭 필요한가</th><th>메모</th></tr></thead><tbody>' + R2.map(function (x, i) { return '<tr><td class="n"><b>' + (i + 1) + '</b></td><td><b>' + esc(x[0]) + '</b></td><td>' + esc(x[1]) + '</td><td>' + (x[2] === '필수' ? '<span class="tag bad">필수</span>' : '<span class="sub">' + esc(x[2]) + '</span>') + '</td><td class="sub">' + esc(x[3]) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
}
function gdEasy() {
  var E = [
    ['뒤로 · 처음으로', '모든 화면 위 왼쪽. 지나온 화면을 기억해 한 칸씩 돌아갑니다. 열린 창은 키보드 Esc로 닫힙니다.'],
    ['자주 보는 화면', '화면 위 별 단추를 누르면 첫 화면·메뉴 맨 위에 바로가기가 생깁니다. 8개까지, 앞의 3개는 휴대폰 아래 막대에도 나옵니다. 「자주 보는 화면 편집」에서 순서를 바꾸거나 뺍니다. 사람마다 따로 기억합니다.'],
    ['접기', '메뉴 묶음 이름을 누르면 접히고 펴집니다(「모두 접기·모두 펴기」). 컴퓨터에서는 메뉴 맨 위 화살표로 메뉴를 아이콘만 남게 좁힙니다. 첫 화면 카드도 제목 오른쪽 「접기」로 줄여 둘 수 있습니다.'],
    ['첫 화면 「오늘 챙길 일」', '미출근·퇴근 누락·납기 위험·재고 미달·만료 임박·결재 대기·고장·TBM 미실시를 모아 보여 주고, 누르면 그 화면으로 갑니다.'],
    ['작업자 모국어', '베트남어·네팔어·영어. 작업자 화면·공지·TBM·안전교육·휴가 신청·고장 신고·급여명세서가 그 언어로 나옵니다. 관리자 화면은 한국어.'],
    ['붙여넣기 입력', '엑셀에서 여러 줄을 복사해 한 번에 넣습니다 — 수주 품목, BOM, 초도품 특성, 구매 품목, 직원·품목 명단.'],
    ['CSV 내려받기', '거의 모든 목록에 있습니다. 이카운트·얼마에요·세무사 사무실에 넘길 때 씁니다.'],
    ['인쇄 · PDF', '거래명세서, 출하검사 성적서, 초도품 검사 보고서, 결재 문서, 급여대장·명세서, 교육 일지·서명부, 위험성평가표.'],
    ['휴대폰 사진', '부적합·고장·아차사고에 바로 찍어 붙입니다. 저장할 때 자동으로 줄입니다. 대외비 품목 사진은 회사 보안 규정을 따르세요.'],
    ['자동 계산', '근태 → 급여, 작업일보 → 일일보고 숫자, 작업일보·소재 출고·외주 → 로트 원가, 측정값 → 합격·불합격, 위험 점수 → 등급.'],
    ['자동 연결', '휴가 승인 → 출퇴근 휴가 기록, 구매 요청 승인 → 발주서 초안, 검사 불합격 → 부적합 보고서, 일상점검 이상 → 고장 신고.'],
    ['기록 남기기', '고친 사람·시각·이유를 남기고, 개인정보는 열 때마다 기록합니다 (「열람·수정 기록」).'],
    ['예시값 표시', '법 기준·요율·교육 시간은 「예시」라고 적어 두었습니다. 회사가 확인해 고치면 그 값으로 계산합니다.'],
    ['큰 글씨 작업자 화면', '작업자·반장 화면은 글씨와 단추가 큽니다. 장갑 낀 손으로도 누르기 쉽게 만들었습니다.']
  ];
  return '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">' + E.map(function (x) { return '<div class="card" style="margin:0"><h3 style="margin-bottom:4px">' + esc(x[0]) + '</h3><div class="sub" style="line-height:1.6">' + esc(x[1]) + '</div></div>'; }).join('') + '</div>';
}
function gdDay() {
  var D2 = [
    ['작업자', ['출근 누르기', 'TBM 읽고 「확인」', '작업일보 넣기 (공정·시간·양품·불량)', '고장·아차사고는 사진으로 알리기', '휴가는 「휴가·결재」에서 신청', '퇴근 누르기']],
    ['반장', ['TBM 시작 (주제 고르기)', '설비 일상점검', '작업 배정·작업일보 확인', '휴가 신청 결재', '일일 마감', '일일보고 보내기']],
    ['관리', ['출퇴근 확인·고치기', '자재 입출고·발주·수입 검사', '출하 준비·거래명세서', '지출결의·결재', '월말 근태 집계·급여 마감']],
    ['공장장', ['첫 화면 「오늘 챙길 일」', '결재 (휴가·구매·지출)', '반장 일일보고 읽기', '부적합·고장 처리 확인', '대표에게 일일보고']],
    ['대표', ['첫 화면 숫자 (출근·실적·불량·납기 위험)', '결정 요청·급함 보고 보기', '큰 금액 결재', '월 매출·로트 원가 보기']]
  ];
  return '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">' + D2.map(function (x) { return '<div class="card" style="margin:0"><h3>' + esc(x[0]) + '</h3><ol style="margin:0;padding-left:20px;line-height:1.9">' + x[1].map(function (y) { return '<li>' + esc(y) + '</li>'; }).join('') + '</ol></div>'; }).join('') + '</div>';
}
function gdWorker() {   // 작업자 언어 안내 (짧게)
  var ks = ['g_w1', 'g_w2', 'g_w3', 'g_w4', 'g_w5', 'g_w6'];
  return { title: t('guide'), html: '<div class="card"><ol style="margin:0;padding-left:22px;font-size:17px;line-height:2">' + ks.map(function (k) { return '<li>' + esc(t(k)) + '</li>'; }).join('') + '</ol></div>' };
}
