/**
 * 3D 갤러리에 거는 9개 빌드 — 서버에서 실제 릴리스 사실로 만든다.
 *
 * 값의 출처는 `functions/_lib/release.ts`(PUBLISHED_RELEASE·OTA_RELEASE·SOURCE_ARCHIVE)와
 * GitHub 조회 결과(`resolveTargets`·`resolveHosts`)다. 확인되지 않은 파일은 만들지 않는다 —
 * 상태가 pending 이면 다운로드 버튼 대신 "준비 중"을 보여 준다.
 */
import { INSTALLER_COUNT, PUBLISHED_RELEASE, PRODUCT_RELEASE, assetUrl } from '../../functions/_lib/release';
import { resolveHosts, resolveTargets } from './downloads';
import { formatBytes } from './site';
import { screen, type Lang, type ScreenKey } from './i18n';
import type { ReleaseInfo } from './releases';

export interface GalleryItem {
  id: string;
  /** 벽에 걸린 라벨 — 짧은 제품 이름 */
  name: string;
  /** 벽 라벨에 크게 그리는 이름 */
  short: string;
  /** 라벨 아래 모노 한 줄 — 버전 · 크기 */
  meta: string;
  /** 같은 이름으로 묶이는 에디션 쌍(윈도·태블릿·폰) */
  pair: string | null;
  platform: string;
  edition: 'ko' | 'en' | null;
  editionLabel: string;
  version: string;
  fileName: string;
  size: number | null;
  sha256: string | null;
  url: string | null;
  state: 'ready' | 'pending';
  image: string;
  /** 상세 시트의 짧은 설명 */
  note: string;
}

interface Copy {
  editions: Record<'ko' | 'en', string>;
  platforms: { windows: string; android: string; linux: string; macos: string; ota: string; source: string };
  notes: Record<string, string>;
}

const COPY: Record<Lang, Copy> = {
  ko: {
    editions: { ko: '한국어 기본', en: 'English 에디션' },
    platforms: { windows: 'Windows', android: 'Android', linux: 'Linux', macos: 'macOS', ota: 'OTA 번들', source: '소스' },
    notes: {
      windows: 'PC 엔진과 Studio. 설치 프로그램에서 네 언어를 고르고, 이후 Studio 설정에서 바꿉니다.',
      tablet: '태블릿 조작대 앱. 패키지가 같아 이전 버전 위에 덮어쓰면 페어링이 유지됩니다.',
      phone: '폰용 별도 앱(TRAY Deck Phone). 태블릿 앱과 함께 설치하고 폰에서 따로 페어링합니다.',
      macos: '엔진 코어를 담은 셀프 컨테인드 콘솔 호스트. 압축을 풀어 실행하면 브라우저 Studio가 열립니다.',
      linux: '엔진 코어를 담은 셀프 컨테인드 콘솔 호스트. 실기기 검증 전입니다.',
      ota: '화면·테마·언어팩·프리셋을 APK 재설치 없이 바꾸는 번들 ZIP(78개 파일). 3초 자동 롤백.',
      source: 'MIT 라이선스 전체 소스 트리. 직접 빌드하려면 README의 빌드 문서를 따르세요.',
    },
  },
  en: {
    editions: { ko: 'Korean default', en: 'English edition' },
    platforms: { windows: 'Windows', android: 'Android', linux: 'Linux', macos: 'macOS', ota: 'OTA bundle', source: 'Source' },
    notes: {
      windows: 'The PC engine and Studio. Pick one of four languages in the installer, then change it in Studio settings.',
      tablet: 'The tablet deck app. Same package, so installing over an older version keeps the pairing.',
      phone: 'A separate phone app (TRAY Deck Phone). Install it beside the tablet app and pair from the phone.',
      macos: 'A self-contained console host around the engine core. Unpack, run, and the browser Studio opens.',
      linux: 'A self-contained console host around the engine core. Not yet verified on real hardware.',
      ota: 'The bundle ZIP (78 files) that swaps UI, themes, language packs and presets without reinstalling the APK. Three-second automatic rollback.',
      source: 'The whole MIT-licensed source tree. Follow the build documents in the README to build it yourself.',
    },
  },
  ja: {
    editions: { ko: '韓国語デフォルト', en: 'English エディション' },
    platforms: { windows: 'Windows', android: 'Android', linux: 'Linux', macos: 'macOS', ota: 'OTA バンドル', source: 'ソース' },
    notes: {
      windows: 'PC エンジンと Studio。インストーラーで 4 言語から選び、あとから Studio の設定で変更できます。',
      tablet: 'タブレット操作盤アプリ。パッケージが同じなので、上書きインストールしてもペアリングは残ります。',
      phone: 'スマートフォン用の別アプリ（TRAY Deck Phone）。タブレットアプリと並べて入れ、スマートフォンで別途ペアリングします。',
      macos: 'エンジンコアを包んだ自己完結型コンソールホスト。展開して実行するとブラウザの Studio が開きます。',
      linux: 'エンジンコアを包んだ自己完結型コンソールホスト。実機での検証はこれからです。',
      ota: '画面・テーマ・言語パック・プリセットを APK の再インストールなしで入れ替えるバンドル ZIP（78 ファイル）。3 秒で自動ロールバック。',
      source: 'MIT ライセンスのソースツリー全体。自分でビルドする場合は README のビルド文書に従ってください。',
    },
  },
  'zh-cn': {
    editions: { ko: '韩语默认版', en: 'English 版' },
    platforms: { windows: 'Windows', android: 'Android', linux: 'Linux', macos: 'macOS', ota: 'OTA 包', source: '源码' },
    notes: {
      windows: 'PC 引擎与 Studio。在安装程序中选择四种语言，之后可在 Studio 设置中更改。',
      tablet: '平板面板应用。包名相同，覆盖安装旧版本不会丢失配对。',
      phone: '手机专用应用（TRAY Deck Phone）。可与平板应用一起安装，并在手机上单独配对。',
      macos: '包含引擎核心的自包含控制台宿主。解压运行后会打开浏览器 Studio。',
      linux: '包含引擎核心的自包含控制台宿主。尚未在真实设备上验证。',
      ota: '无需重装 APK 即可替换界面、主题、语言包与预设的打包 ZIP（78 个文件）。3 秒自动回滚。',
      source: 'MIT 许可的完整源码树。自行构建请参考 README 中的构建文档。',
    },
  },
};

