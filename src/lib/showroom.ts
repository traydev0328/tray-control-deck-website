/**
 * 3D 쇼룸의 항목·문구 — 다섯 페이지(다운로드·문서·테마·변경 기록·오픈소스)가 같은 곡선 복도를
 * 서로 다른 9개(또는 8개) 항목으로 쓴다.
 *
 * · 다운로드: 실제 배포 파일 9종 (이미지·SHA-256·크기 있음 → 상세에서 바로 내려받기)
 * · 문서: 장 9개 (앵커로 이동)
 * · 테마: 내장 테마 9종 (?theme=<id> 로 미리보기)
 * · 변경 기록: 릴리스 8개 (#v1-6-1 앵커)
 * · 오픈소스: 저장소 모듈 9개 (GitHub 트리)
 */
import { getChangelog } from './content/changelog';
import { pathFor, type Lang } from './i18n';
import { formatDate } from './site';
import themesData from '../generated/builtin-themes.json';
import { buildGalleryItems } from './gallery';
import { REPO_URL } from './site';
import type { ReleaseInfo } from './releases';

export type ShowroomKind = 'download' | 'docs' | 'themes' | 'changelog' | 'source';

export interface ShowroomItem {
  id: string;
  /** 벽에 크게 그리는 이름 */
  short: string;
  name: string;
  meta: string;
  url: string;
  note: string;
  /** 비어 있으면 3D 벽에 타이포그래피 포스터를 그린다 */
  image: string;
  accent: string;
  chips: string[];
  sha256?: string;
  size?: number;
  version?: string;
  editionLabel?: string;
  pair?: string | null;
  /** true 면 다운로드 파일(새 탭) */
  file?: boolean;
}

interface UiStrings {
  eyebrow: string;
  modes: { three: string; list: string };
  modesLabel: string;
  walkHint: string;
  focusHint: string;
  open: string;
  prev: string;
  next: string;
  fallback: string;
  action: string;
  sheet: { close: string; details: string; version: string; size: string; file: string; sha: string; link: string; sums: string };
  table: { name: string; meta: string; get: string };
  titles: Record<ShowroomKind, string>;
  leads: Record<ShowroomKind, string>;
  listHeading: Record<ShowroomKind, string>;
  listNote: string;
  count: string;
}

