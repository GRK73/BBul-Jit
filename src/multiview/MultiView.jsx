import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { MEMBERS } from '../../lib/roster';
import { isChzzkId, liveUrl } from '../../lib/platform';
import { createExtensionBridge, loginStateFromReport } from './extension';

const MAX_SLOTS = 4;
const AREAS = ['a', 'b', 'c', 'd'];
const SOOP_ID = /^[a-z0-9_]{3,20}$/i;
const PREF_KEY = 'planb:multiview';
// 숲 플레이어가 PC의 SOOP Streamer(고화질 스트리머)에 붙을 수 있게 로컬 네트워크 권한을 넘긴다.
const IFRAME_ALLOW = 'autoplay; fullscreen; encrypted-media; picture-in-picture; loopback-network; local-network';

const LAYOUTS = [
  { key: 'grid', label: '분할' },
  { key: 'focus', label: '큰 화면 + 아래' },
  { key: 'side', label: '메인 + 서브' }, // 왼쪽 큰 화면 + 오른쪽 작은 화면들
  { key: 'side-rev', label: '서브 + 메인' } // 왼쪽 작은 화면들 + 오른쪽 큰 화면
];

// 단축키. 영상·채팅 iframe 안에 포커스가 있을 때는 확장(soop_frames.js)이 같은 키를 멀티뷰로 넘겨준다.
const SHORTCUTS = [
  { keys: 'Alt + 1~4', text: '그 칸 방송의 채팅 보기' },
  { keys: 'Alt + Q', text: '다음 채팅으로' },
  { keys: 'Alt + C', text: '채팅 켜기 / 끄기' },
  { keys: 'Alt + L', text: '메뉴·라이브 목록 열기 / 닫기' }
];
const SHORTCUT_CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyQ', 'KeyC', 'KeyL'];

const SOOP_ORIGIN = 'https://play.sooplive.com';
// 영상은 숲 방송 페이지를 띄우고, 로그인 도우미 확장(soop_frames.js)이 그 안의 플레이어만 프레임 전체로 보이게 한다.
// 임베드 플레이어(/embed)는 채팅 팝업에 메시지를 넘겨주지 않아서, 채팅을 붙이려면 방송 페이지여야 한다.
// 확장이 없으면 방송 페이지가 그대로 작게 보이므로 임베드 플레이어로 대신한다(이때 채팅은 안 된다).
const pageUrl = id => `${SOOP_ORIGIN}/${encodeURIComponent(id)}`;
const embedUrl = id => `${SOOP_ORIGIN}/${encodeURIComponent(id)}/embed`;
// 숲 채팅 전용 주소. 원래 플레이어 창이 띄우는 팝업이라 window.opener(플레이어)의 liveView에서 채팅을 받는다.
// iframe에는 opener가 없으므로, 로그인 도우미 확장(soop_frames.js)이 같은 채널의 플레이어 프레임을 opener로 이어 준다.
const chatUrl = (id, broadNo) =>
  broadNo ? `${SOOP_ORIGIN}/${encodeURIComponent(id)}/${encodeURIComponent(broadNo)}?vtype=chat` : null;
// 채팅 프레임이 플레이어 프레임을 이 이름으로 찾는다(extension/soop_frames.js와 맞춰야 한다).
const playerFrameName = id => `planb-soop-${id}`;
// 크롬 웹 스토어의 로그인 도우미 확장 페이지
const EXTENSION_STORE_URL =
  'https://chromewebstore.google.com/detail/planb-%EB%A9%80%ED%8B%B0%EB%B7%B0-%EB%A1%9C%EA%B7%B8%EC%9D%B8-%EB%8F%84%EC%9A%B0%EB%AF%B8/kcehpgeaakfkpbkjekmgfajacjmphgma';
const nameOf = (id, stream) => MEMBERS[id]?.name || stream?.nick || id;
const canEmbed = id => SOOP_ID.test(id) && !isChzzkId(id);

// 화면 변화(칸 추가·삭제·이동, 배치 변경, 채팅 켜고 끄기)를 View Transition으로 부드럽게 보여 준다.
// 칸 요소의 순서는 useLayoutEffect가 맞추므로, 그것까지 끝난 뒤의 화면을 찍도록 flushSync로 바로 그린다.
function withTransition(update) {
  if (typeof document.startViewTransition !== 'function') {
    update();
    return;
  }
  document.startViewTransition(() => flushSync(update));
}

function readPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
  } catch {
    return {};
  }
}

function readInitialState() {
  const params = new URLSearchParams(location.search);
  const prefs = readPrefs();
  const ids = [...new Set((params.get('ids') || '').split(',').map(s => s.trim()).filter(canEmbed))].slice(0, MAX_SLOTS);
  const layout = [params.get('layout'), prefs.layout].find(v => LAYOUTS.some(l => l.key === v)) || 'grid';
  // 예전 주소의 chat=each(영상마다)는 오른쪽 채팅으로 바꿔 연다
  const chat = [params.get('chat'), prefs.chat].find(v => ['single', 'off', 'each'].includes(v)) || 'single';
  return { ids, layout, chatOn: chat !== 'off', chatId: params.get('chatId') || '' };
}

// 지금 방송 상태. 메인 페이지와 같은 /api/status를 1분마다(탭이 보일 때만) 받는다.
function useLiveStreams() {
  const [state, setState] = useState({ streams: [], loaded: false, updatedAt: 0 });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch('/api/status');
        if (!res.ok) throw new Error(`status ${res.status}`);
        const data = await res.json();
        if (alive) setState({ streams: data.streamers || [], loaded: true, updatedAt: data.updatedAt || Date.now() });
      } catch (error) {
        console.error(error);
        if (alive) setState(current => ({ ...current, loaded: true }));
      }
    };
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 60000);
    const onVisible = () => {
      if (!document.hidden) load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return state;
}

// 고화질 스트리머(로컬 네트워크) 권한. 'local-network-access'로 조회하면 옛 크롬이 죽을 수 있어 새 이름만 쓴다.
function useLoopbackPermission() {
  const [state, setState] = useState('unknown');
  useEffect(() => {
    let status;
    const onChange = () => setState(status.state);
    (async () => {
      try {
        status = await navigator.permissions.query({ name: 'loopback-network' });
        setState(status.state);
        status.addEventListener('change', onChange);
      } catch {
        setState('unknown');
      }
    })();
    return () => status?.removeEventListener('change', onChange);
  }, []);
  return state;
}

