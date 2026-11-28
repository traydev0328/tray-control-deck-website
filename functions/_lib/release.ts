/**
 * 제품 버전·배포 자산의 단일 출처.
 *
 * 쓰는 곳
 *   - 홈페이지 다운로드 카드·해시 표시 (src/lib/downloads.ts 가 이 파일을 import)
 *   - `GET /api/version` (functions/api/version.ts) — 실행 중인 앱이 최신 버전을 확인할 때
 *
 * 두 가지 사실을 구분한다. 이 구분이 이 파일의 핵심이다.
 *
 *   1) PRODUCT_RELEASE — v1.6.1. 제품 버전과 지원 범위(언어·플랫폼·타깃 이름).
 *   2) PUBLISHED_RELEASE — v1.6.1. **11종 자산이 모두 GitHub Release 에 게시된** 릴리스의
 *      실제 크기·SHA-256. GitHub API 조회가 실패해도 카드가 "업로드 대기"로 되돌아가지 않게
 *      하는 근거이며, `SHA256SUMS.txt` 와 릴리스 노트의 값과 같다.
 *
 * 8종 = 3 플랫폼 × 2 에디션(Windows·태블릿·폰, 한국어 기본·English) + 호스트 2종(Linux x64·macOS arm64).
 * 여기에 OTA 웹 번들·전체 소스 ZIP·SHA256SUMS.txt 를 더해 릴리스 자산은 11종이다.
 * iOS/iPadOS 는 설치 파일이 없다 — Safari 에서 엔진의 `/deck` 을 홈 화면에 추가하는 PWA 다.
 *
 * 값의 출처: GitHub Release `v1.6.1` 자산의 실제 크기와 SHA-256(digest), 2026-11-28 23:38 KST 확인.
 *   TRAY_Control_Deck_Setup.exe       66,310,419 B  9db13d15…
 *   TRAY_Control_Deck_Setup_EN.exe    66,301,785 B  0c0d722e…
 *   TRAY_Control_Deck_Linux_x64.tar.gz 49,678,888 B  4a5989fc…
 *   TRAY_Control_Deck_macOS_arm64.tar.gz 46,055,798 B 137acada…
 *   TRAY_Control_Deck_Tablet.apk        3,534,939 B  2e9cf9ce…
 *   TRAY_Control_Deck_Tablet_EN.apk     3,534,939 B  93db7ff8…
 *   TRAY_Control_Deck_Phone.apk         3,534,983 B  9a20318e…
 *   TRAY_Control_Deck_Phone_EN.apk      3,534,983 B  daa8e72d…
 *   tray-deck-web-bundle-1.6.1.zip        651,007 B  04b89577…
 *   TRAY_Control_Deck_Source_v1.6.1.zip 2,637,467 B  f2d7b666…
 *   SHA256SUMS.txt                            876 B  f8f27fa6…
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
 * v1.6.0 — 제품이 약속하는 버전과 자산 이름.
 * 크기·SHA-256 은 아래 PUBLISHED_RELEASE(실제 게시된 사실)에 있다.
 */
