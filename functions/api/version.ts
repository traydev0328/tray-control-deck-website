/**
 * GET /api/version — 실행 중인 앱이 최신 버전을 확인하는 경량 JSON (Cloudflare Pages Functions).
 *
 * 응답(약 1.5 KB)
 * {
 *   ok, product, version, tag, releasedAt, releaseNotesUrl, releaseUrl, changelogUrl, schemaVersion,
 *   targets: [{ id, appName, platform, packageId, updateMode, version, fileName, size, sizeLabel,
 *               sha256, downloadUrl }],
 *   checksums: { fileName, size, sha256, downloadUrl }
 * }
 *
 * - updateMode: `in_place`(설정·페어링 유지한 채 덮어쓰기) / `separate_app`(별도 앱, 별도 페어링)
 * - CORS `*`: 어떤 출처의 앱도 읽을 수 있다. 쓰기 동작은 없다(GET·HEAD·OPTIONS 만).
 * - 값은 `functions/_lib/release.ts` 한 곳에서만 관리한다(빌드 시 GitHub 자산 digest 로 확인).
 */
import {
  LATEST_RELEASE,
  REPO_URL,
  TARGET_ORDER,
  assetUrl,
  type TargetId,
} from '../_lib/release';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, HEAD, OPTIONS',
  'access-control-allow-headers': 'content-type, if-none-match',
  'access-control-max-age': '86400',
};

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

function targetPayload(id: TargetId) {
  const fact = LATEST_RELEASE.assets[id];
  return {
    id,
    appName: fact.appName,
    platform: fact.platform,
    packageId: fact.packageId,
    updateMode: fact.updateMode,
    version: LATEST_RELEASE.version,
    fileName: fact.name,
    size: fact.size,
    sizeLabel: sizeLabel(fact.size),
    sha256: fact.sha256,
    downloadUrl: assetUrl(fact.name),
  };
}

function body(request: Request): string {
  const origin = new URL(request.url).origin;
  return JSON.stringify({
    ok: true,
    schemaVersion: 1,
    product: LATEST_RELEASE.product,
    version: LATEST_RELEASE.version,
    tag: LATEST_RELEASE.tag,
    releasedAt: LATEST_RELEASE.releasedAt,
    publishedAt: LATEST_RELEASE.publishedAt,
    releaseUrl: LATEST_RELEASE.releaseUrl,
    releaseNotesUrl: LATEST_RELEASE.releaseUrl,
    changelogUrl: `${origin}/changelog`,
    repositoryUrl: REPO_URL,
    targets: TARGET_ORDER.map(targetPayload),
    checksums: {
      fileName: LATEST_RELEASE.checksums.name,
      size: LATEST_RELEASE.checksums.size,
      sha256: LATEST_RELEASE.checksums.sha256,
      downloadUrl: assetUrl(LATEST_RELEASE.checksums.name),
    },
  });
}

export async function onRequestGet(context: { request: Request }): Promise<Response> {
  const { request } = context;
  const payload = body(request);
  const headers = {
    ...CORS,
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'public, max-age=300, s-maxage=300',
    etag: `W/"v-${LATEST_RELEASE.version}"`,
    'x-content-type-options': 'nosniff',
  };

  if (request.headers.get('if-none-match') === headers.etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(request.method === 'HEAD' ? null : payload, { status: 200, headers });
}

export async function onRequestOptions(): Promise<Response> {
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
