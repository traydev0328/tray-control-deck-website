# TRAY Control Deck — 공식 홈페이지

Windows PC를 Android 태블릿 스트림덱·실시간 모니터로 바꾸는 오픈소스(MIT) 앱 **TRAY Control Deck**의 공식 사이트입니다.
Astro 정적 출력으로 만들고 Cloudflare Pages 무료 플랜에 배포합니다.

- **라이브**: <https://tray-control-deck.pages.dev> (2026-11-28 v2 디자인 재배포)
- **제품 저장소**: <https://github.com/traydev0328/tray-control-deck>
- **이 저장소**: <https://github.com/traydev0328/tray-control-deck-website>
- **라이선스**: MIT License, Copyright (c) 2026 TRAY ([LICENSE](./LICENSE))

> 이 폴더는 사이트만 담는 **별도 저장소의 루트**입니다. 앱 본체(아이콘·테마·문서·스크린샷)는 제품 저장소에 있고,
> 빌드할 때 `scripts/sync-runtime.mjs`가 본체 파일을 읽어 `src/generated/`와 `public/evidence/`에 반영합니다.

---

## 1. 확정된 결정

| 항목 | 결정 | 상태 |
|---|---|---|
| 도메인 | Cloudflare Pages `tray-control-deck.pages.dev` | `astro.config.mjs`의 `site`에 반영 |
| 저장소 | 본체와 분리된 `traydev0328/tray-control-deck-website` | 반영 |
| 라이선스 | **MIT License** (2026-11-28 확정) | `LICENSE`, 푸터, `/open-source#license` |
| 언어 | 한국어 기본 + 영어 `/en/` 전체 페이지 | 상단·푸터 전환, hreflang |
| 배포 | Cloudflare Pages 무료 플랜, 프로젝트 `tray-control-deck` | **배포 완료** |
| 디자인 | v2 — 넓은 여백·큰 타이포·절제된 다크 서피스·오로라 글로우 | 2026-11-28 적용 |

## 2. 요구 사항

- Node.js **22 LTS** (검증: v22.20.0)
- pnpm 9 (`packageManager`에 `pnpm@9.15.9` 고정)
- 의존성은 정확한 버전으로 고정 (`^` 없음)

## 3. 명령

```bash
pnpm install
pnpm sync                 # 본체 → src/generated (+ public/evidence 확인)
pnpm dev                  # 개발 서버 127.0.0.1:4321
pnpm build                # sync + 정적 빌드 → dist/

# 검증
node scripts/check-dist.mjs          # 내부 링크·외부 도메인·인라인 스크립트·금지 패턴
node tests/serve.mjs 4322 &          # Cloudflare와 같은 brotli 정적 서버
BASE_URL=http://127.0.0.1:4322 node tests/verify.mjs
BASE_URL=http://127.0.0.1:4322 node tests/a11y.mjs

# 라이브
node tests/live.mjs https://tray-control-deck.pages.dev
```

`tests/verify.mjs`는 14개 페이지를 1280/360에서 열어 **콘솔 오류·가로 넘침·깨진 내부 링크·이미지 로드**를 확인하고,
KO/EN 전환·모바일 메뉴·문서 목차·테마 유지·reduced-motion까지 검사합니다.

## 4. 폴더 구조

