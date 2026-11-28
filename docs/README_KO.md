# TRAY Control Deck — 홈페이지 & 테마 스토어 (한국어)

[English README](../README.md) · **한국어**

Windows PC를 Android 태블릿·폰 스트림덱 + 실시간 모니터로 바꾸는 오픈소스(MIT) 앱
**TRAY Control Deck**의 공식 사이트입니다. Astro 정적 출력 + Cloudflare Pages 무료 플랜으로 배포하고,
테마 스토어 백엔드는 Cloudflare Pages Functions + 무료 KV 하나만 씁니다(유료 R2·D1 없음).

- **라이브**: <https://tray-control-deck.pages.dev>
- **제품(본체) 저장소**: <https://github.com/traydev0328/tray-control-deck>
- **이 저장소(사이트)**: <https://github.com/traydev0328/tray-control-deck-website>
- **라이선스**: MIT License, Copyright (c) 2026 TRAY

---

## 1. 사이트 구성

| 경로 | 내용 |
|---|---|
| `/`, `/en/` | 홈 — 히어로·기능·작동 방식·보안·테마 쇼케이스·설치 파일 6종·FAQ |
| `/themes`, `/en/themes` | **테마 스토어** — 내장 36종을 실제 `themefx` 엔진으로 미리보기, 검색·필터·정렬, 미리보기 모달, 업로드/직접 만들기 |
| `/downloads`, `/en/downloads` | 설치 파일 3종(Windows 설치, 태블릿 APK, 폰 APK) 카드와 GitHub Releases 상태 |
| `/docs`, `/changelog`, `/open-source`, `/privacy`, `/404` | 문서·변경 기록·오픈소스·개인정보·404 (KO + EN) |
| `/api/*` | 테마 스토어 API (Pages Functions) |

예전 `/download`는 `/downloads`로 301 리다이렉트됩니다(`public/_redirects`).

## 2. 테마 스토어

### 2.1 구조

```
본체 v1.2.0 themes/builtin/*.json ─┐
            themes/runtime/themefx.js|css ─┤ scripts/sync-runtime.mjs
            themes/schema/theme.schema.json ┘
   ├─► src/generated/builtin-themes.json   내장 36종(서버에서 카드로 렌더 — fetch 없이 첫 화면에 표시)
   ├─► src/generated/themefx.js|css        페이지가 그대로 import 해서 번들
   ├─► public/theme-runtime/               공개 런타임 + JSON Schema 사본
   └─► functions/_lib/builtin-themes.json  GET /api/themes 응답용

업로드 ─► POST /api/themes ─► 스키마 검증 ─► KV `THEMES_KV` 의 `theme:<id>` 키
```

### 2.2 API

| 메서드 | 경로 | 역할 |
|---|---|---|
| `GET` | `/api/themes` | 내장 36종 + 커뮤니티 목록(가벼운 요약). `ETag`·`304`, CORS `*`, `Cache-Control: public, max-age=15, s-maxage=15, stale-while-revalidate=60` |
| `POST` | `/api/themes` | 테마 1개 업로드. `multipart/form-data`의 `file`, 또는 JSON 본문. `201` 성공 / `400` 검증 오류 / `409` ID 중복 / `413` 용량 초과 / `429` 요청 제한 |
| `GET` | `/api/themes/:id` | 테마 1개(전체 ThemeDef) |
| `GET` | `/api/themes/:id/download` | `.traytheme` ZIP(`pack.json` + `themes/<id>.json` + `README.md`) |
| `GET` | `/api/themes/:id/download?format=json` | ThemeDef JSON 파일 |

Windows용 `TrayDeck.Studio`는 `downloadUrl`을 그대로 호출해 팩을 가져옵니다.

### 2.3 `.traytheme`

ZIP 파일이며 서버가 저장된 JSON에서 즉석 생성합니다(서버에 바이너리 저장 없음).

```
pack.json          {"format":"traytheme","formatVersion":1,"themeId","name","author","license":"CC-BY-4.0","createdAt","source"}
themes/<id>.json   ThemeDef(format v2)
README.md          가져오기 안내
```

쓰기는 무압축(store) 엔트리 + UTF-8 파일명이라 .NET `ZipArchive`·Python `zipfile`에서 그대로 열립니다.
읽기는 store·deflate를 모두 지원하고 경로 순회·절대 경로·심볼릭 링크·비정규 파일·256 KiB 초과 엔트리·
128개 초과 엔트리·1 MiB 초과 파일을 거부합니다.

### 2.4 검증 규칙 (`themes/schema/theme.schema.json`과 동일)

