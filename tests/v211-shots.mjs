/**
 * v2.1.1 라이브 검증 스크린샷 — 데스크톱/모바일.
 * node tests/v211-shots.mjs https://tray-control-deck.pages.dev
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = (process.argv[2] ?? 'https://tray-control-deck.pages.dev').replace(/\/$/, '');
const out = '/workspace/work/tray-control-deck/evidence/v2.1.1-live';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const errors = [];

async function shoot(name, path, viewport, opts = {}) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  page.on('pageerror', (error) => errors.push(`${name}: ${error.message}`));
  await page.goto(`${base}${path}`, { waitUntil: 'networkidle', timeout: 60000 });
  if (opts.scroll) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.06));
    await page.waitForTimeout(1200);
  }
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: Boolean(opts.full) });
  const title = await page.title();
  const text = await page.evaluate(() => document.body.innerText);
  await page.close();
  return { name, title, has211: /2\.1\.1/.test(text) };
}

const results = [];
results.push(await shoot('home-desktop', '/', { width: 1440, height: 900 }, { scroll: true }));
results.push(await shoot('home-mobile', '/', { width: 390, height: 844 }, { scroll: true }));
results.push(await shoot('downloads-desktop', '/downloads/', { width: 1440, height: 900 }));
results.push(await shoot('downloads-mobile', '/downloads/', { width: 390, height: 844 }));
results.push(await shoot('changelog-desktop', '/changelog/', { width: 1440, height: 900 }));
results.push(await shoot('changelog-mobile', '/changelog/', { width: 390, height: 844 }));
results.push(await shoot('en-downloads-desktop', '/en/downloads/', { width: 1440, height: 900 }));
results.push(await shoot('ja-home-desktop', '/ja/', { width: 1440, height: 900 }, { scroll: true }));
results.push(await shoot('zh-home-desktop', '/zh-cn/', { width: 1440, height: 900 }, { scroll: true }));

await browser.close();
console.log(JSON.stringify({ results, errors }, null, 2));
