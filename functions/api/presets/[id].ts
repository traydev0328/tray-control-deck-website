/**
 * GET /api/presets/:id — 프리셋 하나의 메타데이터(페이지·타일 포함).
 * 앱이 임포트 전에 미리보기를 그릴 때 쓴다. 실제 파일은 /api/presets/:id/download.
 */

import { fail, preflight, siteOrigin, type Ctx } from '../../_lib/themes';
import { findPreset, summarize } from '../../_lib/presets';

export async function onRequestGet(ctx: Ctx): Promise<Response> {
  const { request, env, params } = ctx;
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  if (!id) return fail(400, 'missing_id', 'preset id is required');

  const found = await findPreset(env, id);
  if (!found) return fail(404, 'not_found', `no preset with id "${id}"`);

  const origin = siteOrigin(request);
  const body = JSON.stringify({
    ok: true,
    preset: found.preset,
    meta: summarize(found.preset, found.source, found.createdAt, origin, found.stored?.meta.bytes ?? 0),
  });

  return new Response(request.method === 'HEAD' ? null : body, {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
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
