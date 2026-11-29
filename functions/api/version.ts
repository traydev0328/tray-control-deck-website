/**
 * GET /api/version — 실행 중인 앱이 최신 버전을 확인하고 설치 파일을 받아 가는 경량 JSON.
 * (Cloudflare Pages Functions)
 *
 * 응답(schemaVersion 4, 약 6 KB)
 * {
 *   ok, schemaVersion, product,
 *   version, tag, releasedAt, publishedAt,          ← 지금 실제로 내려받을 수 있는 최신 배포본
 *   releaseStatus: 'published' | 'partial' | 'pending_upload',
 *   releaseUrl, releaseNotesUrl, changelogUrl, repositoryUrl,
 *   languages: ['ko','en','ja','zh-CN'],
 *   product: { version:'1.5.0', tag:'v1.5.0', status, releaseUrl, expectedAssets:[…] },  ← 사이트가 문서화한 제품 버전
 *   latestPublished: { version, tag, publishedAt, releaseUrl } | null,
 *   latestStable: { version, tag, publishedAt, releaseUrl } | null,   ← 설치 파일이 있는 가장 높은 버전
 *   targets: [{ id, platform, platformName, edition, language, appName, packageId, updateMode,
 *               status:'available'|'pending', version, fileName, size, sizeLabel, sha256,
 *               downloadUrl, releaseUrl }]      ← 3 플랫폼 × 2 에디션 + 호스트 2 = 8개
 *   ota: {                                          ← v1.6.1 OTA 풀 소스 번들 (schemaVersion 4 에서 추가)
 *     bundleVersion, minNativeVersion, fileName, status:'pending_upload'|'missing_bundle'|'available',
 *     bundleUrl, size, sha256,                      ← 번들이 릴리스에 있으면 실제 값, 없으면 null
 *     patchNotes: { url, summary:{ko,en}, items:{ko[],en[]} },
 *     rollout: { percent, channel:'stable', state:'pending'|'active' },
 *     requires: { minNativeVersion, nativeReinstall },
 *     rollback: { watchMs, fallback:['previous-bundle','builtin'] },
 *     applies: ['ui','themes','i18n','presets','actions'], paths: { root, staging, pointer }
 *   },
 *   releases: [{ version, tag, publishedAt, status, releaseUrl, installerCount,
 *                bundle, checksums, files:[…], notes:{ko,en} }]   ← 버전별 아카이브 (최신순)
 *   checksums: { fileName, size, sha256, downloadUrl } | null
 * }
 *
 * 호환성
 * - `targets`(schemaVersion 3)는 그대로다. 1.6.0 이후 앱이 읽는 `version`·`targets[]` 필드의 뜻은 바뀌지 않았고,
 *   `ota`·`releases`·`latestStable` 만 추가되었다. 모르는 필드는 무시하면 된다.
 *
 * 정직성 규칙
 * - 자산이 GitHub Release 에 없으면 `downloadUrl` 은 **Releases 페이지**이고 `size`·`sha256` 은 null,
 *   `status` 는 `pending` 이다. 존재하지 않는 파일의 직링크·추정 해시를 만들지 않는다.
 * - 자산이 있으면 GitHub 자산의 실제 URL·크기·digest 를 그대로 쓴다.
 * - 값은 요청 시점에 GitHub API 에서 확인한다(5분 캐시). 그래서 v1.5.0 설치 파일이 나중에
 *   업로드되어도 홈페이지를 다시 빌드하지 않고 이 API 가 새 URL·SHA-256 을 돌려준다.
 *   네트워크·API 가 실패하면 `functions/_lib/release.ts` 의 확인된 v1.3.0 사실로 대체하고
 *   `source` 필드에 그 사실을 적는다.
 *
 * - updateMode: `in_place`(설정·페어링 유지한 채 덮어쓰기) / `separate_app`(별도 앱, 별도 페어링)
 * - CORS `*`: 어떤 출처의 앱도 읽을 수 있다. 쓰기 동작은 없다(GET·HEAD·OPTIONS 만).
 */
