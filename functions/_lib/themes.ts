/**
 * Theme store backend — shared code for `/api/themes` (Pages Functions, free plan).
 *
 * Storage is a single free Cloudflare KV namespace (`THEMES_KV`):
 *   theme:<themeId>  →  StoredTheme (ThemeDef + meta), one key per community theme
 * Built-in themes come from the body v1.3.0 `themes/builtin/*.json` bundle that
 * `scripts/sync-runtime.mjs` copies to `functions/_lib/builtin-themes.json`.
 *
 * No paid services (R2/D1) are used. Uploads are validated against
 * `themes/schema/theme.schema.json` by hand (the schema is mirrored below so the
 * Worker stays dependency-free), then written as JSON to KV.
 */

import builtinBundle from './builtin-themes.json';

export const KV_PREFIX = 'theme:';
export const MAX_JSON_BYTES = 64 * 1024;
export const MAX_PACK_BYTES = 1024 * 1024;
export const MAX_THEMES = 200;

export type ThemeSource = 'builtin' | 'community';

export interface StoredTheme {
  theme: Record<string, unknown>;
  meta: {
    source: ThemeSource;
    createdAt: string;
    bytes: number;
    format: 'json' | 'traytheme';
  };
}

export interface KVNamespaceLike {
  get(key: string, type?: 'text'): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number; metadata?: unknown }): Promise<void>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string; limit?: number; cursor?: string }): Promise<{
    keys: { name: string; metadata?: unknown }[];
    list_complete: boolean;
    cursor?: string;
  }>;
}

export interface Env {
  THEMES_KV: KVNamespaceLike;
}

export interface Ctx {
  request: Request;
  env: Env;
  params: Record<string, string | string[]>;
  waitUntil(promise: Promise<unknown>): void;
  next(): Promise<Response>;
}

/* ────────────────────────────── schema mirror ────────────────────────────── */

export const BACKGROUNDS = [
  'none', 'aurora', 'stars', 'warp', 'particles', 'web', 'grid', 'matrix', 'rain', 'snow', 'sakura',
  'embers', 'bubbles', 'waves', 'hex', 'circuit', 'nebula', 'lightning', 'plasma', 'bokeh', 'fireflies',
  'sunset', 'glitch', 'topo',
] as const;
export const OVERLAYS = ['none', 'scanlines', 'vignette', 'noise', 'crt', 'halftone'] as const;
export const SURFACES = ['solid', 'glass', 'gradient', 'outline', 'neon', 'holo', 'metal', 'paper', 'comic'] as const;
export const SHAPES = ['rounded', 'pill', 'cut', 'sharp', 'blob'] as const;
export const ICON_STYLES = ['tint', 'glow', 'duotone', 'mono'] as const;
export const PRESSES = ['scale', 'ripple', 'burst', 'shockwave', 'glitch', 'web', 'spark', 'pixel'] as const;
export const IDLES = ['none', 'float', 'breathe', 'shimmer', 'scan', 'pulse'] as const;
export const TRANSITIONS = ['slide', 'fade', 'spring', 'flip', 'parallax', 'zoom', 'cube', 'glitch'] as const;
export const FONTS = ['system', 'rounded', 'mono', 'condensed', 'serif', 'display'] as const;

const COLOR_TOKENS = [
  'background', 'surface', 'surfaceAlt', 'text', 'textDim', 'accent', 'accent2', 'accent3',
  'success', 'warning', 'danger',
] as const;

const HEX = /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/;
const THEME_ID = /^[A-Za-z0-9._-]{1,64}$/;
const DANGEROUS_KEY = /^(__proto__|constructor|prototype)$/;

export interface Issue {
  path: string;
  message: string;
}

/* ──────────────────────────────── helpers ──────────────────────────────── */

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'x-content-type-options': 'nosniff',
      ...headers,
    },
  });
}

export function fail(status: number, error: string, message: string, issues?: Issue[]): Response {
  return json({ ok: false, error, message, ...(issues && issues.length ? { issues: issues.slice(0, 24) } : {}) }, status);
}

export function preflight(methods: string): Response {
  return new Response(null, {
    status: 204,
    headers: {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': methods,
      'access-control-allow-headers': 'content-type, if-none-match',
      'access-control-max-age': '86400',
    },
  });
}

