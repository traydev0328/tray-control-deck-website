/**
 * 버전 아카이브 — 홈페이지 `/downloads` 의 버전 선택기와 `GET /api/version` 의 `releases`·`ota` 블록이
 * 함께 쓰는 단일 출처.
 *
 * 원칙
 * - **사실만 적는다.** 크기·SHA-256·다운로드 URL 은 GitHub Release 에 실제로 올라온 자산에서 읽는다.
 *   빌드 시 GitHub API 가 실패해도 카드가 사라지지 않도록 v1.5.0·v1.3.0 의 확인된 자산 사실을 pinned 로
 *   두지만, 이 값도 실제 릴리스 자산과 같은 이름일 때만 쓴다.
 * - **버전을 새로 하드코딩하지 않는다.** v1.6.0 이 릴리스로 올라오면(설치 파일 또는
 *   `tray-deck-web-bundle-v1.6.0.zip`) 이 모듈이 자동으로 그것을 최신/번들로 올린다. 아직 없는 동안에는
 *   `upcoming` 으로 남고 v1.5.0 이 최신 안정판이다.
 * - **아카이브는 과거를 지우지 않는다.** v1.4.0(소스만)·v1.2.0(설치 파일 없음)도 어떤 파일이 있는지만
 *   정직하게 보여 준다.
 *
 * v1.6.0 OTA 구조(본체 지시서 기준, 아직 미게시)
 *   APK/Setup = 네이티브(소켓·햅틱·지문·파일 I/O·WebView 컨테이너)
 *   bundle ZIP = UI·테마·언어팩·프리셋·동작 카탈로그
 *   `/api/version` → `ota.minNativeVersion` 비교 → 사용자 승인 → 번들 ZIP 다운로드 → SHA-256 검증 →
 *   `bundles/{version}/` 원자적 스왑 → 3초 워치독 실패 시 직전 번들/내장 번들로 롤백
 */

import {
  EDITION_ORDER,
  HOST_ORDER,
  OTA_RELEASE,
  PREVIOUS_RELEASE,
  PRIOR_RELEASE,
  PUBLISHED_RELEASE,
  RELEASES_URL,
  REPO_URL,
  TARGET_ORDER,
  V161_RELEASE,
  V170_RELEASE,
  V210_RELEASE,
  V211_RELEASE,
  assetUrl,
  bundleVersionOf,
  tagArchiveUrl,
} from './release';
export type ArchiveStatus = 'published' | 'bundle_only' | 'source_only' | 'upcoming' | 'no_binaries';
export type ArchiveFileKind = 'installer' | 'bundle' | 'source' | 'checksum' | 'other';
export type ArchivePlatform = 'Windows' | 'Android' | 'Linux' | 'macOS' | 'Any';
export type ArchiveEdition = 'ko' | 'en' | null;

/** GitHub Release 자산과 같은 모양 — `ReleaseInfo`(빌드)와 `ReleaseFact`(런타임) 모두 그대로 들어온다. */
export interface ArchiveAsset {
  name: string;
  size: number;
  url: string;
  sha256: string | null;
}

export interface ArchiveSourceRelease {
  tag: string;
  version: string;
  publishedAt: string;
  url: string;
  assets: ArchiveAsset[];
}

export interface ArchiveFile {
  name: string;
  size: number;
  sha256: string | null;
  url: string;
  kind: ArchiveFileKind;
  platform: ArchivePlatform | null;
  edition: ArchiveEdition;
  /** OTA 번들 파일이면 번들 버전, 아니면 이 파일이 들어 있는 릴리스 버전. */
  version: string | null;
  label: { ko: string; en: string };
}

export interface ArchiveRelease {
  version: string;
  tag: string;
  publishedAt: string;
  releaseUrl: string;
  status: ArchiveStatus;
  files: ArchiveFile[];
  /** 설치 파일 수(체크섬·번들·소스 제외). */
  installers: number;
  bundle: ArchiveFile | null;
  checksum: ArchiveFile | null;
  /** 릴리스에 올라온 전체 소스 ZIP(있으면). */
  source: ArchiveFile | null;
  /** GitHub 이 태그에서 만들어 주는 소스 아카이브 ZIP 주소(태그가 없으면 null). */
  sourceArchiveUrl: string | null;
  summary: { ko: string; en: string };
  highlights: { ko: string[]; en: string[] };
  /** 사이트가 아는 제품 계보에 있는 버전인지(알 수 없는 새 릴리스는 false). */
  declared: boolean;
}

interface VersionMeta {
  version: string;
  tag: string;
  publishedAt: string;
  releaseUrl: string;
  /** GitHub 에 이 태그가 있는가 — 있으면 `/archive/refs/tags/<tag>.zip` 을 안내할 수 있다. */
  tagged: boolean;
  summary: { ko: string; en: string };
  highlights: { ko: string[]; en: string[] };
  upcoming?: boolean;
}

const RELEASES_URL_FALLBACK = RELEASES_URL || `${REPO_URL}/releases`;

