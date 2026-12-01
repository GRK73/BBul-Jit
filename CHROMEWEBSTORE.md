# Chrome Web Store Listing — PLAN.B 멀티뷰 로그인 도우미

> Last Updated: 2026-12-01
>
> 확장 소스는 `extension/` 폴더다. 스토어용 ZIP은 `extension/` 안의 파일만 묶는다(이 문서·저장소 파일은 넣지 않는다).
> 제출 전에 멀티뷰(이 브랜치)를 `main`에 합쳐 운영 주소(planb-livecheck.vercel.app)에 배포해야 한다 —
> 확장은 운영 주소에서만 동작하고, 개인정보처리방침 주소도 운영 주소에 있다.

## Store Listing

**Extension Name** [REQUIRED]
PLAN.B 멀티뷰 로그인 도우미

**Short Description** [REQUIRED]
PLAN.B 멀티뷰에서 여러 숲(SOOP) 방송을 내 계정으로 로그인한 채 보고, 방송마다 채팅도 함께 볼 수 있게 해 줍니다.

**Detailed Description** [REQUIRED]
PLAN.B 멀티뷰(planb-livecheck.vercel.app)에서 최대 4개의 숲(SOOP) 방송을 한 화면에 띄울 때, 각 방송을 내 숲 계정으로 로그인한 상태로 보고 채팅도 함께 볼 수 있게 해 줍니다.

여러 방송을 한 화면에 띄우면 브라우저 보안 규칙 때문에 각 방송이 비로그인 상태로 열리고 채팅도 볼 수 없습니다. 이 확장을 설치하면 이미 숲에 로그인한 상태가 멀티뷰 안의 방송과 채팅에 그대로 이어집니다.
- 멀티뷰 안의 방송이 내 계정(본인확인 상태 포함)으로 열립니다.
- 오른쪽 채팅창에서 방송마다 채팅을 보고 쓸 수 있습니다(Alt+1~4로 바로 전환하고 바로 입력).
- 방송 칸에는 플레이어만 깔끔하게 보입니다.
- 광고나 로딩이 끝나 방송이 나오기 시작하면 채팅이 열리고, 화면 모드를 바꿔 채팅이 끊기면 다시 연결합니다.

