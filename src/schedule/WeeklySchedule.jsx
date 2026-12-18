import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import { GROUPS } from '../../lib/roster';
import { liveUrl } from '../../lib/platform';
import { DAY, WEEK, MAX_WEEKS_BACK, kstDate, weekStartOf, formatWeek } from '../../lib/week';
import { barStyle } from './barStyles';
import './schedule.css';

const DAY_NAMES = ['월', '화', '수', '목', '금', '토', '일'];
const WEEKDAY_OF = ['일', '월', '화', '수', '목', '금', '토']; // getUTCDay() 순서

const pad = n => String(n).padStart(2, '0');
const hm = ms => {
  const d = kstDate(ms);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};
const md = ms => {
  const d = kstDate(ms);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
};
const mdw = ms => `${md(ms)}(${WEEKDAY_OF[kstDate(ms).getUTCDay()]})`;
const sameDay = (a, b) => weekStartOf(a) === weekStartOf(b) && kstDate(a).getUTCDay() === kstDate(b).getUTCDay();

const formatRange = (start, end) =>
  sameDay(start, end) ? `${mdw(start)} ${hm(start)} ~ ${hm(end)}` : `${mdw(start)} ${hm(start)} ~ ${mdw(end)} ${hm(end)}`;

const formatLength = ms => {
  const minutes = Math.max(0, Math.round(ms / 60000));
  return `${Math.floor(minutes / 60)}시간 ${pad(minutes % 60)}분`;
};

const weekTitle = weekStart => {
  const start = kstDate(weekStart);
  const end = kstDate(weekStart + WEEK - DAY);
  return `${start.getUTCFullYear()}.${pad(start.getUTCMonth() + 1)}.${pad(start.getUTCDate())} – ${pad(end.getUTCMonth() + 1)}.${pad(end.getUTCDate())}`;
};

// 3시간 간격 눈금 (0시는 요일 경계선이 대신한다)
const TICKS = [];
for (let day = 0; day < 7; day++) {
  for (let hour = 3; hour < 24; hour += 3) TICKS.push({ key: `${day}-${hour}`, hour, left: ((day * 24 + hour) / 168) * 100 });
}