- `themeId` `^[A-Za-z0-9._-]{1,64}$`(내장·커뮤니티 통틀어 고유), `name` 1~60자, `author` ≤ 80,
  `description` ≤ 500, `tags` ≤ 20개·각 24자, `formatVersion`은 2만 허용.
- 색은 `#RRGGBB` / `#RRGGBBAA`. 숫자 범위: 반경 0~48, 간격 0~32, 그림자 0~5, 글자 배율 0.6~2,
  전환 0~1200ms, 눌림 0.8~1, 강도 0~1, 속도 0~4, `assetDim` 0~0.95, 테두리 0~6, 블러 0~40, 색 배열 ≤ 8.
- 배경 효과 24종·오버레이 6종·재질 9종·모양 5종·터치 8종·대기 6종·전환 8종·아이콘 4종·글꼴 6종은
  `themefx.js`와 같은 목록으로 검사합니다.
- 모르는 필드는 **보존**하고(포크 확장 대비) `__proto__`·`constructor`·`prototype` 키는 제거합니다.
  업로드에는 미디어를 넣을 수 없으므로 `fx.assetHash`는 경고와 함께 비웁니다.

### 2.5 한도와 보호

| 항목 | 값 |
|---|---|
| JSON 업로드 | 64 KiB |
| `.traytheme` 업로드 | 1 MiB |
| 커뮤니티 테마 | 200개 |
| IP당 업로드 | 시간당 12회(가장 좋은 노력, isolate 단위) |
| 중복 ID | 저장 전에 `409`로 거부 |

### 2.6 불러오기 최적화

- **내장 36종은 HTML에 그대로** 렌더합니다(핵심 CSS 변수 포함). JS 없이도 갤러리가 읽히고,
  첫 화면에 네트워크 요청이 필요 없습니다.
- 커뮤니티 목록은 첫 페인트 뒤 `requestIdleCallback`(없으면 400ms)에서 `GET /api/themes`로 가져와,
  서버가 그린 카드를 복제해 붙입니다(스타일 100% 동일).
- **화면에 보이는 카드만** `IntersectionObserver`(160px 여유)로 캔버스를 켜고, 벗어나면 즉시 파괴합니다.
  동시 실행 캔버스는 데스크톱 **8개**, 폰(≤760px) **3개**, 30fps·DPR 1로 제한합니다(모달은 45fps).
- 검색(이름·작성자·태그·ID)·출처·이펙트·정렬은 이미 받은 목록에서 즉시 처리하고, 상태를 URL에 남깁니다
  (`?q=&source=&effect=&sort=`). `?theme=<id>`는 그 테마의 미리보기를 바로 엽니다.
- 탭이 숨겨지면 모든 캔버스를 멈춥니다.

### 2.7 테마 만들기

- **웹에서**: `/themes` → *테마 올리기* → ① 파일 업로드(`.json`은 즉시 미리보기, `.traytheme`은 서버 검증)
  ② 직접 만들기(색·효과·강도·속도·재질·모양·반경·터치·대기 모션을 고르면 실시간 캔버스).
- **저장소에서**: 본체 `themes/builtin/NN-<id>.json`으로 복사 → `node themes/tools/bundle.mjs` → 다음 빌드에 반영.
- 스키마는 `/theme-runtime/theme.schema.json`에서 받을 수 있습니다.

## 3. 본체 v1.2.0 연동

`scripts/sync-runtime.mjs`의 탐색 순서: `TRAY_CONTROL_DECK_DIR` → `../source-v1.2.0/TRAY-CONTROL-DECK`
→ `../source/TRAY-CONTROL-DECK` → `../tray-control-deck` → `..`.

| 본체 파일 | 결과 |
|---|---|
| `themes/builtin/*.json`(36종) | `src/generated/builtin-themes.json`, `functions/_lib/builtin-themes.json` |
| `themes/runtime/themefx.js`·`themefx.css` | `src/generated/`(페이지 번들), `public/theme-runtime/`(배포 사본) |
| `themes/schema/theme.schema.json` | `src/generated/`, `public/theme-runtime/` |
| `android/.../ui/icons.js` | `src/generated/icons.js`(사이트 아이콘과 병합) |
| `evidence/studio-preview`, `ui-preview`, `theme-lab` | `public/evidence/*.webp` (`scripts/optimize-evidence.py`) |

본체가 없어도 빌드는 실패하지 않고 `scripts/fallback/`을 씁니다. 어떤 소스를 썼는지는
`src/generated/manifest.json`에 기록됩니다.

