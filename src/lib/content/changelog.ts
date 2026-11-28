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
  artifactsLabel: 'SHA-256 체크섬',
  releases: [
    {
      version: '1.3.0',
      date: '2026-11-28',
      title: '테마 스튜디오 · 위젯 5종 · 성능 안전장치',
      summary:
        'Studio에 36종 갤러리의 테마 스튜디오와 매크로 비주얼 편집기를 넣고, 태블릿·폰에 위젯 타일 5종과 3D 틸트·컨페티 같은 애니메이션, FPS 기반 자동 성능 조절을 더했습니다.',
      groups: [
        {
          title: 'Studio (PC)',
          items: [
            '테마 스튜디오: 36종 갤러리(마우스를 올리면 실제 애니메이션), 검색·태그 필터, 배경 효과 24종·팔레트 8색·오버레이·배경 이미지/영상, 색상 11개, 타일 재질 9종·모양 5종, 글꼴 6종, 터치 효과 8종·대기 모션 6종·페이지 전환 8종을 편집합니다.',
            '랜덤 생성, JSON 직접 편집, 복제, `.traytheme` 가져오기·내보내기와 현재 페이지·모든 페이지·대기 화면 적용을 지원하고, 미리보기는 태블릿과 같은 엔진입니다.',
            '편집기 도구: 그라디언트·테두리·아이콘 크기·라벨 위치·배지, 활성 상태 스타일, 여러 타일 일괄 편집, 스타일 복사/붙여넣기, 편집 기록, 폰 미리보기.',
            '새 타일(타이머·메모·날씨·달력·사진 슬라이드)과 설정 › 날씨(Open-Meteo, 켠 경우에만 약 1km로 반올림한 좌표 전송).',
          ],
        },
        {
          title: '태블릿 / 폰 앱',
          items: [
            '위젯 타일 5종(타이머·메모·날씨·달력·사진 슬라이드) — PC가 꺼져 있어도 동작합니다.',
            '극강 애니메이션: 누른 위치로 기우는 3D 틸트, 길게 누르기 충전 링, 성공 컨페티/실패 글리치, 페이지 스플래시, 자이로 패럴랙스, 대기 화면 시네마틱 전환.',
            '성능 안전장치: 실제 FPS·그리기 시간을 측정해 최고 → 균형 → 절전 → 정지 화면으로 자동 조절하고, 배터리 15% 이하·과열 시 절전으로 제한합니다. 설정 › 그래픽 품질에서 현재 FPS를 확인합니다.',
            '태블릿 APK 파일 이름이 `TRAY_Control_Deck_Tablet.apk`로 바뀌었습니다. 패키지(`com.tray.controldeck`)는 그대로라 기존 설치 위에 업데이트됩니다.',
          ],
        },
        {
          title: '매크로 비주얼 편집기',
          items: [
            '단계를 노드로 잇는 플로우차트. 조건의 참/거짓 분기를 나란히 보여 주고 반복·그룹은 컨테이너로 표시합니다.',
            '끌어다 놓기로 순서와 분기 위치를 바꾸고, 노드 사이 ＋로 원하는 위치에 추가합니다. 복제·삭제 단축키, 확대·축소, 필드 빠른 선택을 지원합니다.',
            '실행 중인 단계가 실시간으로 빛납니다 — 엔진이 macro.state 이벤트에 현재 단계 ID를 함께 보냅니다.',
          ],
        },
        {
          title: '수정 · 배포',
          items: [
            '기기 연결 해제 사유가 전달되지 않을 수 있던 문제를 고쳤습니다(수신 취소 토큰 분리, CPU 부하 상태 테스트 10회 연속 통과).',
            'Android 앱이 슬라이드쇼 사진·테마 배경 파일을 “안 쓰는 파일”로 보고 지울 수 있던 문제를 고쳤습니다.',
            '공식 영상 테마팩 8종(`.traytheme`, 1920×1080 H.264 20초 무한 루프, CC BY 4.0)은 선택 다운로드 항목으로 별도 제공 예정이며 이 릴리스에는 첨부하지 않았습니다.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: 'fa60552bd6366dcabb4a59c4b8c465ba5dacfac6388a4e32f7907ced5bc44708' },
        { name: 'TRAY_Control_Deck_Tablet.apk', sha: 'e620cb39a2f8f300e7553c2542820d252a2703ae8a3192aaf53b6952e35c713f' },
        { name: 'TRAY_Control_Deck_Phone.apk', sha: '6eb62747b2457754b0d4fe60e0664e489214f580a550b3e3e2f8d91e10f4d138' },
        { name: 'SHA256SUMS.txt', sha: '7a76bb640b13ea495307c0500f208929571261d2f40ee3f108dbb4d2572687e1' },
      ],
    },
    {
      version: '1.2.0',
      date: '2026-11-28',
      title: '테마 엔진 v2 · 오리지널 테마 36종',
      summary:
        '폰 전용 APK를 추가하고, 오리지널 테마 36종과 애니메이션 엔진 themefx, `.traytheme` 테마팩을 도입했습니다. 테마 정의와 런타임은 JSON·JS 파일로 공개해 누구나 고칠 수 있습니다.',
      groups: [
        {
          title: '앱',
          items: [
            '폰 전용 APK `TRAY_Control_Deck_Phone.apk` 추가 — 패키지 `com.tray.controldeck.phone`, 앱 이름 “TRAY Deck Phone”이라 태블릿 앱과 별도 앱으로 함께 설치되고 페어링도 따로 합니다.',
            '폰 앱은 세로 고정이며 타일을 3열(가로로 돌리면 5열)로 다시 배치하고 페이지는 위아래로 스크롤됩니다.',
            '태블릿 APK(`TRAY_Control_Deck.apk`)는 패키지 `com.tray.controldeck` 그대로라 기존 설치 위에 업데이트됩니다.',
          ],
        },
        {
          title: '테마 36종',
          items: [
            '모두 오리지널 디자인이고 `themes/builtin/*.json` 파일 하나가 테마 하나입니다(예: NEON CITY, DIGITAL RAIN, NORTHERN AURORA, SAKURA, MOLTEN CORE, HOLOGRAM, GOLD LUXE, DRAGON FIRE).',
            '새 기본 프로필의 페이지 테마를 MIDNIGHT GLASS / FUTURISTIC / NEON CITY / DIGITAL RAIN / GAMER PRO / STORM BREAKER로 바꿨습니다. 기존 프로필은 그대로입니다.',
            '적용할 때 사용 중인 내장 테마의 최신 정의를 리비전에 함께 저장해, 구버전 태블릿도 새 테마를 표시할 수 있습니다.',
          ],
        },
        {
          title: 'themefx 엔진',
          items: [
            '배경 효과 24종(화면에 보이는 페이지만 실행, FPS·해상도 상한, 저전력·과열 시 감속), 터치 효과 8종, 타일 재질 9종, 모양 5종, 대기 모션 6종, 오버레이 6종, 페이지 전환 8종.',
            '타일 순차 등장, 배경의 터치 반응, 대기 화면에도 테마 효과를 적용합니다.',
          ],
        },
        {
          title: '테마팩 · 확장',
          items: [
            '`.traytheme`는 테마 여러 개와 이미지·영상을 묶은 ZIP입니다. 가져오기·내보내기와 경로 순회·해시·크기·형식 검증을 지원합니다(엔진 IPC `theme.importPack` / `theme.exportPack`).',
            'JSON Schema와 Theme Lab(브라우저 미리보기)을 제공하고, 모르는 필드는 보존하며 모르는 효과 이름은 경고 후 기본값으로 표시합니다.',
          ],
        },
      ],
    },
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
  artifactsLabel: 'SHA-256 checksums',
  releases: [
    {
      version: '1.3.0',
      date: '2026-11-28',
      title: 'Theme studio · five widgets · performance guard',
      summary:
        'Studio gains a 36-theme studio and a visual macro editor; the tablet and phone apps gain five widget tiles, 3D tilt and confetti animations, and automatic FPS-based performance scaling.',
      groups: [
        {
          title: 'Studio (PC)',
          items: [
            'Theme studio: a 36-theme gallery (hover plays the real animation), search and tag filters, 24 backgrounds, 8-colour palettes, overlays, image/video backdrops, 11 colours, 9 tile surfaces, 5 shapes, 6 fonts, 8 press effects, 6 idle motions and 8 page transitions.',
            'Random generation, direct JSON editing, duplicate, `.traytheme` import/export, and applying to the current page, every page or the ambient screen — with the same engine as the tablet.',
            'Editor tools: gradient, border, icon size, label position and badges; active-state styles; multi-tile editing; style copy/paste; edit history; phone preview.',
            'New tile types (timer, memo, weather, calendar, photo slideshow) and Settings › Weather (Open-Meteo; coordinates rounded to about 1 km and sent only when enabled).',
          ],
        },
        {
          title: 'Tablet / phone app',
          items: [
            'Five widget tiles (timer, memo, weather, calendar, photo slideshow) that work while the PC is off.',
            'Full animation set: 3D tilt toward the touch point, long-press charge ring, confetti on success and glitch on failure, page splash, gyro parallax and a cinematic ambient-screen transition.',
            'Performance guard: real FPS and draw time drive best → balanced → saver → still, recovering when headroom returns; below 15% battery or on overheat it stays in saver. Settings › Graphics quality shows the current FPS.',
            'The tablet APK is now `TRAY_Control_Deck_Tablet.apk`. The package (`com.tray.controldeck`) is unchanged, so it updates over an installed build.',
          ],
        },
        {
          title: 'Visual macro editor',
          items: [
            'A flowchart of steps as nodes; condition branches sit side by side and loops/groups become containers.',
            'Drag to reorder and to move into another branch or loop; add with ＋ between nodes. Duplicate/delete shortcuts, zoom and quick field picking are supported.',
            'The running step lights up live — the engine now sends the current step ID in macro.state events.',
          ],
        },
        {
          title: 'Fixes · distribution',
          items: [
            'Fixed the device-disconnect reason sometimes being lost (receive cancellation token split; ten consecutive passes under CPU load).',
            'Fixed the Android app treating slideshow photos and theme backdrop files as unused and deleting them.',
            'The eight official video theme packs (`.traytheme`, 1920×1080 H.264, 20 s seamless loop, CC BY 4.0) are an optional download that ships separately — they are not attached to this release.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: 'fa60552bd6366dcabb4a59c4b8c465ba5dacfac6388a4e32f7907ced5bc44708' },
        { name: 'TRAY_Control_Deck_Tablet.apk', sha: 'e620cb39a2f8f300e7553c2542820d252a2703ae8a3192aaf53b6952e35c713f' },
        { name: 'TRAY_Control_Deck_Phone.apk', sha: '6eb62747b2457754b0d4fe60e0664e489214f580a550b3e3e2f8d91e10f4d138' },
        { name: 'SHA256SUMS.txt', sha: '7a76bb640b13ea495307c0500f208929571261d2f40ee3f108dbb4d2572687e1' },
      ],
    },
    {
      version: '1.2.0',
      date: '2026-11-28',
      title: 'Theme engine v2 · 36 original themes',
      summary:
        'Adds a phone-only APK, 36 original themes, the themefx animation engine and `.traytheme` packs. Theme definitions and the runtime are plain JSON and JS so anyone can change them.',
      groups: [
        {
          title: 'Apps',
          items: [
            'New phone-only APK `TRAY_Control_Deck_Phone.apk` — package `com.tray.controldeck.phone`, app name “TRAY Deck Phone”, so it installs beside the tablet app and pairs separately.',
            'The phone app is portrait-only: tiles reflow into three columns (five when rotated) and pages scroll vertically.',
            'The tablet APK (`TRAY_Control_Deck.apk`) keeps `com.tray.controldeck` and updates over an installed build.',
          ],
        },
        {
          title: '36 themes',
          items: [
            'Every theme is original and one `themes/builtin/*.json` file is one theme (NEON CITY, DIGITAL RAIN, NORTHERN AURORA, SAKURA, MOLTEN CORE, HOLOGRAM, GOLD LUXE, DRAGON FIRE and more).',
            'New default profiles use MIDNIGHT GLASS / FUTURISTIC / NEON CITY / DIGITAL RAIN / GAMER PRO / STORM BREAKER. Existing profiles are untouched.',
            'Applying a built-in theme stores its latest definition in the revision, so older tablets can still render a new theme.',
          ],
        },
        {
          title: 'themefx engine',
          items: [
            '24 backgrounds (only the visible page runs; FPS and resolution caps; slower on low power or heat), 8 press effects, 9 tile surfaces, 5 shapes, 6 idle motions, 6 overlays and 8 page transitions.',
            'Staggered tile entrance, background touch response, and theme effects on the ambient screen too.',
          ],
        },
        {
          title: 'Packs · extensibility',
          items: [
            'A `.traytheme` is a ZIP of themes plus images and video, with import/export and path, hash, size and format validation (engine IPC `theme.importPack` / `theme.exportPack`).',
            'A JSON Schema and Theme Lab browser preview are provided; unknown fields are preserved and unknown effects warn and fall back to defaults.',
          ],
        },
      ],
    },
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
