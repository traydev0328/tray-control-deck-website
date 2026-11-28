/**
 * 브라우저 환경 공용 헬퍼.
 *
 * 왜 별도 모듈인가:
 * Astro 는 import 가 없는 작은 <script> 를 HTML 안에 인라인으로 넣는다.
 * 이 사이트는 CSP `script-src 'self'` 를 쓰기 때문에 인라인 스크립트가 차단된다.
 * 컴포넌트 스크립트가 이 모듈을 import 하면 번들러가 별도 파일로 분리해
 * 인라인 없이 로드된다. (scripts/check-dist.mjs 가 인라인 0건을 검사한다)
 */

export const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

export function prefersReducedMotion() {
  return reducedMotionQuery.matches;
}

/** 테마 저장 키. theme-init.js(공개 파일)와 같은 값을 써야 한다. */
export const THEME_STORAGE_KEY = 'tcd-theme';

export function storedTheme() {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

export function storeTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* 저장이 막혀 있어도 이번 방문에는 적용된다 */
  }
}

/** 클립보드 복사 — 실패하면 false 를 돌려준다(권한·비보안 컨텍스트 대비). */
export async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}
