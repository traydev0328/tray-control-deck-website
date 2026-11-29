/**
 * 다운로드 대상 정의와 릴리스 자산 해석.
 *
 * 원칙(지시서 8장 · v2.0.0 지시서 1-A)
 * - 없는 파일로 가는 링크를 만들지 않는다. 어떤 릴리스의 설치 파일이 GitHub Releases 에 아직
 *   업로드되지 않았다면 "업로드 대기(Pending upload)" 상태를 그대로 보여 주고 Releases 페이지만
 *   연결한다. 크기·SHA-256 도 모르면 비워 둔다(추정값 금지).
 * - 버전을 문구에 하드코딩하지 않는다. 가장 높은 버전의 발행 릴리스에서 아래 파일 이름(또는 별칭)을
 *   찾아 자동으로 연결하므로, v1.5.0 자산을 올리면 다음 빌드부터 코드 수정 없이 실제 다운로드
 *   버튼이 된다. 자산이 일부만 올라온 릴리스에서는 있는 카드만 활성화된다.
 * - 한국어 기본판과 English 에디션은 같은 앱(같은 패키지·서명 키)이고 파일 이름만 다르다.
 *   그래서 카드는 세 플랫폼 × 두 에디션 = 6개 설치 파일을 각각 보여 준다.
 * - v2.0.0·v1.7.0·v1.6.1·v1.6.0·v1.5.0·v1.3.0 은 이미 게시된 릴리스다. 빌드 시 GitHub API 가 실패해도 카드가 "업로드 대기"로
 *   되돌아가지 않도록, `functions/_lib/release.ts` 의 확인된 자산 사실(크기·SHA-256)로 대체한다.
 */
import { RELEASES_URL } from './site';
import {
  EDITIONS,
  HOSTS,
  HOST_ORDER,
  INSTALLER_COUNT,
  PLATFORMS,
  PRODUCT_RELEASE,
  PUBLISHED_RELEASE,
  TARGET_ORDER,
  assetUrl,
  expectedAssetName,
  expectedHostAssetName,
  type Edition,
  type HostId,
  type TargetId,
  type UpdateMode,
} from '../../functions/_lib/release';
import type { ReleaseAsset, ReleaseInfo } from './releases';

export type { TargetId, Edition, UpdateMode };

export interface PlatformTarget {
  id: TargetId;
  platform: 'Windows' | 'Android';
  appName: string;
  /** Android 패키지 ID (Windows 는 null). */
  packageId: string | null;
  /** `in_place` = 같은 패키지·서명 키로 덮어쓰기 업데이트, `separate_app` = 별도 설치·별도 페어링. */
  updateMode: UpdateMode;
  icon: string;
  requirement: { ko: string; en: string; ja?: string; 'zh-cn'?: string };
  build: { ko: string; en: string; ja?: string; 'zh-cn'?: string };
  preview: {
    src: string;
    width: number;
    height: number;
    /** 같은 그림의 760px 변형(있으면 srcset 으로 내려받는다). */
    small?: string;
    smallWidth?: number;
    alt: { ko: string; en: string; ja?: string; 'zh-cn'?: string };
  };
  summary: { ko: string; en: string; ja?: string; 'zh-cn'?: string };
}

/** 홈페이지가 말하는 제품 버전(v2.0.0). */
export const CURRENT_RELEASE = {
  version: PRODUCT_RELEASE.version,
  tag: PRODUCT_RELEASE.tag,
} as const;

/** 지금 실제로 내려받을 수 있는 배포본(v2.0.0). GitHub API 실패 시의 기준선. */
export const AVAILABLE_RELEASE = {
  version: PUBLISHED_RELEASE.version,
  tag: PUBLISHED_RELEASE.tag,
} as const;

