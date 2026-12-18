// 주간 일정표에서 멤버마다 쓰는 막대 디자인. 값은 CSS background 그대로다.
// 여기 없는 멤버는 기본 흰색 막대로 나온다. (키는 lib/roster.js의 멤버 id)

const svg = (width, height, body) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">${body}</svg>`
  )}")`;

// 가로 줄무늬. bands = [시작%, 끝%, 색] (위에서부터)
const stripes = (base, ...bands) => {
  const stops = [`${base} 0%`];
  bands.forEach(([from, to, color]) => {
    stops.push(`${base} ${from}%`, `${color} ${from}%`, `${color} ${to}%`, `${base} ${to}%`);
  });
  stops.push(`${base} 100%`);
  return `linear-gradient(180deg, ${stops.join(', ')})`;
};

// 무늬 한 칸을 가로로만 반복한다
const tile = (image, width) => `${image} 0 0 / ${width}px 100% repeat-x`;

const FIRE = svg(20, 18,
  '<rect width="20" height="18" fill="#c81e1a"/>' +
  '<path d="M0 18C2.5 12 2 9 5 3.5C6 9 8.5 10 10 5.5C11.5 10 14 11 15 2.5C17 9 20 12 20 18Z" fill="#ff7a1a"/>' +
  '<path d="M2.5 18C4 14.5 5 12.5 6 9.5C7 13 9 14 10 11C11 14 13 14 15 8.5C16 13 17.5 15 17.5 18Z" fill="#ffd23f"/>'
);

const WAVE = svg(24, 18,
  '<rect width="24" height="18" fill="#1d5fc2"/>' +
  '<path d="M0 8Q6 3 12 8T24 8V18H0Z" fill="#3d8de8"/>' +
  '<path d="M0 12Q6 8 12 12T24 12V18H0Z" fill="#2a74d6"/>' +
  '<path d="M0 8Q6 3 12 8T24 8" fill="none" stroke="#d7efff" stroke-width="1.4"/>'
);

const LEOPARD = svg(28, 18,
  '<rect width="28" height="18" fill="#dba45a"/>' +
  '<g fill="#c27d33"><ellipse cx="6" cy="5" rx="3" ry="2.4"/><ellipse cx="19" cy="11" rx="3.2" ry="2.6"/><ellipse cx="9" cy="14.5" rx="2.4" ry="2"/></g>' +
  '<g fill="none" stroke="#2e1a0c" stroke-width="1.5" stroke-linecap="round">' +
  '<path d="M3.2 4.5A3 2.6 0 0 1 8 2.8M8.8 5.6A3 2.6 0 0 1 4.5 7.8"/>' +
  '<path d="M16 10.5A3.3 2.8 0 0 1 21 8.4M22.2 11.5A3.3 2.8 0 0 1 17.4 13.9"/>' +
  '<path d="M6.8 14.2A2.4 2.1 0 0 1 10.6 12.8"/></g>' +
  '<g fill="#2e1a0c"><circle cx="14" cy="4" r="1.1"/><circle cx="25" cy="3.5" r="1"/><circle cx="25.5" cy="15.5" r="1.1"/><circle cx="1.5" cy="12" r="0.9"/></g>'
);

export const DEFAULT_BAR = 'rgba(255, 255, 255, 0.85)';

export const BAR_STYLES = {
  // PLANB
  bver99: '#f1b368', // 빕어
  '9wang2': '#6a4a94', // 크앙희: 약간 어두운 보라
  // IDOL
  ch1ch1r0: stripes('#2fbf5b', [58, 70, '#e02424']), // 찌로: 초록 + 중간보다 약간 아래 빨간 선
  hobal115end: stripes('#8f5ce0', [26, 36, '#2f7bff'], [62, 72, '#d9c6ff']), // 호발: 보라 + 위 파랑 선 + 아래 연보라 선
  // MCN
  yumroro: stripes('#ffffff', [22, 42, '#9be34a']), // 윰로로: 흰색 + 중간보다 약간 위 굵은 연두 선
  swcmnb67: '#8c8c8c', // 공도리: 회색
  runna11: '#3fb1ff', // 룬나: 밝은 파랑
  marihema: '#ffd83a', // 마리히: 노랑
  gome02: '#55249e', // 밤문: 호발보다 진한 보라
  yonakayo05: 'linear-gradient(180deg, #000 0 50%, #fff 50% 100%)', // 요나카: 위 검정, 아래 흰색
  whtndus0830: 'linear-gradient(90deg, #ff6fae, #ffffff)', // 쪼아나: 핑크 → 흰색
  bluejin0129: '#2b7a4b', // 지오: 약간 어두운 녹색
  zzeogoo: '#f5d6a6', // 햄쩌구: 빕어보다 밝은 아이보리
  dokg531: '#fbefd9', // 독쥐: 햄쩌구보다 더 밝은 아이보리
  pyo32o: tile(LEOPARD, 28), // 표표표3: 표범무늬
  mika35: '#75b5d1', // 미카는미카
  kkyren: tile(FIRE, 20), // 키렌: 빨강 메인 불꽃
  taeyu8731: tile(WAVE, 24), // 태유: 파랑 메인 파도
  // SSS
  vmsystem: '#ffffff', // 서스스_공식: 흰색
  daniyan1030: '#1f4fae', // 다니얀: 약간 진한 파랑
  '9dc2f676ede9b24914a67f8cd51cd23b': '#000000' // 한세현: 완전 검정
};

export const barStyle = id => BAR_STYLES[id] || DEFAULT_BAR;
