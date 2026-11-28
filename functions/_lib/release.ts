/**
 * 제품 버전·배포 자산의 단일 출처.
 *
 * 쓰는 곳
 *   - 홈페이지 다운로드 카드·해시 표시 (src/lib/downloads.ts 가 이 파일을 import)
 *   - `GET /api/version` (functions/api/version.ts) — 실행 중인 앱이 최신 버전을 확인할 때
 *
 * 두 가지 사실을 구분한다. 이 구분이 이 파일의 핵심이다.
 *
 *   1) PRODUCT_RELEASE — v1.5.0. 기능은 확정되었지만 **설치 파일이 아직 GitHub Release 에
 *      업로드되지 않았다.** 그래서 크기·SHA-256 을 모르며, 여기에는 기대 파일 이름만 둔다.
 *      (거짓 용량·거짓 해시·거짓 직링크를 만들지 않는다.)
 *   2) PUBLISHED_RELEASE — v1.3.0. 실제로 게시된 릴리스이고, 아래 크기·SHA-256 은
 *      GitHub Release `v1.3.0` 자산의 실제 값이다. 지금 사용자가 내려받을 수 있는 배포본이며
 *      GitHub API 조회가 실패해도 카드가 "업로드 대기"로 되돌아가지 않게 하는 근거다.
 *
 *   v1.4.0(4개 언어 i18n)은 소스만 완성되었고 바이너리를 배포하지 않았다 →
 *   v1.5.0 릴리스에 6종 설치 파일과 함께 올라간다.
 *
 * 값의 출처: GitHub Release `v1.3.0` 자산의 실제 크기와 SHA-256(digest).
 *   TRAY_Control_Deck_Setup.exe   66,040,442 B  fa60552b…
 *   TRAY_Control_Deck_Tablet.apk   3,338,570 B  e620cb39…
 *   TRAY_Control_Deck_Phone.apk    3,338,578 B  6eb62747…
 *   SHA256SUMS.txt                       283 B  7a76bb64…
 * 릴리스 노트의 표·`SHA256SUMS.txt`와 같은 값이다.
 *
 * 이 파일은 Astro(Vite)와 Pages Functions(esbuild) 양쪽에서 읽히므로
 * import.meta.env 같은 빌드 도구 전용 값이나 다른 모듈 의존을 두지 않는다.
 */

export const REPO_URL = 'https://github.com/traydev0328/tray-control-deck';
export const RELEASES_URL = `${REPO_URL}/releases`;

export type TargetId = 'windows' | 'tablet' | 'phone';
export type Edition = 'ko' | 'en';

/** 덮어쓰기로 업데이트되는 앱(in_place)과 따로 설치하는 앱(separate_app)을 구분한다. */
export type UpdateMode = 'in_place' | 'separate_app';

export const TARGET_ORDER: TargetId[] = ['windows', 'tablet', 'phone'];
export const EDITION_ORDER: Edition[] = ['ko', 'en'];

export interface PlatformFact {
  id: TargetId;
  appName: string;
  platform: 'Windows' | 'Android';
  /** Android 패키지 ID (Windows 는 null). 업데이트 방식 판단에 쓴다. */
  packageId: string | null;
  updateMode: UpdateMode;
}

/**
 * 세 대상의 공통 사실. 한국어 기본판과 English 에디션은 **같은 앱**이다
 * (패키지 ID·서명 키·versionCode 동일, 기본 언어만 다름) → 서로 덮어쓰기 업데이트된다.
 */
export const PLATFORMS: Record<TargetId, PlatformFact> = {
  windows: {
    id: 'windows',
    appName: 'TRAY Control Deck Engine + Studio',
    platform: 'Windows',
    packageId: null,
    updateMode: 'in_place',
  },
  tablet: {
    id: 'tablet',
    appName: 'TRAY Control Deck (Tablet)',
    platform: 'Android',
    packageId: 'com.tray.controldeck',
    updateMode: 'in_place',
  },
  phone: {
    id: 'phone',
    appName: 'TRAY Deck Phone',
    platform: 'Android',
    packageId: 'com.tray.controldeck.phone',
    updateMode: 'separate_app',
  },
};

export interface EditionFact {
  id: Edition;
  /** 다운로드 카드·API 에 표시하는 이름. */
  label: { ko: string; en: string };
  /** 기본 UI 언어 */
  language: string;
  /** 설치 프로그램 화면 언어 기본값 (Windows 만 해당, Android 는 null) */
  installerLocale: string | null;
}

export const EDITIONS: EditionFact[] = [
  {
    id: 'ko',
    label: { ko: '한국어 기본', en: 'Korean default' },
    language: 'ko-KR',
    installerLocale: 'Korean',
  },
  {
    id: 'en',
    label: { ko: 'English 에디션', en: 'English edition' },
    language: 'en-US',
    installerLocale: 'English',
  },
];

/**
 * v1.5.0 — 기능 확정, 설치 파일 업로드 전.
 *
 * 릴리스가 실제로 게시되면 `functions/api/version.ts` 가 GitHub API 에서 자산 URL·크기·SHA-256 을
 * 읽어 이 정적 메타데이터를 대체한다(정적 값은 오프라인·API 실패 시의 기준선).
 */