export const DOWNLOAD_TARGETS: PlatformTarget[] = [
  {
    id: 'windows',
    platform: 'Windows',
    appName: PLATFORMS.windows.appName,
    packageId: PLATFORMS.windows.packageId,
    updateMode: PLATFORMS.windows.updateMode,
    icon: 'windows',
    requirement: { ko: 'Windows 11 x64 (Windows 10 1903+ 포함)', en: 'Windows 11 x64 (Windows 10 1903+)', ja: 'Windows 11 x64（Windows 10 1903 以降）', 'zh-cn': 'Windows 11 x64（含 Windows 10 1903+）' },
    build: { ko: '설치 파일 1개 · 자체 포함 .NET 10', en: 'Single installer · self-contained .NET 10', ja: 'インストーラー 1 本 · 自己完結 .NET 10', 'zh-cn': '单个安装程序 · 自包含 .NET 10' },
    preview: {
      src: '/images/screens/ko/studio-home.webp',
      width: 1520,
      height: 900,
      small: '/images/screens/ko/studio-home-760.webp',
      smallWidth: 760,
      alt: {
        ko: 'Windows Studio 홈 대시보드 미리보기',
        en: 'Preview of the Windows Studio home dashboard',
        ja: 'Windows Studio のホームダッシュボードのプレビュー',
        'zh-cn': 'Windows Studio 主页仪表盘预览',
      },
    },
    summary: {
      ko: '엔진(트레이 상주)·Studio(조작대 편집기)·센서 도우미를 한 번에 설치합니다. 설치 프로그램에서 한국어/English/日本語/中文를 고를 수 있고, 나중에 Studio 설정에서 바꿉니다.',
      en: 'Installs the tray engine, Studio deck editor and the sensor helper in one go. The installer lets you pick Korean, English, Japanese or Chinese, and Studio settings can change it later.',
      ja: 'エンジン（トレイ常駐）・Studio（デッキエディター）・センサー補助をまとめてインストールします。インストーラーで韓国語・English・日本語・中文を選べ、後から Studio 設定で変更できます。',
      'zh-cn': '一次性安装引擎（托盘常驻）、Studio（面板编辑器）与传感器助手。安装程序中可选择韩语、English、日本語、中文，之后可在 Studio 设置中更改。',
    },
  },
  {
    id: 'tablet',
    platform: 'Android',
    appName: PLATFORMS.tablet.appName,
    packageId: PLATFORMS.tablet.packageId,
    updateMode: PLATFORMS.tablet.updateMode,
    icon: 'tablet',
    requirement: { ko: 'Android 10+ (API 29~36) 태블릿', en: 'Android 10+ (API 29–36) tablet', ja: 'Android 10+（API 29〜36）タブレット', 'zh-cn': 'Android 10+（API 29–36）平板' },
    build: {
      ko: '패키지 com.tray.controldeck · APK v2 서명 · versionCode 11',
      en: 'Package com.tray.controldeck · APK v2 signed · versionCode 11',
      ja: 'パッケージ com.tray.controldeck · APK v2 署名 · versionCode 11',
      'zh-cn': '包名 com.tray.controldeck · APK v2 签名 · versionCode 11',
    },
    preview: {
      src: '/images/screens/ko/deck-main.webp',
      width: 1333,
      height: 800,
      small: '/images/screens/ko/deck-main-760.webp',
      smallWidth: 760,
      alt: {
        ko: '태블릿 조작대 메인 화면 미리보기',
        en: 'Preview of the tablet deck main screen',
        ja: 'タブレットデッキのメイン画面プレビュー',
        'zh-cn': '平板面板主界面预览',
      },
    },
    summary: {
      ko: '가로 화면 조작대. 5×3 격자, 페이지 스와이프, 대기 화면, 영상 재생. v1.3.0의 위젯 5종·극강 애니메이션에 v1.5.0은 사운드 반응형 테마와 햅틱을 더합니다.',
      en: 'Landscape deck: 5×3 grid, page swiping, ambient screen and video playback. On top of the v1.3.0 widgets and animations, v1.5.0 adds sound-reactive themes and haptics.',
      ja: '横向きの操作盤。5×3 グリッド、ページスワイプ、常時表示、映像再生。v1.3.0 のウィジェット 5 種とアニメーションに、v1.5.0 はサウンド連動テーマとハプティクスを加えます。',
      'zh-cn': '横屏操作面板。5×3 网格、页面滑动、待机画面、视频播放。在 v1.3.0 的 5 种小组件与动画之上，v1.5.0 增加了声音响应主题与触感。',
    },
  },
  {
    id: 'phone',
    platform: 'Android',
    appName: PLATFORMS.phone.appName,
    packageId: PLATFORMS.phone.packageId,
    updateMode: PLATFORMS.phone.updateMode,
    icon: 'devices',
    requirement: { ko: 'Android 10+ (API 29~36) 폰 · 세로 고정', en: 'Android 10+ (API 29–36) phone · portrait', ja: 'Android 10+（API 29〜36）スマートフォン · 縦固定', 'zh-cn': 'Android 10+（API 29–36）手机 · 固定竖屏' },
    build: {
      ko: '패키지 com.tray.controldeck.phone · 태블릿 앱과 함께 설치',
      en: 'Package com.tray.controldeck.phone · installs beside the tablet app',
      ja: 'パッケージ com.tray.controldeck.phone · タブレットアプリと一緒にインストール',
      'zh-cn': '包名 com.tray.controldeck.phone · 与平板应用一起安装',
    },
    preview: {
      src: '/images/screens/ko/deck-phone-main.webp',
      width: 760,
      height: 1688,
      small: '/images/screens/ko/deck-phone-main-760.webp',
      smallWidth: 760,
      alt: {
        ko: '폰 화면 조작대 미리보기',
        en: 'Preview of the phone deck screen',
        ja: 'スマートフォンのデッキ画面プレビュー',
        'zh-cn': '手机面板界面预览',
      },
    },
    summary: {
      ko: '태블릿 앱과 별개인 폰 전용 앱. 타일을 3열로 다시 배치하고 위아래로 스크롤하며, 페어링도 따로 합니다.',
      en: 'A separate phone-only app. Tiles reflow into three columns and scroll vertically, and it pairs on its own.',
      ja: 'タブレットアプリとは別のスマートフォン専用アプリ。タイルを 3 列に並べ直して縦にスクロールし、ペアリングも別に行います。',
      'zh-cn': '与平板应用分开的手机专用应用。磁贴重排为三列并上下滚动，配对也单独进行。',
    },
  },
];

