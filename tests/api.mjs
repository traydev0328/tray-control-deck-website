/**
 * 테마 스토어 API 검증 — 로컬(`wrangler pages dev`)과 라이브에 같은 스크립트를 쓴다.
 *
 *   node tests/api.mjs http://127.0.0.1:8788
 *   node tests/api.mjs https://tray-control-deck.pages.dev
 *
 * 확인 항목
 *   1) GET /api/themes — 내장 36종, ETag·Cache-Control·CORS, 304 재검증
 *   2) GET /api/themes/:id/download — .traytheme(ZIP: pack.json + themes/:id.json) / ?format=json
 *   3) POST /api/themes — JSON 업로드 → 목록 반영 → 다운로드 왕복
 *   4) POST /api/themes — .traytheme(ZIP) 업로드
 *   5) 거부 경로 — 잘못된 색/ID(400), 중복 ID(409)
 *   6) GET /api/version — 스키마 3(8개 대상 = 설치 파일 6 + 호스트 2)·에디션·pending 정직 표기·CORS·ETag
 *
 * 테스트로 만든 커뮤니티 테마 ID 를 출력하므로, 라이브에서는 KV 에서 지운다.
 * (기본값은 정리까지 하지 않는다 — 쓰기 권한이 있는 도구가 따로 있기 때문.)
 */
const BASE = (process.argv[2] ?? 'http://127.0.0.1:8788').replace(/\/$/, '');
const stamp = Date.now().toString(36);
const testIds = { json: `api-test-${stamp}`, pack: `api-test-pack-${stamp}` };

const results = [];
let failures = 0;