## 4. 다운로드 (설치 파일 6종)

세 플랫폼 × 두 에디션 = 6종을 `src/lib/downloads.ts`에 정의하고 빌드 때 GitHub Releases에서 찾습니다.
한국어 기본판과 English 에디션은 **같은 앱**(같은 패키지 ID·서명 키·versionCode)이라 서로 덮어쓸 수
있고, 기본 언어만 다릅니다.

| 플랫폼 | 한국어 기본 | English 에디션 | 요구 사항 |
|---|---|---|---|
| Windows 11 설치 | `TRAY_Control_Deck_Setup.exe` | `TRAY_Control_Deck_Setup_EN.exe` | Windows 11 x64 (Windows 10 1903+) |
| Android 태블릿 | `TRAY_Control_Deck_Tablet.apk` (`TRAY_Control_Deck.apk`도 인정) | `TRAY_Control_Deck_Tablet_EN.apk` | Android 10+ 태블릿 |
| Android 폰 | `TRAY_Control_Deck_Phone.apk` | `TRAY_Control_Deck_Phone_EN.apk` | Android 10+, 세로 고정, 태블릿 앱과 별도 설치 |

**현재 상태(2026-11-28): 최신 배포본은 v1.6.1입니다.**
<https://github.com/traydev0328/tray-control-deck/releases/tag/v1.6.1>에 자산 11종이 있습니다 — 설치 파일
8종(Windows·Linux·macOS와 한국어·English 태블릿·폰)과 OTA 웹 번들 `tray-deck-web-bundle-1.6.1.zip`,
전체 소스 `TRAY_Control_Deck_Source_v1.6.1.zip`, `SHA256SUMS.txt`입니다. 각 카드는 실제 크기·SHA-256과
함께 내려받기로 연결됩니다. v1.5.0은 버전 아카이브에 남아 있고, v1.4.0은 소스만, v1.3.0은 한국어 3종입니다.

`functions/_lib/release.ts`가 단일 출처입니다. `PRODUCT_RELEASE`(v1.6.1 — 자산 이름·versionCode 8·4개 언어),
`PUBLISHED_RELEASE`(v1.6.1 — 11종의 확인된 크기·SHA-256), `PREVIOUS_RELEASE`(v1.6.0)·`PRIOR_RELEASE`(v1.5.0 — 아카이브가 실제
파일을 계속 보여 주도록)를 나눠 두어, 빌드 때 GitHub 조회가 실패해도 실제로 배포된 파일이
*업로드 대기*로 되돌아가지 않습니다.

**올리면 자동으로 열립니다.** `resolveTargets()`가 발행된 릴리스에서 기대 이름(별칭 포함)을 최신
버전부터 찾으므로, 여섯 파일이 릴리스에 붙으면 다음 빌드에서 각 에디션 행이 실제 다운로드로 바뀝니다.
코드 수정·환경변수 변경은 필요 없습니다.

`GET /api/version`은 같은 사실을 **요청 시점에** GitHub API에서 확인해 5분 캐시로 돌려줍니다. 그래서
앱 내 자동 업데이트는 사이트를 다시 빌드하지 않아도 새 릴리스를 봅니다. 응답은 `schemaVersion: 4`,
`version`(설치 파일이 있는 최신 버전), `releaseStatus`, `productVersion`(v1.6.1과 그 상태), `languages`,
8개 `targets`(`windows`·`tablet`·`phone`·`linux`·`macos`·`-en`)이며 각 항목은 `status`·`version`·`fileName`·`size`·
`sha256`·`downloadUrl`·`updateMode`(`in_place`/`separate_app`)를 가집니다. 여기에 v1.6.1 OTA 번들
(`tray-deck-web-bundle-1.6.1.zip`, `status: available`, 651,009 B, SHA-256)의 `ota` 블록과 버전
아카이브 `releases`가 더해집니다. `status: pending`이면
`size`·`sha256`은 null이고 `downloadUrl`은 릴리스 페이지입니다. CORS는 모든 출처를 허용합니다.

## 5. 명령

```bash
pnpm install
pnpm sync                 # 본체 → src/generated, public/theme-runtime, functions/_lib
pnpm build                # sync + 정적 빌드 → dist/

node scripts/check-dist.mjs                 # 내부 링크(/api 제외)·인라인 스크립트 검사
node tests/verify.mjs  https://…            # 16페이지 × 1280/360: 콘솔·넘침·링크·i18n
node tests/a11y.mjs                         # axe-core, 11페이지 × 2 뷰포트
node tests/themes-ui.mjs                    # 테마 스토어 UI(카드·캔버스 상한·필터·모달)
node tests/api.mjs     https://…            # API 25개 검사(업로드→목록→다운로드 왕복)

wrangler pages dev dist --kv THEMES_KV --port 8788   # Functions + 로컬 KV
```

