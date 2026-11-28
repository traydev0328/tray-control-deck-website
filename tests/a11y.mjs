/**
 * 접근성 검사 (axe-core)
 * 사용: BASE_URL=https://tray-control-deck.pages.dev node tests/a11y.mjs
 */
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:4321';
const targets = ['/', '/downloads', '/themes', '/docs', '/changelog', '/open-source', '/privacy', '/en/', '/en/downloads', '/en/themes', '/en/docs', '/ja/', '/ja/downloads', '/ja/docs', '/zh-cn/', '/zh-cn/downloads', '/zh-cn/docs'];

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
let violations = 0;

for (const viewport of [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'mobile', width: 360, height: 800 },
]) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    colorScheme: 'dark',
    locale: 'ko-KR',
  });
  const page = await context.newPage();

  for (const target of targets) {
    await page.goto(base + target, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
      .analyze();

    if (result.violations.length === 0) {
      console.log(`PASS ${viewport.name} ${target} — 위반 0건`);
    } else {
      violations += result.violations.length;
      console.log(`FAIL ${viewport.name} ${target} — ${result.violations.length}건`);
      for (const violation of result.violations) {
        console.log(`  [${violation.impact}] ${violation.id}: ${violation.help}`);
        for (const node of violation.nodes.slice(0, 3)) {
          console.log(`    → ${node.target.join(' ')} :: ${node.failureSummary?.split('\n')[1] ?? ''}`);
        }
      }
    }
  }

  await context.close();
}

await browser.close();
console.log(violations === 0 ? 'RESULT: PASS' : 'RESULT: FAIL');
process.exitCode = violations === 0 ? 0 : 1;
