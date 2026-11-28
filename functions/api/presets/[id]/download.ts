/**
 * GET /api/presets/:id/download — 프리셋 파일.
 *
 *   기본            → `.traypreset` (ZIP: preset.json + README.md)
 *   ?format=json    → PresetDef JSON 하나
 *
 * Content-Disposition 에 `<presetId>.traypreset` 을 적어 내려받는 파일 이름을 고정한다.
 */

import { fail, preflight, siteOrigin, type Ctx } from '../../../_lib/themes';
import { buildTraypreset, findPreset } from '../../../_lib/presets';

export async function onRequestGet(ctx: Ctx): Promise<Response> {
  const { request, env, params } = ctx;
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  if (!id) return fail(400, 'missing_id', 'preset id is required');

  const found = await findPreset(env, id);
  if (!found) return fail(404, 'not_found', `no preset with id "${id}"`);

  const origin = siteOrigin(request);
  const wantsJson =
    new URL(request.url).searchParams.get('format') === 'json' ||
    (request.headers.get('accept') ?? '').includes('application/json');
  const safeId = found.preset.presetId.replace(/[^A-Za-z0-9._-]/g, '_');

  if (wantsJson) {
    return new Response(JSON.stringify(found.preset), {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'content-disposition': `inline; filename="${safeId}.json"`,
        'access-control-allow-origin': '*',
        'cache-control': 'public, max-age=300, s-maxage=300',
        'x-content-type-options': 'nosniff',
      },
    });
  }

  const bytes = buildTraypreset(found.preset, origin);
  return new Response(request.method === 'HEAD' ? null : (bytes as unknown as BodyInit), {
    status: 200,
    headers: {
      'content-type': 'application/zip',
      'content-length': String(bytes.byteLength),
      'content-disposition': `attachment; filename="${safeId}.traypreset"`,
      'access-control-allow-origin': '*',
      'cache-control': 'public, max-age=300, s-maxage=300',
      'x-content-type-options': 'nosniff',
    },
  });
}

export async function onRequestOptions(): Promise<Response> {
  return preflight('GET, HEAD, OPTIONS');
}

export async function onRequest(ctx: Ctx): Promise<Response> {
  if (ctx.request.method === 'OPTIONS') return onRequestOptions();
  if (ctx.request.method === 'GET' || ctx.request.method === 'HEAD') return onRequestGet(ctx);
  return fail(405, 'method_not_allowed', 'use GET');
}
