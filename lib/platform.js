// 서버(/api)와 화면(src)이 같이 쓰는 플랫폼 판별.
// 숲 아이디는 20자 이하, 치지직 채널 ID는 32자리 16진수, 씨미는 주소에 있는 그대로 @를 붙인 아이디라
// lib/roster.js에 그대로 섞어 적어도 구분된다.

const CHZZK_ID = /^[0-9a-f]{32}$/;
const CIME_ID = /^@[a-z0-9_-]{2,50}$/i;
const SOOP_ID = /^[a-z0-9_]{3,20}$/i;

export const isChzzkId = id => CHZZK_ID.test(id);
export const isCimeId = id => CIME_ID.test(id);
export const isSoopId = id => !isChzzkId(id) && !isCimeId(id);
export const isValidStreamerId = id => CHZZK_ID.test(id) || CIME_ID.test(id) || SOOP_ID.test(id);

// 화면에 보이는 플랫폼 이름과 아이콘
export const PLATFORMS = {
  chzzk: { name: '치지직', label: 'CHZZK', icon: '/chzzk-icon.png' },
  soop: { name: '숲', label: 'SOOP', icon: '/soop-icon.png' },
  cime: { name: '씨미', label: 'CIME', icon: '/cime-icon.png' }
};
export const platformOf = id => PLATFORMS[isChzzkId(id) ? 'chzzk' : isCimeId(id) ? 'cime' : 'soop'];

export const liveUrl = id => {
  if (isChzzkId(id)) return `https://chzzk.naver.com/live/${id}`;
  if (isCimeId(id)) return `https://ci.me/${id}/live`;
  return `https://play.sooplive.co.kr/${id}`;
};

export const channelUrl = id => {
  if (isChzzkId(id)) return `https://chzzk.naver.com/${id}`;
  if (isCimeId(id)) return `https://ci.me/${id}`;
  return `https://www.sooplive.co.kr/station/${id}`;
};
