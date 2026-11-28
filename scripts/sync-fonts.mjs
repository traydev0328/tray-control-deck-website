#!/usr/bin/env node
/**
 * Pretendard(OFL) 를 사이트 전용 서브셋으로 만들어 public/fonts 에 넣는다.
 *
 * - 기본(mode: site): 지금 사이트가 실제로 쓰는 글자만 남긴 woff2 3개(400/700/800)를 만든다.
 *   외부 폰트 CDN 없이, 파일 3개·약 110KB 수준으로 끝난다. (fontTools 필요)
 * - 대체(mode: full): fontTools 가 없으면 Pretendard 의 dynamic-subset(unicode-range 분할)을
 *   그대로 복사한다. 파일 수는 많지만 어떤 글자든 표시된다.
 *
 * 사용:
 *   node scripts/sync-fonts.mjs           # 사이트 서브셋 시도
 *   node scripts/sync-fonts.mjs --full    # dynamic-subset 강제
 *
 * 주의: 문구를 크게 늘리거나 본체 테마 이름이 들어오면 다시 실행한다.
 *       서브셋에 없는 글자는 브라우저가 다음 폰트(시스템 고딕)로 대체한다.
 */
import { mkdir, readFile, writeFile, readdir, copyFile, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public/fonts/pretendard');
const OUT_CSS = path.join(ROOT, 'public/fonts/pretendard.css');
const WEIGHTS = [
  { weight: 400, file: 'Pretendard-Regular' },
  { weight: 700, file: 'Pretendard-Bold' },
  { weight: 800, file: 'Pretendard-ExtraBold' },
];
const forceFull = process.argv.includes('--full');

const extraCharacters = '—–·…“”‘’「」『』《》〈〉→←↑↓×÷±≈≤≥●○◆◇■□★☆♪✓✔✕、。！？：；（）【】〜～';

async function collectCorpus() {
  const characters = new Set();
  for (let code = 32; code < 127; code += 1) characters.add(String.fromCharCode(code));
  for (const char of extraCharacters) characters.add(char);

  const roots = ['src', 'scripts/fallback'];
  const extensions = ['.astro', '.ts', '.json', '.md', '.mdx'];

  async function walk(dir) {
    if (!existsSync(dir)) return;
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'generated') continue;
        await walk(full);
      } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
        const content = await readFile(full, 'utf8');
        for (const char of content) characters.add(char);
      }
    }
  }

  for (const root of roots) await walk(path.join(ROOT, root));

  // 빌드 시 생성되는 테마 이름·태그도 포함한다(있을 때만).
  const generatedThemes = path.join(ROOT, 'src/generated/themes.json');
  if (existsSync(generatedThemes)) {
    for (const char of await readFile(generatedThemes, 'utf8')) characters.add(char);
  }

  const printable = [...characters].filter((char) => char.isWellFormed?.() !== false && char.trim() !== '' || char === ' ');
  return [...new Set(printable)].sort().join('');
}

