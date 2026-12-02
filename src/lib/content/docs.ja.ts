import type { DocPage } from './types';
import { DOC_LINKS } from '../site';

/**
 * ドキュメントページ（日本語）。
 * 原文は本体リポジトリの docs/ で、ここには Web で読みやすい要約・表・リンクを置く。
 * 数値と検証状況は evidence/TEST_REPORT.md · docs/KNOWN_LIMITATIONS.md と一致させる。
 */
export const ja: DocPage = {
  title: 'ドキュメント',
  lead: 'インストールからペアリング、エディター、映像、アーキテクチャ、プロトコル、セキュリティモデル、既知の制限まで — 製品を使い、検証するために必要なドキュメントを一か所にまとめました。',
  updated: '2026-12-02',
  sections: [
    {
      id: 'overview',
      title: '概要',
      summary: '何をするアプリで、何をしないのか',
      blocks: [
        {
          k: 'p',
          text: 'TRAY Control Deck は、Windows PC を Android タブレットから Stream Deck のように操作し、PC の CPU・GPU・メモリ・ネットワークの状態を同じ画面で見るプログラムです。**基本は同じ LAN での直接接続で、アカウントも中央サーバーもありません。** v2.2.0 のリモートアクセスは Studio で自分でオンにしたときだけ動作し、その場合もログインアカウントや運用サーバーなしで P2P またはアカウント不要のトンネルで接続します。',
        },
        {
          k: 'table',
          head: ['構成', 'ファイル', '役割'],
          rows: [
            ['Engine', '`TrayControlDeck.Engine.exe`', 'トレイ常駐。ボタン実行、センサー収集、タブレット接続、SQLite 保存'],
            ['Studio', '`TrayControlDeck.Studio.exe`', 'ページ・ボタン・センサー・マクロ・自動化・テーマ編集（HTML UI / WebView2）'],
            ['Player', '`TRAY_Control_Deck_Tablet.apk`（韓国語が既定）· `…_Tablet_EN.apk`（English）', 'タブレットの操作盤・常時表示・映像再生（ローカル HTML UI）'],
          ],
        },
        { k: 'h3', text: '設計原則' },
        {
          k: 'ul',
          items: [
            'タブレットが送るのは PC に登録された **タイル ID とジェスチャーだけ**です。シェル文字列を実行する LAN エンドポイントはありません。',
            '切断中に押したボタンは保存せず、再接続しても **自動実行しません。**',
            'エンジンは一般ユーザー権限（`asInvoker`）で動作し、UAC・UIPI・ロック画面を回避しません。',
            'センサー未対応は `0` ではなく `null` + `UNSUPPORTED` で表示します。偽の値は作りません。',
            '外部サーバー・クラウド・アカウントを追加しません。データは 2 台の端末の中だけにあります。',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '検証状況（2026-12-02）',
          text: '自動テストは v2.2.0 基準で .NET **315/315**（Windows 11 ランナー・Ubuntu ランナーとも）、Android 単体テスト・lint・APK 4 種ビルド、i18n ゲート 6 検査、ウェブバンドル 89 ファイル検査、Playwright UI 点検が通過しました — CI Run #28 の 8 ジョブ（i18n・ウェブバンドル・UI 点検・Windows・Linux・macOS・Android・リリース）がすべて成功しました。ただし **Windows PC・タブレットの実機試験はまだ行っていません** — 実機でのリモート接続（NAT 通過・トンネル遅延）はネットワーク条件によって変わります。v2.2.0 はリモート接続リリースで、インストーラー 8 種（Windows・タブレット・フォン各 2 種 + Linux・macOS ホスト）と OTA バンドル・全ソース ZIP・SHA256SUMS.txt を公開しています。詳しくは[既知の制限](#limitations)を先にお読みください。',
        },
        { k: 'h3', text: 'ドキュメントの地図' },
        {
          k: 'links',
          items: [
            { label: '韓国語ユーザーマニュアル', href: DOC_LINKS.readmeKo, note: 'インストール全体・トラブル解決' },
            { label: 'English user manual', href: DOC_LINKS.readmeEn, note: 'full manual' },
            { label: 'アーキテクチャ', href: DOC_LINKS.architecture, note: 'モジュール・データフロー' },
            { label: 'プロトコル v1', href: DOC_LINKS.protocol, note: 'メッセージ・HTTPS 経路' },
            { label: '脅威モデル', href: DOC_LINKS.threatModel, note: '脅威 → 防御 → 試験' },
            { label: '既知の制限', href: DOC_LINKS.limitations, note: '未検証・条件付き' },
            { label: 'テストレポート', href: DOC_LINKS.testReport, note: 'T001–T095' },
          ],
        },
      ],
    },
    {
      id: 'remote',
      title: 'リモートアクセス（v2.2.0）',
      summary: 'LAN → P2P → トンネル、すべてエンドツーエンド暗号化',
      blocks: [
        {
          k: 'p',
          text: '基本の接続は同じ LAN です。v2.2.0 は **Studio で自分でオンにしたときだけ** PC を外に開きます。順序は LAN 直接 → P2P → トンネルで、どの経路でも PC とデッキの間の命令は X25519 → HKDF-SHA256 → AES-256-GCM で暗号化され、中継者もトンネル提供者も内容を見られません。',
        },
        {
          k: 'table',
          head: ['経路', 'アカウント', '中央サーバー', '内容の露出'],
          rows: [
            ['LAN 直接', 'なし', 'なし', '端末間で暗号化'],
            ['P2P（公開 STUN + QR 招待）', 'なし', 'なし（STUN は公開アドレスの確認のみ）', 'E2EE'],
            ['トンネル（Cloudflare Quick Tunnel）', 'なし', 'Cloudflare トンネル', 'E2EE — 提供者も内容不可'],
          ],
          caption: '三つの経路すべてにログインアカウントはありません',
        },
        {
          k: 'ol',
          items: [
            'Studio → **接続・端末** でリモートアクセスをオンにします。',
            'トンネルでは状態・公開アドレス・QR が表示されます。`cloudflared` がない場合は `missing` と表示し、入手先を案内します。',
            'デッキで QR からアドレスを開き、**両画面の 8 桁確認コードが一致したときだけ**接続します。違う場合はすぐ切断してください。',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '実機未検証（正直な境界）',
          text: 'このリリースのリモート経路は、偽の `cloudflared` 子プロセスとループバック + 15% 損失シミュレーションで検証しました。実際の Windows `cloudflared.exe`、実際の Android 端末、対称型 NAT の通過、リモートの RTT・フレームレートはまだ確認していません。Android は LAN 直接とトンネル（E2EE）でリモート操作し、P2P は PC（Windows）側で動作します。',
        },
      ],
    },
    {
      id: 'quickstart',
      title: 'インストールとペアリング',
      summary: '同じルーター · インストール · QR 1 回',
      blocks: [
        {
          k: 'p',
          text: 'PC とタブレットを **同じルーター** につなぎ、Windows のネットワークプロファイルを **プライベート** にすることが出発点です。ゲスト Wi‑Fi・ホテルの Wi‑Fi は端末間通信を遮断する場合（AP アイソレーション）が多く、接続できません。',
        },
        {
          k: 'table',
          head: ['対象', '要件'],
          rows: [
            ['PC', 'Windows 10 1903+ / Windows 11 x64（開発・ビルド対象は Windows 11）'],
            ['タブレット', 'Android 10（API 29）以上、横向き推奨（例：Galaxy Tab S6 Lite）'],
            ['ネットワーク', '同じルーターの LAN/Wi‑Fi。プライベートアドレス。インターネット不要'],
          ],
        },
        { k: 'h3', text: '1. Windows へのインストール' },
        {
          k: 'ol',
          items: [
            '`TRAY_Control_Deck_Setup.exe` を実行します。',
            'SmartScreen が出たら、配布元の SHA-256 とファイルのハッシュを先に比較します：`Get-FileHash .\\TRAY_Control_Deck_Setup.exe -Algorithm SHA256`。',
            'ハッシュが一致したら **詳細情報 → 実行**。ウイルス対策を切る必要はありません。',
            'コンポーネントの既定値（エンジン + Studio、ファイアウォール許可、自動起動、PresentMon）を保ちます。',
            'インストール後に Studio が開き、トレイに TRAY アイコンが現れます。',
          ],
        },
        { k: 'h3', text: '2. Android へのインストール' },
        {
          k: 'ol',
          items: [
            '`TRAY_Control_Deck_Tablet.apk` をタブレットに移します。English 版は `TRAY_Control_Deck_Tablet_EN.apk` で、同じアプリです。',
            'ファイルアプリで APK を開き、「提供元不明のアプリ」の許可を **そのファイルアプリにだけ** 与えます。',
            '同じ署名キーの新バージョンを入れると、ペアリングとデータが維持されます。',
          ],
        },
        { k: 'h3', text: '3. QR ペアリング（初回 1 回）' },
        {
          k: 'ol',
          items: [
            'Studio → **接続・デバイス** → **QR コードを作成**（120 秒、1 回限り）。',
            'タブレットアプリ → **QR スキャン** → カメラ許可 → PC 画面の QR を映します。',
            'PC の「新しいタブレットが接続を要求しました」で端末を確認し、**はい（承認）**。',
            'タブレットが操作盤を受け取り、MAIN ページが表示されます。以後はアプリを開けば自動接続します。',
          ],
        },
        { k: 'h3', text: 'カメラがない場合・デバイスの解除' },
        {
          k: 'ul',
          items: [
            '手動接続：Studio の QR の下にある **PC アドレス / ポート / セキュリティ指紋（26 文字）/ ワンタイムコード** をタブレットへ入力します。',
            'IP アドレスだけでは認証せず、セキュリティ指紋が違えば接続を拒否します。',
            'デバイス解除：Studio → 接続・デバイス → *接続解除（認証取消）* またはトレイメニュー。解除したタブレットは即座に切れ、新しい QR が必要です。',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: 'つながらないとき',
          text: 'タブレットアプリ → 設定 → **接続診断** が、ネットワーク → 同じ LAN → TCP ポート → TLS キー → 認証の順にどこで止まっているかを示します。PC のトレイアイコン、ネットワークプロファイル（プライベート）、ルーターの AP アイソレーションを順に確認してください。「PC のセキュリティキーが違います」という警告は無視せず、PC を再インストール・初期化した場合にのみ再ペアリングしてください。',
        },
      ],
    },
    {
      id: 'languages',
      title: '言語とエディション',
      summary: 'ko · en · ja · zh-CN · 初回選択',
      blocks: [
        {
          k: 'p',
          text: 'v1.4.0 から、プログラム全体を **韓国語・English・日本語・中文** の 4 言語で使えます。v1.5.0 は残っていた韓国語の領域（トレイ・検証・天気・テーマパック・センサー補助・クラシック画面・Android 診断）まで仕上げるバージョンです。',
        },
        {
          k: 'table',
          head: ['項目', '内容'],
          rows: [
            ['対応言語', 'ko · en · ja · zh-CN（`i18n/{ko,en,ja,zh-CN}.json`、1,395 キー）'],
            ['言語の決定順', 'ユーザーが選んだ言語 → OS 言語（Windows UI 言語 / Android システムロケール）→ 英語'],
            ['選択できる場所', 'NSIS インストーラー · 初回起動画面 · Studio 設定 · タブレット・スマートフォン設定'],
            ['エディション', '韓国語の既定版と English 版。同じパッケージ ID・署名キー・versionCode を使うため **互いに上書き更新** されます（既定言語だけが違います）'],
            ['インストーラー', 'Setup.exe / Setup_EN.exe / Tablet.apk / Tablet_EN.apk / Phone.apk / Phone_EN.apk'],
            ['形式', '日付・時刻・数値は選択した言語の形式に従います（曜日・月名を含む）'],
          ],
        },
        {
          k: 'ul',
          items: [
            '言語を変えると、画面の文言・エラーメッセージ・通知がすぐに切り替わります。再起動が必要な画面は案内を表示します。',
            '英語は韓国語より長くなるため、ボタン・チップ・タイルのラベルの幅と折り返しを別途確認しました。',
            '翻訳検査：キー・補間変数・複数形の一致、未翻訳 0、描画時のハングル 0 文字・JS エラー 0（`evidence/i18n-preview/`）。',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'v1.4.0 はインストーラーを配布していません',
          text: 'v1.4.0 の多言語作業はソースと描画検査で完成しましたが、この環境にはビルドツールと署名キーがなく、インストーラーを作れませんでした。v1.5.0 のリリースで Windows・タブレット・スマートフォン各 2 種と Linux・macOS ホストまで **8 種** をまとめてビルド・公開し、いまダウンロードできる配布版は v1.5.0 です。',
        },
      ],
    },
    {
      id: 'update',
      title: '更新と拡張連携',
      summary: 'アプリ内自動更新 · OBS · Discord · メディア · サウンドテーマ',
      blocks: [
        { k: 'h3', text: 'アプリ内自動更新（v1.5.0）' },
        {
          k: 'ol',
          items: [
            'Studio とタブレット・スマートフォンのアプリが `https://tray-control-deck.pages.dev/api/version` を照会します。',
            '応答の `version`・`productVersion` を現在のバージョンと比べ、新しい版があればバナー・モーダルで知らせます。',
            '`targets` から自分のプラットフォーム・エディションの項目を選び、`downloadUrl`・`sha256`・`size` を受け取ります。`status` が `pending` ならファイルがまだないという意味なので、インストールを勧めません。',
            'ファイルを受け取ったら SHA-256 を照合し、一致したらインストール案内を出します。オフラインや応答なしのときは何も表示しません。',
          ],
        },
        {
          k: 'code',
          title: 'GET /api/version（要約）',
          text: '{\n  "ok": true, "schemaVersion": 4, "version": "1.6.1", "releaseStatus": "published",\n  "productVersion": { "version": "1.6.1", "status": "published" },\n  "targets": [\n    { "id": "windows", "edition": "ko", "status": "available",\n      "version": "1.6.1", "fileName": "TRAY_Control_Deck_Setup.exe",\n      "size": 66310419, "sha256": "9db13d15…", "downloadUrl": "https://github.com/…" }\n  ],\n  "latestStable": { "version": "1.6.1", "tag": "v1.6.1" },\n  "ota": { "bundleVersion": "1.6.1", "minNativeVersion": "1.6.1",\n           "bundleUrl": "https://github.com/…/tray-deck-web-bundle-1.6.1.zip",\n           "size": 651007, "sha256": "04b89577…", "status": "available",\n           "rollout": { "percent": 100, "channel": "stable", "state": "active" } },\n  "releases": [ { "version": "1.6.1", "installerCount": 8 },\n                { "version": "1.5.0", "installerCount": 8 },\n                { "version": "1.3.0", "installerCount": 3 } ]\n}',
        },
        { k: 'h3', text: 'OBS · Discord · Windows メディア（v1.5.0）' },
        {
          k: 'ul',
          items: [
            'OBS WebSocket v5 — 現在のシーン、配信・録画の開始/停止、ソースのミュートをタイルから読み取り・操作します。',
            'Discord — ミュート・デフンの状態と操作。',
            'Windows メディア（SMTC）— 再生・一時停止と曲・アーティスト情報をタイル・マクロに接続します。',
            'これらの状態・アクションは Studio エディターとマクロフローからそのまま選べます。',
          ],
        },
        { k: 'h3', text: 'サウンド連動テーマ & ハプティクス（v1.5.0）' },
        {
          k: 'ul',
          items: [
            'Windows エンジンが WASAPI ループバックでオーディオのレベル・ピークを読み、WebSocket で送ります（スロットリング・オフの切り替え）。',
            'テーマのグロー・パルスがビートと音量に反応し、テーマスタジオのプレビューで強さを調整します。',
            'Android はタップ・長押し・マクロ完了にハプティクスを返し、設定で切れます。',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '状態の表記',
          text: 'v1.5.0 の項目は開発指示書に基づいてこの文書に書いています。ビルド・実機検証の結果はリリース時に `evidence/TEST_REPORT.md` へ記録し、確認していない動作を完了として書きません。',
        },
      ],
    },
    {
      id: 'ota',
      title: 'v1.6.1 OTA フルソース更新',
      summary: 'バンドル ZIP · SHA-256 · 原子的フォルダースワップ · 3 秒自動ロールバック',
      blocks: [
        {
          k: 'p',
          text: 'v1.6.1 はネイティブ（APK・Setup）と UI ソースを分けます。ソケット・ハプティクス・指紋/PIN・ファイル入出力・WebView コンテナは APK に残り、UI・テーマ・言語パック・プリセット・アクションカタログは `tray-deck-web-bundle-1.6.1.zip` として降りてきます。',
        },
        {
          k: 'ol',
          items: [
            '**バージョン確認** — `GET /api/version` の `ota.bundleVersion`・`ota.minNativeVersion` を現在のネイティブ版と比べます。低ければバンドルではなく新しいインストーラーを案内します。',
            '**ユーザー承認** — パッチノートのモーダルに変わる範囲・サイズ・ハッシュを示し、ボタンを押した後だけダウンロードします。',
            '**SHA-256 検証** — 受信しながらハッシュを計算し `ota.sha256` と比べます。違えば `.part` ファイルを消して適用しません。',
            '**原子的フォルダースワップ** — ステージングフォルダーに展開した後、`active-bundle.json` のポインターだけを新しい版に変え、WebView を再読み込みします。',
            '**3 秒自動ロールバック** — 新しいバンドルが 3 秒以内に最初の画面を描けなければ直前のバンドルへ、なければアプリ内蔵の既定バンドルへ戻します。',
          ],
        },
        {
          k: 'code',
          title: 'GET /api/version → ota（v1.6.1）',
          text: '"ota": {\n  "bundleVersion": "1.6.1",\n  "minNativeVersion": "1.6.1",\n  "fileName": "tray-deck-web-bundle-1.6.1.zip",\n  "bundleUrl": "https://github.com/traydev0328/tray-control-deck/releases/download/v1.6.1/tray-deck-web-bundle-1.6.1.zip",  // 実際のバンドル URL\n  "size": 651007,\n  "sha256": "04b895771df7096c2c2a22efccf33e7cfc7b058b32f1f428853c2d1bec753968",\n  "status": "available", // バンドルがなければ pending_upload・missing_bundle\n  "rollout": { "percent": 100, "channel": "stable", "state": "active" },\n  "rollback": { "watchMs": 3000, "fallback": ["previous-bundle", "builtin"] },\n  "applies": ["ui", "themes", "i18n", "presets", "actions"]\n}',
        },
        {
          k: 'note',
          tone: 'ok',
          title: '2026-11-28 に v1.6.1 として公開',
          text: 'バンドル `tray-deck-web-bundle-1.6.1.zip`（650,889 B、SHA-256 `04b89577…`）が GitHub Release v1.6.1 に公開され、`/api/version` の `ota.status` は `available`、`rollout.state` は `active` です。ダウンロードページのバージョンアーカイブでも v1.6.1 が最新の安定版として表示されます。実機での自動ロールバックは別途検証前です。',
        },
        {
          k: 'links',
          items: [
            { label: 'ダウンロードページで流れを見る', href: '/downloads#ota', note: '5 ステップのインタラクティブ図' },
            { label: 'コミュニティプリセット API', href: '/api/presets', note: 'ゲーム · OBS · コーディング · 生産性' },
          ],
        },
      ],
    },
    {
      id: 'editor',
      title: '操作盤をつくる',
      summary: 'ページ · タイル · センサー · 適用',
      blocks: [
        {
          k: 'p',
          text: 'Studio の **操作盤編集** でページとグリッド（列/行）を決め、アプリ・センサー・メディアのタイルを配置します。編集結果は **適用（Apply）** したときだけ revision としてコミットされ、タブレットへ送られます。',
        },
        {
          k: 'ol',
          items: [
            '左の **+ 追加** でページを作り、右のプロパティでグリッド（例：5×3）とテーマを選びます。',
            '**ボタンライブラリ** → *アプリ検索* → 複数のアプリを選択 → *選択したアプリでボタンを作成*。空きマスに自動配置され、実際のアイコンを抽出します。',
            '**センサー** 画面でセンサーを選び *センサータイルを作成*（CPU 使用率、GPU 温度など）。',
            'タイルを **ドラッグで移動**、右下の黄色いハンドルで **サイズ変更**。重なると赤/オレンジの枠で示されます。',
            '上部の **タブレットに適用**（Ctrl+S）。タブレットが新しい revision を受け取ると「タブレット受信 rN ✓」が表示されます。',
            'タブレットで **左右にスワイプ** してページを送ります。ボタンを押したままスワイプすると実行されません。',
          ],
        },
        {
          k: 'ul',
          items: [
            '複数選択は削除・コピー用で、ドラッグ移動は一度に 1 タイルです。',
            '画像クロップ編集はなく（フィル/フィット/アイコン）、動画サムネイルの自動生成もありません（ポスターを手動指定）。',
            '縦向きは同じグリッドを縦画面に合わせて表示し、別の縦レイアウトを編集するわけではありません。',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: 'プレビューと実際の動作',
          text: '編集画面のプレビューは PC を操作しません。ボタンが実際の動作につながっているかは、タイル下段のアクション種別または **▶ 実行テスト** で確認してください。',
        },
        { k: 'h3', text: 'バックアップと移行' },
        {
          k: 'ul',
          items: [
            '自動バックアップ：変更があれば 1 日 1 回、直近 7 日 + 4 週間を保管。Studio → データ・バックアップで手動バックアップ・検証・復元。',
            '復元前に現在の状態が自動バックアップされ、デバイスのペアリングは維持されます。',
            '`.traydeck` の書き出し/読み込みで他の PC へ移せます。読み込んだスクリプト・電源アクション・絶対パス・自動化ルールは **確認したうえで自分で有効化** する必要があります。',
            'データの場所：`%LOCALAPPDATA%\\TRAY\\ControlDeck\\`（db、assets、logs、backups）。認証キーは DPAPI で保護されます。',
          ],
        },
      ],
    },
    {
      id: 'media',
      title: '映像・メディア・電源',
      summary: 'オフライン映像 · PC 再生 · WOL',
      blocks: [
        { k: 'h3', text: 'タブレットで再生' },
        {
          k: 'p',
          text: 'Studio → メディア → *ファイル読み込み* → *タブレット映像タイル* → 適用。映像はハッシュ検証のうえタブレットに保存され、**オフラインでも再生** されます。v1.1 から映像は Android System WebView の `<video>` で再生するため、対応コーデックは WebView のバージョンに従います（H.264/AAC MP4 推奨）。再生できない形式ではエラーと代替画面が表示されます。',
        },
        { k: 'h3', text: 'PC で再生' },
        {
          k: 'ul',
          items: [
            'メディア → *PC で再生ボタン* → 元のファイルを選択。',
            '全画面・再生速度・モニター指定は VLC が入っているとき、動作プロパティで「VLC」を選びます。',
            'YouTube/Spotify タイルは公式ページ/アプリを開きます。再生中のメディアは GSMTC（Windows メディアコントロール）に対応したアプリに限り MEDIA ページで操作します。',
            'URL を開いたことを「再生開始」とは見なしません。ログイン・購読制限の回避もありません。',
          ],
        },
        { k: 'h3', text: '条件付きの機能' },
        {
          k: 'table',
          head: ['機能', '条件'],
          rows: [
            ['PC メディアの位置・速度', 'GSMTC に対応し、その機能を公開しているアプリのみ'],
            ['PC 映像の全画面・モニター指定', 'VLC インストール時'],
            ['同時映像デコード（タブレット）', '同時 2 本。超えたタイルは静止画。HEVC/AV1 は端末のデコーダーにより不可'],
            ['音楽の可視化', 'Studio で同意が必要。DRM 保護の出力は分析できない場合あり'],
          ],
        },
        { k: 'h3', text: '常時表示と PC の起動（WOL）' },
        {
          k: 'ul',
          items: [
            '常時表示：時計・センサー・音楽・写真・映像モード、切り替え時間、夜間の明るさ。',
            'タブレット設定 → *画面を常時オン：充電中のみ* を推奨。',
            'WOL：有線 LAN カードを選択 → BIOS で Wake on LAN を有効にし **ErP をオフ** → デバイスマネージャーで *Wake on Magic Packet* → 高速スタートアップをオフにするのを推奨。',
            'POWER ページの *PC 起動* はマジックパケット後、最大 2 分間ほんとうの認証接続を待ちます。つながれば「オンライン確認」、そうでなければ「未確認」と表示します。',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '実機で未検証',
          text: '映像再生・コーデック・GSMTC・DDC/CI・WOL は実機ではまだ確認していません。自動テストは相互運用で実際の MP4 アセットの同期・ハッシュ一致までを検証しました。',
        },
      ],
    },
    {
      id: 'themes',
      title: 'テーマをつくる',
      summary: 'JSON ひとつ · `.traytheme` ZIP · アップロード',
      blocks: [
        {
          k: 'p',
          text: 'テーマは **JSON ファイルひとつ** です。Studio › テーマスタジオで内蔵 36 種のひとつを複製し、色・効果を変えて `.traytheme` として書き出せば、そのファイルがそのまま配布物になります。コードは不要です。',
        },
        { k: 'h3', text: '`.traytheme` の構造（ZIP）' },
        {
          k: 'code',
          title: 'my-theme.traytheme',
          text: 'pack.json          { "format": "traytheme", "formatVersion": 1, "name": "…", "author": "…", "license": "CC-BY-4.0" }\nthemes/<id>.json   テーマ定義 1〜64 個（themeId = ファイル名）\nassets/<sha256>.<png|jpg|webp|gif|svg|mp4|webm>   ファイル名 = 内容の SHA-256\npreview.png, LICENSE.txt, README.md   （任意）',
        },
        {
          k: 'ul',
          items: [
            '`pack.json` と `themes/` は ZIP の **最上位** に置きます。フォルダーでさらに包むと読み込みに失敗します。',
            '`assets/` のファイル名は内容の SHA-256 でなければならず、読み込み時に検証します。',
            'パス巡回（`../`）、シンボリックリンク、実行ファイルがあると何も保存せず拒否します。',
            'テーマ 1 個だけ直すときは、JSON ファイルひとつをそのままアップロードしても構いません。',
          ],
        },
        { k: 'h3', text: 'テーマ JSON のフィールド' },
        {
          k: 'table',
          head: ['フィールド', '値'],
          rows: [
            ['`themeId` · `name`', '必須。themeId は英数字・`. _ -` 1〜64 文字の一意な値、name は 1〜60 文字'],
            ['`formatVersion`', 'テーマ形式 2'],
            ['`author` · `description` · `tags[]`', '任意。説明 500 文字、タグ 24 文字 × 20 個'],
            ['`tokens`', '色 11 個 + radius · spacing · shadow · glow · font · labelCase'],
            ['`motion`', 'pageTransition · press · idle · durationMs · pressScale · stagger'],
            ['`fx`', 'background（24 種）· intensity · speed · colors[] · overlay · interactive · assetHash'],
            ['`tile`', 'surface（9 種）· shape（5 種）· iconStyle · border · blur'],
          ],
        },
        {
          k: 'p',
          text: '未知のフィールドは消されず保存され、エンジンが知らない効果名は警告のうえ既定値で表示します。エディター補完用の JSON Schema は `/theme-runtime/theme.schema.json` からダウンロードできます。',
        },
        {
          k: 'links',
          items: [
            { label: 'テーマギャラリー · 作り方ガイド', href: '/themes#make', note: '4 ステップ · ZIP 構造 · アップロード' },
            { label: 'JSON Schema', href: '/theme-runtime/theme.schema.json', note: '補完 · 検証' },
          ],
        },
      ],
    },
    {
      id: 'architecture',
      title: 'アーキテクチャ',
      summary: 'Core · Windows · Android の境界',
      blocks: [
        {
          k: 'code',
          title: '構成と接続',
          text: `Windows ログオンセッション（一般権限）                      Android タブレット\n┌───────────────────────────────┐                     ┌──────────────────────────────┐\n│ TrayControlDeck.Studio        │  named pipe (SID)   │ TRAY_Control_Deck.apk        │\n│  WPF + WebView2 (HTML UI)     │◀───────────────────▶│  WebView (ローカル HTML UI)   │\n└───────────────────────────────┘  JSON-lines IPC     │  DeckClient (Kotlin/OkHttp)  │\n┌───────────────────────────────┐                     │  Keystore · 原子的キャッシュ  │\n│ TrayControlDeck.Engine (トレイ)│                     └──────────────┬───────────────┘\n│  Kestrel HTTPS/WSS :43728     │◀════ TLS 1.2/1.3、SPKI pin ════════┘\n│  SQLite · アセット sha256 · 台帳│\n└──────────────┬────────────────┘\n               │ ユーザー SID 専用パイプ（読み取り専用）\n┌──────────────▼────────────────┐\n│ SensorHelper（管理者、任意）   │  LibreHardwareMonitor スナップショット\n└───────────────────────────────┘`,
        },
        {
          k: 'table',
          head: ['プロジェクト', 'TFM', '役割'],
          rows: [
            ['TrayDeck.Core', 'net10.0', 'プロトコル・モデル・検証、SQLite、ペアリング/認証/TLS、Kestrel、台帳、アクション・マクロ・ルール・アラート、センサーハブ、バックアップ、mDNS、IPC'],
            ['TrayDeck.Platform.Windows', 'net10.0-windows10.0.19041', 'SendInput、Core Audio、WASAPI、GSMTC、DDC/CI・WMI、電源、シェル、アプリカタログ、DPAPI、PDH/NVML/LHM/PresentMon'],
            ['TrayDeck.Engine', 'WinExe', '単一インスタンス、トレイ、ペアリング承認、Windows 専用 IPC'],
            ['TrayDeck.Studio', 'WPF + WebView2', '13 画面、undo/redo、自動保存、適用。WebView2 がなければクラシック WPF'],
            ['TrayDeck.SensorHelper', 'WinExe（管理者）', '読み取り専用のセンサースナップショットパイプ（コマンド受信なし）'],
            ['TrayDeck.DevHost', 'net10.0', 'テスト専用のヘッドレスホスト。配布しません'],
          ],
        },
        { k: 'h3', text: 'データフロー' },
        {
          k: 'ol',
          items: [
            'Studio 編集 → `profile.saveDraft`（800 ms デバウンス）→ `profile.apply` → 検証 → SQLite revision コミット → manifest ブロードキャスト。',
            'タブレット：manifest 比較 → `GET /v1/profile/{id}/revision/{n}`（SHA-256 確認）→ 欠けたアセット `GET /v1/assets/{sha}` → 空き容量確認 → 原子的切り替え → `profile.ack`。',
            'タップ → `action.invoke{requestId, profileId, revision, tileId, gesture}` → 台帳 UNIQUE(device, requestId) → `action.accepted` → OS 呼び出し → `action.result`。',
            'センサー：provider ごとの周期収集 → ring buffer（15 分）+ 選択記録 → 購読中のタブレットだけに `telemetry.delta`。',
          ],
        },
        { k: 'h3', text: 'v1.1 HTML UI の境界' },
        {
          k: 'ul',
          items: [
            'Android：`MainActivity` が WebView ひとつで `https://appassets.androidplatform.net/ui/index.html` だけを読みます。通信は CSP（`connect-src ‘none’`）とリクエスト横取りで遮断し、TLS・ペアリング・Keystore はネイティブが担当します。',
            'Windows Studio：WebView2 が `https://studio.traydeck.local/`（インストールフォルダーの `ui/` 仮想ホスト）を読みます。ページは `postMessage` でホストへ要求し、ホストがエンジン IPC を呼びます。',
            'アセット画像/映像は `https://asset.traydeck.local/{sha256}`（64 文字ハッシュ検証、読み取り専用、Range）でのみ提供します。他のアドレスへの遷移・新しいウィンドウ・ダウンロード・権限要求は遮断されます。',
          ],
        },
        {
          k: 'links',
          items: [{ label: 'アーキテクチャ原文', href: DOC_LINKS.architecture, note: 'docs/architecture.md' }],
        },
      ],
    },
    {
      id: 'protocol',
      title: 'プロトコル v1',
      summary: 'TLS · エンベロープ · 接続順序 · 信頼性',
      blocks: [
        {
          k: 'p',
          text: '伝送は **TLS 1.2/1.3**（自己署名 ECDSA P-256、信頼 = QR の `spkiSha256`）で、ポートは TCP **43728** です。プライベート/リンクローカル/ループバックの送信元だけを許可します。制御メッセージは WebSocket `/v1/ws` の UTF-8 JSON エンベロープで、**64 KiB 上限**、ネスト深さ 16、非有限数の拒否、未知の `type` の拒否、毎秒 60 個の制限を適用します。',
        },
        {
          k: 'code',
          title: 'エンベロープ',
          text: '{"protocolVersion":1,"type":"…","messageId":"uuid","sessionId":"…","seq":N,"sentAt":"ISO8601","body":{…}}',
        },
        { k: 'h3', text: '接続順序' },
        {
          k: 'ol',
          items: [
            '`hello{protocolVersions:[1], deviceId}` → `hello.ok{protocolVersion, hostId, hostName}` + `auth.challenge`。共通バージョンがなければ `VERSION_MISMATCH` で終了。',
            '`auth.proof{deviceId, deviceToken, challenge}` → `auth.ok{sessionId, httpToken(1h、メモリのみ), wol, heartbeatSec}` または `AUTH_REQUIRED`/`DEVICE_REVOKED` で終了。',
            'サーバー → `profile.manifest`、`telemetry.catalog`、`app.state`、（`page.select` 復元、`media.state`）。',
            'heartbeat：双方向 5 秒 ping/pong（monotonic）、3 回欠けると終了。RTT の median/p95 はアプリケーション層の値。',
          ],
        },
        { k: 'h3', text: 'HTTPS 経路' },
        {
          k: 'table',
          head: ['経路', '認証', '説明'],
          rows: [
            ['GET /v1/capabilities', 'なし', '製品・hostId・バージョン'],
            ['POST /v1/pair/claim', '1 回限り nonce または短期コード', '`{pairingId, nonce|shortCode, deviceId, deviceName, model}` → `PENDING, claimId, claimSecret`'],
            ['POST /v1/pair/status', 'claimSecret', '`PENDING → APPROVED{deviceToken, wol} | DENIED`'],
            ['GET /v1/profile/manifest', 'Bearer httpToken', '現在の revision・アセット一覧'],
            ['GET /v1/profile/{id}/revision/{n}', 'Bearer', 'スナップショット JSON（`X-Snapshot-Sha256`）'],
            ['GET /v1/assets/{sha256}', 'Bearer', '有効なプロファイルが参照するアセットのみ、Range 対応'],
            ['GET /v1/media/thumb/{sha256}', 'Bearer', '現在のメディアアルバムアート'],
          ],
        },
        { k: 'h3', text: 'コマンドの信頼性' },
        {
          k: 'ul',
          items: [
            'タブレットは `tileId` + `gesture` だけを送ります。PC が保存されたアクションを照会・検証し、revision の不一致は `REVISION_STALE` です。',
            '台帳 `(deviceId, requestId)` は UNIQUE。同じ要求の再送は既存の結果（`duplicate:true`）、別の payload は `REQUEST_CONFLICT`。',
            'エンジン再起動時の未完了コマンドは `UNKNOWN_OUTCOME` で、**自動再実行しません。** タブレットはオフライン中のコマンドを保存しません。',
            '危険な動作（`riskClass=high` または `confirm`）は `confirmed:true` がなければ `CONFIRMATION_REQUIRED`。',
            '連続制御はタイルごとの `seq` で古い入力を捨て、最新値にまとめます。ジョイスティック/ドラッグは 1 秒 watchdog、接続終了時はすべてのキー/ボタンを離します。',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: 'スキーマと fixture',
          text: 'スキーマは `protocol/*.schema.json`、共用 fixture は `protocol/fixtures/` にあります。.NET と Kotlin のテストが **同じ fixture** を解析します。v1 では任意フィールドの追加だけを許し、必須フィールド・意味の変更は `protocolVersion` を上げます。',
        },
        {
          k: 'links',
          items: [
            { label: 'プロトコル原文', href: DOC_LINKS.protocol, note: 'docs/protocol.md' },
            { label: 'スキーマフォルダー', href: `${DOC_LINKS.protocol.replace('/docs/protocol.md', '/protocol')}`, note: 'protocol/' },
          ],
        },
      ],
    },
    {
      id: 'security',
      title: 'セキュリティと脅威モデル',
      summary: '同じ LAN の攻撃者を想定する',
      blocks: [
        {
          k: 'p',
          text: '前提は **PC とタブレットが同じ LAN にあり、その LAN に信頼できない端末があり得る** ということです。インターネットにはどのポートも開かず、UPnP も使いません。',
        },
        {
          k: 'table',
          head: ['脅威', '防御', '試験'],
          rows: [
            ['同じ Wi‑Fi の未承認端末', 'TLS + SPKI 固定、デバイストークン（サーバーは HMAC-SHA256 ハッシュのみ保存）、1 回限り QR nonce', 'T004, T008'],
            ['偽の mDNS サーバー', '住所候補にすぎない。pin・hostId の不一致は TLS 段階で拒否', 'T009'],
            ['QR の再利用・総当たり', '120 秒で失効、原子的に 1 回消費、IP ごと 10 回/分 + 全体制限、PC 承認必須、短期コード 50-bit', 'T006, T007'],
            ['重複・再生コマンド', 'requestId 台帳 UNIQUE、revision 検査、危険作業の再実行禁止、オフライン時は積まない', 'T046, T047, T028'],
            ['任意コマンドの実行', 'シェルエンドポイントなし、登録済み tileId のみ、構造化 argv・timeout、URL scheme 許可リスト', 'T092'],
            ['悪意あるプロファイル', 'zip-slip・絶対パス・シンボリック・圧縮爆弾を拒否、チェックサム、読み込んだスクリプト・電源・ルールは無効、SVG スクリプト拒否', 'T081, T080'],
            ['過負荷・遅いクライアント', '64 KiB、毎秒 60 個、セッション 4 個、キュー上限（超過で終了）、ヘッダー 15 秒', 'T092'],
            ['資格情報の漏えい', 'DPAPI、Android Keystore AES-GCM、ログのマスク、バックアップからハッシュ・OBS パスワードを除去、httpToken はメモリのみ', 'T091, T079'],
            ['ロック画面・権限昇格', 'エンジンは asInvoker、ロック/セキュアデスクトップへの入力拒否、UIPI 検出、UAC 回避なし、センサー補助は読み取り専用', 'T048, T082'],
            ['端末の紛失', 'PC から即時取消：ハッシュ削除 + セッション終了 + DEVICE_REVOKED', 'T010'],
          ],
        },
        { k: 'h3', text: '証明書の固定（pinning）' },
        {
          k: 'ul',
          items: [
            'PC は ECDSA P-256 の自己署名証明書を作り、秘密鍵を DPAPI で保護します。',
            'QR には `spkiSha256 = base64(SHA-256(SubjectPublicKeyInfo))` が入ります。',
            'タブレットの `PinnedTrustManager` がこの値とサーバー証明書を比べ、違えば **TLS ハンドシェイクを拒否** します。',
            'PC を再インストール・初期化してキーが変わると「PC のセキュリティキーが違います」と表示されます。警告を無視せず、自分の PC が変わった場合にのみ再ペアリングしてください。',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '残存リスク',
          text: 'コード署名がないため SmartScreen の警告が出ることがあります。同じ LAN の誰でも WOL マジックパケットを送れます（WOL の性質）。相互 TLS ではないため、サーバーキーが漏れると（すでに PC が掌握された状況）固定が無効になり得ます。セキュリティの問題は公開 issue ではなく[非公開の報告](https://github.com/traydev0328/tray-control-deck/security/advisories/new)でお知らせください。',
        },
        {
          k: 'links',
          items: [
            { label: '脅威モデル原文', href: DOC_LINKS.threatModel, note: 'docs/threat-model.md' },
            { label: 'セキュリティポリシー', href: DOC_LINKS.security, note: 'SECURITY.md' },
          ],
        },
      ],
    },
    {
      id: 'limitations',
      title: '既知の制限',
      summary: '実装済み ≠ 実機で検証済み',
      blocks: [
        {
          k: 'note',
          tone: 'warn',
          title: '検証環境の限界（最重要）',
          text: 'このビルドは Linux のクラウドコンテナで開発・ビルドしました。実際の Windows 11 PC、Galaxy Tab S6 Lite、ルーター環境で実行したことはありません。Android エミュレーターは KVM がなく実行不可、Wine はコンテナで異常終了しました。性能値（RTT 20 ms、60 FPS、CPU 2%、RAM 250 MiB、24 時間）は **測定していません。** ループバック RTT ≈ 2.5 ms は LAN の性能ではありません。',
        },
        {
          k: 'table',
          head: ['機能', '状態', '理由 / 代替'],
          rows: [
            ['CPU パッケージ温度・電力・電圧、ボードファン', '条件付き', '管理者権限 + センサー補助。LHM 0.9.5+ は CPU センサーに別ドライバー（PawnIO）が必要な場合があり、自動では入れません'],
            ['ゲーム FPS/フレームタイム', '条件付き', 'PresentMon の ETW アクセスに管理者または Performance Log Users が必要な場合あり。失敗時は「権限が必要」'],
            ['NVIDIA GPU 詳細（NVML）', '条件付き', 'NVIDIA ドライバーが必要。GeForce では一部項目が未対応で、項目ごとに「未対応」と表示'],
            ['外付けモニターの明るさ', '条件付き', 'DDC/CI 対応モニター。ノート PC のパネルは WMI。モニターオフは全モニターのみ'],
            ['SMART/ディスクの健康', '一部', 'LHM のストレージセンサーが提供する項目のみ。USB ブリッジ越しの HDD は読めない場合あり'],
            ['Wi‑Fi 信号強度', '未実装', 'センサーカタログにない'],
            ['Wake-on-LAN', '条件付き', 'BIOS/NIC/高速スタートアップ/ErP の設定に依存。Wi‑Fi WOL・インターネット越しの WOL は範囲外'],
            ['Wi‑Fi Direct', '未提供', '実機の互換性が証明されたときだけ公開。同一 LAN 接続のみ対応'],
            ['オーディオ出力デバイスの切り替え', '代替', '公式 API がないため Windows のサウンド設定を開きます'],
            ['YouTube/Spotify', '範囲限定', '公式 Web/アプリを開き、再生操作は GSMTC が対応するときだけ'],
            ['タブレットの同時映像デコード', '制限', '同時 2 本。HEVC/AV1 は端末のデコーダーにより不可'],
          ],
        },
        { k: 'h3', text: '設計上の代替（ADR）' },
        {
          k: 'ul',
          items: [
            'Room → 原子的ファイルキャッシュ：ハッシュ検証 → 一時ファイル → rename。以前の revision を保持。',
            'Android マルチモジュール → 単一モジュール + パッケージ境界（protocol/net/data/web）。',
            'Inno Setup → NSIS 3：Linux で再現できるビルド。',
            '自動化ルール・マクロはプロファイル revision に含め、適用・ロールバック・書き出しを一貫させます。',
          ],
        },
        { k: 'h3', text: 'v1.1 HTML UI に関して' },
        {
          k: 'ul',
          items: [
            'タブレット画面は HTML（WebView）です。映像タイル・背景映像は Android System WebView の `<video>` で再生するため、対応コーデックは WebView のバージョンに従います（H.264/AAC MP4 推奨）。',
            'Studio は HTML（WebView2）です。Windows 11 と多くの Windows 10 には WebView2 ランタイムが含まれ、なければクラシック WPF で自動起動します（`--classic` で強制可能）。',
            '2 つの HTML UI のプレビューは Chromium でモックデータを描画したものです。実際の WebView/WebView2・実際のエンジンデータでの動作は実機確認が必要です。',
          ],
        },
        {
          k: 'links',
          items: [
            { label: 'テストレポート（T001–T095）', href: DOC_LINKS.testReport, note: 'evidence/TEST_REPORT.md' },
            { label: '既知の制限 原文', href: DOC_LINKS.limitations, note: 'docs/KNOWN_LIMITATIONS.md' },
          ],
        },
      ],
    },
    {
      id: 'build',
      title: 'ビルドとコントリビュート',
      summary: 'ツール · コマンド · 手順',
      blocks: [
        {
          k: 'table',
          head: ['ツール', 'バージョン'],
          rows: [
            ['.NET SDK', '10.0.x（検証：10.0.404、ランタイム 10.0.15）'],
            ['JDK', '17 以上（検証：OpenJDK 21）'],
            ['Android SDK', 'platform 36、build-tools 36.0.0'],
            ['NSIS', '3（`makensis`）'],
          ],
        },
        {
          k: 'code',
          title: 'Linux/macOS — 実際のリリースビルド',
          text: `scripts/build-all.sh\n# dotnet test(57) → win-x64 self-contained publish → NSIS\n# → Android test/lint/assembleRelease → Kotlin↔.NET 相互運用\n# → dist/SHA256SUMS.txt`,
        },
        {
          k: 'code',
          title: 'Windows',
          text: `.\\scripts\\test-all.ps1\n.\\scripts\\build-windows.ps1 -Configuration Release -Runtime win-x64\n.\\scripts\\build-android.ps1\n.\\scripts\\package.ps1\n.\\scripts\\verify-release.ps1`,
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'APK 署名キー',
          text: 'リリース署名には `signing/keystore.properties` と `signing/tray-release.jks` が必要で、リポジトリには含まれません。キーを失うと同じアプリとして更新できなくなります。新しいキーで既存のインストールを上書きしないでください。',
        },
        { k: 'h3', text: '自動テストの現状' },
        {
          k: 'table',
          head: ['区分', '結果', '証跡'],
          rows: [
            ['.NET xUnit', '260 / 260', '`evidence/logs/dotnet-tests.txt`'],
            ['Android JVM', '10 / 10', '`evidence/logs/TEST-com.tray.controldeck.ProtocolTest.xml`'],
            ['Android lint(release)', 'エラー 0 / 警告 28', '`evidence/logs/android-lint-release.xml`'],
            ['相互運用', '1 / 1（`INTEROP OK`）', '`evidence/logs/interop-android-vs-dotnet.txt`'],
            ['実機', '未実施', '`evidence/TEST_REPORT.md`'],
          ],
        },
        {
          k: 'links',
          items: [
            { label: 'コントリビュート案内', href: DOC_LINKS.contributing, note: 'CONTRIBUTING.md' },
            { label: '行動規範', href: DOC_LINKS.codeOfConduct, note: 'CODE_OF_CONDUCT.md' },
            { label: 'セキュリティポリシー', href: DOC_LINKS.security, note: 'SECURITY.md' },
            { label: 'ライセンス（MIT）', href: `${DOC_LINKS.readmeKo.replace('/docs/README_KO.md', '/LICENSE')}`, note: 'LICENSE' },
          ],
        },
      ],
    },
  ],
};