// ---------- 아이콘 ----------

const LayoutIcon = ({ kind }) => {
  const box = (x, y, w, h, key) => <rect key={key} x={x} y={y} width={w} height={h} rx="1" fill="currentColor" />;
  const shapes = {
    grid: [box(1, 1, 8, 5, 1), box(11, 1, 8, 5, 2), box(1, 8, 8, 5, 3), box(11, 8, 8, 5, 4)],
    focus: [box(1, 1, 18, 8, 1), box(1, 10.5, 5.3, 2.5, 2), box(7.35, 10.5, 5.3, 2.5, 3), box(13.7, 10.5, 5.3, 2.5, 4)],
    side: [box(1, 1, 13, 12, 1), box(15, 1, 4, 3.6, 2), box(15, 5.2, 4, 3.6, 3), box(15, 9.4, 4, 3.6, 4)],
    'side-rev': [box(6, 1, 13, 12, 1), box(1, 1, 4, 3.6, 2), box(1, 5.2, 4, 3.6, 3), box(1, 9.4, 4, 3.6, 4)]
  };
  return (
    <svg viewBox="0 0 20 14" className="h-3.5 w-5" aria-hidden="true">
      {shapes[kind]}
    </svg>
  );
};

const Icon = ({ d, className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICONS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  chat: 'M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.4A8 8 0 1 1 21 12z',
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  keyboard: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',
  chevron: 'M6 9l6 6 6-6',
  left: 'M15 18l-6-6 6-6',
  right: 'M9 18l6-6-6-6',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7'
};

// ---------- 숲 플레이어 / 채팅 ----------

// 숲 플레이어. 확장이 있으면 방송 페이지(확장이 플레이어만 꽉 차게 보이게 함), 없으면 임베드 플레이어.
function SoopPlayer({ id, name, title, withExtension }) {
  return (
    <iframe
      name={name}
      title={title}
      src={withExtension ? pageUrl(id) : embedUrl(id)}
      allow={IFRAME_ALLOW}
      className="absolute inset-0 h-full w-full border-0 bg-black"
    />
  );
}

// 숲 채팅. 같은 채널의 플레이어가 광고·로딩을 끝내고 방송을 내보내기 시작한 뒤(playerReady)에 만든다.
function SoopChat({ id, stream, playerReady, playerState, login, reloadToken, reopenToken = 0 }) {
  const name = nameOf(id, stream);
  const src = chatUrl(id, stream?.broadNo);
  const [slow, setSlow] = useState(false);

  // 상태 신호가 아예 안 오면(옛 확장) 안내를 바꾼다. 광고는 길 수 있어 기다리는 동안은 늦다고 하지 않는다.
  useEffect(() => {
    setSlow(false);
    if (playerReady || playerState) return undefined;
    const timer = setTimeout(() => setSlow(true), 20000);
    return () => clearTimeout(timer);
  }, [playerReady, playerState, reloadToken]);

  const note = text => (
    <div className="flex h-full items-center justify-center p-6 text-center text-[12px] leading-relaxed text-white/50">{text}</div>
  );
  if (!src) return note(`${name} 방송 정보를 아직 못 받아서 채팅을 열 수 없어요.`);
  if (login === 'none') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-[12px] leading-relaxed text-white/50">
        <p>채팅은 멀티뷰 로그인 도우미 확장이 있어야 보여요.</p>
        <a href={EXTENSION_STORE_URL} target="_blank" rel="noreferrer" className="mv-press rounded-full border border-white/20 px-3 py-1.5 font-bold text-white/80 hover:bg-white/10 hover:text-white">
          크롬 웹 스토어에서 설치
        </a>
      </div>
    );
  }
  if (!playerReady) {
    if (playerState === 'ad') return note(`${name} 방송 광고가 끝나면 채팅이 열려요.`);
    return note(
      slow
        ? '채팅 연결이 늦어지고 있어요. 확장을 새로고침한 뒤 메뉴의 "다시 연결"을 눌러 주세요.'
        : `${name} 방송 불러오는 중… 방송이 나오기 시작하면 채팅이 열려요.`
    );
  }
  // reopenToken이 바뀌면(본인확인 안내가 떠서 다시 띄울 때) 프레임을 새로 만든다
  return <WidthFitFrame key={`chat-${reloadToken}-${reopenToken}`} chatId={id} title={`${name} 채팅`} src={src} minWidth={SOOP_CHAT_MIN_WIDTH} />;
}

// 숲 채팅 화면(#chatting_area)은 최소 폭이 400px이라, 채팅 칸이 그보다 좁으면 오른쪽이 잘린다.
// 그래서 칸 폭에 맞춰(좌우 기준) 통째로 줄여 보여 주고, 줄인 만큼 높이는 늘려서 위아래도 칸을 꽉 채운다.
const SOOP_CHAT_MIN_WIDTH = 400;

