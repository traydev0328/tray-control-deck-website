/** 변경 기록 콘텐츠 (KO/EN). 원문: CHANGELOG.md · docs/RELEASE_NOTES_KO.md */

export interface ReleaseGroup {
  title: string;
  items: string[];
}

export interface ReleaseEntry {
  version: string;
  date: string;
  title: string;
  summary: string;
  groups: ReleaseGroup[];
  artifacts?: { name: string; sha: string }[];
}

export interface ChangelogContent {
  title: string;
  lead: string;
  releasesLabel: string;
  adrLabel: string;
  artifactsLabel: string;
  releases: ReleaseEntry[];
  adrs: { id: string; text: string }[];
}

const ko: ChangelogContent = {
  title: '변경 기록',
  lead: '버전별 변경과 설계 결정(ADR). 검증하지 않은 동작은 완료로 적지 않습니다.',
  releasesLabel: '릴리스',
  adrLabel: '설계 결정 기록 (ADR)',
  artifactsLabel: 'v1.1.0 빌드 체크섬',
  releases: [
    {
      version: '1.1.0',
      date: '2026-11-28',
      title: 'HTML UI 전면 개편',
      summary:
        'Android Player와 Windows Studio 화면을 로컬 HTML/CSS/JS로 다시 만들었습니다. 엔진과 프로토콜은 그대로(v1)이며, 이번 릴리스의 핵심은 화면과 배포 크기입니다.',
      groups: [
        {
          title: 'Android 앱',
          items: [
            '오로라 배경, 시작 애니메이션, 유리 카드, 리플·눌림 피드백, 페이지 스와이프(러버밴드·테마별 전환), 타일 등장 애니메이션.',
            '센서 카운트업·게이지·스파크라인, 미디어 비닐 회전·이퀄라이저, 대기 화면(번인 이동·야간 밝기).',
            '페어링 화면 재디자인(QR 스캔 / 수동 연결 / 단계 표시), 세로 폰에서 격자 자동 재배치.',
            'TLS 핀닝·페어링·Keystore·자동 재연결·WOL은 기존 네이티브 코드 유지. WebView는 네트워크 접근 불가(CSP + 요청 가로채기).',
            'Media3·Coil·Material3 제거 → APK 약 6.0 MB → 3.3 MB, versionCode 2. 같은 키로 덮어쓰기 업데이트 가능.',
          ],
        },
        {
          title: 'Windows',
          items: [
            'Studio를 HTML(WebView2)로 재디자인: 13개 화면, 홈 대시보드, 실물 태블릿 프레임 편집기, QR 카운트다운, 테마 미리보기, 모달·토스트.',
            'WebView2 런타임이 없으면 클래식 WPF 화면으로 자동 실행(`--classic` 강제 가능).',
            '설치 프로그램 아트워크·환영/완료 페이지 갱신, 제거 시 Studio 캐시 정리.',
            '엔진·프로토콜 변경 없음(프로토콜 v1 유지, 앱 버전만 1.1.0).',
          ],
        },
        {
          title: '검증',
          items: [
            '.NET xUnit 57/57, Android JVM 10/10, lint 오류 0, Android↔.NET 상호운용 1/1(`INTEROP OK`).',
            '두 HTML UI를 Chromium에서 모의 데이터로 렌더링 — JS 오류 0. 실제 WebView/WebView2와 실기기 동작은 미검증.',
            '실기기 시험은 여전히 수행되지 않았습니다. `evidence/TEST_REPORT.md` 참조.',
          ],
        },
        {
          title: '라이선스·배포',
          items: [
            '라이선스를 MIT License로 확정(Copyright (c) 2026 TRAY).',
            'GitHub 공개 저장소 `traydev0328/tray-control-deck` 기준으로 문서·이슈·보안 제보 경로를 정리.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: '4cea36dbb349d72bdf22f0edbb553ff00fa9d7ff075fb681325d14ead3f61859' },
        { name: 'TRAY_Control_Deck.apk', sha: '5f57a56e95586d88e0b6cff2d03912ef9c3612fac2f263ddcf54ca1b1809b838' },
      ],
    },
    {
      version: '1.0.0',
      date: '2026-11-27',
      title: '최초 릴리스',
      summary: 'Windows Engine(트레이)·Studio(WPF)·센서 도우미, Android Player(Compose), 공통 프로토콜 v1, NSIS 설치 프로그램.',
      groups: [
        {
          title: '구성',
          items: [
            'QR 1회·수동 페어링, TLS 인증서 고정, 자동 재연결(0.5→30초 백오프).',
            '6개 기본 페이지, 52종 액션, 매크로·자동화, 실측 센서, 미디어, 4종 테마, 대기 화면, WOL, 백업.',
            '발견·수정한 결함 8건은 `evidence/TEST_REPORT.md`에 재현·원인·수정·재검증으로 기록.',
          ],
        },
      ],
    },
  ],
  adrs: [
    { id: 'ADR-001', text: '엔진 로직을 net10.0 Core로 분리하고 Windows 기능은 IPlatform 뒤에 격리 — Windows 없이도 실제 TLS·DB·동기화를 E2E로 시험하기 위해.' },
    { id: 'ADR-002', text: 'Inno Setup 대신 NSIS 3 — Linux에서 재현 가능한 빌드, 기능(구성요소·방화벽·자동 시작·제거 정리)은 동등.' },
    { id: 'ADR-003', text: 'Android 다중 모듈 대신 단일 모듈 + 패키지 경계(protocol/net/data/web) — 빌드 복잡도 감소.' },
    { id: 'ADR-004', text: 'Room 대신 원자적 파일 캐시 — 해시 검증 → 임시 파일 → rename, 이전 revision 보존.' },
    { id: 'ADR-005', text: '규칙·매크로·경고를 프로필 revision에 포함 — 적용·롤백·내보내기 일관성.' },
    { id: 'ADR-006', text: 'NAudio 2.2.1 고정 — 최신 3.x 계열 API를 확인할 수 없어 검증된 버전 사용.' },
    { id: 'ADR-007', text: 'Android 툴체인 고정: AGP 8.13.0, Kotlin 2.2.20, Compose BOM 2025.10, compile/target 36, minSdk 29. AGP 9는 보류.' },
    { id: 'ADR-008', text: '페어링 2경로: QR(256-bit nonce) + 수동(50-bit 단기 코드 + SPKI 지문 26자). IP만으로 인증하는 경로 없음.' },
    { id: 'ADR-009', text: '관리자 센서는 별도 읽기 전용 프로세스(SensorHelper) — 엔진 전체를 관리자로 실행하지 않음.' },
    { id: 'ADR-010', text: 'Wi‑Fi Direct 미노출 — 실기기 호환 검증 불가.' },
    { id: 'ADR-011', text: 'Microsoft.Data.Sqlite 10.0.15로 업데이트 — GHSA-2m69-gcr7-jv3q 해소.' },
    { id: 'ADR-012', text: '라이선스 MIT — 누구나 읽고·고치고·재배포할 수 있게 하되 보증은 하지 않음. 제3자 고지는 별도 유지.' },
    { id: 'ADR-013', text: 'HTML UI(WebView/WebView2) 채택 — 디자인 일관성·반복 속도. 대가는 WebView 런타임 의존, 보안 경계 증가, 실기기 성능·터치 검증 필요.' },
  ],
};

const en: ChangelogContent = {
  title: 'Changelog',
  lead: 'Changes by version and the architecture decisions (ADRs) behind them. Unverified behaviour is never listed as complete.',
  releasesLabel: 'Releases',
  adrLabel: 'Architecture decision records (ADR)',
  artifactsLabel: 'v1.1.0 build checksums',
  releases: [
    {
      version: '1.1.0',
      date: '2026-11-28',
      title: 'HTML UI redesign',
      summary:
        'The Android Player and Windows Studio screens were rebuilt in local HTML/CSS/JS. The engine and protocol are unchanged (v1); this release is about the UI and distribution size.',
      groups: [
        {
          title: 'Android app',
          items: [
            'Aurora background, launch animation, glass cards, ripple/press feedback, page swipes (rubber band, per-theme transitions), tile entrance animation.',
            'Sensor count-up, gauges and sparklines; spinning media art and equaliser; ambient screen (burn-in shift, night brightness).',
            'Redesigned pairing screen (QR scan / manual / progress), automatic grid reflow on portrait phones.',
            'TLS pinning, pairing, Keystore, auto-reconnect and WOL remain native. The WebView cannot access the network (CSP + request interception).',
            'Media3, Coil and Material3 removed → APK about 6.0 MB → 3.3 MB, versionCode 2. Overwrites the old app with the same key.',
          ],
        },
        {
          title: 'Windows',
          items: [
            'Studio rebuilt in HTML (WebView2): 13 screens, home dashboard, life-size tablet frame editor, QR countdown, theme preview, modals and toasts.',
            'Without the WebView2 runtime it falls back to classic WPF (`--classic` forces it).',
            'Installer artwork, welcome/finish pages updated; Studio cache is cleaned on uninstall.',
            'No engine or protocol change (protocol v1; app version only).',
          ],
        },
        {
          title: 'Verification',
          items: [
            '.NET xUnit 57/57, Android JVM 10/10, lint errors 0, Android↔.NET interoperability 1/1 (`INTEROP OK`).',
            'Both HTML UIs rendered in Chromium with mock data — 0 JS errors. Real WebView/WebView2 and device behaviour remain unverified.',
            'No real-device test has been performed. See `evidence/TEST_REPORT.md`.',
          ],
        },
        {
          title: 'License and distribution',
          items: [
            'License confirmed as MIT (Copyright (c) 2026 TRAY).',
            'Docs, issues and private security reporting now point at the public repository `traydev0328/tray-control-deck`.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: '4cea36dbb349d72bdf22f0edbb553ff00fa9d7ff075fb681325d14ead3f61859' },
        { name: 'TRAY_Control_Deck.apk', sha: '5f57a56e95586d88e0b6cff2d03912ef9c3612fac2f263ddcf54ca1b1809b838' },
      ],
    },
    {
      version: '1.0.0',
      date: '2026-11-27',
      title: 'First release',
      summary: 'Windows Engine (tray), Studio (WPF), sensor helper, Android Player (Compose), shared protocol v1 and the NSIS installer.',
      groups: [
        {
          title: 'Components',
          items: [
            'One-time QR and manual pairing, TLS certificate pinning, auto-reconnect (0.5→30 s backoff).',
            'Six default pages, 52 action types, macros and automation, real sensors, media, four themes, ambient screen, WOL and backup.',
            'Eight defects found and fixed are recorded in `evidence/TEST_REPORT.md` with reproduction, cause, fix and re-test.',
          ],
        },
      ],
    },
  ],
  adrs: [
    { id: 'ADR-001', text: 'Engine logic in a cross-platform net10.0 Core, Windows features behind IPlatform — so real TLS, DB and sync can be tested E2E without Windows.' },
    { id: 'ADR-002', text: 'NSIS 3 instead of Inno Setup — reproducible builds on Linux with equivalent features.' },
    { id: 'ADR-003', text: 'Single Android module with package boundaries (protocol/net/data/web) instead of multiple modules — less build complexity.' },
    { id: 'ADR-004', text: 'Atomic file cache instead of Room — hash verify → temp file → rename, keeping the previous revision.' },
    { id: 'ADR-005', text: 'Rules, macros and alerts live in the profile revision — consistent apply, rollback and export.' },
    { id: 'ADR-006', text: 'NAudio pinned to 2.2.1 — the newer 3.x API could not be verified.' },
    { id: 'ADR-007', text: 'Android toolchain pinned: AGP 8.13.0, Kotlin 2.2.20, Compose BOM 2025.10, compile/target 36, minSdk 29. AGP 9 deferred.' },
    { id: 'ADR-008', text: 'Two pairing paths: QR (256-bit nonce) and manual (50-bit short code + 26-char SPKI fingerprint). No IP-only authentication.' },
    { id: 'ADR-009', text: 'Admin sensors run in a separate read-only process (SensorHelper) instead of running the engine elevated.' },
    { id: 'ADR-010', text: 'Wi‑Fi Direct not exposed — real-device compatibility cannot be verified.' },
    { id: 'ADR-011', text: 'Microsoft.Data.Sqlite updated to 10.0.15 — resolves GHSA-2m69-gcr7-jv3q.' },
    { id: 'ADR-012', text: 'MIT license — free to read, change and redistribute, with no warranty. Third-party notices are kept separately.' },
    { id: 'ADR-013', text: 'HTML UI (WebView/WebView2) — consistent design and faster iteration. Costs: WebView runtime dependency, an extra security boundary, and device performance/touch verification.' },
  ],
};

export function getChangelog(lang: 'ko' | 'en'): ChangelogContent {
  return lang === 'ko' ? ko : en;
}
