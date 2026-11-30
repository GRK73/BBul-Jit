// 숲(play.sooplive.com) 프레임 안에서 페이지와 같은 세계(MAIN)로 실행된다. PLAN.B 멀티뷰 안에 들어간 프레임에서만 동작한다.
//
// 숲 채팅 전용 페이지(?vtype=chat)는 원래 플레이어 창이 window.open으로 띄우는 팝업이라,
// 자기를 연 창(window.opener)의 liveView에서 채팅 정보를 받아 온다. iframe으로 넣으면 opener가 없어 채팅이 비어 있다.
// 그래서 멀티뷰 안에서는 같은 채널의 플레이어 프레임을 opener로 보이게 해 준다.
//
// - 플레이어 프레임: liveView가 준비되면 멀티뷰 페이지에 알린다(페이지는 그 뒤에 채팅 프레임을 만든다).
// - 채팅 프레임: 멀티뷰 페이지에 있는 같은 채널의 플레이어 프레임(이름 planb-soop-<아이디>)을 opener로 쓴다.
// 쿠키나 채팅 내용을 읽거나 밖으로 보내지 않는다.
(() => {
  // 멀티뷰 페이지 바로 아래의 iframe일 때만 동작한다(숲 사이트를 그냥 볼 때는 아무것도 안 한다).
  if (window.top === window || window.parent !== window.top) return;
  const ALLOWED_TOP = [
    /^https:\/\/planb-livecheck\.vercel\.app$/,
    /^https:\/\/b-bul-jit-git-claude-keen-gauss-8bjip4-grks-projects-0da57458\.vercel\.app$/,
    /^http:\/\/localhost(:\d+)?$/
  ];
  const topOrigin = location.ancestorOrigins?.[0];
  if (!topOrigin || !ALLOWED_TOP.some(re => re.test(topOrigin))) return;

  const channelId = location.pathname.split('/').filter(Boolean)[0];
  if (!channelId) return;
  const isChat = new URLSearchParams(location.search).get('vtype') === 'chat';

  if (!isChat) {
    // 플레이어 프레임: 방송 페이지의 플레이어(#player, 조작 버튼 포함)를 프레임 전체로 키우고 페이지 스크롤을 막는다.
    // 나머지(헤더·채팅·방송 정보)는 그 아래에 가려진다. 채팅은 멀티뷰가 채팅 프레임으로 따로 붙인다.
    const style = document.createElement('style');
    style.textContent = `
      html, body { overflow: hidden !important; }
      #player {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        max-width: none !important;
        max-height: none !important;
        margin: 0 !important;
        z-index: 2147483646 !important;
        background: #000 !important;
      }
    `;
    document.documentElement.appendChild(style);

    // 준비되면 한 번 알린다. 숲이 구조를 바꿔 liveView를 못 찾아도 15초 뒤에는 알린다.
    let sent = false;
    const notify = () => {
      if (sent) return;
      sent = true;
      window.parent.postMessage({ source: 'planb-soop-frame', type: 'player-ready', channelId }, topOrigin);
    };
    const startedAt = Date.now();
    const waitForPlayer = () => {
      const loaded = window.liveView?._isLoaded;
      if (loaded && typeof loaded.then === 'function') {
        loaded.then(notify, notify);
      } else if (Date.now() - startedAt > 15000) {
        notify();
      } else {
        setTimeout(waitForPlayer, 100);
      }
    };
    waitForPlayer();
    return;
  }

  // 채팅 프레임: 페이지 스크립트가 opener를 읽기 전에 잡아 둔다(이 스크립트는 document_start에 돈다).
  if (window.opener) return;
  let player = null;
  try {
    player = window.parent[`planb-soop-${channelId}`];
  } catch {
    player = null;
  }
  if (!player) {
    console.warn('[PLAN.B] 같은 채널의 플레이어 프레임을 찾지 못해 채팅을 연결하지 못했어요:', channelId);
    return;
  }
  Object.defineProperty(window, 'opener', { get: () => player, configurable: true });
})();
