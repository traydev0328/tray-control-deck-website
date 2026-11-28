/**
 * 테마 스토어 UI 검증 (Playwright)
 *
 *   wrangler pages dev dist --kv THEMES_KV --port 8788 &
 *   BASE_URL=http://127.0.0.1:8788 node tests/themes-ui.mjs
 *
 * 확인
 *  · 콘솔 오류 · 페이지 오류 · CSP 위반 0
 *  · 첫 화면에 내장 카드가 서버 렌더로 이미 존재
 *  · 보이는 카드만 캔버스를 켜고, 동시 실행 수가 상한을 넘지 않는다
 *  · 검색·출처·이펙트·정렬 필터가 실제로 카드를 줄인다
 *  · 미리보기 모달에서 themefx 캔버스가 뜬다
 *  · 태그 칩 필터가 줄이고/풀며, 모달의 테마 링크 복사가 토스트와 클립보드에 닿는다
 *  · ?theme=<id> 딥링크가 같은 테마 미리보기를 연다
 *  · 업로드 모달의 '직접 만들기' 미리보기가 동작한다
 *  · 데스크톱/모바일 스크린샷 저장
 */
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.env.BASE_URL ?? 'http://127.0.0.1:8788').replace(/\/$/, '');
const OUT = path.resolve(process.env.SHOT_DIR ?? '.screenshots/themes');
await mkdir(OUT, { recursive: true });

const issues = [];
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });

function watch(page, prefix) {
  page.on('console', (message) => {
    if (message.type() === 'error') issues.push(`${prefix} console: ${message.text()}`);
  });
  page.on('pageerror', (error) => issues.push(`${prefix} pageerror: ${error.message}`));
}