/** 사이트가 아는 버전 계보 — 요약·강조점만 사람이 쓴다. 파일·해시는 릴리스에서 읽는다. */
const VERSIONS: VersionMeta[] = [
  {
    version: PUBLISHED_RELEASE.version,
    tag: PUBLISHED_RELEASE.tag,
    publishedAt: PUBLISHED_RELEASE.publishedAt,
    releaseUrl: PUBLISHED_RELEASE.releaseUrl,
    tagged: true,
    summary: {
      ko: '외부 보안 감사 Verba et Acta의 비공개 제보 5건을 모두 고친 보안 패치 릴리스입니다. /deck·/studio의 인증 없는 임의 파일 읽기, /api/studio의 인증·CSRF 부재, 페어링 기기의 profile.edit를 통한 프로그램 실행 주입, 가져온 덱·백업·프리셋의 실행 동작 유지, smarthome.ha 토큰의 임의 URL 전송을 막았습니다. 새 화면은 없고 v2.1.0의 9가지 화면에 보안 수정만 더했습니다. versionCode 13, 번들은 tray-deck-web-bundle-2.1.1.zip(89개 파일 · 최소 네이티브 2.1.1)이며 프로토콜 v1과 기존 페어링은 그대로입니다.',
      en: 'A security patch release that closes all five issues from a private audit by Verba et Acta: unauthenticated arbitrary file read on /deck and /studio, missing authentication and CSRF protection on /api/studio, program injection through a paired device’s profile.edit, imported decks, backups and presets keeping runnable actions, and smarthome.ha sending its stored token to any URL. There are no new surfaces — the nine v2.1.0 screens are unchanged apart from the fixes. versionCode 13; the bundle is tray-deck-web-bundle-2.1.1.zip (89 files, minimum native 2.1.1), and protocol v1 and existing pairings stay as they were.',
    },
    highlights: {
      ko: ['보안 패치 5건 (High 4 · Moderate 1)', '파일 읽기 · Studio 인증 · 기기 편집 · 가져오기 · HA 토큰', '설치 8종 + OTA 번들 + 소스', 'versionCode 13 · 최소 네이티브 2.1.1'],
      en: ['Five security fixes (four High, one Moderate)', 'File read · Studio auth · device edit · import · HA token', '8 installers + OTA bundle + source', 'versionCode 13 · minimum native 2.1.1'],
    },
  },
  {
    version: '2.1.0',
    tag: 'v2.1.0',
    publishedAt: '2026-11-29T02:28:32Z',
    releaseUrl: `${REPO_URL}/releases/tag/v2.1.0`,
    tagged: true,
    summary: {
      ko: '설치 파일 8종·OTA 번들·전체 소스를 함께 낸 릴리스입니다. 말과 손짓, 파일, 방송을 잇는 9가지 화면(음성 명령, 자이로 에어마우스·레이저 포인터, 원격 파일 탐색기·PC 잠금, 덱 프리셋 마켓플레이스, 스탠바이 대시보드, 게임 스킬 쿨다운, OBS 컨트롤 센터, 2×1·2×2 병합 에디터, 충전·배터리 자동 트리거)에 더해, PC가 자기 소스를 빌드·교체·재시작하는 SelfBuildUpdater, 빠진 .NET SDK·JDK 17·Android SDK 자동 설치, 폰 인앱 APK 업데이터, OTA 다운로드 파일 잠금 수정이 들어갔습니다. versionCode 12, 번들은 tray-deck-web-bundle-2.1.0.zip(89개 파일 · 878,343 B · 최소 네이티브 2.1.0)입니다.',
      en: 'A full release: eight installers, the OTA bundle and the complete source. Nine surfaces connect speech, motion, files and broadcasting (voice commands, gyro air mouse with laser, remote file explorer with PC lock, preset marketplace, standby dashboard, game cooldowns, OBS control centre, 2×1/2×2 merge editor, charger/battery triggers), plus SelfBuildUpdater (the PC rebuilds its own source and restarts), automatic install of the missing .NET SDK, JDK 17 and Android SDK, the phone’s in-app APK updater and the OTA download file-lock fix. versionCode 12; the bundle is tray-deck-web-bundle-2.1.0.zip (89 files, 878,343 B, minimum native 2.1.0).',
    },
    highlights: {
      ko: ['설치 8종 + OTA 번들 + 소스', '음성 · 에어마우스 · 파일 · OBS', 'PC 자체 소스 빌드 · 폰 APK 업데이터', 'versionCode 12 · 최소 네이티브 2.1.0'],
      en: ['8 installers + OTA bundle + source', 'Voice · air mouse · files · OBS', 'PC self-build · phone APK updater', 'versionCode 12 · minimum native 2.1.0'],
    },
  },
  {
    version: '2.0.0',
    tag: 'v2.0.0',
    publishedAt: '2026-11-29T01:06:06Z',
    releaseUrl: `${REPO_URL}/releases/tag/v2.0.0`,
    tagged: true,
    summary: {
      ko: 'PC를 손안으로 가져온 릴리스입니다. 전경 앱 자동 전환, 클립보드·이미지 양방향, 앱별 볼륨 믹서, 트랙패드·무선 키보드, PC 화면 미니뷰, 원탭 굿나잇, Wake-on-LAN, 게이밍 계기판, 플러그인 SDK를 더했고 페어링 전에 화면 업데이트를 확인하는 OTA 카드를 넣었습니다. versionCode 11, OTA 번들은 tray-deck-web-bundle-2.0.0.zip(82개 파일)입니다.',
      en: 'The release that put the PC in your hand: automatic switching to the app in front, clipboard and images both ways, a live per-app volume mixer, a trackpad with a wireless keyboard, a PC screen mini-view, one-tap goodnight, Wake-on-LAN, a gaming dashboard and the plugin SDK — plus an OTA card that checks for a newer screen bundle before you pair. versionCode 11; the OTA bundle is tray-deck-web-bundle-2.0.0.zip (82 files).',
    },
    highlights: {
      ko: ['PC 라이브 화면 9종', '트랙패드 · 클립보드 · 믹서', '굿나잇 · Wake-on-LAN · 게이밍 계기판', 'versionCode 11 · 번들 2.0.0'],
      en: ['Nine live-PC surfaces', 'Trackpad · clipboard · mixer', 'Goodnight · Wake-on-LAN · gaming dashboard', 'versionCode 11 · bundle 2.0.0'],
    },
  },
  {
    version: '1.7.0',
    tag: 'v1.7.0',
    publishedAt: '2026-11-28T16:04:57Z',
    releaseUrl: `${REPO_URL}/releases/tag/v1.7.0`,
    tagged: true,
    summary: {
      ko: 'OTA 웹 번들만 담은 릴리스입니다(네이티브 설치 파일은 v1.6.1 그대로). Adaptive FX(고화질·균형·렉 제로), 실행 앱별 자동 프로필, 타자를 기록하는 매크로 녹화기, 오디오 비주얼라이저 덱, 웹 원격 덱, 멀티 콤보, 버튼 타이머, 합성 키 사운드, OLED 트루 블랙, QR 덱 공유, 클릭 통계, PPT 프레젠테이션 리모트 12가지를 더했습니다.',
      en: 'An OTA web-bundle release (native installers stayed at v1.6.1). Twelve new deck features: Adaptive FX (high, balanced, zero-jank), per-app auto profiles, a typing-aware macro recorder, an audio visualiser deck, the web remote deck, combos, button timers, synthesised key sounds, OLED true black, QR deck sharing, click stats and a presentation remote.',
    },
    highlights: {
      ko: ['Adaptive FX · 렉 제로', '자동 프로필 · 매크로 녹화', '원격 덱 · PPT 리모트', '번들만 (설치 파일 v1.6.1)'],
      en: ['Adaptive FX · zero-jank', 'Auto profiles · macro recorder', 'Remote deck · presentation remote', 'Bundle only (installers v1.6.1)'],
    },
  },
  {
    version: '1.6.1',
    tag: 'v1.6.1',
    publishedAt: '2026-11-28T14:38:37Z',
    releaseUrl: `${REPO_URL}/releases/tag/v1.6.1`,
    tagged: true,
    summary: {
      ko: 'v1.6.0의 첫 실행 언어 선택을 고친 패치입니다. 태블릿·폰에서 언어를 고르면 저장하고 바로 앱을 시작하며, Android WebView가 내부 주소의 새로고침을 막지 않습니다. versionCode는 8, OTA 번들은 tray-deck-web-bundle-1.6.1.zip(minimum native 1.6.1)입니다.',
      en: 'A patch for the first-run language picker in v1.6.0. On tablet and phone the choice is saved and the app starts right away, and the Android WebView no longer blocks a reload of its own origin. versionCode is 8 and the OTA bundle is tray-deck-web-bundle-1.6.1.zip (minimum native 1.6.1).',
    },
    highlights: {
      ko: ['첫 실행 언어 선택 수정', 'WebView 내부 새로고침 허용', 'versionCode 8', 'OTA 번들 1.6.1'],
      en: ['First-run language fixed', 'WebView internal reload allowed', 'versionCode 8', 'OTA bundle 1.6.1'],
    },
  },
  {
    version: PREVIOUS_RELEASE.version,
    tag: PREVIOUS_RELEASE.tag,
    publishedAt: PREVIOUS_RELEASE.publishedAt,
    releaseUrl: PREVIOUS_RELEASE.releaseUrl,
    tagged: true,
    summary: {
      ko: 'APK·설치 프로그램은 네이티브 엔진만 담고, 화면·테마·언어팩·프리셋·동작 카탈로그는 OTA 번들 ZIP으로 갱신합니다(SHA-256 검증, 3초 자동 롤백). 같은 릴리스에 60fps 최적화, 앱 안 편집, 덱 백업·복원, 제스처 멀티 액션, 슬라이더·다이얼, PC 계기판, 지문/PIN 잠금, 프리셋 스토어를 함께 넣었습니다. 첫 실행 언어 선택은 v1.6.1에서 수정했습니다.',
      en: 'The APK and installer carry only the native engine; the UI, themes, language packs, presets and action catalog update as an OTA bundle ZIP (SHA-256 verified, 3-second automatic rollback). The same release adds 60fps tuning, in-app editing, deck backup/restore, gesture multi-actions, sliders and dials, PC gauge tiles, biometric/PIN-gated buttons and the preset store. The first-run language picker was fixed in v1.6.1.',
    },
    highlights: {
      ko: ['OTA 번들 핫 업데이트', 'S23 Ultra 60fps', '앱 안 편집 · 덱 백업', '계기판 · 지문/PIN · 프리셋 스토어'],
      en: ['OTA bundle hot update', 'S23 Ultra 60fps', 'In-app editing · deck backup', 'Gauges · biometrics · preset store'],
    },
  },
  {
    version: PRIOR_RELEASE.version,
    tag: PRIOR_RELEASE.tag,
    publishedAt: PRIOR_RELEASE.publishedAt,
    releaseUrl: PRIOR_RELEASE.releaseUrl,
    tagged: true,
    summary: {
      ko: '앱이 직접 새 버전을 확인하고, 승인하면 파일을 받아 SHA-256 으로 검증합니다. OBS·디스코드·Windows 미디어 연동, 사운드 반응형 테마와 햅틱, Linux/macOS 호스트, iPhone/iPad 웹 덱 PWA.',
      en: 'The app checks for updates itself and only downloads after you approve, verifying SHA-256. OBS, Discord and Windows media integrations, sound-reactive themes and haptics, Linux/macOS hosts, and an iPhone/iPad web-deck PWA.',
    },
    highlights: {
      ko: ['앱 내 자동 업데이트', 'OBS · 디스코드 · SMTC', '사운드 테마 · 햅틱', 'Linux/macOS 호스트 · iOS PWA'],
      en: ['In-app updates', 'OBS · Discord · SMTC', 'Sound themes · haptics', 'Linux/macOS hosts · iOS PWA'],
    },
  },
  {
    version: '1.4.0',
    tag: 'v1.4.0',
    publishedAt: '',
    releaseUrl: RELEASES_URL_FALLBACK,
    tagged: false,
    summary: {
      ko: '한국어·English·日本語·中文 4개 언어와 첫 실행 언어 선택. 소스만 완성했고 설치 파일은 v1.5.0 에 함께 배포했습니다. GitHub 에 태그·릴리스가 없습니다.',
      en: 'Korean, English, Japanese and Chinese with a first-run language picker. Finished in source only; the installers shipped with v1.5.0. There is no tag or release on GitHub.',
    },
    highlights: {
      ko: ['4개 언어', '첫 실행 언어 선택', '설치 파일 없음 (소스만)'],
      en: ['Four languages', 'First-run language picker', 'No installers (source only)'],
    },
  },
  {
    version: '1.3.0',
    tag: 'v1.3.0',
    publishedAt: '2026-11-28T06:19:39Z',
    releaseUrl: `${REPO_URL}/releases/tag/v1.3.0`,
    tagged: true,
    summary: {
      ko: '테마 스튜디오(36종)와 위젯 5종, 매크로 비주얼 편집기, 극강 애니메이션과 성능 안전장치. 이 릴리스는 한국어 기본판 3종(Windows·태블릿·폰)만 올라와 있습니다.',
      en: 'Theme studio with 36 themes, five widgets, a visual macro editor and the animation/performance safety net. This release carries only the three Korean-default builds (Windows, tablet, phone).',
    },
    highlights: {
      ko: ['테마 스튜디오 36종', '위젯 5종', '매크로 비주얼 편집기', '한국어 기본 3종만'],
      en: ['36 themes', 'Five widgets', 'Visual macro editor', 'Korean-default builds only'],
    },
  },
  {
    version: '1.2.0',
    tag: 'v1.2.0',
    publishedAt: '2026-11-28T05:31:25Z',
    releaseUrl: `${REPO_URL}/releases/tag/v1.2.0`,
    tagged: true,
    summary: {
      ko: '테마 엔진 v2(.traytheme)와 온라인 테마 허브, 한/영 i18n, 폰·태블릿 적응형 UI. 이 릴리스에는 설치 파일이 첨부되지 않았습니다.',
      en: 'Theme engine v2 (.traytheme), the online theme hub, Korean/English i18n and adaptive phone/tablet UI. No installers were attached to this release.',
    },
    highlights: {
      ko: ['테마 엔진 v2', '온라인 테마 허브', '한/영 i18n', '설치 파일 없음'],
      en: ['Theme engine v2', 'Theme hub', 'Korean/English i18n', 'No binaries'],
    },
  },
];

