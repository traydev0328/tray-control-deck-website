/**
 * /api/presets — 커뮤니티 덱 프리셋 스토어 카탈로그 (Cloudflare Pages Functions, 무료 플랜).
 *
 *   GET  → 내장 프리셋(게임·OBS·코딩·생산성) + 커뮤니티 프리셋(KV)
 *          ?category=game|obs|coding|productivity  ?source=builtin|community
 *   POST → 프리셋 하나 업로드 (JSON 본문 또는 multipart/form-data 의 file)
 *
 * v1.6.1 앱의 프리셋 스토어가 이 목록을 읽어 1클릭 임포트합니다.
 * 저장은 테마 스토어와 같은 무료 KV(`THEMES_KV`, 접두사 `preset:`)만 씁니다.
 */

import { fail, hash, json, preflight, siteOrigin, type Ctx, type Issue } from '../../_lib/themes';
import {
  CATEGORIES,
  KV_PREFIX,
  MAX_JSON_BYTES,
  MAX_PRESETS,
  builtinSummaries,
  findPreset,
  listStored,
  summarize,
  validatePreset,
  type PresetCategory,
  type PresetSummary,
} from '../../_lib/presets';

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
  const wantedSource = url.searchParams.get('source');
  const wantedCategory = url.searchParams.get('category');
  const source = wantedSource === 'builtin' || wantedSource === 'community' ? wantedSource : null;
  const category = CATEGORIES.includes(wantedCategory as PresetCategory) ? (wantedCategory as PresetCategory) : null;

  const stored = await listStored(env);
  const builtin = builtinSummaries(origin);
  const community: PresetSummary[] = stored
    .map((record) => summarize(record.preset, 'community', record.meta.createdAt, origin, record.meta.bytes))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : a.presetId.localeCompare(b.presetId)));

  const all = [...builtin, ...community].filter(
    (preset) => (!source || preset.source === source) && (!category || preset.category === category),
  );

  const categories = CATEGORIES.map((id) => ({
    id,
    count: [...builtin, ...community].filter((preset) => preset.category === id).length,
  }));

  const body = JSON.stringify({
    ok: true,
    format: 'traypreset',
    formatVersion: 1,
    counts: {
      builtin: builtin.length,
      community: community.length,
      total: builtin.length + community.length,
      shown: all.length,
    },
    categories,
    presets: all,
  });

  const etag = `W/"presets-${hash(body)}"`;
  const headers = {
    etag,
    'cache-control': 'public, max-age=15, s-maxage=15, stale-while-revalidate=60',
    'access-control-allow-origin': '*',
    'x-preset-count': String(all.length),
    'x-content-type-options': 'nosniff',
  };

  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(request.method === 'HEAD' ? null : body, {
    status: 200,
    headers: { ...headers, 'content-type': 'application/json; charset=utf-8' },
  });
}

async function readUpload(request: Request): Promise<{ ok: true; raw: Uint8Array } | { ok: false; response: Response }> {
  const type = (request.headers.get('content-type') ?? '').toLowerCase();

  if (type.includes('multipart/form-data')) {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return { ok: false, response: fail(400, 'invalid_body', 'could not read the multipart upload') };
    }
    const candidate = form.get('file') ?? form.get('preset');
    const entry =
      candidate && typeof candidate === 'object' && 'arrayBuffer' in candidate
        ? (candidate as File)
        : [...form.values()].find((value) => value && typeof value === 'object' && 'arrayBuffer' in value);
    if (!entry) return { ok: false, response: fail(400, 'missing_file', 'attach a preset .json file') };
    const file = entry as File;
    if (file.size > MAX_JSON_BYTES) {
      return { ok: false, response: fail(413, 'file_too_large', 'presets must be 128 KiB or smaller') };
    }
    const raw = new Uint8Array(await file.arrayBuffer());
    if (!raw.length) return { ok: false, response: fail(400, 'empty_file', 'the uploaded file is empty') };
    return { ok: true, raw };
  }

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_JSON_BYTES + 4096) {
    return { ok: false, response: fail(413, 'file_too_large', 'presets must be 128 KiB or smaller') };
  }
  const raw = new Uint8Array(await request.arrayBuffer());
  if (!raw.length) return { ok: false, response: fail(400, 'empty_file', 'request body is empty') };
  if (raw.length > MAX_JSON_BYTES) {
    return { ok: false, response: fail(413, 'file_too_large', 'presets must be 128 KiB or smaller') };
  }
  return { ok: true, raw };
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
  try {
    parsed = JSON.parse(decoder.decode(upload.raw));
  } catch {
    return fail(400, 'invalid_json', 'the uploaded file is not valid JSON');
  }

  const { preset, issues, warnings } = validatePreset(parsed);
  if (!preset) {
    return fail(400, 'invalid_preset', 'the preset does not match the traypreset contract', issues as Issue[]);
  }

  const existing = await findPreset(env, preset.presetId);
  if (existing) {
    return fail(409, 'id_taken', `presetId "${preset.presetId}" is already used by a ${existing.source} preset — pick another presetId`);
  }

  const stored = await listStored(env);
  if (stored.length >= MAX_PRESETS) {
    return fail(507, 'store_full', 'the community preset store is full — remove older presets first');
  }

  const createdAt = new Date().toISOString();
  const payload = JSON.stringify({ ...preset, createdAt });
  const bytes = new TextEncoder().encode(payload).length;

  await env.THEMES_KV.put(
    KV_PREFIX + preset.presetId,
    JSON.stringify({ preset: { ...preset, createdAt }, meta: { source: 'community', createdAt, bytes } }),
    { metadata: { category: preset.category, name: preset.name.ko } },
  );

  return json(
    {
      ok: true,
      preset: summarize({ ...preset, createdAt }, 'community', createdAt, origin, bytes),
      warnings,
    },
    201,
    { location: `/api/presets/${encodeURIComponent(preset.presetId)}` },
  );
}

export async function onRequestOptions(): Promise<Response> {
  return preflight('GET, HEAD, POST, OPTIONS');
}

export async function onRequest(ctx: Ctx): Promise<Response> {
  if (ctx.request.method === 'OPTIONS') return onRequestOptions();
  if (ctx.request.method === 'GET' || ctx.request.method === 'HEAD') return onRequestGet(ctx);
  if (ctx.request.method === 'POST') return onRequestPost(ctx);
  return fail(405, 'method_not_allowed', 'use GET or POST');
}
