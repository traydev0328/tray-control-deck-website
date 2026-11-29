/**
 * 사이트 언어 설정 (KO / EN / JA / 中文).
 *
 * - 한국어가 기본이며 `/` 아래에 있습니다. 영어 `/en/`, 일본어 `/ja/`, 중국어 간체 `/zh-cn/`.
 * - 모든 문구는 이 파일과 `src/lib/content/` 에 모읍니다(컴포넌트에 문구를 흩지 않는다).
 * - 언어 전환은 같은 페이지의 해당 언어 경로로 이동하며, 선택은 쿠키(`tray_lang`)에 남겨
 *   다음 방문에서 접속 국가보다 우선합니다(서버 리다이렉트는 `functions/_middleware.ts`).
 */

export type Lang = 'ko' | 'en' | 'ja' | 'zh-cn';

export const LANGS: Lang[] = ['ko', 'en', 'ja', 'zh-cn'];

/** 경로 접두사(한국어는 접두사 없음) */
export const LANG_PREFIX: Record<Lang, string> = {
  ko: '',
  en: '/en',
  ja: '/ja',
  'zh-cn': '/zh-cn',
};

/** <html lang> / hreflang 값 */
export const HTML_LANG: Record<Lang, string> = {
  ko: 'ko',
  en: 'en',
  ja: 'ja',
  'zh-cn': 'zh-CN',
};

/** Open Graph locale */
export const OG_LOCALE: Record<Lang, string> = {
  ko: 'ko_KR',
  en: 'en_US',
  ja: 'ja_JP',
  'zh-cn': 'zh_CN',
};

/** 날짜 형식 */
export const DATE_LOCALE: Record<Lang, string> = {
  ko: 'ko-KR',
  en: 'en-US',
  ja: 'ja-JP',
  'zh-cn': 'zh-CN',
};

/** 헤더·하단 언어 전환에 보이는 이름 */
export const LANG_LABEL: Record<Lang, string> = {
  ko: 'KO',
  en: 'EN',
  ja: 'JA',
  'zh-cn': '中文',
};

/** 그 언어의 언어 이름(스위처의 접근성 이름) */
export const LANG_NAME: Record<Lang, string> = {
  ko: '한국어',
  en: 'English',
  ja: '日本語',
  'zh-cn': '简体中文',
};

export function isLang(value: string | undefined): value is Lang {
  return value === 'ko' || value === 'en' || value === 'ja' || value === 'zh-cn';
}

/** 경로가 어떤 언어 트리에 속하는지 */
export function langOfPath(pathname: string): Lang {
  const p = pathname.replace(/\/index\.html$/, '/');
  if (p === '/en' || p.startsWith('/en/')) return 'en';
  if (p === '/ja' || p.startsWith('/ja/')) return 'ja';
  if (p === '/zh-cn' || p.startsWith('/zh-cn/')) return 'zh-cn';
  return 'ko';
}

