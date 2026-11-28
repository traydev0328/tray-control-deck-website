#!/usr/bin/env node
/**
 * TRAY Control Deck 본체 → 사이트 런타임 동기화
 *
 * 본체(v1.1.0)에서 가져오는 것
 *   android/app/src/main/assets/ui/icons.js  → src/generated/icons.js (사이트 아이콘과 병합)
 *   protocol/fixtures/default-profile.json   → src/generated/themes.json (4종 내장 테마)
 *   evidence/studio-preview, ui-preview       → public/evidence (이미 변환된 WebP 확인)
 *
 * 본체가 없어도 빌드는 절대 실패하지 않는다.
 *  - 아이콘: scripts/fallback/icons.js
 *  - 테마: scripts/fallback/themes.json (예시 프리셋, 화면에 그렇게 표시)
 *  - 스크린샷: 이미 public/evidence 에 커밋된 WebP 사용
 *
 * 본체 경로 우선순위
 *   1) TRAY_CONTROL_DECK_DIR 환경변수
 *   2) 이 저장소의 ../source/TRAY-CONTROL-DECK (이 작업 공간의 구조)
 *   3) 이 저장소의 형제 폴더 ../tray-control-deck
 *   4) 부모 폴더 .. (본체 저장소 안 website/ 로 체크아웃한 경우)
 *
 * 사용: node scripts/sync-runtime.mjs [--quiet]
 */
