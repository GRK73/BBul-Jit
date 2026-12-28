import React, { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import StarBorder from './components/StarBorder';
import ElectricBorder from './components/ElectricBorder';
import { isChzzkId, liveUrl, channelUrl } from '../lib/platform';
import { GROUPS, MEMBERS, INTERN_MEMBERS, rosterOf } from '../lib/roster';
import WeeklySchedule from './schedule/WeeklySchedule';

const CATEGORY_OPTIONS = GROUPS.map(({ key, label }) => ({ key, label }));

// 최애 고정은 보는 사람 브라우저에만 저장한다. 저장소가 막힌 환경(시크릿 모드 등)에서는 조용히 무시.
const PINNED_KEY = 'planb:pinned';

const readPinnedIds = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(PINNED_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter(id => id in MEMBERS || id in INTERN_MEMBERS) : [];
  } catch {
    return [];
  }
};

const savePinnedIds = ids => {
  try {
    localStorage.setItem(PINNED_KEY, JSON.stringify(ids));
  } catch {
    /* 저장이 안 돼도 이번 방문 동안은 고정이 유지된다 */
  }
};

const LOGO_SRC = '/bip-logo.png';

// 같은 로고 이미지 3장을 가로로 잘라 겹쳐서 글리치 효과를 낸다 (index.html의 .stack 참고).
const GlitteringLogo = React.memo(({ sizeClass = 'w-[280px] md:w-[560px]' }) => (
  <div
    className={`stack select-none ${sizeClass}`}
    style={{ '--stacks': 3 }}
    role="img"
    aria-label="BIP Entertainment"
  >
    {[0, 1, 2].map(index => (
      <img key={index} src={LOGO_SRC} alt="" draggable="false" className="block h-auto w-full" style={{ '--index': index }} />
    ))}
  </div>
));

const CategoryFilter = React.memo(({ isOpen, selectedCategories, onToggleMenu, onToggleCategory }) => (
  // 메뉴를 닫아도 이 상자는 목록 크기만큼 남아 있으므로, 상자 자체는 클릭을 통과시키고
  // 버튼과 열린 목록만 클릭을 받는다. 안 그러면 아래 카드의 ☆·Connect가 안 눌린다.
  <div className="pointer-events-none fixed top-4 left-4 md:top-6 md:left-6 z-50 flex flex-col items-start gap-3">
    <button
      type="button"
      onClick={onToggleMenu}
      aria-label="카테고리 메뉴"
      aria-expanded={isOpen}
      className="pointer-events-auto flex h-11 w-11 md:h-12 md:w-12 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white shadow-2xl backdrop-blur-md transition-colors duration-300 hover:bg-white hover:text-black"
    >
      <span className="flex h-4 w-5 flex-col justify-between" aria-hidden="true">
        <span className="h-[2px] w-full rounded-full bg-current"></span>
        <span className="h-[2px] w-full rounded-full bg-current"></span>
        <span className="h-[2px] w-full rounded-full bg-current"></span>
      </span>
    </button>

    <div
      aria-hidden={!isOpen}
      className={`w-36 md:w-44 rounded-2xl border border-transparent bg-transparent p-2 shadow-none backdrop-blur-none transform-gpu transition-all duration-500 ease-out ${
        isOpen
          ? 'pointer-events-auto translate-x-0 opacity-100'
          : '-translate-x-[calc(100%+2rem)] opacity-0 pointer-events-none'
      }`}
    >
      <div className="grid gap-1.5">
        {CATEGORY_OPTIONS.map(category => {
          const selected = selectedCategories.includes(category.key);
          return (
            <button
              key={category.key}
              type="button"
              onClick={() => onToggleCategory(category.key)}
              aria-pressed={selected}
              tabIndex={isOpen ? 0 : -1}
              className={`flex h-9 items-center justify-between rounded-xl border px-3 text-xs md:text-sm font-black transition-all duration-300 ${
                selected
                  ? 'border-white bg-white text-black'
                  : 'border-white/10 bg-white/5 text-white/55 hover:border-white/30 hover:text-white'
              }`}
            >
              <span>{category.label}</span>
              <span className={`h-2 w-2 rounded-full ${selected ? 'bg-black' : 'bg-white/25'}`}></span>
            </button>
          );
        })}
      </div>
    </div>
  </div>
));

const OfflinePostOverlay = React.memo(({ postsState, isVisible }) => {
  const posts = postsState?.items || [];
  const failed = postsState?.status === 'error';
  const loading = !postsState || postsState.status === 'loading';

  return (
    <div className={`offline-post-overlay absolute inset-0 z-20 flex flex-col overflow-hidden bg-black px-3 py-4 transition-opacity duration-500 ease-out md:px-5 md:py-5 ${
      isVisible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
    }`}>
      <div className="text-center">
        <div className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.3em] text-white/45">
          Recent Posts
        </div>
        {loading && (
          <p className="mt-3 text-[10px] md:text-xs font-bold text-white/70">게시글 불러오는중...</p>
        )}
        {failed && (
          <p className="mt-3 text-[10px] md:text-xs font-bold text-white/70">게시글 가져오기 실패</p>
        )}
        {!loading && !failed && posts.length === 0 && (
          <p className="mt-3 text-[10px] md:text-xs font-bold text-white/55">최근 게시글 없음</p>
        )}
      </div>
      {!loading && !failed && posts.length > 0 && (
        <div className="mt-3 grid min-h-0 gap-1.5 overflow-hidden md:mt-4">
          {posts.map((post, index) => (
            <a
              key={post.id}
              href={post.url}
              target="_blank"
              rel="noreferrer"
              className="block min-w-0 rounded-lg border border-white/10 bg-white/[0.03] p-2 opacity-0 transition-colors duration-300 hover:border-white/40 hover:bg-white/10 focus:outline-none focus:ring-1 focus:ring-white/60"
              style={{
                animation: 'postOverlayItem 520ms ease-out forwards',
                animationDelay: `${80 + index * 90}ms`
              }}
            >
              <p className="truncate text-[9px] md:text-[11px] font-black leading-tight text-white">{post.title}</p>
              <p
                className="mt-0.5 overflow-hidden text-[8px] md:text-[10px] leading-tight text-white/55"
                style={{
                  display: '-webkit-box',
                  WebkitLineClamp: 1,
                  WebkitBoxOrient: 'vertical'
                }}
              >
                {post.content}
              </p>
            </a>
          ))}
        </div>
      )}
    </div>
  );
});

// ★/☆ 글자는 글꼴 기준선 때문에 원 안에서 아래로 처져 보여서 SVG로 그린다.
const StarIcon = ({ filled }) => (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true">
    <path
      d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5z"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 md:h-6 md:w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" />
  </svg>
);

