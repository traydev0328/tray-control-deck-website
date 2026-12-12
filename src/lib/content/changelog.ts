/** 변경 기록 콘텐츠 (KO/EN/JA/ZH). 원문: CHANGELOG.md · docs/RELEASE_NOTES_KO.md */

import type { Lang } from '../i18n';
import { ja } from './changelog.ja';
import { zh } from './changelog.zh';

export interface ReleaseGroup {
  title: string;
  items: string[];
}

export interface ReleaseEntry {
  version: string;
  date: string;
  title: string;
  /** 배포 상태 — 진행 중이거나 바이너리가 없는 릴리스에만 적는다. */
  status?: string;
  summary: string;
  groups: ReleaseGroup[];
  artifacts?: { name: string; sha?: string; note?: string }[];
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
      version: '2.2.1',
      date: '2026-12-12',
      title: 'QR 연결·무한 오류 루프 수정 — E2EE 스위트 협상',
      status: '배포 완료 · 설치 파일 8종 · OTA 번들 2.2.1 · 전체 소스 ZIP · SHA256SUMS.txt · versionCode 15 · 최소 네이티브 2.2.1',
      summary:
        'v2.2.0에서 QR로 연결하면 안드로이드 앱이 붙지 않고 화면에 "종단간 암호화 협상에 실패했습니다"와 "원격 접속이 꺼져 있습니다"가 무한히 쌓이던 문제를 고쳤습니다. 엔진이 자기 기본 스위트(X25519) 이름만 보고 암호화 여부를 판정해, P-256만 가능한 안드로이드 앱을 평문 기기로 오인한 것이 원인이었습니다. PC는 세션을 온라인 처리하면서 E2EE 솔트를 그대로 내려줬고, 앱이 시작한 핸드셰이크를 서버가 E2EE_FAILED로 거부해 연결이 한 번도 서지 않았습니다. 여기에 재연결마다 백오프를 초기화하고 같은 토스트를 무조건 다시 띄우는 구조가 겹쳐 오류가 무한 반복됐습니다.',
      groups: [
        {
          title: '고친 결함',
          items: [
            '**스위트 협상** — hello의 제안 목록에서 지원 스위트(X25519·P-256)를 협상하고, E2EE 솔트는 지원 스위트를 실제로 제안한 기기에만 전달합니다. `e2ee.ready`와 원격 상태 JSON도 실제 협상된 스위트를 보고합니다.',
            '**재연결·토스트** — E2EE 거부는 재시도 불가 오류로 처리해 루프를 멈추고, 20초 이상 유지된 세션만 백오프를 초기화합니다. 같은 토스트는 10초에 한 번만, `remote.state`는 값이 실제로 바뀔 때만 표시합니다.',
            '**앱 방어** — PC가 솔트와 지원 스위트를 함께 알려 줄 때만 핸드셰이크를 시작하므로 구버전 PC·평문 LAN 세션에서 헛된 핸드셰이크가 없습니다.',
          ],
        },
        {
          title: '검증과 경계',
          items: [
            '회귀 테스트 4개 추가 — P-256만 제안하는 기기가 실제 TLS에서 핸드셰이크를 끝내고 암호화 ping/pong까지 통과, 평문 LAN 기기는 솔트 없이 정상, 모르는 스위트만 제안하면 E2EE로 치지 않음.',
            '전체 .NET 스위트 306 통과 / 13 실패(수정 전 v2.2.0 기준선과 실패 목록 동일 — Windows 전용 플랫폼 테스트·리포지토리 fixtures 경로). 실기기 안드로이드로 QR 재시험은 아직입니다.',
          ],
        },
      ],
    },
    {
      version: '2.2.0',
      date: '2026-12-02',
      title: '외부 원격 제어 — P2P · 무계정 터널 · 종단간 암호화',
      status: '배포 완료 · 설치 파일 8종 · OTA 번들 2.2.0 · 전체 소스 ZIP · SHA256SUMS.txt · versionCode 14 · 최소 네이티브 2.2.0',
      summary:
        '집에 켜 둔 PC를 밖에서 조작합니다. 중앙 서버는 없습니다 — 개발자·운영자가 운영하는 중계 서버도, 로그인 서버도 없습니다. P2P는 공용 STUN과 QR 초대로, 터널은 계정 없는 Cloudflare Quick Tunnel로 연결하고, 모든 명령은 PC와 덱 사이에서 종단간 암호화됩니다(터널 제공자도 내용을 볼 수 없음). 암호화는 X25519(직접 구현, P-256 대체 스위트) → HKDF-SHA256 → AES-256-GCM이고, 핸드셰이크는 페어링 비밀로 서명한 양방향 증명이라 중간자·다운그레이드가 끼어들 수 없으며 양쪽 화면의 8자리 확인 코드와 26자 키 지문으로 눈으로 대조할 수 있습니다. Android는 versionCode 14 / versionName 2.2.0이고 OTA 번들은 minNativeVersion 2.2.0입니다 — 터널·E2EE가 네이티브에 있으므로 2.1.x 앱은 새 설치 파일로 한 번 교체해야 합니다.',
      groups: [
        {
          title: '새 기능 — 원격 접속',
          items: [
            '**원격 접속 카드 (Studio → 연결·기기)** — 켜고 끄기, 터널 상태·공개 주소·QR, P2P 초대 QR(1회용·만료형), NAT 판정(콘형·대칭형·차단), 세션별 링크 배지(LAN 직접 · P2P 암호화 · 터널 암호화), E2EE 확인 코드.',
            '**종단간 암호화** — 방향별 키와 4바이트 접두 + 8바이트 카운터 nonce, 128프레임 재전송 창. 재전송·변조·다운그레이드 시도를 거부하고, 확인 코드가 양쪽 화면에서 일치하지 않으면 연결을 끊습니다.',
            '**터널** — `cloudflared` Quick Tunnel을 엔진이 자식 프로세스로 관리합니다: 바이너리 탐색·기동·공개 주소 파싱·준비 확인·30초 감시·지수 백오프 재시작(최대 5회)·종료 시 자식 정리. 없으면 상태를 `missing`으로 정직하게 표시하고 내려받기 주소를 안내합니다.',
            '**P2P** — 공용 STUN으로 공인 매핑을 얻어 QR 초대를 만들고, 덱이 UDP 홀펀칭 후 자체 신뢰 계층(분할·순번·누적 ACK·재전송, HMAC 인증 제어 패킷) 위에 E2EE 프레임을 싣습니다. 초대는 1회용이고 만료됩니다.',
            '**원격 절약 모드** — 원격 세션은 자동으로 미니뷰 5fps·45%·640px로 내려가고, 덱에는 🔒 링크 배지와 확인 코드 시트가 표시됩니다.',
          ],
        },
        {
          title: '검증',
          items: [
            '전체 .NET 시험 **315/315** 통과(기존 276 + 신규 39) — E2EE 왕복·재전송 창·변조 거부, 터널 불투명성(주소·인자에 비밀 누출 없음), P2P 세션 협상, LAN→P2P→터널 전환과 절약 모드.',
            'C#↔JS E2EE 상호운용 18/18 — 브라우저(웹 데크)가 C#과 같은 키·nonce로 암복호화합니다.',
            'Studio 연결 화면과 웹 데크를 실제 Chromium으로 렌더해 24화면·JS 오류 0건을 확인했고, i18n 키 61개를 4개 언어에 추가했습니다.',
            'v2.1.1의 보안 패치 5건(경로 탈출·`/api/studio` 토큰+CSRF·profile.edit 주입·import 정화·smarthome 토큰)은 그대로 유지되며 회귀 시험이 포함됩니다.',
          ],
        },
        {
          title: '동작 범위 (정직한 구분)',
          items: [
            'Windows 엔진·Studio·Linux/macOS 호스트·Android 앱은 이 릴리스의 코드로 빌드됩니다. Android P2P 클라이언트는 이번 릴리스에 포함되지 않았습니다 — Android는 **LAN 직접 연결 + 터널(E2EE)** 로 원격 조작하고, P2P는 PC(Windows) 쪽에서 동작합니다.',
            '이 개발 환경에서는 실제 Windows `cloudflared.exe`, 실제 Android 기기, 대칭형 NAT 통과를 시험하지 못했습니다. 터널 매니저는 가짜 자식 프로세스로, P2P는 루프백 + 15% 손실 시뮬레이션으로 검증했습니다.',
            '원격 경로의 성능(RTT·프레임률)은 측정하지 않았습니다 — 실제 회선에서 확인이 필요합니다.',
            'Windows 설치 파일과 APK는 서명이 없어 SmartScreen 경고가 날 수 있습니다.',
          ],
        },
      ],
    },
    {
      version: '2.1.1',
      date: '2026-11-30',
      title: '보안 패치 5건 — Verba et Acta 제보',
      status: '배포 완료 · 설치 파일 8종 · OTA 번들 2.1.1 · 전체 소스 ZIP · SHA256SUMS.txt · versionCode 13 · 최소 네이티브 2.1.1',
      summary:
        '외부 보안 감사 Verba et Acta의 비공개 제보 5건을 모두 고친 패치 릴리스입니다. 새 기능은 없고, 설치 파일 8종과 OTA 번들은 v2.1.0과 같은 기능에 보안 수정만 더했습니다. ① /deck·/studio 정적 경로의 인증 없는 임의 파일 읽기(루트·UNC·인코딩·심볼릭 링크 우회) ② /api/studio의 인증·CSRF 부재(CSRF·DNS 리바인딩으로 호스트에서 프로그램 실행) ③ 페어링된 기기의 profile.edit로 프로그램 실행 주입 ④ 가져온 덱·백업·프리셋의 실행 동작·자동화가 켜진 채 들어오던 문제 ⑤ smarthome.ha가 저장된 Home Assistant 토큰을 프로필이 지정한 임의 URL로 보내던 문제입니다. 프로토콜 v1은 그대로이고 기존 페어링·덱·설정은 마이그레이션 없이 동작합니다. Android는 versionCode 13 / versionName 2.1.1, OTA 번들은 minNativeVersion 2.1.1입니다.',
      groups: [
        {
          title: '고친 취약점 5건',
          items: [
            '**High · /deck·/studio 임의 파일 읽기** — `PathGuard.ResolveUnderRoot`가 상대 경로만 받고(루트·드라이브·UNC·`..`·남은 `%` 인코딩 거부), 정규화한 경로가 서빙 폴더 안에 있어야 하며, 구성 요소마다 심볼릭 링크를 풀어(`RealPath`) 폴더 밖을 가리키면 404로 끝납니다. 404는 요청 경로를 되돌려 주지 않습니다.',
            '**High · /api/studio 인증 (GHSA-fh2c-vcjp-wrmf)** — 부팅마다 새로 만드는 32바이트 Studio 토큰(디스크에 저장하지 않음)을 `/studio/` 응답의 meta 태그와 `HttpOnly; SameSite=Strict` 쿠키로 내려 주고, 모든 요청이 루프백 피어·Host(이 PC 이름/루프백/LAN IP + 포트)·토큰(상수시간 비교)·Origin/Referer 네 조건을 모두 통과해야 진행합니다. JSON이 아닌 본문은 415로 거절합니다.',
            '**High · 페어링 기기의 profile.edit (GHSA-8275-4jj2-3g5q)** — PC가 이미 승인한 실행 동작(타입 + 정규화 인자 지문)만 유지하고, 새로 생기거나 인자가 바뀐 `script.run`·`app.launch`·`url.open`·`net.*`·`smarthome.ha` 등은 꺼 둔 채 `requiresReview`로 저장합니다. 기기가 보낸 규칙도 지문이 다르면 꺼지고, 매크로에 직접 박힌 실행 단계는 제거되며, 태블릿에는 `review[]` 사유가 표시됩니다.',
            '**High · 가져온 덱·백업·프리셋 (GHSA-h4w9-3j3q-g597)** — `.traydeck`, 덱 백업, 커뮤니티 프리셋, 공유 코드·마켓 네 경로가 모두 같은 살균기를 거쳐 모든 실행 동작이 `requiresReview`로 꺼지고 자동화 규칙도 `enabled=false`·`needsReview=true`로 들어옵니다. 사람이 Studio에서 검토하기 전에는 아무것도 실행되지 않습니다.',
            '**Moderate · smarthome.ha 토큰 전송 (GHSA-g4vg-5m3q-jh2x)** — 저장 토큰은 `ha.token` 키일 때만 읽고, Studio에 설정한 `ha.url`과 scheme·host·port·경로 접두사가 일치할 때만 요청하며, 실제 요청은 항상 설정된 주소로 나갑니다. 리다이렉트를 따르지 않아 3xx가 Authorization 헤더를 다른 곳으로 옮기지 못합니다.',
          ],
        },
        {
          title: '검증과 패키징',
          items: [
            '보안 회귀 시험 16개(`DeckV211SecurityTests`) — 12가지 경로 탈출 형태와 실제 HTTPS 심볼릭 링크 탈출, 토큰/Origin/Host/Referer/Content-Type 강제, 프로그램 주입 편집과 승인 유지, `.traydeck`·백업·프리셋 무력화, Home Assistant 악성 서버(요청 0바이트)와 302 미추적.',
            '전체 .NET 시험 276/276 통과(기존 260 + 보안 16), i18n 2,639키 × 4개 언어, 웹 번들 `--check`(89개 파일), Studio 토큰 실브라우저 확인(무토큰 호출 0건, JS 오류 0).',
            '**실기기(Windows PC·태블릿) 시험은 이 환경에서 하지 못했습니다.** Windows 설치 파일은 코드 서명이 없어 SmartScreen 경고가 날 수 있습니다.',
            '프로토콜 v1은 그대로이고 기존 페어링·덱·설정은 마이그레이션 없이 동작합니다.',
          ],
        },
      ],
    },
    {
      version: '2.1.0',
      date: '2026-11-29',
      title: '말과 손짓, 파일, 방송 — 그리고 스스로 빌드하는 PC',
      status: '배포 완료 · 자산 11종(설치 파일 8 · OTA 번들 2.1.0 · 전체 소스 ZIP · SHA256SUMS.txt) · versionCode 12 · 최소 네이티브 2.1.0',
      summary:
        'v2.1.0은 v2.0.0 이후 처음으로 설치 파일 8종(Setup EXE 2·APK 4·Linux/macOS 호스트 2)까지 함께 나간 릴리스입니다. 음성 명령, 자이로 에어마우스·레이저, 원격 파일 탐색기·PC 잠금, 프리셋 마켓플레이스, 스탠바이 대시보드, 게임 쿨다운, OBS 컨트롤 센터, 2×1·2×2 병합 에디터, 충전·배터리 트리거 9가지 화면에 더해, PC가 자기 소스를 받아 직접 빌드·교체·재시작하는 SelfBuildUpdater, 빠진 .NET SDK·JDK 17·Android SDK 자동 설치, 폰의 인앱 APK 업데이터, OTA 다운로드 파일 잠금 수정이 들어갔습니다. OTA 번들은 tray-deck-web-bundle-2.1.0.zip(89개 파일 · 878,343 바이트 · 최소 네이티브 2.1.0)이고 Android는 versionCode 12 / versionName 2.1.0입니다.',
      groups: [
        {
          title: '새 화면 9가지',
          items: [
            '**음성 명령** — 푸시투톡·연속 듣기로 "녹화 시작"·"음소거"·"다음 슬라이드"를 말하면 연결된 버튼·매크로가 실행됩니다. 문장은 프로필에 저장되고 마이크는 기기 안에서만 씁니다.',
            '**자이로 에어마우스 · 레이저** — 폰을 기울여 PC 포인터를 옮기고(감도·데드존·영점 리셋), 발표용 빨간 레이저 점을 PC 화면 위에 띄웁니다(클릭 통과).',
            '**원격 파일 탐색기 · PC 잠금** — PC의 홈·문서·다운로드·드라이브를 폴더째 둘러보고 PC에서 열거나 폰으로 저장(512KB 청크, 최대 512MB), 원탭 잠금. `..`·장치 경로·형제 폴더 접두사는 거부합니다.',
            '**덱 프리셋 마켓플레이스** — 게임·방송·영상 편집·코딩·발표·공부·음악·스마트홈 8종을 검색·미리보기 후 병합 또는 덮어쓰기로 적용하고, 내 덱은 `TRD1.` 공유 코드·QR로 내보냅니다.',
            '**스탠바이 대시보드 · 게임 쿨다운 · OBS · 병합 에디터 · 충전 트리거** — 플립/모던 시계와 포모도로, 스킬 쿨다운 링(끝나기 5초 전 진동·소리), OBS 28+ WebSocket 방송·녹화·장면·음소거, 1×1·2×1·1×2·2×2 병합·드래그 배치, 충전기·배터리·화면 상태 규칙.',
          ],
        },
        {
          title: '이 빌드에 새로 들어간 것',
          items: [
            '**PC 소스 자체 빌드 (SelfBuildUpdater)** — 소스 ZIP(또는 `/api/version`의 `sourceArchiveUrl`)을 `downloads/`에 저장하고 경로 탈출·심볼릭 링크·크기를 검사하며 풀어, `dotnet publish`로 엔진·Studio·센서 도우미를 다시 빌드합니다. `%TEMP%` 스크립트가 실행 중인 프로세스가 끝나기를 기다렸다가 robocopy `/E`로 설치 폴더를 덮어쓰고 Studio를 다시 열며, 도구·문서는 보존됩니다.',
            '**빠진 빌드 도구 자동 설치** — 없는 것만 골라 .NET SDK 10(없으면 9), EclipseAdoptium.Temurin.17.JDK, Android command-line tools·platform-tools·platforms;android-35·build-tools;35.0.0을 설치하고 라이선스를 자동 동의합니다. 모든 줄이 Studio 카드 로그에 실시간으로 흐르고, 관리자 권한이 필요하면 UAC 확인이 한 번 뜹니다.',
            '**폰 인앱 APK 업데이터** — PC가 만든 APK나 릴리스 APK를 기기로 스트리밍하며 SHA-256을 확인하고, “알 수 없는 앱 설치” 권한이 꺼져 있으면 그 설정 화면을 먼저 엽니다. 설치가 끝나면 MY_PACKAGE_REPLACED가 앱을 다시 열고(Android 10+ 제한 시 알림), 실제 설치는 OS가 한 번 확인합니다.',
            '**OTA 파일 잠금 버그 수정** — 내려받은 .part 파일의 핸들을 닫기 전에 이름을 바꿔 “다른 프로세스가 파일을 사용 중”으로 실패하던 문제를 고쳤습니다. 쓰기를 분리해 핸들을 닫은 뒤에만 이동하고, 백신·인덱서가 잠깐 잡는 경우까지 6회 재시도합니다. 회귀 테스트 BundleDownloadLockTests.',
            '**Studio·설치기 수정** — .ghost 클래스가 OTA “복원”·업데이트 “릴리스 페이지” 버튼을 흐름에서 빼 다른 버튼 위에 겹치던 문제, 8px 막대에 갇혀 안 보이던 진행률 캡션, WPF 라벨 넘침을 고쳤고, NSIS는 흰 배경에 흰 글자가 되던 색 지정을 제거하고 4개 언어 문자열을 installer-lint.py로 검사합니다.',
          ],
        },
        {
          title: '동작 범위 (정직한 구분)',
          items: [
            'PC와 통신하는 5개 화면(음성 실행·에어마우스/레이저·파일 탐색기/PC 잠금·프리셋 가져오기/내보내기·OBS)은 v2.1 네이티브 `live` 브리지를 씁니다. 앱·엔진이 v2.0.0이면 화면은 열리되 "앱 v2.1 이상 필요"를 안내합니다.',
            '기기 안에서 도는 화면 — 스탠바이 시계·포모도로, 게임 쿨다운 로컬 타이머, 2×1·2×2 병합 에디터, 충전·배터리 규칙, 기기 내 음성 매칭 — 은 v2.0.0 앱에서도 지금 동작합니다.',
            '번들 `build-web-bundle.py --check`가 v2.1.0 소스와 일치(89개 파일)하고 `bundle.json`은 version 2.1.0 · minNativeVersion 2.1.0입니다. GitHub 자산 digest가 로컬 SHA-256과 같고, 공개 URL에서 다시 내려받아 `sha256sum`으로 재확인했습니다.',
            '**실기기(Windows PC·태블릿) 검증은 하지 않았습니다** — 음성 인식 품질, 자이로 감도, 레이저 오버레이, OBS 실연결, 파일 저장은 실제 기기에서 확인이 필요합니다.',
          ],
        },
      ],
      artifacts: [
        { name: 'tray-deck-web-bundle-2.1.0.zip', sha: '7177dd567f7174718a84600e735609fcdbb58de89eda2b98ce7e0d2f3ced3c7c' },
        { name: 'SHA256SUMS.txt', sha: 'fa2c0763897b3ee20e4b650f691f134d0ed5d7e6b545b1d6a695a8534793d788' },
      ],
    },
    {
      version: '2.0.0',
      date: '2026-11-29',
      title: 'PC를 손안으로 — 라이브 PC 화면 9종 · 페어링 전 OTA 확인',
      status: '배포 완료 · 자산 11종(설치 파일 8 · OTA 번들 2.0.0 · 전체 소스 ZIP · SHA256SUMS.txt) · versionCode 11',
      summary:
        'PC에서 쓰는 화면을 크게 늘린 릴리스입니다. 실행 중인 앱으로 자동 전환, 클립보드·이미지 양방향, 앱별 실시간 볼륨 믹서, 트랙패드·무선 키보드, PC 화면 미니뷰, 원탭 굿나잇, Wake-on-LAN, 게이밍 계기판, 플러그인 SDK를 더했고, PC 없이도 처음 켤 때 화면 업데이트를 확인하는 OTA 카드를 페어링 화면에 넣었습니다. v1.7.0의 웹 번들 12가지 기능(Adaptive FX·자동 프로필·타자 기록 매크로·오디오 덱·원격 덱·PPT 리모트 등)도 함께 들어갑니다. 앱 versionCode는 11, OTA 번들은 tray-deck-web-bundle-2.0.0.zip(82개 파일 · 최소 네이티브 2.0.0)입니다.',
      groups: [
        {
          title: '새 화면 (엔진이 PC에서 실행)',
          items: [
            '**전경 앱 자동 전환** — 엔진이 400ms 주기로 활성 창을 읽어 `foreground.state`를 푸시하고, 덱은 규칙(키워드→페이지)으로 슬라이드 전환합니다. 페이지를 고정(PIN)한 동안에는 바꾸지 않습니다.',
            '**클립보드·이미지 양방향** — 텍스트는 64KB, 이미지는 4MB까지 PC와 주고받고, 받은 텍스트는 기기 클립보드에도 들어갑니다. 클립보드를 다른 앱이 점유하면 최대 6회 재시도 후 실패 이유를 표시합니다.',
            '**앱별 볼륨 믹서 · 트랙패드·무선 키보드 · 화면 미니뷰** — Windows에서 다시 읽은 실제 볼륨 값, 한 손가락 이동·두 손가락 스크롤/우클릭/드래그, 1~15fps 화면 미리보기. 잠금 화면에서는 픽셀을 보내지 않습니다.',
            '**원탭 굿나잇 · Wake-on-LAN · 게이밍 계기판 · 플러그인 SDK** — 음소거·모니터 끄기·잠금·종료 예약을 한 번에, 매직 패킷으로 PC 켜기(부팅 확인은 인증 재연결로만), 6게이지와 프레임타임 그래프, `plugins/<id>/plugin.json` 한 폴더로 버튼 추가.',
          ],
        },
        {
          title: '접속 전 OTA 확인',
          items: [
            '페어링 화면에 앱·화면 버전, 확인 버튼, 받을 수 있는 번들의 버전·크기, 진행률이 있는 지금 적용, 웹사이트·릴리스 노트 링크가 들어갔습니다. PC 없이도 최신 화면을 먼저 받아 둘 수 있습니다.',
            '번들은 SHA-256이 맞을 때만 적용되고, 새 화면이 3초 안에 뜨지 않으면 이전 화면으로 자동 롤백됩니다. `minNativeVersion 2.0.0`보다 낮은 앱에는 번들 대신 새 설치 파일을 안내합니다.',
          ],
        },
        {
          title: '빌드·검증 (정직한 구분)',
          items: [
            'GitHub Actions `release-build` #18(실행 46208202270)에서 Windows NSIS 2종·Linux·macOS·Android APK 4종·OTA 번들을 커밋 `9e9b849` 하나로 빌드했고, i18n 게이트·C# 테스트·헤드리스 Chromium 24화면·Android lint/테스트·번들 `--check`가 모두 통과했습니다.',
            '로컬에서도 Roslyn 컴파일과 **C# 테스트 173건 전부 통과**, Playwright v2.0.0 18+6화면 + v1.6.0 회귀 16화면 JS 오류 0을 확인했습니다.',
            '**실기기(Windows PC·태블릿) 시험은 하지 않았습니다** — 클립보드·캡처·SendInput·Core Audio는 실제 PC에서 확인이 필요합니다. APK는 릴리스 키 비밀값이 없어 **debug 키로 테스트 서명**되었고, Windows 설치 파일은 코드 서명이 없어 SmartScreen 경고가 날 수 있습니다.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: 'e4dce0032331679d43f6147834309e6914b7179b119422e8991bc2ec82e80aa7' },
        { name: 'TRAY_Control_Deck_Setup_EN.exe', sha: '37365d50c747906fb8450bfda68e54a75a00593f7330be0018752d4afea16468' },
        { name: 'TRAY_Control_Deck_Linux_x64.tar.gz', sha: '4d0eef19208a455f072273d7b39611b0163a259b25fb1afed580b80a6141d3de' },
        { name: 'TRAY_Control_Deck_macOS_arm64.tar.gz', sha: 'd15ef4b2386f0c9c61e98bb89796a10563cdec620448f22e5394c35bea0e41f3' },
        { name: 'TRAY_Control_Deck_Tablet.apk', sha: '00d5019fa51c732af5dd9553dc3d6ae193d03e5684e93d94bf30cc9572246b0a' },
        { name: 'TRAY_Control_Deck_Tablet_EN.apk', sha: 'a8350a7c7a954eb68ed2ade34e2bc6b6648679d0ec9ccddf0b5808ed34da6414' },
        { name: 'TRAY_Control_Deck_Phone.apk', sha: 'b74c3c93738bb1f7d9431800ad437c19def1a07cd94639cc893f29d57e6a57e5' },
        { name: 'TRAY_Control_Deck_Phone_EN.apk', sha: 'db9d93ee06636947225fb104a11f6edbad78c7842f71f70240cf691fe2cad1d5' },
        { name: 'tray-deck-web-bundle-2.0.0.zip', sha: '417218caf12534e23c874e3e63eab7fb25a387fd9c1abf53e29e8d666e0c73b0' },
        { name: 'TRAY_Control_Deck_Source_v2.0.0.zip', sha: 'b01b8c9a46a0f45d30c1013c1577aaf7bf235606f72a4c5b56f833e262881e6d' },
      ],
    },
    {
      version: '1.6.1',
      date: '2026-11-28',
      title: '첫 실행 언어 선택 수정 · WebView 내부 새로고침 허용 (패치)',
      status: '배포 완료 · 자산 11종(설치 파일 8 · OTA 번들 · 전체 소스 ZIP · SHA256SUMS.txt)',
      summary:
        'v1.6.0에서 태블릿·폰 앱을 처음 실행해 언어를 고르면 빈 화면에 머물던 문제를 고쳤습니다. 선택을 먼저 저장하고 그 자리에서 앱 화면을 시작하며, Android WebView가 자기 출처(appassets.androidplatform.net)의 이동·새로고침은 허용하고 바깥 URL만 막습니다. versionCode는 8, OTA 번들은 tray-deck-web-bundle-1.6.1.zip(최소 네이티브 1.6.1)입니다.',
      groups: [
        {
          title: '고친 것',
          items: [
            '**첫 실행 언어 선택** — 언어를 고르면 `localStorage`와 엔진(`setPref`)에 먼저 저장하고 모달을 닫은 뒤 바로 앱을 시작합니다(`bootAfterLanguage()`). 같은 언어를 다시 골라도, 다른 언어를 골라도 WebView 재로드에 기대지 않습니다.',
            '**Android WebView 내부 이동** — `WebDeck.kt`의 `shouldOverrideUrlLoading`이 같은 ORIGIN(`https://appassets.androidplatform.net`)으로의 이동·새로고침만 허용하고 바깥 URL은 그대로 막습니다. 언어를 바꿀 때 화면이 비어 있던 원인입니다.',
            '**Android versionCode 8 · versionName 1.6.1** — v1.6.0(코드 7) 위에 그대로 덮어쓰기 설치됩니다(패키지·서명 동일).',
          ],
        },
        {
          title: '빌드 · 검증',
          items: [
            '모든 바이너리를 하나의 커밋(`1d1e017`)에서 GitHub Actions `release-build` #16으로 함께 빌드했습니다 — Windows(NSIS 2종), Linux, macOS, Android(태블릿·폰 × 한국어·English), OTA 번들.',
            '같은 실행에서 게이트 통과: 4개 언어 카탈로그(`i18n`), C# 단위 테스트, 헤드리스 Chromium UI 검증, Android lint·단위 테스트, OTA 번들 `--check`.',
            '설치 파일 8종·OTA 번들·`SHA256SUMS.txt`는 워크플로가 만든 체크섬과 일치함을 내려받아 다시 대조했습니다.',
            'OTA 번들 `tray-deck-web-bundle-1.6.1.zip`(78개 파일)은 `minNativeVersion 1.6.1`입니다 — v1.6.0 네이티브에는 번들이 내려가지 않고 설치 파일 교체만 안내합니다.',
            'APK는 릴리스 키스토어 시크릿이 없어 디버그 키로 테스트 서명되어 있고, S23 Ultra·태블릿 실기기 설치 검증은 아직 수행하지 않았습니다.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: '9db13d15c4dda0ef61c8c672795b5829ab22c650d369e8eb467357f99dcd5821' },
        { name: 'TRAY_Control_Deck_Setup_EN.exe', sha: '0c0d722e9178582311f12f7f8855ed0e5e0ceefc17e5332662d74d71ee8dc651' },
        { name: 'TRAY_Control_Deck_Linux_x64.tar.gz', sha: '4a5989fca2d5f022c6360a03d173a0ae630de609803801377b0feb32ffce4ee9' },
        { name: 'TRAY_Control_Deck_macOS_arm64.tar.gz', sha: '137acada8a5ea9dd7996ca10d1b7558bf86af4f557fc95299bc3f8b1b3b811b8' },
        { name: 'TRAY_Control_Deck_Tablet.apk', sha: '2e9cf9ce856fa69c78658dc054ed8fcca5c092bbd37ecfee70cab3f642eead22' },
        { name: 'TRAY_Control_Deck_Tablet_EN.apk', sha: '93db7ff8f33a62634900c3dae799ec1323ae2fb6c3a407232f45edca5afa613a' },
        { name: 'TRAY_Control_Deck_Phone.apk', sha: '9a20318ed2e9037d2d8f5ee63d2a33138f4a740faa0a5affd0015318220fc26b' },
        { name: 'TRAY_Control_Deck_Phone_EN.apk', sha: 'daa8e72d17abb939ba698665ec1c1487dbf21a74ed8732a3475dcffacb3cd2ac' },
        { name: 'tray-deck-web-bundle-1.6.1.zip', sha: '04b8957772a39697b52941a1b9ab67c45f9740edf310b4de7a7f51824e98e75a', note: 'OTA 웹 번들 (78개 파일)' },
        { name: 'TRAY_Control_Deck_Source_v1.6.1.zip', sha: 'f2d7b66686cd6d0e71ea88f4912dc0f2e5e5382c7c8320464eac703a3a2c1db9', note: '오픈소스 전체 소스 (MIT)' },
        { name: 'SHA256SUMS.txt', sha: 'f8f27fa64e19ca586279db47a1a0eb77b6c17b353a118a455ea045ea1839e720' },
      ],
    },
    {
      version: '1.6.0',
      date: '2026-11-28',
      title: 'OTA 웹 번들 핫 업데이트 · 10대 신기능',
      status: '배포 완료 · 자산 11종(설치 파일 8 · OTA 번들 · 전체 소스 ZIP · SHA256SUMS.txt)',
      summary:
        '앱을 다시 설치하지 않고 화면·테마·언어팩·프리셋·동작 카탈로그를 갱신하는 OTA 번들을 넣고, 그 위에 기기에서 바로 쓰는 열 가지 기능을 올렸습니다. Windows(NSIS 2종)·Linux·macOS·Android(태블릿·폰 × 한국어·English) 8종 설치 파일과 OTA 번들, 전체 소스 ZIP, 체크섬까지 11종이 GitHub Release v1.6.0 에 올라갔습니다.',
      groups: [
        {
          title: 'OTA 풀 소스 핫 업데이트',
          items: [
            'APK·설치 프로그램은 네이티브 엔진(소켓·TLS, 햅틱, 지문/PIN, 파일 입출력, WebView 컨테이너)만 담당하고, 화면·테마·언어팩·프리셋·동작 카탈로그는 번들 ZIP(`tray-deck-web-bundle-1.6.0.zip`, 78개 파일)으로 따로 내려옵니다.',
            'SHA-256 검증 → `bundles/{version}/` 압축 해제 → 포인터 원자적 교체 → WebView 새로고침. 3초 안에 새 화면이 정상 보고를 하지 않으면 자동 롤백하고, `minNativeVersion`이 더 높으면 앱 교체만 안내합니다(강제 교체 없음).',
            '`GET /api/version`의 `ota` 블록이 실제 `bundleUrl`·`size`·`sha256`과 `status: available`을 돌려줍니다.',
          ],
        },
        {
          title: '기기에서 바로 쓰는 열 가지',
          items: [
            '**S23 Ultra 60fps 최적화** — 자동 / 최고 화질 / 저부하. 저부하는 `backdrop-filter: blur()`와 파티클만 줄이고 애니메이션은 GPU 합성 경로에 남깁니다.',
            '**앱 안에서 버튼·매크로 편집** — PC Studio 없이 타일 추가/이동/삭제와 라벨·아이콘·강조색·동작 편집. 저장은 PC 엔진이 검증한 뒤 리비전으로 커밋합니다.',
            '**사운드 반응형 테마 & 버튼별 커스텀 햅틱** — 마이크 레벨·비트로 테마가 반응하고, 버튼마다 진동 패턴(없음·가볍게·짧게·두 번·강하게·딸깍·완료·경고)과 세기를 지정합니다.',
            '**덱 백업·복원** — `.json` 또는 `.traydeck`(ZIP+체크섬)로 내보내고 원클릭 복원. 체크섬이 다르면 복원을 거부합니다.',
            '**제스처·롱프레스 멀티 액션** — 탭·길게·두 번 탭·사방 스와이프에 각각 다른 동작.',
            '**터치 슬라이더·다이얼** — PC 마스터/앱별 볼륨, 밝기, OBS 페이더를 관성·스냅·틱과 함께.',
            '**실시간 PC 계기판 타일** — CPU·GPU·RAM·네트워크·FPS 미니 그래프. 값이 없는 센서는 `0`이 아니라 `UNSUPPORTED`.',
            '**위험 버튼 지문/PIN 잠금** — PIN은 PBKDF2-SHA256 해시로만 저장, 5회 실패 시 60초 잠금, 잠긴 타일 실행에는 엔진이 `confirmed=true`를 요구합니다.',
            '**커뮤니티 덱 프리셋 스토어** — `/api/presets` 또는 내장 카탈로그에서 게임·방송·코딩 덱을 1클릭으로. 가져온 프리셋은 PC가 살균합니다(`script.run` 제거, 고위험 동작 확인 강제, ID 재발급).',
          ],
        },
        {
          title: '빌드 · 검증',
          items: [
            '모든 바이너리는 하나의 커밋(`7b7cdcd`)에서 GitHub Actions `release-build` #15로 함께 빌드되었습니다 — Windows(NSIS 2종), Linux, macOS, Android(태블릿·폰 × 한국어·English), OTA 번들.',
            '같은 실행에서 게이트 통과: 4개 언어 카탈로그(i18n), C# 단위 테스트 150/150, 헤드리스 Chromium UI 검증, Android lint·단위 테스트, OTA 번들 `--check`.',
            '설치 파일 8종과 OTA 번들은 워크플로가 만든 `SHA256SUMS.txt`와 전부 일치함을 다운로드 후 다시 검증했습니다.',
            'APK는 릴리스 키스토어 시크릿이 없어 디버그 키로 테스트 서명되어 있고, S23 Ultra·태블릿 실기기 설치 검증은 아직 수행하지 않았습니다.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: 'b4395c50f9fc0691fe2afb6f5c979ad26bbec74860390c6bd5ac6b2cb81c6b87' },
        { name: 'TRAY_Control_Deck_Setup_EN.exe', sha: 'f3552e9228737bde6b82ea5310ed4cb061d552e1660a45dcaf284e317bff48c5' },
        { name: 'TRAY_Control_Deck_Linux_x64.tar.gz', sha: '932ca273e0eef0005769a8826af8b54fc42d6315db3bd5e874453665ea3e784f' },
        { name: 'TRAY_Control_Deck_macOS_arm64.tar.gz', sha: 'd48d05d26f61bbc0e21d9b7832acec55597fa239ed544cc240e5118d180d7772' },
        { name: 'TRAY_Control_Deck_Tablet.apk', sha: '545299708e69b388b850f5f80341f84d58ebec60896a88b62af27d3821ede8ce' },
        { name: 'TRAY_Control_Deck_Tablet_EN.apk', sha: 'f80af35156f883686c845f7447a1e2c97393749739c700a60bc77b473cb1660d' },
        { name: 'TRAY_Control_Deck_Phone.apk', sha: '8ed2a10504877c1b44b1bd0d0850a74363d939630835ea7c1f5d686e403d312f' },
        { name: 'TRAY_Control_Deck_Phone_EN.apk', sha: 'c44e30b0392307651ec38e3a5d7b6e93fc681de7d6aa5e560493539003cdf72c' },
        { name: 'tray-deck-web-bundle-1.6.0.zip', sha: '81d897191df7096c2c2a22efccf33e7cfc7b058b32f1f428853c2d1bec753968', note: 'OTA 웹 번들 (78개 파일)' },
        { name: 'TRAY_Control_Deck_Source_v1.6.0.zip', sha: 'bcfa35e535248c7b6bd99667d3f5814d14493295f7227c6c3f973431aa06f5e9', note: '오픈소스 전체 소스 (MIT)' },
        { name: 'SHA256SUMS.txt', sha: '1aab4efc50efe3a7b3d43698c14243754474ec5e997360079aea48c5db4fd5cf' },
      ],
    },
    {
      version: '1.5.0',
      date: '2026-11-28',
      title: '앱 내 자동 업데이트 · 4개 언어 100% · OBS/디스코드/미디어 연동 · 사운드 반응형 테마 & 햅틱',
      status: '배포 완료 · 설치 파일 8종 + SHA256SUMS.txt + 전체 소스 ZIP 게시',
      summary:
        'Studio와 태블릿·폰 앱이 스스로 새 버전을 확인해 설치 파일과 SHA-256을 안내하고, 남아 있던 한국어 문구를 네 언어로 마무리합니다. OBS·디스코드·Windows 미디어의 상태를 실시간 타일로 잇고, 테마가 PC 소리에 반응하며 터치에 손맛을 더합니다. Windows·태블릿·폰 각 2종과 Linux·macOS 호스트까지 8종 설치 파일이 GitHub Release v1.5.0에 올라갔고, iPhone/iPad는 웹 덱 PWA로 씁니다.',
      groups: [
        {
          title: '앱 내 자동 업데이트',
          items: [
            'Studio와 태블릿·폰 앱이 `https://tray-control-deck.pages.dev/api/version`을 조회해 새 버전을 확인하고 배너·모달로 알립니다.',
            '한국어 기본판·English 에디션·Windows·태블릿·폰을 구분해 맞는 파일과 SHA-256을 안내하고, 내려받은 파일의 해시를 대조한 뒤 설치 안내를 띄웁니다.',
            '오프라인이거나 API가 응답하지 않으면 아무 것도 띄우지 않고 조용히 넘어갑니다 — 확인 실패가 앱 동작을 막지 않습니다.',
            'API는 파일이 아직 없으면 `status: pending`으로 답하고 릴리스 페이지만 알려 줍니다. 없는 파일의 직링크·추정 해시를 만들지 않습니다.',
          ],
        },
        {
          title: '다국어 100% (ko · en · ja · zh-CN)',
          items: [
            '`docs/KNOWN_LIMITATIONS.md`에 남아 있던 한국어 영역을 모두 번역합니다: 트레이 메뉴·풍선 알림, 프로필 검증 오류 메시지, 날씨 설명, 테마팩 오류, 센서 도우미 안내, 클래식 WPF 대체 화면, Android 연결 진단 문구.',
            '일본어에서 接続中(연결 중)과 接続済み(연결됨)를 구분해 표시합니다.',
            '새 문구도 `i18n/{ko,en,ja,zh-CN}.json` 카탈로그에 등록하고 `scripts/i18n-build.py`·`i18n-check.py` 6/6 검사를 유지합니다.',
          ],
        },
        {
          title: 'OBS · 디스코드 · 미디어 실시간 연동',
          items: [
            'OBS WebSocket v5: 현재 장면, 방송·녹화 시작/정지, 소스 음소거 상태를 읽어 타일에 표시하고 제어합니다.',
            'Discord: 음소거·디픈 상태를 읽어 표시하고 타일에서 바로 바꿉니다.',
            'Windows 미디어(SMTC): 재생·일시정지와 곡·아티스트 정보를 타일과 매크로 플로우에 연결합니다.',
            'Studio 에디터와 매크로 플로우에서 새 상태·액션을 그대로 선택할 수 있습니다.',
          ],
        },
        {
          title: '사운드 반응형 테마 & 햅틱',
          items: [
            'Windows 엔진이 WASAPI 루프백으로 오디오 레벨·피크를 저지연으로 읽어 WebSocket으로 보냅니다(스로틀링과 끄기 토글 포함).',
            '`themes/runtime/themefx.js`의 글로우·펄스가 비트와 음량에 반응하고, 테마 스튜디오 미리보기에서 강도를 조절합니다.',
            'Android는 버튼 터치·길게 누르기·매크로 완료에 햅틱 피드백(`HapticFeedbackConstants`/`VibrationEffect`)을 주며 설정에서 끌 수 있습니다.',
          ],
        },
        {
          title: '빌드 · 배포',
          items: [
            'GitHub Actions에서 Windows(.NET 10 + NSIS)·Android(JDK 17 + SDK 36)·Linux(x64)·macOS(arm64) 릴리스를 빌드하고 **8종 설치 파일**과 `SHA256SUMS.txt`를 만듭니다.',
            '서명 키가 없는 CI에서는 테스트 서명으로 빌드하고, 미서명·테스트 서명 여부를 결과에 명시합니다.',
            '8종 전부가 GitHub Release `v1.5.0` 에 게시되었고 `SHA256SUMS.txt` 도 8종 기준으로 다시 만들었습니다. 다운로드 페이지와 `/api/version` 은 같은 실제 크기·SHA-256을 그대로 보여 줍니다.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: '659ffc41c70e6b24d47b82fca805d67451d1aa0171242ccc26e8f5c21c3c57c4' },
        { name: 'TRAY_Control_Deck_Setup_EN.exe', sha: '0da6eed21a68077c73a3c5f1de2d42e8ed3a96a20ee0f8dce6b28b30031f81c7' },
        { name: 'TRAY_Control_Deck_Tablet.apk', sha: '5e269b76ef9ba8bd4b6a580e1d9b0f526269ca14ebb28223b92280e8900f1755' },
        { name: 'TRAY_Control_Deck_Tablet_EN.apk', sha: '88ee696b797973ba1e73279a4583f427c5edbbcba25a357509adf4dd8e0e3cad' },
        { name: 'TRAY_Control_Deck_Phone.apk', sha: '2299847534c9e405f63e7545bba6f559cb928a6d69357b659308d94194e1a11d' },
        { name: 'TRAY_Control_Deck_Phone_EN.apk', sha: 'a6cae80b531684fd5131134f0f6c084e42039581632e8fa303f06eb6c6c3a5e5' },
        { name: 'TRAY_Control_Deck_Linux_x64.tar.gz', sha: 'b924ad82832c543ee8bd60dae036a6e3d1d1760e7eb3a68b2f3d4bf067eabc48' },
        { name: 'TRAY_Control_Deck_macOS_arm64.tar.gz', sha: '3dee9d4030ed4525800b9081db485b034777a7e7d409696985ee1896e40a3c5d' },
        { name: 'SHA256SUMS.txt', sha: '4397c32748fbf8f7b4363dd9db54dee88157928d64b64aea6bc598707002bf61' },
        { name: 'TRAY_Control_Deck_Source_v1.5.0.zip', sha: '77dc916aadeee6912353b152add60f3740eec8a9cca603b43575c3ad7381097c', note: '오픈소스 전체 소스 (MIT)' },
      ],
    },
    {
      version: '1.4.0',
      date: '2026-11-28',
      title: '4개 언어(ko·en·ja·zh-CN) · 첫 실행 언어 선택',
      status: '소스 완성 · 설치 파일 미배포',
      summary:
        '프로그램 전체를 한국어·English·日本語·中文으로 쓸 수 있게 만들고, 설치와 첫 실행에서 언어를 고르게 했습니다. 문구 카탈로그 1,395키를 네 언어로 맞추고 렌더링 검사까지 마쳤지만, 이 환경에 빌드 도구와 서명 키가 없어 설치 파일 6종은 만들지 못했습니다 — v1.5.0 릴리스에서 함께 배포합니다.',
      groups: [
        {
          title: '언어',
          items: [
            '지원 언어 4개: 한국어(ko) · English(en) · 日本語(ja) · 中文(zh-CN). 언어 파일은 `i18n/{ko,en,ja,zh-CN}.json`입니다.',
            '언어 결정 순서: 사용자가 고른 언어 → OS 언어(Windows UI 언어 / Android 시스템 로캘) → 영어.',
            '설치 프로그램(NSIS MUI)과 첫 실행 화면에서 언어를 고르고, Studio 설정과 태블릿·폰 설정에서 언제든 바꿉니다.',
            '한국어판과 English판은 같은 앱입니다 — 패키지 ID·서명 키·versionCode가 같아 서로 덮어쓰기 업데이트됩니다(기본 언어만 다름).',
            '날짜·시간·숫자 형식을 언어에 맞게 바꾸고(`ko-KR` 하드코딩 제거), 영어에서 길어진 라벨이 넘치지 않도록 버튼·칩 폭을 조정했습니다.',
          ],
        },
        {
          title: '검증한 것',
          items: [
            '카탈로그 1,395키 × 4개 언어: 키·보간 변수·복수형 일치, 미번역 0 — `i18n-check.py` PASS.',
            'Studio HTML UI 13개 화면과 태블릿·폰 화면 4종을 헤드리스 Chromium으로 en/ja/zh-CN 렌더: DOM 한글 0자, JS 오류 0. 스크린샷은 `evidence/i18n-preview/`.',
            '소스에 화면용 한글 리터럴 0(UI/앱 JS, C#·Kotlin·NSIS는 주석 제외 스캔).',
          ],
        },
        {
          title: '미완 · 다음 단계',
          items: [
            '`.NET SDK·JDK·Android SDK·makensis`가 없는 컨테이너라 6종 실빌드와 .NET/Android 테스트를 실행하지 못했습니다.',
            '클래식 WPF 대체 화면과 엔진 일부 문구(트레이·검증·날씨·테마팩·센서 도우미)는 이 버전에서 아직 한국어입니다 — v1.5.0에서 마무리합니다.',
          ],
        },
      ],
    },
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
      version: '2.2.1',
      date: '2026-12-12',
      title: 'QR connection and endless-error fix — E2EE suite negotiation',
      status: 'Released · 8 installers · OTA bundle 2.2.1 · full source ZIP · SHA256SUMS.txt · versionCode 15 · minimum native 2.2.1',
      summary:
        'Fixes the v2.2.0 defect where a QR-paired Android app never connected and two messages — "End-to-end encryption could not be negotiated" and "Remote access is turned off on the PC" — stacked on the screen forever. The engine judged encryption by its own preferred suite name (X25519) alone, so a phone that can only do P-256 was treated as a plaintext deck: the PC marked the session online, still sent the E2EE salt, and then refused the handshake the app started (E2EE_FAILED). Resetting the backoff on every disconnect and toasting every error frame turned that into an endless loop.',
      groups: [
        {
          title: 'Fixed',
          items: [
            '**Suite negotiation** — the engine negotiates a supported suite (X25519 or P-256) from the hello offer, and the E2EE salt only goes to a deck that offered one. `e2ee.ready` and the remote status report the suite actually negotiated.',
            '**Reconnects and toasts** — an E2EE refusal is non-retryable and stops the loop; only a session that stayed up for 20 seconds resets the backoff. Identical toasts appear once per 10 seconds and `remote.state` speaks only when the value changes.',
            '**Deck side guard** — the handshake starts only when the PC hands out both a salt and a suite the app can run, so an older PC or a plaintext LAN session is never dragged into a handshake that cannot finish.',
          ],
        },
        {
          title: 'Verification and limits',
          items: [
            'Four regression tests: a P-256-only deck finishes the handshake over real TLS and exchanges an encrypted ping/pong, a plaintext LAN deck works with no salt, and an unknown-suite-only offer is not treated as encrypted.',
            'Full .NET suite: 306 pass / 13 fail, an identical failing set to the untouched v2.2.0 tree (Windows-platform tests and repository fixture paths). Re-testing the QR flow on a real Android device is still open.',
          ],
        },
      ],
    },
    {
      version: '2.2.0',
      date: '2026-12-02',
      title: 'Remote access — P2P, account-free tunnel and end-to-end encryption',
      status: 'Released · 8 installers · OTA bundle 2.2.0 · full source ZIP · SHA256SUMS.txt · versionCode 14 · minimum native 2.2.0',
      summary:
        'Operate the PC you left running at home from anywhere. There is no central server — no relay and no login server run by the developer. P2P uses public STUN with a QR invite, the tunnel uses an account-free Cloudflare Quick Tunnel, and every command is end-to-end encrypted between the PC and the deck, so even the tunnel provider cannot read it. Encryption is X25519 (implemented directly, with a P-256 fallback suite) → HKDF-SHA256 → AES-256-GCM; the handshake is a two-way proof signed with the pairing secret, so a man in the middle or a downgrade cannot slip in, and an 8-digit confirmation code plus a 26-character key fingerprint let both screens check each other by eye. Android is versionCode 14 / versionName 2.2.0 and the OTA bundle requires minimum native 2.2.0 — the tunnel and E2EE live in the native layer, so a 2.1.x app has to be replaced once with the new installer.',
      groups: [
        {
          title: 'New — remote access',
          items: [
            '**Remote access card (Studio → Connect · Devices)** — switch it on and off, tunnel state with public address and QR, a one-time expiring P2P invite QR, NAT verdict (cone, symmetric, blocked), a link badge per session (LAN direct · P2P encrypted · tunnel encrypted) and the E2EE confirmation code.',
            '**End-to-end encryption** — a key per direction, a 4-byte prefix plus an 8-byte counter nonce and a 128-frame replay window. Replays, tampering and downgrade attempts are refused, and the session drops when the two confirmation codes do not match.',
            '**Tunnel** — the engine supervises a `cloudflared` Quick Tunnel as a child process: locate the binary, start it, parse the public address, wait for readiness, watch it every 30 seconds, restart with exponential backoff (up to five times) and clean it up on exit. When it is missing the state says `missing` honestly and shows where to get it.',
            '**P2P** — public STUN yields the public mapping that the QR invite carries; the deck punches UDP and rides its own trust layer (fragmentation, sequence numbers, cumulative ACKs, retransmission, HMAC-authenticated control packets) under the E2EE frames. Invites are single use and expire.',
            '**Remote saver mode** — a remote session drops the mini-view to 5 fps, 45% and 640 px automatically, and the deck shows a 🔒 link badge and the confirmation-code sheet.',
          ],
        },
        {
          title: 'Verification',
          items: [
            'Full .NET suite **315/315** (276 existing + 39 new): E2EE round trips, the replay window, tamper rejection, tunnel opacity (no secret in addresses or arguments), P2P session negotiation, LAN→P2P→tunnel switching and saver mode.',
            'C#↔JS E2EE interop 18/18 — the browser web deck encrypts and decrypts with the same keys and nonces as the C# engine.',
            'The Studio connect view and the web deck were rendered in real Chromium: 24 screens, zero JavaScript errors. 61 new i18n keys in four languages.',
            'The five v2.1.1 security fixes (path escape, `/api/studio` token and CSRF, profile.edit injection, import sanitising, smarthome token) stay in place with their regression tests.',
          ],
        },
        {
          title: 'Scope, stated plainly',
          items: [
            'The Windows engine and Studio, the Linux/macOS hosts and the Android app are built from this release. An Android P2P client is not part of this release: Android does remote control over **LAN direct and the tunnel (E2EE)**, while P2P runs on the PC (Windows) side.',
            'This development environment could not test a real Windows `cloudflared.exe`, a real Android device or traversal of a symmetric NAT. The tunnel manager was verified against a fake child process and P2P over loopback with a 15% loss simulation.',
            'Remote-path performance (RTT, frame rate) was not measured; it needs a real connection.',
            'The Windows installers and the APKs are unsigned, so SmartScreen may warn.',
          ],
        },
      ],
    },
    {
      version: '2.1.1',
      date: '2026-11-29',
      title: 'Five security fixes — reported by Verba et Acta',
      status: 'Released · 8 installers · OTA bundle 2.1.1 · full source ZIP · SHA256SUMS.txt · versionCode 13 · minimum native 2.1.1',
      summary:
        'A patch release that fixes all five issues from a private security audit by Verba et Acta. There are no new features: the eight installers and the OTA bundle carry the same v2.1.0 surfaces with the security fixes only. ① Unauthenticated arbitrary file read through the `/deck` and `/studio` static routes (root, UNC, encoded and symlink escapes) ② no authentication or CSRF protection on `/api/studio` (a cross-site request or DNS rebinding could run programs on the host) ③ `profile.edit` from a paired device could inject runnable programs ④ imported decks, backups and presets kept their runnable actions and automation switched on ⑤ `smarthome.ha` sent the stored Home Assistant token to any URL the profile named. Protocol v1 is unchanged and existing pairings, decks and settings work without migration. Android is versionCode 13 / versionName 2.1.1 and the OTA bundle requires minimum native 2.1.1.',
      groups: [
        {
          title: 'The five fixes',
          items: [
            '**High · arbitrary file read on /deck and /studio** — `PathGuard.ResolveUnderRoot` now accepts a relative path only (rooted, drive, UNC, `..` and any surviving `%` escape are refused), the normalised path must stay inside the served folder, and every component has its symbolic links resolved (`RealPath`) so a link pointing outside ends in a 404. The 404 never echoes the requested path.',
            '**High · /api/studio authentication (GHSA-fh2c-vcjp-wrmf)** — a 32-byte studio token is created per boot and never written to disk; the `/studio/` response carries it as a meta tag plus an `HttpOnly; SameSite=Strict` cookie, and every request must pass all four checks: loopback peer, `Host` naming this machine and port, the token (constant-time compare) and, when present, an `Origin`/`Referer` from this machine. A non-JSON body gets 415.',
            '**High · profile.edit from a paired device (GHSA-8275-4jj2-3g5q)** — only the host-execution actions the PC already approved are kept (matched by type plus a canonical argument fingerprint); anything new or altered among `script.run`, `app.launch`, `url.open`, `net.*`, `smarthome.ha` and the like arrives off with `requiresReview`. Rules the device sends that do not match become disabled, inline program steps in macros are removed, and the tablet shows the `review[]` reasons.',
            '**High · imported decks, backups and presets (GHSA-h4w9-3j3q-g597)** — `.traydeck` imports, deck backups, community presets and the share-code/market path all run the same sanitiser: every host-execution action arrives off with `requiresReview` and every automatic rule arrives `enabled=false` + `needsReview=true`. Nothing runs until a person reviews it in Studio.',
            '**Moderate · smarthome.ha token (GHSA-g4vg-5m3q-jh2x)** — the stored token is read only from the `ha.token` key, a request is allowed only when its URL matches the `ha.url` configured in Studio on scheme, host, port and path prefix, and the request always goes to the configured address. Redirects are not followed, so a 3xx cannot carry the Authorization header anywhere else.',
          ],
        },
        {
          title: 'Verification and packaging',
          items: [
            'Sixteen security regression tests (`DeckV211SecurityTests`) — twelve path-escape shapes plus a real-HTTPS symlink escape, token/Origin/Host/Referer/Content-Type enforcement, a program-injecting device edit with the approved action untouched, `.traydeck`/backup/preset imports arriving inert, and Home Assistant with a foreign server (zero requests) and an unfollowed 302.',
            'Full .NET suite 276/276 (260 existing + 16 security), i18n 2,639 keys × 4 languages, web bundle `--check` (89 files), and the Studio token checked in a real browser (zero tokenless calls, zero JS errors).',
            '**Not tested on real hardware here**: the Windows installers are unsigned, so SmartScreen will warn.',
            'Protocol v1 is unchanged; existing pairings, decks and settings keep working without migration.',
          ],
        },
      ],
    },
    {
      version: '2.1.0',
      date: '2026-11-29',
      title: 'Speech, motion, files, broadcasting — and a PC that builds itself',
      status: 'Released · 11 assets (8 installers · OTA bundle 2.1.0 · full source ZIP · SHA256SUMS.txt) · versionCode 12 · minimum native 2.1.0',
      summary:
        'v2.1.0 is the first release since v2.0.0 that also ships the eight installers (two Setup EXEs, four APKs, Linux and macOS hosts). Alongside the nine new surfaces — voice commands, gyro air mouse and laser, remote file explorer with PC lock, preset marketplace, standby dashboard, game cooldowns, OBS control centre, 2×1/2×2 merge editor and charger/battery triggers — it adds SelfBuildUpdater (the PC downloads its own source, rebuilds, swaps and restarts), automatic install of the missing .NET SDK, JDK 17 and Android SDK, an in-app APK updater on the phone, and the OTA download file-lock fix. The bundle is tray-deck-web-bundle-2.1.0.zip (89 files · 878,343 bytes · minimum native 2.1.0); Android is versionCode 12 / versionName 2.1.0.',
      groups: [
        {
          title: 'The nine new surfaces',
          items: [
            '**Voice commands** — push-to-talk or continuous listening; say "start recording", "mute" or "next slide" and the mapped button or macro runs. Phrases live in the profile and the microphone stays on the device.',
            '**Gyro air mouse and laser** — tilt the phone to move the PC pointer (sensitivity, dead-zone, re-centre) and drop a click-through red laser dot on the PC screen for slides.',
            '**Remote file explorer with PC lock** — browse the PC\'s home, documents, downloads and drives, open a file on the PC or save it to the phone (512 KB chunks, up to 512 MB), and lock the PC in one tap. `..` path escapes are refused.',
            '**Deck preset marketplace** — eight presets (gaming, streaming, video editing, coding, presentation, study, music, smart home) with search and preview, applied as merge or overwrite, and your own deck exported as a `TRD1.` share code or QR.',
            '**Standby dashboard · game cooldowns · OBS · merge editor · charger triggers** — flip or modern clock with pomodoro, skill cooldown rings (vibration and beep five seconds before ready), OBS 28+ WebSocket stream/record/scene/mute control, 1×1/2×1/1×2/2×2 merge-and-drag layout, and charger/battery/screen-state rules.',
          ],
        },
        {
          title: 'New in this build',
          items: [
            '**PC source self-build (SelfBuildUpdater)** — a source ZIP (or the `sourceArchiveUrl` from `/api/version`) is streamed into `downloads/`, unpacked with traversal, symlink and size checks, and `dotnet publish` rebuilds the engine, Studio and sensor helper. A `%TEMP%` script waits for the running process to exit, overwrites the install folder with `robocopy /E` (tools and documents kept) and reopens Studio.',
            '**Missing build tools install themselves** — only what is absent: .NET SDK 10 (or 9), EclipseAdoptium.Temurin.17.JDK, and for Android the command-line tools, platform-tools, platforms;android-35 and build-tools;35.0.0 with licences accepted. Every line streams into the Studio card; a UAC prompt appears once when elevation is needed.',
            '**Phone in-app APK updater** — an APK built by the PC or taken from the release is streamed to the device, its SHA-256 verified, and when “install unknown apps” is off the app opens that settings screen first. `MY_PACKAGE_REPLACED` reopens the app after the install (or posts a notification on Android 10+), and Android still asks once before installing.',
            '**OTA file-lock fix** — the downloaded `.part` file was renamed before its handle closed, so Windows refused with “being used by another process”. Writes are now separate and the move happens only after the handle closes, with six retries for antivirus and indexer locks. Regression test: `BundleDownloadLockTests`.',
            '**Studio and installer fixes** — the `.ghost` class no longer pulls the OTA “Restore” and update “Release page” buttons out of flow on top of other buttons, the progress caption squeezed into an 8px bar now has a two-row grid, WPF labels ellipsize, and NSIS drops the white-on-white colour overrides while `installer-lint.py` checks four languages.',
          ],
        },
        {
          title: 'What runs where (stated honestly)',
          items: [
            'The five surfaces that talk to the PC (voice execution, air pointer and laser, file explorer with PC lock, preset import/export, OBS) use the v2.1 native `live` bridge. On an app or engine at v2.0.0 they open and say "this feature needs app v2.1 or newer".',
            'The surfaces that run on the device — the standby clock and pomodoro, local cooldown timers, the merge editor, charger/battery rules and on-device voice matching — work on a v2.0.0 app today.',
            '`build-web-bundle.py --check` matches the v2.1.0 source (89 files) and `bundle.json` reports version 2.1.0 with minNativeVersion 2.1.0. The GitHub asset digest equals the local SHA-256, and the file was downloaded again from the public URL and re-checked with `sha256sum`.',
            '**No verification on real hardware (Windows PC, tablet)** — speech recognition quality, gyro sensitivity, the laser overlay, a live OBS connection and file saving still need a real device.',
          ],
        },
      ],
      artifacts: [
        { name: 'tray-deck-web-bundle-2.1.0.zip', sha: '7177dd567f7174718a84600e735609fcdbb58de89eda2b98ce7e0d2f3ced3c7c' },
        { name: 'SHA256SUMS.txt', sha: 'fa2c0763897b3ee20e4b650f691f134d0ed5d7e6b545b1d6a695a8534793d788' },
      ],
    },
    {
      version: '2.0.0',
      date: '2026-11-29',
      title: 'The PC in your hand — nine live-PC surfaces and an OTA check before pairing',
      status: 'Published · 11 assets (8 installers, OTA bundle 2.0.0, full source ZIP, SHA256SUMS.txt) · versionCode 11',
      summary:
        'This release turns the deck into a remote for the whole PC: automatic switching to the app in front, clipboard and images both ways, a live per-app volume mixer, a trackpad with a wireless keyboard, a PC screen mini-view, one-tap goodnight, Wake-on-LAN, a gaming dashboard and a plugin SDK — plus an OTA card on the pairing screen that fetches a newer deck UI before you ever connect to a PC. The twelve v1.7.0 web-bundle features (Adaptive FX, auto profiles, the typing-aware macro recorder, audio deck, remote deck, presentation remote and more) ship in the same screens. versionCode is 11 and the OTA bundle is tray-deck-web-bundle-2.0.0.zip (82 files, minimum native 2.0.0).',
      groups: [
        {
          title: 'New screens (the engine runs them on the PC)',
          items: [
            '**Automatic switching to the app in front** — the engine reads the active window every 400 ms and pushes `foreground.state`; the deck slides to the page that matches your keyword rules. A pinned page stays put.',
            '**Clipboard and images both ways** — text up to 64 KB and images up to 4 MB in either direction, with received text also placed on the device clipboard. If another app holds the clipboard the deck retries up to six times and then reports why.',
            '**Per-app volume mixer · trackpad and wireless keyboard · screen mini-view** — real volumes re-read from Windows, one-finger move with two-finger scroll, right-click and drag, and a 1–15 fps screen preview that sends no pixels while the PC is locked.',
            '**One-tap goodnight · Wake-on-LAN · gaming dashboard · plugin SDK** — mute, monitors off, lock and a scheduled shutdown in one tap; magic-packet wake with confirmation only through an authenticated reconnect; six gauges with a frame-time graph; buttons from a single `plugins/<id>/plugin.json` folder.',
          ],
        },
        {
          title: 'OTA check before you pair',
          items: [
            'The pairing screen now shows the app and screen versions, a check button, the version and size of the bundle on offer, apply-now with progress, and links to the website and release notes — so a fresh install can fetch the newest screens with no PC.',
            'A bundle is applied only when its SHA-256 matches, and the app rolls back to the previous screen if the new one does not render within three seconds. An app older than `minNativeVersion 2.0.0` is offered a new installer instead.',
          ],
        },
        {
          title: 'Build and verification (stated honestly)',
          items: [
            'GitHub Actions `release-build` #18 (run 46208202270) built both Windows NSIS installers, Linux, macOS, four Android APKs and the OTA bundle from the single commit `9e9b849`; the i18n gate, C# tests, 24 headless-Chromium screens, Android lint/tests and the bundle `--check` all passed.',
            'Locally the source also compiled with Roslyn, **all 173 C# tests passed**, and Playwright ran the 18 desktop + 6 mobile v2.0.0 screens plus the 16 v1.6.0 regression screens with zero JS errors.',
            '**Nothing was tested on real hardware** (Windows PC or tablet): clipboard, capture, SendInput and Core Audio still need a real machine. The APKs are **test-signed with the debug key** because no release keystore secret is configured, and the Windows installers are unsigned, so SmartScreen may warn.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: 'e4dce0032331679d43f6147834309e6914b7179b119422e8991bc2ec82e80aa7' },
        { name: 'TRAY_Control_Deck_Setup_EN.exe', sha: '37365d50c747906fb8450bfda68e54a75a00593f7330be0018752d4afea16468' },
        { name: 'TRAY_Control_Deck_Linux_x64.tar.gz', sha: '4d0eef19208a455f072273d7b39611b0163a259b25fb1afed580b80a6141d3de' },
        { name: 'TRAY_Control_Deck_macOS_arm64.tar.gz', sha: 'd15ef4b2386f0c9c61e98bb89796a10563cdec620448f22e5394c35bea0e41f3' },
        { name: 'TRAY_Control_Deck_Tablet.apk', sha: '00d5019fa51c732af5dd9553dc3d6ae193d03e5684e93d94bf30cc9572246b0a' },
        { name: 'TRAY_Control_Deck_Tablet_EN.apk', sha: 'a8350a7c7a954eb68ed2ade34e2bc6b6648679d0ec9ccddf0b5808ed34da6414' },
        { name: 'TRAY_Control_Deck_Phone.apk', sha: 'b74c3c93738bb1f7d9431800ad437c19def1a07cd94639cc893f29d57e6a57e5' },
        { name: 'TRAY_Control_Deck_Phone_EN.apk', sha: 'db9d93ee06636947225fb104a11f6edbad78c7842f71f70240cf691fe2cad1d5' },
        { name: 'tray-deck-web-bundle-2.0.0.zip', sha: '417218caf12534e23c874e3e63eab7fb25a387fd9c1abf53e29e8d666e0c73b0' },
        { name: 'TRAY_Control_Deck_Source_v2.0.0.zip', sha: 'b01b8c9a46a0f45d30c1013c1577aaf7bf235606f72a4c5b56f833e262881e6d' },
      ],
    },
    {
      version: '1.6.1',
      date: '2026-11-28',
      title: 'First-run language picker fixed · WebView allows its own reload (patch)',
      status: 'Published · 11 assets (eight installers, OTA bundle, full source ZIP, SHA256SUMS.txt)',
      summary:
        'Fixes a v1.6.0 bug where the tablet and phone apps stayed on a blank screen after you picked a language on first run. The choice is saved first and the app starts right away, and the Android WebView now allows a navigation or reload of its own origin (appassets.androidplatform.net) while still blocking outside URLs. versionCode is 8 and the OTA bundle is tray-deck-web-bundle-1.6.1.zip (minimum native 1.6.1).',
      groups: [
        {
          title: 'Fixed',
          items: [
            '**First-run language picker** — picking a language saves it to `localStorage` and the engine (`setPref`), closes the modal and starts the app in place (`bootAfterLanguage()`). It no longer depends on a WebView reload, whether you pick the same language or a different one.',
            '**Android WebView internal navigation** — `shouldOverrideUrlLoading` in `WebDeck.kt` now allows navigation and reloads of the same ORIGIN (`https://appassets.androidplatform.net`) and still blocks outside URLs. That block was why the screen stayed empty after a language switch.',
            '**Android versionCode 8 · versionName 1.6.1** — installs over v1.6.0 (code 7) in place; same package and signing key.',
          ],
        },
        {
          title: 'Build and verification',
          items: [
            'Every binary was built from one commit (`1d1e017`) by GitHub Actions `release-build` #16 — Windows (two NSIS builds), Linux, macOS, Android (tablet and phone, Korean and English) and the OTA bundle.',
            'Gates passed in the same run: the four-language catalog (`i18n`), the C# unit tests, the headless Chromium UI check, Android lint and unit tests, and the OTA bundle `--check`.',
            'The eight installers, the OTA bundle and `SHA256SUMS.txt` were downloaded again and matched the checksums the workflow produced.',
            'The OTA bundle `tray-deck-web-bundle-1.6.1.zip` (78 files) has `minNativeVersion 1.6.1` — v1.6.0 native builds are not offered the bundle, only the installer replacement.',
            'The APKs are test-signed with a debug key because there is no release keystore secret, and installing on a real S23 Ultra or tablet has not been done yet.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: '9db13d15c4dda0ef61c8c672795b5829ab22c650d369e8eb467357f99dcd5821' },
        { name: 'TRAY_Control_Deck_Setup_EN.exe', sha: '0c0d722e9178582311f12f7f8855ed0e5e0ceefc17e5332662d74d71ee8dc651' },
        { name: 'TRAY_Control_Deck_Linux_x64.tar.gz', sha: '4a5989fca2d5f022c6360a03d173a0ae630de609803801377b0feb32ffce4ee9' },
        { name: 'TRAY_Control_Deck_macOS_arm64.tar.gz', sha: '137acada8a5ea9dd7996ca10d1b7558bf86af4f557fc95299bc3f8b1b3b811b8' },
        { name: 'TRAY_Control_Deck_Tablet.apk', sha: '2e9cf9ce856fa69c78658dc054ed8fcca5c092bbd37ecfee70cab3f642eead22' },
        { name: 'TRAY_Control_Deck_Tablet_EN.apk', sha: '93db7ff8f33a62634900c3dae799ec1323ae2fb6c3a407232f45edca5afa613a' },
        { name: 'TRAY_Control_Deck_Phone.apk', sha: '9a20318ed2e9037d2d8f5ee63d2a33138f4a740faa0a5affd0015318220fc26b' },
        { name: 'TRAY_Control_Deck_Phone_EN.apk', sha: 'daa8e72d17abb939ba698665ec1c1487dbf21a74ed8732a3475dcffacb3cd2ac' },
        { name: 'tray-deck-web-bundle-1.6.1.zip', sha: '04b8957772a39697b52941a1b9ab67c45f9740edf310b4de7a7f51824e98e75a', note: 'OTA web bundle (78 files)' },
        { name: 'TRAY_Control_Deck_Source_v1.6.1.zip', sha: 'f2d7b66686cd6d0e71ea88f4912dc0f2e5e5382c7c8320464eac703a3a2c1db9', note: 'Full open-source tree (MIT)' },
        { name: 'SHA256SUMS.txt', sha: 'f8f27fa64e19ca586279db47a1a0eb77b6c17b353a118a455ea045ea1839e720' },
      ],
    },
    {
      version: '1.6.0',
      date: '2026-11-28',
      title: 'OTA web-bundle hot update · ten new features',
      status: 'Published · 11 assets (eight installers, OTA bundle, full source ZIP, SHA256SUMS.txt)',
      summary:
        'Adds an OTA bundle that renews the UI, themes, language packs, presets and action catalog without reinstalling the app, plus ten features you use right on the device. Windows (two NSIS builds), Linux, macOS and Android (tablet and phone, Korean and English), the OTA bundle, the full source ZIP and the checksums — 11 assets — are on GitHub Release v1.6.0.',
      groups: [
        {
          title: 'OTA full-source hot update',
          items: [
            'The APK and installer now carry only the native engine (sockets/TLS, haptics, biometrics/PIN, file I/O, the WebView container); the UI, themes, language packs, presets and action catalog arrive as a bundle ZIP (`tray-deck-web-bundle-1.6.0.zip`, 78 files).',
            'Verify SHA-256 → unpack into `bundles/{version}/` → swap the pointer atomically → reload the WebView. If the new UI does not report itself within three seconds it rolls back automatically; when `minNativeVersion` is higher it only offers a new installer (never a forced swap).',
            'The `ota` block of `GET /api/version` returns the real `bundleUrl`, `size`, `sha256` and `status: available`.',
          ],
        },
        {
          title: 'Ten things you use on the device',
          items: [
            '**S23 Ultra 60fps tuning** — auto, best quality or low load. Low load only trims `backdrop-filter: blur()` and particles; animation stays on the GPU compositing path.',
            '**Edit buttons and macros in the app** — add, move and delete tiles and edit label, icon, accent and action without PC Studio. The PC engine validates the change and commits it as a revision.',
            '**Sound-reactive themes and per-button custom haptics** — microphone level and beat drive the theme, and every button can pick a vibration pattern (none, light, short, double, strong, click, success, warning) and strength.',
            '**Deck backup and restore** — export as `.json` or `.traydeck` (ZIP with checksums) and restore in one click; a checksum mismatch is refused.',
            '**Gesture and long-press multi-actions** — a different action for tap, long press, double tap and each swipe direction.',
            '**Touch sliders and dials** — PC master/per-app volume, brightness and OBS faders with inertia, snapping and ticks.',
            '**Live PC gauge tiles** — CPU, GPU, RAM, network and FPS sparklines; a sensor with no value says `UNSUPPORTED`, not `0`.',
            '**Biometric/PIN lock on risky buttons** — the PIN is stored only as a PBKDF2-SHA256 hash, five failures lock for 60 seconds, and the engine requires `confirmed=true` to run a locked tile.',
            '**Community deck preset store** — one-click import of game, streaming and coding decks from `/api/presets` or the built-in catalog. Imported presets are sanitised by the PC (no `script.run`, high-risk actions confirmed, new IDs).',
          ],
        },
        {
          title: 'Build and verification',
          items: [
            'Every binary was built from one commit (`7b7cdcd`) by GitHub Actions `release-build` #15 — Windows (two NSIS builds), Linux, macOS, Android (tablet and phone, Korean and English) and the OTA bundle.',
            'The same run passed the gates: four-language catalogs (i18n), C# unit tests 150/150, headless Chromium UI checks, Android lint and unit tests, and the OTA bundle `--check`.',
            'All eight installers and the OTA bundle were re-verified against the workflow’s `SHA256SUMS.txt` after download.',
            'The APKs are test-signed with a debug key because the release keystore secret is absent; installing on an S23 Ultra or a real tablet has not been checked yet.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: 'b4395c50f9fc0691fe2afb6f5c979ad26bbec74860390c6bd5ac6b2cb81c6b87' },
        { name: 'TRAY_Control_Deck_Setup_EN.exe', sha: 'f3552e9228737bde6b82ea5310ed4cb061d552e1660a45dcaf284e317bff48c5' },
        { name: 'TRAY_Control_Deck_Linux_x64.tar.gz', sha: '932ca273e0eef0005769a8826af8b54fc42d6315db3bd5e874453665ea3e784f' },
        { name: 'TRAY_Control_Deck_macOS_arm64.tar.gz', sha: 'd48d05d26f61bbc0e21d9b7832acec55597fa239ed544cc240e5118d180d7772' },
        { name: 'TRAY_Control_Deck_Tablet.apk', sha: '545299708e69b388b850f5f80341f84d58ebec60896a88b62af27d3821ede8ce' },
        { name: 'TRAY_Control_Deck_Tablet_EN.apk', sha: 'f80af35156f883686c845f7447a1e2c97393749739c700a60bc77b473cb1660d' },
        { name: 'TRAY_Control_Deck_Phone.apk', sha: '8ed2a10504877c1b44b1bd0d0850a74363d939630835ea7c1f5d686e403d312f' },
        { name: 'TRAY_Control_Deck_Phone_EN.apk', sha: 'c44e30b0392307651ec38e3a5d7b6e93fc681de7d6aa5e560493539003cdf72c' },
        { name: 'tray-deck-web-bundle-1.6.0.zip', sha: '81d897191df7096c2c2a22efccf33e7cfc7b058b32f1f428853c2d1bec753968', note: 'OTA web bundle (78 files)' },
        { name: 'TRAY_Control_Deck_Source_v1.6.0.zip', sha: 'bcfa35e535248c7b6bd99667d3f5814d14493295f7227c6c3f973431aa06f5e9', note: 'Full open-source tree (MIT)' },
        { name: 'SHA256SUMS.txt', sha: '1aab4efc50efe3a7b3d43698c14243754474ec5e997360079aea48c5db4fd5cf' },
      ],
    },
    {
      version: '1.5.0',
      date: '2026-11-28',
      title: 'In-app auto-update · 100% four languages · OBS, Discord and media · sound-reactive themes and haptics',
      status: 'Released · eight installers, SHA256SUMS.txt and the full source ZIP',
      summary:
        'Studio and the tablet and phone apps check for a new version themselves and point to the right file with its SHA-256, while the last Korean-only screens are finished in all four languages. OBS, Discord and Windows media become live tiles, themes move with the sound of the PC, and taps get haptic feedback. All eight installers — Windows, tablet and phone in two editions plus Linux and macOS hosts — are on GitHub Release v1.5.0, and iPhone/iPad use the web deck PWA.',
      groups: [
        {
          title: 'In-app auto-update',
          items: [
            'Studio and the tablet and phone apps ask `https://tray-control-deck.pages.dev/api/version` and show a banner or modal when a newer version exists.',
            'The answer names the right file per build — Korean or English, Windows, tablet or phone — with its SHA-256, so the app can verify the download before showing install guidance.',
            'Offline, or when the API does not answer, nothing is shown: a failed check never blocks the app.',
            'When a file does not exist yet the API answers `status: pending` and points at the releases page — no direct link or guessed hash is ever made up.',
          ],
        },
        {
          title: '100% four languages (ko · en · ja · zh-CN)',
          items: [
            'Every Korean-only area listed in `docs/KNOWN_LIMITATIONS.md` is translated: tray menu and balloon notifications, profile validation errors, weather descriptions, theme pack errors, sensor helper messages, the classic WPF fallback screens and Android connection diagnostics.',
            'Japanese now distinguishes 接続中 (connecting) from 接続済み (connected).',
            'New strings are registered in the `i18n/{ko,en,ja,zh-CN}.json` catalogues and the six checks in `scripts/i18n-build.py` and `i18n-check.py` stay green.',
          ],
        },
        {
          title: 'OBS, Discord and media',
          items: [
            'OBS WebSocket v5: read and control the current scene, start/stop streaming and recording, and mute sources from a tile.',
            'Discord: read the mute and deafen state and change it from a tile.',
            'Windows media (SMTC): play/pause plus track and artist information bound to tiles and macros.',
            'The new states and actions are selectable in the Studio editor and the macro flow editor.',
          ],
        },
        {
          title: 'Sound-reactive themes and haptics',
          items: [
            'The Windows engine samples audio level and peak through WASAPI loopback at low latency and streams it over WebSocket, with throttling and an off switch.',
            'The glow and pulse in `themes/runtime/themefx.js` follow the beat and volume, with intensity control in the theme studio preview.',
            'Android gives taps, long presses and finished macros haptic feedback (`HapticFeedbackConstants` / `VibrationEffect`), switchable in settings.',
          ],
        },
        {
          title: 'Build and release',
          items: [
            'GitHub Actions builds the Windows (.NET 10 + NSIS), Android (JDK 17 + SDK 36), Linux (x64) and macOS (arm64) packages and produces **eight installers** with `SHA256SUMS.txt`.',
            'Without signing secrets the CI build falls back to a test signature and says so in the result — it never claims a signed release it did not make.',
            'All eight files are attached to GitHub Release `v1.5.0` and `SHA256SUMS.txt` was regenerated for the eight-file set. The download page and `/api/version` report those same real sizes and SHA-256 values.',
          ],
        },
      ],
      artifacts: [
        { name: 'TRAY_Control_Deck_Setup.exe', sha: '659ffc41c70e6b24d47b82fca805d67451d1aa0171242ccc26e8f5c21c3c57c4' },
        { name: 'TRAY_Control_Deck_Setup_EN.exe', sha: '0da6eed21a68077c73a3c5f1de2d42e8ed3a96a20ee0f8dce6b28b30031f81c7' },
        { name: 'TRAY_Control_Deck_Tablet.apk', sha: '5e269b76ef9ba8bd4b6a580e1d9b0f526269ca14ebb28223b92280e8900f1755' },
        { name: 'TRAY_Control_Deck_Tablet_EN.apk', sha: '88ee696b797973ba1e73279a4583f427c5edbbcba25a357509adf4dd8e0e3cad' },
        { name: 'TRAY_Control_Deck_Phone.apk', sha: '2299847534c9e405f63e7545bba6f559cb928a6d69357b659308d94194e1a11d' },
        { name: 'TRAY_Control_Deck_Phone_EN.apk', sha: 'a6cae80b531684fd5131134f0f6c084e42039581632e8fa303f06eb6c6c3a5e5' },
        { name: 'TRAY_Control_Deck_Linux_x64.tar.gz', sha: 'b924ad82832c543ee8bd60dae036a6e3d1d1760e7eb3a68b2f3d4bf067eabc48' },
        { name: 'TRAY_Control_Deck_macOS_arm64.tar.gz', sha: '3dee9d4030ed4525800b9081db485b034777a7e7d409696985ee1896e40a3c5d' },
        { name: 'SHA256SUMS.txt', sha: '4397c32748fbf8f7b4363dd9db54dee88157928d64b64aea6bc598707002bf61' },
        { name: 'TRAY_Control_Deck_Source_v1.5.0.zip', sha: '77dc916aadeee6912353b152add60f3740eec8a9cca603b43575c3ad7381097c', note: 'open-source tree (MIT)' },
      ],
    },
    {
      version: '1.4.0',
      date: '2026-11-28',
      title: 'Four languages (ko, en, ja, zh-CN) with a first-run language picker',
      status: 'Source complete · installers not shipped',
      summary:
        'The whole program can now run in Korean, English, Japanese and Chinese, with the language chosen in the installer and on first run. The 1,395-key catalogues are aligned across four languages and the rendering checks pass, but this environment has no build toolchain or signing key, so the six installers were not produced — they ship with the v1.5.0 release.',
      groups: [
        {
          title: 'Languages',
          items: [
            'Four UI languages: Korean (ko), English (en), Japanese (ja) and Chinese (zh-CN). The files live in `i18n/{ko,en,ja,zh-CN}.json`.',
            'Language order: the language the user picked → the OS language (Windows UI language / Android system locale) → English.',
            'The language is chosen in the NSIS installer and on first run, and can be changed any time in Studio settings and the tablet and phone settings.',
            'The Korean and English builds are the same app — same package ID, signing key and versionCode — so either installs over the other; only the default language differs.',
            'Dates, times and numbers follow the chosen language (`ko-KR` hard-coding removed), and buttons and chips were widened so longer English labels do not overflow.',
          ],
        },
        {
          title: 'What was verified',
          items: [
            '1,395 keys × 4 languages: keys, placeholders and plurals match, zero untranslated strings — `i18n-check.py` PASS.',
            'The 13 Studio HTML screens and four tablet and phone screens were rendered in headless Chromium in en/ja/zh-CN: zero Korean characters in the DOM, zero JS errors. Screenshots in `evidence/i18n-preview/`.',
            'Zero Korean UI literals left in source (UI and app JS; C#, Kotlin and NSIS scanned with comments excluded).',
          ],
        },
        {
          title: 'Not finished · next',
          items: [
            'The container has no .NET SDK, JDK, Android SDK or makensis, so the six real builds and the .NET/Android test suites were not run.',
            'The classic WPF fallback screens and some engine strings (tray, validation, weather, theme packs, sensor helper) are still Korean in this version — finished in v1.5.0.',
          ],
        },
      ],
    },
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

export function getChangelog(lang: Lang): ChangelogContent {
  if (lang === 'ja') return ja;
  if (lang === 'zh-cn') return zh;
  return lang === 'ko' ? ko : en;
}