const LABELS = {
  checksum: { ko: 'SHA-256 체크섬', en: 'SHA-256 checksums' },
  bundle: { ko: 'OTA 소스 번들 (ZIP)', en: 'OTA source bundle (ZIP)' },
  source: { ko: '오픈소스 전체 소스 (ZIP)', en: 'Full open-source tree (ZIP)' },
  other: { ko: '기타 파일', en: 'Other file' },
} as const;

const INSTALLER_LABELS: Record<string, { ko: string; en: string }> = {
  'windows-ko': { ko: 'Windows x64 · 한국어 기본', en: 'Windows x64 · Korean default' },
  'windows-en': { ko: 'Windows x64 · English 에디션', en: 'Windows x64 · English edition' },
  'tablet-ko': { ko: 'Android 태블릿 · 한국어 기본', en: 'Android tablet · Korean default' },
  'tablet-en': { ko: 'Android 태블릿 · English 에디션', en: 'Android tablet · English edition' },
  'phone-ko': { ko: 'Android 폰 · 한국어 기본', en: 'Android phone · Korean default' },
  'phone-en': { ko: 'Android 폰 · English 에디션', en: 'Android phone · English edition' },
  'linux-ko': { ko: 'Linux x64 호스트', en: 'Linux x64 host' },
  'macos-ko': { ko: 'macOS arm64 호스트', en: 'macOS arm64 host' },
};