async function siteSubset(corpus) {
  const corpusFile = path.join(OUT_DIR, '.corpus.txt');
  await writeFile(corpusFile, corpus, 'utf8');

  for (const { weight, file } of WEIGHTS) {
    const source = path.join(ROOT, 'node_modules/pretendard/dist/public/static', `${file}.otf`);
    if (!existsSync(source)) throw new Error(`원본 폰트가 없습니다: ${source}`);
    const target = path.join(OUT_DIR, `${file}.site.woff2`);

    const result = spawnSync(
      'python3',
      [
        '-m',
        'fontTools.subset',
        source,
        `--text-file=${corpusFile}`,
        '--flavor=woff2',
        `--output-file=${target}`,
        '--layout-features=kern,liga,ccmp,locl,mark,mkmk',
        '--name-IDs=1,2',
        '--drop-tables+=DSIG',
      ],
      { encoding: 'utf8' },
    );

    if (result.status !== 0) {
      throw new Error(`fontTools 실패(${weight}): ${result.stderr || result.error}`);
    }
    const info = await stat(target);
    console.log(`[fonts] ${file}.site.wohl2 ${Math.round(info.size / 1024)}KB (weight ${weight})`);
  }

  await rm(corpusFile, { force: true });

  const faceCss = WEIGHTS.map(
    ({ weight, file }) => `@font-face {
  font-family: 'Pretendard';
  font-style: normal;
  font-weight: ${weight};
  font-display: swap;
  src: url(./pretendard/${file}.site.woff2) format('woff2');
}`,
  ).join('\n\n');

  const header = `/*
 * Pretendard — Copyright (c) 2021 Kil Hyung-jin, with Reserved Font Name Pretendard.
 * SIL Open Font License 1.1 (OFL-1.1) — https://github.com/orioncactus/pretendard
 * 사이트 전용 서브셋(woff2). scripts/sync-fonts.mjs 가 생성한다. 직접 수정하지 않는다.
 */
`;
  await writeFile(OUT_CSS, header + faceCss + '\n', 'utf8');
  return 'site';
}

async function dynamicSubset() {
  const srcCss = path.join(ROOT, 'node_modules/pretendard/dist/web/static/pretendard-dynamic-subset.css');
  const srcDir = path.join(ROOT, 'node_modules/pretendard/dist/web/static/woff2-dynamic-subset');
  const css = await readFile(srcCss, 'utf8');
  const names = new Map([
    [400, 'Regular'],
    [700, 'Bold'],
    [800, 'ExtraBold'],
  ]);

  const blocks = css.split('/*').map((chunk) => '/*' + chunk);
  const kept = [];
  const copied = new Set();

  for (const block of blocks) {
    const weight = Number(block.match(/font-weight:\s*(\d+)/)?.[1] ?? 0);
    const name = names.get(weight);
    if (!name) continue;
    const file = block.match(/url\(\.\/woff2-dynamic-subset\/([^)]+\.woff2)\)/)?.[1];
    if (!file) continue;
    kept.push(
      block
        .replace(/\n\s*src:[^;]+;/, `\n\tsrc: url(./pretendard/${file}) format('woff2');`)
        .replace(/\r?\n\s*url\(\.\/woff-dynamic-subset\/[^)]+\)\s*format\('woff'\)/, '')
        .replace(/\/\* \[\d+\] \*\/\r?\n?/, ''),
    );
    copied.add(file);
  }

  for (const file of copied) {
    await copyFile(path.join(srcDir, file), path.join(OUT_DIR, file));
  }

  const header = `/*
 * Pretendard — Copyright (c) 2021 Kil Hyung-jin, with Reserved Font Name Pretendard.
 * SIL Open Font License 1.1 (OFL-1.1).
 * dynamic-subset 폴백(woff2 only). Generated by scripts/sync-fonts.mjs --full
 */
`;
  await writeFile(OUT_CSS, header + kept.join('\n').trim() + '\n', 'utf8');
  return `full(${copied.size} files)`;
}

await rm(OUT_DIR, { recursive: true, force: true });
await mkdir(OUT_DIR, { recursive: true });

let mode = 'full';
if (!forceFull) {
  try {
    const corpus = await collectCorpus();
    mode = await siteSubset(corpus);
    console.log(`[fonts] 사이트 서브셋 완료 — 글자 ${[...corpus].length}개`);
  } catch (error) {
    console.log(`[fonts] 사이트 서브셋 실패 → dynamic-subset 으로 대체: ${error.message}`);
    await rm(OUT_DIR, { recursive: true, force: true });
    await mkdir(OUT_DIR, { recursive: true });
    mode = await dynamicSubset();
    console.log(`[fonts] ${mode}`);
  }
} else {
  mode = await dynamicSubset();
  console.log(`[fonts] ${mode}`);
}