/** 언어별 경로를 만든다. 예: pathFor('ja', '/docs') → '/ja/docs' */
export function pathFor(lang: Lang, path: string): string {
  if (/^https?:\/\//.test(path) || path.startsWith('mailto:')) return path;

  const hashIndex = path.indexOf('#');
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : '';
  let base = hashIndex >= 0 ? path.slice(0, hashIndex) : path;
  if (!base) base = '/';

  // 이미 언어 접두사가 붙은 경로는 그 언어를 유지한다.
  const current = langOfPath(base);
  if (current !== 'ko') {
    const prefix = LANG_PREFIX[current];
    base = base.slice(prefix.length) || '/';
  }

  const prefix = LANG_PREFIX[lang];
  const withSlash = base.startsWith('/') ? base : `/${base}`;
  if (withSlash === '/') return prefix ? `${prefix}/${hash}` : `/${hash}`;
  return `${prefix}${withSlash}${hash}`;
}

/** 현재 경로의 다른 언어 경로. 예: '/en/docs/' → switchLangPath(...,'ja') = '/ja/docs/' */
export function switchLangPath(pathname: string, target: Lang): string {
  const clean = pathname.replace(/\/index\.html$/, '/');
  const current = langOfPath(clean);
  const prefix = LANG_PREFIX[current];
  let rest = prefix ? clean.slice(prefix.length) : clean;
  if (!rest.startsWith('/')) rest = `/${rest}`;

  // 404 는 디렉터리가 아니라 파일로 제공되므로 접두사만 바꾼다.
  if (/^\/404\/?$/.test(rest)) {
    return target === 'ko' ? '/404' : `${LANG_PREFIX[target]}/404`;
  }

  if (rest === '/') return target === 'ko' ? '/' : `${LANG_PREFIX[target]}/`;
  return `${LANG_PREFIX[target]}${rest}`;
}

/** 같은 페이지의 모든 언어 경로 (hreflang alternates) */
export function alternates(pathname: string): { lang: Lang; href: string }[] {
  return LANGS.map((lang) => ({ lang, href: switchLangPath(pathname, lang) }));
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
  ja: [
    { href: '/#features', label: '機能', anchor: true },
    { href: '/themes', label: 'テーマ' },
    { href: '/downloads', label: 'ダウンロード' },
    { href: '/docs', label: 'ドキュメント' },
    { href: '/changelog', label: '変更履歴' },
    { href: '/open-source', label: 'オープンソース' },
  ],
  'zh-cn': [
    { href: '/#features', label: '功能', anchor: true },
    { href: '/themes', label: '主题' },
    { href: '/downloads', label: '下载' },
    { href: '/docs', label: '文档' },
    { href: '/changelog', label: '更新日志' },
    { href: '/open-source', label: '开源' },
  ],
};

export interface UiStrings {
  skip: string;
  home: string;
  navLabel: string;
  menu: string;
  close: string;
  themeToLight: string;
  themeToDark: string;
  download: string;
  downloadAria: string;
  langLabel: string;
  langSwitchTo: (name: string) => string;
  footerTitle: string;
  footerDesc: string;
  footerProduct: string;
  footerDev: string;
  footerSecurity: string;
  footerFeatures: string;
  footerThemes: string;
  footerDownload: string;
  footerFaq: string;
  footerDocs: string;
  footerChangelog: string;
  footerOpenSource: string;
  footerPrivacy: string;
  footerSecurityLink: string;
  footerStatus: string;
  footerNoAccount: string;
  footerNoCookies: string;
  footerLicense: string;
  footerLicenseNote: string;
  footerRights: string;
  footerLang: string;
  footerWebsiteSource: string;
  updated: string;
  toc: string;
  onThisPage: string;
  backHome: string;
  readMore: string;
  notFoundTitle: string;
  notFoundLead: string;
  notFoundHome: string;
  notFoundLinks: string;
  productFacts: string;
}

export const UI: Record<Lang, UiStrings> = {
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
    langSwitchTo: (name) => `${name}로 보기`,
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
    footerWebsiteSource: '홈페이지 소스',
    updated: '최종 갱신',
    toc: '이 페이지의 목차',
    onThisPage: '목차',
    backHome: '홈으로',
    readMore: '더 보기',
    notFoundTitle: '페이지를 찾을 수 없습니다',
    notFoundLead: '주소가 바뀌었거나 아직 만들어지지 않은 페이지입니다.',
    notFoundHome: '홈으로',
    notFoundLinks: '문서',
    productFacts: '제품 정보',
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
    langSwitchTo: (name) => `View in ${name}`,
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
    footerWebsiteSource: 'Website source',
    updated: 'Last updated',
    toc: 'On this page',
    onThisPage: 'Contents',
    backHome: 'Back to home',
    readMore: 'Read more',
    notFoundTitle: 'Page not found',
    notFoundLead: 'This address has moved, or the page has not been built yet.',
    notFoundHome: 'Back to home',
    notFoundLinks: 'Docs',
    productFacts: 'Product facts',
  },
  ja: {
    skip: '本文へスキップ',
    home: 'ホームへ',
    navLabel: '主なセクション',
    menu: 'メニュー',
    close: 'メニューを閉じる',
    themeToLight: 'ライトテーマに切り替え',
    themeToDark: 'ダークテーマに切り替え',
    download: 'ダウンロード',
    downloadAria: 'ダウンロードページ',
    langLabel: '言語',
    langSwitchTo: (name) => `${name}で表示`,
    footerTitle: 'サイト情報',
    footerDesc:
      'Windows PC を Android タブレットの Stream Deck・リアルタイムモニターに変えるオープンソースアプリ。外部サーバーはなく、同じネットワーク内だけで接続します。',
    footerProduct: '製品',
    footerDev: '開発',
    footerSecurity: 'セキュリティと情報',
    footerFeatures: '機能',
    footerThemes: 'テーマ',
    footerDownload: 'ダウンロード',
    footerFaq: 'よくある質問',
    footerDocs: 'ドキュメント',
    footerChangelog: '変更履歴',
    footerOpenSource: 'オープンソース',
    footerPrivacy: 'プライバシー',
    footerSecurityLink: 'セキュリティポリシー',
    footerStatus: '検証状況',
    footerNoAccount: 'アカウント登録なし',
    footerNoCookies: '追跡 Cookie なし',
    footerLicense: 'ライセンス',
    footerLicenseNote: 'MIT License',
    footerRights: 'All rights reserved.',
    footerLang: '言語',
    footerWebsiteSource: 'サイトのソース',
    updated: '最終更新',
    toc: 'このページの目次',
    onThisPage: '目次',
    backHome: 'ホームへ',
    readMore: 'もっと見る',
    notFoundTitle: 'ページが見つかりません',
    notFoundLead: 'アドレスが変わったか、まだ作成されていないページです。',
    notFoundHome: 'ホームへ',
    notFoundLinks: 'ドキュメント',
    productFacts: '製品情報',
  },
  'zh-cn': {
    skip: '跳到正文',
    home: '返回首页',
    navLabel: '主要栏目',
    menu: '菜单',
    close: '关闭菜单',
    themeToLight: '切换到浅色主题',
    themeToDark: '切换到深色主题',
    download: '下载',
    downloadAria: '下载页面',
    langLabel: '语言',
    langSwitchTo: (name) => `以${name}查看`,
    footerTitle: '网站信息',
    footerDesc:
      '把 Windows PC 变成 Android 平板上的 Stream Deck 和实时监视器的开源应用。没有外部服务器，只在同一局域网内连接。',
    footerProduct: '产品',
    footerDev: '开发',
    footerSecurity: '安全与隐私',
    footerFeatures: '功能',
    footerThemes: '主题',
    footerDownload: '下载',
    footerFaq: '常见问题',
    footerDocs: '文档',
    footerChangelog: '更新日志',
    footerOpenSource: '开源',
    footerPrivacy: '隐私',
    footerSecurityLink: '安全政策',
    footerStatus: '验证状态',
    footerNoAccount: '无需注册',
    footerNoCookies: '无跟踪 Cookie',
    footerLicense: '许可证',
    footerLicenseNote: 'MIT License',
    footerRights: 'All rights reserved.',
    footerLang: '语言',
    footerWebsiteSource: '网站源码',
    updated: '最后更新',
    toc: '本页目录',
    onThisPage: '目录',
    backHome: '返回首页',
    readMore: '查看更多',
    notFoundTitle: '找不到页面',
    notFoundLead: '该地址已变更，或页面尚未创建。',
    notFoundHome: '返回首页',
    notFoundLinks: '文档',
    productFacts: '产品信息',
  },
};