import {
  API_RELEASES_URL,
  EDITIONS,
  EDITION_ORDER,
  HOST_ORDER,
  HOSTS,
  INSTALLER_COUNT,
  PLATFORMS,
  PRODUCT_RELEASE,
  PUBLISHED_RELEASE,
  RELEASES_URL,
  REPO_URL,
  SOURCE_ARCHIVE,
  TARGET_ORDER,
  assetUrl,
  expectedAssetName,
  expectedHostAssetName,
  type Edition,
  type HostId,
  type TargetId,
  OTA_RELEASE,
  V170_RELEASE,
  V210_RELEASE,
  V211_RELEASE,
  WEB_RELEASE,
} from '../_lib/release';
import { archivePayload, buildArchive, latestStable, otaInfo } from '../_lib/archive';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, HEAD, OPTIONS',
  'access-control-allow-headers': 'content-type, if-none-match',
  'access-control-max-age': '86400',
};

const CACHE_TTL_MS = 5 * 60 * 1000;

interface GhAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
  digest?: string;
}

interface GhRelease {
  tag_name?: string;
  name?: string;
  published_at?: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GhAsset[];
}

interface AssetFact {
  name: string;
  /** 아직 업로드되지 않은 자산은 크기를 모른다(null) — 응답에서도 그대로 null 로 나간다. */
  size: number | null;
  url: string;
  sha256: string | null;
}

interface ReleaseFact {
  tag: string;
  version: string;
  publishedAt: string;
  url: string;
  assets: AssetFact[];
}

let cache: { at: number; value: ReleaseFact[] | null } = { at: 0, value: null };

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

function normalize(release: GhRelease): ReleaseFact | null {
  const tag = (release.tag_name ?? '').trim();
  if (!tag) return null;
  const assets: AssetFact[] = (release.assets ?? [])
    .filter((asset) => asset.name && asset.browser_download_url)
    .map((asset) => ({
      name: asset.name as string,
      size: asset.size ?? 0,
      url: asset.browser_download_url as string,
      sha256: asset.digest && /^sha256:[a-f0-9]{64}$/i.test(asset.digest) ? asset.digest.slice(7).toLowerCase() : null,
    }));
  return {
    tag,
    version: tag.replace(/^v/i, ''),
    publishedAt: release.published_at ?? '',
    url: release.html_url ?? `${REPO_URL}/releases/tag/${tag}`,
    assets,
  };
}

/** GitHub Releases 를 읽는다. 실패하면 null(정적 사실로 대체). */
async function loadReleases(): Promise<ReleaseFact[] | null> {
  const now = Date.now();
  if (cache.value && now - cache.at < CACHE_TTL_MS) return cache.value;

  try {
    const response = await fetch(`${API_RELEASES_URL}?per_page=20`, {
      headers: {
        accept: 'application/vnd.github+json',
        'user-agent': 'tray-control-deck-version-api',
        'x-github-api-version': '2022-11-28',
      },
      // GitHub 이 느릴 때 앱의 업데이트 확인이 멈추지 않도록 짧게 끊는다.
      signal: AbortSignal.timeout(4500),
    });
    if (!response.ok) return cache.value;
    const payload = (await response.json()) as GhRelease[];
    if (!Array.isArray(payload)) return cache.value;
    const facts = payload
      .filter((release) => !release.draft)
      .map(normalize)
      .filter((release): release is ReleaseFact => release !== null)
      .sort((a, b) => compareVersion(b.tag, a.tag));
    cache = { at: now, value: facts };
    return facts;
  } catch {
    return cache.value;
  }
}