/**
 * 에디션별 자산 이름 규칙.
 * English 에디션은 `_EN` 접미사로 구분하고, 한국어 기본판은 그 접미사가 **없는** 파일만 받는다.
 */
const ALIASES: Record<string, RegExp[]> = {
  'windows-ko': [/setup(?!_en)\.exe$/i, /^TRAY_Control_Deck_Setup\.exe$/i],
  'windows-en': [/setup[_-]?en\.exe$/i],
  'tablet-ko': [/tablet(?!_en)\.apk$/i, /^TRAY_Control_Deck\.apk$/i],
  'tablet-en': [/tablet[_-]?en\.apk$/i],
  'phone-ko': [/phone(?!_en)\.apk$/i, /deck[_-]?phone(?!_en)\.apk$/i],
  'phone-en': [/phone[_-]?en\.apk$/i],
};

export interface EditionAsset {
  edition: Edition;
  label: { ko: string; en: string; ja?: string; 'zh-cn'?: string };
  language: string;
  /** 기대 자산 이름(업로드 전에도 화면에 보여 줄 수 있는 이름). */
  filename: string;
  state: 'ready' | 'pending';
  pendingReason?: 'no_release' | 'asset_missing';
  /** 실제 자산 이름(있으면). 없으면 기대 이름과 같다. */
  name: string;
  size: number | null;
  sha256: string | null;
  /** 실제 다운로드 URL. 업로드 전에는 null — Releases 페이지만 안내한다. */
  url: string | null;
  /** 이 자산이 들어 있는 릴리스의 버전(없으면 null). */
  version: string | null;
  releaseTag: string | null;
  releaseUrl: string;
  publishedAt: string | null;
}

