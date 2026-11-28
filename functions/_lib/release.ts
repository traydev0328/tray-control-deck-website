/**
 * 제품 버전·배포 자산의 단일 출처.
 *
 * 쓰는 곳
 *   - 홈페이지 다운로드 카드·해시 표시 (src/lib/downloads.ts 가 이 파일을 import)
 *   - `GET /api/version` (functions/api/version.ts) — 실행 중인 앱이 최신 버전을 확인할 때
 *
 * 두 가지 사실을 구분한다. 이 구분이 이 파일의 핵심이다.
 *
 *   1) PRODUCT_RELEASE — v1.5.0. 제품 버전과 지원 범위(언어·플랫폼·타깃 이름).
 *   2) PUBLISHED_RELEASE — v1.5.0. **8종 설치 파일이 모두 GitHub Release 에 게시된** 릴리스의
 *      실제 크기·SHA-256. GitHub API 조회가 실패해도 카드가 "업로드 대기"로 되돌아가지 않게
 *      하는 근거이며, `SHA256SUMS.txt` 와 릴리스 노트의 값과 같다.
 *
 * 8종 = 3 플랫폼 × 2 에디션(Windows·태블릿·폰, 한국어 기본·English) + 호스트 2종(Linux x64·macOS arm64).
 * iOS/iPadOS 는 설치 파일이 없다 — Safari 에서 엔진의 `/deck` 을 홈 화면에 추가하는 PWA 다.
 *
 * 값의 출처: GitHub Release `v1.5.0` 자산의 실제 크기와 SHA-256(digest), 2026-11-28 18:47 KST 확인.
 *   TRAY_Control_Deck_Setup.exe       66,277,758 B  659ffc41…
 *   TRAY_Control_Deck_Setup_EN.exe    66,248,105 B  0da6eed2…
 *   TRAY_Control_Deck_Linux_x64.tar.gz 49,593,182 B  b924ad82…
 *   TRAY_Control_Deck_macOS_arm64.tar.gz 45,983,717 B 3dee9d40…
 *   TRAY_Control_Deck_Tablet.apk        3,451,758 B  5e269b76…
 *   TRAY_Control_Deck_Tablet_EN.apk     3,451,758 B  88ee696b…
 *   TRAY_Control_Deck_Phone.apk         3,451,802 B  22998475…
 *   TRAY_Control_Deck_Phone_EN.apk      3,451,802 B  a6cae80b…
 *   SHA256SUMS.txt                            779 B  4397c327…
 *
 * 이 파일은 Astro(Vite)와 Pages Functions(esbuild) 양쪽에서 읽히므로
 * import.meta.env 같은 빌드 도구 전용 값이나 다른 모듈 의존을 두지 않는다.
 */

export const REPO_URL = 'https://github.com/traydev0328/tray-control-deck';
export const RELEASES_URL = `${REPO_URL}/releases`;

export type TargetId = 'windows' | 'tablet' | 'phone';
/** 설치 파일이 하나뿐인 호스트(Linux·macOS). 에디션 구분이 없다. */
export type HostId = 'linux' | 'macos';
export type Edition = 'ko' | 'en';

/** 덮어쓰기로 업데이트되는 앱(in_place)과 따로 설치하는 앱(separate_app)을 구분한다. */
export type UpdateMode = 'in_place' | 'separate_app';

export const TARGET_ORDER: TargetId[] = ['windows', 'tablet', 'phone'];
export const HOST_ORDER: HostId[] = ['linux', 'macos'];
export const EDITION_ORDER: Edition[] = ['ko', 'en'];

/** GitHub Release 에 올라간 설치 파일 수 — 3 플랫폼 × 2 에디션 + 호스트 2종 = 8종. */
export const INSTALLER_COUNT = TARGET_ORDER.length * EDITION_ORDER.length + HOST_ORDER.length;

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

export interface HostFact {
  id: HostId;
  appName: string;
  platform: 'Linux' | 'macOS';
  /** 압축을 풀면 나오는 실행 파일과 Studio 주소. */
  run: string;
}