// 인턴 지망생 목록으로 바꾸는 버튼. 반짝이는 테두리·빛 줄기·별은 index.css의 .intern-btn
const InternButton = ({ active, onClick, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    aria-label={active ? 'BIP 멤버 목록으로 돌아가기' : '인턴 지망생 목록 보기'}
    className={`intern-btn ${active ? 'is-on' : ''} h-[52px] w-44 md:h-[58px] md:w-60 ${className}`}
  >
    <span className="intern-spark" style={{ left: '14%', top: '22%', animationDelay: '0s' }} aria-hidden="true">✦</span>
    <span className="intern-spark" style={{ left: '84%', top: '18%', animationDelay: '.7s' }} aria-hidden="true">✦</span>
    <span className="intern-spark small" style={{ left: '76%', top: '68%', animationDelay: '1.3s' }} aria-hidden="true">✦</span>
    <span className="intern-spark small" style={{ left: '22%', top: '70%', animationDelay: '1.9s' }} aria-hidden="true">✦</span>
    <span className="intern-label">인턴 지망생</span>
  </button>
);

const ThumbChip = ({ className = '', children }) => (
  <span className={`absolute rounded-full border border-white/10 bg-black/70 px-2 py-0.5 md:px-2.5 md:py-1 text-[9px] md:text-[11px] font-black text-white/85 backdrop-blur-sm ${className}`}>
    {children}
  </span>
);

// 프로필 사진 원본은 한 장에 몇 MB까지 가서 작은 크기로 받는다. 작은 사진이 없으면 원본, 그것도 안 되면 이름 첫 글자.
const smallAvatar = url => {
  if (url.includes('pstatic.net')) return `${url}${url.includes('?') ? '&' : '?'}type=f120_120_na`;
  const soop = url.match(/^https:\/\/profile\.img\.sooplive\.co\.kr\/LOGO\/(\w+)\/(\w+)\/\2\.jpg/);
  return soop ? `https://profile.img.sooplive.co.kr/LOGO/${soop[1]}/${soop[2]}/m/${soop[2]}.webp` : url;
};

const Avatar = ({ url, name, className = '' }) => {
  const sources = url ? [...new Set([smallAvatar(url), url])] : [];
  const [failed, setFailed] = useState(0);
  return (
    <span className={`flex flex-none items-center justify-center overflow-hidden rounded-full bg-[#1a1a1a] font-black text-white/50 ${className}`} aria-hidden="true">
      {sources[failed]
        ? <img src={sources[failed]} alt="" loading="lazy" onError={() => setFailed(count => count + 1)} className="h-full w-full object-cover" />
        : name.slice(0, 1)}
    </span>
  );
};

// 서류 합격자 표시 (lib/roster.js의 passed). 모양은 index.css의 .passed / .passed-star
const PassedStar = ({ className = '' }) => (
  <span className={`passed-star ${className}`} role="img" aria-label="서류 합격" title="서류 합격">✦</span>
);

const CARD_BUTTON = 'flex min-w-0 flex-1 items-center justify-center whitespace-nowrap py-3 md:py-5 border border-white/10 bg-white/5 text-white/80 hover:bg-white hover:text-black font-black transition-all duration-500 rounded-lg md:rounded-2xl';

const APPLY_TEXT = 'text-[10px] leading-[12px] md:text-[13px] md:leading-[15px] tracking-[0.1em] md:tracking-[0.2em]';

const StreamerCard = React.memo(({ streamer, postsState, onLoadPosts, isPinned, onTogglePin }) => {
  const [postsVisible, setPostsVisible] = useState(false);
  const isOvertime = streamer.isLive && streamer.duration >= 21600; // 6 hours
  const cardImage = streamer.isLive ? streamer.thumb : streamer.replay?.thumb || streamer.thumb;
  const cardTitle = streamer.isLive ? streamer.title : streamer.replay?.title || 'Recent replay unavailable';
  const cardHref = streamer.isLive
    ? liveUrl(streamer.id)
    : streamer.replay?.url || channelUrl(streamer.id);
  const buttonLabel = 'Connect';
  // 치지직은 게시글 목록 API를 아직 못 찾아서 오프라인 게시글 미리보기를 숲만 지원한다.
  const hasPosts = !isChzzkId(streamer.id);
  const showPosts = () => {
    if (!streamer.isLive && hasPosts) {
      setPostsVisible(true);
      onLoadPosts(streamer);
    }
  };
  const hidePosts = () => {
    if (!streamer.isLive) setPostsVisible(false);
  };
  const blurPosts = event => {
    if (!event.currentTarget.contains(event.relatedTarget)) hidePosts();
  };

  const cardContent = (
    <div className="relative bg-[#030303]">
      <div
        className="relative focus:outline-none"
        tabIndex={!streamer.isLive ? 0 : undefined}
        onMouseEnter={showPosts}
        onMouseLeave={hidePosts}
        onPointerEnter={showPosts}
        onClick={showPosts}
        onFocusCapture={showPosts}
        onBlur={blurPosts}
      >
        <div className="aspect-video w-full bg-[#0a0a0a] overflow-hidden relative border-b border-white/5">
          {cardImage ? (
            <img
              src={cardImage}
              alt={streamer.isLive ? 'live' : 'offline'}
              className={`w-full h-full transition-all duration-1000 ease-out ${
                streamer.isLive
                  ? 'object-cover grayscale group-hover:grayscale-0 group-hover:scale-110'
                  : 'object-cover opacity-70 grayscale group-hover:scale-105'
              }`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <img src={LOGO_SRC} alt="" className="w-1/3 h-auto opacity-20" />
            </div>
          )}
          {/* 왼쪽 위는 상태(시청자 수 / OFFLINE), 오른쪽 위는 고정 버튼 */}
          {!streamer.isLive && (
            <span className="absolute left-2 top-2 md:left-3 md:top-3 rounded-full border border-white/10 bg-black/70 px-2.5 py-1 text-[9px] md:text-[10px] font-black tracking-[0.25em] text-white/50">
              OFFLINE
            </span>
          )}
          {streamer.isLive && typeof streamer.viewer === 'number' && (
            <ThumbChip className="left-2 top-2 md:left-3 md:top-3">
              <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-red-600 align-middle" aria-hidden="true"></span>
              {streamer.viewer.toLocaleString()}명
            </ThumbChip>
          )}
          {streamer.passed && (
            <span className="absolute bottom-2 left-2 md:bottom-3 md:left-3 flex items-center gap-1 rounded-full border border-[#ffd97a]/40 bg-black/70 px-2 py-0.5 md:px-2.5 md:py-1 text-[9px] md:text-[11px] font-black text-[#ffe9a8]">
              <PassedStar />서류 합격
            </span>
          )}
        </div>
        {/* 오프라인 게시글 오버레이(z-20) 위에 떠야 호버 중에도 누를 수 있다 */}
        <button
          type="button"
          onClick={event => {
            event.stopPropagation();
            onTogglePin(streamer.id);
          }}
          aria-pressed={isPinned}
          aria-label={isPinned ? `${streamer.nick} 고정 해제` : `${streamer.nick} 맨 앞에 고정`}
          title={isPinned ? '고정 해제' : '맨 앞에 고정'}
          className={`absolute right-2 top-2 md:right-3 md:top-3 z-30 flex h-7 w-7 md:h-8 md:w-8 items-center justify-center rounded-full border backdrop-blur-sm transition-colors duration-300 ${
            isPinned
              ? 'border-white bg-white text-black'
              : 'border-white/15 bg-black/60 text-white/60 hover:border-white/50 hover:text-white'
          }`}
        >
          <StarIcon filled={isPinned} />
        </button>
        <div className="px-4 pb-3 pt-4 md:px-10 md:pb-6 md:pt-10">
          <div className="mb-2 md:mb-6 flex min-w-0 items-baseline justify-between gap-2 overflow-hidden">
            <h3 className="min-w-0 flex-1 truncate text-lg md:text-4xl font-black tracking-tighter font-planb">{streamer.nick}</h3>
            <span className="text-[10px] md:text-sm text-white/40 font-bold whitespace-nowrap flex-shrink-0">
              {[streamer.category, isChzzkId(streamer.id) && 'CHZZK'].filter(Boolean).join(' · ')}
            </span>
          </div>
          <div className={`h-[1px] w-8 md:w-12 mb-3 md:mb-8 transition-all duration-1000 ease-in-out ${
            streamer.isLive ? 'bg-white/30 group-hover:w-full' : 'bg-white/10'
          }`}></div>
          <div className="title-container h-5 md:h-8 flex items-center">
            <p className="title-text text-gray-400 text-[10px] md:text-sm font-medium italic opacity-80">
              "{cardTitle}"
            </p>
          </div>
        </div>
        {!streamer.isLive && hasPosts && <OfflinePostOverlay postsState={postsState} isVisible={postsVisible} />}
      </div>
      <div className="relative z-30 px-4 pb-4 pt-1 md:px-10 md:pb-10 md:pt-4">
        {/* 지원서가 있는 멤버(인턴 지망생)는 방송 중이면 Connect와 반씩, 오프라인이면 지원서만 보인다 */}
        <div className="flex gap-2 md:gap-3">
          {(streamer.isLive || !streamer.applyUrl) && (
            <a
              href={cardHref}
              target="_blank"
              rel="noreferrer"
              className={`${CARD_BUTTON} text-[8px] md:text-[10px] ${streamer.applyUrl ? 'tracking-normal' : 'tracking-[0.1em]'} md:tracking-[0.2em] uppercase font-planb`}
            >
              {buttonLabel}
            </a>
          )}
          {streamer.applyUrl && (
            <a
              href={streamer.applyUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`${streamer.nick} 지원서 보기`}
              className={`${CARD_BUTTON} ${APPLY_TEXT}`}
            >
              지원서
            </a>
          )}
        </div>
      </div>
    </div>
  );

  if (!streamer.isLive) {
    return (
      <div className="group w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#030303] shadow-2xl transition-all duration-500 ease-out hover:-translate-y-1">
        {cardContent}
      </div>
    );
  }

  if (isOvertime) {
    return (
      <div className="relative p-2">
        <ElectricBorder
          color="#7df9ff"
          speed={1}
          chaos={0.12}
          className="group w-full shadow-2xl"
          borderRadius={32}
        >
          <div className="h-full rounded-[inherit] overflow-hidden bg-[#030303]">
            {cardContent}
          </div>
        </ElectricBorder>
      </div>
    );
  }

  return (
    <StarBorder
      color="white"
      speed="10s"
      className="group w-full shadow-2xl"
    >
      {cardContent}
    </StarBorder>
  );
});

// 오프라인 인턴 지망생 카드: 썸네일 없이 절반 높이. 두 장을 쌓으면 방송 중 카드 한 장과 높이가 같다 (index.css의 .intern-grid)
const InternOfflineCard = React.memo(({ streamer, isPinned, onTogglePin }) => (
  <div className={`intern-off ${streamer.passed ? 'passed' : ''} flex h-full w-full flex-col overflow-hidden rounded-[1.5rem] md:rounded-[2rem] border border-white/10 bg-[#030303] px-4 pb-3 md:px-8 md:pb-7 shadow-2xl`}>
    {/* 카드 위쪽 끝과 버튼 사이의 한가운데에 놓는다 */}
    <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-4">
      <span className="relative flex-none">
        <Avatar key={streamer.avatar} url={streamer.avatar} name={streamer.nick} className="h-9 w-9 text-sm md:h-14 md:w-14 md:text-xl" />
        {streamer.passed && <PassedStar className="absolute -right-1 -top-1 text-sm md:text-xl" />}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-lg leading-6 md:text-3xl font-black tracking-tighter font-planb">{streamer.nick}</h3>
        <p className="truncate text-[8px] leading-3 md:mt-1 md:text-xs font-black tracking-normal md:tracking-[0.08em] text-white/40">
          OFFLINE · {isChzzkId(streamer.id) ? 'CHZZK' : 'SOOP'}
        </p>
      </div>
    </div>
    <div className="flex gap-2 md:gap-3">
      <a
        href={streamer.applyUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`${streamer.nick} 지원서 보기`}
        className={`${CARD_BUTTON} ${APPLY_TEXT}`}
      >
        지원서
      </a>
      <button
        type="button"
        onClick={() => onTogglePin(streamer.id)}
        aria-pressed={isPinned}
        aria-label={isPinned ? `${streamer.nick} 고정 해제` : `${streamer.nick} 맨 앞에 고정`}
        title={isPinned ? '고정 해제' : '맨 앞에 고정'}
        className={`flex w-[38px] md:w-[57px] flex-none items-center justify-center rounded-lg md:rounded-2xl border transition-colors duration-300 ${
          isPinned
            ? 'border-white bg-white text-black'
            : 'border-white/10 bg-white/5 text-white/60 hover:border-white/50 hover:text-white'
        }`}
      >
        <StarIcon filled={isPinned} />
      </button>
    </div>
  </div>
));

// 인턴 지망생 화면의 보기 버튼 4개를 한 상자에 묶은 것.
// floating이면 왼쪽 아래에 뜨는 2×2 정사각형, 아니면 제목 아래의 한 줄(4칸)
const InternViewPad = ({ items, floating = false }) => (
  <div
    role="group"
    aria-label="인턴 지망생 보기 설정"
    className={`grid gap-px overflow-hidden rounded-2xl border border-white/20 bg-white/20 shadow-2xl ${
      floating ? 'h-full w-full grid-cols-2 grid-rows-2' : 'w-full max-w-sm grid-cols-4'
    }`}
  >
    {items.map(({ key, active, onClick, icon, label, title }) => (
      <button
        key={key}
        type="button"
        onClick={onClick}
        aria-pressed={active}
        title={title}
        className={`flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-black leading-[1.2] transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#ffd97a] ${
          floating ? 'min-[1500px]:gap-1.5 min-[1500px]:text-[11px]' : 'h-16'
        } ${active ? 'bg-white text-black' : 'bg-[#0d0d0d] text-white hover:bg-white hover:text-black'}`}
      >
        <span className="flex h-3.5 items-center justify-center" aria-hidden="true">{icon}</span>
        <span>{label[0]}<br />{label[1]}</span>
      </button>
    ))}
  </div>
);

const PASSED_ICON = <span className="text-sm leading-none text-[#e0a92e]">✦</span>;
const NOT_PASSED_ICON = (
  <span className="relative text-sm leading-none opacity-70">
    ✦<span className="absolute left-1/2 top-1/2 h-[2px] w-[18px] -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-current"></span>
  </span>
);
const NEW_ICON = <span className="rounded bg-[#e5484d] px-1 text-[8px] leading-[13px] tracking-wider text-white">NEW</span>;
const LIST_ICON = (
  <span className="flex w-3.5 flex-col gap-[3px]">
    <span className="h-[2px] rounded-full bg-current"></span>
    <span className="h-[2px] rounded-full bg-current"></span>
    <span className="h-[2px] rounded-full bg-current"></span>
  </span>
);

// 인턴 지망생을 골라 보는 조건. 서로 겹칠 일이 없어 한 번에 하나만 켜진다
const INTERN_FILTERS = {
  passed: streamer => streamer.passed,
  notPassed: streamer => !streamer.passed,
  fresh: streamer => streamer.hasNewApply
};

const YoutubeIcon = () => (
  <svg viewBox="0 0 24 24" className="h-6 w-6 flex-none" aria-hidden="true">
    <rect x="1" y="4" width="22" height="16" rx="4.5" fill="#f03" />
    <path d="M10 8.5v7l6-3.5z" fill="#fff" />
  </svg>
);

// 펼친 상자를 바깥 클릭·포커스 이동·Esc로 닫는다. rootRef 안에는 여는 버튼도 들어 있어야 한다
const useDismiss = (open, setOpen, rootRef) => {
  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = event => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    const closeOnEscape = event => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      rootRef.current?.querySelector('button')?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open, setOpen, rootRef]);
};

