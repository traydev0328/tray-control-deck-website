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
    size: 66277758,
    sha256: '659ffc41c70e6b24d47b82fca805d67451d1aa0171242ccc26e8f5c21c3c57c4',
    updateMode: 'in_place',
  },
  tablet: {
    fileName: 'TRAY_Control_Deck_Tablet.apk',
    size: 3451758,
    sha256: '5e269b76ef9ba8bd4b6a580e1d9b0f526269ca14ebb28223b92280e8900f1755',
    updateMode: 'in_place',
  },
  phone: {
    fileName: 'TRAY_Control_Deck_Phone.apk',
    size: 3451802,
    sha256: '2299847534c9e405f63e7545bba6f559cb928a6d69357b659308d94194e1a11d',
    updateMode: 'separate_app',
  },
  linux: {
    fileName: 'TRAY_Control_Deck_Linux_x64.tar.gz',
    size: 49593182,
    sha256: 'b924ad82832c543ee8bd60dae036a6e3d1d1760e7eb3a68b2f3d4bf067eabc48',
    updateMode: 'in_place',
  },
  macos: {
    fileName: 'TRAY_Control_Deck_macOS_arm64.tar.gz',
    size: 45983717,
    sha256: '3dee9d4030ed4525800b9081db485b034777a7e7d409696985ee1896e40a3c5d',
    updateMode: 'in_place',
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
check('8개 대상(설치 파일 6 + 호스트 2)', targets.length === 8, targets.map((entry) => entry.id).join(','));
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
      String(entry.downloadUrl).endsWith(`/v1.5.0/${expected.fileName}`),
    `${entry.size} ${String(entry.sha256).slice(0, 12)} ${entry.updateMode}`,
  );
}

/* 2 ─ 페이지 표기 */
for (const path of ['/downloads/', '/en/downloads/', '/downloads', '/en/downloads']) {
  const page = await fetch(`${BASE}${path}`);
  const html = await page.text();
  const codes = ['659ffc41c70e', '5e269b76ef9b', '2299847534c9', 'b924ad82832c', '3dee9d4030ed'];
  const links = [
    'TRAY_Control_Deck_Setup.exe',
    'TRAY_Control_Deck_Setup_EN.exe',
    'TRAY_Control_Deck_Tablet.apk',
    'TRAY_Control_Deck_Tablet_EN.apk',
    'TRAY_Control_Deck_Phone.apk',
    'TRAY_Control_Deck_Phone_EN.apk',
    'TRAY_Control_Deck_Linux_x64.tar.gz',
    'TRAY_Control_Deck_macOS_arm64.tar.gz',
    'SHA256SUMS.txt',
  ];
  const ok =
    page.status === 200 &&
    html.includes('v1.5.0') &&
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
check(
  '변경 기록 v1.5.0 8종 자산 이름',
  [
    'TRAY_Control_Deck_Setup_EN.exe',
    'TRAY_Control_Deck_Phone_EN.apk',
    'TRAY_Control_Deck_Linux_x64.tar.gz',
    'TRAY_Control_Deck_macOS_arm64.tar.gz',
    'SHA256SUMS.txt',
  ].every((name) => changelog.includes(name)),
);
check('변경 기록 v1.5.0 해시', changelog.includes('659ffc41c70e6b24d47b82fca805d67451d1aa0171242ccc26e8f5c21c3c57c4'));

/* 3 ─ 실제 파일(내려받아 SHA-256 대조 — 66MB Setup.exe + APK 2종) */
for (const id of ['windows', 'tablet', 'phone']) {
  const expected = EXPECTED[id];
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

/* 4 ─ 호스트 2종 메타(내려받지 않고 크기·해시만) */
for (const id of ['linux', 'macos']) {
  const expected = EXPECTED[id];
  const entry = byId[id] ?? {};
  check(
    `${id} 메타`,
    entry.status === 'available' &&
      entry.size === expected.size &&
      entry.sha256 === expected.sha256 &&
      String(entry.downloadUrl).endsWith(`/v1.5.0/${expected.fileName}`),
    `${entry.status} ${entry.size} ${String(entry.sha256).slice(0, 12)}`,
  );
}

const checksums = await fetch(`${BASE}/api/version`).then((response) => response.json());
check('SHA256SUMS.txt 안내', checksums.checksums?.fileName === 'SHA256SUMS.txt', checksums.checksums?.downloadUrl ?? '');

console.log(`\n${results.length - failures}/${results.length} passed\n`);
if (failures > 0) process.exitCode = 1;
