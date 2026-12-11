// 팩토리ONE 언어 파일 — 한국어 (기준). 새 언어는 이 파일을 복사해 값만 바꾸고 factory.html 에 넣으면 됩니다.
var LANGS = window.LANGS || {};
var LANG_NAMES = { ko: '한국어', en: 'English', vi: 'Tiếng Việt', ne: 'नेपाली' };
LANGS.ko = {
  nav_home: '홈', nav_att: '출퇴근', nav_prod: '실적 입력', nav_notice: '공지', nav_me: '내 정보', nav_work: '오늘 작업',
  hello: '{name}님, 안녕하세요', today: '오늘',
  clockIn: '출근', clockInHint: '누르면 출근 시간이 기록됩니다', clockOut: '퇴근', clockOutHint: '누르면 퇴근 시간이 기록됩니다',
  inAt: '출근 {t}', outAt: '퇴근 {t}', doneToday: '오늘 근무 끝', confirmOut: '퇴근하시겠습니까?', alreadyIn: '이미 출근했습니다', recorded: '기록했습니다',
  workTime: '근무', overtime: '잔업', night: '야간', holiday: '휴일', hours: '시간', minutes: '분',
  myMonth: '이번 달 내 기록', date: '날짜', in: '출근', out: '퇴근', total: '합계',
  todayWork: '오늘 내 작업', noWork: '오늘 배정된 작업이 없습니다', line: '라인', item: '품목', target: '목표', entered: '입력', done: '완료',
  enterResult: '실적 입력', good: '양품', bad: '불량', badType: '불량 유형', delayMin: '멈춘 시간(분)', delayWhy: '멈춘 이유', memo: '메모',
  save: '저장', cancel: '취소', saved: '저장했습니다', myEntries: '오늘 내가 입력한 실적', waiting: '승인 대기', approved: '승인됨',
  closedLine: '이 라인은 오늘 마감되었습니다', chooseWork: '작업을 고르세요', needNum: '숫자를 넣어 주세요', qty: '수량', pcs: '개',
  notices: '공지·지시', urgent: '긴급', order: '지시', notice: '공지', unread: '안 읽음', read: '읽음',
  confirmRead: '읽었습니다', reportDone: '완료했습니다', due: '기한', origKo: '번역이 없어 한국어 원문을 보여 드립니다', showKo: '한국어 원문 보기',
  noNotice: '공지가 없습니다', check: '확인',
  language: '언어', chooseLang: '사용할 언어를 고르세요', logout: '로그아웃', stayExp: '체류기간 만료일', daysLeft: '{n}일 남음', name: '이름', myLine: '내 라인',
  soon: '준비 중', safety: '안전점검', breakdown: '고장 신고', matReq: '자재 요청', back: '뒤로',
  role_wk: '작업자', role_lead: '반장', role_adm: '관리자', role_fm: '공장장', role_ceo: '대표',
  favTitle: "자주 보는 화면", favEdit: "자주 보는 화면 편집", favAdd: "자주 보는 화면에 넣기", favDel: "자주 보는 화면에서 빼기", favOn: "자주 보는 화면", favAdded: "자주 보는 화면에 넣었습니다", favRemoved: "자주 보는 화면에서 뺐습니다", favMax: "8개까지 넣을 수 있습니다. 하나를 뺀 뒤 넣으세요", favNone: "아직 없습니다. 화면 위 별 단추를 누르면 여기에 들어옵니다", favHint: "여기 넣은 화면은 첫 화면·메뉴 맨 위에 나옵니다. 위에서 3개는 휴대폰 아래 막대에도 나옵니다. 화살표로 순서를 바꾸세요", favBarTag: "아래 막대", favOut: "빼기", favIn: "넣기", favOthers: "넣을 수 있는 화면", favReset: "처음대로 되돌리기", favResetQ: "자주 보는 화면을 처음 상태로 되돌릴까요?", favResetDone: "처음 상태로 되돌렸습니다", moveUp: "위로", moveDown: "아래로", sideNarrow: "메뉴 좁게", sideWide: "메뉴 넓게", allMenu: "전체 메뉴", foldAll: "모두 접기", unfoldAll: "모두 펴기", fold: "접기", unfold: "펴기",
  toHome: "처음으로", paySlip: "급여명세서", noSlip: "아직 마감된 급여명세서가 없습니다", payMonth: "귀속 월", payDate: "지급일", earn: "지급 항목", deduct: "공제 항목", netPay: "실지급액", basePay: "기본급", weeklyHol: "주휴수당", otPay: "연장근로수당", nightPay: "야간근로수당", holPay: "휴일근로수당", allowance: "수당", bonus: "상여·기타", natPension: "국민연금", healthIns: "건강보험", ltcIns: "장기요양보험", empIns: "고용보험", incomeTax: "소득세", localTax: "지방소득세", dormFee: "숙식비", otherDed: "기타 공제", calcHow: "계산 방법", workDays: "근무 일수", hoursLbl: "시간", total: "합계", paidLv: "유급휴가", eqDown: "멈춤", eqIssue: "이상 있음", eqRun: "가동", eqfOpen: "접수", eqfRepair: "수리 중", eqfDone: "수리 끝", eqFail: "설비 고장 신고", eqPick: "어느 설비", eqStop: "설비가 멈췄나요?", eqStopY: "멈췄음", eqStopN: "돌아가지만 이상함", symptom: "증상", symptomPh: "예) 주축에서 소리가 남, 에러 번호 2041", photo: "사진", send: "보내기", needEqSym: "설비와 증상을 넣어 주세요", sentOk: "보냈습니다", eqFailHint: "반장·공장장에게 바로 알림이 갑니다. 사진을 찍으면 더 빨리 고칩니다.", myReports: "내가 신고한 것", ackDone: "확인했습니다", tbmToday: "오늘 작업 전 안전점검 (TBM)", ackBtn: "읽고 확인했습니다", eduTodo: "받아야 할 안전교육", open: "열기", nav_safe: "안전 (TBM·교육)", eduAck: "교육 내용을 읽고 이해했습니다", nearMiss: "아차사고 알리기", nearMissHint: "다칠 뻔한 일을 알려 주세요. 이름 없이 보낼 수도 있습니다.", where: "어디서", what: "무슨 일", anon: "이름 없이 보내기", needWhat: "무슨 일인지 적어 주세요", apWait: "결재 중", apOk: "승인", apNo: "반려", apCancel: "취소", lvReq: "휴가 신청", nav_appr: "휴가·결재", lvType: "휴가 종류", from: "시작일", to: "끝일", reason: "사유", apRoute: "결재 순서", needDate: "날짜를 확인해 주세요", apCancelQ: "이 신청을 취소할까요?", guide: "프로그램 안내", g_w1: "출근할 때 「출근」을 누릅니다.", g_w2: "작업 전에 TBM(안전 확인)을 읽고 「확인」을 누릅니다.", g_w3: "일이 끝나면 작업일보에 공정·시간·양품·불량을 넣습니다.", g_w4: "설비가 고장 나면 「설비 고장 신고」에서 사진과 함께 알립니다.", g_w5: "휴가는 「휴가·결재」에서 신청합니다.", g_w6: "퇴근할 때 「퇴근」을 누릅니다.", dueDate: "납기", secret: "대외비", step: "공정", eq: "설비", workHrs: "작업 시간", hrsHint: "이 공정에 쓴 시간 (0.5시간 단위)", lotNo: "로트", badAct: "불량 처리", needWhy: "멈춘 시간이 있으면 이유를 골라 주세요", needBadType: "불량이 있으면 유형과 처리를 골라 주세요", otherWork: "다른 작업 고르기", edit: "고치기", del: "지우기", reqNew: "자재 요청하기", reqStatus_req: "요청함", reqStatus_ok: "지급함", reqStatus_po: "주문함", reqStatus_no: "반려", searchItem: "품목 이름·규격으로 찾기", myReqs: "내 자재 요청", noRecord: "기록이 없습니다", pickItem: "품목을 골라 주세요"
};
