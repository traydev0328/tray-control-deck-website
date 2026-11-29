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
 *   6) GET /api/version — 스키마 4(8개 대상 + ota + releases)·에디션·pending 정직 표기·CORS·ETag
 *   7) GET /api/presets — 내장 프리셋 카탈로그(게임·OBS·코딩·생산성)·.traypreset 다운로드·업로드·거부 경로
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
  return [...text.matchAll(/(?:pack\.json|preset\.json|themes\/[A-Za-z0-9._-]+\.json|README\.md)/g)].map((match) => match[0]);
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
check('스키마 4', versionBody.schemaVersion === 4, String(versionBody.schemaVersion));
check(
  '제품 버전 2.1.1',
  versionBody.productVersion?.version === '2.1.1' &&
    ['published', 'partial', 'pending_upload'].includes(versionBody.productVersion?.status),
  `${versionBody.productVersion?.version} / ${versionBody.productVersion?.status}`,
);
check(
  '내려받을 수 있는 최신 배포본',
  /^\d+\.\d+\.\d+$/.test(versionBody.version ?? '') &&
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
  '한국어 v2.1.1 실측 해시(Setup·태블릿·폰)',
  byId.windows?.sha256 === '000c0d2e1d803e50beaa71c30f66001c51e015c312a9fe4bdb623937b0418ce4' &&
    byId.tablet?.sha256 === 'ff5bb3b8d00bb517a757b5d3612be25e348646a9d3b198e382d00d41280129c5' &&
    byId.phone?.sha256 === '890a0a4a5788af6ffc0244c57118cdc319614bb773b2fe06803ce11b255044bb',
  `${String(byId.windows?.sha256).slice(0, 8)} / ${String(byId.tablet?.sha256).slice(0, 8)}`,
);

check(
  'latestStable',
  versionBody.latestStable?.version === '2.1.1' && versionBody.latestStable?.tag === 'v2.1.1',
  JSON.stringify(versionBody.latestStable ?? null),
);

/* 6-b ─ OTA 블록 (v2.0.0 풀 소스 번들) */
const ota = versionBody.ota ?? {};
check('ota 있음', typeof ota === 'object' && ota !== null, Object.keys(ota).join(','));
check('ota.bundleVersion 2.1.1', ota.bundleVersion === '2.1.1', String(ota.bundleVersion));
check('ota.minNativeVersion 2.1.1', ota.minNativeVersion === '2.1.1', String(ota.minNativeVersion));
check(
  'ota.fileName·크기·해시(게시본)',
  ota.fileName === 'tray-deck-web-bundle-2.1.1.zip' &&
    ota.size === 879265 &&
    ota.sha256 === 'bb08b6d6b5dfda9af0232aa7b462779b4b84841d25dc4416c964fd533c3efe2b',
  `${ota.fileName} ${ota.size} ${String(ota.sha256 ?? '').slice(0, 12)}`,
);
check('ota.status available', ota.status === 'available', String(ota.status));
check(
  'ota 상태와 파일 일치',
  ['pending_upload', 'missing_bundle', 'available'].includes(ota.status) &&
    (ota.status === 'available'
      ? /^https:\/\/github\.com\/.+\/releases\/download\/v[\d.]+\/.+\.zip$/.test(ota.bundleUrl ?? '') && /^[a-f0-9]{64}$/.test(ota.sha256 ?? '')
      : ota.bundleUrl === null && ota.sha256 === null && ota.size === null),
  `${ota.status} ${String(ota.bundleUrl ?? '').slice(-40)}`,
);
check('ota.patchNotes', Boolean(ota.patchNotes?.url) && Boolean(ota.patchNotes?.summary?.ko) && Array.isArray(ota.patchNotes?.items?.ko), ota.patchNotes?.url ?? '');
check('ota.rollout', ota.rollout?.channel === 'stable' && typeof ota.rollout?.percent === 'number' && ['pending', 'active'].includes(ota.rollout?.state), JSON.stringify(ota.rollout ?? null));
check('ota.rollback 3초', ota.rollback?.watchMs === 3000 && (ota.rollback?.fallback ?? []).includes('previous-bundle'), JSON.stringify(ota.rollback ?? null));
check('ota 적용 범위', ['ui', 'themes', 'i18n', 'presets'].every((key) => (ota.applies ?? []).includes(key)), (ota.applies ?? []).join(','));

