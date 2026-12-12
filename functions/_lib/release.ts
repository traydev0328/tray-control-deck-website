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
  version: '2.2.1',
  tag: 'v2.2.1',
  /** Android versionCode (v1.6.1 = 8, v2.0.0 = 11, v2.1.0 = 12, v2.1.1 = 13, v2.2.0 = 14, v2.2.1 = 15) */
  androidVersionCode: 15,
  /** 프로그램이 지원하는 UI 언어 4개 */
  languages: ['ko', 'en', 'ja', 'zh-CN'],
  releaseUrl: `${REPO_URL}/releases/tag/v2.2.1`,
  /** v2.2.1 은 v2.2.0 원격 접속의 QR·E2EE 연결 결함을 고친 패치 릴리스 — 8종 설치 파일 + OTA 번들 + 전체 소스 + 체크섬을 함께 게시한다. */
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
 * 실제로 게시된 최신 릴리스 — GitHub Release v2.2.0 의 확인된 자산 사실(8종 + 번들 + 소스 + 체크섬).
 * 값은 2026-12-02 11:45 KST 공개 URL 에서 내려받아 `sha256sum -c SHA256SUMS.txt`(10/10 OK)로 확인했고,
 * GitHub 자산 digest 와도 일치한다. 빌드: GitHub Actions Run #28(포크 TRAY0328/tray-control-deck, 커밋 29b32ea).
 */
