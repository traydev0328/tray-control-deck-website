/**
 * 리마스터 검증 캡처 — 히어로/모바일/오픈 카드/라이트/쇼룸.
 * 사용: node tests/remaster-shots.mjs [baseUrl] [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const base = (process.argv[2] ?? 'http://127.0.0.1:4322').replace(/\/$/, '');
const out = process.argv[3] ?? '/workspace/work/tray-control-deck/evidence/v161-remaster';
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });

async function shoot(viewport, opts = {}) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    colorScheme: opts.light ? 'light' : 'dark',
    locale: 'ko-KR',
    isMobile: viewport.width < 500,
    hasTouch: viewport.width < 500,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  if (opts.light) {
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(600);
  }
  await page.waitForTimeout(2200);
  const name = opts.name ?? 'x';
  await page.screenshot({ path: path.join(out, `${name}.png`) });

  if (opts.open) {
    await page.locator('[data-crane-open="6"]').click();
    await page.waitForTimeout(3800);
    await page.screenshot({ path: path.join(out, `${name}-open.png`) });
    const state = await page.evaluate(() => {
      const card = document.querySelector('[data-crane-card]');
      const rect = card?.getBoundingClientRect();
      return {
        open: card?.classList.contains('is-on') ?? false,
        rect: rect ? { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) } : null,
        ready: document.querySelector('[data-crane]')?.getAttribute('data-crane-ready'),
        failed: document.querySelector('[data-crane]')?.getAttribute('data-crane-failed'),
      };
    });
    console.log(name, JSON.stringify(state));
  }
  console.log(name, 'errors:', errors.length ? errors : 'none');
  await context.close();
}

await shoot({ width: 1440, height: 900 }, { name: 'remaster-desktop-dark', open: true });
await shoot({ width: 1440, height: 900 }, { name: 'remaster-desktop-light', light: true });
await shoot({ width: 390, height: 844 }, { name: 'remaster-mobile-dark', open: true });

{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark', locale: 'ko-KR' });
  const page = await context.newPage();
  await page.goto(base + '/downloads', { waitUntil: 'networkidle' });
  await page.locator('[data-gallery]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(2600);
  await page.screenshot({ path: path.join(out, 'remaster-showroom.png') });
  await context.close();
}

await browser.close();