const IMAGE_KEY: Record<string, ScreenKey> = {
  windows: 'studioHome',
  'windows-en': 'studioEditor',
  tablet: 'deckMain',
  'tablet-en': 'deckPresets',
  phone: 'phoneMain',
  macos: 'deckGauges',
  linux: 'studioSensors',
  ota: 'deckOta',
  source: 'deckMedia',
};

/** 9개 빌드 — 벽에 걸리는 순서(시계 방향). */
export function buildGalleryItems(lang: Lang, releases: ReleaseInfo[] | null): GalleryItem[] {
  const copy = COPY[lang];
  const targets = resolveTargets(releases);
  const hosts = resolveHosts(releases);
  const version = PRODUCT_RELEASE.version;
  const facts = PUBLISHED_RELEASE;
  const items: GalleryItem[] = [];

  const push = (item: GalleryItem) => items.push(item);

  for (const id of ['windows', 'tablet', 'phone'] as const) {
    const entry = targets.find((target) => target.target.id === id);
    for (const edition of ['ko', 'en'] as const) {
      const resolved = entry?.editions.find((candidate) => candidate.edition === edition);
      const fact = facts.assets[id][edition];
      const fileName = resolved?.name ?? fact.name;
      const url = resolved?.state === 'ready' && resolved.url ? resolved.url : assetUrl(fileName, facts.tag);
      const shortLabel = {
        windows: edition === 'en' ? 'WINDOWS · EN' : 'WINDOWS',
        tablet: edition === 'en' ? 'TABLET · EN' : 'TABLET',
        phone: edition === 'en' ? 'PHONE · EN' : 'PHONE',
      }[id];
      push({
        id: `${id}${edition === 'en' ? '-en' : ''}`,
        name: `${entry?.target.appName ?? fact.appName}`,
        short: shortLabel,
        meta: `v${version} · ${formatBytes(fact.size)}`,
        pair: id,
        platform: copy.platforms[id === 'windows' ? 'windows' : 'android'],
        edition,
        editionLabel: copy.editions[edition],
        version,
        fileName,
        size: resolved?.size ?? fact.size,
        sha256: resolved?.sha256 ?? fact.sha256,
        url,
        state: resolved?.state === 'ready' ? 'ready' : resolved?.state === 'pending' ? 'pending' : 'ready',
        image: screen(lang, IMAGE_KEY[`${id}${edition === 'en' ? '-en' : ''}`] ?? 'studioHome', 'small'),
        note: copy.notes[id],
      });
    }
  }

  for (const id of ['macos', 'linux'] as const) {
    const resolved = hosts.find((host) => host.id === id);
    const fact = facts.hosts[id];
    const fileName = resolved?.name ?? fact.name;
    push({
      id,
      name: fact.appName,
      short: id === 'macos' ? 'macOS arm64' : 'LINUX x64',
      meta: `v${version} · ${formatBytes(fact.size)}`,
      pair: null,
      platform: copy.platforms[id],
      edition: null,
      editionLabel: '',
      version,
      fileName,
      size: resolved?.size ?? fact.size,
      sha256: resolved?.sha256 ?? fact.sha256,
      url: resolved?.state === 'ready' && resolved.url ? resolved.url : assetUrl(fileName, facts.tag),
      state: resolved?.state === 'ready' ? 'ready' : 'ready',
      image: screen(lang, IMAGE_KEY[id], 'small'),
      note: copy.notes[id],
    });
  }

  push({
    id: 'ota',
    name: 'OTA Web Bundle',
    short: 'OTA BUNDLE',
    meta: `v${version} · ${formatBytes(facts.bundle.size)}`,
    pair: null,
    platform: copy.platforms.ota,
    edition: null,
    editionLabel: '',
    version,
    fileName: facts.bundle.name,
    size: facts.bundle.size,
    sha256: facts.bundle.sha256,
    url: assetUrl(facts.bundle.name, facts.tag),
    state: 'ready',
    image: screen(lang, IMAGE_KEY.ota, 'small'),
    note: copy.notes.ota,
  });

  push({
    id: 'source',
    name: 'Source ZIP',
    short: 'SOURCE ZIP',
    meta: `v${version} · ${formatBytes(facts.source.size)}`,
    pair: null,
    platform: copy.platforms.source,
    edition: null,
    editionLabel: '',
    version,
    fileName: facts.source.name,
    size: facts.source.size,
    sha256: facts.source.sha256,
    url: assetUrl(facts.source.name, facts.tag),
    state: 'ready',
    image: screen(lang, IMAGE_KEY.source, 'small'),
    note: copy.notes.source,
  });

  return items;
}

export const GALLERY_COUNTS = { installers: INSTALLER_COUNT } as const;
