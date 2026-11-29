/**
 * 사이트 전체 검증 (Playwright)
 *
 * - 페이지 × 1280/360 (ko·en·ja·zh-cn): 콘솔 오류, 페이지 오류, 가로 넘침, 이미지 로드
 * - 내부 링크 HTTP 상태 (깨진 링크 0)
 * - KO/EN 전환, 모바일 메뉴, 테마 유지, 문서 목차
 * - 다운로드 페이지 버전 아카이브 전환(v1.6.0 → v1.3.0)과 OTA 5단계 다이어그램 조작
 * - prefers-reduced-motion 에서 무한 애니메이션 0 (홈 + 다운로드)
 *
 * 사용: BASE_URL=http://127.0.0.1:4322 node tests/verify.mjs
 *      node tests/verify.mjs https://tray-control-deck.pages.dev
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.env.BASE_URL ?? process.argv[2] ?? 'http://127.0.0.1:4321').replace(/\/$/, '');
const LIVE = /^https?:/.test(BASE) && !/127\.0\.0\.1|localhost/.test(BASE);
const OUT = path.resolve(process.env.SHOT_DIR ?? '.screenshots');
await mkdir(OUT, { recursive: true });

const PAGES = [
  '/',
  '/en/',
  '/downloads',
  '/en/downloads',
  '/themes',
  '/en/themes',
  '/docs',
  '/en/docs',
  '/changelog',
  '/en/changelog',
  '/open-source',
  '/en/open-source',
  '/privacy',
  '/en/privacy',
  '/404',
  '/en/404',
  '/ja/',
  '/ja/downloads',
  '/ja/docs',
  '/zh-cn/',
  '/zh-cn/downloads',
  '/zh-cn/docs',
];

const results = { base: BASE, pages: [], console: [], overflow: [], links: [], checks: [], screenshots: [] };
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });

async function settle(page) {
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    const step = Math.max(280, Math.round(window.innerHeight * 0.6));
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 70));
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
    window.scrollTo(0, 0);
    await new Promise((resolve) => setTimeout(resolve, 350));
  });
}

for (const viewport of [
  { name: 'desktop', width: 1280, height: 900, dsf: 1 },
  { name: 'mobile', width: 360, height: 800, dsf: 2 },
]) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: viewport.dsf,
    colorScheme: 'dark',
    locale: 'ko-KR',
    isMobile: viewport.name === 'mobile',
    hasTouch: viewport.name === 'mobile',
  });
  const page = await context.newPage();

  page.on('console', (message) => {
    if (message.type() === 'error') {
      results.console.push({ viewport: viewport.name, type: 'console', text: message.text(), url: page.url() });
    }
  });
  page.on('pageerror', (error) => {
    results.console.push({ viewport: viewport.name, type: 'pageerror', text: error.message, url: page.url() });
  });

  for (const target of PAGES) {
    const response = await page.goto(BASE + target, { waitUntil: 'networkidle' });
    await settle(page);

    const status = response?.status() ?? 0;
    const is404 = /\/404\/?$/.test(target);
    if (!is404 && status !== 200) {
      results.pages.push({ viewport: viewport.name, target, status, problem: 'status' });
    }

    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      const offenders = Array.from(document.querySelectorAll('body *'))
        .filter((el) => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.right > window.innerWidth + 1;
        })
        .slice(0, 6)
        .map((el) => ({
          tag: el.tagName.toLowerCase(),
          cls: typeof el.className === 'string' ? el.className.slice(0, 50) : '',
          right: Math.round(el.getBoundingClientRect().right),
        }));
      const brokenImages = Array.from(document.images)
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.currentSrc || img.src);
      const unseen = document.querySelectorAll('.reveal:not(.is-in)').length;
      return {
        overflow: doc.scrollWidth - doc.clientWidth,
        offendersHidden: offenders,
        brokenImages,
        unseen,
      };
    });

    results.pages.push({ viewport: viewport.name, target, status, ...metrics });

    if (metrics.overflow > 0) {
      results.overflow.push({ viewport: viewport.name, target, overflow: metrics.overflow, offenders: metrics.offendersHidden });
    }
    if (metrics.brokenImages.length) {
      results.checks.push({
        name: `${viewport.name} ${target} images`,
        pass: false,
        detail: metrics.brokenImages.join(', '),
      });
    }

    if (viewport.name === 'desktop' && ['/', '/docs', '/open-source', '/privacy', '/en/'].includes(target)) {
      const slug = target === '/' ? 'home' : target === '/en/' ? 'en-home' : target.replace(/^\//, '').replace(/\//g, '-');
      const file = path.join(OUT, `${LIVE ? 'live-' : ''}${slug}-desktop.png`);
      await page.screenshot({ path: file, fullPage: false });
      results.screenshots.push(file);
    }
    if (viewport.name === 'mobile' && ['/', '/docs'].includes(target)) {
      const file = path.join(OUT, `${LIVE ? 'live-' : ''}${target === '/' ? 'home' : 'docs'}-mobile.png`);
      await page.screenshot({ path: file, fullPage: false });
      results.screenshots.push(file);
    }
  }

  // 상호작용 — 데스크톱
  if (viewport.name === 'desktop') {
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.locator('[data-theme-toggle]').click();
    const light = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    await page.reload({ waitUntil: 'networkidle' });
    const lightAfter = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    results.checks.push({ name: 'theme toggle persists', pass: light === 'light' && lightAfter === 'light', detail: `${light} → ${lightAfter}` });
    await page.evaluate(() => localStorage.removeItem('tcd-theme'));

    // 언어 전환
    await page.goto(BASE + '/docs', { waitUntil: 'networkidle' });
    // 헤더 스위처는 KO / EN / JA / 中文 네 링크다 — EN 링크를 누른다.
    await page.locator('.lang-switch__item[hreflang="en"]').first().click();
    await page.waitForURL(/\/en\/docs\/?$/, { timeout: 5000 }).catch(() => {});
    const langState = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      path: location.pathname,
      title: document.title,
    }));
    results.checks.push({
      name: 'KO → EN switch on docs',
      pass: langState.lang === 'en' && /\/en\/docs/.test(langState.path),
      detail: JSON.stringify(langState),
    });

    // JA / 中文 스위처도 같은 페이지를 유지하는지
    for (const [target, tag] of [['ja', 'ja'], ['zh-cn', 'zh-CN']]) {
      await page.goto(BASE + '/docs/');
      await page.locator(`.lang-switch__item[hreflang="${target}"]`).first().click();
      await page.waitForURL(new RegExp(`/${target}/docs/?$`), { timeout: 5000 }).catch(() => {});
      const state = await page.evaluate(() => ({ lang: document.documentElement.lang, path: location.pathname }));
      results.checks.push({
        name: `KO → ${target.toUpperCase()} switch on docs`,
        pass: state.lang === tag && new RegExp(`/${target}/docs`).test(state.path),
        detail: JSON.stringify(state),
      });
    }

    // 문서 목차 이동
    await page.goto(BASE + '/docs', { waitUntil: 'networkidle' });
    await page.locator('[data-toc-link="protocol"]').click();
    const scrolled = await page
      .waitForFunction(
        () => {
          const top = document.getElementById('protocol')?.getBoundingClientRect().top ?? -999;
          return top > 0 && top < 280;
        },
        { timeout: 4000 },
      )
      .then(() => true)
      .catch(() => false);
    const hash = await page.evaluate(() => location.hash);
    const tocTop = await page.evaluate(() => Math.round(document.getElementById('protocol')?.getBoundingClientRect().top ?? -999));
    results.checks.push({ name: 'docs TOC scrolls to section', pass: scrolled && hash === '#protocol', detail: `${hash} top=${tocTop}` });

    // 버전 아카이브: v2.1.0 → v1.3.0 전환 (기본 선택은 최신 안정판 v2.1.0)
    await page.goto(BASE + '/downloads', { waitUntil: 'networkidle' });
    const beforeSwitch = await page.evaluate(() => ({
      hidden: document.querySelector('[data-ver-panel="1.3.0"]')?.hasAttribute('hidden') ?? null,
      selected: document.querySelector('[data-ver-tab="2.1.0"]')?.getAttribute('aria-selected') ?? null,
    }));
    await page.locator('[data-ver-tab="1.3.0"]').click();
    await page.waitForTimeout(900);
    const afterSwitch = await page.evaluate(() => {
      const panel = document.querySelector('[data-ver-panel="1.3.0"]');
      const other = document.querySelector('[data-ver-panel="2.1.0"]');
      const tt = panel?.textContent ?? '';
      return {
        selected: document.querySelector('[data-ver-tab="1.3.0"]')?.getAttribute('aria-selected') ?? '',
        focusable: document.querySelector('[data-ver-tab="1.3.0"]')?.getAttribute('tabindex') ?? '',
        visible: panel ? !panel.hasAttribute('hidden') && panel.getBoundingClientRect().height > 200 : false,
        otherHidden: other?.hasAttribute('hidden') ?? false,
        hash: tt.includes('fa60552bd636') && tt.includes('e620cb39a2f8'),
        tag: tt.includes('v1.3.0'),
        url: location.search,
        indicator: document.querySelector('[data-ver-indicator]')?.getAttribute('data-ready') ?? '',
      };
    });
    results.checks.push({
      name: 'version archive v2.1.0 → v1.3.0',
      pass:
        beforeSwitch.hidden === true &&
        beforeSwitch.selected === 'true' &&
        afterSwitch.selected === 'true' &&
        afterSwitch.focusable === '0' &&
        afterSwitch.visible &&
        afterSwitch.otherHidden &&
        afterSwitch.hash &&
        afterSwitch.tag &&
        afterSwitch.url.includes('v=1.3.0') &&
        afterSwitch.indicator === 'true',
      detail: JSON.stringify({ beforeSwitch, afterSwitch }),
    });

    // 키보드: ArrowRight 로 다음 버전
    await page.locator('[data-ver-tab="1.3.0"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(600);
    const keyboard = await page.evaluate(() => ({
      selected: document.querySelector('[data-ver-tab="1.2.0"]')?.getAttribute('aria-selected') ?? '',
      focused: document.activeElement?.getAttribute('data-ver-tab') ?? '',
    }));
    results.checks.push({
      name: 'version archive keyboard navigation',
      pass: keyboard.selected === 'true' && keyboard.focused === '1.2.0',
      detail: JSON.stringify(keyboard),
    });

    // OTA 다이어그램: 4단계(폴더 스왑)를 눌러 상세와 폴더 강조 확인
    await page.goto(BASE + '/downloads#ota', { waitUntil: 'networkidle' });
    await page.locator('[data-ota-node="3"]').click();
    await page.waitForTimeout(600);
    const ota = await page.evaluate(() => {
      const detail = document.querySelector('[data-ota-detail="3"]');
      const tree = document.querySelector('[data-ota-tree]');
      const node = document.querySelector('[data-ota-node="3"]');
      return {
        detailVisible: detail ? !detail.hasAttribute('hidden') : false,
        code: detail?.textContent?.includes('active-bundle.json') ?? false,
        step: tree?.getAttribute('data-step') ?? '',
        current: node?.getAttribute('aria-current') ?? '',
        playing: document.querySelector('[data-ota-flow]')?.getAttribute('data-playing') ?? '',
      };
    });
    results.checks.push({
      name: 'OTA diagram step 4',
      pass: ota.detailVisible && ota.code && ota.step === '3' && ota.current === 'step' && ota.playing === 'false',
      detail: JSON.stringify(ota),
    });
  }

  // 모바일 메뉴
  if (viewport.name === 'mobile') {
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.locator('[data-nav-toggle]').click();
    await page.waitForTimeout(200);
    const opened = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('[data-nav-panel] a'));
      // 언어 전환 링크(제목 포함)는 메뉴 항목이 아니므로 중복 계산에서 뺀다.
      const menuLinks = links.filter((a) => !a.hasAttribute('data-set-lang'));
      return {
        expanded: document.querySelector('[data-nav-toggle]')?.getAttribute('aria-expanded'),
        visible: getComputedStyle(document.querySelector('[data-nav-panel]')).display !== 'none',
        links: links.length,
        downloadLinks: menuLinks.filter((a) => (a.getAttribute('href') ?? '').includes('/downloads')).length,
      };
    });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    const closed = await page.evaluate(() => document.querySelector('[data-nav-toggle]')?.getAttribute('aria-expanded'));
    results.checks.push({
      name: 'mobile menu open/close',
      pass:
        opened.expanded === 'true' &&
        opened.visible &&
        opened.links >= 5 &&
        opened.downloadLinks === 1 &&
        closed === 'false',
      detail: JSON.stringify({ ...opened, closed }),
    });
  }

  await context.close();
}

// 내부 링크 HTTP 상태 (한 번만)
{
  const context = await browser.newContext();
  const page = await context.newPage();
  const hrefs = new Set();
  for (const target of PAGES) {
    await page.goto(BASE + target, { waitUntil: 'domcontentloaded' });
    const found = await page.evaluate(() =>
      Array.from(document.querySelectorAll('a[href]'))
        .map((a) => a.getAttribute('href') ?? '')
        .filter((href) => href.startsWith('/'))
        .map((href) => href.split('#')[0])
        .filter((href) => href && href !== '/404' && href !== '/en/404'),
    );
    found.forEach((href) => hrefs.add(href));
  }
  for (const href of Array.from(hrefs).sort()) {
    try {
      const response = await context.request.get(BASE + href, { maxRedirects: 3, timeout: 10000 });
      const status = response.status();
      if (status >= 400) results.links.push({ href, status });
      results.checks.push({ name: `link ${href}`, pass: status < 400, detail: String(status) });
    } catch (error) {
      results.links.push({ href, status: 'ERR', detail: error.message });
      results.checks.push({ name: `link ${href}`, pass: false, detail: error.message });
    }
  }
  await context.close();
}

// 모션 최소화 — 홈과 다운로드(버전 아카이브·OTA 다이어그램)
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', locale: 'ko-KR' });
  const page = await context.newPage();
  for (const target of ['/', '/downloads']) {
    await page.goto(BASE + target, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    const running = await page.evaluate(() => {
      const animations = document.getAnimations();
      const infinite = animations.filter((animation) => {
        const timing = animation.effect?.getComputedTiming?.();
        return timing && timing.iterations === Infinity && animation.playState === 'running';
      });
      return { total: animations.length, infinite: infinite.length, otaPlaying: document.querySelector('[data-ota-flow]')?.getAttribute('data-playing') ?? '' };
    });
    results.checks.push({
      name: `reduced-motion: no infinite animations (${target})`,
      pass: running.infinite === 0 && (target !== '/downloads' || running.otaPlaying === 'false'),
      detail: JSON.stringify(running),
    });
  }
  await context.close();
}

await browser.close();
await writeFile(path.join(OUT, 'verify-report.json'), JSON.stringify(results, null, 2));

const failed = results.checks.filter((check) => !check.pass);
const badPages = results.pages.filter((entry) => entry.problem);
console.log(`대상: ${BASE}${LIVE ? ' (live)' : ''}`);
console.log(`페이지: ${results.pages.length}개 검사`);
console.log(`가로 넘침: ${results.overflow.length}건`);
results.overflow.forEach((entry) => console.log(`  ✗ ${entry.viewport} ${entry.target} → ${entry.overflow}px ${JSON.stringify(entry.offenders)}`));
console.log(`콘솔 오류: ${results.console.length}건`);
results.console.forEach((entry) => console.log(`  ✗ ${entry.viewport} ${entry.type} ${entry.url}: ${entry.text}`));
console.log(`깨진 내부 링크: ${results.links.length}건`);
results.links.forEach((entry) => console.log(`  ✗ ${entry.href} → ${entry.status}`));
console.log(`실패한 검사: ${failed.length} / ${results.checks.length}건`);
failed.forEach((check) => console.log(`  ✗ ${check.name} — ${check.detail}`));
if (badPages.length) {
  console.log('페이지 상태 문제:');
  badPages.forEach((entry) => console.log(`  ✗ ${entry.viewport} ${entry.target} → ${entry.status}`));
}
console.log(results.screenshots.length ? `스크린샷: ${results.screenshots.join(', ')}` : '');

const ok = failed.length === 0 && badPages.length === 0 && results.console.length === 0 && results.overflow.length === 0 && results.links.length === 0;
console.log(ok ? 'RESULT: PASS' : 'RESULT: FAIL');
process.exitCode = ok ? 0 : 1;
