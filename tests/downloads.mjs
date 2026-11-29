/**
 * 배포 파일 실제 검증 — 사이트가 안내하는 세 파일을 직접 내려받아 크기·SHA-256을 대조한다.
 *
 *   node tests/downloads.mjs https://tray-control-deck.pages.dev
 *
 * 확인 항목
 *   1) GET /api/version — 제품 버전 2.0.0, 내려받을 수 있는 배포본, 8개 대상의 downloadUrl/size/sha256/status,
 *      버전 아카이브(releases[])와 v1.6.1 OTA(ota) 블록
 *   2) /downloads·/en/downloads·/changelog 가 v1.6.1·v1.6.0·v1.5.0·v1.3.0 과 파일 이름·해시 앞 12자리를 보여 주는지
 *   3) 세 downloadUrl 을 실제로 내려받아 HTTP 200 · Content-Length · SHA-256 · 파일 이름 일치
 *   4) 버전 아카이브에서 v1.3.0 파일을 실제로 내려받아 크기·SHA-256 대조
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
    size: 66427667,
    sha256: '000c0d2e1d803e50beaa71c30f66001c51e015c312a9fe4bdb623937b0418ce4',
    updateMode: 'in_place',
  },
  tablet: {
    fileName: 'TRAY_Control_Deck_Tablet.apk',
    size: 3693155,
    sha256: 'ff5bb3b8d00bb517a757b5d3612be25e348646a9d3b198e382d00d41280129c5',
    updateMode: 'in_place',
  },
  phone: {
    fileName: 'TRAY_Control_Deck_Phone.apk',
    size: 3693191,
    sha256: '890a0a4a5788af6ffc0244c57118cdc319614bb773b2fe06803ce11b255044bb',
    updateMode: 'separate_app',
  },
  linux: {
    fileName: 'TRAY_Control_Deck_Linux_x64.tar.gz',
    size: 49875083,
    sha256: 'facecabf2d757c96803bce3da4d8180642099f542a1e7787ad1475a5bd83d131',
    updateMode: 'in_place',
  },
  macos: {
    fileName: 'TRAY_Control_Deck_macOS_arm64.tar.gz',
    size: 46258058,
    sha256: 'e614222c974dde824f21ada73a81a2e6a33ca422e8f021f5f1c53264d281f4a4',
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
check('제품 버전 2.1.1', version.productVersion?.version === '2.1.1', String(version.productVersion?.version));
check(
  '내려받을 수 있는 배포본',
  /^\d+\.\d+\.\d+$/.test(version.version ?? '') && version.tag === `v${version.version}`,
  `${version.version}/${version.tag}`,
);
check('releasedAt 2026-11-29', version.releasedAt === '2026-11-29', String(version.releasedAt));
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
      String(entry.downloadUrl).endsWith(`/v2.1.1/${expected.fileName}`),
    `${entry.size} ${String(entry.sha256).slice(0, 12)} ${entry.updateMode}`,
  );
}

/* 1-b ─ 버전 아카이브와 v1.6.1 OTA 블록 */
const releases = Array.isArray(version.releases) ? version.releases : [];
const relByVersion = Object.fromEntries(releases.map((entry) => [entry.version, entry]));
const rel200 = relByVersion['2.0.0'] ?? {};
const rel161 = relByVersion['1.6.1'] ?? {};
const rel160 = relByVersion['1.6.0'] ?? {};
const rel150 = relByVersion['1.5.0'] ?? {};
const rel130 = relByVersion['1.3.0'] ?? {};