function WidthFitFrame({ chatId, title, src, minWidth }) {
  const boxRef = useRef(null);
  const [size, setSize] = useState(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = () => {
      if (box.clientWidth && box.clientHeight) setSize({ w: box.clientWidth, h: box.clientHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const scale = size ? Math.min(1, size.w / minWidth) : 1;
  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden">
      <iframe
        title={title}
        src={src}
        allow={IFRAME_ALLOW}
        data-chat-id={chatId}
        className="mv-fade-in absolute left-0 top-0 border-0"
        style={
          size
            ? { width: size.w / scale, height: size.h / scale, scale: String(scale), transformOrigin: '0 0' }
            : { width: '100%', height: '100%' }
        }
      />
    </div>
  );
}

// ---------- 칸 ----------

const TileButton = ({ label, onClick, children, disabled = false, pressed }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={pressed}
    disabled={disabled}
    onClick={onClick}
    className={`mv-press flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-[11px] font-bold transition-colors disabled:opacity-30 ${
      pressed ? 'bg-white text-black' : 'text-white/80 hover:bg-white/20 hover:text-white'
    }`}
  >
    {children}
  </button>
);

function Tile({ id, index, count, stream, layout, chatOn, isChatTarget, login, reloadToken, actions }) {
  const name = nameOf(id, stream);
  return (
    <div className="relative h-full overflow-hidden rounded-[12px] bg-black ring-1 ring-white/10">
      <SoopPlayer key={`player-${reloadToken}`} id={id} name={playerFrameName(id)} title={`${name} 방송`} withExtension={login !== 'none'} />

      {/* 칸 위 플로팅 버튼: 마우스를 올리거나 키보드로 들어오면 나타난다 */}
      {/* 오른쪽 위는 화면 메뉴 버튼 자리라 칸 버튼은 왼쪽 위에 둔다 */}
      <div className="mv-tile-bar absolute left-2 top-2 z-10 flex max-w-[calc(100%-1rem)] items-center gap-0.5 rounded-full border border-white/15 bg-black/70 p-0.5 pl-1 text-[12px] shadow-lg backdrop-blur-md">
        <span
          draggable
          onDragStart={event => actions.dragStart(event, { kind: 'tile', id })}
          onDragEnd={actions.dragEnd}
          title="끌어서 다른 칸과 자리 바꾸기"
          className="flex h-7 w-6 cursor-grab items-center justify-center rounded-full text-white/60 hover:text-white active:cursor-grabbing"
          aria-hidden="true"
        >
          <Icon d={ICONS.grip} className="h-3.5 w-3.5" />
        </span>
        <span className="flex min-w-0 items-center gap-1.5 px-1">
          <span className="font-black text-white/40">{index + 1}</span>
          <span className="truncate font-bold">{name}</span>
          {typeof stream?.viewer === 'number' && <span className="shrink-0 text-[11px] text-white/50">{stream.viewer.toLocaleString()}명</span>}
          {stream && !stream.isLive && <span className="shrink-0 text-[10px] font-black tracking-widest text-white/40">OFFLINE</span>}
        </span>
        <TileButton label={`${name} 앞 칸으로`} disabled={index === 0} onClick={() => actions.move(id, -1)}>
          <Icon d={ICONS.left} className="h-3.5 w-3.5" />
        </TileButton>
        <TileButton label={`${name} 뒤 칸으로`} disabled={index === count - 1} onClick={() => actions.move(id, 1)}>
          <Icon d={ICONS.right} className="h-3.5 w-3.5" />
        </TileButton>
        {layout !== 'grid' && index > 0 && (
          <TileButton label={`${name} 큰 화면으로`} onClick={() => actions.makeMain(id)}>
            <Icon d={ICONS.expand} className="h-3.5 w-3.5" />
          </TileButton>
        )}
        <TileButton label={`${name} 채팅 보기 (Alt+${index + 1})`} pressed={chatOn && isChatTarget} onClick={() => actions.showChat(id)}>
          <Icon d={ICONS.chat} className="h-3.5 w-3.5" />
        </TileButton>
        <TileButton label={`${name} 닫기`} onClick={() => actions.remove(id)}>
          <Icon d={ICONS.close} className="h-3.5 w-3.5" />
        </TileButton>
      </div>
    </div>
  );
}

// ---------- 플로팅: 라이브 목록 드롭다운 ----------

function LiveDropdown({ open, streams, loaded, updatedAt, slots, onAdd, onRemove, dragStart, dragEnd }) {
  const live = streams
    .filter(s => s.isLive && MEMBERS[s.id])
    .sort((a, b) => MEMBERS[a.id].order - MEMBERS[b.id].order);
  const full = slots.length >= MAX_SLOTS;

  return (
    <div
      id="mv-live-list"
      data-open={open}
      inert={open ? undefined : ''}
      aria-label="지금 방송 중인 멤버"
      className="mv-pop mv-panel flex min-h-0 w-[300px] max-w-[calc(100vw-1.5rem)] flex-col"
    >
      <div className="flex items-baseline justify-between px-3 pb-1 pt-3">
        <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-white/70">Live Now</h2>
        <span className="text-[11px] text-white/40">
          {slots.length}/{MAX_SLOTS} 보는 중
        </span>
      </div>
      <p className="px-3 pb-2 text-[11px] leading-snug text-white/45">눌러서 추가하거나, 화면으로 끌어다 놓으세요.</p>
      {!loaded && <p className="px-3 pb-3 text-[12px] text-white/50">불러오는 중…</p>}
      {loaded && live.length === 0 && <p className="px-3 pb-3 text-[12px] text-white/50">지금 방송 중인 멤버가 없어요.</p>}
      <ul className="mv-stagger min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-2" data-open={open}>
        {live.map((stream, i) => {
          const member = MEMBERS[stream.id];
          const embeddable = canEmbed(stream.id);
          const inView = slots.includes(stream.id);
          const content = (
            <>
              <span className="relative aspect-video w-20 shrink-0 overflow-hidden rounded-md bg-white/5">
                {stream.thumb && (
                  <img src={`${stream.thumb}?t=${updatedAt}`} alt="" draggable={false} loading="lazy" className="h-full w-full object-cover" />
                )}
                {typeof stream.viewer === 'number' && (
                  <span className="absolute bottom-0.5 left-0.5 rounded bg-black/75 px-1 text-[10px] font-bold">
                    <span className="mr-0.5 inline-block h-1.5 w-1.5 rounded-full bg-red-600 align-middle" aria-hidden="true"></span>
                    {stream.viewer.toLocaleString()}
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="flex items-center gap-1 text-[13px] font-black">
                  <span className="truncate">{member.name}</span>
                  {inView && <span className="shrink-0 rounded bg-white px-1 text-[9px] font-black text-black">보는 중</span>}
                </span>
                <span className="line-clamp-2 text-[11px] leading-snug text-white/50">{stream.title}</span>
                {!embeddable && <span className="block text-[10px] text-white/40">치지직은 새 탭으로 열려요</span>}
              </span>
            </>
          );
          const cls = `mv-press flex w-full items-center gap-2 rounded-xl border p-1.5 transition-colors ${
            inView ? 'border-white/50 bg-white/10' : 'border-transparent hover:border-white/20 hover:bg-white/[0.06]'
          }`;
          return (
            <li key={stream.id} style={{ '--i': i }}>
              {embeddable ? (
                <button
                  type="button"
                  draggable
                  onDragStart={event => dragStart(event, { kind: 'list', id: stream.id })}
                  onDragEnd={dragEnd}
                  onClick={() => (inView ? onRemove(stream.id) : onAdd(stream.id))}
                  disabled={!inView && full}
                  aria-pressed={inView}
                  title={inView ? '눌러서 빼기' : full ? `최대 ${MAX_SLOTS}개까지 볼 수 있어요` : '눌러서 추가'}
                  className={`${cls} disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  {content}
                </button>
              ) : (
                <a href={liveUrl(stream.id)} target="_blank" rel="noreferrer" className={`${cls} opacity-70`}>
                  {content}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------- 플로팅: 메뉴 ----------

function LoginStatus({ state, onRetry }) {
  const label =
    {
      checking: '로그인 확인 중…',
      ready: '숲 로그인 연결됨',
      none: '비로그인 시청 (확장 없음)',
      loggedOut: '숲 로그인 필요',
      error: '로그인 연결 오류'
    }[state] || state;
  const dot = { ready: 'bg-emerald-400', loggedOut: 'bg-amber-400', error: 'bg-red-500' }[state] || 'bg-white/40';
  return (
    <div className="mv-panel flex items-center gap-2 px-3 py-2 text-[12px]">
      <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden="true"></span>
      <span className="font-bold">{label}</span>
      {state === 'none' && (
        <a href={EXTENSION_STORE_URL} target="_blank" rel="noreferrer" className="ml-auto font-bold text-white/70 underline underline-offset-2 hover:text-white">
          확장 설치
        </a>
      )}
      {state === 'loggedOut' && (
        <a href="https://www.sooplive.com/" target="_blank" rel="noreferrer" className="font-bold text-white/70 underline underline-offset-2 hover:text-white">
          숲 열기
        </a>
      )}
      {state !== 'checking' && state !== 'none' && (
        <button type="button" onClick={onRetry} className="mv-press ml-auto flex items-center gap-1 rounded-full px-2 py-1 font-bold text-white/70 hover:bg-white/10 hover:text-white">
          <Icon d={ICONS.refresh} className="h-3.5 w-3.5" />
          다시 연결
        </button>
      )}
    </div>
  );
}

function FloatingMenu({ open, layout, onLayout, chatOn, onToggleChat, login, onRetry, loopback }) {
  const items = [
    <div key="layout" className="mv-panel p-1.5">
      <p className="px-1.5 pb-1 text-[10px] font-black uppercase tracking-[0.25em] text-white/45">화면 배치</p>
      <div role="group" aria-label="화면 배치" className="grid grid-cols-4 gap-1">
        {LAYOUTS.map(option => (
          <button
            key={option.key}
            type="button"
            aria-pressed={layout === option.key}
            title={option.label}
            onClick={() => onLayout(option.key)}
            className={`mv-press flex flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-[10px] font-bold transition-colors ${
              layout === option.key ? 'bg-white text-black' : 'text-white/70 hover:bg-white/10 hover:text-white'
            }`}
          >
            <LayoutIcon kind={option.key} />
            <span className="whitespace-nowrap">{option.label.replace('큰 화면 + ', '큰+').replace(' + ', '+')}</span>
          </button>
        ))}
      </div>
    </div>,
    <button
      key="chat"
      type="button"
      aria-pressed={chatOn}
      onClick={onToggleChat}
      className="mv-press mv-panel flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] font-bold hover:bg-white/10"
    >
      <Icon d={ICONS.chat} />
      <span className="flex-1">{chatOn ? '채팅 끄기' : '채팅 켜기'}</span>
      <kbd className="text-[10px] text-white/40">Alt+C</kbd>
    </button>,
    <LoginStatus key="login" state={login} onRetry={onRetry} />,
    loopback === 'denied' && (
      <p key="lna" className="mv-panel px-3 py-2 text-[11px] leading-snug text-amber-200">
        고화질 스트리머 권한이 차단돼 있어요. 사이트 설정에서 '루프백 네트워크'를 허용해 주세요.
      </p>
    ),
    <div key="keys" className="mv-panel px-3 py-2 text-[11px]">
      <p className="mb-1 flex items-center gap-1.5 font-black text-white/70">
        <Icon d={ICONS.keyboard} className="h-3.5 w-3.5" />
        단축키
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-white/60">
        {SHORTCUTS.map(s => (
          <React.Fragment key={s.keys}>
            <dt>
              <kbd className="font-bold text-white/85">{s.keys}</kbd>
            </dt>
            <dd>{s.text}</dd>
          </React.Fragment>
        ))}
      </dl>
    </div>,
    <a key="home" href="./" className="mv-press mv-panel flex items-center gap-2 px-3 py-2 text-[12px] font-bold hover:bg-white/10">
      <Icon d={ICONS.home} />
      메인으로
    </a>
  ].filter(Boolean);

  return (
    <div id="mv-menu" data-open={open} inert={open ? undefined : ''} className="mv-stagger flex w-[260px] flex-col gap-1.5" style={{ '--n': items.length }}>
      {items.map((item, i) => (
        <div key={item.key} style={{ '--i': i }}>
          {item}
        </div>
      ))}
    </div>
  );
}

// ---------- 확장 설치 안내 ----------

// 멀티뷰 페이지에서 로그인 도우미 확장을 찾지 못하면 크롬 웹 스토어 설치를 안내한다.
// 확장은 설치해도 이미 열린 페이지에는 들어오지 않아서, 설치하러 다녀오면 새로고침 버튼을 보여 준다.
function ExtensionNotice({ show }) {
  const ref = useRef(null);
  const [visitedStore, setVisitedStore] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (show && !dialog.open) dialog.showModal();
    if (!show && dialog.open) dialog.close();
  }, [show]);

  // closedby="any"(바깥 누르면 닫기)를 모르는 브라우저(사파리)용: 대화상자 상자 바깥을 누르면 닫는다
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return undefined;
    const onClick = event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      const inside = r.top <= event.clientY && event.clientY <= r.bottom && r.left <= event.clientX && event.clientX <= r.right;
      if (!inside) dialog.close();
    };
    dialog.addEventListener('click', onClick);
    return () => dialog.removeEventListener('click', onClick);
  }, []);

  return (
    <dialog
      ref={ref}
      closedby="any"
      aria-labelledby="mv-ext-title"
      aria-describedby="mv-ext-desc"
      className="mv-dialog w-[min(440px,calc(100vw-2rem))] rounded-2xl border border-white/15 bg-[#0b0b0b] p-6 text-white shadow-2xl"
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10" aria-hidden="true">
        <Icon d={ICONS.chat} className="h-5 w-5" />
      </div>
      <h1 id="mv-ext-title" className="text-[17px] font-black leading-snug">
        로그인 도우미 확장을 설치해 주세요
      </h1>
      <div id="mv-ext-desc" className="mt-2 space-y-2 text-[13px] leading-relaxed text-white/65">
        <p>
          크롬 웹 스토어에서 <strong className="text-white">PLAN.B 멀티뷰 로그인 도우미</strong>를 설치하면 멀티뷰에서도 숲에 로그인된 상태로 방송을
          보고, 채팅도 함께 할 수 있어요.
        </p>
        <p className="text-white/45">지금은 확장이 없어서 비로그인으로 보이고 채팅이 열리지 않아요. 설치한 뒤 이 페이지를 새로고침하면 바로 적용돼요.</p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {/* 먼저 오는 이 링크에 처음 초점이 간다 */}
        <a
          href={EXTENSION_STORE_URL}
          target="_blank"
          rel="noreferrer"
          onClick={() => setVisitedStore(true)}
          className="mv-press flex flex-1 items-center justify-center whitespace-nowrap rounded-full bg-white px-4 py-2.5 text-[13px] font-black text-black hover:bg-white/85"
        >
          크롬 웹 스토어에서 설치
        </a>
        {visitedStore ? (
          <button
            type="button"
            onClick={() => location.reload()}
            className="mv-press flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 px-4 py-2.5 text-[13px] font-bold hover:bg-white/10"
          >
            <Icon d={ICONS.refresh} className="h-4 w-4" />
            설치했어요, 새로고침
          </button>
        ) : (
          <form method="dialog" className="flex flex-1">
            <button
              type="submit"
              className="mv-press flex flex-1 items-center justify-center whitespace-nowrap rounded-full border border-white/20 px-4 py-2.5 text-[13px] font-bold text-white/75 hover:bg-white/10 hover:text-white"
            >
              비로그인으로 보기
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}

// ---------- 화면 ----------

export default function MultiView() {
  const initial = useMemo(readInitialState, []);
  const [slots, setSlots] = useState(initial.ids);
  const [layout, setLayout] = useState(initial.layout);
  const [chatOn, setChatOn] = useState(initial.chatOn);
  const [chatId, setChatId] = useState(initial.chatId);
  // 메뉴 버튼 하나로 오른쪽 메뉴와 왼쪽 라이브 목록을 함께 열고 닫는다. 처음 들어오면 열려 있다.
  const [menuOpen, setMenuOpen] = useState(true);
  const [drag, setDrag] = useState(null); // { kind: 'list' | 'tile', id }
  const [overCell, setOverCell] = useState(null);
  const [login, setLogin] = useState('checking');
  const [connected, setConnected] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const [readyPlayers, setReadyPlayers] = useState(() => new Set()); // 재생이 시작돼 채팅을 열어도 되는 채널
  const [playerStates, setPlayerStates] = useState({}); // 채널 → loading | ad | playing
  const [announcement, setAnnouncement] = useState('');
  const { streams, loaded, updatedAt } = useLiveStreams();
  const loopback = useLoopbackPermission();

  const streamsById = useMemo(() => Object.fromEntries(streams.map(s => [s.id, s])), [streams]);
  const activeChat = slots.includes(chatId) ? chatId : slots[0];
  const count = slots.length;
  const say = text => setAnnouncement(text);

  // 채팅 대상은 한 번 정해지면 자리를 바꿔도 그 방송에 그대로 붙어 있게 한다(닫힌 경우에만 첫 칸으로 넘어간다).
  useEffect(() => {
    if (activeChat && activeChat !== chatId) setChatId(activeChat);
  }, [activeChat, chatId]);

  // ---- 로그인 도우미 확장 연결: 쿠키 사본을 만든 뒤에 플레이어를 띄워야 로그인 상태로 열린다 ----
  const bridgeRef = useRef(null);
  if (!bridgeRef.current) bridgeRef.current = createExtensionBridge();

  const connect = useCallback(async () => {
    setLogin('checking');
    const bridge = bridgeRef.current;
    const detected = await bridge.detect();
    const report = detected ? await bridge.sync() : null;
    setLogin(loginStateFromReport(detected, report));
    setConnected(true);
  }, []);

  useEffect(() => {
    connect();
  }, [connect]);

  const reconnect = useCallback(async () => {
    await connect();
    setReadyPlayers(new Set()); // 플레이어가 새로 열리므로 준비 신호도 다시 기다린다
    setPlayerStates({});
    setReloadToken(token => token + 1); // 플레이어·채팅을 새로 열어 새 로그인 상태를 반영
  }, [connect]);

  // ---- 칸 조작 (모두 View Transition으로 부드럽게) ----
  const addStream = useCallback((id, replaceIndex) => {
    if (!canEmbed(id)) return;
    withTransition(() =>
      setSlots(current => {
        if (current.includes(id)) return current;
        if (replaceIndex != null && current[replaceIndex]) {
          const next = [...current];
          next[replaceIndex] = id;
          return next;
        }
        return current.length >= MAX_SLOTS ? current : [...current, id];
      })
    );
    say(`${nameOf(id)} 방송을 멀티뷰에 넣었어요.`);
  }, []);

  const removeStream = useCallback(id => {
    withTransition(() => setSlots(current => current.filter(s => s !== id)));
    say(`${nameOf(id)} 방송을 닫았어요.`);
  }, []);

  const moveStream = useCallback((id, delta) => {
    withTransition(() =>
      setSlots(current => {
        const from = current.indexOf(id);
        const to = from + delta;
        if (from < 0 || to < 0 || to >= current.length) return current;
        const next = [...current];
        [next[from], next[to]] = [next[to], next[from]];
        return next;
      })
    );
  }, []);

  const swapStreams = useCallback((a, b) => {
    withTransition(() =>
      setSlots(current => {
        const i = current.indexOf(a);
        const j = current.indexOf(b);
        if (i < 0 || j < 0 || i === j) return current;
        const next = [...current];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
      })
    );
  }, []);

  const makeMain = useCallback(id => {
    withTransition(() => setSlots(current => [id, ...current.filter(s => s !== id)]));
  }, []);

  const changeLayout = useCallback(key => withTransition(() => setLayout(key)), []);

  const setChatVisible = useCallback(next => {
    withTransition(() => setChatOn(current => (typeof next === 'function' ? next(current) : next)));
  }, []);

  // 그 방송 채팅을 보여 준다(채팅이 꺼져 있으면 켠다)
  const showChat = useCallback(
    id => {
      setChatId(id);
      if (!chatOn) setChatVisible(true);
    },
    [chatOn, setChatVisible]
  );

  // 고른 채팅의 입력칸에 바로 커서를 둔다.
  // 채팅 프레임으로 포커스를 넘기고, 프레임 안 입력칸은 확장(soop_frames.js)이 메시지를 받아 포커스한다.
  // 채팅이 막 켜지거나 화면에 나타나는 중일 수 있어 잠깐 동안 몇 번 다시 시도한다.
  const focusChat = useCallback(id => {
    let tries = 0;
    const attempt = () => {
      const frame = document.querySelector(`.mv-chat-panel iframe[data-chat-id="${CSS.escape(id)}"]`);
      if (frame && frame.getClientRects().length > 0) {
        frame.focus();
        frame.contentWindow?.postMessage({ source: 'planb-mv-page', type: 'focus-chat' }, SOOP_ORIGIN);
      } else if (tries++ < 20) {
        setTimeout(attempt, 100);
      }
    };
    setTimeout(attempt, 0);
  }, []);

  // ---- 단축키 ----
  const handleShortcut = useCallback(
    code => {
      if (code === 'KeyL') {
        setMenuOpen(open => !open);
        return;
      }
      if (code === 'KeyC') {
        setChatVisible(on => !on);
        return;
      }
      if (!slots.length) return;
      if (code === 'KeyQ') {
        const next = slots[(slots.indexOf(activeChat) + 1) % slots.length];
        showChat(next);
        focusChat(next);
        say(`${nameOf(next)} 채팅`);
        return;
      }
      const index = Number(code.replace('Digit', '')) - 1;
      if (slots[index]) {
        showChat(slots[index]);
        focusChat(slots[index]);
        say(`${nameOf(slots[index])} 채팅`);
      }
    },
    [slots, activeChat, showChat, setChatVisible, focusChat]
  );

  useEffect(() => {
    const onKey = event => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        return;
      }
      if (!event.altKey || event.ctrlKey || event.metaKey || !SHORTCUT_CODES.includes(event.code)) return;
      event.preventDefault();
      handleShortcut(event.code);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleShortcut]);

  // ---- 채팅 다시 띄우기 ----
  // 확장이 알려 주는 경우 그 채널의 채팅 프레임을 새로 만든다.
  // - verification: "본인확인이 필요합니다."가 뜸 → 로그인 쿠키를 다시 복사한 뒤 띄운다.
  //   정말 본인확인이 안 된 계정이면 끝없이 반복하지 않도록 채널마다 2분 안에 3번까지만.
  // - player-mode: 영상의 스크린 모드·전체 화면 모드를 켜고 꺼서 채팅이 끊김
  // - chat-detached: 플레이어와 채팅의 연결이 바뀌거나 끊김
  //   (사용자가 누를 때마다 생길 수 있어 횟수 제한 없이, 너무 잦은 신호만 1.5초 안에 한 번으로 묶는다)
  const [chatReopen, setChatReopen] = useState({}); // 채널 → 다시 띄운 횟수(채팅 프레임 key에 쓴다)
  const reopenHistoryRef = useRef(new Map());
  const lastReopenRef = useRef(new Map());
  const reopenChat = useCallback(async (id, reason) => {
    const now = Date.now();
    if (now - (lastReopenRef.current.get(id) || 0) < 1500) return;
    lastReopenRef.current.set(id, now);
    let delay = 300;
    if (reason !== 'verification') {
      // 혹시 신호가 계속 오더라도 채널마다 1분 안에 5번까지만 다시 띄운다
      const key = `${id}:mode`;
      const recent = (reopenHistoryRef.current.get(key) || []).filter(t => now - t < 60 * 1000);
      if (recent.length >= 5) return;
      reopenHistoryRef.current.set(key, [...recent, now]);
    } else {
      const recent = (reopenHistoryRef.current.get(id) || []).filter(t => now - t < 2 * 60 * 1000);
      if (recent.length >= 3) return;
      reopenHistoryRef.current.set(id, [...recent, now]);
      await bridgeRef.current.sync(); // 쿠키 사본(본인확인 쿠키 포함)을 새로 만든다
      delay = 600 * (recent.length + 1);
    }
    await new Promise(resolve => setTimeout(resolve, delay));
    setChatReopen(current => ({ ...current, [id]: (current[id] || 0) + 1 }));
    say(`${nameOf(id)} 채팅을 다시 띄웠어요.`);
  }, []);

  // ---- 숲 프레임에서 오는 신호(확장의 soop_frames.js) ----
  // player-state: 불러오는 중 / 광고 중 / 재생 중, player-ready: 광고·로딩이 끝나 방송이 나오기 시작함 → 그때 채팅을 연다.
  // shortcut: 영상·채팅 프레임 안에서 누른 단축키, chat-needs-reopen: 채팅에 본인확인 안내가 떠서 다시 띄워야 함
  const handleShortcutRef = useRef(handleShortcut);
  handleShortcutRef.current = handleShortcut;
  const reopenChatRef = useRef(reopenChat);
  reopenChatRef.current = reopenChat;
  useEffect(() => {
    const onMessage = event => {
      if (event.origin !== SOOP_ORIGIN) return;
      const data = event.data;
      if (data?.source !== 'planb-soop-frame') return;
      if (data.type === 'shortcut' && SHORTCUT_CODES.includes(data.code)) {
        handleShortcutRef.current(data.code);
        return;
      }
      if (typeof data.channelId !== 'string') return;
      if (data.type === 'player-state' && ['loading', 'ad', 'playing'].includes(data.state)) {
        setPlayerStates(current => (current[data.channelId] === data.state ? current : { ...current, [data.channelId]: data.state }));
      } else if (data.type === 'player-ready') {
        setReadyPlayers(current => (current.has(data.channelId) ? current : new Set(current).add(data.channelId)));
      } else if (data.type === 'chat-needs-reopen') {
        reopenChatRef.current(data.channelId, data.reason);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // 닫은 방송은 준비 표시를 지워서, 다시 넣으면 새 플레이어를 기다리게 한다.
  useEffect(() => {
    setReadyPlayers(current => {
      const kept = [...current].filter(id => slots.includes(id));
      return kept.length === current.size ? current : new Set(kept);
    });
    setPlayerStates(current => {
      const keys = Object.keys(current).filter(id => slots.includes(id));
      return keys.length === Object.keys(current).length ? current : Object.fromEntries(keys.map(id => [id, current[id]]));
    });
  }, [slots]);

  // ---- 주소와 설정 기억 ----
  useEffect(() => {
    const url = new URL(location.href);
    if (slots.length) url.searchParams.set('ids', slots.join(','));
    else url.searchParams.delete('ids');
    url.searchParams.set('layout', layout);
    url.searchParams.set('chat', chatOn ? 'single' : 'off');
    if (chatOn && activeChat) url.searchParams.set('chatId', activeChat);
    else url.searchParams.delete('chatId');
    history.replaceState(null, '', url);
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({ layout, chat: chatOn ? 'single' : 'off' }));
    } catch {
      /* 저장이 막혀도 이번 방문 동안은 그대로 쓴다 */
    }
  }, [slots, layout, chatOn, activeChat]);

  // ---- 끌어다 놓기 ----
  // dragstart 도중 화면을 바꾸면 크롬이 끌기를 취소할 수 있어, 덮개는 다음 틱에 띄운다.
  const dragStart = useCallback((event, info) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', info.id);
    setTimeout(() => setDrag(info), 0);
  }, []);

  const dragEnd = useCallback(() => {
    setDrag(null);
    setOverCell(null);
  }, []);

  const dropOn = useCallback(
    (event, cellIndex) => {
      event.preventDefault();
      if (!drag) return;
      const info = drag;
      setDrag(null);
      setOverCell(null);
      if (info.kind === 'list') {
        addStream(info.id, cellIndex);
      } else if (cellIndex != null && slots[cellIndex] && slots[cellIndex] !== info.id) {
        swapStreams(info.id, slots[cellIndex]);
        say('두 방송의 자리를 바꿨어요.');
      }
    },
    [drag, slots, addStream, swapStreams]
  );

  const allowDrop = event => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  };

  // ---- 칸: React 밖에서 만든 칸 요소에 포털로 그린다 ----
  // 위치를 바꿀 때 칸 요소를 moveBefore로 옮겨서 iframe이 새로고침되지 않게 한다(방송·광고가 처음부터 다시 나오는 것 방지).
  const tilesRef = useRef(null);
  const tileElsRef = useRef(new Map());
  const getTileEl = id => {
    let el = tileElsRef.current.get(id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'mv-tile';
      // View Transition에서 칸마다 따로 움직이도록 고유한 이름을 준다(아이디는 영문·숫자·밑줄이라 이름으로 쓸 수 있다)
      el.style.viewTransitionName = `mv-tile-${id}`;
      tileElsRef.current.set(id, el);
    }
    return el;
  };

  // 포털은 처음 넣은 순서대로 고정해 둔다(React가 포털 순서를 바꿔도 화면 위치에는 영향이 없다).
  const stableOrderRef = useRef([]);
  const stableOrder = useMemo(() => {
    const next = stableOrderRef.current.filter(id => slots.includes(id));
    slots.forEach(id => {
      if (!next.includes(id)) next.push(id);
    });
    stableOrderRef.current = next;
    return next;
  }, [slots]);

  useLayoutEffect(() => {
    const container = tilesRef.current;
    const els = tileElsRef.current;
    for (const [id, el] of els) {
      if (!slots.includes(id)) {
        el.remove();
        els.delete(id);
      }
    }
    if (!container) return;
    const canMove = 'moveBefore' in Element.prototype;
    slots.forEach((id, index) => {
      const el = els.get(id);
      if (!el) return;
      const reference = container.children[index] || null;
      if (el.parentNode !== container) {
        container.insertBefore(el, reference);
      } else if (reference !== el) {
        if (canMove) container.moveBefore(el, reference);
        else container.insertBefore(el, reference); // moveBefore가 없는 브라우저는 옮길 때 다시 불러온다
      }
    });
  }, [slots, connected]);

  const tileActions = useMemo(
    () => ({ move: moveStream, makeMain, remove: removeStream, showChat, dragStart, dragEnd }),
    [moveStream, makeMain, removeStream, showChat, dragStart, dragEnd]
  );

  // 끌기 덮개에 보일 칸: 목록에서 끌어올 때 자리가 남으면 화면 전체가 "추가", 아니면 칸마다 "교체/자리 바꾸기"
  const dropCells = (() => {
    if (!drag) return [];
    if (drag.kind === 'list' && slots.includes(drag.id)) return [{ key: 'dup', area: '1 / 1 / -1 / -1', text: '이미 보고 있는 방송이에요' }];
    if (drag.kind === 'list' && count < MAX_SLOTS) {
      return [{ key: 'add', area: '1 / 1 / -1 / -1', text: `여기에 놓으면 추가 (${count + 1}/${MAX_SLOTS})` }];
    }
    return slots.map((id, index) => ({
      key: id,
      index,
      area: AREAS[index],
      text: drag.kind === 'list' ? `놓으면 ${nameOf(id, streamsById[id])} 자리에 교체` : id === drag.id ? '제자리' : '놓으면 자리 바꾸기'
    }));
  })();

  const showChatPanel = chatOn && count > 0;

  return (
    <div className="flex h-screen bg-black text-white selection:bg-white selection:text-black">
      {/* ---- 가운데: 멀티뷰 화면. 플로팅 버튼·목록도 이 안에만 놓여서 채팅창이 열리면 함께 밀린다 ---- */}
      <main className="relative min-w-0 flex-1 p-1.5">
        {/* 왼쪽 끝: 라이브 목록(오른쪽 위 메뉴 버튼으로 함께 열고 닫는다) */}
        {/* 감싸는 상자는 마우스를 통과시킨다(접혀 있을 때 아래 영상의 호버를 막지 않게). 열린 목록만 마우스를 받는다 */}
        <div className="pointer-events-none absolute left-3 top-3 z-40 flex max-h-[calc(100%-1.5rem)] flex-col">
          <LiveDropdown
            open={menuOpen}
            streams={streams}
            loaded={loaded}
            updatedAt={updatedAt}
            slots={slots}
            onAdd={addStream}
            onRemove={removeStream}
            dragStart={dragStart}
            dragEnd={dragEnd}
          />
        </div>

        {/* 오른쪽 위: 상시 메뉴 버튼 + 메뉴 */}
        <div className="mv-float pointer-events-none absolute right-3 top-3 z-40 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen(open => !open)}
            aria-expanded={menuOpen}
            aria-controls="mv-menu mv-live-list"
            aria-label={menuOpen ? '메뉴와 라이브 목록 닫기' : '메뉴와 라이브 목록 열기'}
            title="메뉴·라이브 목록 (Alt+L)"
            className="mv-press mv-fab pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/75 shadow-xl backdrop-blur-md hover:bg-white hover:text-black"
          >
            <span className="mv-fab-icon" data-open={menuOpen}>
              <Icon d={menuOpen ? ICONS.close : ICONS.menu} className="h-5 w-5" />
            </span>
          </button>
          <FloatingMenu
            open={menuOpen}
            layout={layout}
            onLayout={changeLayout}
            chatOn={chatOn}
            onToggleChat={() => setChatVisible(on => !on)}
            login={login}
            onRetry={reconnect}
            loopback={loopback}
          />
        </div>

        <div className="relative h-full w-full">
          {!connected ? (
            <div className="flex h-full items-center justify-center text-[13px] font-bold text-white/50">로그인 연결 확인 중…</div>
          ) : count === 0 ? (
            <div
              onDragOver={allowDrop}
              onDragEnter={() => setOverCell('empty')}
              onDragLeave={() => setOverCell(null)}
              onDrop={event => dropOn(event, null)}
              data-over={overCell === 'empty'}
              className="mv-drop-cell mv-empty absolute inset-0 flex-col gap-3 px-6 text-center"
            >
              {/* 창이 좁아도 잘리지 않게 글자 크기를 화면 폭에 맞춘다 */}
              <span className="font-planb text-[clamp(1.5rem,5vw,3rem)] leading-tight tracking-[0.25em] text-white/80">MULTI VIEW</span>
              <span className="max-w-md text-balance text-[13px] font-bold tracking-normal text-white/55">
                LIVE 목록에서 방송을 누르거나 끌어다 놓으세요. 최대 {MAX_SLOTS}개까지 볼 수 있어요.
              </span>
            </div>
          ) : null}

          {/* 영상 칸 층(칸 요소는 위 useLayoutEffect가 순서를 맞춘다) */}
          <div ref={tilesRef} className="mv-stage-grid mv-tiles" data-layout={layout} data-count={count} />

          {/* 끌기 덮개 층: 끄는 동안만 iframe 위를 덮어 놓을 자리를 받는다 */}
          {drag && count > 0 && (
            <div className="mv-stage-grid z-20" data-layout={layout} data-count={count}>
              {dropCells.map(cell => (
                <div
                  key={cell.key}
                  style={{ gridArea: cell.area }}
                  data-over={overCell === cell.key}
                  onDragOver={allowDrop}
                  onDragEnter={() => setOverCell(cell.key)}
                  onDragLeave={() => setOverCell(current => (current === cell.key ? null : current))}
                  onDrop={event => dropOn(event, cell.index ?? null)}
                  className="mv-drop-cell"
                >
                  {cell.text}
                </div>
              ))}
            </div>
          )}
        </div>

        {connected &&
          stableOrder.map(id =>
            createPortal(
              <Tile
                id={id}
                index={slots.indexOf(id)}
                count={count}
                stream={streamsById[id]}
                layout={layout}
                chatOn={chatOn}
                isChatTarget={activeChat === id}
                login={login}
                reloadToken={reloadToken}
                actions={tileActions}
              />,
              getTileEl(id),
              id
            )
          )}
      </main>

      {/* ---- 오른쪽: 채팅 ---- */}
      {showChatPanel && (
        <aside className="mv-chat-panel flex w-[380px] shrink-0 flex-col border-l border-white/10 bg-[#0b0b0b]" aria-label="채팅">
          <div role="group" aria-label="채팅 볼 방송" className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 p-1.5">
            {slots.map((id, index) => (
              <button
                key={id}
                type="button"
                aria-pressed={activeChat === id}
                title={`Alt+${index + 1}`}
                onClick={() => setChatId(id)}
                className={`mv-press flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold transition-colors ${
                  activeChat === id ? 'bg-white text-black' : 'text-white/60 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="text-[10px] opacity-50">{index + 1}</span>
                {nameOf(id, streamsById[id])}
              </button>
            ))}
          </div>
          <div className="relative min-h-0 flex-1">
            {/* 채팅은 방송마다 열어 두고 고른 것만 보여 준다(고를 때마다 다시 들어가지 않게) */}
            {stableOrder.map(id => (
              <div key={id} hidden={activeChat !== id} className="absolute inset-0">
                <SoopChat
                  id={id}
                  stream={streamsById[id]}
                  playerReady={readyPlayers.has(id)}
                  playerState={playerStates[id]}
                  login={login}
                  reloadToken={reloadToken}
                  reopenToken={chatReopen[id] || 0}
                />
              </div>
            ))}
          </div>
        </aside>
      )}

      <ExtensionNotice show={login === 'none'} />

      <p role="status" className="mv-visually-hidden">
        {announcement}
      </p>
    </div>
  );
}
