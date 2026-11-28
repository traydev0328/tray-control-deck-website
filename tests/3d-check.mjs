/**
 * 3D 씬 검증 — 크레인(홈)과 곡선 쇼룸(/downloads)이 실제로 렌더·상호작용하는지.
 *
 *   node tests/3d-check.mjs http://127.0.0.1:4322 [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const base = (process.argv[2] ?? 'http://127.0.0.1:4322').replace(/\/$/, '');
const out = process.argv[3] ?? '/workspace/work/tray-control-deck/evidence/v161-upgrade';
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const report = { base, scenes: {}, errors: [] };

async function settle(page, ms = 600) {
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    const step = Math.max(260, Math.round(window.innerHeight * 0.6));
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 50));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 250));
  });
  await page.waitForTimeout(ms);
}

for (const viewport of [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
]) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    locale: 'ko-KR',
    isMobile: viewport.name === 'mobile',
    hasTouch: viewport.name === 'mobile',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

  /* ── 홈: 크레인 ── */
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await settle(page);
  const crane = page.locator('[data-crane]');
  await crane.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  const craneReady = await page.evaluate(() => {
    const el = document.querySelector('[data-crane]');
    return {
      ready: el?.getAttribute('data-crane-ready') ?? null,
      failed: el?.getAttribute('data-crane-failed') ?? null,
      canvas: Boolean(el?.querySelector('canvas')),
      cardVisible: document.querySelector('[data-crane-card]')?.classList.contains('is-on') ?? false,
    };
  });
  await page.screenshot({ path: path.join(out, `crane-${viewport.name}.png`) });

  // 크레인으로 DOWNLOADS 컨테이너 집기 → 카드 CTA 확인
  await page.locator('[data-crane-open="6"]').click();
  await page.waitForTimeout(3600);
  const craneOpen = await page.evaluate(() => {
    const card = document.querySelector('[data-crane-card]');
    const link = document.querySelector('[data-crane-link]');
    return {
      visible: card?.classList.contains('is-on') ?? false,
      title: card?.querySelector('[data-crane-title]')?.textContent ?? '',
      cta: link?.textContent?.trim() ?? '',
      href: link?.getAttribute('href') ?? '',
      rect: card ? { w: Math.round(card.getBoundingClientRect().width), h: Math.round(card.getBoundingClientRect().height) } : null,
    };
  });
  await page.screenshot({ path: path.join(out, `crane-open-${viewport.name}.png`) });

  // 라이트 모드로 전환 → 씬이 밝은 톤으로 바뀌는지(캔버스 픽셀 평균)
  const brightness = async () => {
    return page.evaluate(async () => {
      const canvas = document.querySelector('[data-crane] canvas');
      if (!canvas) return null;
      const bitmap = await createImageBitmap(canvas);
      const off = document.createElement('canvas');
      off.width = 64;
      off.height = 40;
      const ctx = off.getContext('2d');
      ctx.drawImage(bitmap, 0, 0, 64, 40);
      const data = ctx.getImageData(0, 0, 64, 40).data;
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
      return Math.round(sum / (data.length / 4));
    });
  };
  // preserveDrawingBuffer 가 없으므로 캡처 대신 클래스/데이터 속성으로 확인
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await page.waitForTimeout(900);
  const themeState = await page.evaluate(() => ({
    theme: document.documentElement.getAttribute('data-theme'),
    craneTheme: document.querySelector('[data-crane]')?.getAttribute('data-crane-theme') ?? null,
  }));
  await page.screenshot({ path: path.join(out, `crane-light-${viewport.name}.png`) });
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await page.waitForTimeout(500);

  /* ── /downloads: 쇼룸 ── */
  await page.goto(base + '/downloads', { waitUntil: 'networkidle' });
  await settle(page);
  const gallery = page.locator('[data-gallery]');
  await gallery.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1600);
  const galleryState = await page.evaluate(() => {
    const el = document.querySelector('[data-gallery]');
    const stage = el?.querySelector('[data-gallery-stage]');
    return {
      ready: el?.querySelector('[data-gallery-host]')?.getAttribute('data-gallery-ready') ?? null,
      canvas: Boolean(el?.querySelector('canvas')),
      stageHidden: stage?.hasAttribute('hidden') ?? null,
      listHidden: el?.querySelector('[data-gallery-list]')?.hasAttribute('hidden') ?? null,
      mode: el?.querySelector('[data-gallery-mode="3d"]')?.getAttribute('aria-pressed') ?? null,
      theme: el?.querySelector('[data-gallery-host]')?.getAttribute('data-gallery-theme') ?? null,
    };
  });
  await page.screenshot({ path: path.join(out, `showroom-${viewport.name}.png`) });

  // 다음 ×2 → 포커스 카드 → 상세 시트
  await page.locator('[data-gallery-next]').click();
  await page.waitForTimeout(500);
  await page.locator('[data-gallery-next]').click();
  await page.waitForTimeout(1400);
  const focus = await page.evaluate(() => {
    const card = document.querySelector('[data-gallery-focus]');
    return {
      visible: card ? !card.hasAttribute('hidden') : false,
      name: card?.querySelector('[data-gallery-focus-name]')?.textContent ?? '',
    };
  });
  await page.screenshot({ path: path.join(out, `showroom-focus-${viewport.name}.png`) });

  let sheet = { open: false, name: '', href: '', sha: '' };
  if (focus.visible) {
    await page.locator('[data-gallery-open]').click();
    await page.waitForTimeout(700);
    sheet = await page.evaluate(() => {
      const dialog = document.querySelector('[data-gallery-sheet]');
      return {
        open: dialog?.hasAttribute('open') ?? false,
        name: dialog?.querySelector('[data-sheet-name]')?.textContent ?? '',
        href: dialog?.querySelector('[data-sheet-download]')?.getAttribute('href') ?? '',
        sha: dialog?.querySelector('[data-sheet-sha]')?.textContent ?? '',
      };
    });
    await page.screenshot({ path: path.join(out, `showroom-sheet-${viewport.name}.png`) });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }

  // 목록 전환
  await page.locator('[data-gallery-mode="list"]').click();
  await page.waitForTimeout(400);
  const listState = await page.evaluate(() => {
    const el = document.querySelector('[data-gallery]');
    return {
      stageHidden: el?.querySelector('[data-gallery-stage]')?.hasAttribute('hidden') ?? null,
      listVisible: !(el?.querySelector('[data-gallery-list]')?.hasAttribute('hidden') ?? true),
      rows: el?.querySelectorAll('.gal__row').length ?? 0,
    };
  });
  await page.screenshot({ path: path.join(out, `showroom-list-${viewport.name}.png`) });
  await page.locator('[data-gallery-mode="3d"]').click();
  await page.waitForTimeout(800);

  // 라이트 모드 쇼룸
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await page.waitForTimeout(900);
  const galleryLight = await page.evaluate(() => ({
    theme: document.querySelector('[data-gallery-host]')?.getAttribute('data-gallery-theme') ?? null,
  }));
  await page.screenshot({ path: path.join(out, `showroom-light-${viewport.name}.png`) });
  await page.evaluate(() => document.documentElement.removeAttribute('data-theme'));

  report.scenes[viewport.name] = { craneReady, craneOpen, themeState, galleryState, focus, sheet, listState, galleryLight };
  report.errors.push(...errors.map((text) => ({ viewport: viewport.name, text })));
  await context.close();
}

await browser.close();
console.log(JSON.stringify(report, null, 2));