check('스키마 4', version.schemaVersion === 4, String(version.schemaVersion));
check('releases 배열', releases.length >= 4, releases.map((entry) => `${entry.version}:${entry.status}`).join(','));
check('latestStable v2.1.1', version.latestStable?.version === '2.1.1', String(version.latestStable?.version));
check('v1.5.0 아카이브 8종', rel150.installerCount === 8, String(rel150.installerCount));
check(
  'v1.5.0 소스 ZIP 메타',
  rel150.source?.fileName === 'TRAY_Control_Deck_Source_v1.5.0.zip' &&
    rel150.source?.size === 59055263 &&
    rel150.source?.sha256 === '77dc916aadeee6912353b152add60f3740eec8a9cca603b43575c3ad7381097c',
  `${rel150.source?.size} ${String(rel150.source?.sha256 ?? '').slice(0, 12)}`,
);
check(
  'v1.3.0 아카이브 3종 실측',
  rel130.installerCount === 3 &&
    (rel130.files ?? []).some(
      (file) =>
        file.fileName === 'TRAY_Control_Deck_Tablet.apk' &&
        file.size === 3338570 &&
        file.sha256 === 'e620cb39a2f8f300e7553c2542820d252a2703ae8a3192aaf53b6952e35c713f' &&
        String(file.downloadUrl).endsWith('/v1.3.0/TRAY_Control_Deck_Tablet.apk'),
    ),
  (rel130.files ?? []).map((file) => `${file.fileName}:${file.size}`).join(','),
);
check(
  'v2.0.0 아카이브(설치 8 + 번들 + 소스 + 체크섬)',
  rel200.status === 'published' &&
    rel200.installerCount === 8 &&
    (rel200.files ?? []).length === 11 &&
    rel200.bundle?.fileName === 'tray-deck-web-bundle-2.0.0.zip' &&
    rel200.bundle?.size === 793384 &&
    rel200.source?.fileName === 'TRAY_Control_Deck_Source_v2.0.0.zip' &&
    rel200.source?.sha256 === 'b01b8c9a46a0f45d30c1013c1577aaf7bf235606f72a4c5b56f833e262881e6d',
  `${rel200.status} / ${rel200.installerCount} / ${(rel200.files ?? []).length}`,
);
check(
  'v1.6.1 아카이브(설치 8 + 번들 + 소스 + 체크섬)',
  rel161.status === 'published' &&
    rel161.installerCount === 8 &&
    (rel161.files ?? []).length === 11 &&
    rel161.bundle?.fileName === 'tray-deck-web-bundle-1.6.1.zip' &&
    rel161.source?.fileName === 'TRAY_Control_Deck_Source_v1.6.1.zip',
  `${rel161.status} / ${rel161.installerCount} / ${(rel161.files ?? []).length}`,
);
const rel170 = relByVersion['1.7.0'] ?? {};
check(
  'v1.7.0 아카이브(웹 번들·소스만)',
  rel170.tag === 'v1.7.0' &&
    rel170.bundle?.fileName === 'tray-deck-web-bundle-1.7.0.zip' &&
    rel170.bundle?.size === 739470 &&
    rel170.source?.fileName === 'TRAY_Control_Deck_Source_v1.7.0.zip' &&
    rel170.source?.size === 2086058,
  `${rel170.bundle?.fileName ?? 'no bundle'} / ${rel170.source?.fileName ?? 'no source'}`,
);
check(
  'v1.6.0 아카이브(설치 8 + 번들 + 소스 + 체크섬)',
  rel160.status === 'published' &&
    rel160.installerCount === 8 &&
    (rel160.files ?? []).length === 11 &&
    rel160.bundle?.fileName === 'tray-deck-web-bundle-1.6.0.zip' &&
    rel160.source?.fileName === 'TRAY_Control_Deck_Source_v1.6.0.zip',
  `${rel160.status} / ${rel160.installerCount} / ${(rel160.files ?? []).length}`,
);
check(
  'ota 블록(v2.1.1 번들 게시 · 최소 네이티브 2.1.1)',
  version.ota?.bundleVersion === '2.1.1' &&
    version.ota?.minNativeVersion === '2.1.1' &&
    version.ota?.fileName === 'tray-deck-web-bundle-2.1.1.zip' &&
    version.ota?.status === 'available' &&
    version.ota?.size === 879265 &&
    version.ota?.sha256 === 'bb08b6d6b5dfda9af0232aa7b462779b4b84841d25dc4416c964fd533c3efe2b' &&
    String(version.ota?.bundleUrl ?? '').endsWith('/v2.1.1/tray-deck-web-bundle-2.1.1.zip') &&
    version.ota?.rollback?.watchMs === 3000,
  `${version.ota?.status} ${version.ota?.size} ${version.ota?.rollback?.watchMs}ms`,
);
check(
  'bundle 블록(v2.1.1 · 89 files · 최소 네이티브 2.1.1)',
  version.bundle?.version === '2.1.1' &&
    version.bundle?.minNativeVersion === '2.1.1' &&
    version.bundle?.sha256 === 'bb08b6d6b5dfda9af0232aa7b462779b4b84841d25dc4416c964fd533c3efe2b' &&
    version.bundle?.size === 879265 &&
    version.bundle?.fileCount === 89 &&
    String(version.bundle?.downloadUrl ?? '').endsWith('/v2.1.1/tray-deck-web-bundle-2.1.1.zip'),
  `${version.bundle?.version} / ${version.bundle?.fileCount} files / ${version.bundle?.size}`,
);
check(
  'latestWebVersion 2.1.1 / 설치 파일도 2.1.1',
  version.latestWebVersion === '2.1.1' && version.minNativeVersion === '2.1.1' && version.productVersion?.version === '2.1.1',
  `${version.latestWebVersion} / ${version.productVersion?.version}`,
);
const rel211 = relByVersion['2.1.1'] ?? {};
check(
  'v2.1.1 아카이브(설치 8 + 번들 + 소스 + 체크섬)',
  rel211.tag === 'v2.1.1' &&
    rel211.status === 'published' &&
    rel211.installerCount === 8 &&
    rel211.bundle?.fileName === 'tray-deck-web-bundle-2.1.1.zip' &&
    rel211.bundle?.size === 879265 &&
    rel211.bundle?.sha256 === 'bb08b6d6b5dfda9af0232aa7b462779b4b84841d25dc4416c964fd533c3efe2b' &&
    rel211.source?.fileName === 'TRAY_Control_Deck_Source_v2.1.1.zip' &&
    rel211.source?.sha256 === 'c4cd09e3c3498fbdb8ff350e9bee7ef623ecd341a35e220f6b758434c4e5a0ae' &&
    rel211.checksums?.fileName === 'SHA256SUMS.txt' &&
    rel211.checksums?.size === 876,
  `${rel211.status} / ${rel211.bundle?.fileName ?? 'no bundle'} / ${rel211.checksums?.fileName ?? 'no checksum'}`,
);
const rel210 = relByVersion['2.1.0'] ?? {};
check(
  'v2.1.0 아카이브(설치 8 + 번들 + 소스 + 체크섬)',
  rel210.tag === 'v2.1.0' &&
    rel210.status === 'published' &&
    rel210.installerCount === 8 &&
    rel210.bundle?.fileName === 'tray-deck-web-bundle-2.1.0.zip' &&
    rel210.bundle?.size === 878343 &&
    rel210.bundle?.sha256 === '916498c4fe98c77000f6041d8aa1164f1ba785ccd4b4264f7f21579faab39d42' &&
    rel210.source?.fileName === 'TRAY_Control_Deck_Source_v2.1.0.zip' &&
    rel210.source?.sha256 === 'c19cd163eb9afa8b90b43e83b16b0c765a3f5ff8aa5b84679813dbf0345340ba' &&
    rel210.checksums?.fileName === 'SHA256SUMS.txt' &&
    rel210.checksums?.size === 876,
  `${rel210.status} / ${rel210.bundle?.fileName ?? 'no bundle'} / ${rel210.checksums?.fileName ?? 'no checksum'}`,
);

