// 숲 로그인 쿠키(원본, SameSite=Lax)를 멀티뷰 사이트 전용 분할 쿠키(SameSite=None; Secure; Partitioned)로 복사한다.
// 분할 쿠키는 "그 사이트가 최상위로 열렸을 때 안에 뜬 숲 iframe"에만 붙으므로 다른 사이트에는 노출되지 않는다.
// 시험판: 어떤 조합이 실제로 먹히는지 보려고 결과를 자세히 돌려준다. 쿠키 값은 절대 밖으로 내보내지 않는다.
//
// 쿠키는 "요청한 탭의 쿠키 저장소"에서 읽고 쓴다. 시크릿 창은 일반 창과 저장소가 따로라서,
// 저장소를 지정하지 않으면 시크릿 창에서 로그인한 쿠키를 못 찾는다.
//
// 서비스 워커는 30초쯤 쉬면 꺼지므로 상태는 전역 변수가 아니라 chrome.storage.session에 둔다.
// 리스너는 모두 최상위에서 동기적으로 등록한다(꺼졌다 켜질 때 이벤트를 다시 받으려면 필요하다).

importScripts('sites.js');

// 멀티뷰 안의 숲 페이지로 복사할 로그인 쿠키.
// AuthTicket·UserTicket이 로그인 자체이고, sck_session_key·RDB가 없으면 채팅에서 본인확인 등 계정 상태를 못 알아본다
// (본인확인을 한 계정인데도 "본인확인이 필요합니다"가 떴다). CHEESE-EYES도 이 네 개를 복사한다.
// isBbs: 숲 채팅이 본인확인 여부를 이 쿠키로 판단한다(없으면 "본인확인이 필요합니다."). 숲 채팅 코드에서 확인.
const TICKETS = ['AuthTicket', 'UserTicket', 'BbsTicket', 'sck_session_key', 'RDB', 'isBbs'];
// 이것들이 다 있어야 "로그인됨"으로 본다
const LOGIN_TICKETS = ['AuthTicket', 'UserTicket'];
// iframe 바로 아래 문맥에서 어느 값이 맞는지 아직 모르므로 둘 다 써 보고 결과를 기록한다.
// undefined는 hasCrossSiteAncestor를 모르는 구버전 크롬용이다.
const ANCESTOR_BITS = [true, false, undefined];
const TARGETS_KEY = 'syncTargets'; // [{ site, storeId }]
const SOOP_DOMAINS = ['sooplive.com', 'sooplive.co.kr'];
const SOOP_DOMAIN = /(^|\.)sooplive\.(com|co\.kr)$/;

const isSoopCookie = c => SOOP_DOMAIN.test(c.domain.replace(/^\./, ''));
const cookieUrl = c => `https://${c.domain.replace(/^\./, '')}${c.path || '/'}`;
const errorText = error => String(error?.message || error);

const partitionKeyFor = (topLevelSite, hasCrossSiteAncestor) =>
  hasCrossSiteAncestor === undefined ? { topLevelSite } : { topLevelSite, hasCrossSiteAncestor };

const describe = c => ({
  name: c.name,
  domain: c.domain,
  hostOnly: c.hostOnly,
  path: c.path,
  httpOnly: c.httpOnly,
  secure: c.secure,
  sameSite: c.sameSite,
  session: c.session,
  storeId: c.storeId,
  partitionKey: c.partitionKey || null
});

async function storeIdForTab(tabId) {
  const stores = await chrome.cookies.getAllCookieStores();
  return stores.find(s => s.tabIds.includes(tabId))?.id;
}

async function readOriginals(storeId) {
  const found = await Promise.all(TICKETS.map(name => chrome.cookies.getAll({ name, storeId })));
  // partitionKey 없이 getAll하면 원본(비분할) 쿠키만 온다. 숲 도메인 것만 남긴다.
  return found.flat().filter(c => !c.partitionKey && isSoopCookie(c));
}

async function writeCopies(topLevelSite, storeId, originals) {
  const writes = [];
  for (const c of originals) {
    for (const bit of ANCESTOR_BITS) {
      const details = {
        url: cookieUrl(c),
        name: c.name,
        value: c.value,
        path: c.path,
        secure: true,
        httpOnly: c.httpOnly,
        sameSite: 'no_restriction',
        storeId,
        partitionKey: partitionKeyFor(topLevelSite, bit)
      };
      if (!c.hostOnly) details.domain = c.domain;
      // 원본이 세션 쿠키면 만료일을 넣지 않아 사본도 세션 쿠키로 둔다.
      if (!c.session && c.expirationDate) details.expirationDate = c.expirationDate;

      const row = { name: c.name, domain: c.domain, hasCrossSiteAncestor: bit ?? 'unset' };
      try {
        const result = await chrome.cookies.set(details);
        writes.push({ ...row, ok: Boolean(result) });
      } catch (error) {
        writes.push({ ...row, ok: false, error: errorText(error) });
      }
    }
  }
  return writes;
}

