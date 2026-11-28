/**
 * 빌드 산출물 검사 (W0 가드)
 *  1) 내부 링크가 실제로 존재하는 파일을 가리키는지
 *  2) 외부 링크가 https://github.com/... 형식인지 (지시서 8장: 다운로드 링크는 GitHub Releases 만)
 *  3) 로컬호스트·상대경로 누수, 빈 href 가 없는지
 *
 * 사용: node scripts/check-dist.mjs
 */
import { readdir, readFile, access } from 'node:fs/promises';
import { constants as FS } from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');

// 사이트 자체 도메인은 canonical·og:url 로만 등장한다(같은 사이트를 가리키는 절대 URL).
const configText = await readFile(path.resolve('astro.config.mjs'), 'utf8');
const siteUrl = configText.match(/site:\s*'([^']+)'/)?.[1] ?? '';
const siteHost = siteUrl ? new URL(siteUrl).host : '';
const ALLOWED_HOSTS = new Set(['github.com', 'schema.org', ...(siteHost ? [siteHost] : [])]);
const problems = [];
let internalChecked = 0;
let externalChecked = 0;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else if (entry.name.endsWith('.html')) files.push(full);
  }
  return files;
}

async function exists(target) {
  try {
    await access(target, FS.F_OK);
    return true;
  } catch {
    return false;
  }
}

function resolveInternal(href) {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean) return null;
  const candidate = path.join(DIST, decodeURIComponent(clean));
  return candidate;
}

const htmlFiles = await walk(DIST);

for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  const rel = path.relative(DIST, file);
  const attributes = [...html.matchAll(/(?:href|src)="([^"]*)"/g)].map((match) => match[1]);

  for (const value of attributes) {
    if (!value || value.startsWith('#')) continue;
    if (value.startsWith('data:')) continue;

    if (/^(https?:)?\/\//.test(value)) {
      externalChecked += 1;
      let host = '';
      try {
        host = new URL(value).host;
      } catch {
        problems.push(`${rel}: 잘못된 외부 링크 → ${value}`);
      }
      if (host && !ALLOWED_HOSTS.has(host)) {
        problems.push(`${rel}: 허용되지 않은 외부 도메인(${host}) → ${value}`);
      }
      if (host === 'github.com' && !/^https:\/\/github\.com\//.test(value)) {
        problems.push(`${rel}: GitHub 링크는 https 절대 URL 이어야 함 → ${value}`);
      }
      if (/localhost|127\.0\.0\.1/.test(value)) {
        problems.push(`${rel}: 로컬 주소가 남아 있음 → ${value}`);
      }
      continue;
    }

    // /api/* 는 Pages Functions 라우트다(정적 파일이 아니다). tests/api.mjs 가 실제 응답을 검증한다.
    if (/^\/api\//.test(value.split('?')[0])) continue;
    internalChecked += 1;
    const target = resolveInternal(value);
    if (!target) continue;
    const candidates = [target, path.join(target, 'index.html'), `${target}.html`];
    let found = false;
    for (const candidate of candidates) {
      if (await exists(candidate)) {
        found = true;
        break;
      }
    }
    if (!found) problems.push(`${rel}: 내부 링크 대상 없음 → ${value}`);
  }
}

// CSP 가드: `script-src 'self'` 이므로 인라인 실행 스크립트가 있으면 안 된다.
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  const rel = path.relative(DIST, file);
  for (const match of html.matchAll(/<script([^>]*)>/g)) {
    const attrs = match[1];
    const isJsonLd = /type="application\/ld\+json"/.test(attrs);
    if (isJsonLd) continue;
    if (!/\ssrc=/.test(attrs)) {
      problems.push(`${rel}: 인라인 <script> 발견(CSP script-src 'self' 로 차단됨) → ${attrs.trim() || 'attrs 없음'}`);
    }
  }
}

// 가짜 수치·후기 금지 가드(간단한 패턴)
const FORBIDDEN = [/\d+\s*만\s*다운로드/, /\d+(\.\d+)?\s*점\s*\/\s*5/, /aggregateRating/];
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  for (const pattern of FORBIDDEN) {
    if (pattern.test(html)) {
      problems.push(`${path.relative(DIST, file)}: 금지 패턴 발견 → ${pattern}`);
    }
  }
}

console.log(`검사: HTML ${htmlFiles.length}개, 내부 링크 ${internalChecked}개, 외부 링크 ${externalChecked}개`);
if (problems.length) {
  problems.forEach((problem) => console.log(`  ✗ ${problem}`));
  console.log('RESULT: FAIL');
  process.exitCode = 1;
} else {
  console.log('RESULT: PASS');
}