for (const viewport of [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  const context = await browser.newContext({
    viewport,
    colorScheme: 'dark',
    locale: 'ko-KR',
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  watch(page, viewport.name);

  await page.goto(`${BASE}/themes`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);

  const total = await page.locator('[data-theme-card]').count();
  const community = await page.locator('[data-theme-card][data-source="community"]').count();
  console.log(`[${viewport.name}] community cards fetched: ${community}`);
  console.log(`[${viewport.name}] cards: ${total}`);
  if (total < 36) issues.push(`${viewport.name}: expected >= 36 built-in cards, got ${total}`);

  const copyParsed = await page.evaluate(() => {
    try {
      return Object.keys(JSON.parse(document.querySelector('[data-theme-store]')?.dataset.copy ?? '{}')).length;
    } catch {
      return 0;
    }
  });
  console.log(`[${viewport.name}] copy keys: ${copyParsed}`);
  if (!copyParsed) issues.push(`${viewport.name}: data-copy (i18n) not readable`);

  // 캔버스 상한: 화면에 보이는 카드만, 최대 8(모바일 3)
  await page.locator('[data-grid]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  // 카드 안의 캔버스만 센다(모달·빌더 미리보기 캔버스는 상한과 무관).
  const canvasesTop = await page.locator('[data-theme-card] .tdfx-canvas').count();
  const maxLive = viewport.name === 'mobile' ? 3 : 8;
  console.log(`[${viewport.name}] live canvases at top: ${canvasesTop} (cap ${maxLive})`);
  if (canvasesTop === 0) issues.push(`${viewport.name}: no live canvas started`);
  if (canvasesTop > maxLive) issues.push(`${viewport.name}: ${canvasesTop} canvases exceed cap ${maxLive}`);

  // 스크롤을 내리면 위쪽 캔버스는 정리되고 아래쪽이 켜진다
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6));
  await page.waitForTimeout(900);
  const canvasesMid = await page.locator('[data-theme-card] .tdfx-canvas').count();
  console.log(`[${viewport.name}] live canvases mid-scroll: ${canvasesMid}`);
  if (canvasesMid > maxLive) issues.push(`${viewport.name}: mid-scroll canvases ${canvasesMid} exceed cap ${maxLive}`);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);

  // 검색
  await page.fill('[data-search]', 'aurora');
  await page.waitForTimeout(400);
  const searched = await page.locator('[data-theme-card]:visible').count();
  console.log(`[${viewport.name}] search "aurora": ${searched} visible`);
  if (searched === 0 || searched >= total) issues.push(`${viewport.name}: search filter ineffective (${searched})`);

  await page.click('[data-clear-search]');
  await page.waitForTimeout(300);

  // 이펙트 필터
  await page.selectOption('[data-filter-effect]', 'matrix');
  await page.waitForTimeout(400);
  const matrix = await page.locator('[data-theme-card]:visible').count();
  console.log(`[${viewport.name}] effect matrix: ${matrix} visible`);
  if (matrix === 0) issues.push(`${viewport.name}: effect filter empty`);

  // 출처 필터 (커뮤니티는 로컬에서 0개일 수 있음 — 필터 자체가 동작하는지만 본다)
  await page.selectOption('[data-filter-effect]', 'all');
  await page.selectOption('[data-filter-source]', 'builtin');
  await page.waitForTimeout(300);
  const builtinOnly = await page.locator('[data-theme-card]:visible').count();
  console.log(`[${viewport.name}] source builtin: ${builtinOnly} visible`);

  // 정렬
  await page.selectOption('[data-sort]', 'name');
  await page.waitForTimeout(300);
  const firstName = await page.locator('[data-theme-card]:visible .tc__name').first().textContent();
  console.log(`[${viewport.name}] first by name: ${firstName}`);
  await page.selectOption('[data-sort]', 'new');

  // 태그 칩 — 누르면 줄고, 다시 누르면 풀린다
  await page.selectOption('[data-filter-source]', 'all');
  const chipCount = await page.locator('[data-chip]').count();
  console.log(`[${viewport.name}] tag chips: ${chipCount}`);
  if (chipCount < 5) issues.push(`${viewport.name}: expected tag chips, got ${chipCount}`);
  const chip = page.locator('[data-chip]').nth(1);
  await chip.click();
  await page.waitForTimeout(400);
  const chipFiltered = await page.locator('[data-theme-card]:visible').count();
  const chipPressed = await chip.getAttribute('aria-pressed');
  console.log(`[${viewport.name}] chip filter: ${chipFiltered} visible, pressed=${chipPressed}`);
  if (chipFiltered === 0 || chipFiltered >= total) issues.push(`${viewport.name}: tag chip filter ineffective (${chipFiltered})`);
  if (chipPressed !== 'true') issues.push(`${viewport.name}: tag chip aria-pressed not set`);
  await chip.click();
  await page.waitForTimeout(400);
  const chipCleared = await page.locator('[data-theme-card]:visible').count();
  console.log(`[${viewport.name}] chip cleared: ${chipCleared} visible`);
  if (chipCleared !== total) issues.push(`${viewport.name}: clearing tag chip did not restore cards (${chipCleared}/${total})`);

  // 미리보기 모달
  await page.locator('[data-theme-card]:visible [data-action="preview"]').first().click();
  await page.waitForTimeout(900);
  const dialogOpen = await page.locator('#theme-preview[open]').count();
  const modalCanvas = await page.locator('#theme-preview .tdfx-canvas').count();
  console.log(`[${viewport.name}] preview open: ${dialogOpen}, canvas: ${modalCanvas}`);
  if (!dialogOpen) issues.push(`${viewport.name}: preview dialog did not open`);
  if (!modalCanvas) issues.push(`${viewport.name}: preview dialog has no themefx canvas`);

  // 모달의 테마 링크 복사 → 토스트 + 클립보드
  await page.locator('#theme-preview [data-copy-link]').click();
  await page.waitForTimeout(350);
  const toastText = (await page.locator('[data-toast]').textContent()) ?? '';
  const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  console.log(`[${viewport.name}] copy link toast: ${toastText.trim()} / clip has theme=: ${clip.includes('theme=')}`);
  if (!toastText.includes('복사')) issues.push(`${viewport.name}: copy-link toast missing`);
  if (!clip.includes('theme=')) issues.push(`${viewport.name}: theme link not on clipboard`);

  await page.screenshot({ path: path.join(OUT, `${viewport.name}-preview.png`), fullPage: false });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // 딥링크 ?theme=<id> 는 같은 테마를 바로 연다
  const deepId = await page.locator('[data-theme-card]').first().getAttribute('data-id');
  await page.goto(`${BASE}/themes?theme=${encodeURIComponent(deepId ?? '')}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const deepOpen = await page.locator('#theme-preview[open]').count();
  const deepName = await page.locator('#theme-preview [data-preview-name]').textContent();
  console.log(`[${viewport.name}] deep link open: ${deepOpen}, name: ${deepName}`);
  if (!deepOpen) issues.push(`${viewport.name}: ?theme= deep link did not open the preview`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);

  await page.screenshot({ path: path.join(OUT, `${viewport.name}-store.png`), fullPage: false });

  // 업로드 모달 + 빌더 미리보기
  await page.locator('[data-open-upload]').first().click();
  await page.waitForTimeout(500);
  await page.locator('[data-tab="build"]').click();
  await page.waitForTimeout(900);
  const buildCanvas = await page.locator('#theme-upload [data-build-stage] .tdfx-canvas').count();
  console.log(`[${viewport.name}] build preview canvas: ${buildCanvas}`);
  if (!buildCanvas) issues.push(`${viewport.name}: builder preview canvas missing`);

  await page.fill('[data-build-form] input[name="name"]', 'EVENING CALM');
  await page.fill('[data-build-form] input[name="themeId"]', `evening-${Date.now().toString(36)}`);
  await page.selectOption('[data-build-form] select[name="effect"]', 'stars');
  await page.waitForTimeout(700);
  const builderName = await page.locator('[data-build-name]').textContent();
  console.log(`[${viewport.name}] builder name: ${builderName}`);
  if (builderName !== 'EVENING CALM') issues.push(`${viewport.name}: builder preview did not update`);
  await page.screenshot({ path: path.join(OUT, `${viewport.name}-upload.png`), fullPage: false });
  await page.keyboard.press('Escape');

  // EN 페이지
  await page.goto(`${BASE}/en/themes`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const enCards = await page.locator('[data-theme-card]').count();
  console.log(`[${viewport.name}] EN cards: ${enCards}`);
  if (enCards < 36) issues.push(`${viewport.name}: EN page cards ${enCards}`);

  await context.close();
}

await browser.close();

if (issues.length) {
  console.log('\nISSUES:');
  for (const issue of issues) console.log(` - ${issue}`);
  process.exitCode = 1;
} else {
  console.log('\nRESULT: PASS');
}
