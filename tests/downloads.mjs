/**
 * 배포 파일 실제 검증 — 사이트가 안내하는 세 파일을 직접 내려받아 크기·SHA-256을 대조한다.
 *
 *   node tests/downloads.mjs https://tray-control-deck.pages.dev
 *
 * 확인 항목
 *   1) GET /api/version — 제품 버전 1.5.0, 내려받을 수 있는 배포본, 6개 대상의 downloadUrl/size/sha256/status
 *   2) /downloads·/en/downloads·/changelog 가 v1.5.0·v1.4.0·v1.3.0 과 6개 파일 이름·해시 앞 12자리를 보여 주는지
 *   3) 세 downloadUrl 을 실제로 내려받아 HTTP 200 · Content-Length · SHA-256 · 파일 이름 일치
 *
 * GitHub Releases 를 직접 내려받으므로 실제 네트워크를 쓴다(약 72 MB).
 */
import { createHash } from 'node:crypto';

const BASE = (process.argv[2] ?? 'https://tray-control-deck.pages.dev').replace(/\/$/, '');
const results = [];
let failures = 0;

function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failures += 1;
  results.push({ name, ok, detail });
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${detail ? ` — ${detail}` : ''}`);
}

const EXPECTED = {
  windows: {
    fileName: 'TRAY_Control_Deck_Setup.exe',
    size: 66040442,
    sha256: 'fa60552bd6366dcabb4a59c4b8c465ba5dacfac6388a4e32f7907ced5bc44708',
    updateMode: 'in_place',
  },
  tablet: {
    fileName: 'TRAY_Control_Deck_Tablet.apk',
    size: 3338570,
    sha256: 'e620cb39a2f8f300e7553c2542820d252a2703ae8a3192aaf53b6952e35c713f',
    updateMode: 'in_place',
  },
  phone: {
    fileName: 'TRAY_Control_Deck_Phone.apk',
    size: 3338578,
    sha256: '6eb62747b2457754b0d4fe60e0664e489214f580a550b3e3e2f8d91e10f4d138',
    updateMode: 'separate_app',
  },
};

console.log(`\nTRAY Control Deck — real download verification\nbase: ${BASE}\n`);

/* 1 ─ /api/version */
const versionResponse = await fetch(`${BASE}/api/version`);
const version = await versionResponse.json().catch(() => ({}));
const targets = Array.isArray(version.targets) ? version.targets : [];
const byId = Object.fromEntries(targets.map((entry) => [entry.id, entry]));

check('GET /api/version 200', versionResponse.status === 200, `status ${versionResponse.status}`);
check('제품 버전 1.5.0', version.productVersion?.version === '1.5.0', String(version.productVersion?.version));
check(
  '내려받을 수 있는 배포본',
  /^1\.\d+\.\d+$/.test(version.version ?? '') && version.tag === `v${version.version}`,
  `${version.version}/${version.tag}`,
);
check('releasedAt 2026-11-28', version.releasedAt === '2026-11-28', String(version.releasedAt));
check('6개 대상', targets.length === 6, targets.map((entry) => entry.id).join(','));
check(
  'English 에디션 대기 표기',
  ['windows-en', 'tablet-en', 'phone-en'].every(
    (id) => byId[id] && (byId[id].status === 'available' ? /^[a-f0-9]{64}$/.test(byId[id].sha256 ?? '') : byId[id].sha256 === null),
  ),
  ['windows-en', 'tablet-en', 'phone-en'].map((id) => `${id}:${byId[id]?.status}`).join(','),
);

for (const id of Object.keys(EXPECTED)) {
  const expected = EXPECTED[id];
  const entry = byId[id] ?? {};
  check(
    `${id} 메타`,
    entry.size === expected.size &&
      entry.sha256 === expected.sha256 &&
      entry.updateMode === expected.updateMode &&
      String(entry.downloadUrl).endsWith(`/v1.3.0/${expected.fileName}`),
    `${entry.size} ${String(entry.sha256).slice(0, 12)} ${entry.updateMode}`,
  );
}

/* 2 ─ 페이지 표기 */
for (const path of ['/downloads/', '/en/downloads/', '/downloads', '/en/downloads']) {
  const page = await fetch(`${BASE}${path}`);
  const html = await page.text();
  const codes = ['fa60552bd636', 'e620cb39a2f8', '6eb62747b245'];
  const links = [
    'TRAY_Control_Deck_Setup.exe',
    'TRAY_Control_Deck_Setup_EN.exe',
    'TRAY_Control_Deck_Tablet.apk',
    'TRAY_Control_Deck_Tablet_EN.apk',
    'TRAY_Control_Deck_Phone.apk',
    'TRAY_Control_Deck_Phone_EN.apk',
  ];
  const ok =
    page.status === 200 &&
    html.includes('v1.5.0') &&
    html.includes('v1.3.0') &&
    codes.every((code) => html.includes(code)) &&
    links.every((name) => html.includes(name)) &&
    html.includes('/api/version');
  check(`${path} 표기`, ok, `status ${page.status}`);
}

const changelog = await (await fetch(`${BASE}/changelog/`)).text();
check(
  '변경 기록 v1.5.0·v1.4.0·v1.3.0',
  ['v1.5.0', 'v1.4.0', 'v1.3.0'].every((tag) => changelog.includes(tag)),
  ['v1.5.0', 'v1.4.0', 'v1.3.0'].map((tag) => `${tag}:${changelog.includes(tag)}`).join(' '),
);
check('변경 기록 v1.5.0 6종 자산 이름', changelog.includes('TRAY_Control_Deck_Setup_EN.exe') && changelog.includes('TRAY_Control_Deck_Phone_EN.apk'));
check('변경 기록 v1.3.0 해시', changelog.includes('fa60552bd6366dcabb4a59c4b8c465ba5dacfac6388a4e32f7907ced5bc44708'));

/* 3 ─ 실제 파일 */
for (const [id, expected] of Object.entries(EXPECTED)) {
  const url = byId[id]?.downloadUrl ?? '';
  const started = Date.now();
  try {
    const response = await fetch(url, { redirect: 'follow' });
    const declared = Number(response.headers.get('content-length') ?? '0');
    const hash = createHash('sha256');
    let bytes = 0;
    if (response.body) {
      for await (const chunk of response.body) {
        bytes += chunk.length;
        hash.update(chunk);
      }
    }
    const digest = hash.digest('hex');
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    check(
      `${id} HTTP 200`,
      response.status === 200,
      `${response.status} ${response.url.split('/')[2]} ${seconds}s`,
    );
    check(`${id} 크기 일치`, bytes === expected.size && declared === expected.size, `${bytes} / declared ${declared}`);
    check(`${id} SHA-256 일치`, digest === expected.sha256, digest.slice(0, 16) + '…');
    check(
      `${id} 파일 이름`,
      response.url.includes(expected.fileName) ||
        (response.headers.get('content-disposition') ?? '').includes(expected.fileName),
      response.url.split('?')[0].slice(-expected.fileName.length),
    );
  } catch (error) {
    check(`${id} 다운로드`, false, error.message);
  }
}

const checksums = await fetch(`${BASE}/api/version`).then((response) => response.json());
check('SHA256SUMS.txt 안내', checksums.checksums?.fileName === 'SHA256SUMS.txt', checksums.checksums?.downloadUrl ?? '');

console.log(`\n${results.length - failures}/${results.length} passed\n`);
if (failures > 0) process.exitCode = 1;
