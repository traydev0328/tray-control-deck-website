/** 오픈소스 페이지 콘텐츠 (KO/EN). 원문: LICENSE · LICENSES/THIRD_PARTY_NOTICES.md · CONTRIBUTING.md · SECURITY.md */

export interface NoticeTable {
  title: string;
  head: string[];
  rows: string[][];
  note?: string;
}

export interface OpenSourceContent {
  title: string;
  lead: string;
  licenseTitle: string;
  licenseLead: string;
  freedoms: { title: string; body: string }[];
  licenseNote: string;
  licenseTextLabel: string;
  licenseText: string;
  reposLabel: string;
  repos: { name: string; url: string; body: string; tag: string }[];
  noticesLabel: string;
  noticesLead: string;
  notices: NoticeTable[];
  securityTitle: string;
  securityBody: string;
  securityLinks: { label: string; href: string }[];
  contributingTitle: string;
  contributingBody: string;
  contributingLinks: { label: string; href: string }[];
  fontTitle: string;
  fontBody: string;
  fontLink: string;
}

const MIT_TEXT = `MIT License

Copyright (c) 2026 TRAY

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

const REPO = 'https://github.com/traydev0328/tray-control-deck';
const SITE_REPO = 'https://github.com/traydev0328/tray-control-deck-website';

const ko: OpenSourceContent = {
  title: '오픈소스',
  lead: 'TRAY Control Deck는 MIT License로 공개됩니다. 직접 읽고, 고치고, 다시 배포할 수 있습니다. 제3자 구성요소의 라이선스와 출처도 함께 밝힙니다.',
  licenseTitle: 'MIT License',
  licenseLead: '짧고 예측 가능한 라이선스. 소프트웨어를 어떤 목적으로든 사용·복제·수정·병합·배포·재배포할 수 있습니다.',
  freedoms: [
    { title: '사용·수정', body: '개인·상업적 목적을 포함해 자유롭게 사용하고 고칠 수 있습니다.' },
    { title: '배포', body: '수정한 버전을 배포할 수 있습니다. 저작권 고지와 라이선스 문구를 함께 넣어야 합니다.' },
    { title: '보증 없음', body: '소프트웨어는 “있는 그대로” 제공되며, 사용으로 인한 손해에 대해 책임지지 않습니다.' },
    { title: '제3자 고지', body: '포함된 구성요소는 각자의 라이선스를 따릅니다. 아래 표에 정리했습니다.' },
  ],
  licenseNote: 'Copyright (c) 2026 TRAY. 전문은 아래에서 확인할 수 있습니다.',
  licenseTextLabel: 'MIT License 전문 보기',
  licenseText: MIT_TEXT,
  reposLabel: '저장소',
  repos: [
    { name: 'tray-control-deck', url: REPO, body: '제품 본체 — Windows 엔진·Studio, Android 앱, 프로토콜 스키마, 설치 프로그램, 문서·검증 기록.', tag: 'Public' },
    { name: 'tray-control-deck-website', url: SITE_REPO, body: '이 홈페이지 — Astro 정적 사이트, 한국어·영어 문서, 배포·검증 스크립트.', tag: 'Public' },
  ],
  noticesLabel: '제3자 구성요소',
  noticesLead:
    '설치 프로그램과 APK에 포함되거나 사용되는 구성요소입니다. 각 라이선스의 고지와 조건을 따릅니다. NVML은 포함하지 않고 NVIDIA 드라이버의 파일을 호출합니다.',
  notices: [
    {
      title: 'Windows (설치 프로그램에 포함)',
      head: ['구성요소', '버전', '라이선스', '용도'],
      rows: [
        ['.NET Runtime / ASP.NET Core / Windows Desktop', '10.0.15', 'MIT', '자체 포함 런타임, Kestrel HTTPS/WSS, UI'],
        ['Microsoft.Web.WebView2 SDK', '1.0.4191.47', 'BSD-3-Clause 형식', 'HTML Studio 호스트. 런타임은 Windows에 포함된 것을 사용'],
        ['Microsoft.Data.Sqlite / SQLitePCLRaw / SQLite', '10.0.15 / 3.0.x', 'MIT / Apache-2.0 / Public Domain', '로컬 데이터베이스'],
        ['NAudio.Core / NAudio.Wasapi', '2.2.1', 'MIT', 'Core Audio, WASAPI 시각화'],
        ['LibreHardwareMonitorLib (+ HidSharp 등)', '0.9.6', 'MPL-2.0 (HidSharp: Apache-2.0)', 'CPU·보드·팬·저장장치 센서'],
        ['System.Management / PerformanceCounter / ProtectedData', '10.0.15', 'MIT', 'WMI, 성능 카운터, DPAPI'],
        ['QRCoder', '1.6.0', 'MIT', '페어링 QR 생성'],
        ['Intel PresentMon', '2.4.1', 'MIT', '게임 프레임 측정(선택)'],
      ],
    },
    {
      title: 'Android APK',
      head: ['구성요소', '라이선스'],
      rows: [
        ['Kotlin stdlib, kotlinx.coroutines, kotlinx.serialization', 'Apache-2.0'],
        ['AndroidX (Core, Activity, Lifecycle, Compose, CameraX, WebKit)', 'Apache-2.0'],
        ['OkHttp / Okio', 'Apache-2.0'],
        ['ZXing core', 'Apache-2.0'],
      ],
      note: '앱은 Android System WebView로 로컬 HTML을 표시합니다. WebView 런타임은 기기에 포함된 것을 사용합니다.',
    },
    {
      title: '홈페이지 (빌드·테스트 도구)',
      head: ['구성요소', '라이선스', '용도'],
      rows: [
        ['Astro / @astrojs/sitemap', 'MIT', '정적 사이트 생성'],
        ['Playwright', 'Apache-2.0', '브라우저 검증(개발)'],
        ['axe-core / @axe-core/playwright', 'MPL-2.0', '접근성 검사(개발)'],
        ['Lighthouse', 'Apache-2.0', '성능 측정(개발)'],
        ['Pretendard', 'OFL-1.1', '셀프 호스트 폰트 서브셋'],
      ],
      note: '사이트 런타임에는 외부 CDN·추적 스크립트가 없습니다.',
    },
  ],
  securityTitle: '보안 제보',
  securityBody:
    '보안 취약점은 공개 이슈가 아니라 GitHub 비공개 제보로 알려 주세요. 위협 모델·인증서 고정·잔여 위험은 보안 정책에 정리되어 있습니다.',
  securityLinks: [
    { label: '보안 정책 (SECURITY.md)', href: `${REPO}/blob/main/SECURITY.md` },
    { label: '위협 모델', href: `${REPO}/blob/main/docs/threat-model.md` },
    { label: '비공개 제보', href: `${REPO}/security/advisories/new` },
  ],
  contributingTitle: '기여',
  contributingBody:
    '버그 제보, 실기기 검증, 테마·번역, 코드 모두 환영합니다. 프로토콜 스키마 변경과 PR 체크리스트는 기여 안내에 있습니다.',
  contributingLinks: [
    { label: '기여 안내 (CONTRIBUTING.md)', href: `${REPO}/blob/main/CONTRIBUTING.md` },
    { label: '행동 강령 (KO/EN)', href: `${REPO}/blob/main/CODE_OF_CONDUCT.md` },
    { label: '이슈 템플릿', href: `${REPO}/issues/new/choose` },
  ],
  fontTitle: '폰트',
  fontBody:
    '홈페이지는 Pretendard를 셀프 호스트 서브셋(woff2, 400/700/800)으로 사용합니다. 외부 폰트 CDN을 쓰지 않습니다.',
  fontLink: 'https://github.com/orioncactus/pretendard',
};

const en: OpenSourceContent = {
  title: 'Open source',
  lead: 'TRAY Control Deck is released under the MIT License. You can read it, change it and redistribute it. Third-party licences and credits are listed here as well.',
  licenseTitle: 'MIT License',
  licenseLead: 'A short, predictable licence. Use, copy, modify, merge, publish, distribute and sublicense the software for any purpose.',
  freedoms: [
    { title: 'Use and modify', body: 'Use and change it freely, including for commercial purposes.' },
    { title: 'Distribute', body: 'Distribute modified versions, as long as the copyright notice and licence text are included.' },
    { title: 'No warranty', body: 'Provided “as is”, without liability for damages arising from its use.' },
    { title: 'Third-party notices', body: 'Bundled components keep their own licences, listed below.' },
  ],
  licenseNote: 'Copyright (c) 2026 TRAY. The full text is below.',
  licenseTextLabel: 'Show the full MIT License',
  licenseText: MIT_TEXT,
  reposLabel: 'Repositories',
  repos: [
    { name: 'tray-control-deck', url: REPO, body: 'The product — Windows engine and Studio, Android app, protocol schemas, installer, docs and evidence.', tag: 'Public' },
    { name: 'tray-control-deck-website', url: SITE_REPO, body: 'This website — Astro static site, Korean and English docs, deployment and verification scripts.', tag: 'Public' },
  ],
  noticesLabel: 'Third-party components',
  noticesLead:
    'Components included in or used by the installer and APK. Each follows its own licence. NVML is not bundled; the app calls the file from the installed NVIDIA driver.',
  notices: [
    {
      title: 'Windows (included in the installer)',
      head: ['Component', 'Version', 'Licence', 'Use'],
      rows: [
        ['.NET Runtime / ASP.NET Core / Windows Desktop', '10.0.15', 'MIT', 'Self-contained runtime, Kestrel HTTPS/WSS, UI'],
        ['Microsoft.Web.WebView2 SDK', '1.0.4191.47', 'BSD-3-Clause style', 'HTML Studio host. Uses the runtime included with Windows'],
        ['Microsoft.Data.Sqlite / SQLitePCLRaw / SQLite', '10.0.15 / 3.0.x', 'MIT / Apache-2.0 / Public Domain', 'Local database'],
        ['NAudio.Core / NAudio.Wasapi', '2.2.1', 'MIT', 'Core Audio, WASAPI spectrum'],
        ['LibreHardwareMonitorLib (+ HidSharp etc.)', '0.9.6', 'MPL-2.0 (HidSharp: Apache-2.0)', 'CPU, board, fan and storage sensors'],
        ['System.Management / PerformanceCounter / ProtectedData', '10.0.15', 'MIT', 'WMI, performance counters, DPAPI'],
        ['QRCoder', '1.6.0', 'MIT', 'Pairing QR generation'],
        ['Intel PresentMon', '2.4.1', 'MIT', 'Game frame measurement (optional)'],
      ],
    },
    {
      title: 'Android APK',
      head: ['Component', 'Licence'],
      rows: [
        ['Kotlin stdlib, kotlinx.coroutines, kotlinx.serialization', 'Apache-2.0'],
        ['AndroidX (Core, Activity, Lifecycle, Compose, CameraX, WebKit)', 'Apache-2.0'],
        ['OkHttp / Okio', 'Apache-2.0'],
        ['ZXing core', 'Apache-2.0'],
      ],
      note: 'The app displays local HTML in Android System WebView. The WebView runtime is the one included with the device.',
    },
    {
      title: 'Website (build and test tools)',
      head: ['Component', 'Licence', 'Use'],
      rows: [
        ['Astro / @astrojs/sitemap', 'MIT', 'Static site generation'],
        ['Playwright', 'Apache-2.0', 'Browser verification (development)'],
        ['axe-core / @axe-core/playwright', 'MPL-2.0', 'Accessibility checks (development)'],
        ['Lighthouse', 'Apache-2.0', 'Performance measurement (development)'],
        ['Pretendard', 'OFL-1.1', 'Self-hosted font subset'],
      ],
      note: 'The site runtime has no external CDN or tracking scripts.',
    },
  ],
  securityTitle: 'Report a vulnerability',
  securityBody:
    'Report security issues through GitHub’s private advisory, not a public issue. The threat model, certificate pinning and residual risks are in the security policy.',
  securityLinks: [
    { label: 'Security policy (SECURITY.md)', href: `${REPO}/blob/main/SECURITY.md` },
    { label: 'Threat model', href: `${REPO}/blob/main/docs/threat-model.md` },
    { label: 'Private report', href: `${REPO}/security/advisories/new` },
  ],
  contributingTitle: 'Contribute',
  contributingBody:
    'Bug reports, real-device verification, themes, translations and code are all welcome. Protocol schema changes and the PR checklist are in the contributing guide.',
  contributingLinks: [
    { label: 'Contributing (CONTRIBUTING.md)', href: `${REPO}/blob/main/CONTRIBUTING.md` },
    { label: 'Code of conduct (KO/EN)', href: `${REPO}/blob/main/CODE_OF_CONDUCT.md` },
    { label: 'Issue templates', href: `${REPO}/issues/new/choose` },
  ],
  fontTitle: 'Font',
  fontBody:
    'This site self-hosts a Pretendard subset (woff2, 400/700/800). No external font CDN is used.',
  fontLink: 'https://github.com/orioncactus/pretendard',
};

export function getOpenSource(lang: 'ko' | 'en'): OpenSourceContent {
  return lang === 'ko' ? ko : en;
}