// 링크가 하나면 바로 열고, 여러 개면 누를 때 목록을 펼친다 (유튜브 채널, 지원서)
// shape = 버튼 모양, itemIcon = 목록 각 줄 앞의 아이콘
const LinkButton = ({ links, name, title, countTitle, shape, className = '', itemIcon = null, children }) => {
  const [open, setOpen] = useState(false);
  const [upward, setUpward] = useState(false);
  const rootRef = React.useRef(null);
  const toggle = event => {
    // 화면 아래쪽에 자리가 부족하면 위로 펼친다 (한 줄 40px + 여백)
    const below = window.innerHeight - event.currentTarget.getBoundingClientRect().bottom;
    setUpward(below < links.length * 40 + 24);
    setOpen(current => !current);
  };
  useDismiss(open, setOpen, rootRef);

  if (links.length === 1) {
    return (
      <a href={links[0].url} target="_blank" rel="noreferrer" aria-label={name} title={title} className={`flex-none ${className} ${shape}`}>
        {children}
      </a>
    );
  }
  return (
    <span ref={rootRef} className={`relative flex-none ${className}`}>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={`${name} ${links.length}개`}
        title={`${countTitle} ${links.length}개`}
        className={`relative ${shape} ${open ? 'ring-1 ring-white/50' : ''}`}
      >
        {children}
        <span className="absolute -right-0.5 bottom-0 flex h-3 w-3 items-center justify-center rounded-full bg-white text-[8px] font-black leading-none text-black" aria-hidden="true">
          {links.length}
        </span>
      </button>
      {open && (
        <span className={`absolute right-0 ${upward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'} z-30 flex min-w-[7rem] flex-col overflow-hidden rounded-xl border border-white/20 bg-[#161616] py-1 shadow-2xl`}>
          {links.map(link => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              title={link.failed ? '불합격' : undefined}
              aria-label={link.failed ? `${link.label} (불합격)` : undefined}
              className={`flex items-center gap-2 whitespace-nowrap px-3 py-2 text-xs font-black transition-colors duration-200 hover:bg-white ${
                link.failed ? 'text-red-500 hover:text-red-600' : 'text-white/80 hover:text-black'
              }`}
            >
              {itemIcon}{link.label}
            </a>
          ))}
        </span>
      )}
    </span>
  );
};

