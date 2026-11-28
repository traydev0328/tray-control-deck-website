/**
 * 접속 국가 기반 언어 안내(functions/_middleware.ts) 검증.
 *
 *   node --experimental-strip-types tests/language.test.mjs
 *
 * 실제 요청 객체로 미들웨어를 호출해 KR/JP/CN/TW/US/미확인, 쿠키 우선, 정적·API·크롤러 제외,
 * 이미 언어 경로로 들어온 요청의 존중(리다이렉트 루프 없음)을 확인한다.
 */
import { onRequest } from '../functions/_middleware.ts';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36';
let fail = 0;
const rows = [];

const next = async () => new Response('next', { status: 200 });
function call(path, headers = {}, init = {}) {
  const req = new Request('https://tray-control-deck.pages.dev' + path, {
    ...init,
    headers: { 'User-Agent': UA, ...headers },
  });
  return onRequest({ request: req, next });
}
const where = (r) => (r.status === 302 ? r.headers.get('location') : `(${r.status})`);
function check(name, got, want) {
  const ok = got === want;
  if (!ok) fail += 1;
  rows.push(`${ok ? '  ok  ' : ' FAIL '} ${name} — ${got}${ok ? '' : ` (want ${want})`}`);
  console.log(rows.at(-1));
}

check('KR → 한국어(/)', where(await call('/', { 'CF-IPCountry': 'KR' })), '(200)');
check('JP → /ja/', where(await call('/', { 'CF-IPCountry': 'JP' })), '/ja/');
check('CN → /zh-cn/', where(await call('/', { 'CF-IPCountry': 'CN' })), '/zh-cn/');
check('TW → /zh-cn/', where(await call('/', { 'CF-IPCountry': 'TW' })), '/zh-cn/');
check('HK → /zh-cn/', where(await call('/', { 'CF-IPCountry': 'HK' })), '/zh-cn/');
check('MO → /zh-cn/', where(await call('/', { 'CF-IPCountry': 'MO' })), '/zh-cn/');
check('US → /en/', where(await call('/', { 'CF-IPCountry': 'US' })), '/en/');
check('국가 없음 → /en/', where(await call('/')), '/en/');
check('XX(미확인) → /en/', where(await call('/', { 'CF-IPCountry': 'XX' })), '/en/');
check('쿠키 ko > US → (머무름)', where(await call('/', { 'CF-IPCountry': 'US', Cookie: 'tray_lang=ko' })), '(200)');
check('쿠키 ja > KR → /ja/', where(await call('/', { 'CF-IPCountry': 'KR', Cookie: 'a=1; tray_lang=ja' })), '/ja/');
check('쿠키 zh-cn > JP → /zh-cn/', where(await call('/', { 'CF-IPCountry': 'JP', Cookie: 'tray_lang=zh-cn' })), '/zh-cn/');
check('모르는 쿠키 값 무시 → /en/', where(await call('/', { 'CF-IPCountry': 'US', Cookie: 'tray_lang=de' })), '/en/');
check('쿼리 보존', where(await call('/?utm=x', { 'CF-IPCountry': 'JP' })), '/ja/?utm=x');
check('/en/ 직접 진입 존중', where(await call('/en/', { 'CF-IPCountry': 'JP' })), '(200)');
check('/ja/docs 직접 진입 존중', where(await call('/ja/docs', { 'CF-IPCountry': 'US' })), '(200)');
check('/api/version 제외', where(await call('/api/version', { 'CF-IPCountry': 'JP' })), '(200)');
check('/images/* 제외', where(await call('/images/screens/ko/deck-main.webp', { 'CF-IPCountry': 'JP' })), '(200)');
check('robots.txt 제외', where(await call('/robots.txt', { 'CF-IPCountry': 'JP' })), '(200)');
check('Googlebot 제외', where(await call('/', { 'CF-IPCountry': 'JP', 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' })), '(200)');
check('프리페치 제외', where(await call('/', { 'CF-IPCountry': 'JP', 'Sec-Purpose': 'prefetch' })), '(200)');
check('루프 없음: /ja/ 는 다시 보내지 않음', where(await call('/ja/', { 'CF-IPCountry': 'JP', Cookie: 'tray_lang=ja' })), '(200)');
check('POST 제외', (await call('/', { 'CF-IPCountry': 'JP' }, { method: 'POST' })).status, 200);

console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'} — ${rows.length - fail}/${rows.length} checks`);
process.exit(fail ? 1 : 0);
