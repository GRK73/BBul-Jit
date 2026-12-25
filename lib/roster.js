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
export const INTERN_GROUP = {
  key: 'INTERN',
  label: '인턴 지망생',
  tag: 'INTERN',
  members: [
      { id: 'ddiddu4', name: '띠뜨띠뜨!' },
      { id: '1abdd12d26d0bdd140274d854165133d', name: '요나일' },
      { id: 'c3355ea2b3bea6c646789510796379d6', name: '시스네' },
      { id: '45092b72175c0d0b7767fbc3e7fc3e95', name: '오늘이라네' },
      { id: '4d893f95883f108527bccaa52708a338', name: '여린 히읗' },
      { id: '62dfdfc7c9aab6fa05c423b7ee244600', name: '빤휘' },
      { id: '9ba8c131771fc20bd34f2516683304c7', name: '장덕수니' },
      { id: '3435724ab5b1e597b456ed545541410f', name: '이장댕' },
      { id: '6ee1c7dd9823d9fdb0416eaa75483208', name: '파나' },
      { id: '9525ffc8fd4293227243cc5d89130012', name: '유마넨' },
      { id: '962983077f3bae82480b1d4eb2607b76', name: '블랑누아르' },
      { id: 'dcb6b403dec455d3d0410bb02a546ddb', name: '김쵸크씨' },
      { id: 'af3f8e7772f90048367d98405d5bfc87', name: '아렌에' },
      { id: 'ham2ko', name: '은재' },
      { id: '16bd6cdfb96c89ff41c6baa60b0ac556', name: '백팽돌' },
      { id: '3a46e21898232e31f485c4a0e3352a1c', name: '체리네아' },
      { id: 'adg0426', name: '귤호랭' },
      { id: '860eb59eae1601bc04804f57c047c915', name: '매뮤' },
      { id: '530605abc2c400f71fbc7d5739803e01', name: '꿈벼리' },
      { id: '95b28b67a614e9de7eb73f8dab4a0e71', name: '루포형' },
      { id: 'bc22a53eeb7d7cb3966d9680ccaa22c2', name: '라이' },
      { id: 'd90971beb37c2b18433c6362234901a1', name: '팔량' },
      { id: 'c315a311746200a9f689b4377b751c0b', name: '하나네노츄츄' },
      { id: 'e7d1d886ab7298542f28388ac608f14e', name: '오니비' },
      { id: 'chiya1207', name: '치야' },
      { id: 'cc82c234c1ca00f3aba26c9305617668', name: '주니' },
      { id: '8f422eb6be41e652f838bb35e0610dcc', name: '달문양' },
      { id: 'fac51749921f432b88023d0c764b2e12', name: '재르피' },
      { id: '57c88617f8f23aaa66ed26567cd1311c', name: '베루아' },
      { id: '10403144db4155d1de80b24a8e7e4c8b', name: '임달복' },
      { id: 'c3cf35ca80c56fdea87d62b4f015b67d', name: '긍휼' },
      { id: '6c3c3eac70fde8d38f33ca7682dfca6b', name: '개굴해봐' },
      { id: 'bamdang0318', name: '밤댕' },
      { id: '2ece19bae4d02081d26df5fa7bd29e96', name: '시아' },
      { id: 'youongee', name: '온지' },
      { id: 'b09aee5f2312dc426add757018515ca5', name: '샤루' },
      { id: '2f7e14ba8a74c3fd3ef58becd0f73d55', name: '달토끼멜라' },
      { id: 'jurin9', name: '쥬링' },
      { id: 'c0bedd64bed45287a3493479a4cc8295', name: '솜하치' },
      { id: '05e9ddbaba6feb5ada5af8515fde8d32', name: '온초' },
      { id: '41a1ae4d44647340bd2be35d5ee434d2', name: '백호범이' },
      { id: '3913e4505055973781b547f6c1eec355', name: '서은토' },
      { id: 'kskswhg59', name: '강누리' }
  ]
};

// ---- 아래는 위 명단에서 자동으로 만들어진다. 손댈 필요 없음 ----

// id → { id, name, tag, groupKey, order }
const buildMembers = groups => {
  const members = {};
  groups.forEach(group => {
    group.members.forEach(member => {
      members[member.id] = {
        id: member.id,
        name: member.name,
        tag: member.tag || group.tag,
        groupKey: group.key,
        order: Object.keys(members).length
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
