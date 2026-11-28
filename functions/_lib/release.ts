/**
 * 최신 릴리스(v1.3.0)의 배포 사실 — 한 곳에서만 관리한다.
 *
 * 쓰는 곳
 *   - 홈페이지 다운로드 카드·해시 표시 (src/lib/downloads.ts 가 이 파일을 import)
 *   - `GET /api/version` (functions/api/version.ts) — 실행 중인 앱이 최신 버전을 확인할 때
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

export type TargetId = 'windows' | 'tablet' | 'phone';

/** 덮어쓰기로 업데이트되는 앱(in_place)과 따로 설치하는 앱(separate_app)을 구분한다. */
export type UpdateMode = 'in_place' | 'separate_app';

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

export const TARGET_ORDER: TargetId[] = ['windows', 'tablet', 'phone'];

export const LATEST_RELEASE = {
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

/** 버전이 고정된 릴리스 자산 URL — `releases/download/v1.3.0/<파일명>`. */
export function assetUrl(name: string, tag: string = LATEST_RELEASE.tag): string {
  return `${REPO_URL}/releases/download/${tag}/${encodeURIComponent(name)}`;
}
