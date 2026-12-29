// 씨미(ci.me) 채널 정보. /api/status와 /api/profiles가 같이 쓴다.
// 씨미는 robots.txt에서 /api/를 막아 두어서, 허용된 채널 페이지(ci.me/@아이디)에 들어 있는 JSON을 읽는다.

const PAGE_DATA = /<script type="application\/json">([\s\S]*?)<\/script>/;

// 채널 페이지 HTML → { channel, live, videos }. 방송 중이 아니면 live는 null. 못 읽으면 오류를 던진다.
export function parseCimePage(html) {
  const json = html.match(PAGE_DATA)?.[1];
  if (!json) throw new Error('cime: page data not found');
  const body = JSON.parse(json).args?.[0]?.bodyData;
  if (!body?.channel) throw new Error('cime: channel not found');
  return {
    channel: body.channel,
    live: body.channel.isLive ? body.homeData?.live || null : null,
    videos: body.homeData?.videos || []
  };
}