export function t(lang: Lang): UiStrings {
  return UI[lang];
}

/** 언어별 4종 문구 선택 — 컴포넌트에서 `pick(lang, {ko:'',en:'',ja:'',['zh-cn']:''})` 로 쓴다. */
export function pick<T>(lang: Lang, byLang: Partial<Record<Lang, T>>): T {
  // 번역이 없는 언어는 한국어로 떨어뜨리지 않는다 — ja/zh-cn 화면에 한국어가 섞이던 문제를 막고,
  // 영어가 있으면 영어로, 그것도 없으면 한국어(원문)로 간다.
  return (byLang[lang] ?? (lang === 'ko' ? undefined : byLang.en) ?? byLang.ko)!;
}

/**
 * 언어별 문구 맵에서 값을 꺼낸다. 아직 그 언어로 옮기지 않은 항목은 영어로 대신한다
 * (일본어·중국어 번역이 빠진 곳이 `undefined` 로 그려지지 않게).
 */
export function tr<T>(map: Partial<Record<Lang, T>> & { en: T }, lang: Lang): T {
  return (map[lang] ?? map.en) as T;
}

/** 인라인 문구 도우미: `L(lang, '한국어', 'English', '日本語', '简体中文')` */
export function L(lang: Lang, ko: string, en: string, ja: string, zh: string): string {
  return lang === 'ko' ? ko : lang === 'en' ? en : lang === 'ja' ? ja : zh;
}

export interface ScreenCopy {
  /** 이미지 폴더 이름(`/images/screens/{lang}/`) */
  dir: Lang;
  alt: (key: ScreenKey) => string;
}

export type ScreenKey =
  | 'studioHome'
  | 'studioEditor'
  | 'studioSensors'
  | 'deckMain'
  | 'deckGauges'
  | 'deckMedia'
  | 'deckSettings'
  | 'deckPresets'
  | 'deckOta'
  | 'deckEditor'
  | 'phoneMain';