/* 2 ─ 페이지 표기 */
for (const path of ['/downloads/', '/en/downloads/', '/downloads', '/en/downloads']) {
  const page = await fetch(`${BASE}${path}`);
  const html = await page.text();
  const codes = ['000c0d2e1d80', 'ff5bb3b8d00b', '890a0a4a5788', 'facecabf2d75', 'e614222c974d'];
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
  const archiveCodes = ['fa60552bd636', 'e620cb39a2f8', '6eb62747b245', '7a76bb640b13', '77dc916aadee'];
  const ok =
    page.status === 200 &&
    html.includes('v2.0.0') &&
    html.includes('v2.1.1') &&
    html.includes('tray-deck-web-bundle-2.1.1.zip') &&
    codes.every((code) => html.includes(code)) &&
    links.every((name) => html.includes(name)) &&
    html.includes('/api/version');
  check(`${path} 표기`, ok, `status ${page.status}`);
  check(
    `${path} 버전 아카이브`,
    archiveCodes.every((code) => html.includes(code)) &&
      html.includes('data-ver-tab="1.6.0"') &&
      html.includes('data-ver-tab="1.5.0"') &&
      html.includes('data-ver-tab="1.3.0"') &&
      html.includes('data-ver-panel="1.3.0"') &&
      html.includes('v2.0.0') &&
      html.includes('v2.1.0') &&
      html.includes('tray-deck-web-bundle-2.1.0.zip') &&
      html.includes('tray-deck-web-bundle-2.0.0.zip') &&
      html.includes('TRAY_Control_Deck_Source_v2.0.0.zip') &&
      html.includes('archive/refs/tags/v1.3.0.zip'),
    `hash ${archiveCodes.filter((code) => html.includes(code)).length}/5`,
  );
  check(
    `${path} OTA 다이어그램`,
    html.includes('data-ota-flow') && html.includes('data-ota-node="4"') && html.includes('active-bundle.json'),
    'ota flow 5 nodes',
  );
}

