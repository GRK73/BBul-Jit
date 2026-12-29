// /api/status — 라이브 여부만 빠르게 확인한다. 30초 캐시.
// 프로필/다시보기처럼 잘 안 바뀌는 값은 /api/profiles가 따로 담당한다.
// 이렇게 나눠야 이 함수가 Hobby 플랜의 10초 타임아웃 안에서 안정적으로 끝난다.

import { parseCimePage } from '../lib/cime.js';
import { channelUrl, isChzzkId, isCimeId, isSoopId } from '../lib/platform.js';
import { rosterOf } from '../lib/roster.js';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const SOOP_HEADERS = {
  Origin: 'https://www.sooplive.co.kr',
  Referer: 'https://www.sooplive.co.kr/',
  'User-Agent': USER_AGENT
};

const CHZZK_HEADERS = { 'User-Agent': USER_AGENT };
const CHZZK_API = 'https://api.chzzk.naver.com';

async function fetchWithTimeout(url, options = {}, ms = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// 치지직 방송 시작 시각은 "2026-10-03 21:28:27" 형식의 한국 시간이다.
const secondsSince = openDate => {
  const started = Date.parse(`${String(openDate).replace(' ', 'T')}+09:00`);
  return Number.isNaN(started) ? 0 : Math.max(0, Math.floor((Date.now() - started) / 1000));
};

// 치지직은 상태 응답에 동접 수가 같이 오고, 썸네일·시작 시각만 라이브일 때 한 번 더 받는다.
async function checkChzzk(channelId, base) {
  const res = await fetchWithTimeout(
    `${CHZZK_API}/polling/v2/channels/${channelId}/live-status`,
    { headers: CHZZK_HEADERS },
    4000
  );
  if (!res.ok) return base;
  const live = (await res.json())?.content;
  if (live?.status !== 'OPEN') return base;

  let detail = null;
  try {
    const detailRes = await fetchWithTimeout(
      `${CHZZK_API}/service/v3/channels/${channelId}/live-detail`,
      { headers: CHZZK_HEADERS },
      4000
    );
    if (detailRes.ok) detail = (await detailRes.json())?.content;
  } catch {
    /* 썸네일이 없어도 라이브 표시는 된다 */
  }

  return {
    ...base,
    isLive: true,
    nick: detail?.channel?.channelName,
    title: live.liveTitle,
    duration: detail?.openDate ? secondsSince(detail.openDate) : 0,
    viewer: live.concurrentUserCount ?? 'LIVE',
    // 연령 제한 방송은 liveImageUrl이 비어 있다
    thumb: detail?.liveImageUrl ? detail.liveImageUrl.replace('{type}', '480') : ''
  };
}

// 씨미는 채널 페이지 하나에 제목·동접·썸네일·시작 시각이 다 들어 있다.
async function checkCime(id, base) {
  const res = await fetchWithTimeout(channelUrl(id), { headers: { 'User-Agent': USER_AGENT } }, 6000);
  if (!res.ok) return base;
  const { channel, live } = parseCimePage(await res.text());
  if (!live) return base;

  const started = Date.parse(live.openedAt);
  return {
    ...base,
    isLive: true,
    nick: channel.name,
    title: live.title,
    duration: Number.isNaN(started) ? 0 : Math.max(0, Math.floor((Date.now() - started) / 1000)),
    viewer: live.curViewerCnt ?? 'LIVE',
    thumb: live.imageUrl || ''
  };
}

async function checkOne(bjid, members) {
  const base = {
    id: bjid,
    categoryKey: members[bjid].groupKey,
    isLive: false,
    title: '',
    viewer: 'OFFLINE',
    duration: 0,
    broadNo: null
  };

  try {
    if (isChzzkId(bjid)) return await checkChzzk(bjid, base);
    if (isCimeId(bjid)) return await checkCime(bjid, base);

    const res = await fetchWithTimeout(
      `https://live.sooplive.co.kr/afreeca/player_live_api.php?bjid=${bjid}`,
      {
        method: 'POST',
        headers: { ...SOOP_HEADERS, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ bid: bjid, type: 'live', player_type: 'html5' })
      },
      4000
    );
    if (!res.ok) return base;

    const data = await res.json();
    const ch = data?.CHANNEL;
    if (ch?.RESULT !== 1) return base;

    return {
      ...base,
      isLive: true,
      nick: ch.BJNICK,
      title: ch.TITLE,
      duration: ch.BTIME || 0,
      broadNo: ch.BNO,
      viewer: 'LIVE',
      thumb: `https://liveimg.sooplive.co.kr/m/${ch.BNO}`
    };
  } catch {
    return base;
  }
}

// 숲 동접 수는 라이브 중인 사람만 조회한다. 보통 0~3명이라 호출 부담이 거의 없다.
// 치지직·씨미는 상태 응답에 이미 들어 있으므로 제외한다.
async function fillViewerCounts(list) {
  await Promise.all(
    list
      .filter((s) => s.isLive && isSoopId(s.id))
      .map(async (s) => {
        try {
          const res = await fetchWithTimeout(
            `https://chapi.sooplive.co.kr/api/${s.id}/station`,
            { headers: SOOP_HEADERS },
            4000
          );
          if (!res.ok) return;
          const data = await res.json();
          // 숲이 visitor_cnt를 current_sum_viewer로 바꿨다. 예전 이름도 혹시 몰라 남겨 둔다.
          const count = data?.broad?.current_sum_viewer ?? data?.broad?.visitor_cnt;
          if (count != null) s.viewer = count;
        } catch {
          /* 동접 수는 없어도 화면이 뜨므로 조용히 넘어간다 */
        }
      })
  );
}

// ?roster=interns 이면 인턴 지망생 목록만 확인한다 (lib/roster.js의 ROSTERS)
export default async function handler(req, res) {
  try {
    const members = rosterOf(req.query?.roster);
    const list = await Promise.all(Object.keys(members).map(id => checkOne(id, members)));
    await fillViewerCounts(list);

    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
    res.status(200).json({ updatedAt: Date.now(), streamers: list });
  } catch {
    res.setHeader('Cache-Control', 'no-store');
    res.status(500).json({ error: 'failed to collect status' });
  }
}
