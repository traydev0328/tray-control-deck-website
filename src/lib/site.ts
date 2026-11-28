/**
 * 사이트 전역 설정.
 *
 * 확정된 결정(2026-11-28):
 * - 도메인: Cloudflare Pages `tray-control-deck.pages.dev`
 * - 저장소: 본체 `traydev0328/tray-control-deck`, 홈페이지 `traydev0328/tray-control-deck-website` (Public)
 * - 라이선스: MIT License (Copyright (c) 2026 TRAY)
 *
 * 릴리스는 본체 저장소의 GitHub Releases에서만 배포한다. 저장소가 아직 공개되지 않았거나
 * 릴리스가 없으면 다운로드 UI는 가짜 링크를 만들지 않고 "미연결" 상태를 그대로 보여 준다.
 */

import { DATE_LOCALE, type Lang } from './i18n';

export const SITE_NAME = 'TRAY Control Deck';
export const SITE_TAGLINE = 'PC를 태블릿으로, 손끝으로.';
export const SITE_TAGLINE_EN = 'Your PC, on a tablet, at your fingertips.';
export const SITE_DESCRIPTION =
  'TRAY Control Deck은 Windows PC를 Android 태블릿 스트림덱·실시간 모니터로 바꾸는 오픈소스(MIT) 앱입니다. 외부 서버 없이 같은 네트워크에서만 연결됩니다.';
export const SITE_DESCRIPTION_EN =
  'TRAY Control Deck is an open-source (MIT) app that turns a Windows PC into a Stream Deck and live monitor on an Android tablet. No external server — devices connect only on the same local network.';
export const SITE_TAGLINE_JA = 'PC をタブレットに、指先で。';
export const SITE_DESCRIPTION_JA =
  'TRAY Control Deck は、Windows PC を Android タブレットの Stream Deck・リアルタイムモニターに変えるオープンソース（MIT）アプリです。外部サーバーはなく、同じネットワーク内だけで接続します。';
export const SITE_TAGLINE_ZH = '把 PC 放到平板，指尖即控。';
export const SITE_DESCRIPTION_ZH =
  'TRAY Control Deck 是一款开源（MIT）应用，把 Windows PC 变成 Android 平板上的 Stream Deck 和实时监视器。没有外部服务器，只在同一局域网内连接。';

/** 언어별 기본 설명·표어 */
export const SITE_DESCRIPTION_BY_LANG: Record<Lang, string> = {
  ko: SITE_DESCRIPTION,
  en: SITE_DESCRIPTION_EN,
  ja: SITE_DESCRIPTION_JA,
  'zh-cn': SITE_DESCRIPTION_ZH,
};

export const SITE_TAGLINE_BY_LANG: Record<Lang, string> = {
  ko: 'PC를 태블릿으로, 손끝으로.',
  en: 'Your PC, on a tablet.',
  ja: 'PC を、タブレットの上に。',
  'zh-cn': '把 PC，放到平板之上。',
};

/** 언어별 통화 (구조화 데이터의 Offer) */
export const PRICE_CURRENCY: Record<Lang, string> = {
  ko: 'KRW',
  en: 'USD',
  ja: 'JPY',
  'zh-cn': 'CNY',
};

/** 언어별 오픈그래프 로캘 태그용 (i18n.ts 의 OG_LOCALE 와 같은 값) */
export const LANG_HTML: Record<Lang, string> = {
  ko: 'ko-KR',
  en: 'en-US',
  ja: 'ja-JP',
  'zh-cn': 'zh-CN',
};

export const SITE_URL = import.meta.env.SITE ?? 'https://tray-control-deck.pages.dev';

/** 제품 라이선스 — 2026-11-28 MIT로 확정. */
export const LICENSE = 'MIT';
export const LICENSE_NAME = 'MIT License';
export const LICENSE_HOLDER = 'TRAY';
export const LICENSE_YEAR = 2026;

/** 본체 저장소 (릴리스·이슈·보안 제보). */
export const REPO_OWNER = (import.meta.env.PUBLIC_REPO_OWNER ?? 'traydev0328').trim();
export const REPO_NAME = (import.meta.env.PUBLIC_REPO_NAME ?? 'tray-control-deck').trim();
export const REPO_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}`;
export const RELEASES_URL = `${REPO_URL}/releases`;
export const ISSUES_URL = `${REPO_URL}/issues`;
export const SECURITY_URL = `${REPO_URL}/security/advisories/new`;
export const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;

/** 홈페이지 저장소. */
export const WEBSITE_REPO_URL = 'https://github.com/traydev0328/tray-control-deck-website';

/** 본체 문서의 GitHub 경로 (문서 페이지에서 원문 링크로 사용) */
export function repoBlob(path: string): string {
  return `${REPO_URL}/blob/main/${path.replace(/^\//, '')}`;
}

export const DOC_LINKS = {
  readmeKo: repoBlob('docs/README_KO.md'),
  readmeEn: repoBlob('docs/README_EN.md'),
  architecture: repoBlob('docs/architecture.md'),
  protocol: repoBlob('docs/protocol.md'),
  threatModel: repoBlob('docs/threat-model.md'),
  limitations: repoBlob('docs/KNOWN_LIMITATIONS.md'),
  testReport: repoBlob('evidence/TEST_REPORT.md'),
  changelog: repoBlob('CHANGELOG.md'),
  thirdParty: repoBlob('LICENSES/THIRD_PARTY_NOTICES.md'),
  contributing: repoBlob('CONTRIBUTING.md'),
  security: repoBlob('SECURITY.md'),
  codeOfConduct: repoBlob('CODE_OF_CONDUCT.md'),
} as const;

/** 모든 외부 링크는 이 접두사 형식만 허용한다(빌드 검증용). */
export const ALLOWED_DOWNLOAD_PREFIX = 'https://github.com/';

export const OS_LABELS = {
  windows: 'Windows',
  android: 'Android',
} as const;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}

export function formatDate(iso: string, lang: Lang = 'ko'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(DATE_LOCALE[lang], {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

/** 사이트가 마지막으로 검증·갱신된 날 (화면 하단에 표시) */
export const SITE_UPDATED = '2026-11-28';