async function listCopies(topLevelSite, storeId) {
  const seen = new Set();
  const copies = [];
  for (const bit of ANCESTOR_BITS) {
    let found = [];
    try {
      found = await chrome.cookies.getAll({ storeId, partitionKey: partitionKeyFor(topLevelSite, bit) });
    } catch {
      continue; // 이 크롬이 해당 분할 키 형식을 모르면 건너뛴다
    }
    for (const c of found) {
      if (!TICKETS.includes(c.name)) continue;
      const key = `${c.name}|${c.domain}|${JSON.stringify(c.partitionKey)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      copies.push(describe(c));
    }
  }
  return copies;
}

// ⚠️ chrome.cookies.remove는 절대 쓰지 않는다.
// partitionKey를 줘도 같은 이름의 원본(비분할) 쿠키까지 지워서, 시험 중 숲에서 두 번 로그아웃됐다(크롬 157 실측).
// 대신 같은 분할 키로 "이미 만료된 쿠키"를 덮어써서 사본만 없앤다. set은 지정한 분할 안에서만 동작하는 걸 기록으로 확인했다.
async function expireCopy(c, storeId) {
  const details = {
    url: cookieUrl(c),
    name: c.name,
    value: '',
    path: c.path,
    secure: true,
    httpOnly: c.httpOnly,
    sameSite: 'no_restriction',
    storeId,
    partitionKey: c.partitionKey,
    expirationDate: 1 // 1970년: 쓰는 즉시 만료돼 사라진다
  };
  if (!c.hostOnly) details.domain = c.domain;
  await chrome.cookies.set(details);
}

async function removeCopies(topLevelSite, storeId, name) {
  const copies = (await listCopies(topLevelSite, storeId)).filter(c => !name || c.name === name);
  for (const c of copies) {
    try {
      await expireCopy(c, storeId);
    } catch (error) {
      console.warn('사본 삭제 실패', c.name, errorText(error));
    }
  }
  return copies.length;
}

// 가짜 쿠키로 "사본 삭제가 원본을 건드리지 않는지" 확인한다. 진짜 로그인 쿠키는 건드리지 않는다.
async function selfTest(topLevelSite, storeId) {
  const NAME = 'PlanbMultiviewSelfTest';
  const base = { url: 'https://www.sooplive.com/', name: NAME, path: '/', domain: '.sooplive.com', storeId };
  const findOriginal = async () =>
    (await chrome.cookies.getAll({ name: NAME, storeId })).filter(c => !c.partitionKey).length;
  const findCopies = async () => (await listCopiesNamed(topLevelSite, storeId, NAME)).length;
  const steps = [];
  try {
    // 원본처럼: Secure 없음, SameSite 미지정, 세션 쿠키
    await chrome.cookies.set({ ...base, value: 'original' });
    const [original] = (await chrome.cookies.getAll({ name: NAME, storeId })).filter(c => !c.partitionKey);
    await writeCopies(topLevelSite, storeId, [original]);
    steps.push({ step: '준비', original: await findOriginal(), copies: await findCopies() });

    for (const c of await listCopiesNamed(topLevelSite, storeId, NAME)) await expireCopy(c, storeId);
    steps.push({ step: '만료 덮어쓰기로 사본 삭제', original: await findOriginal(), copies: await findCopies() });
  } finally {
    // 가짜 원본 정리도 remove 대신 만료 덮어쓰기로 한다.
    await chrome.cookies.set({ ...base, value: '', expirationDate: 1 }).catch(() => null);
    steps.push({ step: '정리', original: await findOriginal(), copies: await findCopies() });
  }
  const deleted = steps.find(s => s.step === '만료 덮어쓰기로 사본 삭제');
  return { ok: true, safe: deleted?.original === 1 && deleted?.copies === 0, steps };
}

async function listCopiesNamed(topLevelSite, storeId, name) {
  const found = [];
  for (const bit of ANCESTOR_BITS) {
    try {
      found.push(...(await chrome.cookies.getAll({ name, storeId, partitionKey: partitionKeyFor(topLevelSite, bit) })));
    } catch {
      /* 모르는 분할 키 형식은 건너뛴다 */
    }
  }
  const seen = new Set();
  return found
    .filter(c => c.partitionKey && !seen.has(JSON.stringify(c.partitionKey)) && seen.add(JSON.stringify(c.partitionKey)))
    .map(describe);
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

// 시험판 진단용: 로그인 쿠키를 못 찾았을 때 모든 쿠키 저장소·모든 분할에서 숲 쿠키의 이름·속성만 모아 보여 준다(값은 빼고).
// 정식판에서는 지운다.
async function diagnoseSoopCookies() {
  const stores = await chrome.cookies.getAllCookieStores();
  const rows = [];
  for (const store of stores) {
    for (const domain of SOOP_DOMAINS) {
      for (const query of [{ domain, storeId: store.id }, { domain, storeId: store.id, partitionKey: {} }]) {
        try {
          rows.push(...(await chrome.cookies.getAll(query)));
        } catch {
          /* partitionKey: {}를 모르는 크롬이면 건너뛴다 */
        }
      }
    }
  }
  const seen = new Set();
  return {
    stores: stores.map(s => ({ id: s.id, tabs: s.tabIds.length })),
    cookies: rows
      .filter(c => {
        const key = `${c.storeId}|${c.name}|${c.domain}|${JSON.stringify(c.partitionKey)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map(describe)
      .sort((a, b) => a.storeId.localeCompare(b.storeId) || a.domain.localeCompare(b.domain) || a.name.localeCompare(b.name))
  };
}

async function sync(topLevelSite, storeId, tab) {
  const originals = await readOriginals(storeId);
  // 같은 분할 키로 다시 쓰면 기존 사본이 덮어써지므로 먼저 지우지 않는다(지우는 단계를 줄여 원본을 건드릴 여지를 없앤다).
  const writes = originals.length ? await writeCopies(topLevelSite, storeId, originals) : [];
  await rememberTarget(topLevelSite, storeId);
  const diagnosis = await diagnoseSoopCookies();
  return {
    ok: true,
    topLevelSite,
    storeId,
    incognito: Boolean(tab?.incognito),
    browser: navigator.userAgent,
    loggedIn: LOGIN_TICKETS.every(name => originals.some(c => c.name === name)),
    originals: originals.map(describe),
    writes,
    copies: await listCopies(topLevelSite, storeId),
    stores: diagnosis.stores,
    soopCookies: diagnosis.cookies,
    events: await readTicketEvents()
  };
}

async function handleMessage(message, sender) {
  // 콘텐츠 스크립트(bridge.js)가 허용된 최상위 페이지에서 보낸 요청만 받는다.
  const origin = sender.origin || (sender.url ? new URL(sender.url).origin : '');
  if (!origin || !isAllowedOrigin(origin) || sender.frameId !== 0 || !sender.tab) {
    return { ok: false, error: `허용되지 않은 출처: ${origin}` };
  }

  // 분할 키는 "사이트"(스킴+호스트) 단위라 포트를 뺀다. vercel.app은 공개 접미사라 호스트 전체가 한 사이트다.
  const { protocol, hostname } = new URL(origin);
  const topLevelSite = `${protocol}//${hostname}`;
  const storeId = await storeIdForTab(sender.tab.id);
  if (!storeId) return { ok: false, error: '이 탭의 쿠키 저장소를 찾지 못했어요' };

  if (message?.type === 'sync') return sync(topLevelSite, storeId, sender.tab);
  if (message?.type === 'clear') return { ok: true, removed: await removeCopies(topLevelSite, storeId) };
  if (message?.type === 'selftest') return selfTest(topLevelSite, storeId);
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

// 시험판 진단용: 로그인 쿠키가 언제, 왜 바뀌었는지 최근 40건을 기록한다(값은 기록하지 않는다).
// 원본이 사라진 시점과 원인(cause)을 보면 확장이 지운 건지, 숲 서버가 지운 건지 가릴 수 있다.
// 세 쿠키가 동시에 바뀌면 "읽고-붙이고-쓰기"가 서로 덮어써서 기록이 빠지므로, 이벤트마다 따로 키를 만든다.
const EVENT_PREFIX = 'ticketEvent:';
async function logTicketEvent(entry) {
  const key = `${EVENT_PREFIX}${Date.now()}:${crypto.randomUUID()}`;
  await chrome.storage.session.set({ [key]: { ...entry, at: Date.now() } });
}

async function readTicketEvents() {
  const all = await chrome.storage.session.get(null);
  const entries = Object.entries(all).filter(([key]) => key.startsWith(EVENT_PREFIX));
  entries.sort((a, b) => a[1].at - b[1].at);
  // 오래된 기록은 정리해서 최근 40건만 남긴다.
  const stale = entries.slice(0, -40).map(([key]) => key);
  if (stale.length) await chrome.storage.session.remove(stale);
  return entries.slice(-40).map(([, value]) => value);
}

chrome.cookies.onChanged.addListener(({ cookie, removed, cause }) => {
  if (!TICKETS.includes(cookie.name) || !isSoopCookie(cookie)) return;
  logTicketEvent({
    time: new Date().toISOString().slice(11, 23),
    name: cookie.name,
    change: removed ? 'removed' : 'set',
    cause,
    copy: cookie.partitionKey ? '사본' : '원본',
    sameSite: cookie.sameSite,
    secure: cookie.secure
  }).catch(error => console.warn('기록 실패', errorText(error)));
});

// 숲에서 다시 로그인하거나 로그아웃하면 같은 저장소의 사본도 따라간다.
// 타이머로 모으지 않고 쿠키 하나씩 처리한다(서비스 워커가 꺼지면 타이머도 사라진다).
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

// 툴바의 확장 아이콘을 누르면 PLAN.B 페이지를 새 탭으로 연다(manifest의 homepage_url과 같은 주소).
chrome.action.onClicked.addListener(async () => {
  try {
    await chrome.tabs.create({ url: chrome.runtime.getManifest().homepage_url });
  } catch (error) {
    console.error('페이지 열기 실패', errorText(error));
  }
});