// 인턴 지망생 통계. 명단(lib/roster.js)에서 바로 계산하므로 명단이 바뀌면 같이 바뀐다.
// 지원글은 불합격(failed) / 합격(합격자의 불합격 아닌 글) / 나머지는 대기로 나눠서 셋을 더하면 전체 글 수가 된다.
const INTERN_STATS = (() => {
  const members = Object.values(INTERN_MEMBERS);
  const chzzk = members.filter(member => isChzzkId(member.id)).length;
  const posts = members.flatMap(member => member.applies.map(post => (post.failed ? 'failed' : member.passed ? 'passed' : 'waiting')));
  const count = status => posts.filter(post => post === status).length;
  return {
    people: members.length,
    passedPeople: members.filter(member => member.passed).length,
    posts: posts.length,
    platforms: [
      { label: '치지직', value: chzzk, color: '#0ea872', icon: <img src="/chzzk-icon.png" alt="" className="h-5 w-5 rounded" /> },
      { label: '숲', value: members.length - chzzk, color: '#3987e5', icon: <img src="/soop-icon.png" alt="" className="h-5 w-5 rounded" /> }
    ],
    statuses: [
      { label: '대기중', value: count('waiting'), color: '#707070', icon: '…' },
      { label: '합격', value: count('passed'), color: '#c98500', icon: '✦' },
      { label: '반려', value: count('failed'), color: '#e5484d', icon: '✕' }
    ]
  };
})();

// 비율 막대 + 항목별 숫자
const StatGroup = ({ title, total, unit, items }) => (
  <section className="mt-5">
    <h3 className="flex items-baseline justify-between text-xs font-black text-white/60">
      <span>{title}</span>
      <span>{total}{unit}</span>
    </h3>
    <div className="mt-2 flex h-2 gap-[2px]" aria-hidden="true">
      {items.filter(item => item.value > 0).map(item => (
        <span key={item.label} title={`${item.label} ${item.value}${unit}`} className="rounded-[2px]" style={{ flexGrow: item.value, backgroundColor: item.color }}></span>
      ))}
    </div>
    <dl className="mt-3 flex flex-col gap-2">
      {items.map(item => (
        <div key={item.label} className="flex items-center gap-2 text-sm font-black">
          <span className="h-2.5 w-2.5 flex-none rounded-[3px]" style={{ backgroundColor: item.color }} aria-hidden="true"></span>
          <dt className="flex items-center gap-1.5 text-white/80">
            <span className="flex w-5 justify-center" aria-hidden="true">{item.icon}</span>{item.label}
          </dt>
          <dd className="ml-auto tabular-nums text-white">
            {item.value}{unit}
            <span className="ml-1.5 inline-block w-9 text-right text-xs text-white/50">{Math.round((item.value / total) * 100)}%</span>
          </dd>
        </div>
      ))}
    </dl>
  </section>
);

