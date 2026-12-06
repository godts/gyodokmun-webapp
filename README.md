# 📖 교독문

새찬송가 교독문 **1번~137번**을 번호·제목·성구·본문으로 바로 찾고, 강대상이나 폰에서 크게 읽는 웹앱입니다.
목사님과 성도님이 함께 쓰도록 만들었습니다.

- 주소: https://gyodok.jacobtalktoyou.com (Cloudflare Pages `gyodokmun-webapp`)
- 코드: https://github.com/godts/gyodokmun-webapp
- 화면: 정적 페이지 한 장(`index.html` + `app.js` + `data/gyodokmun.json`), 서버 없음
- 설치·오프라인: 홈 화면에 앱으로 설치해 쓰고, 인터넷이 약해도 이미 열었던 교독문이 열립니다.

## 기능

- **빠른 찾기**: 번호(1~137), 제목, 성구, 본문 단어를 한 칸에서 실시간 검색. 숫자만 치고 Enter를 누르면 그 번호로 바로 갑니다. 최근 본 교독문은 자동으로 남습니다.
- **절기·주제 칩**: 전체 / 주일·예배 / 대림·성탄 / 사순·고난·부활 / 성령·감사·추수 / 성례·헌신·특별
- **인도자 · 회중 · 다같이**: 줄마다 왼쪽 색 띠와 배지로 구분하고, 회중 줄은 굵게, 다같이 줄은 바탕색으로 표시합니다. 밝은 화면 / 어두운 화면을 바꿀 수 있습니다.
- **글씨 크기**: 보통 / 크게 / 아주 크게 (브라우저에 저장)
- **한 절씩 크게 보기(예배 진행 모드)**: 화면을 누르거나 버튼으로 인도자 → 회중 순서로 한 줄씩 넘기며 강대상에서 읽습니다.
- **즐겨찾기**: 이번 주 예배에 쓸 교독문을 별표로 담아 두고 바로 엽니다.
- **본문 복사**: `[인도자] … [회중] …` 형식으로 복사해 주보·방송 자막에 붙여넣습니다.
- **PC·태블릿**: 넓은 화면에서는 왼쪽 목록 + 오른쪽 본문 두 단으로 보여 줍니다.

## 앱 설치 · 오프라인

- **안드로이드 크롬**: 화면 아래 `앱으로 설치` 안내가 뜨고, 누르면 브라우저의 설치 창이 바로 열립니다. 안내를 닫아도 헤더의 설치 버튼(⤓)으로 다시 열 수 있습니다.
- **카카오톡 안**: 카톡 안에서는 설치 창이 뜨지 않아 `크롬으로 열기`(안드로이드) / `⋯ → Safari로 열기`(iPhone) 안내를 보여 줍니다.
- **아이폰 사파리**: `공유 → 홈 화면에 추가` 안내를 보여 줍니다.
- 이미 앱으로 실행 중(`display-mode: standalone`)이면 설치 안내는 나오지 않습니다.
- 닫은 안내는 `localStorage`(`gyodok.install.v1`)에 기억해 다시 띄우지 않습니다.
- `sw.js`가 `index.html`·`app.js`·`data/gyodokmun.json`·`manifest.json`·아이콘을 미리 캐시합니다.
  화면과 자료는 네트워크 우선(실패 시 캐시), 아이콘은 캐시 우선(뒤에서 갱신)입니다.
- 캐시할 파일 목록을 바꾸면 `sw.js`의 `VERSION`을 올려 예전 캐시를 지웁니다.
- 캐시에 담을 때 `content-encoding`·`content-length` 헤더를 지웁니다. Cloudflare가 brotli로 보낸 응답은
  브라우저에서 본문이 이미 풀린 채로 오는데 헤더가 남아 있으면, 캐시에서 꺼내 화면을 열 때 압축을 한 번 더 풀려다 실패합니다(2026-12-06 확인).
- `manifest.json`은 `id`·`start_url`·`scope`가 `./`, `display: standalone`, 192·512·maskable 아이콘을 갖춰 설치 요건을 채웁니다.

## 자료

- 본문: 새찬송가 교독문(개역개정) 1~137 전편, `data/gyodokmun.json`
- 성경 본문은 개역개정판(대한성서공회)을 따릅니다.
- 인도자·회중 표시는 교독문 본문의 굵은 글씨(회중)와 `(다같이)` 표기를 그대로 옮겼습니다.

### 출처와 검증

1. **bibletoppt.com** — 교독문 1~137편의 제목·성구·본문(줄별 굵기 포함)을 편별 페이지에서 받아 JSON으로 정리했습니다.
2. **dsn.or.kr (21세기 새찬송가 교독문)** — 같은 137편의 전문과 대조했습니다. 본문 1,531줄이 두 자료에서 모두 일치했고, 빠지거나 더한 줄이 없었습니다.
3. 제목·번호 순서는 두 자료의 머리글을 맞대어 확인했습니다.

다시 만들려면 `tools/`의 스크립트를 참고하세요. (원자료를 받아 `data/gyodokmun.json`으로 변환합니다.)

## 개발

```bash
python3 -m http.server 8080     # http://localhost:8080
```

`index.html`은 `data/gyodokmun.json`을 불러옵니다. 로컬 파일로 바로 열면 브라우저 보안 정책 때문에 자료를 못 읽으니 위처럼 서버로 열어 주세요.
서비스 워커는 `https`와 `localhost`/`127.0.0.1`에서만 동작합니다. 오프라인 동작은 개발자 도구의 Network → Offline으로 확인할 수 있습니다.

## 배포

Cloudflare Pages 프로젝트 `gyodokmun-webapp`(`gyodokmun-webapp.pages.dev`)에 정적 파일을 올립니다.
가비아 DNS의 `gyodok` CNAME이 `gyodokmun-webapp.pages.dev.`를 가리키고, Cloudflare가 인증서를 자동 발급합니다.

```bash
# dist/에 배포할 파일만 모은 뒤
rm -rf dist && mkdir dist
cp -R index.html app.js sw.js manifest.json _headers favicon.svg \
  icon-192.png icon-512.png icon-maskable-512.png apple-touch-icon.png og-image.png data dist/
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=fc93ddf7298f3ed227691850ba27e1a4 \
  wrangler pages deploy dist --project-name=gyodokmun-webapp --branch=main
```

`_headers`가 `sw.js`를 캐시하지 않고(`max-age=0, must-revalidate`) 서비스 워커 범위를 `/`로 열어 줍니다.

GitHub↔Cloudflare 자동배포는 연결되어 있지 않아 코드를 고치면 위처럼 직접 올립니다.

## 라이선스

코드는 MIT. 교독문 본문과 성경 본문의 권리는 각 출판사(대한예수교장로회 총회·대한성서공회)에 있습니다.
