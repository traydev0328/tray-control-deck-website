/**
 * /api/themes/:id — one theme as JSON (used by tooling and the preview deep-link).
 * The downloadable form lives at /api/themes/:id/download.
 */

import { fail, findTheme, json, preflight, siteOrigin, summarize, type Ctx } from '../../_lib/themes';

const THEME_ID = /^[A-Za-z0-9._-]{1,64}$/;

export async function onRequestGet(ctx: Ctx): Promise<Response> {
  const { request, env, params } = ctx;
  const raw = params.id;
  const id = decodeURIComponent(String(Array.isArray(raw) ? raw[0] : raw ?? ''));
  if (!THEME_ID.test(id)) return fail(400, 'invalid_id', 'themeId may only use letters, digits, dot, dash and underscore');

  const origin = siteOrigin(request);
  const found = await findTheme(env, id, origin);
  if (!found) return fail(404, 'theme_not_found', `no theme named "${id}"`, undefined);

  return json(
    {
      ok: true,
      source: found.source,
      createdAt: found.createdAt,
      theme: found.theme,
      summary: summarize(found.theme, found.source, found.createdAt, origin),
    },
    200,
    { 'cache-control': 'public, max-age=60' },
  );
}

export async function onRequestOptions(): Promise<Response> {
  return preflight('GET, HEAD, OPTIONS');
}

export async function onRequest(ctx: Ctx): Promise<Response> {
  if (ctx.request.method === 'OPTIONS') return onRequestOptions();
  if (ctx.request.method === 'GET' || ctx.request.method === 'HEAD') return onRequestGet(ctx);
  return json({ ok: false, error: 'method_not_allowed', message: 'use GET' }, 405);
}