const UI: Record<Lang, UiStrings> = {
  ko: {
    eyebrow: '3D 쇼룸',
    modes: { three: '3D 쇼룸', list: '목록' },
    modesLabel: '보기 방식',
    walkHint: '끌기·스크롤로 걷기 · 화살표로 이동',
    focusHint: '다시 누르면 열기 · Esc 로 돌아가기',
    open: '열기',
    prev: '이전',
    next: '다음',
    fallback: '이 기기에서는 WebGL 을 쓸 수 없어 목록으로 표시합니다.',
    action: '열기',
    sheet: { close: '닫기', details: '상세', version: '버전', size: '크기', file: '파일', sha: 'SHA-256', link: '열기', sums: 'SHA256SUMS.txt 로 한 번에 검증' },
    table: { name: '이름', meta: '설명', get: '열기' },
    titles: {
      download: '빌드 {n}종을, 복도에.',
      docs: '문서의 장들을, 복도에.',
      themes: '테마를, 복도에.',
      changelog: '릴리스 기록을, 복도에.',
      source: '저장소의 모듈을, 복도에.',
    },
    leads: {
      download: '벽에 걸린 것은 실제 배포 파일입니다. 끌거나 스크롤해 걷고, 하나를 눌러 가까이 본 뒤 상세에서 바로 내려받으세요.',
      docs: '문서의 장을 벽에 걸었습니다. 걷다가 하나를 누르면 그 장으로 바로 갑니다.',
      themes: '내장 테마 9종을 벽에 걸었습니다. 하나를 눌러 열면 테마 스토어에서 그 테마의 미리보기가 열립니다.',
      changelog: '릴리스 기록을 벽에 걸었습니다. 걷다가 하나를 누르면 그 버전의 변경 기록으로 갑니다.',
      source: '저장소의 모듈을 벽에 걸었습니다. 하나를 눌러 GitHub 의 그 폴더로 바로 갈 수 있습니다.',
    },
    listHeading: {
      download: '빌드 목록',
      docs: '문서 장 목록',
      themes: '테마 목록',
      changelog: '릴리스 목록',
      source: '모듈 목록',
    },
    listNote: '목록은 3D 없이도 모든 항목으로 바로 갈 수 있는 길입니다.',
    count: '빌드 {n}종',
  },
  en: {
    eyebrow: '3D showroom',
    modes: { three: '3D showroom', list: 'List' },
    modesLabel: 'View mode',
    walkHint: 'Drag or scroll to walk · arrows to move',
    focusHint: 'Press again to open · Esc to step back',
    open: 'Open',
    prev: 'Previous',
    next: 'Next',
    fallback: 'WebGL is unavailable on this device, so the list is shown.',
    action: 'Open',
    sheet: { close: 'Close', details: 'Details', version: 'Version', size: 'Size', file: 'File', sha: 'SHA-256', link: 'Open', sums: 'Verify all at once with SHA256SUMS.txt' },
    table: { name: 'Name', meta: 'About', get: 'Open' },
    titles: {
      download: '{n} builds, down a corridor.',
      docs: 'The chapters, down a corridor.',
      themes: 'Themes, down a corridor.',
      changelog: 'Release history, down a corridor.',
      source: 'Repo modules, down a corridor.',
    },
    leads: {
      download: 'Everything hung on these walls is a real release file. Drag or scroll to walk, press one to look closer, then download it from the detail sheet.',
      docs: 'Each chapter of the documentation hangs on these walls. Walk, press one, and go straight to that chapter.',
      themes: 'Nine built-in themes hang here. Open one and the theme store previews it.',
      changelog: 'Every release hangs on these walls. Press one to jump to its entry.',
      source: 'The modules of the repository hang here. Press one to open that folder on GitHub.',
    },
    listHeading: {
      download: 'Build list',
      docs: 'Chapter list',
      themes: 'Theme list',
      changelog: 'Release list',
      source: 'Module list',
    },
    listNote: 'The list reaches everything without 3D.',
    count: '{n} builds',
  },
  ja: {
    eyebrow: '3D ショールーム',
    modes: { three: '3D ショールーム', list: 'リスト' },
    modesLabel: '表示方法',
    walkHint: 'ドラッグ・スクロールで歩く · 矢印で移動',
    focusHint: 'もう一度押すと開く · Esc で戻る',
    open: '開く',
    prev: '前へ',
    next: '次へ',
    fallback: 'この端末では WebGL を利用できないため、リスト表示にしています。',
    action: '開く',
    sheet: { close: '閉じる', details: '詳細', version: 'バージョン', size: 'サイズ', file: 'ファイル', sha: 'SHA-256', link: '開く', sums: 'SHA256SUMS.txt でまとめて検証' },
    table: { name: '名前', meta: '説明', get: '開く' },
    titles: {
      download: '{n} のビルドを、回廊に。',
      docs: 'ドキュメントの章を、回廊に。',
      themes: 'テーマを、回廊に。',
      changelog: 'リリース履歴を、回廊に。',
      source: 'リポジトリのモジュールを、回廊に。',
    },
    leads: {
      download: '壁に掛かっているのは実際の配布ファイルです。ドラッグかスクロールで歩き、ひとつを押して近づき、詳細からそのままダウンロードできます。',
      docs: 'ドキュメントの各章を壁に掛けました。歩いてひとつを押すと、その章へ直接移動します。',
      themes: '内蔵テーマ 9 種を壁に掛けました。開くとテーマストアでそのテーマのプレビューが開きます。',
      changelog: 'リリース履歴を壁に掛けました。押すとそのバージョンの変更履歴へ移動します。',
      source: 'リポジトリのモジュールを壁に掛けました。押すと GitHub のそのフォルダーが開きます。',
    },
    listHeading: {
      download: 'ビルド一覧',
      docs: '章の一覧',
      themes: 'テーマ一覧',
      changelog: 'リリース一覧',
      source: 'モジュール一覧',
    },
    listNote: 'リストは 3D なしでもすべての項目へ直接行けます。',
    count: '{n} ビルド',
  },
  'zh-cn': {
    eyebrow: '3D 展厅',
    modes: { three: '3D 展厅', list: '列表' },
    modesLabel: '显示方式',
    walkHint: '拖动或滚动行走 · 方向键移动',
    focusHint: '再次点击打开 · Esc 返回',
    open: '打开',
    prev: '上一个',
    next: '下一个',
    fallback: '此设备无法使用 WebGL，因此显示列表。',
    action: '打开',
    sheet: { close: '关闭', details: '详情', version: '版本', size: '大小', file: '文件', sha: 'SHA-256', link: '打开', sums: '用 SHA256SUMS.txt 一次性校验' },
    table: { name: '名称', meta: '说明', get: '打开' },
    titles: {
      download: '{n} 个构建，沿着走廊。',
      docs: '文档的章节，沿着走廊。',
      themes: '主题，沿着走廊。',
      changelog: '发布记录，沿着走廊。',
      source: '仓库模块，沿着走廊。',
    },
    leads: {
      download: '墙上挂的都是真实的发布文件。拖动或滚动行走，点一下靠近查看，再从详情直接下载。',
      docs: '文档的每一章都挂在墙上。走近后点击其中一章，直接前往该章。',
      themes: '九种内置主题挂在墙上。打开一个，主题商店会显示它的预览。',
      changelog: '每个版本的记录都挂在墙上。点击即可跳到该版本的变更记录。',
      source: '仓库的模块挂在墙上。点击即可打开 GitHub 上对应的文件夹。',
    },
    listHeading: {
      download: '构建列表',
      docs: '章节列表',
      themes: '主题列表',
      changelog: '发布列表',
      source: '模块列表',
    },
    listNote: '列表无需 3D 也能直达每一项。',
    count: '{n} 个构建',
  },
};

