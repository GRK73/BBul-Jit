// 주간 일정표의 "한 주" = 한국 시간 월요일 0시 ~ 다음 월요일 0시.
// 서버(UTC)와 보는 사람의 시간대가 달라도 같은 주로 계산되도록 전부 한국 시간 기준으로 한다.

export const HOUR = 3600 * 1000;
export const DAY = 24 * HOUR;
export const WEEK = 7 * DAY;
export const KST = 9 * HOUR;

// 다시보기 목록을 거슬러 올라가 볼 수 있는 최대 주 수
export const MAX_WEEKS_BACK = 12;

// 한국 시간으로 본 날짜·시각 (getUTC*로 읽는다)
export const kstDate = ms => new Date(ms + KST);

// ms가 속한 주의 월요일 0시
export const weekStartOf = ms => {
  const kst = kstDate(ms);
  const daysSinceMonday = (kst.getUTCDay() + 6) % 7;
  return Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() - daysSinceMonday) - KST;
};

// 월요일 0시 → "2026-12-14"
export const formatWeek = weekStart => kstDate(weekStart).toISOString().slice(0, 10);
