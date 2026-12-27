// 멤버 명단. 멤버·그룹을 추가하거나 바꿀 때는 이 파일만 고치면 된다.
// 서버(/api)와 화면(src)이 모두 여기서 읽는다.
//
// - 그룹 순서 = 카테고리 메뉴 순서 = 카드가 놓이는 순서
// - key   : 필터에 쓰는 내부 이름 (바꿔도 되지만 겹치면 안 된다)
// - label : 카테고리 메뉴에 보이는 이름
// - tag   : 카드에 작게 붙는 분류. 멤버에 tag를 적으면 그 멤버만 따로 바뀐다
// - 멤버 id는 숲 아이디나 치지직 채널 ID(32자리 16진수)를 그대로 적는다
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
// passed: true = 서류 합격자. 금색 ✦ 표시가 붙는다.
export const INTERN_GROUP = {
  key: 'INTERN',
  label: '인턴 지망생',
  tag: '', // 전원 인턴이라 카드에 따로 안 붙인다 (붙이면 휴대폰에서 이름이 잘린다)
  members: [
    { id: 'ddiddu4', name: '띠뜨띠뜨!', apply: 246605, passed: true },
    { id: '1abdd12d26d0bdd140274d854165133d', name: '요나일', apply: 246877 },
    { id: 'c3355ea2b3bea6c646789510796379d6', name: '시스네', apply: 246610 },
    { id: '45092b72175c0d0b7767fbc3e7fc3e95', name: '오늘이라네', apply: 246849 },
    { id: '4d893f95883f108527bccaa52708a338', name: '여린 히읗', apply: 246863 },
    { id: '62dfdfc7c9aab6fa05c423b7ee244600', name: '빤휘', apply: 246615, passed: true },
    { id: '9ba8c131771fc20bd34f2516683304c7', name: '장덕수니', apply: 246617 },
    { id: '3435724ab5b1e597b456ed545541410f', name: '이장댕', apply: 246618 },
    { id: '6ee1c7dd9823d9fdb0416eaa75483208', name: '파나', apply: 246619 },
    { id: '9525ffc8fd4293227243cc5d89130012', name: '유마넨', apply: 246843 },
    { id: '962983077f3bae82480b1d4eb2607b76', name: '블랑누아르', apply: 246621, passed: true },
    { id: 'dcb6b403dec455d3d0410bb02a546ddb', name: '김쵸크씨', apply: 246866 },
    { id: 'af3f8e7772f90048367d98405d5bfc87', name: '아렌에', apply: 246846 },
    { id: 'ham2ko', name: '은재', apply: 246839 },
    { id: '16bd6cdfb96c89ff41c6baa60b0ac556', name: '백팽돌', apply: 246836 },
    { id: '3a46e21898232e31f485c4a0e3352a1c', name: '체리네아', apply: 246629 },
    { id: 'adg0426', name: '귤호랭', apply: 246630 },
    { id: '860eb59eae1601bc04804f57c047c915', name: '매뮤', apply: 246632, passed: true },
    { id: '530605abc2c400f71fbc7d5739803e01', name: '꿈벼리', apply: 246807 },
    { id: '95b28b67a614e9de7eb73f8dab4a0e71', name: '루포형', apply: 246640, passed: true },
    { id: 'bc22a53eeb7d7cb3966d9680ccaa22c2', name: '라이', apply: 246643 },
    { id: 'd90971beb37c2b18433c6362234901a1', name: '팔량', apply: 246852 },
    { id: 'c315a311746200a9f689b4377b751c0b', name: '하나네노츄츄', apply: 246647, passed: true },
    { id: 'e7d1d886ab7298542f28388ac608f14e', name: '오니비', apply: 246649 },
    { id: 'chiya1207', name: '치야', apply: 246650, passed: true },
    { id: 'cc82c234c1ca00f3aba26c9305617668', name: '주니', apply: 246652 },
    { id: '8f422eb6be41e652f838bb35e0610dcc', name: '달문양', apply: 246660 },
    { id: 'fac51749921f432b88023d0c764b2e12', name: '재르피', apply: 246661 },
    { id: '57c88617f8f23aaa66ed26567cd1311c', name: '베루아', apply: 246666 },
    { id: '10403144db4155d1de80b24a8e7e4c8b', name: '임달복', apply: 246667 },
    { id: 'c3cf35ca80c56fdea87d62b4f015b67d', name: '긍휼', apply: 246668 },
    { id: '6c3c3eac70fde8d38f33ca7682dfca6b', name: '개굴해봐', apply: 246669 },
    { id: 'bblaire21', name: '유인아', apply: 246671, passed: true },
    { id: 'bamdang0318', name: '밤댕', apply: 246838 },
    { id: '2ece19bae4d02081d26df5fa7bd29e96', name: '시아', apply: 246681 },
    { id: 'youongee', name: '온지', apply: 246769, passed: true },
    { id: 'b09aee5f2312dc426add757018515ca5', name: '샤루', apply: 246685 },
    { id: '2f7e14ba8a74c3fd3ef58becd0f73d55', name: '달토끼멜라', apply: 246686, passed: true },
    { id: 'jurin9', name: '쥬링', apply: 246825 },
    { id: 'c0bedd64bed45287a3493479a4cc8295', name: '솜하치', apply: 246692 },
    { id: '05e9ddbaba6feb5ada5af8515fde8d32', name: '온초', apply: 246835 },
    { id: '41a1ae4d44647340bd2be35d5ee434d2', name: '백호범이', apply: 246695 },
    { id: '3913e4505055973781b547f6c1eec355', name: '서은토', apply: 246837 },
    { id: 'kskswhg59', name: '강누리', apply: 246699 },
    { id: '3b9aa1ea2394359ab8b291ea25525225', name: '언와이즈', apply: 246708 },
    { id: '19ca3df556c286d28f76e0040ae101b9', name: '카엘릿', apply: 246725 },
    { id: 'f4cd3d838307ddc09da0afe1768691e0', name: '리오', apply: 246740, passed: true },
    { id: 'f199ce331a0e2869f1257ae70ea9241f', name: '오렌', apply: 246746 },
    { id: 'b419f74ed2c20dfa890e735bd0ac4949', name: '장하현', apply: 246747 },
    { id: '937165bc8232975d4f630e638c47edd3', name: '랑에이프', apply: 246748, passed: true },
    { id: 'binrang', name: '빈랑', apply: 246749, passed: true },
    { id: 'c4a63fcc6fc5f6c2da7692e6dcbba96a', name: '베이야', apply: 246752, passed: true },
    { id: 'qqd0258', name: '마오희', apply: 246754 },
    { id: 'ironyan', name: '이로냥', apply: 246767, passed: true },
    { id: '44ea3dfa2a31af08d7d588bebd63d98e', name: '디코드나나', apply: 246757, passed: true },
    { id: 'adeb7ab9d551519ccfae37b3788c40f1', name: '대가울', apply: 246778 },
    { id: '9b1ad5b3b181d426a0877c33801e0fa1', name: '반유', apply: 246830 },
    { id: 'dltmf6740', name: '삼슬이', apply: 246834 },
    { id: 'a685rwzkfsq', name: '백시온', apply: 246841 },
    { id: '47696c96a78762ec9d14eaabd90c7813', name: '윤바다', apply: 246842 },
    { id: 'mjy9088', name: '잡개1', apply: 246847 },
    { id: '840292d57bcbff98546931b564560714', name: '영원선생님', apply: 246853 },
    { id: '348542b853d10d1c6a4a5163a9977b52', name: '쿠챠밍', apply: 246864 },
    { id: '4d70bbad33c36e9481f11c9b1f30f741', name: '짜구', apply: 246872 },
    { id: '78ab0aa8a866a6bc7d22c4b6c481448c', name: '해미', apply: 246874 },
    { id: '02d9ac209d66cce5966281d9659cea7a', name: '동면쥐', apply: 246875 },
    { id: '343c202c69ba6d11b7ec51741f9591ac', name: '이소에', apply: 246876 },
    { id: 'jarinopuri1', name: '자리노 푸리', apply: 246854 },
    { id: '40b94f763864895616bdba3363b66175', name: '아마네 유키', apply: 246878 },
    { id: '6b0f95a30f3278e7b6e0b4a2cae8fe3e', name: '백로랑', apply: 246881 },
    { id: '4231e028f04298354be53fd1e764f010', name: '권조이', apply: 246882 },
    { id: 'bda14bbd4f77c9e21b76f6c1e3350a60', name: '기우림', apply: 246888 }
  ]
};

// ---- 아래는 위 명단에서 자동으로 만들어진다. 손댈 필요 없음 ----

const APPLY_BASE = 'https://cafe.naver.com/bver99/';

// id → { id, name, tag, groupKey, order, applyUrl, passed }
const buildMembers = groups => {
  const members = {};
  groups.forEach(group => {
    group.members.forEach(member => {
      members[member.id] = {
        id: member.id,
        name: member.name,
        tag: member.tag || group.tag,
        groupKey: group.key,
        order: Object.keys(members).length,
        applyUrl: member.apply ? `${APPLY_BASE}${member.apply}` : '',
        passed: Boolean(member.passed)
      };
    });
  });
  return members;
};

export const MEMBERS = buildMembers(GROUPS);
export const ALL_STREAMER_IDS = Object.keys(MEMBERS);

export const INTERN_MEMBERS = buildMembers([INTERN_GROUP]);

// /api/status·/api/profiles의 ?roster= 값. 모르는 값이면 메인 명단.
export const ROSTERS = { main: MEMBERS, interns: INTERN_MEMBERS };
export const rosterOf = name => ROSTERS[name] || MEMBERS;