/** 확인된 v1.3.0 자산 사실 — SHA256SUMS.txt·릴리스 노트와 같은 값. */
const PINNED_130: ArchiveAsset[] = [
  {
    name: 'TRAY_Control_Deck_Setup.exe',
    size: 66040442,
    sha256: 'fa60552bd6366dcabb4a59c4b8c465ba5dacfac6388a4e32f7907ced5bc44708',
    url: assetUrl('TRAY_Control_Deck_Setup.exe', 'v1.3.0'),
  },
  {
    name: 'TRAY_Control_Deck_Tablet.apk',
    size: 3338570,
    sha256: 'e620cb39a2f8f300e7553c2542820d252a2703ae8a3192aaf53b6952e35c713f',
    url: assetUrl('TRAY_Control_Deck_Tablet.apk', 'v1.3.0'),
  },
  {
    name: 'TRAY_Control_Deck_Phone.apk',
    size: 3338578,
    sha256: '6eb62747b2457754b0d4fe60e0664e489214f580a550b3e3e2f8d91e10f4d138',
    url: assetUrl('TRAY_Control_Deck_Phone.apk', 'v1.3.0'),
  },
  {
    name: 'SHA256SUMS.txt',
    size: 283,
    sha256: '7a76bb640b13ea495307c0500f208929571261d2f40ee3f108dbb4d2572687e1',
    url: assetUrl('SHA256SUMS.txt', 'v1.3.0'),
  },
];

/** 확인된 v1.5.0 자산 사실 — `PRIOR_RELEASE`(8종 + 체크섬 + 소스)에서 만든다. */
function pinned150(): ArchiveAsset[] {
  const assets: ArchiveAsset[] = [];
  for (const platform of TARGET_ORDER) {
    for (const edition of EDITION_ORDER) {
      const fact = PRIOR_RELEASE.assets[platform][edition];
      assets.push({ name: fact.name, size: fact.size, sha256: fact.sha256, url: assetUrl(fact.name, PRIOR_RELEASE.tag) });
    }
  }
  for (const host of HOST_ORDER) {
    const fact = PRIOR_RELEASE.hosts[host];
    assets.push({ name: fact.name, size: fact.size, sha256: fact.sha256, url: assetUrl(fact.name, PRIOR_RELEASE.tag) });
  }
  assets.push({
    name: PRIOR_RELEASE.checksums.name,
    size: PRIOR_RELEASE.checksums.size,
    sha256: PRIOR_RELEASE.checksums.sha256,
    url: assetUrl(PRIOR_RELEASE.checksums.name, PRIOR_RELEASE.tag),
  });
  assets.push({ name: PRIOR_RELEASE.source.name, size: PRIOR_RELEASE.source.size, sha256: PRIOR_RELEASE.source.sha256, url: assetUrl(PRIOR_RELEASE.source.name, PRIOR_RELEASE.tag) });
  return assets;
}