const DOC_SECTIONS: { id: string; ko: string; en: string; ja: string; zh: string }[] = [
  { id: 'overview', ko: '개요', en: 'Overview', ja: '概要', zh: '概览' },
  { id: 'quickstart', ko: '빠른 시작', en: 'Quick start', ja: 'クイックスタート', zh: '快速开始' },
  { id: 'languages', ko: '언어', en: 'Languages', ja: '言語', zh: '语言' },
  { id: 'update', ko: '업데이트', en: 'Updates', ja: 'アップデート', zh: '更新' },
  { id: 'ota', ko: 'OTA 번들', en: 'OTA bundle', ja: 'OTA バンドル', zh: 'OTA 包' },
  { id: 'editor', ko: '조작대 편집기', en: 'Deck editor', ja: 'デッキエディター', zh: '面板编辑器' },
  { id: 'media', ko: '미디어', en: 'Media', ja: 'メディア', zh: '媒体' },
  { id: 'themes', ko: '테마', en: 'Themes', ja: 'テーマ', zh: '主题' },
  { id: 'security', ko: '보안', en: 'Security', ja: 'セキュリティ', zh: '安全' },
];

const MODULES: { path: string; ko: string; en: string; ja: string; zh: string }[] = [
  { path: 'windows', ko: 'Windows 엔진·Studio', en: 'Windows engine & Studio', ja: 'Windows エンジンと Studio', zh: 'Windows 引擎与 Studio' },
  { path: 'android', ko: 'Android 조작대 앱', en: 'Android deck app', ja: 'Android デッキアプリ', zh: 'Android 面板应用' },
  { path: 'scripts', ko: '빌드·릴리스 스크립트', en: 'Build and release scripts', ja: 'ビルド・リリーススクリプト', zh: '构建与发布脚本' },
  { path: 'docs', ko: '문서와 릴리스 노트', en: 'Docs and release notes', ja: '文書とリリースノート', zh: '文档与发布说明' },
  { path: 'themes', ko: '내장 테마 36종', en: 'The 36 built-in themes', ja: '内蔵テーマ 36 種', zh: '36 种内置主题' },
  { path: 'evidence', ko: '검증 캡처와 기록', en: 'Verification captures', ja: '検証キャプチャ', zh: '验证截图' },
  { path: 'tests', ko: '자동 검사', en: 'Automated checks', ja: '自動テスト', zh: '自动化测试' },
  { path: 'installer', ko: '설치 프로그램', en: 'Installers', ja: 'インストーラー', zh: '安装程序' },
  { path: 'LICENSE', ko: 'MIT 라이선스', en: 'MIT licence', ja: 'MIT ライセンス', zh: 'MIT 许可' },
];

const pickLang = <T,>(lang: Lang, values: { ko: T; en: T; ja: T; zh: T }): T => values[lang === 'en' ? 'en' : lang === 'ja' ? 'ja' : lang === 'zh-cn' ? 'zh' : 'ko'];

const ACCENTS = ['#8fb0ff', '#b79dff', '#67e8f9', '#7cf7b0', '#ffd479', '#ff9bd2', '#9bb0ff', '#6ee7b7', '#c4b5fd'];

export function showroomUi(lang: Lang): UiStrings {
  return UI[lang];
}