export function siteOrigin(request: Request): string {
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

/** Cheap stable hash (FNV-1a 32 bit) used for ETags. */
export function hash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isInt = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);
const isNum = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** Removes prototype-polluting keys from a parsed theme (schema allows unknown props). */
export function scrub(value: unknown, depth = 0): unknown {
  if (depth > 12) return undefined;
  if (Array.isArray(value)) return value.slice(0, 200).map((entry) => scrub(entry, depth + 1));
  if (!isObject(value)) return value;
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (DANGEROUS_KEY.test(key)) continue;
    const clean = scrub(entry, depth + 1);
    if (clean !== undefined) out[key] = clean;
  }
  return out;
}

/* ─────────────────────────────── validation ─────────────────────────────── */

class Validator {
  issues: Issue[] = [];

  add(path: string, message: string) {
    if (this.issues.length < 40) this.issues.push({ path, message });
  }

  string(obj: Record<string, unknown>, key: string, path: string, max: number, min = 0): string | null {
    if (!(key in obj) || obj[key] === undefined) return null;
    const value = obj[key];
    if (value === null) return null;
    if (typeof value !== 'string') {
      this.add(path, 'must be a string');
      return null;
    }
    if (value.length < min) this.add(path, `must be at least ${min} character(s)`);
    if (value.length > max) {
      this.add(path, `must be at most ${max} characters`);
      return value.slice(0, max);
    }
    return value;
  }

  bool(obj: Record<string, unknown>, key: string, path: string) {
    if (!(key in obj) || obj[key] === undefined) return;
    if (typeof obj[key] !== 'boolean') this.add(path, 'must be true or false');
  }

  number(
    obj: Record<string, unknown>,
    key: string,
    path: string,
    min: number,
    max: number,
    integer = false,
  ) {
    if (!(key in obj) || obj[key] === undefined) return;
    const value = obj[key];
    if (integer ? !isInt(value) : !isNum(value)) {
      this.add(path, integer ? 'must be an integer' : 'must be a number');
      return;
    }
    if ((value as number) < min || (value as number) > max) {
      this.add(path, `must be between ${min} and ${max}`);
    }
  }

  enum(obj: Record<string, unknown>, key: string, path: string, allowed: readonly string[]) {
    if (!(key in obj) || obj[key] === undefined) return;
    if (typeof obj[key] !== 'string' || !allowed.includes(obj[key] as string)) {
      this.add(path, `must be one of: ${allowed.join(', ')}`);
    }
  }

  hex(obj: Record<string, unknown>, key: string, path: string) {
    if (!(key in obj) || obj[key] === undefined) return;
    const value = obj[key];
    if (value === null) return;
    if (typeof value !== 'string' || !HEX.test(value)) {
      this.add(path, 'must be a #RRGGBB or #RRGGBBAA colour');
    }
  }

  object(obj: Record<string, unknown>, key: string, path: string): Record<string, unknown> | null {
    if (!(key in obj) || obj[key] === undefined) return null;
    if (!isObject(obj[key])) {
      this.add(path, 'must be an object');
      return null;
    }
    return obj[key] as Record<string, unknown>;
  }
}

/**
 * Validates a ThemeDef against `themes/schema/theme.schema.json`.
 * Returns the cleaned theme (unknown properties preserved) or the issue list.
 */