// 화면 오른쪽 끝에 붙은 통계 서랍. 누르면 버튼이 상자를 끌고 나오듯 같이 밀려 나온다.
// 화면 밖에 숨겨 두지 않고 너비를 0에서 늘려서, 휴대폰에서도 가로 스크롤이 생기지 않는다.
const InternStats = () => {
  const [open, setOpen] = useState(false);
  const rootRef = React.useRef(null);
  useDismiss(open, setOpen, rootRef);
  return (
    <div ref={rootRef} className="pointer-events-none fixed right-0 top-1/2 z-50 flex -translate-y-1/2 items-center">
      <button
        type="button"
        onClick={() => setOpen(current => !current)}
        aria-expanded={open}
        aria-label="인턴 지망생 통계"
        className="pointer-events-auto relative z-10 -mr-px flex w-7 flex-none flex-col items-center gap-1.5 rounded-l-xl border border-r-0 border-white/20 bg-[#111] py-3 text-[11px] font-black leading-tight text-white transition-colors duration-300 hover:bg-white hover:text-black md:w-10 md:gap-2 md:rounded-l-2xl md:py-4 md:text-xs"
      >
        <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
          <span className="h-1.5 w-[3px] rounded-sm bg-current"></span>
          <span className="h-3 w-[3px] rounded-sm bg-current"></span>
          <span className="h-2 w-[3px] rounded-sm bg-current"></span>
        </span>
        <span>통<br />계</span>
      </button>
      <div className={`overflow-hidden transition-[width,visibility] duration-500 ease-out motion-reduce:transition-none ${open ? 'visible w-[17rem]' : 'invisible w-0'}`}>
        <div role="dialog" aria-label="인턴 지망생 통계" className="pointer-events-auto max-h-[90vh] w-[17rem] overflow-y-auto rounded-l-2xl border border-r-0 border-white/20 bg-[#111] p-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-black text-white/60">신청자</p>
              <p className="mt-1 text-3xl font-black tracking-tight text-white">{INTERN_STATS.people}<span className="ml-0.5 text-sm text-white/60">명</span></p>
            </div>
            <div>
              <p className="text-xs font-black text-white/60"><span className="text-[#ffe08a]" aria-hidden="true">✦ </span>서류 합격생</p>
              <p className="mt-1 text-3xl font-black tracking-tight text-white">{INTERN_STATS.passedPeople}<span className="ml-0.5 text-sm text-white/60">명</span></p>
            </div>
          </div>
          <StatGroup title="방송 플랫폼" total={INTERN_STATS.people} unit="명" items={INTERN_STATS.platforms} />
          <StatGroup title="지원글 (재신청 포함)" total={INTERN_STATS.posts} unit="개" items={INTERN_STATS.statuses} />
        </div>
      </div>
    </div>
  );
};

// 인턴 지망생 "한눈에 보기": 사진 · 이름 · 채널(플랫폼 아이콘) · 지원서만 한 줄에 담은 목록
const InternOverview = React.memo(({ streamers }) => (
  <ul className="intern-overview grid grid-cols-1 gap-1.5 min-[860px]:grid-cols-2 md:gap-2 xl:grid-cols-3 xl:gap-x-4">
    {streamers.map(streamer => {
      const lastFailed = Boolean(streamer.applies[0]?.failed); // 가장 최근 글까지 불합격이면 버튼도 빨간색
      const platform = isChzzkId(streamer.id) ? { name: '치지직', icon: '/chzzk-icon.png' } : { name: '숲', icon: '/soop-icon.png' };
      return (
        <li key={streamer.id} className={`${streamer.passed ? 'passed' : ''} flex min-w-0 items-center gap-1.5 xl:gap-2.5 rounded-xl border border-white/10 bg-[#0a0a0a] py-1.5 pl-2 pr-2 transition-colors duration-300 hover:border-white/30`}>
          <Avatar key={streamer.avatar} url={streamer.avatar} name={streamer.nick} className="h-8 w-8 text-xs" />
          <span className="min-w-0 truncate text-sm font-black tracking-tight text-white">{streamer.nick}</span>
          {streamer.passed && <PassedStar className="-ml-1 flex-none text-sm" />}
          {streamer.isLive && (
            <span className="flex flex-none items-center gap-1 text-[9px] font-black tracking-wider text-red-500">
              <span className="h-1.5 w-1.5 rounded-full bg-red-600" aria-hidden="true"></span>LIVE
            </span>
          )}
          {/* 유튜브가 없는 사람도 플랫폼·지원서 버튼은 같은 자리에 온다 */}
          {streamer.youtube.length > 0 && (
            <LinkButton
              links={streamer.youtube}
              name={`${streamer.nick} 유튜브`}
              title="유튜브"
              countTitle="유튜브 채널"
              shape="flex h-8 w-7 items-center justify-center rounded-lg transition-colors duration-300 hover:bg-white/15"
              className="ml-auto"
              itemIcon={<YoutubeIcon />}
            >
              <YoutubeIcon />
            </LinkButton>
          )}
          <a
            href={streamer.isLive ? liveUrl(streamer.id) : channelUrl(streamer.id)}
            target="_blank"
            rel="noreferrer"
            aria-label={`${streamer.nick} ${platform.name} ${streamer.isLive ? '생방송' : '채널'}`}
            title={`${platform.name} ${streamer.isLive ? '생방송' : '채널'}`}
            className={`${streamer.youtube.length > 0 ? '' : 'ml-auto'} flex h-8 w-7 flex-none items-center justify-center rounded-lg transition-colors duration-300 hover:bg-white/15`}
          >
            <img src={platform.icon} alt="" className="h-6 w-6 rounded-md" />
          </a>
          <LinkButton
            links={streamer.applies}
            name={`${streamer.nick} 지원서 보기${lastFailed ? ' (불합격)' : ''}`}
            title={lastFailed ? '지원서 (불합격)' : '지원서'}
            countTitle="지원서"
            shape={`flex h-8 items-center rounded-lg border px-3 text-[11px] font-black transition-colors duration-300 hover:bg-white ${
              lastFailed
                ? 'border-red-500/40 bg-red-500/10 text-red-500 hover:text-red-600'
                : 'border-white/15 bg-white/5 text-white/80 hover:text-black'
            }`}
          >
            지원서
          </LinkButton>
        </li>
      );
    })}
  </ul>
));

// 화면 아래에 잠깐 떴다가 사라지는 안내. 뒤에 열어 둔 탭에서는 탭을 볼 때부터 시간을 잰다
const TOAST_DURATION = 6000;
const Toast = ({ onClose, children }) => {
  useEffect(() => {
    let timer;
    const start = () => {
      if (document.hidden || timer) return;
      timer = setTimeout(onClose, TOAST_DURATION);
    };
    start();
    document.addEventListener('visibilitychange', start);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', start);
    };
  }, [onClose]);
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-6 z-[60] flex justify-center md:bottom-10">
      <div role="status" className="toast pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/20 bg-[#1a1a1a] py-3 pl-5 pr-3 text-sm font-bold leading-snug text-white shadow-2xl">
        <span className="break-keep">{children}</span>
        <button type="button" onClick={onClose} aria-label="안내 닫기" className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white">✕</button>
      </div>
    </div>
  );
};

// 'main' = BIP 멤버(lib/roster.js GROUPS), 'interns' = 인턴 지망생(INTERN_GROUP).
// 목록마다 따로 받고, 지금 보고 있는 목록만 주기적으로 갱신한다.
const PROFILE_REFRESH = 600000;
const rosterParams = roster => (roster === 'main' ? undefined : { roster });

