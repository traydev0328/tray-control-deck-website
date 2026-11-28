# CREDITS

이 사이트의 타이포그래피·레이아웃·아이콘 조합·작동 방식 다이어그램·404 화면·글로우 효과는
TRAY가 이 저장소에서 직접 만들었습니다. 타사 캐릭터·로고·사진은 사용하지 않았습니다.

## 제품 스크린샷

- 출처: 본체 저장소 `evidence/studio-preview/`(Studio 18장면), `evidence/ui-preview/`(앱 11장면)
- `scripts/optimize-evidence.py`로 WebP 변환(원본 폭 + 모바일 크롭). 파일: `public/evidence/`
- **성격**: 실기기 캡처가 아니라 Linux 빌드 컨테이너의 Chromium에서 **모의 데이터**로 렌더링한 미리보기입니다.
  화면의 캡션과 `/docs#limitations`에 이 사실을 표시합니다.
- 라이선스: 제품 저장소와 같은 MIT License, Copyright (c) 2026 TRAY.

## 폰트

- **Pretendard** — Copyright (c) 2021 Kil Hyung-jin, with Reserved Font Name Pretendard.
  SIL Open Font License 1.1 (OFL-1.1). <https://github.com/orioncactus/pretendard>
  `public/fonts/`에 셀프 호스트 서브셋(woff2, weight 400/700/800)으로 포함하며 `scripts/sync-fonts.mjs`로 재생성합니다.
  외부 폰트 CDN을 사용하지 않습니다.

## 오픈소스 소프트웨어 (빌드·테스트에만 사용, 런타임 CDN 없음)

- **Astro** — MIT License. <https://astro.build>
- **@astrojs/sitemap** — MIT License.
- **Playwright** — Apache License 2.0. (브라우저 검증)
- **axe-core / @axe-core/playwright** — Mozilla Public License 2.0. (접근성 검사)
- **Lighthouse** — Apache License 2.0. (성능 측정)
- **Pillow (PIL)** — HPND License. (스크린샷 WebP 변환 스크립트)

## 이미지·영상

- 제품 스크린샷 외의 사진·영상·3D 자산은 없습니다. 배경 효과는 CSS 그라디언트와 블러로만 그립니다.

## 라이선스

이 사이트의 코드는 **MIT License**, Copyright (c) 2026 TRAY. 전문은 [LICENSE](./LICENSE).