/** Linux·macOS 는 같은 엔진 코어의 자체 포함 콘솔 호스트 — 브라우저 Studio + 웹 덱. */
export const HOSTS: Record<HostId, HostFact> = {
  linux: {
    id: 'linux',
    appName: 'TRAY Control Deck Host (Linux x64)',
    platform: 'Linux',
    run: './TrayControlDeck.Engine --studio',
  },
  macos: {
    id: 'macos',
    appName: 'TRAY Control Deck Host (macOS arm64)',
    platform: 'macOS',
    run: './TrayControlDeck.Engine --studio',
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
 * v1.5.0 — 제품이 약속하는 버전과 자산 이름.
 * 크기·SHA-256 은 아래 PUBLISHED_RELEASE(실제 게시된 사실)에 있다.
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
  /** v1.5.0 은 8종 설치 파일과 함께 게시되었다. */
  status: 'published' as 'pending_upload' | 'partial' | 'published',
  /** 설치 파일 8종의 자산 이름(플랫폼 × 에디션, 그리고 호스트). */
  assets: {
    windows: { ko: 'TRAY_Control_Deck_Setup.exe', en: 'TRAY_Control_Deck_Setup_EN.exe' },
    tablet: { ko: 'TRAY_Control_Deck_Tablet.apk', en: 'TRAY_Control_Deck_Tablet_EN.apk' },
    phone: { ko: 'TRAY_Control_Deck_Phone.apk', en: 'TRAY_Control_Deck_Phone_EN.apk' },
  } satisfies Record<TargetId, Record<Edition, string>>,
  hosts: {
    linux: 'TRAY_Control_Deck_Linux_x64.tar.gz',
    macos: 'TRAY_Control_Deck_macOS_arm64.tar.gz',
  } satisfies Record<HostId, string>,
  checksums: { name: 'SHA256SUMS.txt' },
} as const;

/** 기대 자산 이름을 돌려준다. 예: expectedAssetName('tablet','en') → 'TRAY_Control_Deck_Tablet_EN.apk' */
export function expectedAssetName(platform: TargetId, edition: Edition): string {
  return PRODUCT_RELEASE.assets[platform][edition];
}

/** 호스트 자산 이름. 예: expectedHostAssetName('linux') → 'TRAY_Control_Deck_Linux_x64.tar.gz' */
export function expectedHostAssetName(host: HostId): string {
  return PRODUCT_RELEASE.hosts[host];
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

export interface HostAssetFact {
  name: string;
  appName: string;
  platform: 'Linux' | 'macOS';
  size: number;
  sha256: string;
}

/**
 * 실제로 게시된 최신 릴리스 — GitHub Release v1.5.0 의 확인된 자산 사실(8종 + 체크섬).
 * GitHub API 가 없거나 digest 를 주지 않아도 이 값으로 카드를 채운다.
 */
export const PUBLISHED_RELEASE = {
  product: 'TRAY Control Deck',
  version: '1.5.0',
  tag: 'v1.5.0',
  /** 릴리스 노트에 적힌 출시일(Asia/Seoul). */
  releasedAt: '2026-11-28',
  /** GitHub 가 기록한 게시 시각(UTC). */
  publishedAt: '2026-11-28T09:39:12Z',
  releaseUrl: `${REPO_URL}/releases/tag/v1.5.0`,
  checksums: {
    name: 'SHA256SUMS.txt',
    size: 779,
    sha256: '4397c32748fbf8f7b4363dd9db54dee88157928d64b64aea6bc598707002bf61',
  },
  assets: {
    windows: {
      ko: {
        name: 'TRAY_Control_Deck_Setup.exe',
        appName: 'TRAY Control Deck Engine + Studio',
        platform: 'Windows',
        packageId: null,
        size: 66277758,
        sha256: '659ffc41c70e6b24d47b82fca805d67451d1aa0171242ccc26e8f5c21c3c57c4',
        updateMode: 'in_place',
      },
      en: {
        name: 'TRAY_Control_Deck_Setup_EN.exe',
        appName: 'TRAY Control Deck Engine + Studio',
        platform: 'Windows',
        packageId: null,
        size: 66248105,
        sha256: '0da6eed21a68077c73a3c5f1de2d42e8ed3a96a20ee0f8dce6b28b30031f81c7',
        updateMode: 'in_place',
      },
    },
    tablet: {
      ko: {
        name: 'TRAY_Control_Deck_Tablet.apk',
        appName: 'TRAY Control Deck (Tablet)',
        platform: 'Android',
        packageId: 'com.tray.controldeck',
        size: 3451758,
        sha256: '5e269b76ef9ba8bd4b6a580e1d9b0f526269ca14ebb28223b92280e8900f1755',
        updateMode: 'in_place',
      },
      en: {
        name: 'TRAY_Control_Deck_Tablet_EN.apk',
        appName: 'TRAY Control Deck (Tablet)',
        platform: 'Android',
        packageId: 'com.tray.controldeck',
        size: 3451758,
        sha256: '88ee696b797973ba1e73279a4583f427c5edbbcba25a357509adf4dd8e0e3cad',
        updateMode: 'in_place',
      },
    },
    phone: {
      ko: {
        name: 'TRAY_Control_Deck_Phone.apk',
        appName: 'TRAY Deck Phone',
        platform: 'Android',
        packageId: 'com.tray.controldeck.phone',
        size: 3451802,
        sha256: '2299847534c9e405f63e7545bba6f559cb928a6d69357b659308d94194e1a11d',
        updateMode: 'separate_app',
      },
      en: {
        name: 'TRAY_Control_Deck_Phone_EN.apk',
        appName: 'TRAY Deck Phone',
        platform: 'Android',
        packageId: 'com.tray.controldeck.phone',
        size: 3451802,
        sha256: 'a6cae80b531684fd5131134f0f6c084e42039581632e8fa303f06eb6c6c3a5e5',
        updateMode: 'separate_app',
      },
    },
  } satisfies Record<TargetId, Record<Edition, ReleaseAssetFact>>,
  hosts: {
    linux: {
      name: 'TRAY_Control_Deck_Linux_x64.tar.gz',
      appName: 'TRAY Control Deck Host (Linux x64)',
      platform: 'Linux',
      size: 49593182,
      sha256: 'b924ad82832c543ee8bd60dae036a6e3d1d1760e7eb3a68b2f3d4bf067eabc48',
    },
    macos: {
      name: 'TRAY_Control_Deck_macOS_arm64.tar.gz',
      appName: 'TRAY Control Deck Host (macOS arm64)',
      platform: 'macOS',
      size: 45983717,
      sha256: '3dee9d4030ed4525800b9081db485b034777a7e7d409696985ee1896e40a3c5d',
    },
  } satisfies Record<HostId, HostAssetFact>,
} as const;

/** iOS/iPadOS — 설치 파일 없이 Safari 에서 웹 덱을 홈 화면에 추가하는 PWA. */
export const IOS_PWA = {
  name: 'PWA (no .ipa)',
  path: '/deck/',
  note: {
    ko: '엔진이 켜진 PC의 주소에서 /deck/ 을 Safari로 열고 인증서를 한 번 받아들인 뒤 [홈 화면에 추가]를 고릅니다. 전체 화면으로 실행되고 PC의 짧은 코드로 페어링합니다. Apple 개발자 인증서가 없어 .ipa 는 만들지 않습니다.',
    en: 'Open /deck/ on the engine PC in Safari, accept the certificate once and choose Add to Home Screen. It runs full screen and pairs with the PC’s short code. There is no .ipa because there is no Apple developer certificate.',
  },
} as const;

/**
 * v1.6.0 — 다음 제품 버전. OTA 풀 소스 번들의 대상이며, 2026-11-28 현재 GitHub 에 태그·릴리스가 없다.
 *
 * 홈페이지와 API 는 이 값을 "다음 버전(준비 중)"으로만 쓴다. v1.6.0 릴리스에 설치 파일이 올라오면
 * 버전 아카이브가 자동으로 v1.6.0 을 최신 안정판으로 올리고, `tray-deck-web-bundle-v1.6.0.zip` 이
 * 함께 올라오면 /api/version 의 ota 블록이 실제 bundleUrl·sha256 을 채운다. 두 경우 모두 코드 수정이 필요 없다.
 */
export const NEXT_RELEASE = {
  product: 'TRAY Control Deck',
  version: '1.6.0',
  tag: 'v1.6.0',
  /** OTA 번들 자산 이름 — `scripts/build-web-bundle.py` 가 만드는 파일. */
  bundleName: 'tray-deck-web-bundle-v1.6.0.zip',
  /** 이 번들을 받아들이는 최소 네이티브(APK·Setup) 버전. 그보다 낮으면 APK 재설치를 안내한다. */
  minNativeVersion: '1.6.0',
  androidVersionCode: 6,
  status: 'in_development' as const,
  /** 번들이 바꾸는 범위 — 네이티브(소켓·햅틱·지문)는 APK 그대로 둔다. */
  applies: ['ui', 'themes', 'i18n', 'presets', 'actions'] as const,
  /** 롤백 워치독이 새 번들을 지켜보는 시간(지시서: 3~5초, 여기서는 3초). */
  rollbackWatchMs: 3000,
  summary: {
    ko: 'UI·테마·언어팩·프리셋·동작 카탈로그를 APK 재설치 없이 번들 ZIP으로 교체합니다. SHA-256 검증 뒤 폴더 스왑, 3초 안에 뜨지 않으면 자동 롤백.',
    en: 'UI, themes, language packs, presets and the action catalog arrive as a bundle ZIP instead of a new APK. Verify SHA-256, swap the folder, and roll back automatically if it does not render within three seconds.',
  },
  features: {
    ko: [
      'OTA 풀 소스 핫-업데이트(번들 ZIP · SHA-256 · 3초 자동 롤백)',
      'S23 Ultra 60fps 렉 제로 모드',
      '앱 안에서 버튼·매크로 직접 편집',
      '사운드 반응형 테마와 커스텀 햅틱',
      '덱 백업·복원, 제스처 멀티 액션, 슬라이더·다이얼, PC 계기판',
      '지문/PIN 잠금과 커뮤니티 프리셋 스토어',
    ],
    en: [
      'OTA full-source hot update (bundle ZIP, SHA-256, 3-second auto rollback)',
      'Zero-jank 60fps mode for the S23 Ultra',
      'Edit buttons and macros inside the app',
      'Sound-reactive themes and custom haptics',
      'Deck backup/restore, gesture multi-actions, sliders and dials, PC gauges',
      'Biometric/PIN gate and the community preset store',
    ],
  },
} as const;

/** OTA 번들 자산 이름에서 버전을 읽는다. 예: `tray-deck-web-bundle-v1.6.0.zip` → `1.6.0` */
export function bundleVersionOf(name: string): string | null {
  const match = /^tray-deck-web-bundle-v?(\d+(?:\.\d+)*)\.zip$/i.exec(name.trim());
  return match ? match[1] : null;
}

/** OTA 번들 자산 이름. */
export function bundleAssetName(version: string): string {
  return `tray-deck-web-bundle-v${version}.zip`;
}

/**
 * 오픈소스 전체 소스 ZIP — GitHub Release `v1.5.0` 자산.
 * 2026-11-28 19:4x KST 에 릴리스에 추가했고, 값은 내려받은 파일의 실측 크기·SHA-256 이다.
 * 설치 파일 8종의 `SHA256SUMS.txt` 와는 별도 파일이라, 홈페이지·API 는 이 파일의 해시를 따로 표기한다.
 */
export const SOURCE_ARCHIVE = {
  name: 'TRAY_Control_Deck_Source_v1.5.0.zip',
  size: 59055263,
  sha256: '77dc916aadeee6912353b152add60f3740eec8a9cca603b43575c3ad7381097c',
  version: '1.5.0',
  tag: 'v1.5.0',
  url: assetUrl('TRAY_Control_Deck_Source_v1.5.0.zip', 'v1.5.0'),
} as const;

/**
 * GitHub 이 태그에서 만들어 주는 소스 아카이브 — 업로드 없이 항상 받을 수 있다.
 * 태그가 없는 버전(v1.4.0·v1.6.0)에는 이 주소가 없다.
 */
export function tagArchiveUrl(tag: string): string {
  return `${REPO_URL}/archive/refs/tags/${tag}.zip`;
}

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
