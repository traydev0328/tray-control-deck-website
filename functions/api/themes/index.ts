/**
 * /api/themes — theme store collection endpoint (Cloudflare Pages Functions, free plan).
 *
 *   GET  → lightweight catalogue: built-in themes (body v1.3.0) + community themes (KV)
 *   POST → upload one theme: `.traytheme` (ZIP) or ThemeDef `.json`
 *
 * Only the free THEMES_KV namespace is used. See functions/_lib/themes.ts.
 */

import {
  MAX_JSON_BYTES,
  MAX_PACK_BYTES,
  MAX_THEMES,
  builtinSummaries,
  fail,
  findTheme,
  hash,
  json,
  listStored,
  preflight,
  readStored,
  siteOrigin,
  summarize,
  themeFromPack,
  unzip,
  validateTheme,
  type Ctx,
  type ThemeSource,
  type ThemeSummary,
} from '../../_lib/themes';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Best-effort per-isolate upload throttle (KV stays the source of truth). */
const uploads = new Map<string, number[]>();
const RATE_LIMIT = 12;
const RATE_WINDOW_MS = 60 * 60 * 1000;

function throttled(key: string): boolean {
  const now = Date.now();
  const recent = (uploads.get(key) ?? []).filter((time) => now - time < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    uploads.set(key, recent);
    return true;
  }
  recent.push(now);
  uploads.set(key, recent);
  if (uploads.size > 5000) uploads.clear();
  return false;
}

export async function onRequestGet(ctx: Ctx): Promise<Response> {
  const { request, env } = ctx;
  const origin = siteOrigin(request);
  const url = new URL(request.url);
  const wanted = url.searchParams.get('source');
  const filter: ThemeSource | null = wanted === 'builtin' || wanted === 'community' ? wanted : null;

  const [stored] = await Promise.all([listStored(env)]);
  const builtin = builtinSummaries(origin);
  const community: ThemeSummary[] = stored
    .map((record) =>
      summarize(record.theme, 'community', record.meta.createdAt, origin, record.meta.bytes),
    )
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : a.name.localeCompare(b.name)));

  const all = [...builtin, ...community].filter((theme) => !filter || theme.source === filter);
  const body = JSON.stringify({
    ok: true,
    counts: {
      builtin: builtin.length,
      community: community.length,
      total: builtin.length + community.length,
    },
    themes: all,
  });

  const etag = `W/"themes-${hash(body)}"`;
  const headers = {
    etag,
    'cache-control': 'public, max-age=15, s-maxage=15, stale-while-revalidate=60',
    'access-control-allow-origin': '*',
    'x-theme-count': String(all.length),
  };

  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(request.method === 'HEAD' ? null : body, {
    status: 200,
    headers: { ...headers, 'content-type': 'application/json; charset=utf-8' },
  });
}

async function readUpload(request: Request): Promise<
  | { ok: true; raw: Uint8Array; format: 'json' | 'traytheme'; filename: string }
  | { ok: false; response: Response }
> {
  const type = (request.headers.get('content-type') ?? '').toLowerCase();

  if (type.includes('multipart/form-data')) {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return { ok: false, response: fail(400, 'invalid_body', 'could not read the multipart upload') };
    }
    const candidate = form.get('file') ?? form.get('theme') ?? form.get('pack');
    const entry =
      candidate && typeof candidate === 'object' && 'arrayBuffer' in candidate
        ? (candidate as File)
        : [...form.values()].find((value) => value && typeof value === 'object' && 'arrayBuffer' in value);
    if (!entry) {
      return { ok: false, response: fail(400, 'missing_file', 'attach a .traytheme or .json theme file') };
    }
    const file = entry as File;
    if (file.size > MAX_PACK_BYTES) {
      return { ok: false, response: fail(413, 'file_too_large', 'theme files must be 1 MiB or smaller') };
    }
    const raw = new Uint8Array(await file.arrayBuffer());
    if (!raw.length) return { ok: false, response: fail(400, 'empty_file', 'the uploaded file is empty') };
    return { ok: true, raw, format: looksLikeZip(raw) ? 'traytheme' : 'json', filename: file.name || '' };
  }

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_PACK_BYTES + 4096) {
    return { ok: false, response: fail(413, 'file_too_large', 'theme files must be 1 MiB or smaller') };
  }
  const buffer = await request.arrayBuffer();
  const raw = new Uint8Array(buffer);
  if (!raw.length) return { ok: false, response: fail(400, 'empty_file', 'request body is empty') };
  if (raw.length > MAX_PACK_BYTES) {
    return { ok: false, response: fail(413, 'file_too_large', 'theme files must be 1 MiB or smaller') };
  }
  return { ok: true, raw, format: looksLikeZip(raw) ? 'traytheme' : 'json', filename: '' };
}