/**
 * 확인된 최신 릴리스(v1.6.1) 자산 사실 — `PUBLISHED_RELEASE`(8종 + 번들 + 소스 + 체크섬)에서 만든다.
 */
function pinnedLatest(): ArchiveAsset[] {
  return pinnedFrom(PUBLISHED_RELEASE);
}

/**
 * 확인된 v2.0.0 자산 사실(11종) — v2.1.0 이 PUBLISHED_RELEASE 가 되면서 v2.0.0 은 아카이브에서
 * 고정값이 필요하다. 값은 v2.0.0 릴리스 자산의 실측 크기·SHA-256 이다.
 */
const PINNED_200: ArchiveAsset[] = [
  { name: 'TRAY_Control_Deck_Setup.exe', size: 66343587, sha256: 'e4dce0032331679d43f6147834309e6914b7179b119422e8991bc2ec82e80aa7', url: assetUrl('TRAY_Control_Deck_Setup.exe', 'v2.0.0') },
  { name: 'TRAY_Control_Deck_Setup_EN.exe', size: 66373304, sha256: '37365d50c747906fb8450bfda68e54a75a00593f7330be0018752d4afea16468', url: assetUrl('TRAY_Control_Deck_Setup_EN.exe', 'v2.0.0') },
  { name: 'TRAY_Control_Deck_Tablet.apk', size: 3640490, sha256: '00d5019fa51c732af5dd9553dc3d6ae193d03e5684e93d94bf30cc9572246b0a', url: assetUrl('TRAY_Control_Deck_Tablet.apk', 'v2.0.0') },
  { name: 'TRAY_Control_Deck_Tablet_EN.apk', size: 3640490, sha256: 'a8350a7c7a954eb68ed2ade34e2bc6b6648679d0ec9ccddf0b5808ed34da6414', url: assetUrl('TRAY_Control_Deck_Tablet_EN.apk', 'v2.0.0') },
  { name: 'TRAY_Control_Deck_Phone.apk', size: 3640534, sha256: 'b74c3c93738bb1f7d9431800ad437c19def1a07cd94639cc893f29d57e6a57e5', url: assetUrl('TRAY_Control_Deck_Phone.apk', 'v2.0.0') },
  { name: 'TRAY_Control_Deck_Phone_EN.apk', size: 3640534, sha256: 'db9d93ee06636947225fb104a11f6edbad78c7842f71f70240cf691fe2cad1d5', url: assetUrl('TRAY_Control_Deck_Phone_EN.apk', 'v2.0.0') },
  { name: 'TRAY_Control_Deck_Linux_x64.tar.gz', size: 49737802, sha256: '4d0eef19208a455f072273d7b39611b0163a259b25fb1afed580b80a6141d3de', url: assetUrl('TRAY_Control_Deck_Linux_x64.tar.gz', 'v2.0.0') },
  { name: 'TRAY_Control_Deck_macOS_arm64.tar.gz', size: 46123928, sha256: 'd15ef4b2386f0c9c61e98bb89796a10563cdec620448f22e5394c35bea0e41f3', url: assetUrl('TRAY_Control_Deck_macOS_arm64.tar.gz', 'v2.0.0') },
  { name: 'tray-deck-web-bundle-2.0.0.zip', size: 793384, sha256: '417218caf12534e23c874e3e63eab7fb25a387fd9c1abf53e29e8d666e0c73b0', url: assetUrl('tray-deck-web-bundle-2.0.0.zip', 'v2.0.0') },
  { name: 'TRAY_Control_Deck_Source_v2.0.0.zip', size: 2171957, sha256: 'b01b8c9a46a0f45d30c1013c1577aaf7bf235606f72a4c5b56f833e262881e6d', url: assetUrl('TRAY_Control_Deck_Source_v2.0.0.zip', 'v2.0.0') },
  { name: 'SHA256SUMS.txt', size: 876, sha256: '2aedfd4d6e01acd12849f51877d1559e6ab3e024b4d7ca0af128e087916b84d4', url: assetUrl('SHA256SUMS.txt', 'v2.0.0') },
];

/** 확인된 v1.6.1 자산 사실 — 8종 + 번들 + 소스 + 체크섬(11종). */
function pinned161(): ArchiveAsset[] {
  const fact = V161_RELEASE;
  const assets: ArchiveAsset[] = [];
  for (const platform of TARGET_ORDER) {
    for (const edition of EDITION_ORDER) {
      const entry = fact.assets[platform][edition];
      assets.push({ name: entry.name, size: entry.size, sha256: entry.sha256, url: assetUrl(entry.name, fact.tag) });
    }
  }
  for (const host of HOST_ORDER) {
    const entry = fact.hosts[host];
    assets.push({ name: entry.name, size: entry.size, sha256: entry.sha256, url: assetUrl(entry.name, fact.tag) });
  }
  assets.push({ name: fact.checksums.name, size: fact.checksums.size, sha256: fact.checksums.sha256, url: assetUrl(fact.checksums.name, fact.tag) });
  assets.push({ name: fact.bundle.name, size: fact.bundle.size, sha256: fact.bundle.sha256, url: assetUrl(fact.bundle.name, fact.tag) });
  assets.push({ name: fact.source.name, size: fact.source.size, sha256: fact.source.sha256, url: assetUrl(fact.source.name, fact.tag) });
  return assets;
}

/** 확인된 v2.1.0 자산 사실 — 웹 번들·체크섬만(설치 파일 없음, 네이티브는 v2.0.0). */
function pinned210(): ArchiveAsset[] {
  const fact = V210_RELEASE;
  return [
    { name: fact.bundle.name, size: fact.bundle.size, sha256: fact.bundle.sha256, url: assetUrl(fact.bundle.name, fact.tag) },
    { name: fact.checksums.name, size: fact.checksums.size, sha256: fact.checksums.sha256, url: assetUrl(fact.checksums.name, fact.tag) },
  ];
}