export interface ResolvedTarget {
  target: PlatformTarget;
  editions: EditionAsset[];
  /** 두 에디션 모두 있으면 ready, 하나만 있으면 partial, 둘 다 없으면 pending. */
  state: 'ready' | 'partial' | 'pending';
  readyEditions: Edition[];
  /** 자산을 제공한 가장 최근 릴리스(없으면 null). */
  release: ReleaseInfo | null;
}

function versionParts(tag: string): number[] {
  return tag
    .replace(/^v/i, '')
    .split(/[.+-]/)
    .map((part) => Number.parseInt(part, 10))
    .map((value) => (Number.isFinite(value) ? value : 0));
}

export function compareVersion(a: string, b: string): number {
  const left = versionParts(a);
  const right = versionParts(b);
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const diff = (left[index] ?? 0) - (right[index] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function findAsset(release: ReleaseInfo, platform: TargetId, edition: Edition): ReleaseAsset | null {
  const expected = expectedAssetName(platform, edition);
  const exact = release.assets.find((asset) => asset.name.toLowerCase() === expected.toLowerCase());
  if (exact) return exact;
  for (const pattern of ALIASES[`${platform}-${edition}`] ?? []) {
    const match = release.assets.find((asset) => pattern.test(asset.name));
    if (match) return match;
  }
  return null;
}

/**
 * 이미 게시된 최신 릴리스(v2.0.0)의 사실(크기·SHA-256·URL). GitHub API 가 없거나 digest 를 주지 않아도
 * 확인된 값을 그대로 쓴다. 게시된 파일과 다른 이름이면 손대지 않는다.
 */
function withVerifiedFacts(
  asset: ReleaseAsset,
  platform: TargetId,
  edition: Edition,
  release: ReleaseInfo,
): ReleaseAsset {
  if (release.tag !== PUBLISHED_RELEASE.tag) return asset;
  const fact = PUBLISHED_RELEASE.assets[platform]?.[edition];
  if (!fact || fact.name.toLowerCase() !== asset.name.toLowerCase()) return asset;
  return {
    name: asset.name,
    size: fact.size,
    sha256: asset.sha256 ?? fact.sha256,
    url: asset.url || assetUrl(fact.name, release.tag),
  };
}

/** GitHub API 없이도 최신 릴리스 카드를 실제 다운로드로 보여 주기 위한 확인된 릴리스 스냅샷(8종 + 체크섬). */
export function pinnedRelease(): ReleaseInfo {
  const assets: ReleaseAsset[] = [];
  for (const id of TARGET_ORDER) {
    for (const edition of EDITIONS) {
      const fact = PUBLISHED_RELEASE.assets[id][edition.id];
      assets.push({
        name: fact.name,
        size: fact.size,
        sha256: fact.sha256,
        url: assetUrl(fact.name, PUBLISHED_RELEASE.tag),
      });
    }
  }
  for (const host of HOST_ORDER) {
    const fact = PUBLISHED_RELEASE.hosts[host];
    assets.push({
      name: fact.name,
      size: fact.size,
      sha256: fact.sha256,
      url: assetUrl(fact.name, PUBLISHED_RELEASE.tag),
    });
  }
  assets.push({
    name: PUBLISHED_RELEASE.checksums.name,
    size: PUBLISHED_RELEASE.checksums.size,
    sha256: PUBLISHED_RELEASE.checksums.sha256,
    url: assetUrl(PUBLISHED_RELEASE.checksums.name, PUBLISHED_RELEASE.tag),
  });
  return {
    tag: PUBLISHED_RELEASE.tag,
    version: PUBLISHED_RELEASE.version,
    name: `TRAY Control Deck ${PUBLISHED_RELEASE.tag}`,
    publishedAt: PUBLISHED_RELEASE.publishedAt,
    url: PUBLISHED_RELEASE.releaseUrl,
    notes: '',
    assets,
    isPrerelease: false,
  };
}

/** 발행된 릴리스를 버전 내림차순으로. 데이터가 없으면 확인된 최신 릴리스 스냅샷 하나. */
export function sortedReleases(releases: ReleaseInfo[] | null): ReleaseInfo[] {
  const source = releases && releases.length > 0 ? releases : [pinnedRelease()];
  return source.slice().sort((a, b) => compareVersion(b.tag, a.tag));
}

/**
 * 릴리스 목록에서 6개 설치 파일(3 플랫폼 × 2 에디션)을 해석한다.
 * - 자산이 있으면 실제 다운로드 URL(ready)
 * - 릴리스는 있지만 그 에디션 자산이 없으면 asset_missing
 * - 릴리스가 하나도 없으면 no_release (이때는 확인된 v1.3.0 스냅샷으로 대체한다)
 */
export function resolveTargets(releases: ReleaseInfo[] | null): ResolvedTarget[] {
  const sorted = sortedReleases(releases);

  return DOWNLOAD_TARGETS.map((target) => {
    const editions: EditionAsset[] = EDITIONS.map((fact) => {
      for (const release of sorted) {
        const found = findAsset(release, target.id, fact.id);
        if (found) {
          const asset = withVerifiedFacts(found, target.id, fact.id, release);
          return {
            edition: fact.id,
            label: fact.label,
            language: fact.language,
            filename: expectedAssetName(target.id, fact.id),
            state: 'ready' as const,
            name: asset.name,
            size: asset.size || null,
            sha256: asset.sha256,
            url: asset.url,
            version: release.version,
            releaseTag: release.tag,
            releaseUrl: release.url || RELEASES_URL,
            publishedAt: release.publishedAt || null,
          };
        }
      }
      return {
        edition: fact.id,
        label: fact.label,
        language: fact.language,
        filename: expectedAssetName(target.id, fact.id),
        state: 'pending' as const,
        pendingReason: sorted.length > 0 ? ('asset_missing' as const) : ('no_release' as const),
        name: expectedAssetName(target.id, fact.id),
        size: null,
        sha256: null,
        url: null,
        version: null,
        releaseTag: null,
        releaseUrl: RELEASES_URL,
        publishedAt: null,
      };
    });

    const readyEditions = editions.filter((entry) => entry.state === 'ready').map((entry) => entry.edition);
    const state: ResolvedTarget['state'] =
      readyEditions.length === editions.length ? 'ready' : readyEditions.length > 0 ? 'partial' : 'pending';
    const release =
      sorted.find((candidate) => candidate.tag === editions.find((entry) => entry.state === 'ready')?.releaseTag) ??
      null;

    return { target, editions, state, readyEditions, release };
  });
}

/** 호스트 자산(Linux·macOS)을 릴리스 목록에서 해석한다. 에디션 구분이 없어 파일 하나씩이다. */
export interface ResolvedHost {
  id: HostId;
  appName: string;
  platform: 'Linux' | 'macOS';
  requirement: { ko: string; en: string; ja?: string; 'zh-cn'?: string };
  run: string;
  filename: string;
  state: 'ready' | 'pending';
  name: string;
  size: number | null;
  sha256: string | null;
  url: string | null;
  version: string | null;
  releaseUrl: string;
  publishedAt: string | null;
}

function findHostAsset(release: ReleaseInfo, host: HostId): ReleaseAsset | null {
  const expected = expectedHostAssetName(host).toLowerCase();
  return release.assets.find((asset) => asset.name.toLowerCase() === expected) ?? null;
}

function hostVerifiedFact(asset: ReleaseAsset, host: HostId, release: ReleaseInfo): ReleaseAsset {
  if (release.tag !== PUBLISHED_RELEASE.tag) return asset;
  const fact = PUBLISHED_RELEASE.hosts[host];
  if (!fact || fact.name.toLowerCase() !== asset.name.toLowerCase()) return asset;
  return {
    name: asset.name,
    size: fact.size,
    sha256: asset.sha256 ?? fact.sha256,
    url: asset.url || assetUrl(fact.name, release.tag),
  };
}

export function resolveHosts(releases: ReleaseInfo[] | null): ResolvedHost[] {
  const sorted = sortedReleases(releases);
  return HOST_ORDER.map((id) => {
    const fact = HOSTS[id];
    for (const release of sorted) {
      const found = findHostAsset(release, id);
      if (found) {
        const asset = hostVerifiedFact(found, id, release);
        return {
          id,
          appName: fact.appName,
          platform: fact.platform,
          requirement:
            id === 'linux'
              ? { ko: 'Linux x64 · glibc 2.28+', en: 'Linux x64 · glibc 2.28+' }
              : { ko: 'macOS 12+ (Apple Silicon)', en: 'macOS 12+ (Apple Silicon)' },
          run: fact.run,
          filename: expectedHostAssetName(id),
          state: 'ready' as const,
          name: asset.name,
          size: asset.size || null,
          sha256: asset.sha256,
          url: asset.url,
          version: release.version,
          releaseUrl: release.url || RELEASES_URL,
          publishedAt: release.publishedAt || null,
        };
      }
    }
    return {
      id,
      appName: fact.appName,
      platform: fact.platform,
      requirement:
        id === 'linux'
          ? { ko: 'Linux x64 · glibc 2.28+', en: 'Linux x64 · glibc 2.28+' }
          : { ko: 'macOS 12+ (Apple Silicon)', en: 'macOS 12+ (Apple Silicon)' },
      run: fact.run,
      filename: expectedHostAssetName(id),
      state: 'pending' as const,
      name: expectedHostAssetName(id),
      size: null,
      sha256: null,
      url: null,
      version: null,
      releaseUrl: RELEASES_URL,
      publishedAt: null,
    };
  });
}

/** 지금 내려받을 수 있는 가장 높은 릴리스(자산이 하나라도 있는 릴리스). */
export function availableRelease(releases: ReleaseInfo[] | null): ReleaseInfo | null {
  const sorted = sortedReleases(releases);
  return (
    sorted.find(
      (release) =>
        TARGET_ORDER.some((id) => EDITIONS.some((edition) => findAsset(release, id, edition.id))) ||
        HOST_ORDER.some((host) => findHostAsset(release, host) !== null),
    ) ?? null
  );
}

/** 특정 릴리스에 8종 설치 파일이 모두 올라왔는지(관리·검증용). */
export function releaseComplete(release: ReleaseInfo | null): boolean {
  if (!release) return false;
  return releaseAssetCount(release) === INSTALLER_COUNT;
}

/** 릴리스 하나에서 확인되는 설치 파일 수(0~8). */
export function releaseAssetCount(release: ReleaseInfo | null): number {
  if (!release) return 0;
  const deck = TARGET_ORDER.reduce(
    (total, id) => total + EDITIONS.filter((edition) => findAsset(release, id, edition.id)).length,
    0,
  );
  const hosts = HOST_ORDER.filter((host) => findHostAsset(release, host) !== null).length;
  return deck + hosts;
}

/** 제품 릴리스(v2.0.0)가 GitHub 에 있으면 그 릴리스, 조회가 실패하면 확인된 v2.0.0 스냅샷. */
export function productReleaseIn(releases: ReleaseInfo[] | null): ReleaseInfo | null {
  if (!releases || releases.length === 0) return pinnedRelease();
  return releases.find((release) => release.tag === PRODUCT_RELEASE.tag) ?? null;
}
