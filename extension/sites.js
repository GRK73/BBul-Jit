// 쿠키 사본을 만들어 주고 숲 프레임을 이어 줄 멀티뷰 사이트. 여기 맞지 않는 페이지의 요청은 모두 거절한다.
// 패턴이 아니라 정확한 주소만 적는다(vercel.app 주소는 누구나 비슷하게 만들 수 있어서 패턴은 위험하다).
const ALLOWED_TOP_LEVEL = [/^https:\/\/planb-livecheck\.vercel\.app$/];

// eslint-disable-next-line no-unused-vars
const isAllowedOrigin = origin => ALLOWED_TOP_LEVEL.some(re => re.test(origin));