export const PRODUCT_RELEASE = {
  product: 'TRAY Control Deck',
  version: '1.6.1',
  tag: 'v1.6.1',
  /** Android versionCode (v1.5.0 = 6, v1.6.0 = 7) */
  androidVersionCode: 8,
  /** 프로그램이 지원하는 UI 언어 4개 */
  languages: ['ko', 'en', 'ja', 'zh-CN'],
  releaseUrl: `${REPO_URL}/releases/tag/v1.6.1`,
  /** v1.6.1 은 8종 설치 파일 + OTA 번들 + 전체 소스 + 체크섬, 11종과 함께 게시되었다. */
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
 * 실제로 게시된 최신 릴리스 — GitHub Release v1.6.1 의 확인된 자산 사실(8종 + 번들 + 소스 + 체크섬).
 * GitHub API 가 없거나 digest 를 주지 않아도 이 값으로 카드를 채운다.
 */
export const PUBLISHED_RELEASE = {
  product: 'TRAY Control Deck',
  version: '1.6.1',
  tag: 'v1.6.1',
  /** 릴리스 노트에 적힌 출시일(Asia/Seoul). */
  releasedAt: '2026-11-28',
  /** GitHub 가 기록한 게시 시각(UTC). */
  publishedAt: '2026-11-28T14:38:37Z',
  releaseUrl: `${REPO_URL}/releases/tag/v1.6.1`,
  checksums: {
    name: 'SHA256SUMS.txt',
    size: 876,
    sha256: 'f8f27fa64e19ca586279db47a1a0eb77b6c17b353a118a455ea045ea1839e720',
  },
  assets: {
    windows: {
      ko: {
        name: 'TRAY_Control_Deck_Setup.exe',
        appName: 'TRAY Control Deck Engine + Studio',
        platform: 'Windows',
        packageId: null,
        size: 66310419,
        sha256: '9db13d15c4dda0ef61c8c672795b5829ab22c650d369e8eb467357f99dcd5821',
        updateMode: 'in_place',
      },
      en: {
        name: 'TRAY_Control_Deck_Setup_EN.exe',
        appName: 'TRAY Control Deck Engine + Studio',
        platform: 'Windows',
        packageId: null,
        size: 66301785,
        sha256: '0c0d722e9178582311f12f7f8855ed0e5e0ceefc17e5332662d74d71ee8dc651',
        updateMode: 'in_place',
      },
    },
    tablet: {
      ko: {
        name: 'TRAY_Control_Deck_Tablet.apk',
        appName: 'TRAY Control Deck (Tablet)',
        platform: 'Android',
        packageId: 'com.tray.controldeck',
        size: 3534939,
        sha256: '2e9cf9ce856fa69c78658dc054ed8fcca5c092bbd37ecfee70cab3f642eead22',
        updateMode: 'in_place',
      },
      en: {
        name: 'TRAY_Control_Deck_Tablet_EN.apk',
        appName: 'TRAY Control Deck (Tablet)',
        platform: 'Android',
        packageId: 'com.tray.controldeck',
        size: 3534939,
        sha256: '93db7ff8f33a62634900c3dae799ec1323ae2fb6c3a407232f45edca5afa613a',
        updateMode: 'in_place',
      },
    },
    phone: {
      ko: {
        name: 'TRAY_Control_Deck_Phone.apk',
        appName: 'TRAY Deck Phone',
        platform: 'Android',
        packageId: 'com.tray.controldeck.phone',
        size: 3534983,
        sha256: '9a20318ed2e9037d2d8f5ee63d2a33138f4a740faa0a5affd0015318220fc26b',
        updateMode: 'separate_app',
      },
      en: {
        name: 'TRAY_Control_Deck_Phone_EN.apk',
        appName: 'TRAY Deck Phone',
        platform: 'Android',
        packageId: 'com.tray.controldeck.phone',
        size: 3534983,
        sha256: 'daa8e72d17abb939ba698665ec1c1487dbf21a74ed8732a3475dcffacb3cd2ac',
        updateMode: 'separate_app',
      },
    },
  } satisfies Record<TargetId, Record<Edition, ReleaseAssetFact>>,
  hosts: {
    linux: {
      name: 'TRAY_Control_Deck_Linux_x64.tar.gz',
      appName: 'TRAY Control Deck Host (Linux x64)',
      platform: 'Linux',
      size: 49678888,
      sha256: '4a5989fca2d5f022c6360a03d173a0ae630de609803801377b0feb32ffce4ee9',
    },
    macos: {
      name: 'TRAY_Control_Deck_macOS_arm64.tar.gz',
      appName: 'TRAY Control Deck Host (macOS arm64)',
      platform: 'macOS',
      size: 46055798,
      sha256: '137acada8a5ea9dd7996ca10d1b7558bf86af4f557fc95299bc3f8b1b3b811b8',
    },
  } satisfies Record<HostId, HostAssetFact>,
  /** OTA 웹 번들 — 78개 파일(화면·테마·언어팩·프리셋·동작 카탈로그). */
  bundle: {
    name: 'tray-deck-web-bundle-1.6.1.zip',
    size: 651007,
    sha256: '04b8957772a39697b52941a1b9ab67c45f9740edf310b4de7a7f51824e98e75a',
    version: '1.6.1',
  },
  /** 오픈소스 전체 소스 ZIP — 빌드 커밋의 트리 그대로. */
  source: {
    name: 'TRAY_Control_Deck_Source_v1.6.1.zip',
    size: 2637467,
    sha256: 'f2d7b66686cd6d0e71ea88f4912dc0f2e5e5382c7c8320464eac703a3a2c1db9',
  },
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
 * v1.6.1 OTA 풀 소스 번들 — 2026-11-28 GitHub Release `v1.6.1` 에 번들이 함께 게시됐다(available).
 *
 * 홈페이지 `/downloads` 의 OTA 다이어그램과 `/api/version` 의 `ota` 블록이 이 값을 쓴다.
 * 번들 파일이 릴리스에 있으면 /api/version 은 GitHub 자산의 실제 bundleUrl·sha256·size 를 채우고,
 * 조회가 실패하면 이 파일에 적힌 확인된 값으로 대체한다.
 *
 * v1.6.1 번들은 `minNativeVersion 1.6.1` 이다 — 첫 실행 언어 선택 수정이 네이티브(WebView) 쪽에도
 * 걸려 있어서, v1.6.0 네이티브에는 번들을 주지 않고 설치 파일 교체만 안내한다.
 */
/**
 * 최신 웹(OTA) 릴리스 — v1.7.0 은 웹 번들·소스 ZT만 있는 OTA 전용 릴리스다.
 * 네이티브 설치 파일(APK·Setup·호스트)은 v1.6.1 그대로 두고, /api/version 은
 * latestWebVersion 1.7.0 · minNativeVersion 1.6.0 으로 알린다.
 */
export const WEB_RELEASE = {
  version: '1.7.0',
  tag: 'v1.7.0',
  releasedAt: '2026-11-29',
  minNativeVersion: '1.6.0',
  releaseUrl: `${REPO_URL}/releases/tag/v1.7.0`,
  // 값은 v1.7.0 최종 재업로드본의 실측(자동 프로필 행 레이아웃 패치 포함, 2026-11-29 확인).
  bundle: {
    name: 'tray-deck-web-bundle-1.7.0.zip',
    size: 739470,
    sha256: 'c88d99ab886a9168170119d378aab0beba8329f498f43ae95d8f4ecc8977b5a5',
  },
  source: {
    name: 'TRAY_Control_Deck_Source_v1.7.0.zip',
    size: 2086058,
    sha256: 'b234319764d7abc06172c4e006a325a843882433a193a3985e7ef5a20a9148d8',
  },
} as const;

export const OTA_RELEASE = {
  product: 'TRAY Control Deck',
  version: '1.7.0',
  tag: 'v1.7.0',
  /** OTA 번들 자산 이름 — v1.7.0 게시본. */
  bundleName: 'tray-deck-web-bundle-1.7.0.zip',
  /** 이 번들을 받아들이는 최소 네이티브(APK·Setup) 버전. v1.7.0 번들은 v1.6.0 네이티브부터 받는다. */
  minNativeVersion: '1.6.0',
  androidVersionCode: 8,
  status: 'published' as const,
  /** 번들이 바꾸는 범위 — 네이티브(소켓·햅틱·지문)는 APK 그대로 둔다. */
  applies: ['ui', 'themes', 'i18n', 'presets', 'actions'] as const,
  /** 롤백 워치독이 새 번들을 지켜보는 시간(지시서: 3~5초, 여기서는 3초). */
  rollbackWatchMs: 3000,
  summary: {
    ko: 'UI·테마·언어팩·프리셋·동작 카탈로그를 APK 재설치 없이 번들 ZIP으로 교체합니다. SHA-256 검증 뒤 폴더 스왑, 3초 안에 뜨지 않으면 자동 롤백. v1.6.1 번들은 첫 실행 언어 선택 수정을 담았습니다.',
    en: 'UI, themes, language packs, presets and the action catalog arrive as a bundle ZIP instead of a new APK. Verify SHA-256, swap the folder, and roll back automatically if it does not render within three seconds. The v1.6.1 bundle carries the first-run language fix.',
  },
  features: {
    ko: [
      '첫 실행 언어 선택 수정(고른 언어를 저장하고 그 자리에서 시작 · WebView 내부 새로고침 허용)',
      'OTA 풀 소스 핫 업데이트(번들 ZIP 78개 파일 · SHA-256 · 3초 자동 롤백)',
      'S23 Ultra 60fps 렉 제로 모드(자동·최고 화질·저부하)',
      '앱 안에서 버튼·매크로 직접 편집',
      '사운드 반응형 테마와 버튼별 커스텀 햅틱',
      '덱 백업·복원, 제스처 멀티 액션, 터치 슬라이더·다이얼',
      '실시간 PC 계기판 타일과 위험 버튼 지문/PIN 잠금, 커뮤니티 프리셋 스토어',
    ],
    en: [
      'First-run language fix (the choice is saved and the app starts in place; the WebView may reload its own origin)',
      'OTA full-source hot update (78-file bundle ZIP, SHA-256, 3-second auto rollback)',
      'Zero-jank 60fps mode for the S23 Ultra (auto, best quality, low load)',
      'Edit buttons and macros inside the app',
      'Sound-reactive themes and per-button custom haptics',
      'Deck backup/restore, gesture multi-actions, touch sliders and dials',
      'Live PC gauge tiles, biometric/PIN-gated risky buttons and the community preset store',
    ],
  },
} as const;

/** OTA 번들 자산 이름에서 버전을 읽는다. 예: `tray-deck-web-bundle-1.6.0.zip` → `1.6.0` */
export function bundleVersionOf(name: string): string | null {
  const match = /^tray-deck-web-bundle-v?(\d+(?:\.\d+)*)\.zip$/i.exec(name.trim());
  return match ? match[1] : null;
}

/** OTA 번들 자산 이름 — 2026-11-28 v1.6.0 게시본과 같은 접두사(버전 앞에 v 없음). */
export function bundleAssetName(version: string): string {
  return `tray-deck-web-bundle-${version}.zip`;
}

/**
 * 바로 이전 릴리스(v1.6.0)의 확인된 자산 사실 — 바로 앞 릴리스(v1.6.1)와 같은 11종 구성
 * (설치 8 + OTA 번들 + 전체 소스 + 체크섬)이다. 버전 아카이브가 GitHub 조회 없이도 v1.6.0 카드를
 * 실제 파일로 보여 주기 위한 기록이며, 2026-11-28 21:14 KST 확인한 값 그대로다.
 */
export const PREVIOUS_RELEASE = {
  product: 'TRAY Control Deck',
  version: '1.6.0',
  tag: 'v1.6.0',
  /** 릴리스 노트에 적힌 출시일(Asia/Seoul). */
  releasedAt: '2026-11-28',
  /** GitHub 가 기록한 게시 시각(UTC). */
  publishedAt: '2026-11-28T12:14:29Z',
  releaseUrl: `${REPO_URL}/releases/tag/v1.6.0`,
  checksums: {
    name: 'SHA256SUMS.txt',
    size: 876,
    sha256: '1aab4efc50efe3a7b3d43698c14243754474ec5e997360079aea48c5db4fd5cf',
  },
  assets: {
    windows: {
      ko: {
        name: 'TRAY_Control_Deck_Setup.exe',
        appName: 'TRAY Control Deck Engine + Studio',
        platform: 'Windows',
        packageId: null,
        size: 66284205,
        sha256: 'b4395c50f9fc0691fe2afb6f5c979ad26bbec74860390c6bd5ac6b2cb81c6b87',
        updateMode: 'in_place',
      },
      en: {
        name: 'TRAY_Control_Deck_Setup_EN.exe',
        appName: 'TRAY Control Deck Engine + Studio',
        platform: 'Windows',
        packageId: null,
        size: 66282311,
        sha256: 'f3552e9228737bde6b82ea5310ed4cb061d552e1660a45dcaf284e317bff48c5',
        updateMode: 'in_place',
      },
    },
    tablet: {
      ko: {
        name: 'TRAY_Control_Deck_Tablet.apk',
        appName: 'TRAY Control Deck (Tablet)',
        platform: 'Android',
        packageId: 'com.tray.controldeck',
        size: 3534815,
        sha256: '545299708e69b388b850f5f80341f84d58ebec60896a88b62af27d3821ede8ce',
        updateMode: 'in_place',
      },
      en: {
        name: 'TRAY_Control_Deck_Tablet_EN.apk',
        appName: 'TRAY Control Deck (Tablet)',
        platform: 'Android',
        packageId: 'com.tray.controldeck',
        size: 3534815,
        sha256: 'f80af35156f883686c845f7447a1e2c97393749739c700a60bc77b473cb1660d',
        updateMode: 'in_place',
      },
    },
    phone: {
      ko: {
        name: 'TRAY_Control_Deck_Phone.apk',
        appName: 'TRAY Deck Phone',
        platform: 'Android',
        packageId: 'com.tray.controldeck.phone',
        size: 3534863,
        sha256: '8ed2a10504877c1b44b1bd0d0850a74363d939630835ea7c1f5d686e403d312f',
        updateMode: 'separate_app',
      },
      en: {
        name: 'TRAY_Control_Deck_Phone_EN.apk',
        appName: 'TRAY Deck Phone',
        platform: 'Android',
        packageId: 'com.tray.controldeck.phone',
        size: 3534863,
        sha256: 'c44e30b0392307651ec38e3a5d7b6e93fc681de7d6aa5e560493539003cdf72c',
        updateMode: 'separate_app',
      },
    },
  } satisfies Record<TargetId, Record<Edition, ReleaseAssetFact>>,
  hosts: {
    linux: {
      name: 'TRAY_Control_Deck_Linux_x64.tar.gz',
      appName: 'TRAY Control Deck Host (Linux x64)',
      platform: 'Linux',
      size: 49675610,
      sha256: '932ca273e0eef0005769a8826af8b54fc42d6315db3bd5e874453665ea3e784f',
    },
    macos: {
      name: 'TRAY_Control_Deck_macOS_arm64.tar.gz',
      appName: 'TRAY Control Deck Host (macOS arm64)',
      platform: 'macOS',
      size: 46055695,
      sha256: 'd48d05d26f61bbc0e21d9b7832acec55597fa239ed544cc240e5118d180d7772',
    },
  } satisfies Record<HostId, HostAssetFact>,
  /** OTA 웹 번들 — 78개 파일(화면·테마·언어팩·프리셋·동작 카탈로그). */
  bundle: {
    name: 'tray-deck-web-bundle-1.6.0.zip',
    size: 650889,
    sha256: '81d897191df7096c2c2a22efccf33e7cfc7b058b32f1f428853c2d1bec753968',
    version: '1.6.0',
  },
  /** 오픈소스 전체 소스 ZIP — 빌드 커밋의 트리 그대로. */
  source: {
    name: 'TRAY_Control_Deck_Source_v1.6.0.zip',
    size: 2637183,
    sha256: 'bcfa35e535248c7b6bd99667d3f5814d14493295f7227c6c3f973431aa06f5e9',
  },
} as const;

/**
 * 그 이전 릴리스(v1.5.0)의 확인된 자산 사실 — 버전 아카이브가 GitHub 조회 없이도
 * v1.5.0 카드를 실제 파일로 보여 주기 위한 기록이다. 2026-11-28 18:47 KST 확인.
 */
export const PRIOR_RELEASE = {
  product: 'TRAY Control Deck',
  version: '1.5.0',
  tag: 'v1.5.0',
  releasedAt: '2026-11-28',
  publishedAt: '2026-11-28T09:39:12Z',
  releaseUrl: `${REPO_URL}/releases/tag/v1.5.0`,
  checksums: {
    name: 'SHA256SUMS.txt',
    size: 779,
    sha256: '4397c32748fbf8f7b4363dd9db54dee88157928d64b64aea6bc598707002bf61',
  },
  assets: {
    windows: {
      ko: { name: 'TRAY_Control_Deck_Setup.exe', size: 66277758, sha256: '659ffc41c70e6b24d47b82fca805d67451d1aa0171242ccc26e8f5c21c3c57c4' },
      en: { name: 'TRAY_Control_Deck_Setup_EN.exe', size: 66248105, sha256: '0da6eed21a68077c73a3c5f1de2d42e8ed3a96a20ee0f8dce6b28b30031f81c7' },
    },
    tablet: {
      ko: { name: 'TRAY_Control_Deck_Tablet.apk', size: 3451758, sha256: '5e269b76ef9ba8bd4b6a580e1d9b0f526269ca14ebb28223b92280e8900f1755' },
      en: { name: 'TRAY_Control_Deck_Tablet_EN.apk', size: 3451758, sha256: '88ee696b797973ba1e73279a4583f427c5edbbcba25a357509adf4dd8e0e3cad' },
    },
    phone: {
      ko: { name: 'TRAY_Control_Deck_Phone.apk', size: 3451802, sha256: '2299847534c9e405f63e7545bba6f559cb928a6d69357b659308d94194e1a11d' },
      en: { name: 'TRAY_Control_Deck_Phone_EN.apk', size: 3451802, sha256: 'a6cae80b531684fd5131134f0f6c084e42039581632e8fa303f06eb6c6c3a5e5' },
    },
  },
  hosts: {
    linux: { name: 'TRAY_Control_Deck_Linux_x64.tar.gz', size: 49593182, sha256: 'b924ad82832c543ee8bd60dae036a6e3d1d1760e7eb3a68b2f3d4bf067eabc48' },
    macos: { name: 'TRAY_Control_Deck_macOS_arm64.tar.gz', size: 45983717, sha256: '3dee9d4030ed4525800b9081db485b034777a7e7d409696985ee1896e40a3c5d' },
  },
  source: {
    name: 'TRAY_Control_Deck_Source_v1.5.0.zip',
    size: 59055263,
    sha256: '77dc916aadeee6912353b152add60f3740eec8a9cca603b43575c3ad7381097c',
  },
} as const;

/**
 * 오픈소스 전체 소스 ZIP — GitHub Release `v1.6.0` 자산.
 * 값은 워크플로가 만든 파일의 실측 크기·SHA-256 이다. 설치 파일 8종의 `SHA256SUMS.txt` 와는
 * 별도 파일이라, 홈페이지·API 는 이 파일의 해시를 따로 표기한다.
 */
export const SOURCE_ARCHIVE = {
  name: WEB_RELEASE.source.name,
  size: WEB_RELEASE.source.size,
  sha256: WEB_RELEASE.source.sha256,
  version: WEB_RELEASE.version,
  tag: WEB_RELEASE.tag,
  url: assetUrl(WEB_RELEASE.source.name, WEB_RELEASE.tag),
} as const;

/**
 * GitHub 이 태그에서 만들어 주는 소스 아카이브 — 업로드 없이 항상 받을 수 있다.
 * 태그가 없는 버전(v1.4.0)에는 이 주소가 없다.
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
