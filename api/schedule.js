// /api/schedule?week=YYYY-MM-DD — 한 주(월요일 0시 ~ 다음 월요일 0시, 한국 시간) 동안의 방송 기록.
// 다시보기 목록에서 계산한다. 숲·치지직 모두 다시보기에 적힌 시각은 "방송이 끝난 시각"이고,
// 시작 시각은 거기서 다시보기 길이를 빼서 얻는다.
//   숲:   reg_date(KST) = 방송 종료, ucc.total_file_duration(ms)
//   치지직: publishDate(KST) = 방송 종료, duration(초)  (영상 상세의 liveOpenDate와 비교해 확인함)
// 다시보기를 안 남기거나 지운 방송은 당연히 빠진다. 지금 진행 중인 방송은 화면이 /api/status로 채운다.

import { isChzzkId } from '../lib/platform.js';
import { ALL_STREAMER_IDS } from '../lib/roster.js';
import { KST, WEEK, MAX_WEEKS_BACK, weekStartOf, formatWeek } from '../lib/week.js';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const SOOP_HEADERS = {
  Origin: 'https://www.sooplive.co.kr',
  Referer: 'https://www.sooplive.co.kr/',
  'User-Agent': USER_AGENT
};

const CHZZK_HEADERS = { 'User-Agent': USER_AGENT };
const CHZZK_API = 'https://api.chzzk.naver.com';

const MAX_PAGES = 6;

// "2026-12-13 21:11:40"(한국 시간) → epoch ms
const parseKst = text => {
  const ms = Date.parse(`${String(text).replace(' ', 'T')}+09:00`);
  return Number.isNaN(ms) ? null : ms;
};

// ?week=를 해석한다. 월요일이 아니거나 미래·너무 먼 과거면 null.
// 보는 사람 시계가 조금 빨라 월요일 0시 직전에 다음 주를 부를 수 있어서 한 주 앞까지는 받는다.
const parseWeek = (param, thisWeek) => {
  if (!param) return thisWeek;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(param)) return null;
  const start = Date.parse(`${param}T00:00:00+09:00`);
  if (Number.isNaN(start) || formatWeek(start) !== param) return null;
  if (new Date(start + KST).getUTCDay() !== 1) return null;
  if (start > thisWeek + WEEK || start < thisWeek - MAX_WEEKS_BACK * WEEK) return null;
  return start;
};

async function getJson(url, headers, ms = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// 최신순 목록을 한 쪽씩 넘기면서 주 시작보다 먼저 끝난 방송이 나오면 멈춘다.
async function collect(fetchPage, toSession, weekStart, weekEnd) {
  const sessions = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const { items, hasMore } = await fetchPage(page);
    let reachedOlder = false;
    for (const item of items) {
      const session = toSession(item);
      if (!session) continue;
      if (session.end < weekStart) {
        reachedOlder = true;
        continue;
      }
      if (session.start < weekEnd) sessions.push(session);
    }
    if (reachedOlder || !hasMore || items.length === 0) break;
  }
  return sessions.sort((a, b) => a.start - b.start);
}

const soopSessions = (bjid, weekStart, weekEnd) =>
  collect(
    async page => {
      const data = await getJson(
        `https://chapi.sooplive.co.kr/api/${bjid}/vods/review?page=${page + 1}&orderby=reg_date`,
        SOOP_HEADERS
      );
      const lastPage = Number(data?.meta?.last_page) || 1;
      return { items: data?.data || [], hasMore: page + 1 < lastPage };
    },
    vod => {
      const end = parseKst(vod.reg_date);
      const length = Number(vod.ucc?.total_file_duration) || 0;
      if (!end || !vod.title_no) return null;
      return {
        start: end - length,
        end,
        title: vod.title_name || '',
        url: `https://vod.sooplive.co.kr/player/${vod.title_no}`
      };
    },
    weekStart,
    weekEnd
  );

const chzzkSessions = (channelId, weekStart, weekEnd) =>
  collect(
    async page => {
      const data = await getJson(
        `${CHZZK_API}/service/v1/channels/${channelId}/videos?sortType=LATEST&pagingType=PAGE&page=${page}&size=30&videoType=REPLAY`,
        CHZZK_HEADERS
      );
      const content = data?.content || {};
      return { items: content.data || [], hasMore: page + 1 < (Number(content.totalPages) || 1) };
    },
    video => {
      const end = Number(video.publishDateAt) || parseKst(video.publishDate);
      const length = (Number(video.duration) || 0) * 1000;
      if (!end || !video.videoNo) return null;
      return {
        start: end - length,
        end,
        title: video.videoTitle || '',
        url: `https://chzzk.naver.com/video/${video.videoNo}`
      };
    },
    weekStart,
    weekEnd
  );

export default async function handler(req, res) {
  const thisWeek = weekStartOf(Date.now());
  const weekStart = parseWeek(req.query?.week, thisWeek);
  if (weekStart === null) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(400).json({ error: 'invalid week' });
  }
  const weekEnd = weekStart + WEEK;

  const results = await Promise.all(
    ALL_STREAMER_IDS.map(async id => {
      try {
        const load = isChzzkId(id) ? chzzkSessions : soopSessions;
        return [id, await load(id, weekStart, weekEnd)];
      } catch {
        return [id, null]; // 불러오기 실패. 화면에서 "방송 없음"과 구분한다.
      }
    })
  );

  const members = Object.fromEntries(results);
  const failed = results.filter(([, sessions]) => sessions === null).map(([id]) => id);

  // 지난 주는 거의 안 바뀌니 오래 캐시하고, 이번 주는 다시보기가 올라오는 대로 보이게 10분만.
  // 일부가 실패한 응답은 짧게만 캐시해서 다음 요청에서 다시 시도되게 한다.
  const maxAge = failed.length ? 60 : weekStart === thisWeek ? 600 : 86400;
  res.setHeader('Cache-Control', `public, s-maxage=${maxAge}, stale-while-revalidate=3600`);
  res.status(200).json({
    weekStart: formatWeek(weekStart),
    weekStartAt: weekStart,
    currentWeek: formatWeek(thisWeek),
    updatedAt: Date.now(),
    failed,
    members
  });
}