const SCREEN_ALT: Record<ScreenKey, Record<Lang, string>> = {
  studioHome: {
    ko: 'TRAY Control Deck Studio 홈 화면 미리보기',
    en: 'TRAY Control Deck Studio home screen preview',
    ja: 'TRAY Control Deck Studio のホーム画面プレビュー',
    'zh-cn': 'TRAY Control Deck Studio 主页预览',
  },
  studioEditor: {
    ko: 'TRAY Control Deck Studio 조작대 편집기 미리보기',
    en: 'TRAY Control Deck Studio deck editor preview',
    ja: 'TRAY Control Deck Studio のデッキ編集画面プレビュー',
    'zh-cn': 'TRAY Control Deck Studio 面板编辑器预览',
  },
  studioSensors: {
    ko: 'TRAY Control Deck Studio 센서 화면 미리보기',
    en: 'TRAY Control Deck Studio sensors screen preview',
    ja: 'TRAY Control Deck Studio のセンサー画面プレビュー',
    'zh-cn': 'TRAY Control Deck Studio 传感器页面预览',
  },
  deckMain: {
    ko: 'TRAY Control Deck 태블릿 조작대 미리보기',
    en: 'TRAY Control Deck tablet deck preview',
    ja: 'TRAY Control Deck タブレットデッキのプレビュー',
    'zh-cn': 'TRAY Control Deck 平板面板预览',
  },
  deckGauges: {
    ko: 'TRAY Control Deck 태블릿 센서 페이지 미리보기',
    en: 'TRAY Control Deck tablet gauges page preview',
    ja: 'TRAY Control Deck タブレットのゲージ画面プレビュー',
    'zh-cn': 'TRAY Control Deck 平板仪表页面预览',
  },
  deckMedia: {
    ko: 'TRAY Control Deck 태블릿 미디어 페이지 미리보기',
    en: 'TRAY Control Deck tablet media page preview',
    ja: 'TRAY Control Deck タブレットのメディア画面プレビュー',
    'zh-cn': 'TRAY Control Deck 平板媒体页面预览',
  },
  deckSettings: {
    ko: 'TRAY Control Deck 태블릿 설정 시트 미리보기',
    en: 'TRAY Control Deck tablet settings sheet preview',
    ja: 'TRAY Control Deck タブレットの設定シートプレビュー',
    'zh-cn': 'TRAY Control Deck 平板设置面板预览',
  },
  deckPresets: {
    ko: 'TRAY Control Deck 프리셋 가져오기 화면 미리보기',
    en: 'TRAY Control Deck preset import preview',
    ja: 'TRAY Control Deck プリセット読み込み画面プレビュー',
    'zh-cn': 'TRAY Control Deck 预设导入界面预览',
  },
  deckOta: {
    ko: 'TRAY Control Deck 번들 업데이트 센터 미리보기',
    en: 'TRAY Control Deck bundle update centre preview',
    ja: 'TRAY Control Deck バンドル更新センターのプレビュー',
    'zh-cn': 'TRAY Control Deck 资源包更新中心预览',
  },
  deckEditor: {
    ko: 'TRAY Control Deck 태블릿 타일 편집 화면 미리보기',
    en: 'TRAY Control Deck tablet tile editor preview',
    ja: 'TRAY Control Deck タブレットのタイル編集画面プレビュー',
    'zh-cn': 'TRAY Control Deck 平板磁贴编辑界面预览',
  },
  phoneMain: {
    ko: 'TRAY Control Deck 폰 조작대 미리보기',
    en: 'TRAY Control Deck phone deck preview',
    ja: 'TRAY Control Deck スマートフォンデッキのプレビュー',
    'zh-cn': 'TRAY Control Deck 手机面板预览',
  },
};

/** `/images/screens/{lang}/{name}.webp` (+ `-760`, `-mobile`) */
export function screen(lang: Lang, key: ScreenKey, variant: 'full' | 'small' | 'mobile' = 'full'): string {
  const name = {
    studioHome: 'studio-home',
    studioEditor: 'studio-editor',
    studioSensors: 'studio-sensors',
    deckMain: 'deck-main',
    deckGauges: 'deck-gauges',
    deckMedia: 'deck-media',
    deckSettings: 'deck-settings',
    deckPresets: 'deck-presets',
    deckOta: 'deck-ota',
    deckEditor: 'deck-editor',
    phoneMain: 'deck-phone-main',
  }[key];
  const suffix = variant === 'full' ? '' : variant === 'small' ? '-760' : '-mobile';
  return `/images/screens/${lang}/${name}${suffix}.webp`;
}

export function screenAlt(lang: Lang, key: ScreenKey): string {
  return SCREEN_ALT[key][lang];
}