/** 확인된 v1.6.1 사실(8종 + 번들 + 소스 + 체크섬)로 만든 오프라인 기준선. */
function fallbackReleases(): ReleaseFact[] {
  const assets: AssetFact[] = [];
  for (const platform of TARGET_ORDER) {
    for (const edition of EDITION_ORDER) {
      const fact = PUBLISHED_RELEASE.assets[platform][edition];
      assets.push({
        name: fact.name,
        size: fact.size,
        url: assetUrl(fact.name, PUBLISHED_RELEASE.tag),
        sha256: fact.sha256 as string | null,
      });
    }
  }
  for (const host of HOST_ORDER) {
    const fact = PUBLISHED_RELEASE.hosts[host];
    assets.push({
      name: fact.name,
      size: fact.size,
      url: assetUrl(fact.name, PUBLISHED_RELEASE.tag),
      sha256: fact.sha256 as string | null,
    });
  }
  assets.push({
    name: PUBLISHED_RELEASE.checksums.name,
    size: PUBLISHED_RELEASE.checksums.size,
    url: assetUrl(PUBLISHED_RELEASE.checksums.name, PUBLISHED_RELEASE.tag),
    sha256: PUBLISHED_RELEASE.checksums.sha256 as string | null,
  });
  // v1.6.1 의 OTA 번들 — GitHub 조회가 실패해도 아카이브에 남도록 기준선에도 넣는다.
  assets.push({
    name: PUBLISHED_RELEASE.bundle.name,
    size: PUBLISHED_RELEASE.bundle.size,
    url: assetUrl(PUBLISHED_RELEASE.bundle.name, PUBLISHED_RELEASE.tag),
    sha256: PUBLISHED_RELEASE.bundle.sha256,
  });
  // v2.0.0 의 전체 소스 ZIP — 게시된 릴리스에는 11종이 있으므로 기준선도 11종으로 맞춘다.
  assets.push({
    name: PUBLISHED_RELEASE.source.name,
    size: PUBLISHED_RELEASE.source.size,
    url: assetUrl(PUBLISHED_RELEASE.source.name, PUBLISHED_RELEASE.tag),
    sha256: PUBLISHED_RELEASE.source.sha256,
  });
  // v1.7.0 — 웹 번들·소스만 있는 OTA 전용 릴리스(설치 파일 없음).
  // 주의: 여기서 WEB_RELEASE(2.0.0)를 쓰면 tag 가 겹쳐 v2.0.0 항목이 이 3개짜리로 덮인다 — 별도 상수를 쓴다.
  const webAssets = [
    {
      name: V170_RELEASE.bundle.name,
      size: V170_RELEASE.bundle.size,
      url: assetUrl(V170_RELEASE.bundle.name, V170_RELEASE.tag),
      sha256: V170_RELEASE.bundle.sha256,
    },
    {
      name: V170_RELEASE.source.name,
      size: V170_RELEASE.source.size,
      url: assetUrl(V170_RELEASE.source.name, V170_RELEASE.tag),
      sha256: V170_RELEASE.source.sha256,
    },
    {
      name: V170_RELEASE.checksums.name,
      size: V170_RELEASE.checksums.size,
      url: assetUrl(V170_RELEASE.checksums.name, V170_RELEASE.tag),
      sha256: V170_RELEASE.checksums.sha256,
    },
  ];
  // v2.1.0 — 웹 번들·체크섬만 있는 OTA 릴리스(설치 파일 없음, 네이티브 v2.0.0).
  const web210Assets = [
    {
      name: V210_RELEASE.bundle.name,
      size: V210_RELEASE.bundle.size,
      url: assetUrl(V210_RELEASE.bundle.name, V210_RELEASE.tag),
      sha256: V210_RELEASE.bundle.sha256,
    },
    {
      name: V210_RELEASE.checksums.name,
      size: V210_RELEASE.checksums.size,
      url: assetUrl(V210_RELEASE.checksums.name, V210_RELEASE.tag),
      sha256: V210_RELEASE.checksums.sha256,
    },
  ];
  return [
    {
      tag: V210_RELEASE.tag,
      version: V210_RELEASE.version,
      publishedAt: V210_RELEASE.publishedAt,
      url: V210_RELEASE.releaseUrl,
      assets: web210Assets,
    },
    {
      tag: PUBLISHED_RELEASE.tag,
      version: PUBLISHED_RELEASE.version,
      publishedAt: PUBLISHED_RELEASE.publishedAt,
      url: PUBLISHED_RELEASE.releaseUrl,
      assets,
    },
    {
      tag: V170_RELEASE.tag,
      version: V170_RELEASE.version,
      publishedAt: `${V170_RELEASE.releasedAt}T16:04:57Z`,
      url: V170_RELEASE.releaseUrl,
      assets: webAssets,
    },
  ];
}

