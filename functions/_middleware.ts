/**
 * 접속 국가 기반 언어 안내 (Cloudflare Pages Functions 미들웨어).
 *
 * - 진입 주소는 `/`(와 `/index.html`) 하나뿐이다. 이미 `/en/*`, `/ja/*`, `/zh-cn/*` 로 들어온 요청은
 *   그대로 존중하며 절대 다른 곳으로 보내지 않는다(리다이렉트 루프 방지의 핵심).
 * - 사용자가 헤더 언어 스위처로 직접 고른 언어는 쿠키 `tray_lang`(ko|en|ja|zh-cn)에 남고,
 *   쿠키가 있으면 국가보다 우선한다.
 * - 국가는 `request.cf.country`(없으면 `CF-IPCountry` 헤더)로 판단한다.
 *   KR → 한국어(`/`), JP → `/ja/`, CN·TW·HK·MO → `/zh-cn/`, 그 밖·미확인 → `/en/`.
 * - `/api/*`, 정적 파일, 크롤러·프리페치·헬스체크는 건드리지 않는다.
 */

type Lang = 'ko' | 'en' | 'ja' | 'zh-cn';

const COOKIE = 'tray_lang';
const HOME: Record<Lang, string> = {
  ko: '/',
  en: '/en/',
  ja: '/ja/',
  'zh-cn': '/zh-cn/',
};

/** 중국어 간체로 안내할 지역 */
const ZH_REGIONS = new Set(['CN', 'TW', 'HK', 'MO']);

/** 리다이렉트하지 않는 정적 경로 접두사 */
const STATIC_PREFIXES = [
  '/api/',
  '/images/',
  '/fonts/',
  '/_astro/',
  '/theme-runtime/',
  '/evidence/',
  '/_headers',
  '/_redirects',
];

/** 리다이렉트하지 않는 파일 확장자 */
const STATIC_EXT =
  /\.(?:css|js|mjs|json|map|png|jpe?g|webp|avif|gif|svg|ico|txt|xml|webmanifest|woff2?|ttf|otf|pdf|zip|apk|exe|mp4|webm|sha256)$/i;

/** 크롤러·프리페치·모니터링 — 국가로 다른 페이지를 주면 색인·미리보기가 흔들린다 */
const BOT = /bot|crawler|spider|crawling|slurp|bingpreview|facebookexternalhit|embedly|quora link preview|pinterest|vkshare|w3c_validator|whatsapp|telegrambot|discordbot|applebot|google-inspectiontool|headless|monitor|uptime|curl|wget|python-requests|axios|node-fetch|go-http-client/i;

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('Cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

export function langFromCookie(request: Request): Lang | null {
  const value = readCookie(request, COOKIE);
  return value === 'ko' || value === 'en' || value === 'ja' || value === 'zh-cn' ? value : null;
}

/** 국가 코드 → 언어. 확인할 수 없으면 영어. */
export function langFromCountry(country: string | null | undefined, request?: Request): Lang {
  const cf = request && 'cf' in request ? (request as unknown as { cf?: { country?: string } }).cf : undefined;
  const code = (country || cf?.country || '').toUpperCase();
  if (code === 'KR') return 'ko';
  if (code === 'JP') return 'ja';
  if (ZH_REGIONS.has(code)) return 'zh-cn';
  // XX = 알 수 없음, T1 = Tor. 둘 다 영어로 보낸다.
  return 'en';
}

/** `/` 진입인가? (끝 슬래시·index.html 허용) */
function isHomePath(pathname: string): boolean {
  return pathname === '/' || pathname === '/index.html';
}

function isExcluded(request: Request, url: URL): boolean {
  if (request.method !== 'GET' && request.method !== 'HEAD') return true;
  if (STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return true;
  if (STATIC_EXT.test(url.pathname)) return true;
  if (/\/(?:robots\.txt|sitemap[\w-]*\.xml|favicon\.ico)$/i.test(url.pathname)) return true;
  // 브라우저 프리페치·프리렌더는 사용자가 본 화면이 아니다
  const purpose = (request.headers.get('Sec-Purpose') || request.headers.get('Purpose') || '').toLowerCase();
  if (purpose.includes('prefetch') || purpose.includes('prerender')) return true;
  if (request.headers.get('X-Purpose')?.includes('preview')) return true;
  const ua = request.headers.get('User-Agent') || '';
  if (!ua || BOT.test(ua)) return true;
  return false;
}

interface PagesContext {
  request: Request;
  next: () => Promise<Response>;
}

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const { request, next } = context;
  const url = new URL(request.url);

  if (!isHomePath(url.pathname) || isExcluded(request, url)) return next();

  const cookieLang = langFromCookie(request);
  const target: Lang = cookieLang ?? langFromCountry(request.headers.get('CF-IPCountry'), request);
  const destination = HOME[target];

  // 같은 곳으로 보내면 루프가 된다 — 그대로 진행.
  if (destination === url.pathname) return next();

  const location = `${destination}${url.search}`;
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      'Cache-Control': 'private, no-store',
      Vary: 'CF-IPCountry, Cookie',
    },
  });
};