`tests/api.mjs`는 왕복 검증용 커뮤니티 테마 2개를 만들고 ID를 출력합니다. 라이브에서 돌렸다면
`THEMES_KV`에서 지웁니다(`bulk/delete`).

## 6. 보안·개인정보

- CSP `default-src 'self'; script-src 'self'; connect-src 'self' https://cloudflareinsights.com` —
  실행되는 인라인 스크립트 0개(문구는 `data-copy` 속성, JSON-LD만 비실행 블록).
- `frame-ancestors 'none'`, `form-action 'none'`(업로드는 `fetch`), `object-src 'none'`, HSTS,
  `X-Content-Type-Options`, `Permissions-Policy` 카메라·마이크·위치 차단.
- 외부 CDN·폰트·분석·쿠키·회원가입 없음(Pretendard 자체 호스팅).
- 업로드는 모두 신뢰하지 않는 데이터로 취급: 스키마 검증, 용량·개수 제한, 프로토타입 키 제거,
  ZIP 경로 순회·심볼릭 링크 거부, 화면 표시는 `textContent`만 사용.
- 외부 링크는 `https://github.com/…`만 허용하고 `check-dist.mjs`가 검사합니다.

## 7. 배포

```bash
export CLOUDFLARE_API_TOKEN=…
pnpm build
wrangler pages deploy dist --project-name=tray-control-deck --branch main
```

`tray-control-deck` 프로젝트에는 production·preview 모두 `THEMES_KV`
(`651562faeff947a4999da909eab5772f`)가 바인딩되어 있고, `wrangler.toml`에 같은 내용을 기록했습니다.
EXE(약 66MB)·APK는 Pages 파일당 25 MiB 제한을 넘으므로 GitHub Releases에 둡니다.

## 8. 검증 결과 (2026-11-28, 라이브)

| 검사 | 결과 |
|---|---|
| `pnpm build` | **16페이지**(KO 8 + EN 8) |
| `check-dist.mjs` | HTML 16, 내부 링크 **692**, 외부 링크 **182** — **PASS** |
| `verify.mjs`(라이브) | 32회 로드 — 콘솔 오류 0, 가로 넘침 0, 깨진 링크 0, 실패 0/70 |
| `a11y.mjs`(라이브) | 11페이지 × 2 뷰포트 — **위반 0건** |
| `themes-ui.mjs`(라이브) | 카드 36+, 캔버스 상한 7(데스크톱)/3(폰), 검색·필터·정렬, 미리보기·빌더 캔버스 — **PASS** |
| `api.mjs`(로컬·라이브) | **25/25** — 목록/ETag/304, .traytheme·JSON 다운로드, JSON·ZIP 업로드, 목록 반영, 400/409 거부 |
| 웹에서 실제 업로드 | 브라우저에서 업로드 → 201 → 갤러리 반영 → .traytheme 압축 해제 검증 → KV에서 삭제까지 완료 |

스크린샷: `.screenshots/final/` (데스크톱·폰, 스토어·미리보기·빌더·다운로드).

## 9. 알려진 제한

- **v1.6.1이 최신**: 자산 11종이 모두 GitHub Releases에 게시되어 있습니다. v1.2.0·v1.4.0은 설치 파일이 없고 v1.3.0은 한국어 3종입니다.
- **APK는 디버그 키 테스트 서명**: 릴리스 키스토어 시크릿이 없어 S23 Ultra·태블릿 실기기 설치 검증은 아직 하지 않았습니다.
- **KV 전파 지연**: 한 사람이 올린 테마가 다른 지역 방문자에게는 수 초~1분 뒤 보일 수 있습니다
  (올린 사람은 POST 응답으로 즉시 보입니다).
- **업로드 제한은 근사치**(isolate 단위 메모리). 계정 시스템이 없으므로 공개 게시이며,
  운영상 제재는 `theme:<id>` 키 삭제로 합니다.
- 업로드 팩에는 이미지·영상 자산을 넣을 수 없습니다(1 MiB 제한·자산 저장 없음).
- 스크린샷은 Chromium 모의 데이터 렌더이며 실기기 캡처가 아닙니다.
- 테마 스토어 추가 후 Lighthouse를 다시 측정하지 않았습니다.