const ALIASES: Record<string, RegExp[]> = {
  'windows-ko': [/setup(?!_en)\.exe$/i],
  'windows-en': [/setup[_-]?en\.exe$/i],
  'tablet-ko': [/tablet(?!_en)\.apk$/i, /^TRAY_Control_Deck\.apk$/i],
  'tablet-en': [/tablet[_-]?en\.apk$/i],
  'phone-ko': [/phone(?!_en)\.apk$/i, /deck[_-]?phone(?!_en)\.apk$/i],
  'phone-en': [/phone[_-]?en\.apk$/i],
};

function findAsset(release: ReleaseFact, platform: TargetId, edition: Edition): AssetFact | null {
  const expected = expectedAssetName(platform, edition).toLowerCase();
  const exact = release.assets.find((asset) => asset.name.toLowerCase() === expected);
  if (exact) return exact;
  for (const pattern of ALIASES[`${platform}-${edition}`] ?? []) {
    const match = release.assets.find((asset) => pattern.test(asset.name));
    if (match) return match;
  }
  return null;
}

function findHostAsset(release: ReleaseFact, host: HostId): AssetFact | null {
  const expected = expectedHostAssetName(host).toLowerCase();
  return release.assets.find((asset) => asset.name.toLowerCase() === expected) ?? null;
}

function productIn(releases: ReleaseFact[]): ReleaseFact | null {
  return releases.find((release) => release.tag === PRODUCT_RELEASE.tag) ?? null;
}

/** 자산이 하나라도 있는 가장 높은 버전의 릴리스 = 지금 내려받을 수 있는 배포본. */
function availableIn(releases: ReleaseFact[]): ReleaseFact | null {
  return (
    releases.find(
      (release) =>
        TARGET_ORDER.some((platform) => EDITION_ORDER.some((edition) => findAsset(release, platform, edition))) ||
        HOST_ORDER.some((host) => findHostAsset(release, host) !== null),
    ) ?? null
  );
}

function sizeLabel(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}

function targetPayload(
  platform: TargetId,
  edition: (typeof EDITIONS)[number],
  product: ReleaseFact | null,
  published: ReleaseFact | null,
) {
  const id = edition.id === 'ko' ? platform : `${platform}-en`;
  const productAsset = product ? findAsset(product, platform, edition.id) : null;
  const asset = productAsset ?? (published ? findAsset(published, platform, edition.id) : null);
  const owner = productAsset ? product : asset ? published : null;
  const fact = PLATFORMS[platform];

  return {
    id,
    platform,
    platformName: fact.platform,
    edition: edition.id,
    language: edition.language,
    appName: fact.appName,
    packageId: fact.packageId,
    updateMode: fact.updateMode,
    status: asset ? ('available' as const) : ('pending' as const),
    version: owner?.version ?? null,
    fileName: expectedAssetName(platform, edition.id),
    assetName: asset?.name ?? null,
    size: asset?.size ?? null,
    sizeLabel: asset && asset.size != null ? sizeLabel(asset.size) : null,
    sha256: asset?.sha256 ?? null,
    downloadUrl: asset?.url ?? (product ? product.url : RELEASES_URL),
    releaseUrl: owner?.url ?? PRODUCT_RELEASE.releaseUrl,
    publishedAt: owner?.publishedAt ?? null,
  };
}

/**
 * Linux·macOS 호스트 타깃 — 에디션 구분 없이 파일 하나. targets[] 에 함께 넣어 8종을 한 배열로 알린다.
 * (`kind: 'host'`, `edition/language: null`)
 */