/** 확인된 v1.7.0 자산 사실 — 웹 번들·소스·체크섬만(설치 파일 없음). */
function pinned170(): ArchiveAsset[] {
  const fact = V170_RELEASE;
  return [
    { name: fact.bundle.name, size: fact.bundle.size, sha256: fact.bundle.sha256, url: assetUrl(fact.bundle.name, fact.tag) },
    { name: fact.source.name, size: fact.source.size, sha256: fact.source.sha256, url: assetUrl(fact.source.name, fact.tag) },
    { name: fact.checksums.name, size: fact.checksums.size, sha256: fact.checksums.sha256, url: assetUrl(fact.checksums.name, fact.tag) },
  ];
}

/** 확인된 v1.6.0 자산 사실 — `PREVIOUS_RELEASE`(8종 + 번들 + 소스 + 체크섬)에서 만든다. */
function pinned160(): ArchiveAsset[] {
  return pinnedFrom(PREVIOUS_RELEASE);
}

/** 릴리스 사실 하나에서 아카이브 자산 목록(8종 + 번들 + 소스 + 체크섬)을 만든다. */
function pinnedFrom(fact: typeof PUBLISHED_RELEASE | typeof PREVIOUS_RELEASE): ArchiveAsset[] {
  const assets: ArchiveAsset[] = [];
  for (const platform of TARGET_ORDER) {
    for (const edition of EDITION_ORDER) {
      const asset = fact.assets[platform][edition];
      assets.push({ name: asset.name, size: asset.size, sha256: asset.sha256, url: assetUrl(asset.name, fact.tag) });
    }
  }
  for (const host of HOST_ORDER) {
    const asset = fact.hosts[host];
    assets.push({ name: asset.name, size: asset.size, sha256: asset.sha256, url: assetUrl(asset.name, fact.tag) });
  }
  assets.push({
    name: fact.checksums.name,
    size: fact.checksums.size,
    sha256: fact.checksums.sha256,
    url: assetUrl(fact.checksums.name, fact.tag),
  });
  if (fact.bundle) {
    assets.push({ name: fact.bundle.name, size: fact.bundle.size, sha256: fact.bundle.sha256, url: assetUrl(fact.bundle.name, fact.tag) });
  }
  assets.push({ name: fact.source.name, size: fact.source.size, sha256: fact.source.sha256, url: assetUrl(fact.source.name, fact.tag) });
  return assets;
}

function versionParts(tag: string): number[] {
  return tag
    .replace(/^v/i, '')
    .split(/[.+-]/)
    .map((part) => Number.parseInt(part, 10))
    .map((value) => (Number.isFinite(value) ? value : 0));
}