function looksLikeZip(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03;
}

export async function onRequestPost(ctx: Ctx): Promise<Response> {
  const { request, env } = ctx;
  const origin = siteOrigin(request);
  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
  if (throttled(ip)) {
    return fail(429, 'rate_limited', 'too many uploads from this address — try again later');
  }

  const upload = await readUpload(request);
  if (!upload.ok) return upload.response;

  let parsed: unknown;
  if (upload.format === 'traytheme') {
    try {
      parsed = themeFromPack(await unzip(upload.raw));
    } catch (error) {
      return fail(400, 'invalid_pack', `could not read the .traytheme pack: ${(error as Error).message}`);
    }
  } else {
    if (upload.raw.length > MAX_JSON_BYTES) {
      return fail(413, 'file_too_large', 'theme JSON must be 64 KiB or smaller');
    }
    try {
      parsed = JSON.parse(decoder.decode(upload.raw));
    } catch {
      return fail(400, 'invalid_json', 'the uploaded file is not valid JSON');
    }
  }

  const { theme, issues } = validateTheme(parsed);
  if (!theme) {
    return fail(400, 'invalid_theme', 'the theme does not match theme.schema.json', issues);
  }

  const themeId = String(theme.themeId);
  const warnings: string[] = [];

  const existing = await findTheme(env, themeId, origin);
  if (existing) {
    return fail(409, 'id_taken', `themeId "${themeId}" is already used by a ${existing.source} theme — pick another themeId`);
  }

  const stored = await listStored(env);
  if (stored.length >= MAX_THEMES) {
    return fail(507, 'store_full', 'the community store is full — remove older themes first');
  }

  // Uploads carry no asset files, so drop dangling media references.
  if (theme.fx && typeof theme.fx === 'object') {
    const fx = theme.fx as Record<string, unknown>;
    if (fx.assetHash) {
      fx.assetHash = null;
      warnings.push('fx.assetHash was removed: theme packs uploaded here cannot include media assets');
    }
  }

  const createdAt = new Date().toISOString();
  const payload = JSON.stringify(theme);
  const bytes = encoder.encode(payload).length;

  await env.THEMES_KV.put(
    `theme:${themeId}`,
    JSON.stringify({ theme, meta: { source: 'community', createdAt, bytes, format: upload.format } }),
    { metadata: { name: String(theme.name), effect: (theme.fx as Record<string, unknown>)?.background ?? 'none' } },
  );

  const summary = summarize(theme, 'community', createdAt, origin, bytes);
  return json(
    {
      ok: true,
      theme: summary,
      format: upload.format,
      filename: upload.filename || undefined,
      warnings,
    },
    201,
    { location: `/api/themes/${encodeURIComponent(themeId)}` },
  );
}

export async function onRequestOptions(): Promise<Response> {
  return preflight('GET, HEAD, POST, OPTIONS');
}

export async function onRequest(ctx: Ctx): Promise<Response> {
  if (ctx.request.method === 'OPTIONS') return onRequestOptions();
  if (ctx.request.method === 'GET' || ctx.request.method === 'HEAD') return onRequestGet(ctx);
  if (ctx.request.method === 'POST') return onRequestPost(ctx);
  return fail(405, 'method_not_allowed', 'use GET or POST', undefined);
}