function hostPayload(host: HostId, product: ReleaseFact | null, published: ReleaseFact | null) {
  const productAsset = product ? findHostAsset(product, host) : null;
  const asset = productAsset ?? (published ? findHostAsset(published, host) : null);
  const owner = productAsset ? product : asset ? published : null;
  const fact = HOSTS[host];

  return {
    id: host,
    kind: 'host' as const,
    platform: host,
    platformName: fact.platform,
    edition: null,
    language: null,
    appName: fact.appName,
    packageId: null,
    updateMode: 'in_place' as const,
    status: asset ? ('available' as const) : ('pending' as const),
    version: owner?.version ?? null,
    fileName: expectedHostAssetName(host),
    assetName: asset?.name ?? null,
    size: asset?.size ?? null,
    sizeLabel: asset && asset.size != null ? sizeLabel(asset.size) : null,
    sha256: asset?.sha256 ?? null,
    downloadUrl: asset?.url ?? (product ? product.url : RELEASES_URL),
    releaseUrl: owner?.url ?? PRODUCT_RELEASE.releaseUrl,
    publishedAt: owner?.publishedAt ?? null,
  };
}

async function body(request: Request): Promise<string> {
  const origin = new URL(request.url).origin;
  const remote = await loadReleases();
  const releases = remote ?? fallbackReleases();
  const source = remote ? 'github' : 'static-fallback';

  const product = productIn(releases);
  const published = availableIn(releases) ?? fallbackReleases()[0];

  const deckTargets = TARGET_ORDER.flatMap((platform) =>
    EDITIONS.map((edition) => targetPayload(platform, edition, product, published)),
  );
  const hostTargets = HOST_ORDER.map((host) => hostPayload(host, product, published));
  const targets = [...deckTargets, ...hostTargets];
  const installers = targets.filter((target) => target.status === 'available').length;

  // 제품 버전(v1.5.0)의 릴리스가 있으면 그 상태를, 없으면 "업로드 대기"로 정직하게 알린다.
  const productStatus = !product
    ? ('pending_upload' as const)
    : installers === 0
      ? ('pending_upload' as const)
      : installers < targets.length
        ? ('partial' as const)
        : ('published' as const);

  const releaseStatus =
    installers >= targets.length ? ('published' as const) : installers > 0 ? ('partial' as const) : ('pending_upload' as const);

  const checksumAssets = published?.assets.filter((asset) => /^SHA256SUMS.*\.txt$/i.test(asset.name)) ?? [];
  const checksum = checksumAssets[0] ?? null;

  // 버전 아카이브(최신순)와 v1.6.1 OTA 번들 상태 — 릴리스에 자산이 생기면 코드 수정 없이 채워진다.
  const archive = buildArchive(releases as any);
  const stable = latestStable(archive);
  const ota = otaInfo(archive);

  return JSON.stringify({
    ok: true,
    schemaVersion: 4,
    product: PRODUCT_RELEASE.product,
    // 지금 내려받을 수 있는 최신 배포본(설치 파일이 있는 가장 높은 버전).
    // v1.5.0 릴리스가 아직 없으면 v1.3.0 이며, 제품 버전은 아래 productVersion 에 따로 적는다.
    version: published?.version ?? PUBLISHED_RELEASE.version,
    tag: published?.tag ?? PUBLISHED_RELEASE.tag,
    releasedAt: (published?.publishedAt || PUBLISHED_RELEASE.publishedAt).slice(0, 10),
    publishedAt: published?.publishedAt || PUBLISHED_RELEASE.publishedAt,
    releaseStatus,
    releaseUrl: published?.url ?? RELEASES_URL,
    releaseNotesUrl: published?.url ?? RELEASES_URL,
    changelogUrl: `${origin}/changelog`,
    repositoryUrl: REPO_URL,
    languages: PRODUCT_RELEASE.languages,
    source,
    /** 최신 웹(OTA) 릴리스 — 설치 파일은 v2.0.0 그대로, 번들만 v2.1.0. */
    latestWebVersion: OTA_RELEASE.version,
    latestWebTag: OTA_RELEASE.tag,
    minNativeVersion: OTA_RELEASE.minNativeVersion,
    /** 사이트가 문서화한 제품 버전 — 릴리스 게시 전이면 pending_upload. */
    productVersion: {
      version: PRODUCT_RELEASE.version,
      tag: PRODUCT_RELEASE.tag,
      status: productStatus,
      // 릴리스가 아직 없으면 태그 페이지(404) 대신 릴리스 목록으로 보낸다.
      releaseUrl: product?.url ?? RELEASES_URL,
      androidVersionCode: PRODUCT_RELEASE.androidVersionCode,
      expectedAssets: [
        ...TARGET_ORDER.flatMap((platform) => EDITIONS.map((edition) => expectedAssetName(platform, edition.id))),
        ...HOST_ORDER.map((host) => expectedHostAssetName(host)),
      ],
    },
    latestPublished: published
      ? {
          version: published.version,
          tag: published.tag,
          publishedAt: published.publishedAt,
          releaseUrl: published.url,
        } : null,
    /** 설치 파일 수(6 설치파일 + 2 호스트 = 8). */
    installerCount: INSTALLER_COUNT,
    installerAvailableCount: installers,
    /** 설치 파일이 있는 가장 높은 버전 — 버전 선택기의 기본 선택. */
    latestStable: stable
      ? { version: stable.version, tag: stable.tag, publishedAt: stable.publishedAt || null, releaseUrl: stable.releaseUrl }
      : null,
    targets,
    checksums: checksum
      ? {
          fileName: checksum.name,
          size: checksum.size,
          sha256: checksum.sha256,
          downloadUrl: checksum.url,
        } : null,
    /** 최신 OTA 풀 소스 번들(v1.7.0) — 파일이 릴리스에 없으면 bundleUrl·sha256 은 null, status=pending_upload. */
    ota,
    /**
     * 네이티브(Android BundleManager.kt / Windows)가 최상위에서 읽는 번들 요약.
     * 앱은 root.getJSONObject("bundle") 에서 version·minNativeVersion·sha256·fileName·downloadUrl·size 를 읽는다.
     * 번들이 실제로 있으면(available) ota 값으로 채우고, 없으면 null.
     */
    bundle:
      ota.status === 'available' && ota.bundleUrl && ota.sha256
        ? {
            version: ota.bundleVersion,
            minNativeVersion: ota.minNativeVersion,
            sha256: ota.sha256,
            fileName: ota.fileName,
            downloadUrl: ota.bundleUrl,
            size: ota.size ?? 0,
            // v2.1.0 번들은 89개 파일이다(화면·테마·언어팩·프리셋·동작 카탈로그·플러그인 + v2.1 화면).
            fileCount: V211_RELEASE.bundle.files,
            notesUrl: ota.patchNotes?.url ?? WEB_RELEASE.releaseUrl,
          }
        : null,
    /** 버전별 아카이브(최신순) — /downloads 의 버전 선택기와 같은 데이터. */
    releases: archivePayload(archive),
    notes:
      'targets[].status=available 이면 downloadUrl·sha256 이 실제 파일이다. status=pending 이면 파일이 아직 GitHub Release 에 없으므로 downloadUrl 은 릴리스 페이지이고 size·sha256 은 null 이다. kind=host 인 항목(Linux·macOS)은 에디션 구분 없이 파일 하나이며, iOS/iPadOS 는 설치 파일 없이 웹 덱 PWA(/deck/)로 쓴다. ota.status=available 일 때만 bundleUrl·sha256 이 실제 번들 파일이다. releases[] 는 과거 버전까지 같은 규칙으로 적는다.',
  });
}

async function onRequestGet(context: { request: Request }): Promise<Response> {
  const { request } = context;
  const payload = await body(request);
  const parsed = JSON.parse(payload) as { version: string; releaseStatus: string; ota?: { status?: string } };
  const headers = {
    ...CORS,
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600',
    etag: `W/"v-${parsed.version}-${parsed.releaseStatus}-${parsed.ota?.status ?? 'none'}"`,
    'x-content-type-options': 'nosniff',
  };

  if (request.headers.get('if-none-match') === headers.etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(request.method === 'HEAD' ? null : payload, { status: 200, headers });
}

async function onRequestOptions(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequest(context: { request: Request }): Promise<Response> {
  const method = context.request.method;
  if (method === 'GET' || method === 'HEAD') return onRequestGet(context);
  if (method === 'OPTIONS') return onRequestOptions();
  return new Response(JSON.stringify({ ok: false, error: 'method_not_allowed', message: 'use GET or HEAD' }), {
    status: 405,
    headers: { ...CORS, 'content-type': 'application/json; charset=utf-8', allow: 'GET, HEAD, OPTIONS' },
  });
}
