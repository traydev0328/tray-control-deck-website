import type { OpenSourceContent } from './opensource';
import { MIT_TEXT, REPO, SITE_REPO } from './license';

export const ja: OpenSourceContent = {
  title: 'オープンソース',
  lead: 'TRAY Control Deck は MIT License で公開されています。自分で読み、変更し、再配布できます。サードパーティ構成要素のライセンスと出典も併記します。',
  licenseTitle: 'MIT License',
  licenseLead: '短く予測しやすいライセンスです。どのような目的でも、使用・複製・変更・統合・公開・配布・再許諾ができます。',
  freedoms: [
    { title: '使用・変更', body: '個人・商用を問わず自由に使用し、変更できます。' },
    { title: '配布', body: '変更した版を配布できます。著作権表示とライセンス文を一緒に入れる必要があります。' },
    { title: '保証なし', body: 'ソフトウェアは「現状のまま」提供され、使用による損害について責任を負いません。' },
    { title: 'サードパーティ表示', body: '含まれる構成要素はそれぞれのライセンスに従います。下の表にまとめました。' },
  ],
  licenseNote: 'Copyright (c) 2026 TRAY. 全文は下で確認できます。',
  licenseTextLabel: 'MIT License の全文を見る',
  licenseText: MIT_TEXT,
  reposLabel: 'リポジトリ',
  repos: [
    { name: 'tray-control-deck', url: REPO, body: '製品本体 — Windows エンジン・Studio、Android アプリ、プロトコルスキーマ、インストーラー、文書と検証記録。', tag: 'Public' },
    { name: 'tray-control-deck-website', url: SITE_REPO, body: 'このサイト — Astro 静的サイト、韓国語・英語の文書、配布・検証スクリプト。', tag: 'Public' },
  ],
  noticesLabel: 'サードパーティ構成要素',
  noticesLead:
    'インストーラーと APK に含まれる、または使用される構成要素です。それぞれのライセンスの表示と条件に従います。NVML は同梱せず、NVIDIA ドライバーのファイルを呼び出します。',
  notices: [
    {
      title: 'Windows（インストーラーに含まれる）',
      head: ['構成要素', 'バージョン', 'ライセンス', '用途'],
      rows: [
        ['.NET Runtime / ASP.NET Core / Windows Desktop', '10.0.15', 'MIT', '自己完結ランタイム、Kestrel HTTPS/WSS、UI'],
        ['Microsoft.Web.WebView2 SDK', '1.0.4191.47', 'BSD-3-Clause 形式', 'HTML Studio ホスト。ランタイムは Windows 同梱のものを使用'],
        ['Microsoft.Data.Sqlite / SQLitePCLRaw / SQLite', '10.0.15 / 3.0.x', 'MIT / Apache-2.0 / Public Domain', 'ローカルデータベース'],
        ['NAudio.Core / NAudio.Wasapi', '2.2.1', 'MIT', 'Core Audio、WASAPI の可視化'],
        ['LibreHardwareMonitorLib（+ HidSharp など）', '0.9.6', 'MPL-2.0（HidSharp: Apache-2.0）', 'CPU・ボード・ファン・ストレージのセンサー'],
        ['System.Management / PerformanceCounter / ProtectedData', '10.0.15', 'MIT', 'WMI、パフォーマンスカウンター、DPAPI'],
        ['QRCoder', '1.6.0', 'MIT', 'ペアリング QR の生成'],
        ['Intel PresentMon', '2.4.1', 'MIT', 'ゲームのフレーム計測（任意）'],
      ],
    },
    {
      title: 'Android APK',
      head: ['構成要素', 'ライセンス'],
      rows: [
        ['Kotlin stdlib, kotlinx.coroutines, kotlinx.serialization', 'Apache-2.0'],
        ['AndroidX (Core, Activity, Lifecycle, Compose, CameraX, WebKit)', 'Apache-2.0'],
        ['OkHttp / Okio', 'Apache-2.0'],
        ['ZXing core', 'Apache-2.0'],
      ],
      note: 'アプリは Android System WebView でローカル HTML を表示します。WebView ランタイムは端末に含まれるものを使用します。',
    },
    {
      title: 'サイト（ビルド・テストツール）',
      head: ['構成要素', 'ライセンス', '用途'],
      rows: [
        ['Astro / @astrojs/sitemap', 'MIT', '静的サイト生成'],
        ['Playwright', 'Apache-2.0', 'ブラウザ検証（開発）'],
        ['axe-core / @axe-core/playwright', 'MPL-2.0', 'アクセシビリティ検査（開発）'],
        ['Lighthouse', 'Apache-2.0', '性能測定（開発）'],
        ['Pretendard', 'OFL-1.1', 'セルフホストのフォントサブセット'],
      ],
      note: 'サイトの実行時に外部 CDN・追跡スクリプトはありません。',
    },
  ],
  securityTitle: '脆弱性の報告',
  securityBody:
    'セキュリティ上の問題は公開 issue ではなく GitHub の非公開アドバイザリでお知らせください。脅威モデル・証明書固定・残存リスクはセキュリティポリシーにまとめています。',
  securityLinks: [
    { label: 'セキュリティポリシー（SECURITY.md）', href: `${REPO}/blob/main/SECURITY.md` },
    { label: '脅威モデル', href: `${REPO}/blob/main/docs/threat-model.md` },
    { label: '非公開の報告', href: `${REPO}/security/advisories/new` },
  ],
  contributingTitle: 'コントリビュート',
  contributingBody:
    'バグ報告、実機での検証、テーマ・翻訳、コードのすべてを歓迎します。プロトコルスキーマの変更と PR チェックリストはコントリビュートガイドにあります。',
  contributingLinks: [
    { label: 'コントリビュートガイド（CONTRIBUTING.md）', href: `${REPO}/blob/main/CONTRIBUTING.md` },
    { label: '行動規範（KO/EN）', href: `${REPO}/blob/main/CODE_OF_CONDUCT.md` },
    { label: 'issue テンプレート', href: `${REPO}/issues/new/choose` },
  ],
  fontTitle: 'フォント',
  fontBody:
    'このサイトは Pretendard をセルフホストのサブセット（woff2、400/700/800）で使います。外部フォント CDN は使いません。',
  fontLink: 'https://github.com/orioncactus/pretendard',
};
