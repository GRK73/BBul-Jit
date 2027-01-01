// 멤버 명단. 멤버·그룹을 추가하거나 바꿀 때는 이 파일만 고치면 된다.
// 서버(/api)와 화면(src)이 모두 여기서 읽는다.
//
// - 그룹 순서 = 카테고리 메뉴 순서 = 카드가 놓이는 순서
// - key   : 필터에 쓰는 내부 이름 (바꿔도 되지만 겹치면 안 된다)
// - label : 카테고리 메뉴에 보이는 이름
// - tag   : 카드에 작게 붙는 분류. 멤버에 tag를 적으면 그 멤버만 따로 바뀐다
// - 멤버 id는 숲 아이디나 치지직 채널 ID(32자리 16진수)를 그대로 적는다. 씨미는 '@아이디'
// - 주간 일정표의 막대 색·무늬는 src/schedule/barStyles.js (없으면 흰색 막대)

export const GROUPS = [
  {
    key: 'Plan-B',
    label: 'PLANB',
    tag: 'PLANB',
    members: [
      { id: 'bver99', name: '빕어', tag: '사장' },
      { id: '9wang2', name: '크앙희' }
    ]
  },
  {
    key: 'IDOL',
    label: 'IDOL',
    tag: 'IDOL',
    members: [
      { id: 'ch1ch1r0', name: '찌로' },
      { id: 'hobal115end', name: '호발' }
    ]
  },
  {
    key: 'MCN',
    label: 'MCN',
    tag: 'MCN',
    members: [
      { id: 'yumroro', name: '윰로로' },
      { id: 'swcmnb67', name: '공도리' },
      { id: 'runna11', name: '룬나' },
      { id: 'marihema', name: '마리히' },
      { id: 'gome02', name: '밤문' },
      { id: 'yonakayo05', name: '요나카' },
      { id: 'whtndus0830', name: '쪼아나' },
      { id: 'bluejin0129', name: '지오' },
      { id: 'zzeogoo', name: '햄쩌구' },
      { id: 'dokg531', name: '독쥐' },
      { id: 'pyo32o', name: '표표표3' },
      { id: 'mika35', name: '미카는미카' },
      { id: 'kkyren', name: '키렌' },
      { id: 'taeyu8731', name: '태유' }
    ]
  },
  {
    key: 'SSS',
    label: 'SSS',
    tag: 'SSS',
    members: [
      { id: 'vmsystem', name: '서스스_공식' },
      { id: 'daniyan1030', name: '다니얀' },
      { id: '9dc2f676ede9b24914a67f8cd51cd23b', name: '한세현' } // 치지직
    ]
  }
];