const App = () => {
  const [rosterKey, setRosterKey] = useState('main');
  const [statusesByRoster, setStatusesByRoster] = useState({ main: [], interns: null });
  const [offlinePostsById, setOfflinePostsById] = useState({});
  const [loading, setLoading] = useState(true);
  const [showAllMembers, setShowAllMembers] = useState(false); // BIP 멤버 화면의 LIVE NOW(false) / ALL(true)
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [internOverview, setInternOverview] = useState(true);
  const [internFilter, setInternFilter] = useState(null); // INTERN_FILTERS의 키. null이면 전원
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState(() => CATEGORY_OPTIONS.map(category => category.key));
  const [pinnedIds, setPinnedIds] = useState(readPinnedIds);
  const [autoSwitched, setAutoSwitched] = useState(false); // 방송 중인 멤버가 없어 인턴 화면으로 넘어왔다는 안내

  const internMode = rosterKey === 'interns';
  const rosterMembers = rosterOf(rosterKey);
  const streamerStatuses = statusesByRoster[rosterKey] || [];
  // 인턴 지망생은 LIVE NOW/ALL과 별개인 화면이라 항상 전원을 보여준다
  const showAllStreamers = internMode || showAllMembers;

  const togglePin = useCallback(id => {
    setPinnedIds(current => {
      const next = current.includes(id) ? current.filter(pinned => pinned !== id) : [...current, id];
      savePinnedIds(next);
      return next;
    });
  }, []);

  // 자주 바뀌는 값(/api/status)과 잘 안 바뀌는 값(/api/profiles)을 분리해서 받는다.
  // status는 1분, profiles는 10분 주기. 둘 다 요청 1회씩이라 스트리머가 늘어도 부담이 없다.
  const profilesRef = React.useRef({ main: {}, interns: {} });
  const profilesLoadedAt = React.useRef({ main: 0, interns: 0 });

  const merge = useCallback((list, roster) => {
    const cacheBust = Date.now();
    const members = rosterOf(roster);
    const profiles = profilesRef.current[roster] || {};
    return list.map(s => {
      const info = members[s.id] || {};
      const prof = profiles[s.id] || {};
      return {
        ...s,
        nick: info.name || s.nick || prof.nick || s.id,
        category: info.tag || '',
        applyUrl: info.applyUrl || '',
        applies: info.applies || [],
        youtube: info.youtube || [],
        passed: Boolean(info.passed),
        // 가장 최근 지원글의 결과가 아직 안 나온 사람 (새로 신청했거나 재신청한 사람)
        hasNewApply: Boolean(!info.passed && info.applies?.[0] && !info.applies[0].failed),
        avatar: prof.thumb || '',
        replay: prof.replay || null,
        // 라이브 썸네일만 매번 새로 받는다(응답 캐시는 살려야 하므로 여기서 붙인다).
        thumb: s.isLive && s.thumb ? `${s.thumb}?v=${cacheBust}` : prof.thumb || ''
      };
    });
  }, []);

  const loadProfiles = useCallback(async roster => {
    profilesLoadedAt.current[roster] = Date.now();
    try {
      const res = await axios.get('/api/profiles', { params: rosterParams(roster), timeout: 20000 });
      profilesRef.current[roster] = res.data?.profiles || {};
      setStatusesByRoster(current =>
        current[roster]?.length ? { ...current, [roster]: merge(current[roster], roster) } : current
      );
    } catch (e) {
      profilesLoadedAt.current[roster] = 0;
      console.error(e);
    }
  }, [merge]);

  const checkAllStatus = useCallback(async roster => {
    try {
      const res = await axios.get('/api/status', { params: rosterParams(roster), timeout: 15000 });
      const list = res.data?.streamers || [];
      if (list.length) setStatusesByRoster(current => ({ ...current, [roster]: merge(list, roster) }));
    } catch (e) {
      console.error(e);
      setStatusesByRoster(current => (current[roster] ? current : { ...current, [roster]: [] }));
    } finally {
      if (roster === 'main') setLoading(false);
    }
  }, [merge]);

  useEffect(() => {
    const refreshProfiles = () => {
      if (Date.now() - profilesLoadedAt.current[rosterKey] >= PROFILE_REFRESH) loadProfiles(rosterKey);
    };
    refreshProfiles();
    checkAllStatus(rosterKey);

    // 백그라운드 탭에서는 폴링하지 않는다. 열어두고 잊은 탭이 요청을 계속 쓰는 걸 막는다.
    const statusTimer = setInterval(() => {
      if (!document.hidden) checkAllStatus(rosterKey);
    }, 60000);
    const profileTimer = setInterval(() => {
      if (!document.hidden) refreshProfiles();
    }, PROFILE_REFRESH);

    // 탭으로 돌아오면 즉시 갱신해서 오래된 화면을 보여주지 않는다.
    const onVisibility = () => {
      if (!document.hidden) checkAllStatus(rosterKey);
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(statusTimer);
      clearInterval(profileTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [rosterKey, checkAllStatus, loadProfiles]);

  const liveStreamers = useMemo(() => {
    return streamerStatuses.filter(streamer => streamer.isLive);
  }, [streamerStatuses]);

  const displayedStreamers = useMemo(() => {
    return streamerStatuses
      .filter(streamer => (
        // 카테고리 메뉴는 BIP 멤버에만 적용된다
        (internMode || selectedCategories.includes(streamer.categoryKey)) &&
        (showAllStreamers || streamer.isLive) &&
        (!internMode || !internFilter || INTERN_FILTERS[internFilter](streamer))
      ))
      .sort((a, b) => {
        // 고정한 멤버가 항상 맨 앞, 그다음 라이브 우선(All 모드), 그다음 명단 순서
        const aPinned = pinnedIds.includes(a.id);
        if (aPinned !== pinnedIds.includes(b.id)) return aPinned ? -1 : 1;
        if (showAllStreamers && a.isLive !== b.isLive) return a.isLive ? -1 : 1;
        return (rosterMembers[a.id]?.order ?? 0) - (rosterMembers[b.id]?.order ?? 0);
      });
  }, [streamerStatuses, internMode, rosterMembers, selectedCategories, showAllStreamers, internFilter, pinnedIds]);

  // 게시판 조회도 서버로 옮긴다. 메뉴 수만큼 나가던 요청이 1회가 되고,
  // 응답은 엣지에서 5분간 캐시되므로 같은 스트리머를 여러 명이 열어도 원본은 한 번만 간다.
  const loadOfflinePosts = useCallback(async (streamer) => {
    if (!streamer || streamer.isLive) return;

    let alreadyHandled = false;
    setOfflinePostsById(current => {
      const status = current[streamer.id]?.status;
      if (status === 'loading' || status === 'loaded') {
        alreadyHandled = true;
        return current;
      }
      return { ...current, [streamer.id]: { status: 'loading', items: [] } };
    });
    if (alreadyHandled) return;

    try {
      const res = await axios.get('/api/posts', {
        params: { id: streamer.id },
        timeout: 10000
      });

      if (res.data?.failed) throw new Error('Failed to fetch posts');

      setOfflinePostsById(current => ({
        ...current,
        [streamer.id]: {
          status: 'loaded',
          items: (res.data?.posts || []).slice(0, 5).map(post => ({
            id: post.titleNo,
            title: post.title,
            content: post.title,
            url: post.url,
            regDate: post.regDate
          }))
        }
      }));
    } catch (e) {
      console.error(e);
      setOfflinePostsById(current => ({
        ...current,
        [streamer.id]: { status: 'error', items: [] }
      }));
    }
  }, []);

  const showAllFromOffline = useCallback(() => {
    setShowAllMembers(true);
  }, []);

  // 방송 중인 멤버가 없는 상태. 상태를 못 받아 목록이 빈 경우는 알 수 없는 것이므로 제외한다
  const mainOffline = statusesByRoster.main.length > 0 && !statusesByRoster.main.some(streamer => streamer.isLive);

  // LIVE NOW로 돌아가면 일정표도 닫는다 (달력 버튼은 ALL에서만 보인다).
  // 인턴 지망생 화면에서 누르면 그 화면을 끄고 LIVE NOW를 켠다.
  // 방송 중인 멤버가 없으면 바로 인턴 화면으로 되돌아오게 되므로 대신 ALL을 켠다.
  const toggleDisplayMode = useCallback(() => {
    setShowAllMembers(showAll => (internMode ? mainOffline : !showAll));
    setRosterKey('main');
    setScheduleOpen(false);
  }, [internMode, mainOffline]);

  const toggleSchedule = useCallback(() => {
    setScheduleOpen(open => !open);
  }, []);

  // 인턴 지망생 목록은 일정표·카테고리 메뉴가 없다
  const openInterns = useCallback(() => {
    setRosterKey('interns');
    setAutoSwitched(false); // 직접 들어온 것이면 안내를 띄우지 않는다
    setInternOverview(true); // 들어갈 때마다 한눈에 보기부터 보여준다
    setInternFilter(null);
    setScheduleOpen(false);
    setCategoryMenuOpen(false);
  }, []);
  const toggleInterns = useCallback(() => {
    if (!internMode) {
      openInterns();
      return;
    }
    if (mainOffline) setShowAllMembers(true);
    setRosterKey('main');
  }, [internMode, mainOffline, openInterns]);

  // LIVE NOW 화면인데 방송 중인 멤버가 없으면 인턴 화면으로 넘기고 안내를 띄운다.
  // 그리기 전에 바꿔야 오프라인 화면이 깜빡이지 않으므로 useLayoutEffect를 쓴다.
  React.useLayoutEffect(() => {
    if (loading || internMode || showAllMembers || !mainOffline) return;
    openInterns();
    setAutoSwitched(true);
  }, [loading, internMode, showAllMembers, mainOffline, openInterns]);
  const closeAutoSwitched = useCallback(() => setAutoSwitched(false), []);

  // 스크롤을 내린 채로 바꾸면 목록 길이가 달라져 엉뚱한 곳이 보이므로 목록 맨 위로 올린다
  const internTopRef = React.useRef(null);
  const scrollToInternTop = () => requestAnimationFrame(() => {
    const top = internTopRef.current;
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView();
  });
  const filterItem = (key, icon, label, title) => ({
    key, icon, label, title,
    active: internFilter === key,
    onClick: () => { setInternFilter(current => (current === key ? null : key)); scrollToInternTop(); }
  });
  const internViewItems = [
    filterItem('passed', PASSED_ICON, ['합격자만', '보기'], '서류 합격자만 보기'),
    filterItem('notPassed', NOT_PASSED_ICON, ['합격자', '제외'], '서류 합격자를 빼고 보기'),
    filterItem('fresh', NEW_ICON, ['신규', '지원글'], '아직 결과가 안 나온 지원글이 있는 사람만 보기'),
    {
      key: 'overview',
      icon: LIST_ICON,
      label: ['한눈에', '보기'],
      title: '목록으로 한눈에 보기',
      active: internOverview,
      onClick: () => { setInternOverview(on => !on); scrollToInternTop(); }
    }
  ];

  // 로고를 누르면 지금 방송 중인 멤버 중 한 명을 골라 새 탭으로 연다 (카테고리 필터와 무관).
  const openRandomLive = useCallback(() => {
    if (liveStreamers.length === 0) return;
    const pick = liveStreamers[Math.floor(Math.random() * liveStreamers.length)];
    window.open(liveUrl(pick.id), '_blank', 'noopener,noreferrer');
  }, [liveStreamers]);

  const toggleCategory = useCallback(categoryKey => {
    setSelectedCategories(current => (
      current.includes(categoryKey)
        ? current.filter(key => key !== categoryKey)
        : [...current, categoryKey]
    ));
  }, []);

  const toggleCategoryMenu = useCallback(() => {
    setCategoryMenuOpen(open => !open);
  }, []);

  const categoryFilter = (
    <CategoryFilter
      isOpen={categoryMenuOpen}
      selectedCategories={selectedCategories}
      onToggleMenu={toggleCategoryMenu}
      onToggleCategory={toggleCategory}
    />
  );
  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      {categoryFilter}
      <img src={LOGO_SRC} alt="BIP Entertainment" className="w-40 md:w-56 h-auto animate-pulse" />
    </div>
  );

  const internsLoading = internMode && statusesByRoster.interns === null;

  return (
    <div className="min-h-screen bg-black text-white font-sans overflow-x-hidden selection:bg-white selection:text-black">
      {!internMode && categoryFilter}
      {/* 넓은 화면에서는 왼쪽 아래에 떠 있어서 스크롤 중에도 누를 수 있다. 위치는 index.css의 .overview-float */}
      {internMode && (
        <div className="overview-float fixed z-50 hidden md:block"><InternViewPad items={internViewItems} floating /></div>
      )}
      {internMode && <InternStats />}
      {internMode && autoSwitched && (
        <Toast onClose={closeAutoSwitched}>현재 방송하는 멤버가 없어 인턴 지원자 화면으로 자동으로 변경되었습니다.</Toast>
      )}
      {!internMode && liveStreamers.length === 0 && !showAllStreamers ? (
        // [OFFLINE MODE] 멤버 상태를 받아오지 못했을 때만 보인다 (방송 중인 멤버가 없으면 인턴 화면으로 넘어간다)
        <div className="h-screen flex flex-col items-center justify-center px-6">
          <div className="scale-90 md:scale-100">
            <GlitteringLogo />
          </div>
          <div className="mt-20 md:mt-32 flex flex-col items-center gap-6">
            <div className="h-[1px] w-16 md:w-24 bg-white/20"></div>
            <button
              type="button"
              onClick={showAllFromOffline}
              className="text-white tracking-[1em] md:tracking-[1.5em] text-lg md:text-2xl font-black animate-pulse uppercase text-center leading-relaxed transition-opacity hover:opacity-70"
            >
              Currently<br className="md:hidden" /> Offline
            </button>
            <div className="h-[1px] w-16 md:w-24 bg-white/20"></div>
          </div>
        </div>
      ) : (
        // [LIVE MODE]
        <div className="max-w-7xl mx-auto p-4 md:p-16">
          <div className="flex flex-col md:flex-row justify-between items-center mb-12 md:mb-24 gap-8 md:gap-12 pb-8 md:pb-[124px] border-b border-white/5 text-center md:text-left">
            <button
              type="button"
              onClick={openRandomLive}
              disabled={liveStreamers.length === 0}
              aria-label="방송 중인 멤버 중 랜덤으로 보기"
              title="랜덤 라이브 보기"
              className="md:translate-y-[60px] transition-opacity duration-300 hover:opacity-80 disabled:cursor-default disabled:hover:opacity-100"
            >
              <GlitteringLogo sizeClass="w-[200px] md:w-[300px]" />
            </button>
            {/* 넓은 화면에서는 LIVE NOW만 배치에 참여해 원래 자리를 지키고, MULTI VIEW는 그 바로 아래에 띄워 둔다.
                좁은 화면(세로 배치)에서는 LIVE NOW 아래에 그대로 쌓인다. 달력 버튼은 ALL일 때만 LIVE NOW 왼쪽에 붙는다. */}
            <div className="relative flex flex-col items-center gap-3 md:block">
            <div className="flex items-center gap-3">
            {showAllStreamers && !internMode && (
              <button
                type="button"
                onClick={toggleSchedule}
                aria-pressed={scheduleOpen}
                aria-label={scheduleOpen ? '방송 카드로 돌아가기' : '주간 방송 일정 보기'}
                title={scheduleOpen ? '카드 보기' : '주간 방송 일정'}
                className={`flex h-[52px] w-[52px] flex-none items-center justify-center rounded-full border backdrop-blur-md transition-colors duration-300 md:h-[58px] md:w-[58px] ${
                  scheduleOpen
                    ? 'border-white bg-white text-black'
                    : 'border-white/20 bg-white/5 text-white hover:bg-white hover:text-black'
                }`}
              >
                <CalendarIcon />
              </button>
            )}
            <button
              type="button"
              onClick={toggleDisplayMode}
              aria-pressed={showAllMembers && !internMode}
              aria-label={internMode || showAllMembers ? 'Show live streamers' : 'Show all streamers'}
              className="relative flex h-[52px] w-44 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/5 px-6 backdrop-blur-md transition-colors duration-300 hover:bg-white hover:text-black md:h-[58px] md:w-60"
            >
              <span className={`absolute inline-flex items-center justify-center gap-3 text-xs md:text-sm font-black tracking-[0.4em] md:tracking-[0.6em] uppercase transition-all duration-500 ${
                showAllMembers && !internMode ? '-translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
              }`}>
                <span className="h-2 w-2 rounded-full bg-red-600 animate-ping md:h-2.5 md:w-2.5" aria-hidden="true"></span>
                <span>Live Now</span>
              </span>
              <span className={`absolute text-xs md:text-sm font-black tracking-[0.6em] md:tracking-[0.8em] uppercase transition-all duration-500 ${
                showAllMembers && !internMode ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
              }`}>
                All
              </span>
            </button>
            </div>
            {/* 넓은 화면에서는 LIVE NOW 아래에 인턴 지망생, 그 아래에 MULTI VIEW를 띄워 둔다 */}
            <div className="flex flex-col items-center gap-4 md:absolute md:right-0 md:top-full md:mt-4">
            <InternButton active={internMode} onClick={toggleInterns} />
            {/* 멀티뷰는 별도 페이지(multiview.html). 지금 방송 중인 멤버를 최대 4명까지 한 화면에 띄운다. 넓은 화면에서만 보인다. */}
            <a
              href="multiview.html"
              className="hidden h-[52px] w-44 items-center justify-center gap-2.5 whitespace-nowrap rounded-full md:flex border border-white/20 bg-white/5 px-4 text-xs font-black uppercase tracking-[0.25em] backdrop-blur-md transition-colors duration-300 hover:bg-white hover:text-black md:h-[58px] md:w-60 md:gap-3 md:text-sm md:tracking-[0.4em]"
            >
              <span className="grid grid-cols-2 gap-[2px]" aria-hidden="true">
                <span className="h-1.5 w-1.5 rounded-[1px] bg-current"></span>
                <span className="h-1.5 w-1.5 rounded-[1px] bg-current"></span>
                <span className="h-1.5 w-1.5 rounded-[1px] bg-current"></span>
                <span className="h-1.5 w-1.5 rounded-[1px] bg-current"></span>
              </span>
              <span>Multi View</span>
            </a>
            </div>
            </div>
          </div>
          
          {/* 모바일에서 grid-cols-2 적용 */}
          {internMode && (
            <div ref={internTopRef} className="mb-8 md:mb-14 flex scroll-mt-8 flex-col items-center gap-4">
              {/* 넓은 화면에서는 제목을 가운데에 그대로 두고 안내만 오른쪽에 붙인다 */}
              <div className="relative flex items-center gap-2 whitespace-nowrap">
                <p className="intern-heading text-center text-xs md:text-sm font-black tracking-[0.2em] md:tracking-[0.8em]">
                  ✦ INTERN CANDIDATES ✦
                </p>
                <p className="flex items-center gap-1 md:gap-1.5 text-[11px] md:text-xs font-black text-[#ffe9a8] md:absolute md:left-full md:ml-3">
                  <span className="passed-star" aria-hidden="true">✦</span>서류 합격
                </p>
              </div>
              <div className="flex w-full justify-center md:hidden"><InternViewPad items={internViewItems} /></div>
            </div>
          )}
          {showAllStreamers && scheduleOpen && !internMode ? (
            <WeeklySchedule streamers={statusesByRoster.main} selectedCategories={selectedCategories} />
          ) : displayedStreamers.length === 0 ? (
            <div className="flex min-h-[40vh] flex-col items-center justify-center gap-6 text-center">
              <div className="h-[1px] w-16 md:w-24 bg-white/20"></div>
              <p className={`text-white/70 tracking-[0.4em] md:tracking-[0.8em] text-sm md:text-lg font-black uppercase leading-relaxed ${internsLoading ? 'animate-pulse' : ''}`}>
                {internsLoading ? 'Loading' : internMode && internFilter && streamerStatuses.length > 0 ? (
                  '해당하는 지원자가 없어요'
                ) : internMode ? (
                  <>Interns<br className="md:hidden" /> Unavailable</>
                ) : (
                  <>{showAllStreamers ? 'No Selected Categories' : 'Selected'}<br className="md:hidden" /> {showAllStreamers ? 'Visible' : 'Categories Offline'}</>
                )}
              </p>
              <div className="h-[1px] w-16 md:w-24 bg-white/20"></div>
            </div>
          ) : internMode && internOverview ? (
            <InternOverview streamers={displayedStreamers} />
          ) : (
          <div className={internMode ? 'intern-grid-box' : undefined}>
          <div className={`grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-14 transition-all duration-500 ease-out ${internMode ? 'intern-grid' : ''}`}>
            {displayedStreamers.map(streamer => (
              internMode && !streamer.isLive ? (
                <InternOfflineCard
                  key={streamer.id}
                  streamer={streamer}
                  isPinned={pinnedIds.includes(streamer.id)}
                  onTogglePin={togglePin}
                />
              ) : (
                <StreamerCard
                  key={streamer.id}
                  streamer={streamer}
                  postsState={offlinePostsById[streamer.id]}
                  onLoadPosts={loadOfflinePosts}
                  isPinned={pinnedIds.includes(streamer.id)}
                  onTogglePin={togglePin}
                />
              )
            ))}
          </div>
          </div>
          )}
        </div>
      )}
    </div>
  );
};

export default App;