const Arrow = ({ flip }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={flip ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'} />
  </svg>
);

const WeeklySchedule = ({ streamers, selectedCategories }) => {
  const [now, setNow] = useState(Date.now);
  const thisWeek = weekStartOf(now);
  const [weekStart, setWeekStart] = useState(thisWeek);
  const [weeks, setWeeks] = useState({}); // "2026-12-14" → { status, members, failed }
  const [active, setActive] = useState(null); // 말풍선을 띄운 막대 { key, session, rect, pinned }
  const gridRef = useRef(null);
  const hideTimer = useRef(null);

  const weekKey = formatWeek(weekStart);
  const weekState = weeks[weekKey];
  const isThisWeek = weekStart === thisWeek;
  const oldestWeek = thisWeek - MAX_WEEKS_BACK * WEEK;

  // "지금" 선과 라이브 막대 끝을 1분마다 옮긴다
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const load = useCallback(async (start, { force = false } = {}) => {
    const key = formatWeek(start);
    let skip = false;
    setWeeks(current => {
      const status = current[key]?.status;
      if (!force && (status === 'loading' || status === 'loaded')) {
        skip = true;
        return current;
      }
      return { ...current, [key]: { ...current[key], status: 'loading' } };
    });
    if (skip) return;
    try {
      const res = await axios.get('/api/schedule', { params: { week: key }, timeout: 20000 });
      setWeeks(current => ({
        ...current,
        [key]: { status: 'loaded', members: res.data?.members || {}, failed: res.data?.failed || [], loadedAt: Date.now() }
      }));
    } catch (e) {
      console.error(e);
      setWeeks(current => ({ ...current, [key]: { ...current[key], status: 'error' } }));
    }
  }, []);

  useEffect(() => {
    load(weekStart);
  }, [load, weekStart]);

  // 이번 주는 다시보기가 계속 올라오므로 10분마다 다시 받는다
  useEffect(() => {
    if (!isThisWeek) return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) load(weekStart, { force: true });
    }, 600000);
    return () => clearInterval(timer);
  }, [isThisWeek, load, weekStart]);

  // 주가 바뀌면 이번 주는 "지금" 근처로, 지난 주는 월요일부터 보이게 스크롤한다
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const lane = grid.querySelector('.sched-days');
    if (!lane) return;
    if (weekStart === weekStartOf(Date.now())) {
      const x = lane.offsetLeft + ((Date.now() - weekStart) / WEEK) * lane.offsetWidth;
      grid.scrollLeft = Math.max(0, x - grid.clientWidth * 0.7);
    } else {
      grid.scrollLeft = 0;
    }
    setActive(null);
  }, [weekStart]);

  // 지금 방송 중인 멤버는 /api/status의 경과 시간으로 막대를 이어 그린다
  const liveStarts = useMemo(() => {
    const map = {};
    const at = Date.now();
    streamers.forEach(s => {
      if (s.isLive) map[s.id] = { start: at - (Number(s.duration) || 0) * 1000, title: s.title || '' };
    });
    return map;
  }, [streamers]);

  const groups = useMemo(
    () => GROUPS.filter(group => selectedCategories.includes(group.key)),
    [selectedCategories]
  );

  const weekEnd = weekStart + WEEK;
  const toLeft = ms => (Math.min(Math.max(ms, weekStart), weekEnd) - weekStart) / WEEK * 100;

  const sessionsOf = id => {
    const list = (weekState?.members?.[id] || []).map(s => ({ ...s, live: false }));
    if (isThisWeek && liveStarts[id]) {
      const { start, title } = liveStarts[id];
      list.push({ start, end: Math.max(now, start), title, url: liveUrl(id), live: true });
    }
    return list;
  };

  // 말풍선: 마우스를 올리면 뜨고, 누르면 고정된다(휴대폰). 말풍선으로 마우스를 옮길 시간을 조금 준다.
  const cancelHide = () => clearTimeout(hideTimer.current);
  const scheduleHide = () => {
    cancelHide();
    hideTimer.current = setTimeout(() => setActive(current => (current?.pinned ? current : null)), 160);
  };
  const showTip = (key, session, element, pinned = false) => {
    cancelHide();
    setActive(current => {
      if (pinned && current?.key === key && current.pinned) return null;
      return { key, session, rect: element.getBoundingClientRect(), pinned };
    });
  };

  useEffect(() => {
    if (!active?.pinned) return undefined;
    const close = event => {
      if (!event.target.closest?.('.sched-tip, .sched-bar')) setActive(null);
    };
    const onKey = event => event.key === 'Escape' && setActive(null);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [active?.pinned]);

  // 화면이 움직이면 말풍선 위치가 어긋나므로 닫는다
  useEffect(() => {
    if (!active) return undefined;
    const close = () => setActive(null);
    window.addEventListener('scroll', close, { passive: true });
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close);
      window.removeEventListener('resize', close);
    };
  }, [active]);

  useEffect(() => () => clearTimeout(hideTimer.current), []);

  const tip = active && (() => {
    const { session, rect } = active;
    const width = Math.min(260, window.innerWidth - 16);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    const below = rect.bottom + 8;
    const style = below + 130 > window.innerHeight
      ? { left, bottom: window.innerHeight - rect.top + 8 }
      : { left, top: below };
    return (
      <div className="sched-tip" style={style} role="tooltip" onMouseEnter={cancelHide} onMouseLeave={scheduleHide}>
        <b>{session.title || '제목 없음'}</b>
        <span>{session.live ? `${mdw(session.start)} ${hm(session.start)} ~ 지금` : formatRange(session.start, session.end)}</span>
        <span>
          {formatLength(session.end - session.start)}
          {session.live && <span className="live"> · 방송 중</span>}
        </span>
        <a href={session.url} target="_blank" rel="noreferrer">{session.live ? '방송 보러 가기 ↗' : '다시보기 보기 ↗'}</a>
      </div>
    );
  })();

  const loading = !weekState || (weekState.status === 'loading' && !weekState.members);
  const failedIds = weekState?.failed || [];
  const nowLeft = isThisWeek ? toLeft(now) : null;

  return (
    <section className="sched" aria-label="주간 방송 일정">
      <div className="sched-nav">
        <button
          type="button"
          className="sched-arrow"
          onClick={() => setWeekStart(start => start - WEEK)}
          disabled={weekStart <= oldestWeek}
          aria-label="지난주"
        >
          <Arrow />
        </button>
        <span className="sched-range">{weekTitle(weekStart)}</span>
        <button
          type="button"
          className="sched-arrow"
          onClick={() => setWeekStart(start => start + WEEK)}
          disabled={weekStart >= thisWeek}
          aria-label="다음 주"
        >
          <Arrow flip />
        </button>
        {!isThisWeek && (
          <button type="button" className="sched-thisweek" onClick={() => setWeekStart(thisWeek)}>
            이번 주
          </button>
        )}
        {loading && <span className="sched-status">불러오는 중...</span>}
        {weekState?.status === 'error' && (
          <span className="sched-status">
            일정을 불러오지 못했어요
            <button type="button" onClick={() => load(weekStart, { force: true })}>다시 시도</button>
          </span>
        )}
        {isThisWeek && (
          <span className="sched-legend">
            <i aria-hidden="true"></i>빨간 테두리 = 지금 방송 중
          </span>
        )}
      </div>

      {groups.length === 0 ? (
        <div className="flex min-h-[30vh] items-center justify-center text-center text-sm font-black uppercase tracking-[0.4em] text-white/60">
          No Selected Categories
        </div>
      ) : (
        <div className="sched-grid" ref={gridRef} onScroll={() => active && setActive(null)}>
          <div className="sched-canvas">
            <div className="sched-headrow">
              <div className="sched-who"></div>
              <div className="sched-days">
                {DAY_NAMES.map((name, index) => {
                  const dayStart = weekStart + index * DAY;
                  const today = now >= dayStart && now < dayStart + DAY;
                  return (
                    <div key={name} className={`sched-day${today ? ' is-today' : ''}`}>
                      <span className="sched-day-label">
                        <b>{name}</b>
                        <span>{md(dayStart)}</span>
                      </span>
                    </div>
                  );
                })}
                {TICKS.map(tick => (
                  <span key={tick.key} className="sched-tick" style={{ left: `${tick.left}%` }}>{tick.hour}시</span>
                ))}
              </div>
            </div>

            <div className="sched-body">
              <div className="sched-guides">
                {TICKS.map(tick => <div key={tick.key} className="sched-hour" style={{ left: `${tick.left}%` }} />)}
                {[1, 2, 3, 4, 5, 6].map(day => <div key={day} className="sched-dayline" style={{ left: `${(day / 7) * 100}%` }} />)}
                {nowLeft !== null && (
                  <div className="sched-now" style={{ left: `${nowLeft}%` }}>
                    <span>지금 {hm(now)}</span>
                  </div>
                )}
              </div>

              {groups.map(group => (
                <React.Fragment key={group.key}>
                  <div className="sched-group"><span>{group.label}</span></div>
                  {group.members.map(member => {
                    const sessions = sessionsOf(member.id).filter(s => s.end > weekStart && s.start < weekEnd);
                    const failed = failedIds.includes(member.id);
                    return (
                      <div key={member.id} className="sched-row">
                        <div className="sched-who" title={member.name}>
                          <span>{member.name}</span>
                          {member.tag && <em>{member.tag}</em>}
                        </div>
                        <div className="sched-lane">
                          {sessions.map((session, index) => {
                            const key = `${member.id}-${index}-${session.start}`;
                            const left = toLeft(session.start);
                            const width = toLeft(session.end) - left;
                            const classes = ['sched-bar'];
                            if (session.start < weekStart) classes.push('cut-start');
                            if (session.end > weekEnd) classes.push('cut-end');
                            if (session.live) classes.push('is-live');
                            if (active?.key === key) classes.push('is-active');
                            return (
                              <button
                                key={key}
                                type="button"
                                className={classes.join(' ')}
                                style={{ left: `${left}%`, width: `${width}%`, background: barStyle(member.id) }}
                                aria-label={`${member.name} ${session.live ? '방송 중' : formatRange(session.start, session.end)}`}
                                onMouseEnter={event => showTip(key, session, event.currentTarget)}
                                onMouseLeave={scheduleHide}
                                onFocus={event => showTip(key, session, event.currentTarget)}
                                onBlur={scheduleHide}
                                onClick={event => showTip(key, session, event.currentTarget, true)}
                              />
                            );
                          })}
                          {sessions.length === 0 && !loading && (
                            <span className="sched-empty">
                              {failed ? '불러오기 실패' : isThisWeek ? '이번 주 방송 없음' : '방송 없음'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      )}
      {groups.length > 0 && (
        <p className="sched-hint">← 좌우로 스크롤해서 다른 요일 보기 → · 막대를 누르면 방송 정보가 나와요</p>
      )}
      {tip}
    </section>
  );
};

export default WeeklySchedule;
