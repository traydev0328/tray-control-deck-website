/**
 * 다운로드 대상 정의와 릴리스 자산 해석.
 *
 * 원칙(지시서 8장)
 * - 없는 파일로 가는 링크를 만들지 않는다. 바이너리가 GitHub Releases에 아직 없으면
 *   "업로드 대기(Pending release upload)" 상태를 그대로 보여 주고 Releases 페이지만 연결한다.
 * - 버전을 하드코딩하지 않는다. 가장 높은 버전의 발행 릴리스에서 아래 파일 이름(또는 별칭)을
 *   찾아 자동으로 연결하므로, v1.3.0 릴리스에 자산을 올리면 다음 빌드부터 코드 수정 없이
 *   실제 다운로드 버튼이 된다. 자산이 일부만 올라온 릴리스에서는 있는 카드만 활성화된다.
 */
import { REPO_URL, RELEASES_URL } from './site';
import type { ReleaseAsset, ReleaseInfo } from './releases';

export type TargetId = 'windows' | 'tablet' | 'phone';

export interface DownloadTarget {
  id: TargetId;
  /** GitHub Releases에 올릴 때 기대하는 자산 이름(이 이름을 먼저 찾는다). */
  filename: string;
  /** 이미 배포된 다른 이름(.apk 등)도 같은 대상으로 인정한다. */
  aliases: RegExp[];
  platform: 'Windows' | 'Android';
  appName: string;
  icon: string;
  requirement: { ko: string; en: string };
  size: { ko: string; en: string };
  preview: {
    src: string;
    width: number;
    height: number;
    /** 같은 그림의 760px 변형(있으면 srcset 으로 내려받는다). */
    small?: string;
    smallWidth?: number;
    alt: { ko: string; en: string };
  };
  summary: { ko: string; en: string };
}

/**
 * 다음 릴리스(준비 중) 표기용. 실제 버전은 GitHub Releases에서 자동으로 읽으므로
 * 이 값은 "아직 v1.3.0 자산이 없다"는 사실을 화면에 정직하게 적기 위해서만 쓴다.
 */
export const NEXT_RELEASE = {
  version: '1.3.0',
  tag: 'v1.3.0',
} as const;

export const DOWNLOAD_TARGETS: DownloadTarget[] = [
  {
    id: 'windows',
    filename: 'TRAY_Control_Deck_Setup.exe',
    aliases: [/setup.*\.exe$/i, /\.exe$/i],
    platform: 'Windows',
    appName: 'TRAY Control Deck Engine + Studio',
    icon: 'windows',
    requirement: { ko: 'Windows 11 x64 (Windows 10 1903+ 포함)', en: 'Windows 11 x64 (Windows 10 1903+)' },
    size: { ko: '설치 파일 1개 · 자체 포함 .NET 10', en: 'Single installer · self-contained .NET 10' },
    preview: {
      src: '/evidence/studio-home.webp',
      width: 1520,
      height: 900,
      small: '/evidence/studio-home-760.webp',
      smallWidth: 760,
      alt: {
        ko: 'Windows Studio 홈 대시보드 미리보기',
        en: 'Preview of the Windows Studio home dashboard',
      },
    },
    summary: {
      ko: '엔진(트레이 상주)·Studio(조작대 편집기)·센서 도우미를 한 번에 설치합니다.',
      en: 'Installs the tray engine, Studio deck editor and the sensor helper in one go.',
    },
  },
  {
    id: 'tablet',
    filename: 'TRAY_Control_Deck_Tablet.apk',
    aliases: [/TRAY_Control_Deck\.apk$/i, /tablet.*\.apk$/i, /\.apk$/i],
    platform: 'Android',
    appName: 'TRAY Control Deck (Tablet)',
    icon: 'tablet',
    requirement: { ko: 'Android 10+ (API 29~36) 태블릿', en: 'Android 10+ (API 29–36) tablet' },
    size: { ko: '패키지 com.tray.controldeck · APK v2 서명', en: 'Package com.tray.controldeck · APK v2 signed' },
    preview: {
      src: '/evidence/deck-main.webp',
      width: 2000,
      height: 1200,
      small: '/evidence/deck-main-760.webp',
      smallWidth: 760,
      alt: {
        ko: '태블릿 조작대 메인 화면 미리보기',
        en: 'Preview of the tablet deck main screen',
      },
    },
    summary: {
      ko: '가로 화면 조작대. 5×3 격자, 페이지 스와이프, 대기 화면, 영상 재생.',
      en: 'Landscape deck: 5×3 grid, page swiping, ambient screen and video playback.',
    },
  },
  {
    id: 'phone',
    filename: 'TRAY_Control_Deck_Phone.apk',
    aliases: [/phone.*\.apk$/i, /Deck_Phone.*\.apk$/i],
    platform: 'Android',
    appName: 'TRAY Deck Phone',
    icon: 'devices',
    requirement: { ko: 'Android 10+ (API 29~36) 폰 · 세로 고정', en: 'Android 10+ (API 29–36) phone · portrait' },
    size: { ko: '패키지 com.tray.controldeck.phone · 태블릿 앱과 함께 설치', en: 'Package com.tray.controldeck.phone · installs beside the tablet app' },
    preview: {
      src: '/evidence/phone-main.webp',
      width: 824,
      height: 1830,
      small: '/evidence/phone-main-760.webp',
      smallWidth: 760,
      alt: {
        ko: '폰 화면 조작대 미리보기',
        en: 'Preview of the phone deck screen',
      },
    },
    summary: {
      ko: '세로 화면 전용 앱. 타일을 3열로 다시 배치하고 위아래로 스크롤합니다.',
      en: 'Portrait-only app: tiles reflow into three columns and scroll vertically.',
    },
  },
];

