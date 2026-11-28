/**
 * 업그레이드 화면 캡처 — 데스크톱/모바일, 조작대 상호작용 전후, 테마 미리보기 전환.
 * 사용: node /workspace/work/tray-control-deck/scripts/shoot.mjs [baseUrl] [outDir]
 */
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const base = (process.argv[2] ?? 'http://127.0.0.1:4322').replace(/\/$/, '');
const out = process.argv[3] ?? '/workspace/work/tray-control-deck/evidence/v161-upgrade';
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });

async function settle(page) {
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    const step = Math.max(260, Math.round(window.innerHeight * 0.55));
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 400));
  });
}

// ── 데스크톱 ──
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'dark', locale: 'ko-KR' });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await settle(page);
  await page.screenshot({ path: path.join(out, 'home-desktop.png') });

  const sim = page.locator('[data-sim]');
  await sim.scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(out, 'sim-idle.png') });

  // 볼륨 +, OBS 장면, 앱 실행, 사운드보드, 계기판 — 실제로 눌러 본다.
  await page.locator('[data-vol-up]').click();
  await page.locator('[data-vol-up]').click();
  await page.locator('[data-obs-scene="1"]').click();
  await page.locator('[data-app="discord"]').click();
  await page.locator('[data-pad="1"]').click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(out, 'sim-interacted.png') });

  const state = await page.evaluate(() => ({
    volume: document.querySelector('[data-vol-value]')?.textContent,
    scene: document.querySelector('[data-obs-value]')?.textContent,
    scenePressed: document.querySelector('[data-obs-scene="1"]')?.getAttribute('aria-pressed'),
    appState: document.querySelector('[data-app="discord"] [data-app-state]')?.textContent,
    status: document.querySelector('[data-sim-status]')?.textContent,
    gauge: document.querySelector('[data-gauge-val="cpu"]')?.textContent,
    sound: document.querySelector('[data-sim-sound]')?.getAttribute('aria-pressed'),
  }));

  // 소리 켜기 → 다시 끄기(스크린샷에는 끈 상태로 남긴다)
  await page.locator('[data-sim-sound]').click();
  await page.waitForTimeout(200);
  const soundOn = await page.evaluate(() => document.querySelector('[data-sim-sound]')?.getAttribute('aria-pressed'));
  await page.locator('[data-sim-sound]').click();
  await page.waitForTimeout(250);

  // 테마 미리보기 — 세 번째 카드(사쿠라)를 눌러 무대가 바뀌는지
  const tp = page.locator('[data-tp-picker]');
  await tp.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, 'themes-default.png') });
  await page.locator('[data-tp-option="2"]').click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(out, 'themes-sakura.png') });
  await page.locator('[data-tp-option="1"]').click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(out, 'themes-rain.png') });

  const themeState = await page.evaluate(() => ({
    pressed: Array.from(document.querySelectorAll('[data-tp-option]')).map((b) => b.getAttribute('aria-pressed')),
    name: document.querySelector('[data-tp-name]')?.textContent,
    bg: getComputedStyle(document.querySelector('[data-tp-screen]')).getPropertyValue('--tp-bg').trim(),
    accent: getComputedStyle(document.querySelector('[data-tp-screen]')).getPropertyValue('--tp-accent').trim(),
    radius: getComputedStyle(document.querySelector('[data-tp-screen]')).getPropertyValue('--tp-radius').trim(),
  }));

  // 전체 페이지(섹션 순서 확인용)
  await page.screenshot({ path: path.join(out, 'home-desktop-full.png'), fullPage: true });

  // 밝은 테마도 한 장
  await page.evaluate(() => localStorage.setItem('tcd-theme', 'light'));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await settle(page);
  await page.screenshot({ path: path.join(out, 'home-light-desktop.png') });
  await page.evaluate(() => localStorage.removeItem('tcd-theme'));

  console.log(JSON.stringify({ state, soundOn, themeState, errors }, null, 2));
  await context.close();
}

// ── 모바일 ──
{
  const context = await browser.newContext({
    viewport: { width: 360, height: 800 },
    deviceScaleFactor: 2,
    colorScheme: 'dark',
    locale: 'ko-KR',
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await settle(page);
  await page.screenshot({ path: path.join(out, 'home-mobile.png') });
  await page.locator('[data-sim]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(out, 'sim-mobile.png') });
  await page.locator('[data-tp-picker]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(out, 'themes-mobile.png') });

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log('mobile overflow:', overflow);
  await context.close();
}

// ── 네 언어의 조작대 한 줄 확인 ──
for (const [lang, prefix] of [['ko', ''], ['en', '/en'], ['ja', '/ja'], ['zh-cn', '/zh-cn']]) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'dark' });
  const page = await context.newPage();
  await page.goto(`${base}${prefix}/`, { waitUntil: 'networkidle' });
  await page.locator('[data-sim]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, `sim-${lang}.png`), clip: await page.locator('[data-sim]').boundingBox() });
  const text = await page.evaluate(() => document.querySelector('[data-sim] .sim__status')?.textContent);
  console.log(lang, '→', text);
  await context.close();
}

await browser.close();
console.log('shots →', out);