// 인턴 지망생: 메인 화면의 "인턴 지망생" 버튼을 눌렀을 때만 보이는 별도 목록.
// 위 GROUPS와 섞이지 않으므로 멀티뷰·주간 일정표·카테고리 메뉴에는 나오지 않는다.
// apply = 지원서 글 번호 (cafe.naver.com/bver99/번호). 카드에 "지원서" 버튼이 생긴다.
//         글이 여러 개면 { 재신청: 번호, 신청: 번호 }처럼 최신 글부터 적는다. 한눈에 보기에서 누르면 목록이 펼쳐지고, 카드는 맨 앞(최신) 글로 연결된다.
// failed = 불합격한 지원글 번호들. 빨간색으로 표시된다. 글을 쓴 뒤 처음 나온 합격자 공고에서 불합격이면 넣는다
//          (1차 공고는 합격자만 적혀 있어 이름이 없으면 불합격, 2차부터는 '불합격'이라고 적힌 경우만).
// yt = 유튜브 채널 ID (UC로 시작). 한눈에 보기에 유튜브 버튼이 생긴다.
//      여러 개면 { '이름': 'UC…', … }로 적고, 누르면 목록이 펼쳐진다. 다시보기 채널은 넣지 않는다.
// passed: true = 서류 합격자. 사이트에는 이 표시가 있는 사람만 나온다 (맨 아래 INTERN_MEMBERS).
export const INTERN_GROUP = {
  key: 'INTERN',
  label: '인턴 지망생',
  tag: '', // 전원 인턴이라 카드에 따로 안 붙인다 (붙이면 휴대폰에서 이름이 잘린다)
  members: [
    { id: 'ddiddu4', name: '띠뜨띠뜨!', apply: 246605, yt: 'UC6Q4-BcnDgWg0LOU2FkWm5w', passed: true },
    { id: '1abdd12d26d0bdd140274d854165133d', name: '요나일', apply: { 재신청: 247201, 신청: 246607 }, failed: [247201, 246607], yt: 'UCa64HhMr_r-JhLscwBzv4JA' },
    { id: 'c3355ea2b3bea6c646789510796379d6', name: '시스네', apply: 246610, failed: [246610], yt: { '메인': 'UC_rXopl6s9UnZwyqfPZtLpg', '키리누키': 'UCE4tW7OB10Gu3YYTCYVjTVg' } },
    { id: '45092b72175c0d0b7767fbc3e7fc3e95', name: '오늘이라네', apply: { 재신청: 246849, 신청: 246611 }, failed: [246849, 246611], yt: 'UCqI1H3cnkPl-DWXT_tH99Bw' },
    { id: '4d893f95883f108527bccaa52708a338', name: '여린 히읗', apply: { 재신청: 246863, 신청: 246614 }, failed: [246863, 246614], yt: 'UCn6gxUuengEQ-ove0wxSzgQ' },
    { id: '62dfdfc7c9aab6fa05c423b7ee244600', name: '빤휘', apply: 246615, yt: 'UCHVU_NRn7tiGNu5Gh1R-USQ', passed: true },
    { id: '9ba8c131771fc20bd34f2516683304c7', name: '장덕수니', apply: { 재신청: 247168, 신청: 246617 }, failed: [247168, 246617], yt: 'UCaN8s-W2TcPpMoiAIzdBgXw' },
    { id: '3435724ab5b1e597b456ed545541410f', name: '이장댕', apply: 246618, failed: [246618], yt: 'UCtW4MkUG8-MDzkniLUZdFdQ' },
    { id: '6ee1c7dd9823d9fdb0416eaa75483208', name: '파나', apply: 246619, failed: [246619], yt: 'UCMo7SEKEhJx2yvg0_cs58wg' },
    { id: '9525ffc8fd4293227243cc5d89130012', name: '유마넨', apply: { 재신청: 246843, 신청: 246620 }, failed: [246620], yt: 'UC6ErNBJn4TPoVzZCSGfzWPg', passed: true },
    { id: '962983077f3bae82480b1d4eb2607b76', name: '블랑누아르', apply: 246621, yt: 'UCRW9uimVGFj0FHeLckVf15A', passed: true },
    { id: 'dcb6b403dec455d3d0410bb02a546ddb', name: '김쵸크씨', apply: { '재신청 4': 247456, '재신청 3': 247159, '재신청 2': 247028, '재신청 1': 246866, 신청: 246622 }, failed: [247159, 247028, 246866, 246622], yt: 'UC0c5yZAss9BBsclTicoyNUQ', passed: true },
    { id: 'af3f8e7772f90048367d98405d5bfc87', name: '아렌에', apply: { 재신청: 246846, 신청: 246626 }, failed: [246846, 246626], yt: 'UCr6kOyopMRouoY5XMWpgotQ' },
    { id: 'ham2ko', name: '은재', apply: { 재신청: 246839, 신청: 246627 }, failed: [246839, 246627], yt: 'UCGWnxvWxC6mD6N4Tp7MJH-Q' },
    { id: '16bd6cdfb96c89ff41c6baa60b0ac556', name: '백팽돌', apply: { '재신청 3': 247205, '재신청 2': 247025, '재신청 1': 246836, 신청: 246628 }, failed: [247025, 246836, 246628], yt: 'UC_eiNcR2ppBOSahzT1vNtQQ', passed: true },
    { id: '3a46e21898232e31f485c4a0e3352a1c', name: '체리네아', apply: 246629, failed: [246629], yt: 'UCgD80MNnwGDhocGCMwPOwsQ' },
    { id: '860eb59eae1601bc04804f57c047c915', name: '매뮤', apply: 246632, passed: true },
    { id: '530605abc2c400f71fbc7d5739803e01', name: '꿈벼리', apply: { '재신청 4': 247634, '재신청 3': 247501, '재신청 2': 247282, '재신청 1': 246903, '신청 2': 246807, '신청 1': 246633 }, failed: [247501, 247282, 246903, 246807, 246633], yt: 'UCSoiaa00Fn8Yr4Tg5rMssiA', passed: true },
    { id: '95b28b67a614e9de7eb73f8dab4a0e71', name: '루포형', apply: 246640, yt: 'UCTGcINr6D4F1UEftPCKEtJw', passed: true },
    { id: 'bc22a53eeb7d7cb3966d9680ccaa22c2', name: '라이', apply: { 재신청: 247106, 신청: 246643 }, failed: [247106, 246643], yt: 'UCBwKa5zT5ggMcnCQoJkYCfg' },
    { id: 'c315a311746200a9f689b4377b751c0b', name: '하나네노츄츄', apply: 246647, yt: { '본채널': 'UCiAkLzbSSp9RxzsvB1y56pA', '음악': 'UCiDomEjbTVmGlrCzQlDdbEA' }, passed: true },
    { id: 'e7d1d886ab7298542f28388ac608f14e', name: '오니비', apply: { '재신청 2': 247212, '재신청 1': 246962, 신청: 246649 }, failed: [246962, 246649], yt: 'UC8v2c7vOWdQJQwoCpj9YciA', passed: true },
    { id: 'chiya1207', name: '치야', apply: 246650, passed: true },
    { id: 'cc82c234c1ca00f3aba26c9305617668', name: '주니', apply: { 재신청: 246969, 신청: 246652 }, failed: [246652], yt: 'UC94jhntcYcNVFEhDmpAgEJg', passed: true },
    { id: '8f422eb6be41e652f838bb35e0610dcc', name: '달문양', apply: 246660, failed: [246660], yt: 'UCOgbTXdBAnXJdHZyNUg8VSQ' },
    { id: 'fac51749921f432b88023d0c764b2e12', name: '재르피', apply: 246661, failed: [246661], yt: 'UCqYkgoNg7mR-2cvt7G8CpoA' },
    { id: '57c88617f8f23aaa66ed26567cd1311c', name: '베루아', apply: { 재신청: 247208, 신청: 246666 }, failed: [247208, 246666], yt: 'UCnCFHPRPZP_livwyDgztOlQ' },
    { id: 'c3cf35ca80c56fdea87d62b4f015b67d', name: '긍휼', apply: 246668, failed: [246668], yt: 'UCJ1cMppcj0ZL91GCsFZTPXg' },
    { id: '6c3c3eac70fde8d38f33ca7682dfca6b', name: '개굴해봐', apply: 246669, failed: [246669], yt: 'UCQplpjApMP0lnxCmJeE8_Ug' },
    { id: 'bblaire21', name: '유인아', apply: 246671, passed: true },
    { id: 'bamdang0318', name: '밤댕', apply: { '재신청 3': 247200, '재신청 2': 246980, '재신청 1': 246838, 신청: 246677 }, failed: [246980, 246838, 246677], yt: 'UCJOs-tnwRFEgHCspPv8NAxw', passed: true },
    { id: '2ece19bae4d02081d26df5fa7bd29e96', name: '시아', apply: 246681, failed: [246681] },
    { id: 'youongee', name: '온지', apply: 246769, yt: 'UCVqerTqO6SDOn-kvOxsbdRA', passed: true },
    { id: 'b09aee5f2312dc426add757018515ca5', name: '샤루', apply: 246685, failed: [246685], yt: 'UCZnTWTfpdrJa2igalYEHiDg' },
    { id: '2f7e14ba8a74c3fd3ef58becd0f73d55', name: '달토끼멜라', apply: 246686, yt: 'UC-FHqDIWDPF263PpT9ojhzA', passed: true },
    { id: 'jurin9', name: '쥬링', apply: { '재신청 2': 246948, '재신청 1': 246825, 신청: 246735 }, failed: [246825, 246735], yt: 'UCXCvsgqNhGRCPU2sToja9zg', passed: true },
    { id: 'c0bedd64bed45287a3493479a4cc8295', name: '솜하치', apply: 246692, failed: [246692], yt: 'UC2fXMU4xouaoZIqg6OJQB8Q' },
    { id: '05e9ddbaba6feb5ada5af8515fde8d32', name: '온초', apply: { 재신청: 246835, 신청: 246694 }, failed: [246694], yt: 'UCiykZzp75wuSricDGtBQunw', passed: true },
    { id: '41a1ae4d44647340bd2be35d5ee434d2', name: '백호범이', apply: 246695, failed: [246695], yt: 'UCGuDyF1c8bLLc_0nQrWvGsA' },
    { id: '3913e4505055973781b547f6c1eec355', name: '서은토', apply: { 재신청: 246837, 신청: 246697 }, failed: [246837, 246697], yt: 'UCOnGiHBiL4QAzSAdqLDCZEA' },
    { id: 'b7df154958b947ac3672270fc79041b6', name: '강누리', apply: { '재신청 4': 247627, '재신청 3': 247529, '재신청 2': 247424, '재신청 1': 247248, 신청: 246699 }, failed: [247627, 247529, 247424, 247248, 246699], yt: 'UC70pBpzD0dlH_7RnWymXo3w' },
    { id: '3b9aa1ea2394359ab8b291ea25525225', name: '언와이즈', apply: { 재신청: 246959, 신청: 246708 }, failed: [246959, 246708], yt: 'UCKUjqjACRLGs62D-cloUTrw' },
    { id: '19ca3df556c286d28f76e0040ae101b9', name: '카엘릿', apply: { 재신청: 246951, 신청: 246725 }, failed: [246725], yt: 'UCdNurG2LtpvsPIaTpf1Dmxw', passed: true },
    { id: 'f4cd3d838307ddc09da0afe1768691e0', name: '리오', apply: 246740, yt: 'UCvIFKMLpzH7I2ft6bASl9zQ', passed: true },
    { id: 'f199ce331a0e2869f1257ae70ea9241f', name: '오렌', apply: { 재신청: 246895, 신청: 246746 }, failed: [246746], yt: 'UCu2Iug6JVxkyUuLtWF058vQ', passed: true },
    { id: '937165bc8232975d4f630e638c47edd3', name: '랑에이프', apply: 246748, yt: 'UCgbocdx5pMAkEeyJ2cJpgyQ', passed: true },
    { id: 'binrang', name: '빈랑', apply: 246749, yt: 'UCbByAfBCz_0Zbv1isky1Bkw', passed: true },
    { id: 'c4a63fcc6fc5f6c2da7692e6dcbba96a', name: '베이야', apply: 246752, yt: 'UCDCOOTuIA6kTDqKUsIClb-A', passed: true },
    { id: 'qqd0258', name: '마오희', apply: 246754, failed: [246754] },
    { id: 'ironyan', name: '이로냥', apply: 246767, passed: true },
    { id: '44ea3dfa2a31af08d7d588bebd63d98e', name: '디코드나나', apply: 246757, yt: 'UCHcx-M4lkXFZcjuiI-QE9Dw', passed: true },
    { id: 'adeb7ab9d551519ccfae37b3788c40f1', name: '대가울', apply: 246778, failed: [246778], yt: 'UC05LedA2hYnWfkpH1SokHGA' },
    { id: 'dltmf6740', name: '삼슬이', apply: 246834, failed: [246834] },
    { id: 'a685rwzkfsq', name: '백시온', apply: 246841, yt: 'UCGUIJKvtIQ-KaEsTiE3Lyqw', passed: true },
    { id: '47696c96a78762ec9d14eaabd90c7813', name: '윤바다', apply: 246842, failed: [246842], yt: 'UCx31PA6GWxqGQmVPdRPBkuQ' },
    { id: 'mjy9088', name: '잡개1', apply: 246847, failed: [246847], yt: 'UCmop7VmwHMgBl442A-Gp0Dw' },
    { id: '840292d57bcbff98546931b564560714', name: '영원선생님', apply: 246853, yt: 'UCCYITHlHAbYhWA2Wc2MRhSQ', passed: true },
    { id: '348542b853d10d1c6a4a5163a9977b52', name: '쿠챠밍', apply: { 재신청: 247211, 신청: 246864 }, failed: [247211, 246864], yt: 'UCUSUalq9inqzAyfcwFOeCHQ' },
    { id: '4d70bbad33c36e9481f11c9b1f30f741', name: '짜구', apply: { 재신청: 246986, 신청: 246872 }, failed: [246872], yt: 'UC2qUdjbX8k0cwu7k9E_nkVg', passed: true },
    { id: '78ab0aa8a866a6bc7d22c4b6c481448c', name: '해미', apply: 246874, failed: [246874], yt: 'UCDBdfdx34vqjK0bWx_y3HNQ' },
    { id: '02d9ac209d66cce5966281d9659cea7a', name: '동면쥐', apply: 246875, failed: [246875], yt: 'UCkBcjK1EIPBMdX4zWm9cDMQ' },
    { id: '343c202c69ba6d11b7ec51741f9591ac', name: '이소에', apply: 246876, failed: [246876], yt: 'UCtqhRsYCqjMhLqgm-ylIW1g' },
    { id: '40b94f763864895616bdba3363b66175', name: '아마네 유키', apply: 246878, failed: [246878], yt: 'UCzPXnceUzOBAJAt4LGzdpTw' },
    { id: '6b0f95a30f3278e7b6e0b4a2cae8fe3e', name: '백로랑', apply: 246881, failed: [246881], yt: 'UCTnrkj26fpnaV1UgxZsjXVg' },
    { id: '4231e028f04298354be53fd1e764f010', name: '권조이', apply: 246882, failed: [246882], yt: 'UCdQPJDX_ENBqTbW6Nb3IrAg' },
    { id: 'bda14bbd4f77c9e21b76f6c1e3350a60', name: '기우림', apply: { 재신청: 247090, 신청: 246888 }, failed: [247090, 246888], yt: 'UCNH1FSh9c-cvLwO3u3Sj0jg' },
    { id: 'wpdls5005', name: '다크리퍼', apply: 246804, failed: [246804] },
    { id: '292f35e97139ecbb36042fa003693d26', name: '카쿠츠메 유와', apply: { 재신청: 247641, 신청: 246896 }, failed: [247641, 246896], yt: 'UCjY3tQdV8s8TtPeCaTHm5wA' },
    { id: '98f33d28d35c75692b372e5c7989f2a8', name: '울프라혼', apply: 246900, failed: [246900], yt: 'UCV2prU5FPS1qTtkiT80vwew' },
    { id: '678ac5140e4a057c3805d65e3579010c', name: '헬가 하라 스카로라', apply: 246901, yt: 'UC5KHshq5Bz0LVb4SDD17NKA', passed: true },
    { id: 'f7700796f7cfbf05c70c0a054440d746', name: '단청', apply: 246905, failed: [246905], yt: 'UCZAWO7NdsNkeXZFkVoRS7yg' },
    { id: '8de46e6c8ff20f7451da18858eb604cb', name: '초댕코', apply: 246912, failed: [246912], yt: 'UCcLJA4MaWS55WEt1Jk7OoJw' },
    { id: '5d180ed0f1aab6ca028ae559f63256dc', name: '붓싸', apply: 246914, yt: { '타로': 'UCwnDAQEucP69jZRIZ7Pt-Zg', '타로 외': 'UCezNuTv-9JhqMSrMNcXHYsg' }, passed: true },
    { id: 'lumoungs2', name: '루뭉S2', apply: { 재신청: 246955, 신청: 246922 }, failed: [246955, 246922], yt: 'UCAI85HXQJ3_UEUeF0hMCIBA' },
    { id: 'bb37f6c1c76c552265c120f9edb69bb9', name: '세린', apply: 246924, failed: [246924], yt: 'UC-Ni_a4hVmmOwnZ4alPzoTQ' },
    { id: 'hyeonshy', name: '서린', apply: { 재신청: 246970, 신청: 246927 }, failed: [246970, 246927], yt: 'UC_yXcwWHu7s37bgiVOEgniA' },
    { id: 'prewsbelcat', name: '프류스 벨캣', apply: { 재신청: 247589, 신청: 246937 }, failed: [247589, 246937], yt: 'UC2yLDOP_wnSK9k4rA94mqMg' },
    { id: 'b3def329701dfe86640029501c115a1f', name: '유단', apply: { '재신청 2': 247271, '재신청 1': 246952, 신청: 246938 }, failed: [247271, 246952, 246938], yt: 'UCvZYY4Xb_lmgCxrhSH2LRhQ' },
    { id: '278e0e217bb8fb8fd2382adb3e0a58f3', name: '아키라 카와', apply: 246939, yt: 'UC9Jb49L4S22Xxtl0PvCyOkg', passed: true },
    { id: '2bdaa7450392816a3b25af7e5e270a3c', name: '윤지아', apply: 246945, failed: [246945], yt: 'UCNQ5OSy34jmFaMvSt2pMnaw' },
    { id: 'mwqall', name: '백초아', apply: 246950, yt: 'UCI7Osd7MoxYIf7elzeq28nA', passed: true },
    { id: '1eae6d657bcfbf1f01bd60f3f6cc29f6', name: '도한', apply: 246953, yt: 'UCnDd6hY5K9Gm6PgY1S0CDSw', passed: true },
    { id: 'chikichan', name: '치키쨩', apply: 246954, yt: 'UCqJm6I1N1imlPye_Tjocvyw', passed: true },
    { id: '33d9c3a6788a5005d62a039dadb3096a', name: '서해담', apply: 246960, yt: 'UCee_sCpS91XJKCGbnPVHe0g', passed: true },
    { id: '6e55c0f93a4efced1216f2bbf04e020d', name: '문유별', apply: 246964, yt: 'UC8DBn9wt9AhYC0wVkQt0wGA', passed: true },
    { id: 'c4a867051fca980c13961bb6d88b1b2d', name: '레피돌', apply: 246974, yt: 'UCEoVV9JzQ8oQFP9_DrjHhnA', passed: true },
    { id: 'cccbb46dc713d793a747c00ea15129c1', name: '연하젤콩', apply: 246984, failed: [246984], yt: 'UCIw3hOAwU_X6uvCTL0Z0cbg' },
    { id: 'jeongmillyu', name: '정밀류', apply: 246987, failed: [246987], yt: 'UC-BWJH6ceeDWH_wotdfaf-Q' },
    { id: 'g0ldystar', name: '묭땅', apply: { 재신청: 247204, 신청: 246991 }, failed: [247204, 246991], yt: 'UCO4G58mqDpmBBOOS-DR6_8Q' },
    { id: '8e9ba6ef955c153a6d34bf98bb5d4acc', name: '서서운', apply: 246992, failed: [246992], yt: 'UCd8JJsHrMa2ykc18KW2Uv0g' },
    { id: '97e9665e1946c234be7525210c76e1c7', name: '달다람', apply: 246994, yt: 'UC9CVoA0aa_aeq-91SFKCS1w', passed: true },
    { id: 'eac18c60e22e93d476d9a1e36c9a9aae', name: '용신 류미르', apply: 246996, yt: 'UCm_U48PnR2AxkImlPz7k6HA', passed: true },
    { id: '0d6eaf34b4f43a61e42153a838237240', name: '백핀아', apply: 246997, yt: 'UC8ZMjW0JUiSrlzwudHmHfNg', passed: true },
    { id: 'e11eb90cdeaead6cc22fd03779373c5a', name: '땽땽', apply: 247015, yt: 'UC_W9usEqzkpuvNMYRE5PNUg', passed: true },
    { id: '046a7183ccc2a8d999d5a4d09e7aba2b', name: '도이', apply: 247034, yt: 'UCxZXildYQS9yjp7nG8mvOug', passed: true },
    { id: '753ee52b8d952ba599711e447fd74ba2', name: '루시한', apply: { 재신청: 247196, 신청: 247036 }, failed: [247196, 247036], yt: 'UCGwqsL1UFccPGxSUoDiX2uQ' },
    { id: 'de001013e44a83b94d9202ad1e10e8ec', name: '요아케 리리', apply: 247048, yt: 'UC2EIN_hhFYLBmErHb2j1nqA', passed: true },
    { id: '8f1d6c6a4a5ffd122ca72c82dbc438fc', name: '아사기리 포쿠', apply: { 재신청: 247206, 신청: 247056 }, failed: [247206, 247056] },
    { id: 'e984fedaad1f6fe711ccdbf903de058c', name: '다한올', apply: 247060, failed: [247060] },
    // 도라쿠: 합격 뒤 신청글(247073)이 삭제됐지만 명단에 남겨 두기로 했다. 최신화 때 신청 취소로 빼지 않는다.
    { id: '031f111c831532ebd199a187c0ffbf9a', name: '도라쿠', apply: 247073, yt: 'UCdu4a2dfhMAPbAf9Tuw0VFw', passed: true },
    { id: '1c35da049f50f88d15736bbe3f26ca13', name: '레이카', apply: 247077, yt: 'UCB3ikIf-A-O5C-BuQzXm5qA', passed: true },
    { id: '2d88f6f8664652e9a5288e1e925e3812', name: '미치시게 미쥬', apply: 247082, yt: 'UC_CZIZQWO7qXwlZagkh1Q7Q', passed: true },
    { id: 'ad225b5d4a569992ab15d4bdb0da8e7f', name: '하므', apply: 247084, failed: [247084] },
    { id: '36bf01d29bf9437ab8edbcfe57ac2aea', name: '금장미', apply: 247087, failed: [247087], yt: 'UCRrI_64O5DGVCWOC7wQZyew' },
    { id: '3bc5b9d75807161b4b3db22df2524493', name: '흑월성', apply: 247096, failed: [247096], yt: 'UC9kqrL18-OgHDhGoctRmI2A' },
    { id: '76f0f5d7c88e2325499e68b32fbc1d65', name: '폴라곰', apply: 247093, failed: [247093], yt: 'UCEVgjoNVmHa-juYtM6DPRJg' },
    { id: '511ecac4f6c42436cc3e7f1793767014', name: '사과 세레스', apply: { '재신청 2': 247507, '재신청 1': 247393, 신청: 247110 }, failed: [247507, 247393, 247110], yt: 'UCGTOl8AB_rWb9T1a7AKxG-A' },
    { id: '22sharii22', name: '이샤리x', apply: { 재신청: 247414, 신청: 247118 }, failed: [247118], yt: 'UCdl6jdFBDx5tFuwaYeEsFSw', passed: true },
    { id: 'e78c3cb24db21996f5da3bd33731b1dd', name: '히카리 히엘', apply: 247119, yt: 'UCUUMFreYD2hpA6kJ5iawQvw', passed: true },
    { id: '7cc8a2b0c19cbccb781db5165dec7c9c', name: '릴리냐', apply: { 재신청: 247457, 신청: 247120 }, failed: [247120], yt: 'UCTK6uhJHAcbxzEF9Q-l51WQ', passed: true },
    { id: 'mutetwilight', name: '진겨울', apply: { '재신청 2': 247434, '재신청 1': 247428, 신청: 247135 }, failed: [247434, 247428, 247135] },
    { id: 'mobaxia', name: '모바샤', apply: { 재신청: 247571, 신청: 247145 }, failed: [247145], yt: 'UCpzRtT6XSAc7y3TeVNJ_6pQ', passed: true },
    { id: 'faaccaaa9075fc1998f080a77c462da5', name: '몽냐', apply: 247174, yt: 'UCBmodMSL0IAdZgnmcwXmvZw', passed: true },
    { id: '122f724a026bea07ef068627c96a5141', name: '유야', apply: 247183, failed: [247183] },
    { id: 'c4fbc33724649b38af7b6c9b12e27334', name: '한장미', apply: 247172, failed: [247172], yt: 'UCeXs4onNJ9P_RZTYUT1UmiQ' },
    { id: '@hwayeon', name: '화연', apply: 247138, failed: [247138] },
    { id: '1968a181b1d5a678eb5ff68de0cafbac', name: '미나미 호시', apply: { 재신청: 247433, 신청: 247188 }, failed: [247433, 247188], yt: 'UCb78LHn9l0g65zXiFefgRig' },
    { id: 'cb284b33c4b1fe5a976ea29661685d3a', name: '진휘', apply: { 재신청: 247450, 신청: 247190 }, failed: [247190], yt: 'UCtZ6VLfHdhKb9Yy1q3fzkaw', passed: true },
    { id: '7377716c1d4389a852b5b3c0189e10c2', name: '팡농이', apply: 247192, failed: [247192], yt: 'UCHKrAwPtO3h6JTWTlOcS0hA' },
    { id: '58fe7652cf664610e8e0154bb36b4542', name: '이배비', apply: 247197, failed: [247197], yt: 'UC2m8S8SHhJhs88asWkVqTbA' },
    { id: '27833a0cd26bcc6584ccf07af48d9287', name: '허브캣', apply: 247209, yt: 'UCHwE9YLLHpS8939PFtVba_A', passed: true },
    { id: 'nmuckeyjung', name: '정머키', apply: 247233, failed: [247233], yt: 'UClJWYTR3-ZF8Op18nQsDU1w' },
    { id: '62ab6a4bf2c1de0efac49a1b4b4bfebf', name: '옥쌈무', apply: 247245, yt: 'UCPxrRGHjvxS5Z5JvVeIES-Q', passed: true },
    { id: '2bddaadfaca317afe554eb390e6df68c', name: '해냄', apply: 247254, failed: [247254], yt: 'UC6seXzZUyrP_HSyLG_Zt8wg' },
    { id: '@hyakki', name: '햐키', apply: 247261, yt: 'UCV_3EjS8D9nslYpR1I-LjuA', passed: true },
    { id: '2881d2ee9b7a885bc8b74bb8b5282caa', name: '사메냐', apply: 247270, failed: [247270], yt: 'UCYwZTOnltsviYNMRY62n7kg' },
    { id: '4b7c01937ed1f9abdb82ffd424b8f08a', name: '남 설', apply: 247274, failed: [247274], yt: 'UCPNcNypXv_IUsJVa77Nf_Rw' },
    { id: '80bf96f135637ed5895cd34c4c53c8fc', name: '이챠임', apply: 247280, yt: 'UCP6wtE49kAGU48E_9yQ08wg', passed: true },
    { id: '48efe8a577afb08d2170761e2d06963c', name: '마니', apply: 247284, yt: 'UCzSLE0TbZutzMYKGHLArhTg', passed: true },
    { id: 'a2eb9ace5a28654cd06a85f2c0cd8dd4', name: '이샤츠', apply: 247286, yt: 'UCBfEDt1jgHGGkHjLkmGKOTA', passed: true },
    { id: 'a16894b12588ce736b612649b7ad5d8e', name: '서달', apply: 247292, yt: 'UCepekbc4tFP0rscTxGIFrCw', passed: true },
    { id: '6af9444194ce09ee0a3d721fee0fb274', name: '이아 셀레스트', apply: { 재신청: 247454, 신청: 247301 }, failed: [247301], yt: 'UCxm7lRA8EZaQ-6s78JTRJNQ', passed: true },
    { id: '6e37a2a9434edc5a633f83483ab37b2f', name: '눅붕', apply: 247309, yt: 'UC4B33DkgbG_IosYRhQGC1vQ', passed: true },
    { id: '2babbcddf951083820a5e4daa4ac846d', name: '미믹', apply: 247310, yt: 'UCtTL50N_CWnSQ_IiPEJa5VQ', passed: true },
    { id: 'ire1113', name: '샤루루', apply: 247300, yt: 'UCAJFJQFLXz28ac0U6VD9arg', passed: true },
    { id: '51a79c03b7f04eebf65ab4fb8a136138', name: '빠쑝', apply: 247315, failed: [247315], yt: 'UCWPbyzGEPL5Uge2EHYedQxw' },
    { id: 'ggomadoli', name: '이웃Yiut', apply: 247320, passed: true },
    { id: 'ef15709d3b7cf9a20675ff6a3d9355bd', name: '사애랑', apply: 247328, failed: [247328] },
    { id: '04c1d0c1cb1aefde8d072aa98053315c', name: '이초린', apply: 247332, yt: { '메인': 'UC-VVoPtB3czII0vHAs9Qhmg', '서브': 'UCkLKWcKESCBtb2KXefiXDDw' }, passed: true },
    { id: '25752408691dcc83e355a22b0697813e', name: '포곰이', apply: { 재신청: 247511, 신청: 247337 }, failed: [247337], yt: 'UCvZlvHF7lzveSVNdW9qwTZQ', passed: true },
    { id: '649017930ce71413d4a1417dbd131707', name: '루비엘', apply: 247341, passed: true },
    { id: '0b826c896d28c8c83d02f0c9c576bb34', name: '희야', apply: 247348, failed: [247348], yt: 'UC9UYtJGRqD9_bj8TpHRP8Ug' },
    { id: '688ae97efdb346b7dece3851bf636bdf', name: '록시', apply: 247351, failed: [247351], yt: 'UCod02nEP7hXwh8f5jtzy7jg' },
    { id: '06530ce4e3782aa09d80a4989b3b5243', name: '요라밍', apply: 247357, passed: true },
    { id: 'b3133dad4749b2b5e4adce41f30b54ac', name: '돌체', apply: 247361, yt: { '메인': 'UCQgPsmz83KHcyvgpmnFpyVA', '커버곡': 'UCvwPrMjJi3aT-PrQK5s4dNQ' }, passed: true },
    { id: 'a66290f6a772db24b2fee13de1f654c2', name: '백시한', apply: 247363, yt: 'UCUujZVAtYolE4gtPzkC3Ang', passed: true },
    { id: '222c4872db5bd5d9a8511aea959a6feb', name: '시시로 루아', apply: 247365, failed: [247365], yt: 'UCUV_XOUiUX2rx4STyz-POoQ' },
    { id: '7a107fcec2e3b112ef251c799f763c12', name: '백웅냐', apply: 247375, failed: [247375], yt: 'UCrazoCBca8DCwltFF_D1qgA' },
    { id: '531a13d0f6e13972eb37775768d1410d', name: '차니0110', apply: 247386, yt: 'UCzM8TBpjlYbVyWWVXEYRE6A', passed: true },
    { id: '85eb67daa4822df8a31f1cdbd74c34da', name: '백은하', apply: 247391, yt: 'UCQgsVYOawT0C58QHRwE2fNA', passed: true },
    { id: 'bd93d834db4efd5039e8eea9b1892505', name: '류밍크', apply: 247392, yt: 'UCM2PM-Gcrl_ZDOfmPRFw2vA', passed: true },
    { id: '8491016cb85800789783386fa4cb27d0', name: '김그늘', apply: 247405, failed: [247405] },
    { id: '7246d601614b84982f4cf6c8f1e87a6e', name: '루호수', apply: 247408, failed: [247408], yt: 'UCJvxlaLGoklBiJKi-10SlVw' },
    { id: '89da90fa03c9ac5963b2b7f04afa4f5d', name: '팀킬', apply: { 재신청: 247513, 신청: 247415 }, failed: [247415], yt: 'UC78DEPYKUJbevTeWBzqz7rg', passed: true },
    { id: '92a81bff90d9a0f45ac7607d9222253b', name: '강하다', apply: 247436, yt: 'UCR7SWfBcyvlp4FP_hEDESDQ', passed: true },
    { id: '17d20d6cfd02cdaaea0a4f72689ce762', name: '멍고미', apply: 247464, failed: [247464], yt: 'UCy5bvg1j6l0TxVdyDjWZ7Fw' },
    { id: '9003f75b08bffef568dabb444d46eb75', name: '스노하라 스나', apply: 247455, yt: 'UCQawfVvdiMLg-nIZcF6cyrA', passed: true },
    { id: '9d6a009cebb1b5e609e3efab742a4f1b', name: '왕오북이', apply: 247477, yt: 'UCPj3xZZIaCoIrWXMZqd99MA', passed: true },
    { id: 'fdae25f097e254b11844fa7a0b6f6935', name: '아이스T', apply: { 재신청: 247614, 신청: 247482 }, failed: [247614, 247482], yt: 'UCyC-qYW1CaggXturbjR9psw' },
    { id: 'e2c4426b3cef362934800f73b0710931', name: '시저', apply: 247483, yt: 'UCdX17kZ8_N8FSXu4E_pYSMw', passed: true },
    { id: 'cc64019fefa379cf48732a00420102b1', name: '개씨유', apply: 247487, failed: [247487] },
    { id: 'e16add2b52d6db2c837e1255f07aec22', name: '요망', apply: { 재신청: 247578, 신청: 247500 }, failed: [247578, 247500], yt: 'UCIXNwrBJnynXYqeMgjq25xQ' },
    { id: '305279e37054c0ada92738795904e982', name: '파란', apply: 247514, yt: 'UCJTdWzA32PhHHednaQLnwjQ', passed: true },
    { id: 'bluemell76', name: '블루멜', apply: 247518, yt: 'UCwfbzXPDZx5Q70aiMUT1i7w', passed: true },
    { id: '89facc32050e77a2ae8b75e88718684b', name: '야마치', apply: 247521, yt: 'UCgUWEXwkdZHJUM7r1rhay1w', passed: true },
    { id: '5fb53f10e2fe2dfe77cb2cc007d63c42', name: '이운비', apply: 247562, failed: [247562], yt: 'UCzpnrbQ-hpm8EvmE7itNaCQ' },
    { id: 'sunwoo8915', name: '네론', apply: 247588, yt: 'UCRJ9F3GKRnPwjoD5Nab9_Sg', passed: true },
    { id: '63c720eaa750df9883aa4346782dc0ae', name: '스톰', apply: 247595, yt: 'UCHDjfapW8XUTbIG0HRhm3Yw', passed: true },
    { id: '8acb787affb5351eaa5e0020c0e7161a', name: '멸화랑', apply: 247596, yt: 'UCOnjazwmg0aPFs0K1hxPB3g', passed: true },
    { id: 'f966fa6decfa7bbb5c60accf817dd9bf', name: '윤소야', apply: 247606, failed: [247606], yt: 'UCGtq-3DEkj2Iu8UneMw5hDA' },
    { id: '721e118ebbf65f5a4a73d49416d7cac8', name: '모우몽 류냥', apply: 247610, failed: [247610], yt: 'UCcfvcMc9CvoF9jJeWKY2xUQ' },
    { id: '97f38874d120afb635c0b0ca992da550', name: '홍연시', apply: 247611, failed: [247611], yt: 'UCKyLBD-SQxlz9QF-c1JwfUw' },
    { id: 'cfb182e69a68cd9d18138a817dea2e9b', name: '백설호', apply: 247612, failed: [247612] },
    { id: '1e3897fe400dd8cdd5b9bb4b96e999e4', name: '애모모', apply: 247618, failed: [247618], yt: 'UCbhjA-a1DY_Xki77IpNBGUw' },
    { id: '2b6076d06cf75e2ffa15a95165f6e03c', name: '텔라', apply: 247628, yt: 'UCjOlhvjvMVQnVjY_qKWPEYA', passed: true }
  ]
};