/** v 비교 — 양수면 a 가 더 높다. */
export function compareVersions(a: string, b: string): number {
  const left = versionParts(a);
  const right = versionParts(b);
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const diff = (left[index] ?? 0) - (right[index] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function classify(name: string): {
  kind: ArchiveFileKind;
  platform: ArchivePlatform | null;
  edition: ArchiveEdition;
  label: { ko: string; en: string };
  version: string | null;
} {
  const lower = name.toLowerCase();
  const bundle = bundleVersionOf(name);
  if (bundle) {
    return {
      kind: 'bundle',
      platform: 'Any',
      edition: null,
      label: { ko: `OTA 소스 번들 v${bundle}`, en: `OTA source bundle v${bundle}` },
      version: bundle,
    };
  }
  if (/^sha256sums.*\.txt$/.test(lower)) {
    return { kind: 'checksum', platform: 'Any', edition: null, label: LABELS.checksum, version: null };
  }
  if (/(source|src)[-_].*\.(zip|tar\.gz)$/.test(lower) || /\.patch$/.test(lower)) {
    return { kind: 'source', platform: 'Any', edition: null, label: LABELS.source, version: null };
  }
  if (/setup(_en)?\.exe$/.test(lower)) {
    const edition: ArchiveEdition = /_en\.exe$/.test(lower) ? 'en' : 'ko';
    return { kind: 'installer', platform: 'Windows', edition, label: INSTALLER_LABELS[`windows-${edition}`], version: null };
  }
  if (/tablet(_en)?\.apk$/.test(lower)) {
    const edition: ArchiveEdition = /_en\.apk$/.test(lower) ? 'en' : 'ko';
    return { kind: 'installer', platform: 'Android', edition, label: INSTALLER_LABELS[`tablet-${edition}`], version: null };
  }
  if (/phone(_en)?\.apk$/.test(lower)) {
    const edition: ArchiveEdition = /_en\.apk$/.test(lower) ? 'en' : 'ko';
    return { kind: 'installer', platform: 'Android', edition, label: INSTALLER_LABELS[`phone-${edition}`], version: null };
  }
  if (/linux/.test(lower)) {
    return { kind: 'installer', platform: 'Linux', edition: null, label: INSTALLER_LABELS['linux-ko'], version: null };
  }
  if (/macos|darwin/.test(lower)) {
    return { kind: 'installer', platform: 'macOS', edition: null, label: INSTALLER_LABELS['macos-ko'], version: null };
  }
  return { kind: 'other', platform: null, edition: null, label: LABELS.other, version: null };
}

function fileOrder(file: ArchiveFile): number {
  if (file.kind === 'installer') {
    const lower = file.name.toLowerCase();
    const platform =
      file.platform === 'Windows' ? 0 : file.platform === 'Android' ? (lower.includes('phone') ? 2 : 1) : file.platform === 'Linux' ? 3 : 4;
    return platform * 10 + (file.edition === 'en' ? 1 : 0);
  }
  if (file.kind === 'bundle') return 60;
  if (file.kind === 'source') return 70;
  if (file.kind === 'other') return 80;
  return 90;
}

/** 릴리스 자산에 SHA-256 이 없으면(예: API 가 digest 를 주지 않음) 확인된 pinned 값으로 채운다. */
function fillPinned(assets: ArchiveAsset[], pinned: ArchiveAsset[]): ArchiveAsset[] {
  const facts = new Map(pinned.map((asset) => [asset.name.toLowerCase(), asset]));
  return assets.map((asset) => {
    const fact = facts.get(asset.name.toLowerCase());
    if (!fact) return asset;
    return {
      name: asset.name,
      size: asset.size || fact.size,
      url: asset.url || fact.url,
      sha256: asset.sha256 ?? fact.sha256,
    };
  });
}

function makeEntry(source: ArchiveSourceRelease | null, meta: VersionMeta, pinned: ArchiveAsset[]): ArchiveRelease {
  const version = source?.version || meta.version;
  const assets = fillPinned(source?.assets ?? [], pinned);
  const files: ArchiveFile[] = assets
    .map((asset) => {
      const shape = classify(asset.name);
      return {
        name: asset.name,
        size: asset.size,
        sha256: asset.sha256,
        url: asset.url,
        kind: shape.kind,
        platform: shape.platform,
        edition: shape.edition,
        version: shape.version ?? version,
        label: shape.label,
      } satisfies ArchiveFile;
    })
    .sort((a, b) => fileOrder(a) - fileOrder(b));

  const installers = files.filter((file) => file.kind === 'installer').length;
  const bundle = files.find((file) => file.kind === 'bundle') ?? null;
  const checksum = files.find((file) => file.kind === 'checksum') ?? null;
  const sourceZip = files.find((file) => file.kind === 'source') ?? null;

  const status: ArchiveStatus =
    installers > 0
      ? 'published'
      : bundle
        ? 'bundle_only'
        : files.some((file) => file.kind === 'source' || file.kind === 'other')
          ? 'source_only'
          : meta.upcoming
            ? 'upcoming'
            : 'no_binaries';

  return {
    version,
    tag: source?.tag || meta.tag,
    publishedAt: source?.publishedAt || meta.publishedAt,
    releaseUrl: source?.url || meta.releaseUrl || RELEASES_URL_FALLBACK,
    status,
    files,
    installers,
    bundle,
    checksum,
    source: sourceZip,
    // 태그가 있는 버전이면 GitHub 소스 아카이브가 있다. 릴리스가 실제로 있으면 태그도 있는 것으로 본다.
    sourceArchiveUrl: meta.tagged || source ? tagArchiveUrl(source?.tag || meta.tag) : null,
    summary: meta.summary,
    highlights: meta.highlights,
    declared: VERSIONS.includes(meta),
  };
}

function genericMeta(tag: string, version: string): VersionMeta {
  return {
    version,
    tag,
    publishedAt: '',
    releaseUrl: `${REPO_URL}/releases/tag/${tag}`,
    tagged: true,
    summary: {
      ko: `v${version} 릴리스입니다. 전체 내용은 GitHub 릴리스 노트에서 확인하세요.`,
      en: `Release v${version}. See the GitHub release notes for the full list of changes.`,
    },
    highlights: { ko: [], en: [] },
  };
}

/**
 * 버전 아카이브를 만든다.
 * - `sources` = GitHub Releases 조회 결과(없으면 null). 각 항목은 `ReleaseInfo`/`ReleaseFact` 와 같은 모양.
 * - 조회 결과가 비어 있어도 v1.5.0·v1.3.0 의 확인된 사실로 채운다.
 */
export function buildArchive(sources: ArchiveSourceRelease[] | null | undefined): ArchiveRelease[] {
  const byTag = new Map<string, ArchiveSourceRelease>();
  for (const source of sources ?? []) {
    if (!source || typeof source.tag !== 'string' || !source.tag) continue;
    byTag.set(source.tag.toLowerCase(), source);
  }

  const pinned: Record<string, ArchiveAsset[]> = {
    // v2.1.1은 PUBLISHED_RELEASE와 같은 태그다 — 설치 파일·번들·소스를 모두 담은 pinnedLatest() 하나로 만든다.
    [PUBLISHED_RELEASE.tag]: pinnedLatest(),
    'v2.1.0': pinned210(),
    'v2.0.0': PINNED_200,
    [V170_RELEASE.tag]: pinned170(),
    [V161_RELEASE.tag]: pinned161(),
    [PREVIOUS_RELEASE.tag]: pinned160(),
    [PRIOR_RELEASE.tag]: pinned150(),
    'v1.3.0': PINNED_130,
  };

  const known = new Set(VERSIONS.map((meta) => meta.tag.toLowerCase()));

  const entries: ArchiveRelease[] = VERSIONS.map((meta) => {
    const live = byTag.get(meta.tag.toLowerCase()) ?? null;
    const pinnedAssets = pinned[meta.tag] ?? [];
    // GitHub 자산이 있으면 그것을, 없으면 확인된 pinned 자산을, 둘 다 없으면 "없음"을 그대로 쓴다.
    const base: ArchiveSourceRelease | null =
      live && live.assets.length > 0
        ? live
        : pinnedAssets.length > 0
          ? {
              tag: meta.tag,
              version: meta.version,
              publishedAt: live?.publishedAt || meta.publishedAt,
              url: live?.url || meta.releaseUrl || RELEASES_URL_FALLBACK,
              assets: pinnedAssets,
            }
          : live;
    return makeEntry(base, meta, pinnedAssets);
  });

  for (const source of byTag.values()) {
    if (known.has(source.tag.toLowerCase())) continue;
    entries.push(makeEntry(source, genericMeta(source.tag, source.version), []));
  }

  return entries.sort((a, b) => compareVersions(b.tag, a.tag));
}

/** 설치 파일이 있는 가장 높은 버전 = 지금 내려받을 수 있는 최신 안정판. */
export function latestStable(entries: ArchiveRelease[]): ArchiveRelease | null {
  return entries.find((entry) => entry.installers > 0) ?? null;
}

/** 제품 계보에서 "아직 설치 파일이 없는 다음 버전" 항목. */
export function nextReleaseEntry(entries: ArchiveRelease[]): ArchiveRelease | null {
  return entries.find((entry) => entry.declared && entry.installers === 0 && entry.status === 'upcoming') ?? null;
}

export type OtaStatus = 'pending_upload' | 'missing_bundle' | 'available';

export interface OtaInfo {
  /** 번들이 교체하는 소스 버전. */
  bundleVersion: string;
  /** 이 번들을 받아들이는 최소 네이티브 버전. */
  minNativeVersion: string;
  /** 번들 파일 이름(게시 전에도 보여 줄 수 있다). */
  fileName: string;
  bundleUrl: string | null;
  size: number | null;
  sha256: string | null;
  status: OtaStatus;
  patchNotes: {
    url: string;
    summary: { ko: string; en: string };
    items: { ko: string[]; en: string[] };
  };
  rollout: { percent: number; channel: 'stable'; state: 'pending' | 'active' };
  requires: { minNativeVersion: string; nativeReinstall: { ko: string; en: string } };
  rollback: { watchMs: number; fallback: Array<'previous-bundle' | 'builtin'> };
  applies: string[];
  paths: { root: string; staging: string; pointer: string };
}

const NATIVE_REINSTALL = {
  ko: '현재 네이티브(APK·Setup) 버전이 minNativeVersion 보다 낮으면 번들을 받지 않고 새 설치 파일을 안내합니다.',
  en: 'When the installed native build (APK or Setup) is older than minNativeVersion, the app offers a new installer instead of a bundle.',
};

/** `/api/version` 의 `ota` 블록 — 릴리스에 번들이 있으면 실제 URL·SHA-256, 없으면 pending. */
export function otaInfo(entries: ArchiveRelease[]): OtaInfo {
  const entry = entries.find((candidate) => candidate.version === OTA_RELEASE.version) ?? null;
  const bundle = entry?.bundle ?? null;
  const mine = bundle?.version === OTA_RELEASE.version ? bundle : null;
  const available = Boolean(mine && mine.url && mine.sha256);
  // 번들이 아카이브 조회에 없을 때의 대체 값 — v2.1.1 게시본의 실측 크기·SHA-256.
  const fact = V211_RELEASE.bundle;

  return {
    bundleVersion: mine?.version || OTA_RELEASE.version,
    minNativeVersion: OTA_RELEASE.minNativeVersion,
    fileName: mine?.name || OTA_RELEASE.bundleName,
    bundleUrl: available ? mine?.url ?? null : null,
    size: available ? mine?.size ?? fact.size : null,
    sha256: available ? mine?.sha256 ?? fact.sha256 : null,
    status: available ? 'available' : entry && entry.installers > 0 ? 'missing_bundle' : 'pending_upload',
    patchNotes: {
      url: entry?.releaseUrl ?? RELEASES_URL_FALLBACK,
      summary: OTA_RELEASE.summary,
      items: { ko: [...OTA_RELEASE.features.ko], en: [...OTA_RELEASE.features.en] },
    },
    rollout: { percent: 100, channel: 'stable', state: available ? 'active' : 'pending' },
    requires: { minNativeVersion: OTA_RELEASE.minNativeVersion, nativeReinstall: NATIVE_REINSTALL },
    rollback: { watchMs: OTA_RELEASE.rollbackWatchMs, fallback: ['previous-bundle', 'builtin'] },
    applies: [...OTA_RELEASE.applies],
    paths: { root: 'files/bundles/', staging: 'files/bundles/.staging/', pointer: 'files/active-bundle.json' },
  };
}

/** API 응답용 압축 표현 — 파일마다 URL·크기·SHA-256 을 그대로 담는다. */
export interface ArchivePayload {
  version: string;
  tag: string;
  publishedAt: string | null;
  status: ArchiveStatus;
  releaseUrl: string;
  installerCount: number;
  bundle: { fileName: string; size: number | null; sha256: string | null; downloadUrl: string | null } | null;
  checksums: { fileName: string; size: number | null; sha256: string | null; downloadUrl: string } | null;
  source: { fileName: string; size: number | null; sha256: string | null; downloadUrl: string } | null;
  /** GitHub 태그 소스 아카이브(태그가 없으면 null). */
  sourceArchiveUrl: string | null;
  files: Array<{
    fileName: string;
    kind: ArchiveFileKind;
    platform: ArchivePlatform | null;
    edition: ArchiveEdition;
    size: number | null;
    sha256: string | null;
    downloadUrl: string;
  }>;
  notes: { ko: string; en: string };
}

export function archivePayload(entries: ArchiveRelease[]): ArchivePayload[] {
  return entries.map((entry) => ({
    version: entry.version,
    tag: entry.tag,
    publishedAt: entry.publishedAt || null,
    status: entry.status,
    releaseUrl: entry.releaseUrl,
    installerCount: entry.installers,
    bundle: entry.bundle
      ? {
          fileName: entry.bundle.name,
          size: entry.bundle.size || null,
          sha256: entry.bundle.sha256,
          downloadUrl: entry.bundle.url || null,
        }
      : null,
    checksums: entry.checksum
      ? {
          fileName: entry.checksum.name,
          size: entry.checksum.size || null,
          sha256: entry.checksum.sha256,
          downloadUrl: entry.checksum.url,
        }
      : null,
    source: entry.source
      ? {
          fileName: entry.source.name,
          size: entry.source.size || null,
          sha256: entry.source.sha256,
          downloadUrl: entry.source.url,
        }
      : null,
    sourceArchiveUrl: entry.sourceArchiveUrl,
    files: entry.files.map((file) => ({
      fileName: file.name,
      kind: file.kind,
      platform: file.platform,
      edition: file.edition,
      size: file.size || null,
      sha256: file.sha256,
      downloadUrl: file.url,
    })),
    notes: entry.summary,
  }));
}