export function validateTheme(input: unknown): { theme?: Record<string, unknown>; issues: Issue[] } {
  const v = new Validator();
  if (!isObject(input)) return { issues: [{ path: '', message: 'theme must be a JSON object' }] };
  const theme = scrub(input) as Record<string, unknown>;
  if (!isObject(theme)) return { issues: [{ path: '', message: 'theme must be a JSON object' }] };

  const id = v.string(theme, 'themeId', 'themeId', 64, 1);
  if (id !== null && !THEME_ID.test(id)) {
    v.add('themeId', 'use 1–64 letters, digits, dot, dash or underscore (no spaces)');
  }
  const name = v.string(theme, 'name', 'name', 60, 1);
  if (name !== null && !name.trim()) v.add('name', 'must not be blank');

  if ('formatVersion' in theme && theme.formatVersion !== undefined && theme.formatVersion !== 2) {
    v.add('formatVersion', 'only format version 2 is supported');
  }
  v.string(theme, 'author', 'author', 80);
  v.string(theme, 'description', 'description', 500);

  if ('tags' in theme && theme.tags !== undefined) {
    if (!Array.isArray(theme.tags)) v.add('tags', 'must be an array of strings');
    else {
      if (theme.tags.length > 20) v.add('tags', 'at most 20 tags');
      theme.tags.forEach((tag, index) => {
        if (typeof tag !== 'string') v.add(`tags[${index}]`, 'must be a string');
        else if (tag.length > 24) v.add(`tags[${index}]`, 'at most 24 characters');
      });
    }
  }

  const tokens = v.object(theme, 'tokens', 'tokens');
  if (tokens) {
    for (const key of COLOR_TOKENS) v.hex(tokens, key, `tokens.${key}`);
    v.number(tokens, 'radius', 'tokens.radius', 0, 48, true);
    v.number(tokens, 'spacing', 'tokens.spacing', 0, 32, true);
    v.number(tokens, 'shadow', 'tokens.shadow', 0, 5, true);
    v.number(tokens, 'fontScale', 'tokens.fontScale', 0.6, 2);
    for (const key of ['glow', 'rgb', 'outline', 'light']) v.bool(tokens, key, `tokens.${key}`);
    v.enum(tokens, 'font', 'tokens.font', FONTS);
    v.enum(tokens, 'labelCase', 'tokens.labelCase', ['none', 'upper']);
  }

  const motion = v.object(theme, 'motion', 'motion');
  if (motion) {
    v.enum(motion, 'pageTransition', 'motion.pageTransition', TRANSITIONS);
    v.number(motion, 'durationMs', 'motion.durationMs', 0, 1200, true);
    v.number(motion, 'pressScale', 'motion.pressScale', 0.8, 1);
    v.enum(motion, 'press', 'motion.press', PRESSES);
    v.enum(motion, 'idle', 'motion.idle', IDLES);
    v.bool(motion, 'stagger', 'motion.stagger');
  }

  const fx = v.object(theme, 'fx', 'fx');
  if (fx) {
    v.enum(fx, 'background', 'fx.background', BACKGROUNDS);
    v.number(fx, 'intensity', 'fx.intensity', 0, 1);
    v.number(fx, 'speed', 'fx.speed', 0, 4);
    v.enum(fx, 'overlay', 'fx.overlay', OVERLAYS);
    v.number(fx, 'assetDim', 'fx.assetDim', 0, 0.95);
    v.bool(fx, 'interactive', 'fx.interactive');
    if ('assetHash' in fx && fx.assetHash !== undefined && fx.assetHash !== null) {
      if (typeof fx.assetHash !== 'string' || !/^[0-9a-f]{64}$/.test(fx.assetHash)) {
        v.add('fx.assetHash', 'must be a 64 character lowercase SHA-256 hex string');
      }
    }
    if ('colors' in fx && fx.colors !== undefined) {
      if (!Array.isArray(fx.colors)) v.add('fx.colors', 'must be an array');
      else {
        if (fx.colors.length > 8) v.add('fx.colors', 'at most 8 colours');
        fx.colors.forEach((colour, index) => {
          if (colour === null) return;
          if (typeof colour !== 'string' || !HEX.test(colour)) {
            v.add(`fx.colors[${index}]`, 'must be a #RRGGBB or #RRGGBBAA colour');
          }
        });
      }
    }
  }

  const tile = v.object(theme, 'tile', 'tile');
  if (tile) {
    v.enum(tile, 'surface', 'tile.surface', SURFACES);
    v.enum(tile, 'shape', 'tile.shape', SHAPES);
    v.enum(tile, 'iconStyle', 'tile.iconStyle', ICON_STYLES);
    v.number(tile, 'border', 'tile.border', 0, 6);
    v.number(tile, 'blur', 'tile.blur', 0, 40, true);
  }

  if (v.issues.length) return { issues: v.issues };
  if (id === null || name === null) return { issues: [{ path: '', message: 'themeId and name are required' }] };
  return { theme, issues: [] };
}

/* ─────────────────────────────── .traytheme ─────────────────────────────── */