import { access, copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { constants as FS } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src', 'generated');
const FALLBACK = path.join(ROOT, 'scripts', 'fallback');
const quiet = process.argv.includes('--quiet');

function log(...args) {
  if (!quiet) console.log('[sync-runtime]', ...args);
}

async function exists(target) {
  try {
    await access(target, FS.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function findBodyDir() {
  const candidates = [];
  if (process.env.TRAY_CONTROL_DECK_DIR) {
    candidates.push(path.resolve(process.env.TRAY_CONTROL_DECK_DIR));
  }
  candidates.push(path.resolve(ROOT, '..', 'source', 'TRAY-CONTROL-DECK'));
  candidates.push(path.resolve(ROOT, '..', 'tray-control-deck'));
  candidates.push(path.resolve(ROOT, '..'));

  const markers = [
    path.join('android', 'app', 'src', 'main', 'assets', 'ui', 'icons.js'),
    path.join('protocol', 'fixtures', 'default-profile.json'),
    path.join('evidence', 'studio-preview'),
  ];

  for (const dir of candidates) {
    for (const marker of markers) {
      if (await exists(path.join(dir, marker))) return dir;
    }
  }
  return null;
}

async function writeEffectsModule(mode) {
  if (mode === 'fallback') {
    await writeFile(
      path.join(OUT, 'effects.js'),
      `// 생성 파일 — scripts/sync-runtime.mjs (mode: fallback)
// 본체 themefx.js 가 없어 사이트 폴백 엔진을 사용한다.
export { createEffect, createAurora, prefersReducedMotion } from './fallback-effects.js';
`,
      'utf8',
    );
    return;
  }

  await writeFile(
    path.join(OUT, 'effects.js'),
    `// 생성 파일 — scripts/sync-runtime.mjs (mode: runtime)
// 본체 themefx.js 를 우선 사용하고, API 모양이 맞지 않으면 폴백 엔진으로 되돌린다.
import * as fallback from './fallback-effects.js';
import * as raw from './themefx.js';

export const engineMode = 'runtime';

const candidates = [raw, raw.default, raw.ThemeFX].filter(Boolean);

function pick(names) {
  for (const name of names) {
    for (const candidate of candidates) {
      const fn = candidate && candidate[name];
      if (typeof fn === 'function') return fn.bind(candidate);
    }
  }
  return null;
}

const rawAurora = pick(['createAurora', 'aurora']);
const rawEffect = pick(['createEffect', 'renderEffect', 'render']);

export const prefersReducedMotion = fallback.prefersReducedMotion;

export function createAurora(canvas, optionBag = {}) {
  if (rawAurora) {
    try {
      const instance = rawAurora(canvas, optionBag);
      if (instance) return instance;
    } catch (error) {
      console.warn('[tray-control-deck] themefx.createAurora failed, using fallback', error);
    }
  }
  return fallback.createAurora(canvas, optionBag);
}

export function createEffect(canvas, preset = {}, optionBag = {}) {
  if (rawEffect) {
    try {
      const instance = rawEffect(canvas, preset, optionBag);
      if (instance) return instance;
    } catch (error) {
      console.warn('[tray-control-deck] themefx.createEffect failed, using fallback', error);
    }
  }
  return fallback.createEffect(canvas, preset, optionBag);
}
`,
    'utf8',
  );
}

function toThemeCard(theme, index) {
  const tokens = theme.tokens ?? {};
  const colors = [tokens.background, tokens.surface, tokens.accent].filter(
    (value) => typeof value === 'string',
  );
  return {
    id: typeof theme.themeId === 'string' ? theme.themeId : `theme-${index}`,
    name: typeof theme.name === 'string' ? theme.name : `Theme ${index + 1}`,
    light: Boolean(tokens.light),
    radius: typeof tokens.radius === 'number' ? tokens.radius : 18,
    transition: theme.motion?.pageTransition ?? 'slide',
    durationMs: theme.motion?.durationMs ?? 220,
    preview: {
      bg: tokens.background ?? '#0B1020',
      surface: tokens.surface ?? '#141B2E',
      surfaceAlt: tokens.surfaceAlt ?? '#1D2740',
      text: tokens.text ?? '#F2F5FA',
      dim: tokens.textDim ?? '#98A3B8',
      accent: tokens.accent ?? '#4F7EFF',
    },
    colors: colors.length ? colors : ['#0B1020', '#141B2E', '#4F7EFF'],
  };
}

async function syncThemes(bodyDir) {
  const fallback = JSON.parse(await readFile(path.join(FALLBACK, 'themes.json'), 'utf8'));
  if (!bodyDir) return { payload: fallback, count: fallback.themes.length, source: 'fallback' };

  const profilePath = path.join(bodyDir, 'protocol', 'fixtures', 'default-profile.json');
  if (!(await exists(profilePath))) {
    return { payload: fallback, count: fallback.themes.length, source: 'fallback' };
  }

  try {
    const profile = JSON.parse(await readFile(profilePath, 'utf8'));
    const themes = Array.isArray(profile.themes) ? profile.themes.map(toThemeCard) : [];
    if (themes.length === 0) {
      return { payload: fallback, count: fallback.themes.length, source: 'fallback' };
    }
    return {
      payload: {
        source: 'builtin',
        note: '본체 protocol/fixtures/default-profile.json 의 기본 테마에서 생성',
        themes,
      },
      count: themes.length,
      source: 'builtin',
    };
  } catch (error) {
    log('기본 프로필 테마를 읽지 못해 폴백 프리셋을 사용합니다:', error.message);
    return { payload: fallback, count: fallback.themes.length, source: 'fallback' };
  }
}

/** 본체 icons.js 는 `const P = { name: '<path/>', ... }` 형태다. export 가 없으므로 리터럴을 읽는다. */
function extractIconObject(sourceText) {
  // 본체는 `const P = {`, 폴백은 `export const icons = {` 형태다.
  const match = /(?:export\s+)?const\s+(?:P|icons)\s*=/.exec(sourceText);
  if (!match) throw new Error('아이콘 객체 선언을 찾지 못했습니다');
  const brace = sourceText.indexOf('{', match.index + match[0].length - 1);
  if (brace < 0) throw new Error('아이콘 객체 시작을 찾지 못했습니다');

  let depth = 0;
  let inString = null;
  let end = -1;
  for (let index = brace; index < sourceText.length; index += 1) {
    const char = sourceText[index];
    const previous = sourceText[index - 1];
    if (inString) {
      if (char === inString && previous !== '\\') inString = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') {
      inString = char;
      continue;
    }
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        end = index;
        break;
      }
    }
  }
  if (end < 0) throw new Error('아이콘 객체 끝을 찾지 못했습니다');
  const literal = sourceText.slice(brace, end + 1);
  // 리터럴은 문자열 값만 담고 있다. 빌드 스크립트에서만 평가한다.
  return Function(`"use strict"; return (${literal});`)();
}

async function syncIcons(bodyDir) {
  const fallbackText = await readFile(path.join(FALLBACK, 'icons.js'), 'utf8');

  const writeMerged = async (bodyBag, source, count) => {
    const entries = Object.entries(bodyBag).filter(
      ([key, value]) => typeof key === 'string' && typeof value === 'string',
    );
    const objectLiteral = entries
      .map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},`)
      .join('\n');
    await writeFile(
      path.join(OUT, 'icons.js'),
      `// 생성 파일 — 사이트 아이콘 + 본체 아이콘(${count}개, ${source}) 병합
export const icons = {
${objectLiteral}
};
`,
      'utf8',
    );
  };

  // 사이트 아이콘(내비게이션·UI)을 기준으로 깔고, 본체 아이콘으로 덮어쓴다.
  const fallbackObject = extractIconObject(fallbackText);
  let merged = { ...fallbackObject };
  let source = 'fallback';
  let count = 0;

  if (bodyDir) {
    const iconsPath = path.join(bodyDir, 'android', 'app', 'src', 'main', 'assets', 'ui', 'icons.js');
    if (await exists(iconsPath)) {
      try {
        const bodyIcons = extractIconObject(await readFile(iconsPath, 'utf8'));
        merged = { ...merged, ...bodyIcons };
        source = 'android/app/src/main/assets/ui/icons.js';
        count = Object.keys(bodyIcons).length;
      } catch (error) {
        log('본체 icons.js 추출 실패 — 폴백 아이콘을 사용합니다:', error.message);
      }
    }
  }

  if (!count) {
    await writeFile(path.join(OUT, 'icons.js'), fallbackText, 'utf8');
    return { source: 'fallback', count: Object.keys(fallbackObject).length };
  }

  await writeMerged(merged, source, count);
  return { source, count };
}

async function main() {
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  // 폴백 엔진은 어느 모드에서도 항상 함께 복사한다(런타임 폴백용).
  await copyFile(path.join(FALLBACK, 'effects.js'), path.join(OUT, 'fallback-effects.js'));

  const bodyDir = await findBodyDir();
  const themefxSrc = bodyDir ? path.join(bodyDir, 'themes', 'runtime', 'themefx.js') : '';
  const hasThemefx = themefxSrc ? await exists(themefxSrc) : false;

  if (hasThemefx) {
    await copyFile(themefxSrc, path.join(OUT, 'themefx.js'));
  }

  const mode = hasThemefx ? 'runtime' : 'fallback';
  await writeEffectsModule(mode);

  const themes = await syncThemes(bodyDir);
  await writeFile(path.join(OUT, 'themes.json'), JSON.stringify(themes.payload, null, 2) + '\n', 'utf8');

  const icons = await syncIcons(bodyDir);

  const evidenceDir = path.join(ROOT, 'public', 'evidence');
  const evidenceFiles = await (async () => {
    try {
      return (await import('node:fs/promises')).readdir(evidenceDir);
    } catch {
      return [];
    }
  })();

  const manifest = {
    mode,
    bodyDir,
    generatedAt: new Date().toISOString(),
    sources: {
      icons: icons.source,
      themes: themes.source,
      evidence: bodyDir ? 'evidence/ (WebP, scripts/optimize-evidence.py)' : 'public/evidence (미리 생성됨)',
    },
    themeCount: themes.count,
    iconCount: icons.count,
    evidenceImages: evidenceFiles.filter((file) => file.endsWith('.webp')).length,
  };
  await writeFile(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  log(`mode=${mode}`, bodyDir ? `body=${bodyDir}` : 'body=없음(폴백)');
  log(`themes=${themes.count} (${themes.source}), icons=${icons.count} (${icons.source})`);
}

main().catch((error) => {
  // 동기화 실패가 빌드를 막지 않도록, 폴백 파일을 최소한 확보하고 경고만 남긴다.
  console.error('[sync-runtime] 예기치 못한 오류 — 폴백으로 계속합니다:', error);
  process.exitCode = 0;
});