// ---- 아래는 위 명단에서 자동으로 만들어진다. 손댈 필요 없음 ----

const APPLY_BASE = 'https://cafe.naver.com/bver99/';

// id → { id, name, tag, groupKey, order, applyUrl(최신 글), applies: [{ label, url, failed }], youtube: [{ label, url }], passed }
// 값 하나 또는 { 이름: 값, … } → [{ label, url }]
const toLinks = (value, label, base) =>
  Object.entries(value && typeof value === 'object' ? value : value ? { [label]: value } : {})
    .map(([name, id]) => ({ label: name, url: `${base}${id}` }));

const buildMembers = groups => {
  const members = {};
  groups.forEach(group => {
    group.members.forEach(member => {
      const failedUrls = (member.failed || []).map(id => `${APPLY_BASE}${id}`);
      const applies = toLinks(member.apply, '지원서', APPLY_BASE)
        .map(link => ({ ...link, failed: failedUrls.includes(link.url) }));
      members[member.id] = {
        id: member.id,
        name: member.name,
        tag: member.tag || group.tag,
        groupKey: group.key,
        order: Object.keys(members).length,
        applyUrl: applies[0]?.url || '',
        applies,
        youtube: toLinks(member.yt, '유튜브', 'https://www.youtube.com/channel/'),
        passed: Boolean(member.passed)
      };
    });
  });
  return members;
};

export const MEMBERS = buildMembers(GROUPS);
export const ALL_STREAMER_IDS = Object.keys(MEMBERS);

// 화면과 API에는 서류 합격자만 내보낸다. 불합격·대기 중인 사람은 위 명단에 기록으로만 남는다.
export const INTERN_MEMBERS = buildMembers([
  { ...INTERN_GROUP, members: INTERN_GROUP.members.filter(member => member.passed) }
]);

// /api/status·/api/profiles의 ?roster= 값. 모르는 값이면 메인 명단.
export const ROSTERS = { main: MEMBERS, interns: INTERN_MEMBERS };
export const rosterOf = name => ROSTERS[name] || MEMBERS;