```
website/
├─ astro.config.mjs            site·정적 출력·sitemap
├─ package.json / pnpm-lock.yaml
├─ public/
│  ├─ _headers                 보안 헤더(CSP·HSTS·Permissions-Policy) + 캐시
│  ├─ _redirects               릴리스 확정 후 /dl/* 규칙용(현재 비움)
│  ├─ robots.txt / favicon.svg / theme-init.js
│  ├─ fonts/                   Pretendard 셀프 호스트 서브셋(woff2)
│  └─ evidence/                본체 스크린샷 WebP(데스크톱·모바일 크롭)
├─ src/
│  ├─ layouts/Base.astro       head·hreflang·canonical·OG·스킵링크·등장 애니메이션
│  ├─ components/              Nav, Hero, Statement, Showcase, Features, HowItWorks,
│  │                           SecuritySummary, ThemeShowcase, DownloadCta, Faq,
│  │                           Blocks, Inline, DocsPage, ChangelogPage, OpenSourcePage,
│  │                           DownloadPage, Icon, Logo
│  ├─ lib/site.ts              사이트 상수·저장소·라이선스·포맷터
│  ├─ lib/i18n.ts              KO/EN 경로·내비게이션·공용 문구
│  ├─ lib/content/             docs·changelog·opensource·privacy 콘텐츠(KO/EN)
│  ├─ lib/releases.ts          빌드 시 GitHub Releases 조회(실패해도 빌드 지속)
│  ├─ pages/                   /, /en/, /download, /docs, /changelog, /open-source,
│  │                           /privacy, /404 + /en/* 동일 구조
│  ├─ styles/                  tokens.css, base.css, motion.css
│  └─ generated/               ★ sync-runtime이 만드는 폴더(git 미포함)
├─ scripts/
│  ├─ sync-runtime.mjs         본체 아이콘·테마 동기화(폴백 내장)
│  ├─ optimize-evidence.py     본체 PNG → WebP(원본·모바일 크롭)
│  ├─ sync-fonts.mjs           Pretendard → public/fonts 서브셋
│  └─ check-dist.mjs           링크·금지 패턴 검사
├─ tests/                      verify.mjs, a11y.mjs, live.mjs, serve.mjs
├─ docs/free-plan-limits.md    Cloudflare 무료 한도 기록
└─ CREDITS.md                  폰트·오픈소스·이미지 출처
```

## 5. 본체 연동 (`scripts/sync-runtime.mjs`)

빌드 전에 항상 실행되며, **본체가 없어도 빌드는 실패하지 않습니다.**

**본체 경로 우선순위**

1. 환경변수 `TRAY_CONTROL_DECK_DIR`
2. `../source/TRAY-CONTROL-DECK` (이 작업 공간의 구조)
3. 형제 폴더 `../tray-control-deck`
4. 부모 폴더 `..` (본체 저장소 안 `website/`로 체크아웃한 경우)

| 본체 파일 | 결과 |
|---|---|
| `android/app/src/main/assets/ui/icons.js` | `src/generated/icons.js` — 사이트 아이콘과 병합(본체 54개) |
| `protocol/fixtures/default-profile.json` | `src/generated/themes.json` — 내장 테마 4종의 실제 토큰 |
| `evidence/studio-preview/*.png`, `evidence/ui-preview/*.png` | `public/evidence/*.webp` (`scripts/optimize-evidence.py`) |

`src/generated/manifest.json`에 어떤 본체 파일을 썼는지 기록합니다. 본체가 없을 때는
`scripts/fallback/`의 아이콘·예시 테마를 쓰고, 화면에 그 사실을 표시합니다.

## 6. 환경변수

| 이름 | 용도 |
|---|---|
| `PUBLIC_REPO_OWNER` / `PUBLIC_REPO_NAME` | 제품 저장소(기본 `traydev0328` / `tray-control-deck`) |
| `GITHUB_TOKEN` | 빌드 시 Releases API 인증(시간당 60회 제한 회피) |
| `TRAY_CONTROL_DECK_DIR` | 본체 저장소 경로 |
| `CHROMIUM_PATH` | 테스트 브라우저 경로 |
| `BASE_URL` | `tests/verify.mjs` 대상 |

`.env.example` 참고. `.env*`는 git에서 제외됩니다.

## 7. 보안·개인정보 원칙

- **CSP**: `script-src 'self'` — 인라인 스크립트 없음. 테마 초기화는 `/theme-init.js` 외부 파일.
- 외부 CDN·폰트·분석 스크립트 없음. Pretendard는 `public/fonts`에 셀프 호스트.
- 쿠키·광고·추적 픽셀 없음. 회원가입·이메일 수집 폼 없음.
- 외부 링크는 `https://github.com/...`만 허용 → `scripts/check-dist.mjs`가 검사.
- 애니메이션은 `transform`·`opacity`만, 감속 이징 `cubic-bezier(0.16, 1, 0.3, 1)`.
  `prefers-reduced-motion: reduce`에서 루프·이동 애니메이션 0(테스트로 확인).
- 스크린샷은 본체의 **미리보기 캡처(모의 데이터)**이며, 화면에 그 사실을 명시합니다.

## 8. 배포

```bash
export CLOUDFLARE_API_TOKEN=<Pages 편집 권한만 있는 토큰>
pnpm build
wrangler pages deploy dist --project-name=tray-control-deck --branch main
```