export const PUBLISHED_RELEASE = {
  product: 'TRAY Control Deck',
  version: '2.2.1',
  tag: 'v2.2.1',
  /** 릴리스 노트에 적힌 출시일(Asia/Seoul). */
  releasedAt: '2026-12-12',
  /** GitHub 가 기록한 게시 시각(UTC). */
  publishedAt: '2026-12-12T06:46:11Z',
  releaseUrl: `${REPO_URL}/releases/tag/v2.2.1`,
  checksums: {
    name: 'SHA256SUMS.txt',
    size: 978,
    sha256: '541481b719318dee376e0dcf854140b0a0048f6cb07fc4b22bfabac9fd936ed9',
  },
  assets: {
    windows: {
      ko: {
        name: 'TRAY_Control_Deck_Setup.exe',
        appName: 'TRAY Control Deck Engine + Studio',
        platform: 'Windows',
        packageId: null,
        size: 66461855,
        sha256: 'b0e68eced6b2c75b5072d3ed45fbfb66f16948500dd1a1d594e4e28f521edab7',
        updateMode: 'in_place',
      },
      en: {
        name: 'TRAY_Control_Deck_Setup_EN.exe',
        appName: 'TRAY Control Deck Engine + Studio',
        platform: 'Windows',
        packageId: null,
        size: 66467516,
        sha256: '9d141a0981ae417366ee16bc7c2be12a589bd82a4c6129b3bdd220d78dd82f8b',
        updateMode: 'in_place',
      },
    },
    tablet: {
      ko: {
        name: 'TRAY_Control_Deck_Tablet.apk',
        appName: 'TRAY Control Deck (Tablet)',
        platform: 'Android',
        packageId: 'com.tray.controldeck',
        size: 3710531,
        sha256: '689b9269b83d00e91927aa968a7bdb65fd9a303b272d9275897a5ea0f9d6e4b4',
        updateMode: 'in_place',
      },
      en: {
        name: 'TRAY_Control_Deck_Tablet_EN.apk',
        appName: 'TRAY Control Deck (Tablet)',
        platform: 'Android',
        packageId: 'com.tray.controldeck',
        size: 3710531,
        sha256: 'b69bcd955afdfd811842c265455ea4e95b5b0a0879d62cbcbbf49449a5865ac0',
        updateMode: 'in_place',
      },
    },
    phone: {
      ko: {
        name: 'TRAY_Control_Deck_Phone.apk',
        appName: 'TRAY Deck Phone',
        platform: 'Android',
        packageId: 'com.tray.controldeck.phone',
        size: 3710567,
        sha256: 'd498fce5c400ce1da7f90f2bc35b85c983d4baac0add7220b667c41c5f6dd19a',
        updateMode: 'separate_app',
      },
      en: {
        name: 'TRAY_Control_Deck_Phone_EN.apk',
        appName: 'TRAY Deck Phone',
        platform: 'Android',
        packageId: 'com.tray.controldeck.phone',
        size: 3710567,
        sha256: '69494a92a4ae5c0dc30c53555836df92e3e40d06a5dddb25358f1924479869e4',
        updateMode: 'separate_app',
      },
    },
  } satisfies Record<TargetId, Record<Edition, ReleaseAssetFact>>,
  hosts: {
    linux: {
      name: 'TRAY_Control_Deck_Linux_x64.tar.gz',
      appName: 'TRAY Control Deck Host (Linux x64)',
      platform: 'Linux',
      size: 49935780,
      sha256: 'eb9ffe04462f2c15e96d7b48cd1754482c9af7bcf4abf3c9610f8d9ad39298c7',
    },
    macos: {
      name: 'TRAY_Control_Deck_macOS_arm64.tar.gz',
      appName: 'TRAY Control Deck Host (macOS arm64)',
      platform: 'macOS',
      size: 46319594,
      sha256: 'd5e4438ec01e5a47eccb49e47a40903e45866770b54bd2646e4abeee13ac7cb3',
    },
  } satisfies Record<HostId, HostAssetFact>,
  /** OTA 웹 번들 — 화면·테마·언어팩·프리셋·동작 카탈로그·플러그인. */
  bundle: {
    name: 'tray-deck-web-bundle-2.2.1.zip',
    size: 890871,
    sha256: '784781423e3177482b0d9709c944b08143abd6c696798638fa9c99006eb98edc',
    version: '2.2.1',
  },
  /** 오픈소스 전체 소스 ZIP — 빌드 커밋(d3eddb7)의 트리 그대로. */
  source: {
    name: 'TRAY_Control_Deck_Source_v2.2.1.zip',
    size: 2836612,
    sha256: '8dde0873e90a589645f984bfa4c8f361a6cccb7611433520323740bb4f07a91f',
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
 * 최신 웹(OTA) 릴리스 — v2.0.0 은 웹 번들과 네이티브 설치 파일을 함께 담은 릴리스다.
 * /api/version 은 latestWebVersion 2.0.0 · minNativeVersion 2.0.0 으로 알린다
 * (새 화면이 새 네이티브 브리지 — 전경 감지·클립보드·믹서·미니뷰·트랙패드 — 를 쓰기 때문).
 */
export const WEB_RELEASE = {
  version: '2.0.0',
  tag: 'v2.0.0',
  releasedAt: '2026-11-29',
  minNativeVersion: '2.0.0',
  releaseUrl: `${REPO_URL}/releases/tag/v2.0.0`,
  // 값은 v2.0.0 게시 자산의 실측(2026-11-29 10:03 KST 다운로드 후 sha256sum -c 검증).
  bundle: {
    name: 'tray-deck-web-bundle-2.0.0.zip',
    size: 793384,
    sha256: '417218caf12534e23c874e3e63eab7fb25a387fd9c1abf53e29e8d666e0c73b0',
  },
  source: {
    name: 'TRAY_Control_Deck_Source_v2.0.0.zip',
    size: 2171957,
    sha256: 'b01b8c9a46a0f45d30c1013c1577aaf7bf235606f72a4c5b56f833e262881e6d',
  },
} as const;

/** v1.7.0 — 웹 번들과 소스만 있던 OTA 전용 릴리스의 확인된 사실(오프라인 대체용). */
export const V170_RELEASE = {
  version: '1.7.0',
  tag: 'v1.7.0',
  releasedAt: '2026-11-29',
  minNativeVersion: '1.6.0',
  releaseUrl: `${REPO_URL}/releases/tag/v1.7.0`,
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
  checksums: {
    name: 'SHA256SUMS.txt',
    size: 199,
    sha256: '412502c7cada7e53a83db7620007c1483daffce5daa5a76564ff056f24fb8cc9',
  },
} as const;

/** v1.6.1 — 첫 실행 언어 선택 패치. 8종 설치 파일 + 번들 + 소스 + 체크섬(11종). */
export const V161_RELEASE = {
  version: '1.6.1',
  tag: 'v1.6.1',
  releasedAt: '2026-11-28',
  publishedAt: '2026-11-28T14:38:37Z',
  releaseUrl: `${REPO_URL}/releases/tag/v1.6.1`,
  checksums: {
    name: 'SHA256SUMS.txt',
    size: 876,
    sha256: 'f8f27fa64e19ca586279db47a1a0eb77b6c17b353a118a455ea045ea1839e720',
  },
  assets: {
    windows: {
      ko: { name: 'TRAY_Control_Deck_Setup.exe', size: 66310419, sha256: '9db13d15c4dda0ef61c8c672795b5829ab22c650d369e8eb467357f99dcd5821' },
      en: { name: 'TRAY_Control_Deck_Setup_EN.exe', size: 66301785, sha256: '0c0d722e9178582311f12f7f8855ed0e5e0ceefc17e5332662d74d71ee8dc651' },
    },
    tablet: {
      ko: { name: 'TRAY_Control_Deck_Tablet.apk', size: 3534939, sha256: '2e9cf9ce856fa69c78658dc054ed8fcca5c092bbd37ecfee70cab3f642eead22' },
      en: { name: 'TRAY_Control_Deck_Tablet_EN.apk', size: 3534939, sha256: '93db7ff8f33a62634900c3dae799ec1323ae2fb6c3a407232f45edca5afa613a' },
    },
    phone: {
      ko: { name: 'TRAY_Control_Deck_Phone.apk', size: 3534983, sha256: '9a20318ed2e9037d2d8f5ee63d2a33138f4a740faa0a5affd0015318220fc26b' },
      en: { name: 'TRAY_Control_Deck_Phone_EN.apk', size: 3534983, sha256: 'daa8e72d17abb939ba698665ec1c1487dbf21a74ed8732a3475dcffacb3cd2ac' },
    },
  },
  hosts: {
    linux: { name: 'TRAY_Control_Deck_Linux_x64.tar.gz', size: 49678888, sha256: '4a5989fca2d5f022c6360a03d173a0ae630de609803801377b0feb32ffce4ee9' },
    macos: { name: 'TRAY_Control_Deck_macOS_arm64.tar.gz', size: 46055798, sha256: '137acada8a5ea9dd7996ca10d1b7558bf86af4f557fc95299bc3f8b1b3b811b8' },
  },
  bundle: {
    name: 'tray-deck-web-bundle-1.6.1.zip',
    size: 651007,
    sha256: '04b8957772a39697b52941a1b9ab67c45f9740edf310b4de7a7f51824e98e75a',
    version: '1.6.1',
  },
  source: {
    name: 'TRAY_Control_Deck_Source_v1.6.1.zip',
    size: 2637467,
    sha256: 'f2d7b66686cd6d0e71ea88f4912dc0f2e5e5382c7c8320464eac703a3a2c1db9',
  },
} as const;

/**
 * v2.1.0 — 웹 번들 OTA 릴리스의 확인된 사실(오프라인 대체용).
 *
 * v2.1.0 은 **웹 번들만** 게시한 릴리스다(설치 파일 없음, 네이티브는 v2.0.0 유지).
 * 값은 2026-11-29 11:28 KST GitHub Release `v2.1.0` 자산의 실측 크기·SHA-256 이고,
 * 공개 URL 에서 다시 내려받아 `sha256sum` 으로 재검증했다.
 */
/**
 * v2.2.0 — 외부 원격 제어 릴리스(P2P · 무계정 터널 · 종단간 암호화). 설치 파일 8종·OTA 번들·전체 소스·체크섬.
 * 값은 2026-12-02 11:45 KST 공개 URL 에서 내려받아 `sha256sum -c` 로 확인한 실측 크기·SHA-256 이다.
 */
export const V220_RELEASE = {
  version: '2.2.0',
  tag: 'v2.2.0',
  releasedAt: '2026-12-02',
  publishedAt: '2026-12-02T02:45:33Z',
  /** v2.2.0 번들을 받아들이는 최소 네이티브(APK·Setup) 버전 — versionCode 14 이상. */
  minNativeVersion: '2.2.0',
  releaseUrl: `${REPO_URL}/releases/tag/v2.2.0`,
  bundle: {
    name: 'tray-deck-web-bundle-2.2.0.zip',
    size: 890871,
    sha256: 'dc8b306ae89ed206f5e2cfd86c9aa2735dc76a74128a644c7f389a5c11d3503b',
    version: '2.2.0',
    /** bundle.json 이 나열하는 파일 수(매니페스트 자신 bundle.json 은 제외). */
    files: 89,
  },
  source: {
    name: 'TRAY_Control_Deck_Source_v2.2.0.zip',
    size: 2776121,
    sha256: '2846237d658ff031ffcab2a4559ba45a88abdf4ff30c86d9ab46c4bd4aedc4c1',
  },
  checksums: {
    name: 'SHA256SUMS.txt',
    size: 978,
    sha256: 'f34105be508ab1b42677f2563a7f790cd23424ab64c7851bc453a84ca43d9eb9',
  },
} as const;

/**
 * v2.1.1 — 보안 패치 릴리스(Verba et Acta 제보 5건). 설치 파일 8종·OTA 번들·전체 소스·체크섬을 함께 냈다.
 * 값은 2026-11-30 08:06 KST GitHub Release `v2.1.1` 자산의 실측 크기·SHA-256 이고,
 * 공개 URL 에서 다시 내려받아 `sha256sum -c SHA256SUMS.txt`(9/9 OK)로 재검증했다.
 */
export const V211_RELEASE = {
  version: '2.1.1',
  tag: 'v2.1.1',
  releasedAt: '2026-11-30',
  publishedAt: '2026-11-29T23:06:50Z',
  /** v2.1.1 번들을 받아들이는 최소 네이티브(APK·Setup) 버전 — versionCode 13 이상. */
  minNativeVersion: '2.1.1',
  releaseUrl: `${REPO_URL}/releases/tag/v2.1.1`,
  bundle: {
    name: 'tray-deck-web-bundle-2.1.1.zip',
    size: 879265,
    sha256: 'bb08b6d6b5dfda9af0232aa7b462779b4b84841d25dc4416c964fd533c3efe2b',
    version: '2.1.1',
    /** bundle.json 이 나열하는 파일 수(매니페스트 자신 bundle.json 은 제외). */
    files: 89,
  },
  source: {
    name: 'TRAY_Control_Deck_Source_v2.1.1.zip',
    size: 2408485,
    sha256: 'c4cd09e3c3498fbdb8ff350e9bee7ef623ecd341a35e220f6b758434c4e5a0ae',
  },
  checksums: {
    name: 'SHA256SUMS.txt',
    size: 876,
    sha256: '81228f0c8b22faac30f40fbc39b8f956ce1433843fb05e43eb89fa056eca9a69',
  },
} as const;

export const V210_RELEASE = {
  version: '2.1.0',
  tag: 'v2.1.0',
  releasedAt: '2026-11-29',
  publishedAt: '2026-11-29T02:28:32Z',
  /** v2.1.0 번들을 받아들이는 최소 네이티브(APK·Setup) 버전 — 이 빌드부터 2.1.0. */
  minNativeVersion: '2.1.0',
  releaseUrl: `${REPO_URL}/releases/tag/v2.1.0`,
  bundle: {
    name: 'tray-deck-web-bundle-2.1.0.zip',
    size: 878343,
    sha256: '916498c4fe98c77000f6041d8aa1164f1ba785ccd4b4264f7f21579faab39d42',
    version: '2.1.0',
    /** bundle.json 이 나열하는 파일 수(매니페스트 자신 bundle.json 은 제외). */
    files: 89,
  },
  checksums: {
    name: 'SHA256SUMS.txt',
    size: 97,
    sha256: 'fa2c0763897b3ee20e4b650f691f134d0ed5d7e6b545b1d6a695a8534793d788',
  },
} as const;

export const OTA_RELEASE = {
  product: 'TRAY Control Deck',
  version: PUBLISHED_RELEASE.version,
  tag: PUBLISHED_RELEASE.tag,
  /** OTA 번들 자산 이름 — 최신 게시본(v2.2.1). */
  bundleName: PUBLISHED_RELEASE.bundle.name,
  /** 이 번들을 받아들이는 최소 네이티브(APK·Setup) 버전. v2.2.1 번들은 2.2.1 부터 받는다. */
  minNativeVersion: '2.2.1',
  /** 네이티브도 v2.2.1 — versionCode 15. */
  androidVersionCode: 15,
  status: 'published' as const,
  /** 번들이 바꾸는 범위 — 네이티브(소켓·터널·암호화)는 APK 그대로 둔다. */
  applies: ['ui', 'themes', 'i18n', 'presets', 'actions'] as const,
  /** 롤백 워치독이 새 번들을 지켜보는 시간(지시서: 3~5초, 여기서는 3초). */
  rollbackWatchMs: 3000,
  summary: {
    ko: 'v2.2.1 번들은 화면·테마·언어팩만 담습니다(QR/E2EE 연결 수정은 네이티브 APK 15에 있음). UI·테마·언어팩·프리셋·동작 카탈로그·플러그인을 APK 재설치 없이 번들 ZIP으로 교체합니다. SHA-256 검증 뒤 폴더 스왑, 3초 안에 뜨지 않으면 자동 롤백. v2.2.0 번들은 Studio의 원격 접속 카드(터널 QR·P2P 초대 QR·NAT 판정·E2EE 확인 코드)와 덱의 🔒 링크 배지·확인 코드 시트를 담았습니다. 터널과 종단간 암호화는 네이티브에 있으므로 최소 네이티브는 2.2.0(versionCode 14)이고, 2.1.x 앱에는 번들 대신 새 설치 파일을 안내합니다.',
    en: 'The v2.2.1 bundle carries only the UI, themes and language packs (the QR/E2EE connection fix lives in native APK 15). UI, themes, language packs, presets, the action catalog and plugins arrive as a bundle ZIP instead of a new APK. Verify SHA-256, swap the folder, and roll back automatically if it does not render within three seconds. The v2.2.0 bundle adds the Studio remote-access card (tunnel QR, P2P invite QR, NAT verdict, E2EE confirmation code) and the deck\'s 🔒 link badge and confirmation-code sheet. The tunnel and the end-to-end encryption live in the native layer, so the minimum native version is 2.2.0 (versionCode 14) and a 2.1.x app is offered the installer instead.',
  },
  features: {
    ko: [
      'Studio → 연결·기기에서 원격 접속을 켜고 터널 상태·공개 주소·QR을 봅니다',
      'P2P는 공용 STUN + 1회용 QR 초대로 연결하고, 터널은 계정 없는 Cloudflare Quick Tunnel을 씁니다',
      '모든 명령은 X25519 → HKDF-SHA256 → AES-256-GCM으로 암호화되고, 양쪽 8자리 확인 코드로 중간자를 눈으로 대조합니다',
      '원격 세션은 자동으로 절약 모드(미니뷰 5fps·45%·640px)로 내려갑니다',
      'NAT 판정(콘형·대칭형·차단)과 세션별 링크 배지(LAN 직접 · P2P 암호화 · 터널 암호화)를 표시합니다',
      'v2.1.1의 보안 패치 5건과 v2.1.0·v2.0.0의 화면은 그대로입니다',
    ],
    en: [
      'Switch remote access on in Studio → Connect · Devices and read the tunnel state, public address and QR',
      'P2P connects over public STUN with a one-time QR invite; the tunnel uses an account-free Cloudflare Quick Tunnel',
      'Every command is encrypted with X25519 → HKDF-SHA256 → AES-256-GCM, and an 8-digit code on both screens catches a man in the middle',
      'A remote session drops into saver mode automatically (mini-view 5 fps, 45%, 640 px)',
      'The NAT verdict (cone, symmetric, blocked) and a per-session link badge (LAN direct · P2P encrypted · tunnel encrypted) are shown',
      'The five v2.1.1 security fixes and the v2.1.0/v2.0.0 surfaces are unchanged',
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
  name: PUBLISHED_RELEASE.source.name,
  size: PUBLISHED_RELEASE.source.size,
  sha256: PUBLISHED_RELEASE.source.sha256,
  version: PUBLISHED_RELEASE.version,
  tag: PUBLISHED_RELEASE.tag,
  url: assetUrl(PUBLISHED_RELEASE.source.name, PUBLISHED_RELEASE.tag),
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