export type PendingReason = 'no_release' | 'asset_missing';

export interface ResolvedTarget {
  target: DownloadTarget;
  state: 'ready' | 'pending';
  pendingReason?: PendingReason;
  asset: ReleaseAsset | null;
  release: ReleaseInfo | null;
  url: string;
  releaseUrl: string;
}

function versionParts(tag: string): number[] {
  return tag
    .replace(/^v/i, '')
    .split(/[.+-]/)
    .map((part) => Number.parseInt(part, 10))
    .map((value) => (Number.isFinite(value) ? value : 0));
}

function compareVersion(a: string, b: string): number {
  const left = versionParts(a);
  const right = versionParts(b);
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const diff = (left[index] ?? 0) - (right[index] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function findAsset(release: ReleaseInfo, target: DownloadTarget): ReleaseAsset | null {
  const exact = release.assets.find(
    (asset) => asset.name.toLowerCase() === target.filename.toLowerCase(),
  );
  if (exact) return exact;
  for (const pattern of target.aliases) {
    const match = release.assets.find((asset) => pattern.test(asset.name));
    if (match) return match;
  }
  return null;
}

/**
 * 릴리스 목록에서 세 대상을 해석한다.
 * - 자산이 있으면 실제 다운로드 URL(ready)
 * - 릴리스는 있지만 자산이 없으면 asset_missing
 * - 릴리스가 없으면 no_release
 */
export function resolveTargets(releases: ReleaseInfo[] | null): ResolvedTarget[] {
  // 발행된 릴리스를 버전 내림차순으로 본다(초안은 releases.ts에서 이미 제외).
  const sorted = (releases ?? []).slice().sort((a, b) => compareVersion(b.tag, a.tag));
  const latest = sorted[0] ?? null;

  return DOWNLOAD_TARGETS.map((target) => {
    for (const release of sorted) {
      const asset = findAsset(release, target);
      if (asset) {
        return {
          target,
          state: 'ready' as const,
          asset,
          release,
          url: asset.url,
          releaseUrl: release.url || RELEASES_URL,
        };
      }
    }
    return {
      target,
      state: 'pending' as const,
      pendingReason: latest ? ('asset_missing' as const) : ('no_release' as const),
      asset: null,
      release: latest,
      url: RELEASES_URL,
      releaseUrl: RELEASES_URL,
    };
  });
}

/** 이 릴리스에 세 파일이 모두 올라왔는지(관리·검증용). */
export function releaseComplete(release: ReleaseInfo | null): boolean {
  if (!release) return false;
  return DOWNLOAD_TARGETS.every((target) => findAsset(release, target) !== null);
}

export const PENDING_RELEASE_URL = RELEASES_URL.startsWith(REPO_URL)
  ? `${REPO_URL}/releases`
  : RELEASES_URL;
