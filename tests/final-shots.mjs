import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const out = '/workspace/work/tray-control-deck/evidence/v2.1.0-live';
mkdirSync(out, { recursive: true });

const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });

async function shot(name, url, viewport, mobile = false, full = false) {
  const ctx = await b.newContext({
    viewport,
    colorScheme: 'dark',
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
  });
  const p = await ctx.newPage();
  const errors = [];
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1400);
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: full });
  console.log(name, 'console errors:', errors.length, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

await shot('home-desktop', 'https://tray-control-deck.pages.dev/', { width: 1440, height: 900 });
await shot('home-desktop-full', 'https://tray-control-deck.pages.dev/', { width: 1440, height: 900 }, false, true);
await shot('home-mobile', 'https://tray-control-deck.pages.dev/', { width: 390, height: 844 }, true);
await shot('downloads-desktop', 'https://tray-control-deck.pages.dev/downloads', { width: 1440, height: 1000 });
await shot('downloads-mobile', 'https://tray-control-deck.pages.dev/downloads', { width: 390, height: 844 }, true);
await b.close();