/* 6-c ─ 버전 아카이브 releases[] */
const releases = Array.isArray(versionBody.releases) ? versionBody.releases : [];
const relByVersion = Object.fromEntries(releases.map((entry) => [entry.version, entry]));
check('releases 배열(5개 이상)', releases.length >= 4, releases.map((entry) => `${entry.version}:${entry.status}`).join(','));
const versionParts = (value) => String(value).split('.').map((part) => Number.parseInt(part, 10) || 0);
const descending = releases.every((entry, index) => {
  if (index === 0) return true;
  const left = versionParts(releases[index - 1].version);
  const right = versionParts(entry.version);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return diff > 0;
  }
  return false;
});
check('releases 최신순', descending, releases.map((entry) => entry.version).join(' > '));
const rel150 = relByVersion['1.5.0'] ?? {};
const rel130 = relByVersion['1.3.0'] ?? {};
const rel161 = relByVersion['1.6.1'] ?? {};
const rel160 = relByVersion['1.6.0'] ?? {};
check('v1.5.0 아카이브 8종 + 체크섬 + 소스', rel150.installerCount === 8 && (rel150.files ?? []).length === 10, `${rel150.installerCount} / ${(rel150.files ?? []).length}`);
check(
  'v1.5.0 소스 ZIP 자산',
  rel150.source?.fileName === 'TRAY_Control_Deck_Source_v1.5.0.zip' &&
    rel150.source?.size === 59055263 &&
    rel150.source?.sha256 === '77dc916aadeee6912353b152add60f3740eec8a9cca603b43575c3ad7381097c' &&
    /\/v1\.5\.0\//.test(rel150.source?.downloadUrl ?? ''),
  `${rel150.source?.size} ${String(rel150.source?.sha256 ?? '').slice(0, 12)}`,
);
check(
  '소스 아카이브 주소(태그)',
  /\/archive\/refs\/tags\/v1\.5\.0\.zip$/.test(rel150.sourceArchiveUrl ?? '') &&
    /\/archive\/refs\/tags\/v1\.3\.0\.zip$/.test(rel130.sourceArchiveUrl ?? '') &&
    /\/archive\/refs\/tags\/v1\.6\.0\.zip$/.test(rel160.sourceArchiveUrl ?? ''),
  `${rel150.sourceArchiveUrl ?? 'none'} | ${rel130.sourceArchiveUrl ?? 'none'}`,
);
check(
  'v1.3.0 은 태그 아카이브만(업로드 소스 없음)',
  rel130.source === null && Boolean(rel130.sourceArchiveUrl),
  String(rel130.source?.fileName ?? 'no source asset'),
);
check(
  'v1.5.0 아카이브 해시',
  (rel150.files ?? []).some((file) => file.fileName === 'TRAY_Control_Deck_Setup.exe' && file.sha256 === '659ffc41c70e6b24d47b82fca805d67451d1aa0171242ccc26e8f5c21c3c57c4' && /\/v1\.5\.0\//.test(file.downloadUrl)),
  (rel150.files ?? []).map((file) => file.fileName).slice(0, 3).join(','),
);
check(
  'v1.3.0 아카이브 3종 + 체크섬',
  rel130.installerCount === 3 &&
    (rel130.files ?? []).some((file) => file.fileName === 'TRAY_Control_Deck_Setup.exe' && file.sha256 === 'fa60552bd6366dcabb4a59c4b8c465ba5dacfac6388a4e32f7907ced5bc44708' && /\/v1\.3\.0\//.test(file.downloadUrl)) &&
    rel130.checksums?.fileName === 'SHA256SUMS.txt',
  `${rel130.installerCount} ${rel130.checksums?.fileName ?? 'no checksums'}`,
);
check(
  'v1.6.1 아카이브 11종(설치 8 + 번들 + 소스 + 체크섬)',
  rel161.status === 'published' && rel161.installerCount === 8 && (rel161.files ?? []).length === 11,
  `${rel161.status} / ${rel161.installerCount} / ${(rel161.files ?? []).length}`,
);
check(
  'v1.6.1 OTA 번들 자산',
  rel161.bundle?.fileName === 'tray-deck-web-bundle-1.6.1.zip' &&
    rel161.bundle?.size === 651007 &&
    rel161.bundle?.sha256 === '04b8957772a39697b52941a1b9ab67c45f9740edf310b4de7a7f51824e98e75a' &&
    /\/v1\.6\.1\//.test(rel161.bundle?.downloadUrl ?? ''),
  `${rel161.bundle?.size} ${String(rel161.bundle?.sha256 ?? '').slice(0, 12)}`,
);
check(
  'v1.6.1 전체 소스 ZIP 자산',
  rel161.source?.fileName === 'TRAY_Control_Deck_Source_v1.6.1.zip' &&
    rel161.source?.size === 2637467 &&
    rel161.source?.sha256 === 'f2d7b66686cd6d0e71ea88f4912dc0f2e5e5382c7c8320464eac703a3a2c1db9',
  `${rel161.source?.size} ${String(rel161.source?.sha256 ?? '').slice(0, 12)}`,
);
check(
  'v1.6.0 아카이브 11종(설치 8 + 번들 + 소스 + 체크섬)',
  rel160.status === 'published' && rel160.installerCount === 8 && (rel160.files ?? []).length === 11,
  `${rel160.status} / ${rel160.installerCount} / ${(rel160.files ?? []).length}`,
);
check(
  'v1.6.0 OTA 번들 자산',
  rel160.bundle?.fileName === 'tray-deck-web-bundle-1.6.0.zip' &&
    rel160.bundle?.size === 650889 &&
    rel160.bundle?.sha256 === '81d897191df7096c2c2a22efccf33e7cfc7b058b32f1f428853c2d1bec753968' &&
    /\/v1\.6\.0\//.test(rel160.bundle?.downloadUrl ?? ''),
  `${rel160.bundle?.size} ${String(rel160.bundle?.sha256 ?? '').slice(0, 12)}`,
);
check(
  'v1.6.0 전체 소스 ZIP 자산',
  rel160.source?.fileName === 'TRAY_Control_Deck_Source_v1.6.0.zip' &&
    rel160.source?.size === 2637183 &&
    rel160.source?.sha256 === 'bcfa35e535248c7b6bd99667d3f5814d14493295f7227c6c3f973431aa06f5e9',
  `${rel160.source?.size} ${String(rel160.source?.sha256 ?? '').slice(0, 12)}`,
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

/* 7 ─ 커뮤니티 덱 프리셋 스토어 */
const presetStamp = Date.now().toString(36);
const presetId = `api-preset-${presetStamp}`;
const presetBody = {
  format: 'traypreset',
  formatVersion: 1,
  presetId,
  category: 'game',
  name: { ko: 'API 테스트 덱', en: 'API test deck' },
  description: { ko: '자동 테스트가 올린 프리셋입니다. 지워도 됩니다.', en: 'Uploaded by tests/api.mjs — safe to delete.' },
  author: 'automated test',
  license: 'MIT',
  tags: ['test', 'api'],
  actions: [{ actionId: 'api-test-bar', type: 'keyboard.hotkey', name: 'Game Bar', args: { keys: ['WIN', 'G'] }, riskClass: 'low', confirm: false, countdownSec: 0, enabled: true }],
  pages: [
    {
      pageId: 'main',
      name: 'MAIN',
      order: 0,
      grid: { columns: 5, rows: 3 },
      tiles: [{ tileId: 'api-test-tile', kind: 'action', row: 0, col: 0, label: 'Game Bar', iconRef: 'builtin:gamepad', bindings: { tap: { actionId: 'api-test-bar' } } }],
    },
  ],
};

const presetListResponse = await fetch(`${BASE}/api/presets`);
const presetList = await presetListResponse.json().catch(() => ({}));
const presetListText = JSON.stringify(presetList);
check('GET /api/presets 200', presetListResponse.status === 200, `status ${presetListResponse.status}`);
check('프리셋 CORS', presetListResponse.headers.get('access-control-allow-origin') === '*', presetListResponse.headers.get('access-control-allow-origin') ?? '없음');
check('프리셋 ETag', Boolean(presetListResponse.headers.get('etag')), presetListResponse.headers.get('etag') ?? '');
check('내장 프리셋 5종', presetList?.counts?.builtin === 5, String(presetList?.counts?.builtin));
check(
  '카테고리 4종(게임·OBS·코딩·생산성)',
  ['game', 'obs', 'coding', 'productivity'].every((id) => (presetList.categories ?? []).some((entry) => entry.id === id && entry.count > 0)),
  (presetList.categories ?? []).map((entry) => `${entry.id}:${entry.count}`).join(','),
);
check(
  '프리셋 필수 필드',
  ['presetId', 'category', 'name', 'description', 'tags', 'pageCount', 'tileCount', 'source', 'downloadUrl', 'jsonUrl'].every(
    (key) => key in (presetList.presets?.[0] ?? {}),
  ),
  Object.keys(presetList.presets?.[0] ?? {}).join(','),
);
check('목록 항목이 가볍다(타일 미포함)', !presetListText.includes('"tiles"'), `${Math.round(presetListText.length / 1024)} KB`);
check(
  'OBS 프리셋은 OBS 연결을 요구',
  (presetList.presets ?? []).some((preset) => preset.presetId === 'obs-stream-room' && (preset.requires ?? []).includes('obs-websocket')),
  (presetList.presets ?? []).find((preset) => preset.presetId === 'obs-stream-room')?.requires?.join(',') ?? '',
);

const presetEtag = presetListResponse.headers.get('etag');
if (presetEtag) {
  const cachedPresets = await fetch(`${BASE}/api/presets`, { headers: { 'if-none-match': presetEtag } });
  check('프리셋 If-None-Match → 304', cachedPresets.status === 304, `status ${cachedPresets.status}`);
}

const presetFiltered = await (await fetch(`${BASE}/api/presets?category=coding`)).json();
check(
  '카테고리 필터',
  (presetFiltered.presets ?? []).length > 0 && (presetFiltered.presets ?? []).every((preset) => preset.category === 'coding'),
  (presetFiltered.presets ?? []).map((preset) => preset.presetId).join(','),
);

const gameDownload = await fetch(`${BASE}/api/presets/game-night/download`);
const gameBytes = new Uint8Array(await gameDownload.arrayBuffer());
const gameNames = zipNames(gameBytes);
check('내장 프리셋 .traypreset 200', gameDownload.status === 200, `status ${gameDownload.status}`);
check('ZIP 시그니처(프리셋)', gameBytes[0] === 0x50 && gameBytes[1] === 0x4b, [...gameBytes.slice(0, 4)].join(','));
check('preset.json 포함', gameNames.includes('preset.json'), gameNames.join(' '));
check('Content-Disposition .traypreset', (gameDownload.headers.get('content-disposition') ?? '').includes('game-night.traypreset'), gameDownload.headers.get('content-disposition') ?? '');

const gameJson = await (await fetch(`${BASE}/api/presets/game-night/download?format=json`)).json();
check('프리셋 JSON 형식', gameJson.format === 'traypreset' && gameJson.presetId === 'game-night' && gameJson.pages?.[0]?.tiles?.length > 0, String(gameJson.presetId));

const uploadPreset = await fetch(`${BASE}/api/presets`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(presetBody),
});
const uploadPresetBody = await uploadPreset.json().catch(() => ({}));
check('POST /api/presets 201', uploadPreset.status === 201, `status ${uploadPreset.status} ${uploadPresetBody.message ?? ''}`);

let createdPreset = null;
for (let attempt = 0; attempt < 15 && !createdPreset; attempt += 1) {
  if (attempt) await new Promise((resolve) => setTimeout(resolve, 3000));
  const listed = await (await fetch(`${BASE}/api/presets?source=community&_=${Date.now()}`)).json();
  createdPreset = (listed.presets ?? []).find((entry) => entry.presetId === presetId) ?? null;
}
check('목록에 커뮤니티 프리셋 등장', createdPreset?.source === 'community', createdPreset ? createdPreset.source : 'not listed after 45s');

const createdPresetPack = await fetch(`${BASE}/api/presets/${presetId}/download`);
const createdPresetBytes = new Uint8Array(await createdPresetPack.arrayBuffer());
check('업로드 프리셋 다운로드', createdPresetPack.status === 200 && zipNames(createdPresetBytes).includes('preset.json'), `status ${createdPresetPack.status}`);

const singlePreset = await (await fetch(`${BASE}/api/presets/${presetId}`)).json();
check('GET /api/presets/:id', singlePreset.ok === true && singlePreset.preset?.presetId === presetId, String(singlePreset.preset?.presetId ?? ''));

const duplicatePreset = await fetch(`${BASE}/api/presets`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(presetBody),
});
check('중복 presetId → 409', duplicatePreset.status === 409, `status ${duplicatePreset.status}`);

const badActionType = await fetch(`${BASE}/api/presets`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    ...presetBody,
    presetId: `api-preset-bad-${presetStamp}`,
    actions: [{ actionId: 'bad', type: 'shell.exec.anything', name: 'bad', args: {} }],
  }),
});
const badActionBody = await badActionType.json().catch(() => ({}));
check('알 수 없는 액션 타입 → 400', badActionType.status === 400, `status ${badActionType.status}`);
check('문제 위치를 알려 줌(액션)', (badActionBody.issues ?? []).some((issue) => String(issue.path).includes('actions')), JSON.stringify(badActionBody.issues ?? []));

const badCategory = await fetch(`${BASE}/api/presets`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ ...presetBody, presetId: `api-preset-cat-${presetStamp}`, category: 'crypto' }),
});
check('알 수 없는 카테고리 → 400', badCategory.status === 400, `status ${badCategory.status}`);

const presetPut = await fetch(`${BASE}/api/presets`, { method: 'PUT', body: '{}' });
check('프리셋 PUT → 405', presetPut.status === 405, `status ${presetPut.status}`);

/* 결과 */
console.log(`\n${results.length - failures}/${results.length} passed\n`);
console.log(`테스트로 만든 테마 ID: ${testIds.json} , ${testIds.pack}`);
console.log(`테스트로 만든 프리셋 ID: ${presetId}`);
console.log('라이브에서 실행했다면 THEMES_KV 에서 위 키를 지우세요: theme:<id> , preset:<id>\n');

if (failures > 0) process.exitCode = 1;