export const PRODUCT_RELEASE = {
  product: 'TRAY Control Deck',
  version: '1.5.0',
  tag: 'v1.5.0',
  /** Android versionCode (v1.4.0 = 5) */
  androidVersionCode: 6,
  /** 프로그램이 지원하는 UI 언어 4개 */
  languages: ['ko', 'en', 'ja', 'zh-CN'],
  releaseUrl: `${REPO_URL}/releases/tag/v1.5.0`,
  /** v1.5.0 개발 상태 — 릴리스가 게시되면 `published` 가 된다. */
  status: 'pending_upload' as 'pending_upload' | 'published',
  /** 기대 자산 이름(플랫폼 × 에디션). 업로드 전이므로 여기에는 이름만 있다. */
  assets: {
    windows: { ko: 'TRAY_Control_Deck_Setup.exe', en: 'TRAY_Control_Deck_Setup_EN.exe' },
    tablet: { ko: 'TRAY_Control_Deck_Tablet.apk', en: 'TRAY_Control_Deck_Tablet_EN.apk' },
    phone: { ko: 'TRAY_Control_Deck_Phone.apk', en: 'TRAY_Control_Deck_Phone_EN.apk' },
  } satisfies Record<TargetId, Record<Edition, string>>,
  checksums: { name: 'SHA256SUMS.txt' },
} as const;

/** 기대 자산 이름을 돌려준다. 예: expectedAssetName('tablet','en') → 'TRAY_Control_Deck_Tablet_EN.apk' */
export function expectedAssetName(platform: TargetId, edition: Edition): string {
  return PRODUCT_RELEASE.assets[platform][edition];
}

export interface ReleaseAssetFact {
  /** GitHub Release 자산 파일 이름(다운로드 URL 의 마지막 조각). */
  name: string;
  appName: string;
  platform: 'Windows' | 'Android';
  /** Android 패키지 ID (Windows 는 null). 업데이트 방식 판단에 쓴다. */
  packageId: string | null;
  size: number;
  sha256: string;
  updateMode: UpdateMode;
}

/** 실제로 배포된 최신 릴리스 — GitHub Release v1.3.0 의 확인된 자산 사실. */
export const PUBLISHED_RELEASE = {
  product: 'TRAY Control Deck',
  version: '1.3.0',
  tag: 'v1.3.0',
  /** 릴리스 노트에 적힌 출시일(Asia/Seoul). */
  releasedAt: '2026-11-28',
  /** GitHub 가 기록한 게시 시각(UTC). */
  publishedAt: '2026-11-28T06:19:39Z',
  releaseUrl: `${REPO_URL}/releases/tag/v1.3.0`,
  checksums: {
    name: 'SHA256SUMS.txt',
    size: 283,
    sha256: '7a76bb640b13ea495307c0500f208929571261d2f40ee3f108dbb4d2572687e1',
  },
  assets: {
    windows: {
      name: 'TRAY_Control_Deck_Setup.exe',
      appName: 'TRAY Control Deck Engine + Studio',
      platform: 'Windows',
      packageId: null,
      size: 66040442,
      sha256: 'fa60552bd6366dcabb4a59c4b8c465ba5dacfac6388a4e32f7907ced5bc44708',
      updateMode: 'in_place',
    },
    tablet: {
      name: 'TRAY_Control_Deck_Tablet.apk',
      appName: 'TRAY Control Deck (Tablet)',
      platform: 'Android',
      packageId: 'com.tray.controldeck',
      size: 3338570,
      sha256: 'e620cb39a2f8f300e7553c2542820d252a2703ae8a3192aaf53b6952e35c713f',
      updateMode: 'in_place',
    },
    phone: {
      name: 'TRAY_Control_Deck_Phone.apk',
      appName: 'TRAY Deck Phone',
      platform: 'Android',
      packageId: 'com.tray.controldeck.phone',
      size: 3338578,
      sha256: '6eb62747b2457754b0d4fe60e0664e489214f580a550b3e3e2f8d91e10f4d138',
      updateMode: 'separate_app',
    },
  } satisfies Record<TargetId, ReleaseAssetFact>,
} as const;

/** v1.4.0 은 소스만 완성되었고 설치 파일을 배포하지 않았다 — 이력 표시용. */
export const EDITION_RELEASE = {
  version: '1.4.0',
  tag: 'v1.4.0',
  languages: ['ko', 'en', 'ja', 'zh-CN'],
  status: 'source_only' as const,
  summary: {
    ko: '4개 언어(ko·en·ja·zh-CN)와 첫 실행 언어 선택. 소스만 완성되었고 설치 파일은 v1.5.0 에서 함께 배포합니다.',
    en: 'Four UI languages (ko, en, ja, zh-CN) with a first-run language picker. Source only — the installers ship with v1.5.0.',
  },
} as const;

/** 버전이 고정된 릴리스 자산 URL — `releases/download/<tag>/<파일명>`. */
export function assetUrl(name: string, tag: string = PUBLISHED_RELEASE.tag): string {
  return `${REPO_URL}/releases/download/${tag}/${encodeURIComponent(name)}`;
}

/** GitHub API 주소(공개 읽기 전용). */
export const API_RELEASES_URL = 'https://api.github.com/repos/traydev0328/tray-control-deck/releases';