사용 방법
1. 숲(sooplive.com)에 평소처럼 로그인합니다.
2. PLAN.B 멀티뷰(https://planb-livecheck.vercel.app/multiview.html)를 엽니다. 툴바의 확장 아이콘을 눌러도 바로 열립니다.
3. LIVE 목록에서 볼 방송을 고르면, 로그인된 상태로 방송과 채팅이 열립니다.

개인정보
이 확장은 어떤 정보도 외부로 보내지 않습니다. 숲 로그인 정보는 내 브라우저 안에서만 PLAN.B 멀티뷰용으로 복사되며, 다른 사이트나 확장 개발자를 포함해 누구에게도 전달되지 않습니다. 숲에서 로그아웃하면 멀티뷰의 로그인 상태도 바로 해제됩니다.

이 확장은 숲(SOOP)과 관련이 없는 비공식 도구입니다.

**Category** [REQUIRED]
Social & Communication

**Single Purpose** [REQUIRED]
PLAN.B 멀티뷰 안에 띄운 숲 방송과 채팅이 사용자의 숲 로그인 상태로 동작하게 한다.

**Primary Language** [REQUIRED]
Korean

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | extension/icons/icon-128.png |
| Screenshot 1 [REQUIRED] | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 2 [RECOMMENDED] | 1280×800 or 640×400 | ⬜ Not created | |
| Small Promo Tile [RECOMMENDED] | 440×280 | ⬜ Not created | |

### Screenshot Notes
1. 멀티뷰에 방송 2~4개가 로그인 상태로 떠 있고 오른쪽에 채팅이 열린 화면(1280×800)
2. 메뉴를 펼쳐 LIVE 목록과 화면 배치를 보여 주는 화면

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| cookies | permissions | 사용자가 숲에 로그인할 때 받은 로그인·본인확인 쿠키(AuthTicket, UserTicket, BbsTicket, sck_session_key, RDB, isBbs)를 읽어, PLAN.B 멀티뷰 안에 띄운 숲 화면에서만 쓰이는 분할 쿠키로 같은 브라우저 안에 복사하고, 숲에서 로그아웃하면 그 복사본을 지우는 데 사용합니다. |
| storage | permissions | 복사본을 만들어 준 멀티뷰 사이트 주소를 브라우저 세션 동안만 기억해(chrome.storage.session), 숲 로그인 상태가 바뀌면 복사본도 함께 갱신하는 데 사용합니다. 브라우저를 닫으면 지워집니다. |
| *://*.sooplive.com/* | host_permissions | 숲(SOOP) 로그인 쿠키를 읽고 멀티뷰용 복사본을 쓰고 지우려면 숲 도메인의 쿠키 접근이 필요합니다. 숲 로그인 쿠키에는 Secure 속성이 없어 크롬이 http 주소 기준으로 권한을 확인하므로 http·https를 모두 지정합니다. |
| *://*.sooplive.co.kr/* | host_permissions | 숲의 예전 도메인입니다. 일부 쿠키가 이 도메인에 있을 수 있어 위와 같은 목적으로 필요합니다. |
| https://planb-livecheck.vercel.app/* | content_scripts | PLAN.B 멀티뷰 페이지에 확장이 설치돼 있는지와 숲 로그인 여부(예/아니오)를 알려 주는 작은 스크립트입니다. 쿠키 값은 페이지에 넘기지 않습니다. |
| https://play.sooplive.com/* | content_scripts (MAIN) | PLAN.B 멀티뷰 페이지 안에 띄운 숲 화면에서만 동작합니다(그 밖에서 숲을 볼 때는 아무것도 하지 않음). 플레이어만 보이게 화면을 정리하고, 숲 팝업 채팅이 같은 방송의 플레이어와 연결되도록 이어 주며, 재생 상태·단축키를 멀티뷰 페이지에 알립니다. 숲 채팅이 팝업 창의 opener를 통해 플레이어와 연결되도록 만들어져 있어 페이지와 같은 실행 환경(MAIN)이 필요합니다. |
| action | manifest | 툴바의 확장 아이콘을 누르면 PLAN.B 페이지를 새 탭으로 엽니다. |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** Yes (브라우저 안에서만 처리, 외부 전송 없음)

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Personally identifiable info | No | No | | No |
| Health info | No | No | | No |
| Financial info | No | No | | No |
| Authentication info | Yes | No | 숲 로그인·본인확인 쿠키를 같은 브라우저 안에서 PLAN.B 멀티뷰용으로 복사 | No |
| Personal communications | No | No | | No |
| Location | No | No | | No |
| Web history | No | No | | No |
| User activity | No | No | | No |
| Website content | No | No | | No |

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
https://planb-livecheck.vercel.app/privacy.html
(저장소 `public/privacy.html`. main에 합쳐 배포한 뒤 주소가 열리는지 꼭 확인)

## Distribution

**Visibility**: Unlisted (링크를 아는 사람만)
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
미정 — 개발자 대시보드에 등록한 이름

**Contact Email** [REQUIRED]
미정 — 스토어에 공개되며 구글 공지가 오는 주소(직접 입력)

**Support URL / Email** [RECOMMENDED]
https://github.com/GRK73/BBul-Jit/issues

**Homepage URL** [RECOMMENDED]
https://planb-livecheck.vercel.app/multiview.html

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.0.1 | 2026-12-01 | 버전 번호만 올림(기능 변경 없음) | Draft |
| 1.0.0 | 2026-12-01 | 첫 스토어 버전. 시험용 진단·기록·가짜 쿠키 시험 제거, 운영 주소(planb-livecheck.vercel.app)만 허용, BIP 로고(글자 없는 마크) 아이콘, 아이콘을 누르면 멀티뷰 페이지로 바로 이동 | Published |
| 0.2.1 | 2026-12-01 | 화면 모드 변경 등으로 채팅이 끊기면 다시 띄우기 | Draft |
| 0.2.0 | 2026-12-01 | isBbs(본인확인) 쿠키 복사, 본인확인 안내가 뜨면 채팅 다시 띄우기 | Draft |
| 0.1.9 | 2026-11-30 | 단축키로 채팅을 바꾸면 입력칸 자동 포커스 | Draft |
| 0.1.8 | 2026-11-30 | 확장 아이콘으로 PLAN.B 페이지 열기 | Draft |
| 0.1.7 | 2026-11-30 | 숲 프레임 안에서 누른 단축키를 멀티뷰로 전달 | Draft |
| 0.1.4–0.1.6 | 2026-11-30 | 광고·로딩 뒤 채팅 열기, 플레이어만 보이게, 좁은 칸에서 잘림 수정 | Draft |
| 0.1.0–0.1.3 | 2026-11-30 | 채팅 팝업 연결, sck_session_key·RDB 쿠키 복사 | Draft |
| 0.0.1–0.0.9 | 2026-11-16 | 시험판: 분할 쿠키 복사, http 권한, 원본 쿠키 보호 | Draft |

## Review Notes

### Known Issues / Limitations
- 쿠키 사본은 chrome.cookies.remove로 지우면 안 된다. 크롬 157에서 같은 이름의 원본 로그인 쿠키까지 지워 사용자가 로그아웃됐다. 만료된 쿠키로 덮어써서 지운다.
- host_permissions는 http도 포함해야 한다. 숲 로그인 쿠키에 Secure가 없어서 https 권한만으로는 보이지 않는다.
- 숲 화면 구조(#player, #player_area, #write_area, #da_btn_click 등)에 기대고 있어, 숲이 화면을 바꾸면 고쳐야 할 수 있다.
- 치지직은 다른 사이트에 넣을 수 없어(frame-ancestors) 지원하지 않는다.
- 심사에서 "로그인 쿠키를 다룬다", "다른 사이트(숲) 화면을 바꾼다", "MAIN 세계 스크립트" 때문에 자세히 볼 수 있다. 쿠키 값이 브라우저 밖으로 나가지 않는다는 점, 복사본이 멀티뷰 안에서만 쓰인다는 점, 숲 화면 수정이 멀티뷰 안의 프레임에만 적용된다는 점을 설명에 분명히 적는다.
- 이름·설명에 "숲(SOOP)"을 쓰므로 상표 관련 질문이 올 수 있다. 비공식 도구라는 문구를 설명과 개인정보처리방침에 넣어 두었다.

### Test Instructions (심사자용)
메인 페이지의 멀티뷰 버튼은 공개 전이라 "제작중"으로 비활성화되어 있다. 심사자에게는 아래를 안내한다.
```
1. Log in at https://www.sooplive.com (any SOOP account).
2. Click the extension's toolbar icon, or open https://planb-livecheck.vercel.app/multiview.html directly (the button on the home page is disabled until public launch).
3. Open the LIVE list from the floating menu (top-right) and pick a live stream. The stream and its chat open logged in.
```

### Rejection History
없음