const changelog = await (await fetch(`${BASE}/changelog/`)).text();
check(
  '변경 기록 v2.1.1·v2.1.0·v2.0.0·v1.6.1·v1.6.0·v1.5.0·v1.4.0·v1.3.0',
  ['v2.1.1', 'v2.1.0', 'v2.0.0', 'v1.6.1', 'v1.6.0', 'v1.5.0', 'v1.4.0', 'v1.3.0'].every((tag) => changelog.includes(tag)),
  ['v2.1.1', 'v2.1.0', 'v2.0.0', 'v1.6.1', 'v1.6.0', 'v1.5.0', 'v1.4.0', 'v1.3.0'].map((tag) => `${tag}:${changelog.includes(tag)}`).join(' '),
);
check(
  '변경 기록 v2.1.0 번들 이름·해시',
  ['tray-deck-web-bundle-2.1.0.zip', '7177dd567f7174718a84600e735609fcdbb58de89eda2b98ce7e0d2f3ced3c7c'].every((value) =>
    changelog.includes(value),
  ),
);
check(
  '변경 기록 v2.0.0 자산 이름·해시',
  ['tray-deck-web-bundle-2.0.0.zip', 'TRAY_Control_Deck_Source_v2.0.0.zip', 'TRAY_Control_Deck_Setup_EN.exe'].every((name) => changelog.includes(name)) &&
    changelog.includes('e4dce0032331679d43f6147834309e6914b7179b119422e8991bc2ec82e80aa7'),
);
check(
  '변경 기록 v1.6.1 자산 이름',
  [
    'tray-deck-web-bundle-1.6.1.zip',
    'TRAY_Control_Deck_Source_v1.6.1.zip',
    'TRAY_Control_Deck_Setup_EN.exe',
    'SHA256SUMS.txt',
  ].every((name) => changelog.includes(name)),
);
check('변경 기록 v1.6.1 해시', changelog.includes('9db13d15c4dda0ef61c8c672795b5829ab22c650d369e8eb467357f99dcd5821'));
check('변경 기록 v1.6.0 해시', changelog.includes('b4395c50f9fc0691fe2afb6f5c979ad26bbec74860390c6bd5ac6b2cb81c6b87'));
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
      String(entry.downloadUrl).endsWith(`/v2.1.1/${expected.fileName}`),
    `${entry.status} ${entry.size} ${String(entry.sha256).slice(0, 12)}`,
  );
}

