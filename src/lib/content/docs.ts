import type { DocPage } from './types';
import { DOC_LINKS } from '../site';
import type { Lang } from '../i18n';
import { ja } from './docs.ja';
import { zh } from './docs.zh';

/**
 * 문서 페이지 콘텐츠.
 * 원문은 본체 저장소의 docs/ 이며, 여기에는 웹에서 읽기 좋은 요약·표·링크를 둔다.
 * 수치와 검증 상태는 evidence/TEST_REPORT.md · docs/KNOWN_LIMITATIONS.md 와 일치해야 한다.
 */

const ko: DocPage = {
  title: '문서',
  lead: '설치부터 페어링, 편집기, 영상, 아키텍처, 프로토콜, 보안 모델, 알려진 제한까지 — 제품을 이해하고 검증하는 데 필요한 문서를 한곳에 모았습니다.',
  updated: '2026-12-02',
  sections: [
    {
      id: 'overview',
      title: '개요',
      summary: '무엇을 하는 앱이고, 무엇을 하지 않는지',
      blocks: [
        {
          k: 'p',
          text: 'TRAY Control Deck은 Windows PC를 Android 태블릿에서 스트림덱처럼 조작하고, PC의 CPU·GPU·메모리·네트워크 상태를 같은 화면에서 보는 프로그램입니다. **기본은 같은 LAN 직결이며 계정·중앙 서버가 없습니다.** v2.2.0의 원격 접속은 사용자가 Studio에서 직접 켜야 동작하고, 그때도 로그인 계정과 운영 서버 없이 P2P 또는 계정 없는 터널로 연결합니다.',
        },
        {
          k: 'table',
          head: ['구성', '파일', '역할'],
          rows: [
            ['Engine', '`TrayControlDeck.Engine.exe`', '트레이 상주. 버튼 실행, 센서 수집, 태블릿 연결, SQLite 저장'],
            ['Studio', '`TrayControlDeck.Studio.exe`', '페이지·버튼·센서·매크로·자동화·테마 편집 (HTML UI / WebView2)'],
            ['Player', '`TRAY_Control_Deck_Tablet.apk` (한국어 기본) · `…_Tablet_EN.apk` (English)', '태블릿 조작대·대기 화면·영상 재생 (로컬 HTML UI)'],
          ],
        },
        { k: 'h3', text: '설계 원칙' },
        {
          k: 'ul',
          items: [
            '태블릿은 PC에 등록된 **타일 ID와 제스처만** 보냅니다. 셸 문자열을 실행하는 LAN 엔드포인트가 없습니다.',
            '끊긴 동안 누른 버튼은 저장하지 않으며, 다시 연결돼도 **자동으로 실행하지 않습니다.**',
            '엔진은 일반 사용자 권한(`asInvoker`)으로 실행하고 UAC·UIPI·잠금 화면을 우회하지 않습니다.',
            '센서 미지원은 `0`이 아니라 `null` + `UNSUPPORTED`로 표시합니다. 가짜 값을 만들지 않습니다.',
            '외부 서버·클라우드·계정을 추가하지 않습니다. 데이터는 두 기기 안에만 있습니다.',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '검증 상태 (2026-12-02)',
          text: '자동 테스트는 v2.2.0 기준 .NET **315/315**(Windows 11 러너·Ubuntu 러너 모두), Android 단위 테스트·lint·APK 4종 빌드, i18n 게이트 6개 검사, 웹 번들 89파일 검사, Playwright UI 점검이 통과했습니다 — CI Run #28의 8개 잡(i18n·웹 번들·UI 점검·Windows·Linux·macOS·Android·릴리스)이 모두 성공했습니다. 그러나 **Windows PC·태블릿 실기기 시험은 아직 수행되지 않았습니다** — 실기기에서의 원격 접속(NAT 통과·터널 지연)은 네트워크 조건에 따라 달라질 수 있습니다. v2.2.0은 원격 접속 릴리스로, 설치 파일 8종(Windows·태블릿·폰 각 2종 + Linux·macOS 호스트)과 OTA 번들·전체 소스 ZIP·SHA256SUMS.txt를 함께 게시합니다. 자세한 내용은 [알려진 제한](#limitations)을 먼저 읽어 주세요.',
        },
        { k: 'h3', text: '문서 지도' },
        {
          k: 'links',
          items: [
            { label: '한국어 사용 설명서', href: DOC_LINKS.readmeKo, note: '전체 설치·문제 해결' },
            { label: 'English user manual', href: DOC_LINKS.readmeEn, note: 'full manual' },
            { label: '아키텍처', href: DOC_LINKS.architecture, note: '모듈·데이터 흐름' },
            { label: '프로토콜 v1', href: DOC_LINKS.protocol, note: '메시지·HTTPS 경로' },
            { label: '위협 모델', href: DOC_LINKS.threatModel, note: '위협 → 방어 → 시험' },
            { label: '알려진 제한', href: DOC_LINKS.limitations, note: '미검증·조건부' },
            { label: '테스트 보고서', href: DOC_LINKS.testReport, note: 'T001–T095' },
          ],
        },
      ],
    },
    {
      id: 'remote',
      title: '원격 접속 (v2.2.0)',
      summary: 'LAN → P2P → 터널, 모두 종단간 암호화',
      blocks: [
        {
          k: 'p',
          text: '기본 연결은 같은 LAN입니다. v2.2.0은 **사용자가 Studio에서 직접 켜야만** PC를 밖에서 열어 줍니다. 순서는 LAN 직접 → P2P → 터널이고, 어느 경로든 PC와 덱 사이의 명령은 X25519 → HKDF-SHA256 → AES-256-GCM으로 암호화되어 중계자·터널 제공자가 내용을 볼 수 없습니다.',
        },
        {
          k: 'table',
          head: ['경로', '계정', '중앙 서버', '내용 노출'],
          rows: [
            ['LAN 직접', '없음', '없음', '기기 사이 암호화'],
            ['P2P (공용 STUN + QR 초대)', '없음', '없음 (STUN은 공인 주소 확인용)', 'E2EE'],
            ['터널 (Cloudflare Quick Tunnel)', '없음', 'Cloudflare 터널', 'E2EE — 제공자도 내용 불가'],
          ],
          caption: '세 경로 모두 로그인 계정이 없습니다',
        },
        {
          k: 'h3',
          text: '켜고 확인하는 순서',
        },
        {
          k: 'ol',
          items: [
            'Studio → **연결·기기**에서 원격 접속을 켭니다.',
            '터널을 쓰면 상태와 공개 주소·QR이 표시됩니다. PC에 `cloudflared`가 없으면 상태가 `missing`으로 나오고 내려받기 주소를 안내합니다.',
            '덱에서 QR로 주소를 열고, **양쪽 화면의 8자리 확인 코드가 같을 때만** 연결합니다. 다르면 즉시 끊으세요 — 중간자가 끼어들었다는 뜻입니다.',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '실기기 미검증 (정직한 경계)',
          text: '이 릴리스의 원격 경로는 가짜 `cloudflared` 자식 프로세스와 루프백 + 15% 손실 시뮬레이션으로 검증했습니다. 실제 Windows `cloudflared.exe`, 실제 Android 기기, 대칭형 NAT 통과, 원격 RTT·프레임률은 아직 확인하지 않았습니다. Android는 LAN 직접과 터널(E2EE)로 원격 조작하고, P2P는 PC(Windows) 쪽에서 동작합니다.',
        },
      ],
    },
    {
      id: 'quickstart',
      title: '설치와 페어링',
      summary: '같은 공유기 · 설치 · QR 1회',
      blocks: [
        {
          k: 'p',
          text: 'PC와 태블릿을 **같은 공유기**에 연결하고, Windows 네트워크 프로필을 **개인**으로 설정하는 것이 출발점입니다. 게스트 Wi‑Fi·호텔 Wi‑Fi는 기기 간 통신을 막는 경우(AP 격리)가 많아 연결되지 않습니다.',
        },
        {
          k: 'table',
          head: ['대상', '요구 사항'],
          rows: [
            ['PC', 'Windows 10 1903+ / Windows 11 x64 (개발·빌드 대상: Windows 11)'],
            ['태블릿', 'Android 10(API 29) 이상, 권장 가로 화면 (예: Galaxy Tab S6 Lite)'],
            ['네트워크', '같은 공유기의 LAN/Wi‑Fi. 사설 주소. 인터넷 불필요'],
          ],
        },
        { k: 'h3', text: '1. Windows 설치' },
        {
          k: 'ol',
          items: [
            '`TRAY_Control_Deck_Setup.exe`를 실행합니다.',
            'SmartScreen이 뜨면 배포처의 SHA-256과 파일 해시를 먼저 비교합니다: `Get-FileHash .\\TRAY_Control_Deck_Setup.exe -Algorithm SHA256`.',
            '해시가 같으면 **추가 정보 → 실행**. 백신을 끌 필요는 없습니다.',
            '구성요소 기본값(엔진+Studio, 방화벽 허용, 자동 시작, PresentMon)을 유지합니다.',
            '설치 후 Studio가 열리고 트레이에 TRAY 아이콘이 생깁니다.',
          ],
        },
        { k: 'h3', text: '2. Android 설치' },
        {
          k: 'ol',
          items: [
            '`TRAY_Control_Deck_Tablet.apk`를 태블릿으로 옮깁니다. English 에디션은 `TRAY_Control_Deck_Tablet_EN.apk`이고 같은 앱입니다.',
            '내 파일 앱에서 APK를 열고, “출처를 알 수 없는 앱” 허용을 **해당 파일 앱에만** 허용합니다.',
            '같은 서명 키의 새 버전을 설치하면 페어링과 데이터가 유지됩니다.',
          ],
        },
        { k: 'h3', text: '3. QR 페어링 (최초 1회)' },
        {
          k: 'ol',
          items: [
            'Studio → **연결 · 기기** → **QR 코드 만들기** (120초, 1회용).',
            '태블릿 앱 → **QR 스캔** → 카메라 권한 허용 → PC 화면의 QR을 비춥니다.',
            'PC의 “새 태블릿이 연결을 요청했습니다” 창에서 기기를 확인하고 **예(승인)**.',
            '태블릿이 조작대를 받아오고 MAIN 페이지가 표시됩니다. 이후에는 앱을 열면 자동 연결됩니다.',
          ],
        },
        { k: 'h3', text: '카메라가 없을 때 · 기기 해제' },
        {
          k: 'ul',
          items: [
            '수동 연결: Studio의 QR 아래에 있는 **PC 주소 / 포트 / 보안 지문(26자) / 일회용 코드**를 태블릿에 입력합니다.',
            'IP 주소만으로는 인증하지 않으며, 보안 지문이 다르면 연결을 거부합니다.',
            '기기 해제: Studio → 연결 · 기기 → *연결 해제(인증 철회)* 또는 트레이 메뉴. 해제된 태블릿은 즉시 끊기고 새 QR이 필요합니다.',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '연결이 안 될 때',
          text: '태블릿 앱 → 설정 → **연결 진단**이 네트워크 → 같은 LAN → TCP 포트 → TLS 키 → 인증 순서로 어디서 막히는지 보여 줍니다. PC 트레이 아이콘, 네트워크 프로필(개인), 공유기 AP 격리를 차례로 확인하세요. “PC 보안 키가 다릅니다”는 경고는 무시하지 말고, PC를 재설치·초기화한 경우에만 재페어링하세요.',
        },
      ],
    },
    {
      id: 'languages',
      title: '언어와 에디션',
      summary: 'ko · en · ja · zh-CN · 첫 실행 선택',
      blocks: [
        {
          k: 'p',
          text: 'v1.4.0부터 프로그램 전체를 **한국어·English·日本語·中文** 네 언어로 쓸 수 있습니다. v1.5.0은 남아 있던 한국어 영역(트레이·검증·날씨·테마팩·센서 도우미·클래식 화면·Android 진단)까지 마무리하는 버전입니다.',
        },
        {
          k: 'table',
          head: ['항목', '내용'],
          rows: [
            ['지원 언어', 'ko · en · ja · zh-CN (`i18n/{ko,en,ja,zh-CN}.json`, 1,395키)'],
            ['언어 결정 순서', '사용자가 고른 언어 → OS 언어(Windows UI 언어 / Android 시스템 로캘) → 영어'],
            ['선택하는 곳', 'NSIS 설치 프로그램 · 첫 실행 화면 · Studio 설정 · 태블릿·폰 설정'],
            ['에디션', '한국어 기본판과 English 에디션. 같은 패키지 ID·서명 키·versionCode를 쓰므로 **서로 덮어쓰기 업데이트**됩니다(기본 언어만 다름)'],
            ['설치 파일', 'Setup.exe / Setup_EN.exe / Tablet.apk / Tablet_EN.apk / Phone.apk / Phone_EN.apk'],
            ['형식', '날짜·시간·숫자는 선택한 언어 형식을 따릅니다(요일·월 이름 포함)'],
          ],
        },
        {
          k: 'ul',
          items: [
            '언어를 바꾸면 화면 문구·오류 메시지·알림이 즉시 따라갑니다. 재시작이 필요한 화면은 안내를 표시합니다.',
            '영어는 한국어보다 길어지므로 버튼·칩·타일 라벨의 폭과 줄바꿈을 따로 확인했습니다.',
            '번역 검사: 키·보간 변수·복수형 일치, 미번역 0, 렌더링 시 한글 0자·JS 오류 0 (`evidence/i18n-preview/`).',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'v1.4.0은 설치 파일을 배포하지 않았습니다',
          text: 'v1.4.0의 다국어 작업은 소스와 렌더링 검사로 완성되었지만, 이 환경에는 빌드 도구와 서명 키가 없어 설치 파일을 만들지 못했습니다. v1.5.0 릴리스에서 Windows·태블릿·폰 각 2종과 Linux·macOS 호스트까지 **8종**을 함께 빌드해 게시했고, 지금 내려받을 수 있는 배포본은 v1.5.0 입니다.',
        },
      ],
    },
    {
      id: 'update',
      title: '업데이트와 확장 연동',
      summary: '앱 내 자동 업데이트 · OBS · 디스코드 · 미디어 · 사운드 테마',
      blocks: [
        {
          k: 'h3',
          text: '앱 내 자동 업데이트 (v1.5.0)',
        },
        {
          k: 'ol',
          items: [
            'Studio와 태블릿·폰 앱이 `https://tray-control-deck.pages.dev/api/version`을 조회합니다.',
            '응답의 `version`·`productVersion`을 현재 버전과 비교해 새 버전이 있으면 배너·모달로 알립니다.',
            '`targets`에서 자기 플랫폼·에디션 항목을 골라 `downloadUrl`·`sha256`·`size`를 받습니다. `status`가 `pending`이면 파일이 아직 없다는 뜻이므로 설치를 권하지 않습니다.',
            '파일을 받은 뒤 SHA-256을 대조하고, 일치하면 설치 안내를 띄웁니다. 오프라인이거나 응답이 없으면 아무 것도 띄우지 않습니다.',
          ],
        },
        {
          k: 'code',
          title: 'GET /api/version (요약)',
          text: '{\n  "ok": true, "schemaVersion": 4, "version": "1.6.1", "releaseStatus": "published",\n  "productVersion": { "version": "1.6.1", "status": "published" },\n  "targets": [\n    { "id": "windows", "edition": "ko", "status": "available",\n      "version": "1.6.1", "fileName": "TRAY_Control_Deck_Setup.exe",\n      "size": 66310419, "sha256": "9db13d15…", "downloadUrl": "https://github.com/…" }\n  ],\n  "latestStable": { "version": "1.6.1", "tag": "v1.6.1" },\n  "ota": { "bundleVersion": "1.6.1", "minNativeVersion": "1.6.1",\n           "bundleUrl": "https://github.com/…/tray-deck-web-bundle-1.6.1.zip",\n           "size": 651007, "sha256": "04b89577…", "status": "available",\n           "rollout": { "percent": 100, "channel": "stable", "state": "active" } },\n  "releases": [ { "version": "1.6.1", "installerCount": 8 },\n                { "version": "1.5.0", "installerCount": 8 },\n                { "version": "1.3.0", "installerCount": 3 } ]\n}',
        },
        {
          k: 'h3',
          text: 'OBS · 디스코드 · Windows 미디어 (v1.5.0)',
        },
        {
          k: 'ul',
          items: [
            'OBS WebSocket v5 — 현재 장면, 방송·녹화 시작/정지, 소스 음소거를 타일에서 읽고 제어합니다.',
            'Discord — 음소거·디픈 상태와 제어.',
            'Windows 미디어(SMTC) — 재생·일시정지와 곡·아티스트 정보를 타일·매크로에 연결합니다.',
            '이 상태·액션은 Studio 에디터와 매크로 플로우에서 그대로 고를 수 있습니다.',
          ],
        },
        {
          k: 'h3',
          text: '사운드 반응형 테마 & 햅틱 (v1.5.0)',
        },
        {
          k: 'ul',
          items: [
            'Windows 엔진이 WASAPI 루프백으로 오디오 레벨·피크를 읽어 WebSocket으로 보냅니다(스로틀링·끄기 토글).',
            '테마의 글로우·펄스가 비트와 음량에 반응하고, 테마 스튜디오 미리보기에서 강도를 조절합니다.',
            'Android는 터치·길게 누르기·매크로 완료에 햅틱 피드백을 주며 설정에서 끌 수 있습니다.',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '상태 표기',
          text: 'v1.5.0 항목은 개발 지시서 기준으로 이 문서에 적었습니다. 빌드·실기기 검증 결과는 릴리스 때 `evidence/TEST_REPORT.md`에 기록하며, 확인되지 않은 동작을 완료로 적지 않습니다.',
        },
      ],
    },
    {
      id: 'ota',
      title: 'v1.6.1 OTA 풀 소스 업데이트',
      summary: '번들 ZIP · SHA-256 · 원자적 폴더 스왑 · 3초 자동 롤백',
      blocks: [
        {
          k: 'p',
          text: 'v1.6.1은 네이티브(APK·Setup)와 UI 소스를 나눕니다. 소켓·햅틱·지문/PIN·파일 입출력·WebView 컨테이너는 APK에 남고, UI·테마·언어팩·프리셋·동작 카탈로그는 `tray-deck-web-bundle-1.6.1.zip`으로 내려옵니다.',
        },
        {
          k: 'ol',
          items: [
            '**버전 체크** — `GET /api/version`의 `ota.bundleVersion`·`ota.minNativeVersion`을 현재 네이티브 버전과 비교합니다. 낮으면 번들 대신 새 설치 파일을 안내합니다.',
            '**사용자 승인** — 패치노트 모달에 바뀌는 범위·크기·해시를 보여 주고, 버튼을 누른 뒤에만 다운로드합니다.',
            '**SHA-256 검증** — 받는 동안 해시를 계산해 `ota.sha256`과 비교합니다. 다르면 `.part` 파일을 지우고 적용하지 않습니다.',
            '**원자적 폴더 스왑** — 스테이징 폴더에 푼 뒤 `active-bundle.json` 포인터만 새 버전으로 바꾸고 WebView를 새로고침합니다.',
            '**3초 자동 롤백** — 새 번들이 3초 안에 첫 화면을 그리지 못하면 직전 번들로, 없으면 앱에 내장된 기본 번들로 되돌립니다.',
          ],
        },
        {
          k: 'code',
          title: 'GET /api/version → ota (v1.6.1)',
          text: '"ota": {\n  "bundleVersion": "1.6.1",\n  "minNativeVersion": "1.6.1",\n  "fileName": "tray-deck-web-bundle-1.6.1.zip",\n  "bundleUrl": "https://github.com/traydev0328/tray-control-deck/releases/download/v1.6.1/tray-deck-web-bundle-1.6.1.zip",  // 실제 번들 URL\n  "size": 651007,\n  "sha256": "04b895771df7096c2c2a22efccf33e7cfc7b058b32f1f428853c2d1bec753968",\n  "status": "available", // 사용 가능. 번들이 없으면 pending_upload·missing_bundle\n  "rollout": { "percent": 100, "channel": "stable", "state": "active" },\n  "rollback": { "watchMs": 3000, "fallback": ["previous-bundle", "builtin"] },\n  "applies": ["ui", "themes", "i18n", "presets", "actions"]\n}',
        },
        {
          k: 'note',
          tone: 'ok',
          title: '2026-11-28 v1.6.1 릴리스로 게시',
          text: '번들 `tray-deck-web-bundle-1.6.1.zip`(650,889 B, SHA-256 `04b89577…`)이 GitHub Release v1.6.1에 올라가 `/api/version`의 `ota.status`가 `available`, `rollout.state`가 `active`입니다. 다운로드 페이지의 버전 아카이브에도 v1.6.1이 최신 안정판으로 나옵니다. 실기기에서의 자동 롤백 동작은 아직 별도 검증 전입니다.',
        },
        {
          k: 'links',
          items: [
            { label: '다운로드 페이지에서 흐름 보기', href: '/downloads#ota', note: '5단계 인터랙티브 다이어그램' },
            { label: '커뮤니티 프리셋 API', href: '/api/presets', note: '게임 · OBS · 코딩 · 생산성' },
          ],
        },
      ],
    },
    {
      id: 'editor',
      title: '조작대 만들기',
      summary: '페이지 · 타일 · 센서 · 적용',
      blocks: [
        {
          k: 'p',
          text: 'Studio의 **조작대 편집**에서 페이지와 격자(열/행)를 정하고, 앱·센서·미디어 타일을 배치합니다. 편집 결과는 **적용(Apply)** 할 때만 revision으로 커밋되어 태블릿에 전송됩니다.',
        },
        {
          k: 'ol',
          items: [
            '왼쪽 **+ 추가**로 페이지를 만들고, 오른쪽 속성에서 격자(예: 5×3)와 테마를 고릅니다.',
            '**버튼 라이브러리** → *앱 검색* → 여러 앱 선택 → *선택 앱으로 버튼 만들기*. 빈 칸에 자동 배치되고 실제 아이콘을 추출합니다.',
            '**센서** 화면에서 센서를 고르고 *센서 타일 만들기* (CPU 사용률, GPU 온도 등).',
            '타일을 **드래그로 이동**, 오른쪽 아래 노란 핸들로 **크기 조절**. 겹치면 빨간/주황 테두리로 표시됩니다.',
            '상단 **태블릿에 적용**(Ctrl+S). 태블릿이 새 revision을 받으면 “태블릿 수신 rN ✓”가 표시됩니다.',
            '태블릿에서 **좌우로 밀어** 페이지를 넘깁니다. 버튼을 누른 채 밀면 실행되지 않습니다.',
          ],
        },
        {
          k: 'ul',
          items: [
            '다중 선택은 삭제·복사용이며, 드래그 이동은 한 번에 한 타일입니다.',
            '이미지 크롭 편집기는 없고(채우기/맞추기/아이콘), 영상 썸네일 자동 생성도 없습니다(포스터 수동 지정).',
            '세로 모드는 같은 격자를 세로 화면에 맞춰 표시하며, 별도 세로 레이아웃을 편집하지는 않습니다.',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '미리보기와 실제 동작',
          text: '편집 화면의 미리보기는 PC를 조작하지 않습니다. 버튼이 실제 동작에 연결됐는지는 타일 아랫줄의 동작 종류 또는 **▶ 실행 테스트**로 확인하세요.',
        },
        { k: 'h3', text: '백업과 이동' },
        {
          k: 'ul',
          items: [
            '자동 백업: 변경이 있으면 하루 1회, 최근 7일 + 4주 보관. Studio → 데이터 · 백업에서 수동 백업·검증·복구.',
            '복구 전 현재 상태가 자동 백업되고 기기 페어링은 유지됩니다.',
            '`.traydeck` 내보내기/가져오기로 다른 PC로 옮길 수 있습니다. 가져온 스크립트·전원 동작·절대 경로·자동화 규칙은 **검토 후 직접 활성화**해야 합니다.',
            '데이터 위치: `%LOCALAPPDATA%\\TRAY\\ControlDeck\\` (db, assets, logs, backups). 인증 키는 DPAPI로 보호됩니다.',
          ],
        },
      ],
    },
    {
      id: 'media',
      title: '영상·미디어·전원',
      summary: '오프라인 영상 · PC 재생 · WOL',
      blocks: [
        { k: 'h3', text: '태블릿에서 재생' },
        {
          k: 'p',
          text: 'Studio → 미디어 → *파일 가져오기* → *태블릿 영상 타일* → 적용. 영상은 해시 검증 후 태블릿에 저장되어 **오프라인에서도 재생**됩니다. v1.1부터 영상은 Android System WebView의 `<video>`로 재생되므로 지원 코덱은 WebView 버전을 따릅니다(H.264/AAC MP4 권장). 재생할 수 없는 형식이면 오류와 대체 화면이 표시됩니다.',
        },
        { k: 'h3', text: 'PC에서 재생' },
        {
          k: 'ul',
          items: [
            '미디어 → *PC에서 재생 버튼* → 원본 파일 선택.',
            '전체 화면·재생 속도·모니터 지정은 VLC가 설치되어 있을 때 동작 속성에서 “VLC”를 선택합니다.',
            'YouTube/Spotify 타일은 공식 페이지/앱을 엽니다. 이미 재생 중인 미디어는 GSMTC(Windows 미디어 컨트롤)를 지원하는 앱에 한해 MEDIA 페이지에서 제어합니다.',
            'URL을 연 것을 “재생 시작”으로 간주하지 않습니다. 로그인·구독 제한 우회도 없습니다.',
          ],
        },
        { k: 'h3', text: '조건부 기능' },
        {
          k: 'table',
          head: ['기능', '조건'],
          rows: [
            ['PC 미디어 위치·속도', 'GSMTC를 지원하고 해당 기능을 공개한 앱만'],
            ['PC 영상 전체 화면·모니터 지정', 'VLC 설치 시'],
            ['동시 영상 디코딩(태블릿)', '동시 2개. 초과 타일은 정지 화면. HEVC/AV1은 기기 디코더에 따라 불가'],
            ['음악 시각화', 'Studio에서 동의해야 동작. DRM 보호 출력은 분석 불가할 수 있음'],
          ],
        },
        { k: 'h3', text: '대기 화면과 PC 켜기(WOL)' },
        {
          k: 'ul',
          items: [
            '대기 화면: 시계·센서·음악·사진·영상 모드, 전환 시간, 야간 밝기.',
            '태블릿 설정 → *화면 켜짐 유지: 충전 중에만* 권장.',
            'WOL: 유선 랜카드 선택 → BIOS에서 LAN 깨우기 켜고 **ErP 끄기** → 장치 관리자 *Wake on Magic Packet* → 빠른 시작 끄기 권장.',
            'POWER 페이지 *PC 켜기*는 매직 패킷 후 최대 2분간 실제 인증 연결을 기다립니다. 연결되면 “온라인 확인”, 아니면 “미확인”으로 표시합니다.',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '실기기 미검증',
          text: '영상 재생·코덱·GSMTC·DDC/CI·WOL은 실기기에서 아직 확인되지 않았습니다. 자동 테스트는 상호운용에서 실제 MP4 자산의 동기화·해시 일치까지만 검증했습니다.',
        },
      ],
    },
    {
      id: 'themes',
      title: '테마 만들기',
      summary: 'JSON 하나 · `.traytheme` ZIP · 업로드',
      blocks: [
        {
          k: 'p',
          text: '테마는 **JSON 파일 하나**입니다. Studio › 테마 스튜디오에서 내장 36종 중 하나를 복제해 색·효과를 바꾸고 `.traytheme`로 내보내면, 그 파일이 곧 배포물이 됩니다. 코드는 필요 없습니다.',
        },
        { k: 'h3', text: '`.traytheme` 구조 (ZIP)' },
        {
          k: 'code',
          title: 'my-theme.traytheme',
          text: 'pack.json          { "format": "traytheme", "formatVersion": 1, "name": "…", "author": "…", "license": "CC-BY-4.0" }\nthemes/<id>.json   테마 정의 1~64개 (themeId = 파일 이름)\nassets/<sha256>.<png|jpg|webp|gif|svg|mp4|webm>   파일 이름 = 내용의 SHA-256\npreview.png, LICENSE.txt, README.md   (선택)',
        },
        {
          k: 'ul',
          items: [
            '`pack.json`과 `themes/`가 ZIP **최상위**에 와야 합니다. 폴더로 한 번 더 감싸면 가져오기가 실패합니다.',
            '`assets/`의 파일 이름은 내용의 SHA-256이어야 하고, 가져올 때 검증합니다.',
            '경로 순회(`../`), 심볼릭 링크, 실행 파일이 있으면 아무것도 저장하지 않고 거부합니다.',
            '테마 한 개만 고칠 때는 JSON 파일 하나를 그대로 올려도 됩니다.',
          ],
        },
        { k: 'h3', text: '테마 JSON 필드' },
        {
          k: 'table',
          head: ['필드', '값'],
          rows: [
            ['`themeId` · `name`', '필수. themeId는 영문·숫자·`. _ -` 1~64자 고유값, name은 1~60자'],
            ['`formatVersion`', '테마 형식 2'],
            ['`author` · `description` · `tags[]`', '선택. 설명 500자, 태그 24자 × 20개'],
            ['`tokens`', '색 11개 + radius · spacing · shadow · glow · font · labelCase'],
            ['`motion`', 'pageTransition · press · idle · durationMs · pressScale · stagger'],
            ['`fx`', 'background(24종) · intensity · speed · colors[] · overlay · interactive · assetHash'],
            ['`tile`', 'surface(9종) · shape(5종) · iconStyle · border · blur'],
          ],
        },
        {
          k: 'p',
          text: '모르는 필드는 지워지지 않고 보존되며, 엔진이 모르는 효과 이름은 경고 후 기본값으로 표시합니다. 편집기 자동완성용 JSON Schema는 `/theme-runtime/theme.schema.json`에서 내려받습니다.',
        },
        {
          k: 'links',
          items: [
            { label: '테마 갤러리 · 만들기 가이드', href: '/themes#make', note: '4단계 · ZIP 구조 · 업로드' },
            { label: 'JSON Schema', href: '/theme-runtime/theme.schema.json', note: '자동완성 · 검증' },
          ],
        },
      ],
    },
    {
      id: 'architecture',
      title: '아키텍처',
      summary: 'Core · Windows · Android 경계',
      blocks: [
        {
          k: 'code',
          title: '구성과 연결',
          text: `Windows 로그인 세션 (일반 권한)                         Android 태블릿
┌───────────────────────────────┐                     ┌──────────────────────────────┐
│ TrayControlDeck.Studio        │  named pipe (SID)   │ TRAY_Control_Deck.apk        │
│  WPF + WebView2 (HTML UI)     │◀───────────────────▶│  WebView (로컬 HTML UI)       │
└───────────────────────────────┘  JSON-lines IPC     │  DeckClient (Kotlin/OkHttp)  │
┌───────────────────────────────┐                     │  Keystore · 원자적 캐시       │
│ TrayControlDeck.Engine (트레이)│                     └──────────────┬───────────────┘
│  Kestrel HTTPS/WSS :43728     │◀════ TLS 1.2/1.3, SPKI pin ════════┘
│  SQLite · 자산 sha256 · 원장   │
└──────────────┬────────────────┘
               │ 사용자 SID 전용 파이프 (읽기 전용)
┌──────────────▼────────────────┐
│ SensorHelper (관리자, 선택)    │  LibreHardwareMonitor 스냅샷
└───────────────────────────────┘`,
        },
        {
          k: 'table',
          head: ['프로젝트', 'TFM', '역할'],
          rows: [
            ['TrayDeck.Core', 'net10.0', '프로토콜·모델·검증, SQLite, 페어링/인증/TLS, Kestrel, 원장, 액션·매크로·규칙·경고, 센서 허브, 백업, mDNS, IPC'],
            ['TrayDeck.Platform.Windows', 'net10.0-windows10.0.19041', 'SendInput, Core Audio, WASAPI, GSMTC, DDC/CI·WMI, 전원, 셸, 앱 카탈로그, DPAPI, PDH/NVML/LHM/PresentMon'],
            ['TrayDeck.Engine', 'WinExe', '단일 인스턴스, 트레이, 페어링 승인, Windows 전용 IPC'],
            ['TrayDeck.Studio', 'WPF + WebView2', '13개 화면, undo/redo, 자동 저장, 적용. WebView2 없으면 클래식 WPF'],
            ['TrayDeck.SensorHelper', 'WinExe(관리자)', '읽기 전용 센서 스냅샷 파이프 (명령 수신 없음)'],
            ['TrayDeck.DevHost', 'net10.0', '테스트 전용 헤드리스 호스트. 배포하지 않음'],
          ],
        },
        { k: 'h3', text: '데이터 흐름' },
        {
          k: 'ol',
          items: [
            'Studio 편집 → `profile.saveDraft`(800 ms debounce) → `profile.apply` → 검증 → SQLite revision 커밋 → manifest 브로드캐스트.',
            '태블릿: manifest 비교 → `GET /v1/profile/{id}/revision/{n}`(SHA-256 확인) → 누락 자산 `GET /v1/assets/{sha}` → 여유 공간 확인 → 원자 전환 → `profile.ack`.',
            '탭 → `action.invoke{requestId, profileId, revision, tileId, gesture}` → 원장 UNIQUE(device, requestId) → `action.accepted` → OS 호출 → `action.result`.',
            '센서: provider별 주기 수집 → ring buffer(15분) + 선택 기록 → 구독 중인 태블릿에만 `telemetry.delta`.',
          ],
        },
        { k: 'h3', text: 'v1.1 HTML UI 경계' },
        {
          k: 'ul',
          items: [
            'Android: `MainActivity`가 WebView 하나로 `https://appassets.androidplatform.net/ui/index.html`만 로드합니다. 네트워크는 CSP(`connect-src \'none\'`)와 요청 가로채기로 차단되고, TLS·페어링·Keystore는 네이티브가 담당합니다.',
            'Windows Studio: WebView2가 `https://studio.traydeck.local/`(설치 폴더 `ui/` 가상 호스트)를 로드합니다. 페이지는 `postMessage`로 호스트에 요청하고 호스트가 엔진 IPC를 호출합니다.',
            '자산 이미지/영상은 `https://asset.traydeck.local/{sha256}`(64자리 해시 검증, 읽기 전용, Range)로만 제공합니다. 다른 주소 탐색·새 창·다운로드·권한 요청은 차단됩니다.',
          ],
        },
        {
          k: 'links',
          items: [{ label: '아키텍처 원문', href: DOC_LINKS.architecture, note: 'docs/architecture.md' }],
        },
      ],
    },
    {
      id: 'protocol',
      title: '프로토콜 v1',
      summary: 'TLS · 봉투 · 연결 순서 · 신뢰성',
      blocks: [
        {
          k: 'p',
          text: '전송은 **TLS 1.2/1.3**(자체 서명 ECDSA P-256, 신뢰 = QR의 `spkiSha256`)이고 포트는 TCP **43728**입니다. 사설/링크로컬/루프백 원본만 허용합니다. 제어 메시지는 WebSocket `/v1/ws`의 UTF-8 JSON 봉투로, **64 KiB 상한**, 중첩 깊이 16, 비유한 숫자 거부, 알 수 없는 `type` 거부, 초당 60개 제한을 적용합니다.',
        },
        {
          k: 'code',
          title: '봉투',
          text: '{"protocolVersion":1,"type":"…","messageId":"uuid","sessionId":"…","seq":N,"sentAt":"ISO8601","body":{…}}',
        },
        { k: 'h3', text: '연결 순서' },
        {
          k: 'ol',
          items: [
            '`hello{protocolVersions:[1], deviceId}` → `hello.ok{protocolVersion, hostId, hostName}` + `auth.challenge`. 공통 버전이 없으면 `VERSION_MISMATCH` 후 종료.',
            '`auth.proof{deviceId, deviceToken, challenge}` → `auth.ok{sessionId, httpToken(1h, 메모리 전용), wol, heartbeatSec}` 또는 `AUTH_REQUIRED`/`DEVICE_REVOKED` 후 종료.',
            '서버 → `profile.manifest`, `telemetry.catalog`, `app.state`, (`page.select` 복원, `media.state`).',
            'heartbeat: 양방향 5초 ping/pong(monotonic), 3회 누락 시 종료. RTT median/p95는 응용 계층 값.',
          ],
        },
        { k: 'h3', text: 'HTTPS 경로' },
        {
          k: 'table',
          head: ['경로', '인증', '설명'],
          rows: [
            ['GET /v1/capabilities', '없음', '제품·hostId·버전'],
            ['POST /v1/pair/claim', '1회용 nonce 또는 단기 코드', '`{pairingId, nonce|shortCode, deviceId, deviceName, model}` → `PENDING, claimId, claimSecret`'],
            ['POST /v1/pair/status', 'claimSecret', '`PENDING → APPROVED{deviceToken, wol} | DENIED`'],
            ['GET /v1/profile/manifest', 'Bearer httpToken', '현재 revision·자산 목록'],
            ['GET /v1/profile/{id}/revision/{n}', 'Bearer', '스냅샷 JSON (`X-Snapshot-Sha256`)'],
            ['GET /v1/assets/{sha256}', 'Bearer', '활성 프로필이 참조하는 자산만, Range 지원'],
            ['GET /v1/media/thumb/{sha256}', 'Bearer', '현재 미디어 앨범 아트'],
          ],
        },
        { k: 'h3', text: '명령 신뢰성' },
        {
          k: 'ul',
          items: [
            '태블릿은 `tileId` + `gesture`만 보냅니다. PC가 저장된 액션을 조회·검증하며, revision 불일치는 `REVISION_STALE`입니다.',
            '원장 `(deviceId, requestId)` UNIQUE. 같은 요청 재전송은 기존 결과(`duplicate:true`), 다른 payload는 `REQUEST_CONFLICT`.',
            '엔진 재시작 시 미완료 명령은 `UNKNOWN_OUTCOME`이며 **자동 재실행하지 않습니다.** 태블릿은 오프라인 중 명령을 저장하지 않습니다.',
            '위험 동작(`riskClass=high` 또는 `confirm`)은 `confirmed:true` 없으면 `CONFIRMATION_REQUIRED`.',
            '연속 제어는 타일별 `seq`로 늦은 입력을 폐기하고 최신 값을 병합합니다. 조이스틱/드래그는 1초 watchdog, 연결 종료 시 모든 키/버튼을 해제합니다.',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '스키마와 fixture',
          text: '스키마는 `protocol/*.schema.json`, 공용 fixture는 `protocol/fixtures/`에 있습니다. .NET과 Kotlin 테스트가 **같은 fixture**를 파싱합니다. v1에서는 선택 필드 추가만 허용하고, 필수 필드·의미 변경은 `protocolVersion`을 올립니다.',
        },
        {
          k: 'links',
          items: [
            { label: '프로토콜 원문', href: DOC_LINKS.protocol, note: 'docs/protocol.md' },
            { label: '스키마 폴더', href: `${DOC_LINKS.protocol.replace('/docs/protocol.md', '/protocol')}`, note: 'protocol/' },
          ],
        },
      ],
    },
    {
      id: 'security',
      title: '보안과 위협 모델',
      summary: '같은 LAN의 공격자를 가정한다',
      blocks: [
        {
          k: 'p',
          text: '전제는 **PC와 태블릿이 같은 LAN에 있고, 그 LAN에 신뢰할 수 없는 기기가 있을 수 있다**는 것입니다. 인터넷에는 어떤 포트도 열지 않으며 UPnP를 쓰지 않습니다.',
        },
        {
          k: 'table',
          head: ['위협', '방어', '시험'],
          rows: [
            ['같은 Wi‑Fi의 비인가 기기', 'TLS + SPKI 고정, 기기 토큰(서버는 HMAC-SHA256 해시만 저장), 1회용 QR nonce', 'T004, T008'],
            ['가짜 mDNS 서버', '주소 후보일 뿐. pin·hostId 불일치 시 TLS 단계에서 거부', 'T009'],
            ['QR 재사용·무차별 시도', '120초 만료, 원자적 1회 소비, IP별 10회/분 + 전역 제한, PC 승인 필수, 단기 코드 50-bit', 'T006, T007'],
            ['중복·재생 명령', 'requestId 원장 UNIQUE, revision 검사, 위험 작업 재실행 금지, 오프라인 미적재', 'T046, T047, T028'],
            ['임의 명령 실행', '셸 엔드포인트 없음, 등록된 tileId만, 구조화 argv·timeout, URL scheme 허용 목록', 'T092'],
            ['악성 프로필', 'zip-slip·절대경로·심볼릭·압축 폭탄 거부, 체크섬, 가져온 스크립트·전원·규칙 비활성, SVG 스크립트 거부', 'T081, T080'],
            ['과부하·느린 클라이언트', '64 KiB, 초당 60개, 세션 4개, 큐 상한(초과 시 종료), 헤더 15초', 'T092'],
            ['자격증명 유출', 'DPAPI, Android Keystore AES-GCM, 로그 마스킹, 백업에서 해시·OBS 비밀번호 제거, httpToken 메모리 전용', 'T091, T079'],
            ['잠금 화면·권한 상승', '엔진 asInvoker, 잠금/보안 데스크톱 입력 거부, UIPI 감지, UAC 우회 없음, 센서 도우미 읽기 전용', 'T048, T082'],
            ['기기 분실', 'PC에서 즉시 철회: 해시 삭제 + 세션 종료 + DEVICE_REVOKED', 'T010'],
          ],
        },
        { k: 'h3', text: '인증서 고정(pinning)' },
        {
          k: 'ul',
          items: [
            'PC는 ECDSA P-256 자체 서명 인증서를 만들고 개인 키를 DPAPI로 보호합니다.',
            'QR에는 `spkiSha256 = base64(SHA-256(SubjectPublicKeyInfo))`가 들어갑니다.',
            '태블릿의 `PinnedTrustManager`가 이 값과 서버 인증서를 비교하고, 다르면 **TLS 핸드셰이크를 거부**합니다.',
            'PC를 재설치·초기화해 키가 바뀌면 “PC 보안 키가 다릅니다”가 표시됩니다. 경고를 무시하지 말고, 본인 PC가 바뀐 경우에만 재페어링하세요.',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '잔여 위험',
          text: '코드 서명이 없어 SmartScreen 경고가 뜰 수 있습니다. 같은 LAN의 누구나 WOL 매직 패킷을 보낼 수 있습니다(WOL 특성). 상호 TLS가 아니므로 서버 키가 유출되면(이미 PC가 장악된 상황) 고정이 무력화될 수 있습니다. 보안 문제는 공개 이슈가 아니라 [비공개 제보](https://github.com/traydev0328/tray-control-deck/security/advisories/new)로 알려 주세요.',
        },
        {
          k: 'links',
          items: [
            { label: '위협 모델 원문', href: DOC_LINKS.threatModel, note: 'docs/threat-model.md' },
            { label: '보안 정책', href: DOC_LINKS.security, note: 'SECURITY.md' },
          ],
        },
      ],
    },
    {
      id: 'limitations',
      title: '알려진 제한',
      summary: '구현됨 ≠ 실기기 검증됨',
      blocks: [
        {
          k: 'note',
          tone: 'warn',
          title: '검증 환경의 한계 (가장 중요)',
          text: '이 빌드는 Linux 클라우드 컨테이너에서 개발·빌드되었습니다. 실제 Windows 11 PC, 갤럭시 탭 S6 Lite, 공유기 환경에서 실행해 보지 못했습니다. Android 에뮬레이터는 KVM이 없어 실행 불가, Wine은 컨테이너에서 비정상 종료되었습니다. 성능 수치(RTT 20 ms, 60 FPS, CPU 2%, RAM 250 MiB, 24시간)는 **측정되지 않았습니다.** 루프백 RTT ≈ 2.5 ms는 LAN 성능이 아닙니다.',
        },
        {
          k: 'table',
          head: ['기능', '상태', '이유 / 대안'],
          rows: [
            ['CPU 패키지 온도·전력·전압, 보드 팬', '조건부', '관리자 권한 + 센서 도우미. LHM 0.9.5+는 CPU 센서에 별도 드라이버(PawnIO)가 필요할 수 있으며 자동 설치하지 않음'],
            ['게임 FPS/프레임타임', '조건부', 'PresentMon ETW 접근에 관리자 또는 Performance Log Users 필요할 수 있음. 실패 시 “권한 필요”'],
            ['NVIDIA GPU 상세(NVML)', '조건부', 'NVIDIA 드라이버 필요. GeForce에서 일부 항목 미지원, 항목별 “미지원” 표시'],
            ['외장 모니터 밝기', '조건부', 'DDC/CI 지원 모니터. 노트북 패널은 WMI. 모니터 끄기는 전체 모니터만'],
            ['SMART/디스크 건강', '부분', 'LHM 저장장치 센서가 제공하는 항목만. USB 브리지 뒤 HDD는 못 읽을 수 있음'],
            ['Wi‑Fi 신호 세기', '미구현', '센서 카탈로그에 없음'],
            ['Wake-on-LAN', '조건부', 'BIOS/NIC/빠른 시작/ErP 설정 의존. Wi‑Fi WOL·인터넷 너머 WOL은 범위 밖'],
            ['Wi‑Fi Direct', '미제공', '실기기 호환이 입증될 때만 노출. 동일 LAN 연결만 지원'],
            ['오디오 출력 장치 전환', '대안', '공식 API가 없어 Windows 소리 설정을 엶'],
            ['YouTube/Spotify', '범위 제한', '공식 웹/앱을 열고, 재생 제어는 GSMTC가 지원할 때만'],
            ['태블릿 동시 영상 디코딩', '제한', '동시 2개. HEVC/AV1은 기기 디코더에 따라 불가'],
          ],
        },
        { k: 'h3', text: '설계상 대체(ADR)' },
        {
          k: 'ul',
          items: [
            'Room → 원자적 파일 캐시: 해시 검증 → 임시 파일 → rename. 이전 revision 보존.',
            'Android 다중 모듈 → 단일 모듈 + 패키지 경계(protocol/net/data/web).',
            'Inno Setup → NSIS 3: Linux에서 재현 가능한 빌드.',
            '자동화 규칙·매크로는 프로필 revision에 포함해 적용·롤백·내보내기를 일관되게 유지.',
          ],
        },
        { k: 'h3', text: 'v1.1 HTML UI 관련' },
        {
          k: 'ul',
          items: [
            '태블릿 화면은 HTML(WebView)입니다. 영상 타일·배경 영상은 Android System WebView의 `<video>`로 재생되므로 지원 코덱은 WebView 버전을 따릅니다(H.264/AAC MP4 권장).',
            'Studio는 HTML(WebView2)입니다. Windows 11과 대부분의 Windows 10에 WebView2 런타임이 기본 포함되며, 없으면 클래식 WPF로 자동 실행됩니다(`--classic` 강제 가능).',
            '두 HTML UI의 미리보기는 Chromium에서 모의 데이터로 렌더링한 것입니다. 실제 WebView/WebView2·실제 엔진 데이터 동작은 실기기 확인이 필요합니다.',
          ],
        },
        {
          k: 'links',
          items: [
            { label: '테스트 보고서 (T001–T095)', href: DOC_LINKS.testReport, note: 'evidence/TEST_REPORT.md' },
            { label: '알려진 제한 원문', href: DOC_LINKS.limitations, note: 'docs/KNOWN_LIMITATIONS.md' },
          ],
        },
      ],
    },
    {
      id: 'build',
      title: '빌드와 기여',
      summary: '도구 · 명령 · 기여 절차',
      blocks: [
        {
          k: 'table',
          head: ['도구', '버전'],
          rows: [
            ['.NET SDK', '10.0.x (검증: 10.0.404, 런타임 10.0.15)'],
            ['JDK', '17 이상 (검증: OpenJDK 21)'],
            ['Android SDK', 'platform 36, build-tools 36.0.0'],
            ['NSIS', '3 (`makensis`)'],
          ],
        },
        {
          k: 'code',
          title: 'Linux/macOS — 실제 릴리스 빌드',
          text: `scripts/build-all.sh
# dotnet test(57) → win-x64 self-contained publish → NSIS
# → Android test/lint/assembleRelease → Kotlin↔.NET 상호운용
# → dist/SHA256SUMS.txt`,
        },
        {
          k: 'code',
          title: 'Windows',
          text: `.\\scripts\\test-all.ps1
.\\scripts\\build-windows.ps1 -Configuration Release -Runtime win-x64
.\\scripts\\build-android.ps1
.\\scripts\\package.ps1
.\\scripts\\verify-release.ps1`,
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'APK 서명 키',
          text: '릴리스 서명에는 `signing/keystore.properties`와 `signing/tray-release.jks`가 필요하며 저장소에 포함되지 않습니다. 키를 잃으면 같은 앱으로 업데이트할 수 없습니다. 새 키로 기존 설치본을 덮어쓰지 마세요.',
        },
        { k: 'h3', text: '자동 테스트 현황' },
        {
          k: 'table',
          head: ['구분', '결과', '증거'],
          rows: [
            ['.NET xUnit', '260 / 260', '`windows/tests/TrayDeck.Tests` · release-build'],
            ['Android JVM', '10 / 10', '`evidence/logs/TEST-com.tray.controldeck.ProtocolTest.xml`'],
            ['Android lint(release)', '오류 0 / 경고 28', '`evidence/logs/android-lint-release.xml`'],
            ['상호운용', '1 / 1 (`INTEROP OK`)', '`evidence/logs/interop-android-vs-dotnet.txt`'],
            ['실기기', '수행 없음', '`evidence/TEST_REPORT.md`'],
          ],
        },
        {
          k: 'links',
          items: [
            { label: '기여 안내', href: DOC_LINKS.contributing, note: 'CONTRIBUTING.md' },
            { label: '행동 강령', href: DOC_LINKS.codeOfConduct, note: 'CODE_OF_CONDUCT.md' },
            { label: '보안 정책', href: DOC_LINKS.security, note: 'SECURITY.md' },
            { label: '라이선스 (MIT)', href: `${DOC_LINKS.readmeKo.replace('/docs/README_KO.md', '/LICENSE')}`, note: 'LICENSE' },
          ],
        },
      ],
    },
  ],
};

const en: DocPage = {
  title: 'Docs',
  lead: 'Install, pair, edit, play media, and understand the architecture, protocol, security model and known limitations — the documentation you need to use and verify the product in one place.',
  updated: '2026-12-02',
  sections: [
    {
      id: 'overview',
      title: 'Overview',
      summary: 'What it does — and what it does not',
      blocks: [
        {
          k: 'p',
          text: 'TRAY Control Deck turns a Windows PC into a Stream Deck and a live system monitor on an Android tablet. **By default the two devices connect directly over the same LAN, with no account and no central server.** Remote access in v2.2.0 runs only when you switch it on in Studio, and even then connects over P2P or an account-free tunnel.',
        },
        {
          k: 'table',
          head: ['Component', 'File', 'Role'],
          rows: [
            ['Engine', '`TrayControlDeck.Engine.exe`', 'Tray app. Runs actions, collects sensors, serves the tablet, stores SQLite data'],
            ['Studio', '`TrayControlDeck.Studio.exe`', 'Edits pages, tiles, sensors, macros, automation and themes (HTML UI / WebView2)'],
            ['Player', '`TRAY_Control_Deck_Tablet.apk` (Korean) · `…_Tablet_EN.apk` (English)', 'Tablet deck, ambient screen and video playback (local HTML UI)'],
          ],
        },
        { k: 'h3', text: 'Design principles' },
        {
          k: 'ul',
          items: [
            'The tablet sends **only tile IDs and gestures** that the PC registered. There is no LAN endpoint that executes shell strings.',
            'Buttons pressed while disconnected are not stored and **never run automatically** after reconnecting.',
            'The engine runs as a normal user (`asInvoker`) and never bypasses UAC, UIPI or the lock screen.',
            'An unsupported sensor is `null` + `UNSUPPORTED`, never `0`. The app does not invent values.',
            'No external server, cloud or account is added. Data stays on the two devices.',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'Verification status (2026-12-02)',
          text: 'Automated tests at v2.2.0: .NET **315/315** on both the Windows 11 and Ubuntu runners, the Android unit tests, lint and the four APK builds, the i18n gate, the 89-file web-bundle check and the Playwright UI check pass — all eight jobs of CI run #28 succeeded. However, **no real Windows PC or tablet test has been performed yet**, so remote access on real devices (NAT traversal, tunnel latency) may vary by network. v2.2.0 is the remote-access release: it ships the eight installers (Windows, tablet and phone in two editions plus Linux and macOS hosts) together with the OTA bundle, the full source ZIP and SHA256SUMS.txt. Read [Known limitations](#limitations) first.',
        },
        { k: 'h3', text: 'Documentation map' },
        {
          k: 'links',
          items: [
            { label: 'Korean user manual', href: DOC_LINKS.readmeKo, note: 'full manual' },
            { label: 'English user manual', href: DOC_LINKS.readmeEn, note: 'install · troubleshooting' },
            { label: 'Architecture', href: DOC_LINKS.architecture, note: 'modules · data flow' },
            { label: 'Protocol v1', href: DOC_LINKS.protocol, note: 'messages · HTTPS routes' },
            { label: 'Threat model', href: DOC_LINKS.threatModel, note: 'threat → defense → test' },
            { label: 'Known limitations', href: DOC_LINKS.limitations, note: 'unverified · conditional' },
            { label: 'Test report', href: DOC_LINKS.testReport, note: 'T001–T095' },
          ],
        },
      ],
    },
    {
      id: 'remote',
      title: 'Remote access (v2.2.0)',
      summary: 'LAN → P2P → tunnel, end-to-end encrypted',
      blocks: [
        {
          k: 'p',
          text: 'The default connection stays on the same LAN. v2.2.0 opens the PC to the outside **only when you switch it on in Studio**. The order is LAN direct → P2P → tunnel, and on every path the commands between the PC and the deck are encrypted with X25519 → HKDF-SHA256 → AES-256-GCM, so neither a relay nor the tunnel provider can read them.',
        },
        {
          k: 'table',
          head: ['Path', 'Account', 'Central server', 'Content visible to others'],
          rows: [
            ['LAN direct', 'none', 'none', 'encrypted between the devices'],
            ['P2P (public STUN + QR invite)', 'none', 'none (STUN only reports your public address)', 'E2EE'],
            ['Tunnel (Cloudflare Quick Tunnel)', 'none', 'Cloudflare tunnel', 'E2EE — not even the provider'],
          ],
          caption: 'No sign-in account on any of the three paths',
        },
        {
          k: 'h3',
          text: 'Turning it on and checking it',
        },
        {
          k: 'ol',
          items: [
            'In Studio → **Connect · Devices**, switch remote access on.',
            'With the tunnel, the state, public address and QR appear. If `cloudflared` is missing the state says `missing` and shows where to download it.',
            'Open the address from the QR on the deck and connect **only when the 8-digit confirmation code matches on both screens**. If it does not, disconnect immediately: something sits in the middle.',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'Not verified on real devices',
          text: 'The remote paths in this release were verified with a fake `cloudflared` child process and P2P over loopback with a 15% loss simulation. A real Windows `cloudflared.exe`, a real Android device, traversal of a symmetric NAT and remote RTT or frame rate have not been checked yet. On Android, remote control runs over LAN direct and the tunnel (E2EE); P2P runs on the PC (Windows) side.',
        },
      ],
    },
    {
      id: 'quickstart',
      title: 'Install and pair',
      summary: 'Same router · install · one QR',
      blocks: [
        {
          k: 'p',
          text: 'Start by connecting the PC and tablet to the **same router** and setting the Windows network profile to **Private**. Guest, hotel and café Wi‑Fi often block device-to-device traffic (AP isolation), so the apps cannot connect there.',
        },
        {
          k: 'table',
          head: ['Target', 'Requirement'],
          rows: [
            ['PC', 'Windows 10 1903+ / Windows 11 x64 (built for Windows 11)'],
            ['Tablet', 'Android 10 (API 29) or later, landscape recommended (e.g. Galaxy Tab S6 Lite)'],
            ['Network', 'Same router LAN/Wi‑Fi, private address. No internet needed'],
          ],
        },
        { k: 'h3', text: '1. Install on Windows' },
        {
          k: 'ol',
          items: [
            'Run `TRAY_Control_Deck_Setup.exe`.',
            'If SmartScreen appears, compare the file hash with the published SHA-256 first: `Get-FileHash .\\TRAY_Control_Deck_Setup.exe -Algorithm SHA256`.',
            'If the hashes match, choose **More info → Run anyway**. You do not need to disable antivirus.',
            'Keep the default components (Engine + Studio, firewall rule, start at sign-in, PresentMon).',
            'Studio opens after installation and a TRAY icon appears in the notification area.',
          ],
        },
        { k: 'h3', text: '2. Install on Android' },
        {
          k: 'ol',
          items: [
            'Copy `TRAY_Control_Deck_Tablet.apk` to the tablet. The English edition is `TRAY_Control_Deck_Tablet_EN.apk` and is the same app.',
            'Open the APK in the Files app and allow “install unknown apps” **only for that app**.',
            'A newer APK signed with the same key keeps your pairing and data.',
          ],
        },
        { k: 'h3', text: '3. Pair with a QR code (once)' },
        {
          k: 'ol',
          items: [
            'Studio → **Connection · Devices** → **Create QR code** (120 seconds, single use).',
            'Tablet app → **Scan QR** → allow camera → point at the QR code.',
            'On the PC’s “A new tablet is requesting a connection” dialog, verify the device and choose **Approve**.',
            'The tablet receives the deck and shows the MAIN page. After that, opening the app reconnects automatically.',
          ],
        },
        { k: 'h3', text: 'No camera · revoke a device' },
        {
          k: 'ul',
          items: [
            'Manual pairing: enter the **PC address / port / security fingerprint (26 chars) / one-time code** shown under the QR into the tablet.',
            'An IP address alone never authenticates. If the fingerprint differs, the tablet refuses the connection.',
            'Revoke: Studio → Connection · Devices → *Unpair (revoke)* or the tray menu. The tablet disconnects immediately and needs a new QR.',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: 'When the connection fails',
          text: 'Tablet app → Settings → **Connection diagnostics** shows where it stops: network → same LAN → TCP port → TLS key → authentication. Check the tray icon, the Private network profile and AP isolation. Do not ignore “PC security key differs”; re-pair only after reinstalling or resetting your PC.',
        },
      ],
    },
    {
      id: 'languages',
      title: 'Languages and editions',
      summary: 'ko · en · ja · zh-CN · chosen at first run',
      blocks: [
        {
          k: 'p',
          text: 'Since v1.4.0 the whole program runs in **Korean, English, Japanese and Chinese**. v1.5.0 finishes the Korean-only areas that were left (tray, validation, weather, theme packs, sensor helper, classic screens, Android diagnostics).',
        },
        {
          k: 'table',
          head: ['Item', 'Detail'],
          rows: [
            ['Languages', 'ko · en · ja · zh-CN (`i18n/{ko,en,ja,zh-CN}.json`, 1,395 keys)'],
            ['Order', 'the language the user picked → OS language (Windows UI language / Android locale) → English'],
            ['Where to pick', 'NSIS installer · first-run screen · Studio settings · tablet and phone settings'],
            ['Editions', 'Korean default and English edition. Same package ID, signing key and versionCode, so **either installs over the other** — only the default language differs'],
            ['Installers', 'Setup.exe / Setup_EN.exe / Tablet.apk / Tablet_EN.apk / Phone.apk / Phone_EN.apk'],
            ['Formats', 'dates, times and numbers follow the chosen language, including weekday and month names'],
          ],
        },
        {
          k: 'ul',
          items: [
            'Changing the language updates text, error messages and notifications right away; screens that need a restart say so.',
            'English labels are longer than Korean, so button, chip and tile widths and wrapping were checked separately.',
            'Translation checks: matching keys, placeholders and plurals, zero untranslated strings, and zero Korean characters and JS errors in rendering (`evidence/i18n-preview/`).',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'v1.4.0 shipped no installers',
          text: 'The v1.4.0 work is complete in source and rendering checks, but this environment had no build toolchain or signing key, so its installers were not produced. The v1.5.0 release built and published all eight files — Windows, tablet and phone in two editions plus Linux and macOS hosts — and that is the build you can download today.',
        },
      ],
    },
    {
      id: 'update',
      title: 'Updates and integrations',
      summary: 'in-app update · OBS · Discord · media · sound themes',
      blocks: [
        { k: 'h3', text: 'In-app auto-update (v1.5.0)' },
        {
          k: 'ol',
          items: [
            'Studio and the tablet and phone apps request `https://tray-control-deck.pages.dev/api/version`.',
            'They compare `version` and `productVersion` with their own build and show a banner or modal when something newer exists.',
            'The app picks its own platform and edition from `targets` and reads `downloadUrl`, `sha256` and `size`. A `status` of `pending` means the file is not published yet, so no install is offered.',
            'After downloading it compares the SHA-256 and only then shows install guidance. Offline, or with no answer, nothing is shown at all.',
          ],
        },
        {
          k: 'code',
          title: 'GET /api/version (abridged)',
          text: '{\n  "ok": true, "schemaVersion": 4, "version": "1.6.1", "releaseStatus": "published",\n  "productVersion": { "version": "1.6.1", "status": "published" },\n  "targets": [\n    { "id": "windows", "edition": "ko", "status": "available",\n      "version": "1.6.1", "fileName": "TRAY_Control_Deck_Setup.exe",\n      "size": 66310419, "sha256": "9db13d15…", "downloadUrl": "https://github.com/…" }\n  ],\n  "latestStable": { "version": "1.6.1", "tag": "v1.6.1" },\n  "ota": { "bundleVersion": "1.6.1", "minNativeVersion": "1.6.1",\n           "bundleUrl": "https://github.com/…/tray-deck-web-bundle-1.6.1.zip",\n           "size": 651007, "sha256": "04b89577…", "status": "available",\n           "rollout": { "percent": 100, "channel": "stable", "state": "active" } },\n  "releases": [ { "version": "1.6.1", "installerCount": 8 },\n                { "version": "1.5.0", "installerCount": 8 },\n                { "version": "1.3.0", "installerCount": 3 } ]\n}',
        },
        { k: 'h3', text: 'OBS, Discord and Windows media (v1.5.0)' },
        {
          k: 'ul',
          items: [
            'OBS WebSocket v5 — read and control the current scene, streaming and recording, and source mute from a tile.',
            'Discord — mute and deafen state, and control.',
            'Windows media (SMTC) — play/pause plus track and artist bound to tiles and macros.',
            'These states and actions are selectable in the Studio editor and the macro flow editor.',
          ],
        },
        { k: 'h3', text: 'Sound-reactive themes and haptics (v1.5.0)' },
        {
          k: 'ul',
          items: [
            'The Windows engine reads audio level and peak through WASAPI loopback and streams them over WebSocket, with throttling and an off switch.',
            'Theme glow and pulse follow the beat and volume, with intensity control in the theme studio preview.',
            'Android gives taps, long presses and finished macros haptic feedback, switchable in settings.',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: 'How status is written',
          text: 'v1.5.0 items are documented here from the development brief. Build and device results are recorded in `evidence/TEST_REPORT.md` at release time, and nothing unverified is written as done.',
        },
      ],
    },
    {
      id: 'ota',
      title: 'v1.6.1 OTA full-source update',
      summary: 'bundle ZIP · SHA-256 · atomic folder swap · three-second rollback',
      blocks: [
        {
          k: 'p',
          text: 'v1.6.1 splits the native app from its UI source. Sockets, haptics, biometrics/PIN, file I/O and the WebView container stay in the APK; the UI, themes, language packs, presets and action catalog arrive as `tray-deck-web-bundle-1.6.1.zip`.',
        },
        {
          k: 'ol',
          items: [
            '**Version check** — compare `ota.bundleVersion` and `ota.minNativeVersion` from `GET /api/version` with the installed native build. When the native build is older, offer a new installer instead of a bundle.',
            '**User approval** — the patch-notes sheet shows what changes, the size and the hash; the download starts only after the button is pressed.',
            '**SHA-256 check** — hash while downloading and compare with `ota.sha256`. On a mismatch the `.part` file is deleted and nothing is applied.',
            '**Atomic folder swap** — unpack into a staging folder, move only the `active-bundle.json` pointer, then reload the WebView.',
            '**Three-second rollback** — if the new bundle does not paint its first screen within three seconds, point back at the previous bundle, or the built-in one.',
          ],
        },
        {
          k: 'code',
          title: 'GET /api/version → ota (v1.6.1)',
          text: '"ota": {\n  "bundleVersion": "1.6.1",\n  "minNativeVersion": "1.6.1",\n  "fileName": "tray-deck-web-bundle-1.6.1.zip",\n  "bundleUrl": "https://github.com/traydev0328/tray-control-deck/releases/download/v1.6.1/tray-deck-web-bundle-1.6.1.zip",  // real bundle URL\n  "size": 651007,\n  "sha256": "04b895771df7096c2c2a22efccf33e7cfc7b058b32f1f428853c2d1bec753968",\n  "status": "available", // pending_upload or missing_bundle when the bundle is absent\n  "rollout": { "percent": 100, "channel": "stable", "state": "active" },\n  "rollback": { "watchMs": 3000, "fallback": ["previous-bundle", "builtin"] },\n  "applies": ["ui", "themes", "i18n", "presets", "actions"]\n}',
        },
        {
          k: 'note',
          tone: 'ok',
          title: 'Published with v1.6.1 on 2026-11-28',
          text: 'The bundle `tray-deck-web-bundle-1.6.1.zip` (650,889 B, SHA-256 `04b89577…`) is on GitHub Release v1.6.1, so `ota.status` is `available` and `rollout.state` is `active`; v1.6.1 is the newest stable entry in the download page archive. Automatic rollback on a real device has not been verified separately yet.',
        },
        {
          k: 'links',
          items: [
            { label: 'See the flow on the download page', href: '/en/downloads#ota', note: 'five-step interactive diagram' },
            { label: 'Community preset API', href: '/api/presets', note: 'gaming · OBS · coding · productivity' },
          ],
        },
      ],
    },
    {
      id: 'editor',
      title: 'Build your deck',
      summary: 'Pages · tiles · sensors · apply',
      blocks: [
        {
          k: 'p',
          text: 'In Studio’s **Deck editor**, choose pages and a grid (columns/rows), then place app, sensor and media tiles. Edits are committed as a revision and sent to the tablet only when you press **Apply**.',
        },
        {
          k: 'ol',
          items: [
            'Create a page with **+ Add** on the left; set the grid (e.g. 5×3) and theme in the properties panel.',
            '**Tile library** → *Search apps* → select apps → *Create tiles from selected apps*. Tiles fill empty cells and use real icons.',
            'In **Sensors**, choose a sensor and select *Create sensor tile* (CPU usage, GPU temperature, etc.).',
            '**Drag** tiles to move, use the yellow handle to resize. Overlaps are outlined in red/orange.',
            'Press **Apply to tablet** (Ctrl+S). The tablet shows “Tablet received rN ✓” when the new revision arrives.',
            'On the tablet, **swipe left/right** to change pages. Pressing and dragging a tile does not run it.',
          ],
        },
        {
          k: 'ul',
          items: [
            'Multi-select is for delete/copy only; dragging moves one tile at a time.',
            'There is no image crop editor (fill/fit/icon) and no automatic video thumbnails (set a poster manually).',
            'Portrait mode fits the same grid to a portrait screen; there is no separate portrait layout editor.',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: 'Preview vs. real action',
          text: 'The editor preview never controls the PC. Check that a tile is wired to an action from the action line under the tile, or use **▶ Test run**.',
        },
        { k: 'h3', text: 'Backup and move' },
        {
          k: 'ul',
          items: [
            'Automatic backup once a day when changed, keeping 7 days + 4 weeks. Studio → Data · Backup for manual backup/verify/restore.',
            'The current state is backed up before a restore; pairing is preserved.',
            '`.traydeck` export/import moves a profile to another PC. Imported scripts, power actions, absolute paths and rules must be **reviewed and enabled manually**.',
            'Data location: `%LOCALAPPDATA%\\TRAY\\ControlDeck\\` (db, assets, logs, backups). Keys are protected with DPAPI.',
          ],
        },
      ],
    },
    {
      id: 'media',
      title: 'Video, media and power',
      summary: 'Offline video · PC playback · WOL',
      blocks: [
        { k: 'h3', text: 'Play on the tablet' },
        {
          k: 'p',
          text: 'Studio → Media → *Import file* → *Tablet video tile* → Apply. The file is hash-verified, stored on the tablet and **plays offline**. In v1.1, video is played by Android System WebView’s `<video>`, so supported codecs depend on the WebView version (H.264/AAC MP4 recommended). Undecodable formats show an explicit error and a fallback frame.',
        },
        { k: 'h3', text: 'Play on the PC' },
        {
          k: 'ul',
          items: [
            'Media → *Create PC playback tile* → choose the source file.',
            'Fullscreen, playback speed and monitor selection work when VLC is installed; select “VLC” in the action properties.',
            'YouTube/Spotify tiles open the official page/app. Control already-playing media from the MEDIA page only when the app supports GSMTC (Windows media controls).',
            'Opening a URL is never reported as “playback started”, and login/subscription restrictions are not bypassed.',
          ],
        },
        { k: 'h3', text: 'Conditional features' },
        {
          k: 'table',
          head: ['Feature', 'Condition'],
          rows: [
            ['PC media seek/speed', 'Only apps that support and expose GSMTC'],
            ['PC video fullscreen/monitor', 'Requires VLC'],
            ['Concurrent tablet video', 'Two at a time. Extra tiles show a still. HEVC/AV1 depends on the device decoder'],
            ['Music visualizer', 'Requires consent in Studio. DRM-protected output may be unavailable'],
          ],
        },
        { k: 'h3', text: 'Ambient screen and Wake-on-LAN' },
        {
          k: 'ul',
          items: [
            'Ambient screen: clock, sensors, music, photos, video; interval and night brightness.',
            'Tablet settings → *Keep screen on: only while charging* is recommended.',
            'WOL: select the wired adapter → enable LAN wake in BIOS and **disable ErP** → enable *Wake on Magic Packet* → disabling Fast Startup is recommended.',
            'The POWER page *Wake PC* sends a magic packet and waits up to 2 minutes for a real authenticated connection. It reports “online confirmed” only on success, otherwise “unconfirmed”.',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'Not verified on real devices',
          text: 'Video playback, codecs, GSMTC, DDC/CI and WOL have not been tested on real hardware. Automated interoperability testing only confirms syncing and hash verification of a real MP4 asset.',
        },
      ],
    },
    {
      id: 'themes',
      title: 'Making a theme',
      summary: 'one JSON · a `.traytheme` ZIP · upload',
      blocks: [
        {
          k: 'p',
          text: 'A theme is **one JSON file**. Duplicate one of the 36 built-ins in Studio › theme studio, change colours and effects, export a `.traytheme`, and that file is what you share. No code required.',
        },
        { k: 'h3', text: 'The `.traytheme` layout (a ZIP)' },
        {
          k: 'code',
          title: 'my-theme.traytheme',
          text: 'pack.json          { "format": "traytheme", "formatVersion": 1, "name": "…", "author": "…", "license": "CC-BY-4.0" }\nthemes/<id>.json   one to 64 theme definitions (themeId = file name)\nassets/<sha256>.<png|jpg|webp|gif|svg|mp4|webm>   file name = SHA-256 of contents\npreview.png, LICENSE.txt, README.md   (optional)',
        },
        {
          k: 'ul',
          items: [
            '`pack.json` and `themes/` must sit at the **top level** of the ZIP. Wrapping them in a folder makes the import fail.',
            'Files in `assets/` must be named after their SHA-256; the hash is verified on import.',
            'Path traversal (`../`), symbolic links or executables make the import reject the pack and store nothing.',
            'For a single theme you can upload one JSON file instead.',
          ],
        },
        { k: 'h3', text: 'Theme JSON fields' },
        {
          k: 'table',
          head: ['Field', 'Value'],
          rows: [
            ['`themeId` · `name`', 'Required. themeId is letters, digits and `. _ -`, 1–64 characters and unique; name is 1–60 characters'],
            ['`formatVersion`', 'theme format 2'],
            ['`author` · `description` · `tags[]`', 'Optional. 500-character description, 20 tags of 24 characters'],
            ['`tokens`', '11 colours plus radius · spacing · shadow · glow · font · labelCase'],
            ['`motion`', 'pageTransition · press · idle · durationMs · pressScale · stagger'],
            ['`fx`', 'background (24) · intensity · speed · colors[] · overlay · interactive · assetHash'],
            ['`tile`', 'surface (9) · shape (5) · iconStyle · border · blur'],
          ],
        },
        {
          k: 'p',
          text: 'Unknown fields are preserved, and an effect name the engine does not know shows a warning and falls back to its default. The JSON Schema for editor completion is at `/theme-runtime/theme.schema.json`.',
        },
        {
          k: 'links',
          items: [
            { label: 'Theme gallery · make guide', href: '/en/themes#make', note: 'four steps · ZIP layout · upload' },
            { label: 'JSON Schema', href: '/theme-runtime/theme.schema.json', note: 'completion · validation' },
          ],
        },
      ],
    },
    {
      id: 'architecture',
      title: 'Architecture',
      summary: 'Core · Windows · Android boundaries',
      blocks: [
        {
          k: 'code',
          title: 'Components and connections',
          text: `Windows user session (standard user)                      Android tablet
┌───────────────────────────────┐                     ┌──────────────────────────────┐
│ TrayControlDeck.Studio        │  named pipe (SID)   │ TRAY_Control_Deck.apk        │
│  WPF + WebView2 (HTML UI)     │◀───────────────────▶│  WebView (local HTML UI)     │
└───────────────────────────────┘  JSON-lines IPC     │  DeckClient (Kotlin/OkHttp)  │
┌───────────────────────────────┐                     │  Keystore · atomic cache     │
│ TrayControlDeck.Engine (tray) │                     └──────────────┬───────────────┘
│  Kestrel HTTPS/WSS :43728     │◀════ TLS 1.2/1.3, SPKI pin ════════┘
│  SQLite · asset sha256 · ledger│
└──────────────┬────────────────┘
               │ per-user-SID pipe (read-only)
┌──────────────▼────────────────┐
│ SensorHelper (admin, optional)│  LibreHardwareMonitor snapshot
└───────────────────────────────┘`,
        },
        {
          k: 'table',
          head: ['Project', 'TFM', 'Role'],
          rows: [
            ['TrayDeck.Core', 'net10.0', 'Protocol, models, validation, SQLite, pairing/auth/TLS, Kestrel, ledger, actions/macros/rules/alerts, sensor hub, backup, mDNS, IPC'],
            ['TrayDeck.Platform.Windows', 'net10.0-windows10.0.19041', 'SendInput, Core Audio, WASAPI, GSMTC, DDC/CI + WMI, power, shell, app catalog, DPAPI, PDH/NVML/LHM/PresentMon'],
            ['TrayDeck.Engine', 'WinExe', 'Single instance, tray, pairing approval, Windows-only IPC'],
            ['TrayDeck.Studio', 'WPF + WebView2', '13 screens, undo/redo, autosave, apply. Falls back to classic WPF without WebView2'],
            ['TrayDeck.SensorHelper', 'WinExe (admin)', 'Read-only sensor snapshot pipe (accepts no commands)'],
            ['TrayDeck.DevHost', 'net10.0', 'Test-only headless host. Not shipped'],
          ],
        },
        { k: 'h3', text: 'Data flow' },
        {
          k: 'ol',
          items: [
            'Studio edit → `profile.saveDraft` (800 ms debounce) → `profile.apply` → validation → SQLite revision commit → manifest broadcast.',
            'Tablet: compare manifest → `GET /v1/profile/{id}/revision/{n}` (verify SHA-256) → missing assets `GET /v1/assets/{sha}` → check free space → atomic switch → `profile.ack`.',
            'Tap → `action.invoke{requestId, profileId, revision, tileId, gesture}` → ledger UNIQUE(device, requestId) → `action.accepted` → OS call → `action.result`.',
            'Sensors: periodic collection → ring buffer (15 min) + optional history → `telemetry.delta` only to subscribed tablets.',
          ],
        },
        { k: 'h3', text: 'v1.1 HTML UI boundary' },
        {
          k: 'ul',
          items: [
            'Android: `MainActivity` loads only `https://appassets.androidplatform.net/ui/index.html` in a WebView. Network is blocked by CSP (`connect-src \'none\'`) and request interception; TLS, pairing and Keystore stay native.',
            'Windows Studio: WebView2 loads `https://studio.traydeck.local/` (virtual host over the installed `ui/` folder). The page calls the host with `postMessage`, and the host calls the existing Engine IPC.',
            'Images/video are served only from `https://asset.traydeck.local/{sha256}` (64-char hash check, read-only, Range). Navigation to other origins, new windows, downloads and permission requests are blocked.',
          ],
        },
        {
          k: 'links',
          items: [{ label: 'Architecture source', href: DOC_LINKS.architecture, note: 'docs/architecture.md' }],
        },
      ],
    },
    {
      id: 'protocol',
      title: 'Protocol v1',
      summary: 'TLS · envelope · handshake · reliability',
      blocks: [
        {
          k: 'p',
          text: 'Transport is **TLS 1.2/1.3** (self-signed ECDSA P-256; trust = the QR’s `spkiSha256`) on TCP **43728**, accepting only private, link-local and loopback origins. Control messages are UTF-8 JSON envelopes over WebSocket `/v1/ws`: **64 KiB limit**, nesting depth 16, non-finite numbers rejected, unknown `type` rejected, 60 messages/second.',
        },
        {
          k: 'code',
          title: 'Envelope',
          text: '{"protocolVersion":1,"type":"…","messageId":"uuid","sessionId":"…","seq":N,"sentAt":"ISO8601","body":{…}}',
        },
        { k: 'h3', text: 'Connection sequence' },
        {
          k: 'ol',
          items: [
            '`hello{protocolVersions:[1], deviceId}` → `hello.ok{protocolVersion, hostId, hostName}` + `auth.challenge`. Without a common version: `VERSION_MISMATCH` and close.',
            '`auth.proof{deviceId, deviceToken, challenge}` → `auth.ok{sessionId, httpToken(1h, memory only), wol, heartbeatSec}` or `AUTH_REQUIRED` / `DEVICE_REVOKED` and close.',
            'Server → `profile.manifest`, `telemetry.catalog`, `app.state` (plus restored `page.select`, `media.state`).',
            'Heartbeat: bidirectional 5 s ping/pong (monotonic); close after 3 misses. RTT median/p95 are application-layer values.',
          ],
        },
        { k: 'h3', text: 'HTTPS routes' },
        {
          k: 'table',
          head: ['Route', 'Auth', 'Description'],
          rows: [
            ['GET /v1/capabilities', 'None', 'Product, hostId, version'],
            ['POST /v1/pair/claim', 'One-time nonce or short code', '`{pairingId, nonce|shortCode, deviceId, deviceName, model}` → `PENDING, claimId, claimSecret`'],
            ['POST /v1/pair/status', 'claimSecret', '`PENDING → APPROVED{deviceToken, wol} | DENIED`'],
            ['GET /v1/profile/manifest', 'Bearer httpToken', 'Current revision and asset list'],
            ['GET /v1/profile/{id}/revision/{n}', 'Bearer', 'Snapshot JSON (`X-Snapshot-Sha256`)'],
            ['GET /v1/assets/{sha256}', 'Bearer', 'Only assets referenced by the active profile; Range supported'],
            ['GET /v1/media/thumb/{sha256}', 'Bearer', 'Current media album art'],
          ],
        },
        { k: 'h3', text: 'Command reliability' },
        {
          k: 'ul',
          items: [
            'The tablet sends only `tileId` + `gesture`. The PC looks up and validates the stored action; a revision mismatch is `REVISION_STALE`.',
            'Ledger `(deviceId, requestId)` UNIQUE. Resending the same request returns the previous result (`duplicate:true`); a different payload is `REQUEST_CONFLICT`.',
            'After an engine restart, unfinished commands are `UNKNOWN_OUTCOME` and **never re-run automatically**. The tablet does not queue commands while offline.',
            'Risky actions (`riskClass=high` or `confirm`) require `confirmed:true`, otherwise `CONFIRMATION_REQUIRED`.',
            'Continuous controls use per-tile `seq`, discard stale input and coalesce to the latest value. Joystick/drag have a 1 s watchdog; all keys/buttons release when the session ends.',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: 'Schema and fixtures',
          text: 'Schemas live in `protocol/*.schema.json`; shared fixtures in `protocol/fixtures/`. .NET and Kotlin tests parse **the same fixtures**. v1 allows only optional additive fields; required fields or semantic changes bump `protocolVersion`.',
        },
        {
          k: 'links',
          items: [
            { label: 'Protocol source', href: DOC_LINKS.protocol, note: 'docs/protocol.md' },
            { label: 'Schema folder', href: `${DOC_LINKS.protocol.replace('/docs/protocol.md', '/protocol')}`, note: 'protocol/' },
          ],
        },
      ],
    },
    {
      id: 'security',
      title: 'Security and threat model',
      summary: 'Assume an attacker on the same LAN',
      blocks: [
        {
          k: 'p',
          text: 'The premise is that **the PC and tablet share a LAN that may contain untrusted devices.** No port is opened to the internet and UPnP is not used.',
        },
        {
          k: 'table',
          head: ['Threat', 'Defense', 'Test'],
          rows: [
            ['Unauthorized device on the same Wi‑Fi', 'TLS + SPKI pin, device token (server stores only an HMAC-SHA256 hash), one-time QR nonce', 'T004, T008'],
            ['Fake mDNS server', 'Discovery results are only candidates; pin/hostId mismatch is rejected at TLS', 'T009'],
            ['QR reuse / brute force', '120 s expiry, atomic single use, invalidation on reissue, 10/min per IP + global limit, PC approval, 50-bit short code', 'T006, T007'],
            ['Duplicate/replayed commands', 'requestId ledger UNIQUE, revision check, no re-run of risky actions, no offline queue', 'T046, T047, T028'],
            ['Arbitrary command execution', 'No shell endpoint, only registered tileIds, structured argv + timeout, URL scheme allowlist', 'T092'],
            ['Malicious profile', 'zip-slip/absolute path/symlink/zip-bomb rejection, checksums, imported scripts/power/rules disabled, SVG scripts rejected', 'T081, T080'],
            ['Overload/slow client', '64 KiB, 60/s, 4 sessions, bounded queues (close on overflow), 15 s header timeout', 'T092'],
            ['Credential leakage', 'DPAPI, Android Keystore AES-GCM, log masking, hashes and OBS passwords stripped from backups, httpToken memory-only', 'T091, T079'],
            ['Lock screen / privilege escalation', 'Engine asInvoker, input refused on lock/secure desktop, UIPI detected, no UAC bypass, read-only sensor helper', 'T048, T082'],
            ['Lost device', 'Immediate revoke: delete hash + end session + DEVICE_REVOKED', 'T010'],
          ],
        },
        { k: 'h3', text: 'Certificate pinning' },
        {
          k: 'ul',
          items: [
            'The PC creates a self-signed ECDSA P-256 certificate and protects the private key with DPAPI.',
            'The QR contains `spkiSha256 = base64(SHA-256(SubjectPublicKeyInfo))`.',
            'The tablet’s `PinnedTrustManager` compares this value with the server certificate and **rejects the TLS handshake** on mismatch.',
            'If the key changes after a reinstall/reset, the tablet shows “PC security key differs”. Do not ignore it; re-pair only when your PC really changed.',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'Residual risks',
          text: 'Without code signing, SmartScreen may warn. Anyone on the same LAN can send a WOL magic packet (inherent to WOL). Mutual TLS is not used, so if the server key is stolen (the PC is already compromised) pinning can be defeated. Report security issues through the [private advisory](https://github.com/traydev0328/tray-control-deck/security/advisories/new), not a public issue.',
        },
        {
          k: 'links',
          items: [
            { label: 'Threat model source', href: DOC_LINKS.threatModel, note: 'docs/threat-model.md' },
            { label: 'Security policy', href: DOC_LINKS.security, note: 'SECURITY.md' },
          ],
        },
      ],
    },
    {
      id: 'limitations',
      title: 'Known limitations',
      summary: 'Implemented is not the same as verified',
      blocks: [
        {
          k: 'note',
          tone: 'warn',
          title: 'Verification environment (most important)',
          text: 'This build was developed and built in a Linux cloud container. It has never run on a real Windows 11 PC, a Galaxy Tab S6 Lite or a real router. The Android emulator cannot run without KVM, and Wine crashed in the container. Performance figures (20 ms RTT, 60 FPS, 2% CPU, 250 MiB RAM, 24 hours) are **not measured**. A loopback RTT of ~2.5 ms is not LAN performance.',
        },
        {
          k: 'table',
          head: ['Feature', 'Status', 'Reason / alternative'],
          rows: [
            ['CPU package temperature/power/voltage, board fan', 'Conditional', 'Admin rights + sensor helper. LHM 0.9.5+ may need a separate driver (PawnIO) for CPU sensors; it is not installed automatically'],
            ['Game FPS/frametime', 'Conditional', 'PresentMon ETW may require admin or Performance Log Users. Shows “permission required” on failure'],
            ['NVIDIA GPU details (NVML)', 'Conditional', 'Requires an NVIDIA driver. Some GeForce items are unsupported and shown per item'],
            ['External monitor brightness', 'Conditional', 'DDC/CI-capable monitor. Laptop panels use WMI. Monitor off supports all monitors only'],
            ['SMART/disk health', 'Partial', 'Only items exposed by LHM storage sensors. HDDs behind USB bridges may be unreadable'],
            ['Wi‑Fi signal strength', 'Not implemented', 'Not in the sensor catalog'],
            ['Wake-on-LAN', 'Conditional', 'Depends on BIOS/NIC/Fast Startup/ErP. Wi‑Fi WOL and WOL over the internet are out of scope'],
            ['Wi‑Fi Direct', 'Not offered', 'Exposed only when real-device compatibility is proven. Same-LAN only'],
            ['Audio output switching', 'Alternative', 'No official API, so Windows sound settings are opened'],
            ['YouTube/Spotify', 'Limited', 'Opens the official web/app; playback control only through GSMTC'],
            ['Concurrent tablet video', 'Limited', 'Two at a time. HEVC/AV1 depends on the device decoder'],
          ],
        },
        { k: 'h3', text: 'Design substitutions (ADRs)' },
        {
          k: 'ul',
          items: [
            'Room → atomic file cache: hash verify → temporary file → rename, keeping the previous revision.',
            'Android multi-module → single module with package boundaries (protocol/net/data/web).',
            'Inno Setup → NSIS 3 for reproducible Linux builds.',
            'Automation rules and macros live in the profile revision for consistent apply/rollback/export.',
          ],
        },
        { k: 'h3', text: 'v1.1 HTML UI notes' },
        {
          k: 'ul',
          items: [
            'Tablet screens are HTML (WebView). Video tiles/background video play through Android System WebView `<video>`, so codecs depend on the WebView version (H.264/AAC MP4 recommended).',
            'Studio is HTML (WebView2). Windows 11 and most Windows 10 include the WebView2 runtime; without it Studio falls back to classic WPF (`--classic` forces it).',
            'Both HTML UI previews were rendered in Chromium with mock data. Real WebView/WebView2 behaviour with real engine data still needs device verification.',
          ],
        },
        {
          k: 'links',
          items: [
            { label: 'Test report (T001–T095)', href: DOC_LINKS.testReport, note: 'evidence/TEST_REPORT.md' },
            { label: 'Known limitations source', href: DOC_LINKS.limitations, note: 'docs/KNOWN_LIMITATIONS.md' },
          ],
        },
      ],
    },
    {
      id: 'build',
      title: 'Build and contribute',
      summary: 'Tools · commands · process',
      blocks: [
        {
          k: 'table',
          head: ['Tool', 'Version'],
          rows: [
            ['.NET SDK', '10.0.x (verified 10.0.404, runtime 10.0.15)'],
            ['JDK', '17+ (verified OpenJDK 21)'],
            ['Android SDK', 'platform 36, build-tools 36.0.0'],
            ['NSIS', '3 (`makensis`)'],
          ],
        },
        {
          k: 'code',
          title: 'Linux/macOS — release build',
          text: `scripts/build-all.sh
# dotnet test(57) → win-x64 self-contained publish → NSIS
# → Android test/lint/assembleRelease → Kotlin↔.NET interoperability
# → dist/SHA256SUMS.txt`,
        },
        {
          k: 'code',
          title: 'Windows',
          text: `.\\scripts\\test-all.ps1
.\\scripts\\build-windows.ps1 -Configuration Release -Runtime win-x64
.\\scripts\\build-android.ps1
.\\scripts\\package.ps1
.\\scripts\\verify-release.ps1`,
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'APK signing key',
          text: 'Release signing needs `signing/keystore.properties` and `signing/tray-release.jks`, which are not in the repository. Losing the key means you cannot update the same app. Never overwrite an installed app with a new key.',
        },
        { k: 'h3', text: 'Automated test status' },
        {
          k: 'table',
          head: ['Suite', 'Result', 'Evidence'],
          rows: [
            ['.NET xUnit', '260 / 260', '`windows/tests/TrayDeck.Tests` · release-build'],
            ['Android JVM', '10 / 10', '`evidence/logs/TEST-com.tray.controldeck.ProtocolTest.xml`'],
            ['Android lint (release)', '0 errors / 28 warnings', '`evidence/logs/android-lint-release.xml`'],
            ['Interoperability', '1 / 1 (`INTEROP OK`)', '`evidence/logs/interop-android-vs-dotnet.txt`'],
            ['Real device', 'not run', '`evidence/TEST_REPORT.md`'],
          ],
        },
        {
          k: 'links',
          items: [
            { label: 'Contributing', href: DOC_LINKS.contributing, note: 'CONTRIBUTING.md' },
            { label: 'Code of conduct', href: DOC_LINKS.codeOfConduct, note: 'CODE_OF_CONDUCT.md' },
            { label: 'Security policy', href: DOC_LINKS.security, note: 'SECURITY.md' },
            { label: 'License (MIT)', href: `${DOC_LINKS.readmeKo.replace('/docs/README_KO.md', '/LICENSE')}`, note: 'LICENSE' },
          ],
        },
      ],
    },
  ],
};

export function getDocs(lang: Lang): DocPage {
  if (lang === 'ja') return ja;
  if (lang === 'zh-cn') return zh;
  return lang === 'ko' ? ko : en;
}