const ZIP_LOCAL = 0x04034b50;
const ZIP_CENTRAL = 0x02014b50;
const ZIP_EOCD = 0x06054b50;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Writes a valid ZIP archive with stored (uncompressed) entries — readable by .NET ZipArchive. */
export function zipStore(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (11 << 5) | 28;

  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    const size = file.data.length;

    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, ZIP_LOCAL, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 names
    lv.setUint16(8, 0, true); // stored
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, name.length, true);
    lv.setUint16(28, 0, true);
    local.set(name, 30);

    const entry = new Uint8Array(46 + name.length);
    const cv = new DataView(entry.buffer);
    cv.setUint32(0, ZIP_CENTRAL, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, name.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    entry.set(name, 46);

    chunks.push(local, file.data);
    central.push(entry);
    offset += local.length + size;
  }

  const centralSize = central.reduce((total, entry) => total + entry.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, ZIP_EOCD, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const all = [...chunks, ...central, eocd];
  const total = all.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let cursor = 0;
  for (const part of all) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  // TS 5.9 의 Uint8Array<ArrayBufferLike> 와 BlobPart 타입 불일치를 피하려고 뷰를 그대로 넘긴다.
  const stream = new Blob([data as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

interface ZipEntry {
  name: string;
  offset: number;
  method: number;
  compressedSize: number;
  size: number;
}

/** Reads a ZIP archive's central directory. Rejects traversal, absolute paths and symlinks. */
export function readZipEntries(bytes: Uint8Array): ZipEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i -= 1) {
    if (view.getUint32(i, true) === ZIP_EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('not a ZIP archive (no end-of-central-directory record)');

  const count = view.getUint16(eocd + 10, true);
  const start = view.getUint32(eocd + 16, true);
  if (count > 128) throw new Error('archive has too many entries');
  const entries: ZipEntry[] = [];
  let cursor = start;

  for (let i = 0; i < count; i += 1) {
    if (cursor + 46 > bytes.length || view.getUint32(cursor, true) !== ZIP_CENTRAL) {
      throw new Error('damaged ZIP central directory');
    }
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const size = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const externalAttrs = view.getUint32(cursor + 38, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));

    if (name.includes('\u0000') || name.includes('\\')) throw new Error('invalid entry name');
    const parts = name.split('/');
    if (name.startsWith('/') || parts.includes('..') || /^[A-Za-z]:/.test(name)) {
      throw new Error('path traversal is not allowed');
    }
    if ((externalAttrs & 0xf000) === 0xa000) throw new Error('symbolic links are not allowed');
    if ((externalAttrs & 0xf000) !== 0 && (externalAttrs & 0xf000) !== 0x8000) {
      throw new Error('only regular files are allowed');
    }
    if (size > 256 * 1024) throw new Error(`entry too large: ${name}`);
    if (!name.endsWith('/')) entries.push({ name, offset: localOffset, method, compressedSize, size });

    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

/** Extracts every regular file of a 1 MiB-or-smaller .traytheme archive. */
export async function unzip(bytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries = readZipEntries(bytes);
  const files = new Map<string, Uint8Array>();

  for (const entry of entries) {
    if (view.getUint32(entry.offset, true) !== ZIP_LOCAL) throw new Error('damaged ZIP local header');
    const nameLength = view.getUint16(entry.offset + 26, true);
    const extraLength = view.getUint16(entry.offset + 28, true);
    const start = entry.offset + 30 + nameLength + extraLength;
    const raw = bytes.subarray(start, start + entry.compressedSize);
    if (raw.length !== entry.compressedSize) throw new Error('truncated ZIP entry');
    if (entry.method === 0) files.set(entry.name, raw.slice());
    else if (entry.method === 8) files.set(entry.name, await inflateRaw(raw));
    else throw new Error(`unsupported compression method ${entry.method} (use store or deflate)`);
  }
  return files;
}

/** Builds the `.traytheme` pack a Windows client (TrayDeck.Studio) imports. */
export function buildTraytheme(theme: Record<string, unknown>, createdAt: string, source: ThemeSource): Uint8Array {
  const themeId = String(theme.themeId);
  const name = String(theme.name ?? themeId);
  const pack = {
    format: 'traytheme',
    formatVersion: 1,
    themeId,
    name,
    author: typeof theme.author === 'string' ? theme.author : null,
    license: 'CC-BY-4.0',
    createdAt,
    source,
    generator: 'tray-control-deck-theme-store',
  };
  const readme = [
    `# ${name}`,
    '',
    `themeId: ${themeId}`,
    `author: ${pack.author ?? '—'}`,
    `source: ${source}`,
    `createdAt: ${createdAt}`,
    '',
    'TRAY Control Deck theme pack (.traytheme).',
    'Import it in TrayDeck.Studio → Themes → Import, or unzip it and copy',
    `themes/${themeId}.json into the app's themes folder.`,
    '',
    'Theme format v2 — https://tray-control-deck.pages.dev/docs',
  ].join('\n');

  return zipStore([
    { name: 'pack.json', data: encoder.encode(JSON.stringify(pack, null, 2) + '\n') },
    { name: `themes/${themeId}.json`, data: encoder.encode(JSON.stringify(theme, null, 2) + '\n') },
    { name: 'README.md', data: encoder.encode(readme) },
  ]);
}

/** Finds the single ThemeDef inside a .traytheme archive. */
export function themeFromPack(files: Map<string, Uint8Array>): unknown {
  const candidates = [...files.keys()].filter((name) => /^themes\/[^/]+\.json$/.test(name));
  if (!candidates.length) throw new Error('the pack has no themes/<id>.json');
  if (candidates.length > 1) throw new Error('upload one theme per pack (themes/ holds more than one file)');
  return JSON.parse(decoder.decode(files.get(candidates[0]) as Uint8Array));
}

/* ──────────────────────────────── summary ──────────────────────────────── */

type Dict = Record<string, unknown>;

const pickObject = (value: unknown): Dict | undefined => (isObject(value) ? value : undefined);

function compact(value: Dict | undefined): Dict | undefined {
  if (!value) return undefined;
  const out: Dict = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry === undefined || entry === null) continue;
    if (Array.isArray(entry) && entry.length === 0) continue;
    out[key] = entry;
  }
  return Object.keys(out).length ? out : undefined;
}

export interface ThemeSummary {
  themeId: string;
  name: string;
  author: string | null;
  description: string | null;
  tags: string[];
  effect: string;
  tokens: Dict;
  fx: Dict;
  motion?: Dict;
  tile?: Dict;
  source: ThemeSource;
  createdAt: string;
  downloadUrl: string;
  jsonUrl: string;
  bytes: number;
}

export function summarize(
  theme: Dict,
  source: ThemeSource,
  createdAt: string,
  origin: string,
  bytes = 0,
): ThemeSummary {
  const id = String(theme.themeId);
  const fx = pickObject(theme.fx) ?? {};
  return {
    themeId: id,
    name: String(theme.name ?? id),
    author: typeof theme.author === 'string' ? theme.author : null,
    description: typeof theme.description === 'string' ? theme.description : null,
    tags: Array.isArray(theme.tags) ? theme.tags.filter((tag): tag is string => typeof tag === 'string') : [],
    effect: typeof fx.background === 'string' ? fx.background : 'none',
    tokens: pickObject(theme.tokens) ?? {},
    fx: compact(fx) ?? {},
    motion: compact(pickObject(theme.motion)),
    tile: compact(pickObject(theme.tile)),
    source,
    createdAt,
    downloadUrl: `${origin}/api/themes/${encodeURIComponent(id)}/download`,
    jsonUrl: `${origin}/api/themes/${encodeURIComponent(id)}/download?format=json`,
    bytes,
  };
}

/* ─────────────────────────────── KV access ─────────────────────────────── */

export const builtinThemes = (): { themes: Dict[]; generatedAt: string } => {
  const bundle = builtinBundle as { generatedAt?: string; themes?: Dict[] };
  return { themes: Array.isArray(bundle.themes) ? bundle.themes : [], generatedAt: bundle.generatedAt ?? '' };
};

export function builtinSummaries(origin: string): ThemeSummary[] {
  const { themes, generatedAt } = builtinThemes();
  return themes.map((theme) => summarize(theme, 'builtin', generatedAt, origin));
}

export async function readStored(env: Env, themeId: string): Promise<StoredTheme | null> {
  const raw = await env.THEMES_KV.get(KV_PREFIX + themeId, 'text');
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredTheme;
    if (!parsed || !isObject(parsed.theme)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function listStored(env: Env): Promise<StoredTheme[]> {
  const keys: { name: string }[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 4; page += 1) {
    const result = await env.THEMES_KV.list({ prefix: KV_PREFIX, limit: 100, cursor });
    keys.push(...result.keys);
    if (result.list_complete || !result.cursor) break;
    cursor = result.cursor;
  }
  const records = await Promise.all(
    keys.slice(0, MAX_THEMES).map(async (key) => {
      const raw = await env.THEMES_KV.get(key.name, 'text');
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw) as StoredTheme;
        return parsed && isObject(parsed.theme) ? parsed : null;
      } catch {
        return null;
      }
    }),
  );
  return records.filter((record): record is StoredTheme => record !== null);
}

export async function findTheme(
  env: Env,
  themeId: string,
  origin: string,
): Promise<{ theme: Dict; source: ThemeSource; createdAt: string; stored: StoredTheme | null } | null> {
  const builtin = builtinThemes().themes.find((theme) => theme.themeId === themeId);
  if (builtin) {
    return { theme: builtin, source: 'builtin', createdAt: builtinThemes().generatedAt, stored: null };
  }
  const stored = await readStored(env, themeId);
  if (!stored) return null;
  return { theme: stored.theme, source: 'community', createdAt: stored.meta.createdAt, stored };
}
