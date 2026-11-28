/**
 * /api/themes/:id/download — theme file download used by the website and by Windows TrayDeck.Studio.
 *
 *   GET /api/themes/aurora/download              → aurora.traytheme (ZIP: pack.json + themes/aurora.json)
 *   GET /api/themes/aurora/download?format=json  → ThemeDef JSON
 */

import {
  buildTraytheme,
  fail,
  findTheme,
  hash,
  json,
  preflight,
  siteOrigin,
  validateTheme,
  type Ctx,
} from '../../../_lib/themes';

const THEME_ID = /^[A-Za-z0-9._-]{1,64}$/;

export async function onRequestGet(ctx: Ctx): Promise<Response> {
  const { request, env, params } = ctx;
  const raw = params.id;
  const id = decodeURIComponent(String(Array.isArray(raw) ? raw[0] : raw ?? ''));
  if (!THEME_ID.test(id)) {
    return fail(400, 'invalid_id', 'themeId may only use letters, digits, dot, dash and underscore');
  }

  const found = await findTheme(env, id, siteOrigin(request));
  if (!found) return fail(404, 'theme_not_found', `no theme named "${id}"`, undefined);

  // Re-validate what is served (KV is trusted, built-ins come from the body bundle).
  const checked = validateTheme(found.theme);
  if (!checked.theme) {
    return fail(422, 'broken_theme', 'the stored theme no longer matches the schema', checked.issues);
  }
  const theme = checked.theme;
  const createdAt = found.createdAt || new Date().toISOString();
  const format = new URL(request.url).searchParams.get('format');

  if (format === 'json') {
    const body = JSON.stringify(theme, null, 2) + '\n';
    const etag = `W/"${hash(body)}"`;
    if (request.headers.get('if-none-match') === etag) {
      return new Response(null, { status: 304, headers: { etag } });
    }
    return new Response(request.method === 'HEAD' ? null : body, {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'content-disposition': `attachment; filename="${id}.json"`,
        'cache-control': 'public, max-age=300',
        etag,
        'access-control-allow-origin': '*',
      },
    });
  }

  const pack = buildTraytheme(theme, createdAt, found.source);
  const etag = `W/"pack-${hash(`${id}:${createdAt}:${found.source}`)}"`;
  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers: { etag } });
  }
  return new Response(request.method === 'HEAD' ? null : (pack as unknown as BodyInit), {
    status: 200,
    headers: {
      'content-type': 'application/zip',
      'content-length': String(pack.length),
      'content-disposition': `attachment; filename="${id}.traytheme"`,
      'cache-control': 'public, max-age=300',
      etag,
      'access-control-allow-origin': '*',
      'x-theme-source': found.source,
    },
  });
}

export async function onRequestOptions(): Promise<Response> {
  return preflight('GET, HEAD, OPTIONS');
}

export async function onRequest(ctx: Ctx): Promise<Response> {
  if (ctx.request.method === 'OPTIONS') return onRequestOptions();
  if (ctx.request.method === 'GET' || ctx.request.method === 'HEAD') return onRequestGet(ctx);
  return json({ ok: false, error: 'method_not_allowed', message: 'use GET' }, 405);
}
