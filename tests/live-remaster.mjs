/**
 * 라이브 최종 확인 컷 — 배포된 https://tray-control-deck.pages.dev
 * 사용: node tests/live-remaster.mjs [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const base = 'https://tray-control-deck.pages.dev';
const out = process.argv[2] ?? '/workspace/work/tray-control-deck/evidence/v161-remaster';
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
  await page.goto(base + (opts.path ?? '/'), { waitUntil: 'networkidle' });
  if (opts.light) {
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(700);
  }
  await page.waitForTimeout(2600);
  await page.screenshot({ path: path.join(out, `${opts.name}.png`) });
  if (opts.open) {
    await page.locator('[data-crane-open="6"]').click();
    await page.waitForTimeout(4200);
    await page.screenshot({ path: path.join(out, `${opts.name}-open.png`) });
    const state = await page.evaluate(() => {
      const card = document.querySelector('[data-crane-card]');
      const eyebrow = card?.querySelector('[data-crane-eyebrow]');
      const cr = card?.getBoundingClientRect();
      const er = eyebrow?.getBoundingClientRect();
      return {
        open: card?.classList.contains('is-on') ?? false,
        cardTop: cr ? Math.round(cr.top) : null,
        eyebrowTop: er ? Math.round(er.top) : null,
        eyebrowClear: er && cr ? Math.round(er.top - cr.top) : null,
      };
    });
    console.log(opts.name, JSON.stringify(state));
  }
  console.log(opts.name, 'errors:', errors.length ? errors : 'none');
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
  await page.waitForTimeout(2800);
  await page.screenshot({ path: path.join(out, 'remaster-showroom.png') });
  const head = await page.evaluate(() => document.querySelector('#gal-title-download')?.textContent + ' | ' + document.querySelector('.gal__kicker')?.textContent);
  console.log('showroom header:', head);
  await context.close();
}

await browser.close();
