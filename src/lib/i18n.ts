/**
 * 사이트 언어 설정 (KO / EN).
 *
 * - 한국어가 기본이며 `/` 아래에 있습니다. 영어는 같은 구조를 `/en/` 아래에 둡니다.
 * - 모든 문구는 이 파일과 `src/lib/content/` 에 모읍니다(컴포넌트에 문구를 흩지 않는다).
 * - 언어 전환은 같은 페이지의 반대 언어 경로로 이동합니다.
 */

export type Lang = 'ko' | 'en';

export const LANGS: Lang[] = ['ko', 'en'];

export function isLang(value: string | undefined): value is Lang {
  return value === 'ko' || value === 'en';
}

export function otherLang(lang: Lang): Lang {
  return lang === 'ko' ? 'en' : 'ko';
}

/** 언어별 경로를 만든다. 예: pathFor('en', '/docs') → '/en/docs' */
export function pathFor(lang: Lang, path: string): string {
  if (/^https?:\/\//.test(path) || path.startsWith('mailto:')) return path;

  const hashIndex = path.indexOf('#');
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : '';
  let base = hashIndex >= 0 ? path.slice(0, hashIndex) : path;
  if (!base) base = '/';

  if (lang === 'ko') return base + hash;

  const withSlash = base.startsWith('/') ? base : `/${base}`;
  if (withSlash === '/') return `/en/${hash}`;
  return `/en${withSlash}${hash}`;
}

/** 현재 경로의 반대 언어 경로. 예: '/en/docs/' → '/docs/', '/docs' → '/en/docs' */
export function switchLangPath(pathname: string, target: Lang): string {
  const clean = pathname.replace(/\/index\.html$/, '/');
  const withoutEn = clean === '/en' || clean === '/en/' ? '/' : clean.replace(/^\/en(?=\/)/, '');
  if (withoutEn === '/404' || withoutEn === '/404/') {
    return target === 'en' ? '/en/404' : '/404';
  }
  if (target === 'en') {
    if (withoutEn === '/') return '/en/';
    return `/en${withoutEn}`;
  }
  return withoutEn || '/';
}

/** 정규 경로(끝 슬래시 제거, 루트 제외) — 링크 검사·active 표시에 사용 */
export function normalizePath(path: string): string {
  const clean = path.split('#')[0].split('?')[0];
  if (clean === '/' || clean === '') return '/';
  return clean.replace(/\/+$/, '');
}

export interface NavItem {
  href: string;
  label: string;
  /** 같은 페이지 안의 섹션인지(모바일 메뉴에서 닫기 위해) */
  anchor?: boolean;
}

export const NAV: Record<Lang, NavItem[]> = {
  ko: [
    { href: '/#features', label: '기능', anchor: true },
    { href: '/themes', label: '테마' },
    { href: '/downloads', label: '다운로드' },
    { href: '/docs', label: '문서' },
    { href: '/changelog', label: '변경 기록' },
    { href: '/open-source', label: '오픈소스' },
  ],
  en: [
    { href: '/#features', label: 'Features', anchor: true },
    { href: '/themes', label: 'Themes' },
    { href: '/downloads', label: 'Download' },
    { href: '/docs', label: 'Docs' },
    { href: '/changelog', label: 'Changelog' },
    { href: '/open-source', label: 'Open source' },
  ],
};

export const UI = {
  ko: {
    skip: '본문으로 건너뛰기',
    home: '홈으로',
    navLabel: '주요 섹션',
    menu: '메뉴',
    close: '메뉴 닫기',
    themeToLight: '라이트 테마로 전환',
    themeToDark: '다크 테마로 전환',
    download: '다운로드',
    downloadAria: '다운로드 페이지',
    langLabel: '언어',
    langSwitch: 'English로 보기',
    langCurrent: '한국어',
    footerTitle: '사이트 안내',
    footerDesc:
      'Windows PC를 Android 태블릿 스트림덱·실시간 모니터로 바꾸는 오픈소스 앱. 외부 서버 없이 같은 네트워크에서만 연결됩니다.',
    footerProduct: '제품',
    footerDev: '개발',
    footerSecurity: '보안·정보',
    footerFeatures: '기능',
    footerThemes: '테마',
    footerDownload: '다운로드',
    footerFaq: '자주 묻는 질문',
    footerDocs: '문서',
    footerChangelog: '변경 기록',
    footerOpenSource: '오픈소스',
    footerPrivacy: '개인정보',
    footerSecurityLink: '보안 정책',
    footerStatus: '검증 상태',
    footerNoAccount: '회원가입 없음',
    footerNoCookies: '추적 쿠키 없음',
    footerLicense: '라이선스',
    footerLicenseNote: 'MIT License',
    footerRights: 'All rights reserved.',
    footerLang: '언어',
    updated: '최종 갱신',
    toc: '이 페이지의 목차',
    onThisPage: '목차',
    backHome: '홈으로',
    readMore: '더 보기',
  },
  en: {
    skip: 'Skip to content',
    home: 'Home',
    navLabel: 'Main sections',
    menu: 'Menu',
    close: 'Close menu',
    themeToLight: 'Switch to light theme',
    themeToDark: 'Switch to dark theme',
    download: 'Download',
    downloadAria: 'Download page',
    langLabel: 'Language',
    langSwitch: '한국어로 보기',
    langCurrent: 'English',
    footerTitle: 'Site information',
    footerDesc:
      'An open-source app that turns a Windows PC into a Stream Deck and live monitor on an Android tablet. No external server — devices connect only on the same network.',
    footerProduct: 'Product',
    footerDev: 'Develop',
    footerSecurity: 'Security & privacy',
    footerFeatures: 'Features',
    footerThemes: 'Themes',
    footerDownload: 'Download',
    footerFaq: 'FAQ',
    footerDocs: 'Docs',
    footerChangelog: 'Changelog',
    footerOpenSource: 'Open source',
    footerPrivacy: 'Privacy',
    footerSecurityLink: 'Security policy',
    footerStatus: 'Verification status',
    footerNoAccount: 'No account required',
    footerNoCookies: 'No tracking cookies',
    footerLicense: 'License',
    footerLicenseNote: 'MIT License',
    footerRights: 'All rights reserved.',
    footerLang: 'Language',
    updated: 'Last updated',
    toc: 'On this page',
    onThisPage: 'Contents',
    backHome: 'Back to home',
    readMore: 'Read more',
  },
} as const;

export function t(lang: Lang) {
  return UI[lang];
}
