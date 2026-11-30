// PLAN.B 멀티뷰 로그인 도우미 — 백그라운드(서비스 워커)
//
// 숲 로그인 쿠키(원본, SameSite=Lax)를 PLAN.B 멀티뷰 사이트 전용 분할 쿠키(SameSite=None; Secure; Partitioned)로 복사한다.
// 분할 쿠키는 "멀티뷰 사이트가 최상위로 열렸을 때 그 안에 뜬 숲 iframe"에만 붙으므로 다른 사이트에는 노출되지 않는다.
// 쿠키 값은 이 브라우저 안에서만 복사하며, 어디로도 보내지 않는다.
//
// - 쿠키는 요청한 탭의 쿠키 저장소에서 읽고 쓴다(시크릿 창은 저장소가 따로다).
// - 서비스 워커는 쉬면 꺼지므로 상태는 chrome.storage.session에 둔다.
// - 리스너는 모두 최상위에서 동기적으로 등록한다.

importScripts('sites.js');

// 복사할 숲 쿠키
// - AuthTicket·UserTicket·BbsTicket: 로그인
// - sck_session_key·RDB: 계정 상태
// - isBbs: 본인확인 여부(없으면 채팅에 "본인확인이 필요합니다."가 뜬다)
const TICKETS = ['AuthTicket', 'UserTicket', 'BbsTicket', 'sck_session_key', 'RDB', 'isBbs'];
const LOGIN_TICKETS = ['AuthTicket', 'UserTicket'];
const TARGETS_KEY = 'syncTargets'; // [{ site, storeId }] — 사본을 만들어 준 멀티뷰 사이트
const SOOP_DOMAIN = /(^|\.)sooplive\.(com|co\.kr)$/;

const isSoopCookie = c => SOOP_DOMAIN.test(c.domain.replace(/^\./, ''));
const cookieUrl = c => `https://${c.domain.replace(/^\./, '')}${c.path || '/'}`;
const errorText = error => String(error?.message || error);

// iframe 안에서 쓰이는 분할 쿠키는 hasCrossSiteAncestor가 true여야 한다(false는 크롬이 거부한다).
// 이 필드를 모르는 크롬에서는 필드 없이 쓴다.
const partitionKeys = topLevelSite => [{ topLevelSite, hasCrossSiteAncestor: true }, { topLevelSite }];

async function storeIdForTab(tabId) {
  const stores = await chrome.cookies.getAllCookieStores();
  return stores.find(s => s.tabIds.includes(tabId))?.id;
}

async function readOriginals(storeId) {
  const found = await Promise.all(TICKETS.map(name => chrome.cookies.getAll({ name, storeId })));
  // partitionKey 없이 getAll하면 원본(비분할) 쿠키만 온다. 숲 도메인 것만 남긴다.
  return found.flat().filter(c => !c.partitionKey && isSoopCookie(c));
}

async function setPartitioned(topLevelSite, storeId, cookie, overrides = {}) {
  for (const partitionKey of partitionKeys(topLevelSite)) {
    const details = {
      url: cookieUrl(cookie),
      name: cookie.name,
      value: cookie.value,
      path: cookie.path,
      secure: true,
      httpOnly: cookie.httpOnly,
      sameSite: 'no_restriction',
      storeId,
      partitionKey,
      ...overrides
    };
    if (!cookie.hostOnly) details.domain = cookie.domain;
    // 원본이 세션 쿠키면 만료일을 넣지 않아 사본도 세션 쿠키로 둔다.
    if (!('expirationDate' in overrides) && !cookie.session && cookie.expirationDate) details.expirationDate = cookie.expirationDate;
    try {
      await chrome.cookies.set(details);
      return true;
    } catch {
      // 다음 형식의 분할 키로 다시 시도한다
    }
  }
  return false;
}

async function writeCopies(topLevelSite, storeId, originals) {
  let copied = 0;
  for (const cookie of originals) {
    if (await setPartitioned(topLevelSite, storeId, cookie)) copied += 1;
  }
  return copied;
}

async function listCopies(topLevelSite, storeId, name) {
  const copies = [];
  for (const partitionKey of partitionKeys(topLevelSite)) {
    try {
      const found = await chrome.cookies.getAll({ storeId, partitionKey, ...(name ? { name } : {}) });
      copies.push(...found.filter(c => TICKETS.includes(c.name) && c.partitionKey));
    } catch {
      // 이 크롬이 모르는 분할 키 형식은 건너뛴다
    }
  }
  return copies;
}