export function buildShowroomItems(kind: ShowroomKind, lang: Lang, releases: ReleaseInfo[] | null): ShowroomItem[] {
  const accent = (index: number) => ACCENTS[index % ACCENTS.length];

  if (kind === 'download') {
    return buildGalleryItems(lang, releases).map((item, index) => ({
      id: item.id,
      short: item.short,
      name: item.name,
      meta: item.meta,
      url: item.url ?? '#',
      note: item.note,
      image: item.image,
      accent: accent(index),
      chips: [item.platform, item.editionLabel].filter(Boolean) as string[],
      sha256: item.sha256 ?? undefined,
      size: item.size ?? undefined,
      version: item.version,
      editionLabel: item.editionLabel,
      pair: item.pair,
      file: true,
    }));
  }

  if (kind === 'docs') {
    return DOC_SECTIONS.map((section, index) => ({
      id: section.id,
      short: pickLang(lang, { ko: section.ko, en: section.en, ja: section.ja, zh: section.zh }),
      name: pickLang(lang, { ko: section.ko, en: section.en, ja: section.ja, zh: section.zh }),
      meta: `CH ${String(index + 1).padStart(2, '0')} / ${DOC_SECTIONS.length}`,
      url: `${pathFor(lang, '/docs')}#${section.id}`,
      note: pickLang(lang, {
        ko: '문서에서 이 장을 엽니다.',
        en: 'Opens this chapter in the documentation.',
        ja: 'ドキュメントでこの章を開きます。',
        zh: '在文档中打开这一章。',
      }),
      image: '',
      accent: accent(index),
      chips: ['DOCS', section.id.toUpperCase()],
    }));
  }

  if (kind === 'themes') {
    const source = themesData as unknown as { themes?: Array<Record<string, any>> };
    const themes: Array<Record<string, any>> = source.themes ?? (themesData as unknown as Array<Record<string, any>>);
    const wanted = ['classic', 'aurora', 'neon-city', 'sakura', 'midnight-glass', 'retro-arcade', 'hologram', 'zen-garden', 'vapor-waves'];
    const picked = wanted
      .map((id) => themes.find((theme) => theme.themeId === id))
      .filter(Boolean)
      .slice(0, 9) as Array<Record<string, any>>;
    const list = picked.length >= 6 ? picked : themes.slice(0, 9);
    return list.map((theme, index) => {
      const tokens = theme.tokens ?? {};
      return {
        id: String(theme.themeId),
        short: String(theme.name),
        name: String(theme.name),
        meta: `${tokens.light ? pickLang(lang, { ko: '라이트', en: 'Light', ja: 'ライト', zh: '浅色' }) : pickLang(lang, { ko: '다크', en: 'Dark', ja: 'ダーク', zh: '深色' })} · R${tokens.radius ?? 18}`,
        url: `${pathFor(lang, '/themes')}?theme=${encodeURIComponent(String(theme.themeId))}`,
        note: String(theme.description ?? ''),
        image: '',
        accent: String(tokens.accent ?? accent(index)),
        chips: (theme.tags ?? []).slice(0, 3).map(String),
      } satisfies ShowroomItem;
    });
  }

  if (kind === 'changelog') {
    const changelog = getChangelog(lang);
    return changelog.releases.slice(0, 9).map((release, index) => ({
      id: release.version,
      short: `v${release.version}`,
      name: release.title,
      meta: `${release.date}${release.status ? ` · ${release.status}` : ''}`,
      url: `${pathFor(lang, '/changelog')}#v${release.version.replace(/\./g, '-')}`,
      note: release.summary,
      image: '',
      accent: accent(index),
      chips: release.groups.slice(0, 2).map((group) => group.title),
    }));
  }

  return MODULES.map((module, index) => ({
    id: module.path,
    short: module.path.toUpperCase(),
    name: pickLang(lang, { ko: module.ko, en: module.en, ja: module.ja, zh: module.zh }),
    meta: `GITHUB · ${module.path}`,
    url: `${REPO_URL}/${module.path === 'LICENSE' ? 'blob' : 'tree'}/main/${module.path}`,
    note: pickLang(lang, {
      ko: 'GitHub에서 이 모듈의 원본을 엽니다.',
      en: 'Opens this module on GitHub.',
      ja: 'GitHub でこのモジュールを開きます。',
      zh: '在 GitHub 上打开该模块。',
    }),
    image: '',
    accent: accent(index),
    chips: ['OPEN SOURCE', module.path.toUpperCase()],
  }));
}

export function showroomCount(lang: Lang, n: number) {
  return UI[lang].count.replace('{n}', String(n));
}

export function showroomCopy(kind: ShowroomKind, lang: Lang) {
  const ui = UI[lang];
  return {
    eyebrow: ui.eyebrow,
    title: ui.titles[kind],
    lead: ui.leads[kind],
    listHeading: ui.listHeading[kind],
    listNote: ui.listNote,
  };
}

export function changelogDate(iso: string, lang: Lang) {
  return formatDate(iso, lang);
}
