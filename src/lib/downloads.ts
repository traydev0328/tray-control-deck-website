/**
 * 다운로드 대상 정의와 릴리스 자산 해석.
 *
 * 원칙(지시서 8장)
 * - 없는 파일로 가는 링크를 만들지 않는다. 바이너리가 GitHub Releases에 아직 없으면
 *   "업로드 대기(Pending release upload)" 상태를 그대로 보여 주고 Releases 페이지만 연결한다.
 * - 사용자가 v1.2.0 릴리스에 아래 파일 이름으로 자산을 올리면, 다음 빌드부터 자동으로
 *   실제 다운로드 버튼으로 바뀐다(코드 수정 불필요). 그 구조를 여기서 한 곳에 모은다.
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
  preview: { src: string; width: number; height: number; alt: { ko: string; en: string } };
  summary: { ko: string; en: string };
  steps: { ko: string[]; en: string[] };
}

/** 릴리스에 이 이름들이 보이면 해당 버전의 배포 준비가 끝난 것으로 본다. */
export const EXPECTED_RELEASE = {
  version: '1.2.0',
  tag: 'v1.2.0',
  notes: '테마 엔진 v2 · 오리지널 테마 36종',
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
      height: 950,
      alt: {
        ko: 'Windows Studio 홈 대시보드 미리보기',
        en: 'Preview of the Windows Studio home dashboard',
      },
    },
    summary: {
      ko: '엔진(트레이 상주)·Studio(조작대 편집기)·센서 도우미를 한 번에 설치합니다.',
      en: 'Installs the tray engine, Studio deck editor and the sensor helper in one go.',
    },
    steps: {
      ko: [
        '설치 파일을 실행하고 SmartScreen이 뜨면 파일 해시를 먼저 비교합니다.',
        '추가 정보 → 실행을 선택합니다. 백신을 끌 필요는 없습니다.',
        '엔진과 Studio가 함께 설치되고, Studio에서 QR로 태블릿을 페어링합니다.',
      ],
      en: [
        'Run the installer; if SmartScreen appears, compare the file hash first.',
        'Choose More info → Run anyway. You do not need to disable your antivirus.',
        'The engine and Studio install together; pair the tablet with a QR code in Studio.',
      ],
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
      height: 1250,
      alt: {
        ko: '태블릿 조작대 메인 화면 미리보기',
        en: 'Preview of the tablet deck main screen',
      },
    },
    summary: {
      ko: '가로 화면 조작대. 5×3 격자, 페이지 스와이프, 대기 화면, 영상 재생.',
      en: 'Landscape deck: 5×3 grid, page swiping, ambient screen and video playback.',
    },
    steps: {
      ko: [
        'APK를 태블릿으로 옮깁니다(USB·클라우드·메신저).',
        '파일 앱에서 이 앱에만 "출처를 알 수 없는 앱" 설치를 허용합니다.',
        '같은 서명 키의 새 버전은 페어링을 유지한 채 덮어쓰기 설치됩니다.',
      ],
      en: [
        'Copy the APK to the tablet (USB, cloud or messenger).',
        'In the Files app, allow installing unknown apps for this app only.',
        'New builds signed with the same key update in place and keep pairing.',
      ],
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
      width: 900,
      height: 1950,
      alt: {
        ko: '폰 화면 조작대 미리보기',
        en: 'Preview of the phone deck screen',
      },
    },
    summary: {
      ko: '세로 화면 전용 앱. 타일을 3열로 다시 배치하고 위아래로 스크롤합니다.',
      en: 'Portrait-only app: tiles reflow into three columns and scroll vertically.',
    },
    steps: {
      ko: [
        '폰에 APK를 설치합니다. 태블릿 앱과 별도 앱으로 함께 설치됩니다.',
        'Studio에서 폰을 따로 페어링합니다(QR 또는 수동 코드).',
        '가로로 돌리면 5열로 다시 배치됩니다.',
      ],
      en: [
        'Install the APK on the phone — it sits beside the tablet app.',
        'Pair the phone separately in Studio (QR or manual code).',
        'Rotate to landscape and the tiles reflow into five columns.',
      ],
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
  const sorted = (releases ?? []).slice().sort((a, b) => compareVersion(b.tag, a.tag));
  const latest = sorted[0] ?? null;
  const expected = sorted.find((release) => compareVersion(release.tag, EXPECTED_RELEASE.version) >= 0) ?? latest;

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
      pendingReason: expected ? ('asset_missing' as const) : ('no_release' as const),
      asset: null,
      release: expected,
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
