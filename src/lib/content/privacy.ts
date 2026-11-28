import type { DocPage } from './types';
import { REPO_URL, SITE_UPDATED } from '../site';
import type { Lang } from '../i18n';
import { ja } from './privacy.ja';
import { zh } from './privacy.zh';

const ko: DocPage = {
  title: '개인정보',
  lead: 'TRAY Control Deck는 계정을 만들지 않고, 제어 데이터를 클라우드로 보내지 않습니다. 이 페이지는 앱과 홈페이지가 실제로 다루는 정보를 정확히 적습니다.',
  updated: SITE_UPDATED,
  sections: [
    {
      id: 'summary',
      title: '요약',
      summary: '계정 없음 · 외부 전송 없음 · 추적 없음',
      blocks: [
        {
          k: 'ul',
          items: [
            '**계정을 만들지 않습니다.** 이메일·비밀번호·전화번호를 요구하지 않습니다.',
            '**제어 데이터를 외부로 보내지 않습니다.** PC와 태블릿이 같은 LAN에서 TLS로 직접 통신합니다.',
            '**광고·분석 스크립트가 없습니다.** 홈페이지는 언어 선택을 기억하는 자사 쿠키 하나(`tray_lang`)만 쓰며, 추적에는 쓰지 않습니다.',
            '**위치·연락처·마이크·저장소 전체에 접근하지 않습니다.** 카메라는 QR 스캔을 누를 때만 요청합니다.',
            '**소스를 공개합니다.** 어떤 코드가 어떤 데이터를 다루는지 직접 확인할 수 있습니다(MIT).',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '이 문서의 범위',
          text: 'TRAY Control Deck 앱과 이 홈페이지에 적용됩니다. GitHub 등 외부 링크를 누르면 그 서비스의 개인정보 처리방침이 적용됩니다.',
        },
      ],
    },
    {
      id: 'app-data',
      title: '앱이 다루는 데이터',
      summary: 'PC와 태블릿 안에만 저장됩니다',
      blocks: [
        { k: 'h3', text: 'PC (Windows)' },
        {
          k: 'ul',
          items: [
            '프로필(페이지·타일·테마·매크로·자동화), 자산(이미지·영상), 센서 기록, 로그, 백업을 `%LOCALAPPDATA%\\TRAY\\ControlDeck\\`에 저장합니다.',
            'TLS 개인 키와 기기 인증 해시는 **Windows DPAPI**(CurrentUser + entropy)로 보호합니다.',
            '로그에는 비밀번호·토큰·인증 해시를 남기지 않도록 마스킹하며, 자동 테스트(`LogsHaveNoSecrets`)로 확인합니다.',
            '백업 파일에는 인증 해시와 OBS 비밀번호를 포함하지 않습니다.',
          ],
        },
        { k: 'h3', text: '태블릿 (Android)' },
        {
          k: 'ul',
          items: [
            'PC에서 받은 프로필 캐시와 자산(해시 검증)을 앱 저장소에 보관합니다.',
            '기기 토큰은 **Android Keystore**의 AES-GCM 키로 암호화합니다.',
            '`allowBackup=false`이며, 시스템 백업·기기 이전 대상에 앱 데이터를 포함하지 않도록 설정되어 있습니다.',
            '영상은 로컬 파일로 저장되어 오프라인에서 재생됩니다.',
          ],
        },
        { k: 'h3', text: '두 기기 사이에서 오가는 것' },
        {
          k: 'p',
          text: '타일 ID와 제스처, 프로필 revision과 자산(해시), 센서 값, 기기 이름·모델, 연결 상태, 페어링 정보입니다. 전부 **같은 LAN의 TLS 연결**로만 오가며, 외부 서버·클라우드로 복사되지 않습니다.',
        },
        {
          k: 'note',
          tone: 'warn',
          title: '같은 네트워크의 다른 기기',
          text: 'LAN에는 신뢰할 수 없는 기기가 있을 수 있습니다. 인증서 지문 고정과 기기 토큰으로 보호하지만, 공용 Wi‑Fi에서는 사용하지 마세요. 위협 모델은 보안 정책에 정리되어 있습니다.',
        },
      ],
    },
    {
      id: 'permissions',
      title: '권한',
      summary: '요청하는 것과 이유',
      blocks: [
        {
          k: 'table',
          head: ['권한', '사용 시점', '이유'],
          rows: [
            ['Android · INTERNET / ACCESS_NETWORK_STATE', '항상', '같은 LAN의 PC에 연결하기 위해. 외부 서버 통신 없음'],
            ['Android · ACCESS_WIFI_STATE', '항상', '현재 Wi‑Fi 네트워크 확인'],
            ['Android · CHANGE_WIFI_MULTICAST_STATE', '기기 탐색 중에만', 'mDNS 응답 수신(Android 10–12 계열)'],
            ['Android · CAMERA', '“QR 스캔”을 누를 때만', '페어링 QR 읽기. 사진·영상 촬영 없음'],
            ['Android · VIBRATE', '타일 피드백', '촉각 피드백'],
            ['Windows · 방화벽 규칙', '설치 시 선택', '사설 네트워크·로컬 서브넷에서 43728 포트 허용'],
            ['Windows · 관리자(선택)', '센서 도우미 사용 시', 'LibreHardwareMonitor 읽기 전용 스냅샷. 명령 수신 없음'],
          ],
        },
        {
          k: 'p',
          text: '위치·연락처·문자·마이크·사진 라이브러리·전체 저장소 권한은 요청하지 않습니다.',
        },
      ],
    },
    {
      id: 'website',
      title: '홈페이지',
      summary: '정적 사이트, 쿠키 없음',
      blocks: [
        {
          k: 'ul',
          items: [
            '이 홈페이지는 Cloudflare Pages의 **정적 파일**로 제공됩니다. 회원가입·입력 폼·댓글이 없습니다.',
            '사이트가 쓰는 쿠키는 **표시 언어를 기억하는 `tray_lang` 하나**입니다(Path=/, 365일, SameSite=Lax). 추적·광고·분석에는 쓰지 않습니다.',
            '첫 방문에는 Cloudflare가 알려 주는 접속 국가(IP 기반)를 보고 한국어·일본어·중국어 간체·영어 중 하나로 자동 안내합니다. 국가를 알 수 없거나 그 밖의 국가는 영어입니다. 언어 스위처로 직접 고르면 그 선택이 우선하며 이후 자동 안내를 덮어씁니다.',
            '테마 선택은 브라우저 `localStorage`(`tcd-theme`)에만 저장되며 서버로 전송되지 않습니다.',
            '분석 스크립트·광고·추적 픽셀·외부 CDN을 넣지 않았습니다. 폰트는 사이트에서 직접 제공합니다.',
            'Cloudflare는 사이트를 전송·보호하기 위해 표준 요청 정보(IP 주소, 사용자 에이전트, 요청 URL, 시각, 국가 코드)를 처리할 수 있습니다. 이는 호스팅 사업자의 처리이며, 이 사이트가 별도로 저장하거나 분석하지 않습니다.',
            'GitHub 링크를 누르면 GitHub의 정책이 적용됩니다.',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '검증',
          text: '사이트는 외부 도메인 요청 0건, 콘솔 오류 0건, 광고·추적 스크립트 없음을 배포 전 검사합니다. CSP는 `script-src \'self\'`로 인라인·외부 스크립트를 차단합니다.',
        },
      ],
    },
    {
      id: 'sharing',
      title: '제3자 제공',
      blocks: [
        {
          k: 'p',
          text: '앱은 개인정보를 판매·대여·광고 목적으로 제공하지 않습니다. 계정이 없으므로 프로필을 서버에 보관하지 않으며, PC와 태블릿 사이의 통신은 제3자를 거치지 않습니다.',
        },
        {
          k: 'ul',
          items: [
            'PICKLE·클라우드 동기화·원격 접속 서비스와 연동하지 않습니다.',
            '사용자가 GitHub에 이슈·스크린샷을 올릴 때만 해당 내용이 GitHub에 게시됩니다. 올리기 전에 토큰·개인정보를 가려 주세요.',
            '법령에 따라 요구되는 경우를 제외하고, 보유한 데이터를 외부에 제공하지 않습니다(보유하는 서버 데이터가 없습니다).',
          ],
        },
      ],
    },
    {
      id: 'retention',
      title: '보관과 삭제',
      blocks: [
        {
          k: 'ul',
          items: [
            '앱 데이터는 사용자의 기기에만 있으며, 앱을 제거할 때까지 유지됩니다.',
            '제거 프로그램은 사용자 데이터를 **기본적으로 보존**합니다. *사용자 데이터 삭제*를 선택한 경우에만 지웁니다.',
            '자동 백업은 최근 7일 + 4주를 보관하며, Studio의 데이터 · 백업에서 직접 삭제할 수 있습니다.',
            '태블릿을 잃어버리면 PC Studio → 연결 · 기기 → **연결 해제(인증 철회)** 로 즉시 접근을 끊습니다.',
            '홈페이지의 쿠키(`tray_lang`)와 `localStorage` 값은 브라우저 설정에서 지울 수 있습니다. 서버에 저장된 계정 데이터는 없습니다.',
          ],
        },
      ],
    },
    {
      id: 'rights',
      title: '사용자의 선택',
      blocks: [
        {
          k: 'ul',
          items: [
            '**확인**: 소스가 MIT로 공개되어 있어 어떤 데이터가 어떻게 처리되는지 직접 읽을 수 있습니다.',
            '**철회**: 연결된 기기를 언제든 해제할 수 있습니다.',
            '**삭제**: 앱 데이터·백업·로그를 직접 삭제하거나 제거 시 데이터 삭제를 선택할 수 있습니다.',
            '**거부**: 카메라 권한을 주지 않고 수동 페어링(주소·지문·단기 코드)을 사용할 수 있습니다. 사이트 쿠키를 지우면 자동 언어 안내도 브라우저 설정으로 돌아갑니다.',
            '**이동**: `.traydeck`로 프로필을 내보내 다른 PC로 옮길 수 있습니다.',
          ],
        },
      ],
    },
    {
      id: 'changes',
      title: '변경과 문의',
      blocks: [
        {
          k: 'p',
          text: '이 문서가 바뀌면 이 페이지의 갱신 날짜와 변경 기록에 반영합니다. 중요한 변경은 릴리스 노트에도 적습니다.',
        },
        {
          k: 'links',
          items: [
            { label: '변경 기록', href: '/changelog', note: '버전별 변경' },
            { label: '보안 정책', href: '/open-source#security', note: '위협 모델·제보' },
            { label: '소스 저장소', href: REPO_URL, note: 'GitHub' },
            { label: '이슈로 문의', href: `${REPO_URL}/issues`, note: 'GitHub Issues' },
          ],
        },
      ],
    },
  ],
};

const en: DocPage = {
  title: 'Privacy',
  lead: 'TRAY Control Deck creates no account and sends no control data to a cloud. This page states exactly what the app and this website handle.',
  updated: SITE_UPDATED,
  sections: [
    {
      id: 'summary',
      title: 'Summary',
      summary: 'No account · no external transfer · no tracking',
      blocks: [
        {
          k: 'ul',
          items: [
            '**No account.** We do not ask for an email, password or phone number.',
            '**No control data leaves your network.** PC and tablet talk directly over TLS on the same LAN.',
            '**No tracking cookies, ads or analytics scripts.** This website sets no cookies.',
            '**No access to location, contacts, microphone or all files.** The camera is requested only when you tap QR scan.',
            '**Open source.** You can check exactly which code handles which data (MIT).',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: 'Scope',
          text: 'This applies to the TRAY Control Deck app and this website. Following an external link such as GitHub means that service’s privacy policy applies.',
        },
      ],
    },
    {
      id: 'app-data',
      title: 'Data the app handles',
      summary: 'Stored only on your two devices',
      blocks: [
        { k: 'h3', text: 'PC (Windows)' },
        {
          k: 'ul',
          items: [
            'Profiles (pages, tiles, themes, macros, automation), assets (images/video), sensor history, logs and backups are stored in `%LOCALAPPDATA%\\TRAY\\ControlDeck\\`.',
            'The TLS private key and device authentication hashes are protected with **Windows DPAPI** (CurrentUser + entropy).',
            'Logs are masked so passwords, tokens and authentication hashes are not written; an automated test (`LogsHaveNoSecrets`) checks this.',
            'Backups exclude authentication hashes and OBS passwords.',
          ],
        },
        { k: 'h3', text: 'Tablet (Android)' },
        {
          k: 'ul',
          items: [
            'The profile cache and assets received from the PC (hash-verified) are stored in the app’s storage.',
            'The device token is encrypted with an AES-GCM key from the **Android Keystore**.',
            '`allowBackup=false`, and the data extraction rules exclude app data from system backup and device transfer.',
            'Video is stored as local files so it can play offline.',
          ],
        },
        { k: 'h3', text: 'What travels between the devices' },
        {
          k: 'p',
          text: 'Tile IDs and gestures, profile revisions and assets (hashes), sensor values, device name and model, connection state and pairing data. All of it travels over **TLS on the same LAN** and is not copied to an external server or cloud.',
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'Other devices on the same network',
          text: 'A LAN can contain untrusted devices. Certificate pinning and device tokens protect the connection, but do not use it on public Wi‑Fi. The threat model is in the security policy.',
        },
      ],
    },
    {
      id: 'permissions',
      title: 'Permissions',
      summary: 'What is requested, and why',
      blocks: [
        {
          k: 'table',
          head: ['Permission', 'When', 'Why'],
          rows: [
            ['Android · INTERNET / ACCESS_NETWORK_STATE', 'Always', 'Connect to the PC on the same LAN. No external server traffic'],
            ['Android · ACCESS_WIFI_STATE', 'Always', 'Check the current Wi‑Fi network'],
            ['Android · CHANGE_WIFI_MULTICAST_STATE', 'Only while discovering', 'Receive mDNS replies (Android 10–12 class devices)'],
            ['Android · CAMERA', 'Only when you tap “Scan QR”', 'Read the pairing QR. No photo or video capture'],
            ['Android · VIBRATE', 'Tile feedback', 'Haptic feedback'],
            ['Windows · firewall rule', 'Optional at install', 'Allow port 43728 on private networks and the local subnet'],
            ['Windows · administrator (optional)', 'When using the sensor helper', 'Read-only LibreHardwareMonitor snapshot. Accepts no commands'],
          ],
        },
        {
          k: 'p',
          text: 'Location, contacts, SMS, microphone, photo library and broad storage permissions are not requested.',
        },
      ],
    },
    {
      id: 'website',
      title: 'This website',
      summary: 'Static, no cookies',
      blocks: [
        {
          k: 'ul',
          items: [
            'This site is served as **static files** on Cloudflare Pages. There is no sign-up, input form or comment section.',
            'The only cookie the site uses is **`tray_lang`**, which remembers the display language (Path=/, 365 days, SameSite=Lax). It is not used for tracking, ads or analytics.',
            'On a first visit the site reads the country Cloudflare reports (from your IP address) and guides you to Korean, Japanese, Simplified Chinese or English. An unknown country or any other country gets English. Choosing a language in the switcher takes precedence and overrides later automatic guidance.',
            'Your theme choice is stored only in browser `localStorage` (`tcd-theme`) and is never sent to a server.',
            'No analytics, ads, tracking pixels or external CDNs. Fonts are served by this site.',
            'Cloudflare may process standard request information (IP address, user agent, requested URL, time) to deliver and protect the site. That is the hosting provider’s processing; this site does not store or analyse it separately.',
            'Following a GitHub link means GitHub’s policy applies.',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: 'Verified',
          text: 'Before deployment the site is checked for zero external-domain requests, zero console errors and no ad or tracking scripts. CSP `script-src \'self\'` blocks inline and external scripts.',
        },
      ],
    },
    {
      id: 'sharing',
      title: 'Sharing with third parties',
      blocks: [
        {
          k: 'p',
          text: 'The app does not sell, rent or share personal data for advertising. There is no account, so profiles are not stored on a server, and communication between the PC and tablet passes through no third party.',
        },
        {
          k: 'ul',
          items: [
            'No integration with PICKLE, cloud sync or remote-access services.',
            'Content is published to GitHub only when you choose to post an issue or screenshot. Mask tokens and personal data first.',
            'Apart from what law requires, data is not provided to third parties (there is no server-side data to provide).',
          ],
        },
      ],
    },
    {
      id: 'retention',
      title: 'Retention and deletion',
      blocks: [
        {
          k: 'ul',
          items: [
            'App data exists only on your devices and remains until you remove it.',
            'The uninstaller **keeps user data by default**. It is deleted only when you select *Delete user data*.',
            'Automatic backups keep 7 days plus 4 weeks and can be deleted from Studio → Data · Backup.',
            'If you lose the tablet, revoke it immediately in Studio → Connection · Devices.',
            'You can clear the website’s `localStorage` in your browser. There is no server-side account data.',
          ],
        },
      ],
    },
    {
      id: 'rights',
      title: 'Your choices',
      blocks: [
        {
          k: 'ul',
          items: [
            '**Inspect**: the source is MIT-licensed, so you can read how data is handled.',
            '**Revoke**: disconnect any paired device at any time.',
            '**Delete**: remove app data, backups and logs directly, or choose data deletion in the uninstaller.',
            '**Refuse**: skip camera permission and use manual pairing (address, fingerprint, short code).',
            '**Move**: export a profile as `.traydeck` and import it on another PC.',
          ],
        },
      ],
    },
    {
      id: 'changes',
      title: 'Changes and contact',
      blocks: [
        {
          k: 'p',
          text: 'When this document changes, the update date on this page and the changelog are updated. Material changes are also noted in the release notes.',
        },
        {
          k: 'links',
          items: [
            { label: 'Changelog', href: '/en/changelog', note: 'changes by version' },
            { label: 'Security policy', href: '/en/open-source#security', note: 'threat model · reporting' },
            { label: 'Source repository', href: REPO_URL, note: 'GitHub' },
            { label: 'Ask via an issue', href: `${REPO_URL}/issues`, note: 'GitHub Issues' },
          ],
        },
      ],
    },
  ],
};

export function getPrivacy(lang: Lang): DocPage {
  if (lang === 'ja') return ja;
  if (lang === 'zh-cn') return zh;
  return lang === 'ko' ? ko : en;
}