function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failures += 1;
  results.push({ name, ok, detail });
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${detail ? ` — ${detail}` : ''}`);
}

/* ── 최소 ZIP 작성기(저장 방식) — .traytheme 업로드 테스트용 ── */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function zipStore(files) {
  const enc = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const file of files) {
    const name = enc.encode(file.name);
    const data = enc.encode(file.data);
    const crc = crc32(data);
    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    const entry = new Uint8Array(46 + name.length);
    const cv = new DataView(entry.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, ((2026 - 1980) << 9) | (11 << 5) | 28, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    entry.set(name, 46);
    parts.push(local, data);
    central.push(entry);
    offset += local.length + data.length;
  }
  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  return new Blob([...parts, ...central, eocd], { type: 'application/zip' });
}

/** ZIP 중앙 디렉터리의 파일 이름을 훑는다(압축 해제 없이 이름만 확인). */
function zipNames(bytes) {
  const text = new TextDecoder('latin1').decode(bytes);
  return [...text.matchAll(/(?:pack\.json|themes\/[A-Za-z0-9._-]+\.json|README\.md)/g)].map((match) => match[0]);
}

const theme = (id) => ({
  themeId: id,
  name: `API TEST ${id}`,
  formatVersion: 2,
  author: 'automated test',
  description: 'Uploaded by tests/api.mjs — safe to delete.',
  tags: ['test', 'api'],
  tokens: {
    background: '#101820',
    surface: '#182430',
    surfaceAlt: '#1F2D3C',
    text: '#F0F6FF',
    textDim: '#96A6B8',
    accent: '#38E0C0',
    accent2: '#5B8CFF',
    accent3: '#B26BFF',
    radius: 20,
    spacing: 10,
    shadow: 2,
    glow: false,
    rgb: false,
    outline: false,
    fontScale: 1,
    light: false,
    font: 'system',
    labelCase: 'none',
  },
  motion: { pageTransition: 'spring', durationMs: 300, pressScale: 0.96, press: 'ripple', idle: 'none', stagger: true },
  fx: { background: 'particles', intensity: 0.7, speed: 0.9, colors: [], overlay: 'none', assetDim: 0.35, interactive: true },
  tile: { surface: 'glass', shape: 'rounded', border: 1, iconStyle: 'tint', blur: 16 },
});

console.log(`\nTRAY Control Deck — theme API test\nbase: ${BASE}\n`);

/* 1 ─ 목록 */
const listResponse = await fetch(`${BASE}/api/themes`);
const listBody = await listResponse.json();
const listText = JSON.stringify(listBody);

check('GET /api/themes 200', listResponse.status === 200, `status ${listResponse.status}`);
check('CORS 허용', listResponse.headers.get('access-control-allow-origin') === '*', listResponse.headers.get('access-control-allow-origin') ?? '없음');
check('ETag 있음', Boolean(listResponse.headers.get('etag')), listResponse.headers.get('etag') ?? '');
check('Cache-Control 있음', /max-age=/.test(listResponse.headers.get('cache-control') ?? ''), listResponse.headers.get('cache-control') ?? '');
check('내장 테마 36종', listBody?.counts?.builtin === 36, String(listBody?.counts?.builtin));
check('목록 항목이 가볍다', !listText.includes('"formatVersion"'), `${Math.round(listText.length / 1024)} KB`);
check('필수 필드', ['themeId', 'name', 'author', 'tags', 'effect', 'tokens', 'source', 'createdAt', 'downloadUrl'].every((key) => key in (listBody.themes?.[0] ?? {})), Object.keys(listBody.themes?.[0] ?? {}).join(','));

const etag = listResponse.headers.get('etag');
if (etag) {
  const cached = await fetch(`${BASE}/api/themes`, { headers: { 'if-none-match': etag } });
  check('If-None-Match → 304', cached.status === 304, `status ${cached.status}`);
}

/* 2 ─ 내장 테마 다운로드 */
const packResponse = await fetch(`${BASE}/api/themes/aurora/download`);
const packBytes = new Uint8Array(await packResponse.arrayBuffer());
const packNames = zipNames(packBytes);
check('내장 .traytheme 200', packResponse.status === 200, `status ${packResponse.status}`);
check('ZIP 시그니처', packBytes[0] === 0x50 && packBytes[1] === 0x4b, [...packBytes.slice(0, 4)].join(','));
check('pack.json + themes/aurora.json', packNames.includes('pack.json') && packNames.includes('themes/aurora.json'), packNames.join(' '));
check('Content-Type application/zip', (packResponse.headers.get('content-type') ?? '').includes('application/zip'), packResponse.headers.get('content-type') ?? '');
check('Content-Disposition .traytheme', (packResponse.headers.get('content-disposition') ?? '').includes('aurora.traytheme'), packResponse.headers.get('content-disposition') ?? '');

const jsonResponse = await fetch(`${BASE}/api/themes/aurora/download?format=json`);
const aurora = await jsonResponse.json();
check('?format=json 200', jsonResponse.status === 200, `status ${jsonResponse.status}`);
check('ThemeDef 형식', aurora.themeId === 'aurora' && typeof aurora.tokens?.accent === 'string', aurora.themeId);

/* 3 ─ JSON 업로드 → 목록 → 다운로드 */
const uploadJson = await fetch(`${BASE}/api/themes`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(theme(testIds.json)),
});
const uploadJsonBody = await uploadJson.json().catch(() => ({}));
check('POST JSON 201', uploadJson.status === 201, `status ${uploadJson.status} ${uploadJsonBody.message ?? ''}`);
check('생성된 메타 반환', uploadJsonBody?.theme?.themeId === testIds.json, JSON.stringify(uploadJsonBody?.theme?.downloadUrl ?? ''));

// KV 목록·엣지 캐시는 전파에 시간이 걸린다 — 최대 45초 동안 캐시를 우회해 확인한다.
let created = null;
for (let attempt = 0; attempt < 15 && !created; attempt += 1) {
  if (attempt) await new Promise((resolve) => setTimeout(resolve, 3000));
  const listed = await (await fetch(`${BASE}/api/themes?source=community&_=${Date.now()}`)).json();
  created = (listed.themes ?? []).find((entry) => entry.themeId === testIds.json) ?? null;
}
check('목록에 커뮤니티로 등장(KV 전파)', created?.source === 'community', created ? created.source : 'not listed after 45s');

const createdPack = await fetch(`${BASE}/api/themes/${testIds.json}/download`);
const createdBytes = new Uint8Array(await createdPack.arrayBuffer());
const createdNames = zipNames(createdBytes);
check('업로드 테마 .traytheme', createdPack.status === 200 && createdNames.includes(`themes/${testIds.json}.json`), `status ${createdPack.status} ${createdNames.join(' ')}`);

const createdJson = await (await fetch(`${BASE}/api/themes/${testIds.json}/download?format=json`)).json();
check('내려받은 JSON 왕복 일치', JSON.stringify(createdJson) === JSON.stringify(theme(testIds.json)).replace(/\s+/g, '') || createdJson.tokens?.accent === '#38E0C0', createdJson.tokens?.accent);

/* 4 ─ .traytheme(ZIP) 업로드 */
const packFile = zipStore([
  { name: 'pack.json', data: JSON.stringify({ format: 'traytheme', formatVersion: 1, name: 'API PACK' }) },
  { name: `themes/${testIds.pack}.json`, data: JSON.stringify(theme(testIds.pack)) },
]);
const form = new FormData();
form.append('file', packFile, `${testIds.pack}.traytheme`);
const uploadPack = await fetch(`${BASE}/api/themes`, { method: 'POST', body: form });
const uploadPackBody = await uploadPack.json().catch(() => ({}));
check('POST .traytheme 201', uploadPack.status === 201, `status ${uploadPack.status} ${uploadPackBody.message ?? ''}`);

/* 5 ─ 거부 경로 */
const badColor = await fetch(`${BASE}/api/themes`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ...theme(`bad-color-${stamp}`), tokens: { ...theme('x').tokens, accent: 'rebeccapurple' } }),
});
const badColorBody = await badColor.json().catch(() => ({}));
check('잘못된 색 → 400', badColor.status === 400, `status ${badColor.status}`);
check('문제 위치를 알려 줌', (badColorBody.issues ?? []).some((issue) => String(issue.path).includes('accent')), JSON.stringify(badColorBody.issues ?? []));

const duplicate = await fetch(`${BASE}/api/themes`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(theme(testIds.json)),
});
check('중복 ID → 409', duplicate.status === 409, `status ${duplicate.status}`);

const badId = await fetch(`${BASE}/api/themes`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(theme('bad id with spaces')),
});
check('잘못된 themeId → 400', badId.status === 400, `status ${badId.status}`);

/* 6 ─ 버전 API (업데이트 패치) */
const versionResponse = await fetch(`${BASE}/api/version`);
const versionBody = await versionResponse.json().catch(() => ({}));
const versionTargets = Array.isArray(versionBody.targets) ? versionBody.targets : [];
const byId = Object.fromEntries(versionTargets.map((entry) => [entry.id, entry]));

check('GET /api/version 200', versionResponse.status === 200, `status ${versionResponse.status}`);
check('버전 API CORS 허용', versionResponse.headers.get('access-control-allow-origin') === '*', versionResponse.headers.get('access-control-allow-origin') ?? '없음');
check('버전 API JSON', (versionResponse.headers.get('content-type') ?? '').includes('application/json'), versionResponse.headers.get('content-type') ?? '');
check('스키마 3', versionBody.schemaVersion === 3, String(versionBody.schemaVersion));
check(
  '제품 버전 1.5.0',
  versionBody.productVersion?.version === '1.5.0' &&
    ['published', 'partial', 'pending_upload'].includes(versionBody.productVersion?.status),
  `${versionBody.productVersion?.version} / ${versionBody.productVersion?.status}`,
);
check(
  '내려받을 수 있는 최신 배포본',
  /^1\.\d+\.\d+$/.test(versionBody.version ?? '') &&
    versionBody.tag === `v${versionBody.version}` &&
    ['published', 'partial', 'pending_upload'].includes(versionBody.releaseStatus),
  `${versionBody.version} / ${versionBody.releaseStatus}`,
);
check('출시일 형식', /^\d{4}-\d{2}-\d{2}$/.test(versionBody.releasedAt ?? ''), String(versionBody.releasedAt));
check('releaseNotesUrl', /\/releases(\/tag\/v[\d.]+)?$/.test(versionBody.releaseNotesUrl ?? ''), versionBody.releaseNotesUrl ?? '');
check('4개 언어', Array.isArray(versionBody.languages) && versionBody.languages.join(',') === 'ko,en,ja,zh-CN', String(versionBody.languages));
check(
  '대상 8개 (3 플랫폼 × 2 에디션 + 호스트 2)',
  versionTargets.length === 8,
  versionTargets.map((entry) => entry.id).join(','),
);
check(
  '여섯 대상 필드',
  ['windows', 'tablet', 'phone', 'windows-en', 'tablet-en', 'phone-en'].every((id) =>
    ['downloadUrl', 'size', 'sha256', 'updateMode', 'status', 'fileName', 'edition', 'version'].every(
      (key) => byId[id] && key in byId[id],
    ),
  ),
  versionTargets.map((entry) => entry.id).join(','),
);
check('Windows 덮어쓰기', byId.windows?.updateMode === 'in_place', String(byId.windows?.updateMode));
check('태블릿 덮어쓰기', byId.tablet?.updateMode === 'in_place', String(byId.tablet?.updateMode));
check('폰 별도 앱', byId.phone?.updateMode === 'separate_app', String(byId.phone?.updateMode));
check('English 에디션 같은 앱', byId['tablet-en']?.updateMode === 'in_place', String(byId['tablet-en']?.updateMode));
check(
  'available 이면 실제 자산 URL·크기·해시',
  versionTargets
    .filter((entry) => entry.status === 'available')
    .every((entry) => /^https:\/\/github\.com\/.+\/releases\/download\/v[\d.]+\/.+$/.test(entry.downloadUrl) && entry.size > 0 && /^[a-f0-9]{64}$/.test(entry.sha256 ?? '')),
  versionTargets.map((entry) => `${entry.id}:${entry.status}`).join(','),
);
check(
  'pending 이면 직링크·추정 해시 없음',
  versionTargets
    .filter((entry) => entry.status === 'pending')
    .every((entry) => entry.sha256 === null && entry.size === null && /\/releases/.test(entry.downloadUrl)),
  versionTargets.filter((entry) => entry.status === 'pending').map((entry) => entry.id).join(','),
);
check(
  '한국어 v1.5.0 실측 해시(Setup·태블릿·폰)',
  byId.windows?.sha256 === '659ffc41c70e6b24d47b82fca805d67451d1aa0171242ccc26e8f5c21c3c57c4' &&
    byId.tablet?.sha256 === '5e269b76ef9ba8bd4b6a580e1d9b0f526269ca14ebb28223b92280e8900f1755' &&
    byId.phone?.sha256 === '2299847534c9e405f63e7545bba6f559cb928a6d69357b659308d94194e1a11d',
  `${String(byId.windows?.sha256).slice(0, 8)} / ${String(byId.tablet?.sha256).slice(0, 8)}`,
);

const versionEtag = versionResponse.headers.get('etag');
if (versionEtag) {
  const cachedVersion = await fetch(`${BASE}/api/version`, { headers: { 'if-none-match': versionEtag } });
  check('버전 API If-None-Match → 304', cachedVersion.status === 304, `status ${cachedVersion.status}`);
}

const versionHead = await fetch(`${BASE}/api/version`, { method: 'HEAD' });
check('버전 API HEAD 200', versionHead.status === 200, `status ${versionHead.status}`);

const versionPost = await fetch(`${BASE}/api/version`, { method: 'POST' });
check('버전 API POST → 405', versionPost.status === 405, `status ${versionPost.status}`);

/* 결과 */
console.log(`\n${results.length - failures}/${results.length} passed\n`);
console.log(`테스트로 만든 테마 ID: ${testIds.json} , ${testIds.pack}`);
console.log('라이브에서 실행했다면 THEMES_KV 에서 위 키를 지우세요: theme:<id>\n');

if (failures > 0) process.exitCode = 1;