/* 4-b ─ 버전 아카이브: v1.3.0 태블릿 APK 를 실제로 내려받아 대조 */
{
  const archiveFile = (rel130.files ?? []).find((file) => file.fileName === 'TRAY_Control_Deck_Tablet.apk');
  if (!archiveFile) {
    check('v1.3.0 태블릿 파일', false, 'API 에 파일이 없음');
  } else {
    try {
      const response = await fetch(archiveFile.downloadUrl, { redirect: 'follow' });
      const hash = createHash('sha256');
      let bytes = 0;
      if (response.body) {
        for await (const chunk of response.body) {
          bytes += chunk.length;
          hash.update(chunk);
        }
      }
      const digest = hash.digest('hex');
      check('v1.3.0 태블릿 HTTP 200', response.status === 200, `status ${response.status}`);
      check('v1.3.0 태블릿 크기', bytes === archiveFile.size && bytes === 3338570, String(bytes));
      check('v1.3.0 태블릿 SHA-256', digest === archiveFile.sha256 && digest === 'e620cb39a2f8f300e7553c2542820d252a2703ae8a3192aaf53b6952e35c713f', digest.slice(0, 16) + '…');
    } catch (error) {
      check('v1.3.0 태블릿 다운로드', false, error.message);
    }
  }
}

/* 4-c ─ 소스 ZIP·OTA 번들: 릴리스 자산이 실제로 있는지 HEAD 로 확인(본문은 받지 않는다) */
{
  const source = rel161.source;
  if (!source?.downloadUrl) {
    check('v1.6.1 소스 ZIP', false, 'API 에 source 가 없음');
  } else {
    try {
      const response = await fetch(source.downloadUrl, { method: 'HEAD', redirect: 'follow' });
      const length = Number(response.headers.get('content-length') ?? '0');
      check('v1.6.1 소스 ZIP HTTP 200', response.status === 200, `status ${response.status}`);
      check('v1.6.1 소스 ZIP 크기', length === source.size && length === 2637467, String(length));
      check(
        'v1.6.1 소스 ZIP 파일 이름',
        response.url.includes('TRAY_Control_Deck_Source_v1.6.1.zip') ||
          (response.headers.get('content-disposition') ?? '').includes('TRAY_Control_Deck_Source_v1.6.1.zip'),
        response.url.split('?')[0].slice(-46),
      );
    } catch (error) {
      check('v1.6.1 소스 ZIP HEAD', false, error.message);
    }
    check('태그 소스 아카이브 링크', /archive\/refs\/tags\/v1\.6\.1\.zip$/.test(rel161.sourceArchiveUrl ?? ''), rel161.sourceArchiveUrl ?? '');
  }
  const bundle = rel161.bundle;
  if (!bundle?.downloadUrl) {
    check('v1.6.1 OTA 번들', false, 'API 에 bundle 이 없음');
  } else {
    try {
      const response = await fetch(bundle.downloadUrl, { method: 'HEAD', redirect: 'follow' });
      const length = Number(response.headers.get('content-length') ?? '0');
      check('v1.6.1 OTA 번들 HTTP 200', response.status === 200, `status ${response.status}`);
      check('v1.6.1 OTA 번들 크기', length === bundle.size && length === 651007, String(length));
    } catch (error) {
      check('v1.6.1 OTA 번들 HEAD', false, error.message);
    }
  }
}

const checksums = await fetch(`${BASE}/api/version`).then((response) => response.json());
check('SHA256SUMS.txt 안내', checksums.checksums?.fileName === 'SHA256SUMS.txt', checksums.checksums?.downloadUrl ?? '');

console.log(`\n${results.length - failures}/${results.length} passed\n`);
if (failures > 0) process.exitCode = 1;
