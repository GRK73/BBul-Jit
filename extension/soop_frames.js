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

  // 멀티뷰 단축키(Alt+1~4, Alt+Q, Alt+C, Alt+L)는 포커스가 이 프레임 안에 있어도 멀티뷰로 넘겨준다.
  // 프레임 안에서 누른 키는 바깥 페이지가 받지 못하기 때문이다. 이 키들만 넘기고, 나머지 키는 숲이 그대로 쓴다.
  const SHORTCUT_CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyQ', 'KeyC', 'KeyL'];
  window.addEventListener(
    'keydown',
    event => {
      if (!event.altKey || event.ctrlKey || event.metaKey || !SHORTCUT_CODES.includes(event.code)) return;
      event.preventDefault();
      event.stopPropagation();
      window.parent.postMessage({ source: 'planb-soop-frame', type: 'shortcut', code: event.code, channelId }, topOrigin);
    },
    true
  );

  // 채팅 프레임: "본인확인이 필요합니다."가 뜨면 멀티뷰에 알린다. 멀티뷰가 쿠키를 다시 복사하고 이 채팅을 새로 띄운다.
  // 숲 채팅은 isBbs 쿠키로 본인확인 여부를 보는데, 프레임이 뜨는 순간 그 값을 못 읽으면 이 안내가 뜬다.
  if (isChat) {
    const needsVerification = () => {
      const area = document.getElementById('chat_write') || document.getElementById('write_area');
      if (!area) return false;
      const input = document.getElementById('write_area');
      const text = `${area.innerText || ''} ${input?.getAttribute('placeholder') || ''}`;
      return text.includes('본인확인이 필요');
    };
    let reported = false;
    const check = () => {
      if (reported || !needsVerification()) return;
      reported = true;
      window.parent.postMessage({ source: 'planb-soop-frame', type: 'chat-needs-reopen', reason: 'verification', channelId }, topOrigin);
    };
    // 채팅이 뜬 뒤 1분 동안만 살핀다(입력칸 안내는 입장 직후에 정해진다)
    const watcher = setInterval(check, 700);
    setTimeout(() => clearInterval(watcher), 60000);
  }

  // 채팅 프레임: 멀티뷰가 단축키로 이 채팅을 고르면 입력칸(#write_area)에 바로 커서를 둔다.
  // 멀티뷰(다른 출처)는 프레임 안의 입력칸을 직접 고를 수 없어서, 메시지를 받아 여기서 포커스한다.
  if (isChat) {
    window.addEventListener('message', event => {
      if (event.source !== window.parent || event.origin !== topOrigin) return;
      if (event.data?.source !== 'planb-mv-page' || event.data.type !== 'focus-chat') return;
      const startedAt = Date.now();
      const focusInput = () => {
        const input = document.getElementById('write_area');
        if (input && input.getClientRects().length > 0) {
          window.focus();
          input.focus();
          // 이미 쓰던 글이 있으면 그 끝에 커서를 둔다
          const range = document.createRange();
          range.selectNodeContents(input);
          range.collapse(false);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        } else if (Date.now() - startedAt < 5000) {
          setTimeout(focusInput, 150);
        }
      };
      focusInput();
    });
  }

  if (!isChat) {
    // 플레이어 프레임: 방송 페이지의 플레이어(#player, 조작 버튼 포함)만 프레임 전체로 보여 주고 나머지(헤더·검색·채팅·방송 정보)는 숨긴다.
    // 채팅은 멀티뷰가 채팅 프레임으로 따로 붙인다.
    // - #player의 부모 #player_area가 z-index:101로 고정돼 있어 #player만 올리면 숲 헤더가 위에 남는다 → 부모도 올린다
    // - 그래도 헤더 검색칸 같은 것이 남아서, 플레이어 밖은 전부 visibility:hidden으로 감춘다(감춘 요소는 클릭도 안 받는다)
    const style = document.createElement('style');
    style.textContent = `
      html, body { overflow: hidden !important; }
      body * { visibility: hidden !important; }
      #player, #player * { visibility: visible !important; }
      #player_area { z-index: 2147483646 !important; }
      #player {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        max-width: none !important;
        max-height: none !important;
        /* 숲이 #player에 min-width:500px를 걸어 둬서, 500px보다 좁은 칸에서는 영상 오른쪽이 잘렸다 */
        min-width: 0 !important;
        min-height: 0 !important;
        margin: 0 !important;
        z-index: 2147483646 !important;
        background: #000 !important;
      }
    `;
    document.documentElement.appendChild(style);

    // 재생 상태를 멀티뷰에 알린다: loading(불러오는 중) → ad(광고 중) → playing(실제 방송 재생).
    // 멀티뷰는 playing이 된 뒤(= 광고나 로딩이 끝난 뒤)에 채팅 프레임을 연다.
    // 판단 기준(2026-11-30 숲 화면에서 확인):
    //   - 광고 중에는 #da_btn_click("광고 페이지 보기")·#da_btn_skip("초 후 광고 SKIP")이 보인다
    //   - 실제 방송은 video#livePlayer이고, 불러오는 동안 #player에 buffering_state가 붙는다
    const post = message => window.parent.postMessage({ source: 'planb-soop-frame', channelId, ...message }, topOrigin);

    // 플레이어의 스크린 모드·전체 화면 모드를 켜고 끄면 숲이 채팅을 그 모드 쪽으로 옮겨서, 멀티뷰의 채팅창(팝업 채팅)이 끊긴다.
    // 모드가 바뀌면 멀티뷰에 알려 그 채널 채팅을 다시 띄우게 한다(숲 코드: body에 screen_mode / fullScreen_mode 클래스를 붙였다 뗀다).
    // 채팅 메시지·후원·이모티콘처럼 채팅 내용이 바뀌는 것은 보지 않는다.
    const MODE_CLASSES = ['screen_mode', 'fullScreen_mode'];
    const currentMode = () => MODE_CLASSES.filter(c => document.body?.classList.contains(c)).join(',');
    let modeWatching = false;
    const watchPlayerMode = () => {
      if (modeWatching || !document.body) return;
      modeWatching = true;
      let lastMode = currentMode();
      let timer = null;
      new MutationObserver(() => {
        const mode = currentMode();
        if (mode === lastMode) return;
        lastMode = mode;
        // 모드가 바뀌는 동안 숲이 채팅을 옮기므로 잠깐 기다렸다가 알린다
        clearTimeout(timer);
        timer = setTimeout(() => post({ type: 'chat-needs-reopen', reason: 'player-mode' }), 800);
      }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    };

    const isShown = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none';
    const adShowing = () => isShown(document.getElementById('da_btn_click')) || isShown(document.getElementById('da_btn_skip'));

    let lastState = '';
    let lastTime = -1;
    let readySent = false;
    const startedAt = Date.now();

    const check = () => {
      const liveViewLoaded = !!window.liveView?._isLoaded;
      const video = document.getElementById('livePlayer');
      const player = document.getElementById('player');
      const advancing = !!video && video.currentTime > lastTime && lastTime >= 0;
      lastTime = video ? video.currentTime : -1;

      let state = 'loading';
      if (adShowing()) state = 'ad';
      else if (
        liveViewLoaded &&
        video && !video.paused && video.videoWidth > 0 && advancing &&
        !player?.classList.contains('buffering_state')
      ) state = 'playing';

      if (state !== lastState) {
        lastState = state;
        post({ type: 'player-state', state });
      }
      // 재생이 시작되면 채팅을 열라고 알린다. 숲 구조가 바뀌어 판단을 못 해도 90초 뒤에는 연다.
      if (!readySent && (state === 'playing' || Date.now() - startedAt > 90000)) {
        readySent = true;
        post({ type: 'player-ready' });
        watchPlayerMode();
      }
      if (!readySent) setTimeout(check, 500);
    };
    check();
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

  // 채팅 연결 상태 감시: 숲 팝업 채팅은 열리면서 플레이어 쪽에 자신을 등록한다(player.popChat).
  // 플레이어가 스크린 모드 등으로 채팅을 다른 곳으로 옮기거나 플레이어가 새로 뜨면 그 등록이 바뀌거나 사라진다.
  // 그러면 이 채팅창은 더 이상 메시지를 받지 못하므로 멀티뷰에 알려 다시 띄우게 한다.
  // 채팅 메시지·후원·이모티콘은 이 등록을 바꾸지 않으므로 감지하지 않는다.
  const readRegistration = () => {
    try {
      return player.closed ? null : player.popChat || null;
    } catch {
      return null;
    }
  };
  let registered = null;
  let candidate = null;
  let candidateSince = 0;
  let reported = false;
  const watchStartedAt = Date.now();
  const watchConnection = () => {
    if (reported) return;
    const current = readRegistration();
    if (!registered) {
      // 등록이 5초 동안 그대로일 때 기준으로 삼는다(채팅이 뜨는 동안 숲이 한 번 다시 등록할 수 있어서).
      // 30초 안에 자리 잡지 않으면 감시하지 않는다.
      if (current && current === candidate) {
        if (Date.now() - candidateSince >= 5000) registered = current;
      } else {
        candidate = current;
        candidateSince = Date.now();
      }
      if (!registered && Date.now() - watchStartedAt > 30000) return;
    } else if (current !== registered) {
      reported = true;
      window.parent.postMessage({ source: 'planb-soop-frame', type: 'chat-needs-reopen', reason: 'chat-detached', channelId }, topOrigin);
      return;
    }
    setTimeout(watchConnection, 1500);
  };
  setTimeout(watchConnection, 1500);
})();