- 라이브: <https://tray-control-deck.pages.dev>
- EXE(약 66MB)·APK는 Pages 파일당 25MiB 제한을 넘으므로 **GitHub Releases**에 둡니다.
- GitHub Actions 연동(W6)은 아직 없습니다. 지금은 로컬 빌드 + `wrangler` 배포입니다.

## 9. 현재 구현 상태

| 단계 | 범위 | 상태 |
|---|---|---|
| W0 | 스캐폴드·레이아웃·다크/라이트·보안 헤더·robots·동기화 | **완료** |
| W1 | 홈(히어로·특징·작동 방식·테마·보안·다운로드·FAQ) | **완료** (v2 재설계) |
| W2 | 다운로드 상세(릴리스 API·체크섬·OS 안내·실패 대비) | **완료** — 실제 릴리스 데이터는 아직 없음(공개 릴리스 0건) |
| W3 | 테마 4종 실제 토큰 카드·본체 아이콘 동기화 | **완료** |
| W4 | 문서·변경 기록·개발 스튜디오 캡처 갤러리 | **완료** (MDX·Pagefind 검색은 미도입) |
| W5 | 오픈소스·개인정보·KO/EN·SEO 마감 | **완료** (OG 이미지는 미제작) |
| W6 | GitHub Actions·테스트 게이트 | 미구현 |

**의도적으로 만들지 않은 것**: 가짜 다운로드 수·후기·별점, 동작하지 않는 버튼, 없는 릴리스의 다운로드 링크, 타사 캐릭터 이미지.
데이터가 없는 영역은 숨기거나 "아직 없음"을 그대로 표시합니다.

## 10. 알려진 제한

- **OG 이미지 없음**: `og:image`를 넣지 않았습니다. 공유 시 썸네일이 없습니다.
- **릴리스 저장소 미연결**: 공개 릴리스가 아직 없어 `/download`는 "아직 공개된 릴리스가 없습니다" 상태와
  v1.1.0 빌드 체크섬을 함께 보여 줍니다.
- **스크린샷은 미리보기**: 실기기 캡처가 아니라 Linux 컨테이너 Chromium에서 모의 데이터로 렌더링한 화면입니다.
- **Lighthouse**: v1(W1)에서 측정한 값은 v2 재설계 후 다시 측정하지 않았습니다.
- **MDX·Pagefind 미도입**: 문서는 구조화된 콘텐츠(`src/lib/content/`)로 렌더링합니다.
- **Pretendard 서브셋**: 사이트가 실제로 쓰는 글자만 남긴 woff2 3개. 문구를 크게 늘리면 `pnpm fonts` 재실행.

## 11. 검증 결과 (2026-11-28)

- `pnpm build`: **14페이지** 생성 (KO 7 + EN 7)
- `node scripts/check-dist.mjs`: HTML 14개, 내부 링크 **530개**, 외부 링크 152개 — **PASS**
  (내부 링크 깨짐 0, 인라인 스크립트 0, 금지 패턴 0)
- `tests/verify.mjs` (로컬·라이브): **14페이지 × 1280/360 = 28회 로드**
  - 콘솔 오류·페이지 오류 **0**
  - 가로 넘침 **0px**
  - 깨진 내부 링크 **0**
  - KO/EN 전환·모바일 메뉴·문서 목차·테마 유지 **PASS**
  - reduced-motion 무한 애니메이션 **0**
- `tests/a11y.mjs`: 8페이지 × 2 뷰포트, axe(wcag2a/2aa/21aa + best-practice) **위반 0건**
- 라이브 스모크: `tests/live.mjs https://tray-control-deck.pages.dev` — 위와 동일 항목 **PASS**

원본 리포트: `.screenshots/verify-report.json`, 라이브 스크린샷은 `../evidence/live-v2-*.png`.

## 12. 라이선스

사이트 코드는 **MIT License**, Copyright (c) 2026 TRAY. 전문은 [LICENSE](./LICENSE).
폰트·오픈소스 출처는 [CREDITS.md](./CREDITS.md), 제품의 제3자 고지는
<https://github.com/traydev0328/tray-control-deck/blob/main/LICENSES/THIRD_PARTY_NOTICES.md>.