// ⚠️ chrome.cookies.remove는 쓰지 않는다. partitionKey를 줘도 같은 이름의 원본 쿠키까지 지워 숲에서 로그아웃된다(크롬 157).
// 대신 같은 분할 키로 이미 만료된 쿠키를 덮어써서 사본만 없앤다.
async function removeCopies(topLevelSite, storeId, name) {
  for (const copy of await listCopies(topLevelSite, storeId, name)) {
    const details = {
      url: cookieUrl(copy),
      name: copy.name,
      value: '',
      path: copy.path,
      secure: true,
      httpOnly: copy.httpOnly,
      sameSite: 'no_restriction',
      storeId,
      partitionKey: copy.partitionKey,
      expirationDate: 1 // 1970년: 쓰는 즉시 만료돼 사라진다
    };
    if (!copy.hostOnly) details.domain = copy.domain;
    try {
      await chrome.cookies.set(details);
    } catch (error) {
      console.warn('사본 삭제 실패', copy.name, errorText(error));
    }
  }
}

async function knownTargets() {
  const { [TARGETS_KEY]: targets = [] } = await chrome.storage.session.get(TARGETS_KEY);
  return targets;
}

async function rememberTarget(site, storeId) {
  const targets = await knownTargets();
  if (!targets.some(t => t.site === site && t.storeId === storeId)) {
    await chrome.storage.session.set({ [TARGETS_KEY]: [...targets, { site, storeId }] });
  }
}

async function sync(topLevelSite, storeId) {
  const originals = await readOriginals(storeId);
  // 같은 분할 키로 다시 쓰면 기존 사본이 덮어써지므로 먼저 지우지 않는다.
  const copied = originals.length ? await writeCopies(topLevelSite, storeId, originals) : 0;
  await rememberTarget(topLevelSite, storeId);
  return {
    ok: true,
    loggedIn: LOGIN_TICKETS.every(name => originals.some(c => c.name === name)),
    copied
  };
}

async function handleMessage(message, sender) {
  // 콘텐츠 스크립트(bridge.js)가 허용된 멀티뷰 사이트의 최상위 페이지에서 보낸 요청만 받는다.
  const origin = sender.origin || (sender.url ? new URL(sender.url).origin : '');
  if (!origin || !isAllowedOrigin(origin) || sender.frameId !== 0 || !sender.tab) {
    return { ok: false, error: 'not allowed' };
  }
  const { protocol, hostname } = new URL(origin);
  const topLevelSite = `${protocol}//${hostname}`;
  const storeId = await storeIdForTab(sender.tab.id);
  if (!storeId) return { ok: false, error: 'no cookie store' };

  if (message?.type === 'sync') return sync(topLevelSite, storeId);
  return { ok: false, error: 'unknown message' };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      sendResponse(await handleMessage(message, sender));
    } catch (error) {
      sendResponse({ ok: false, error: errorText(error) });
    }
  })();
  return true; // 비동기 응답을 기다리도록 채널을 열어 둔다
});

// 숲에서 다시 로그인하거나 로그아웃하면 멀티뷰용 사본도 따라간다.
chrome.cookies.onChanged.addListener(({ cookie, removed, cause }) => {
  if (!TICKETS.includes(cookie.name) || cookie.partitionKey || !isSoopCookie(cookie)) return;
  // 값이 바뀔 때는 'overwrite' 삭제 이벤트 뒤에 새 쿠키 추가 이벤트가 온다. 추가 쪽에서 덮어쓰면 된다.
  if (removed && cause === 'overwrite') return;

  (async () => {
    try {
      for (const { site, storeId } of await knownTargets()) {
        if (storeId !== cookie.storeId) continue;
        if (removed) await removeCopies(site, storeId, cookie.name);
        else await writeCopies(site, storeId, [cookie]);
      }
    } catch (error) {
      console.error('사본 동기화 실패', errorText(error));
    }
  })();
});

// 툴바의 확장 아이콘을 누르면 PLAN.B 멀티뷰 페이지(manifest의 homepage_url)를 새 탭으로 연다.
chrome.action.onClicked.addListener(async () => {
  try {
    await chrome.tabs.create({ url: chrome.runtime.getManifest().homepage_url });
  } catch (error) {
    console.error('페이지 열기 실패', errorText(error));
  }
});
