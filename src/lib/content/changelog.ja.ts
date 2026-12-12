import type { ChangelogContent } from './changelog';

export const ja: ChangelogContent = {
  title: '変更履歴',
  lead: 'バージョンごとの変更と設計判断（ADR）。検証していない動作は完了として書きません。',
  releasesLabel: 'リリース',
  adrLabel: '設計判断記録（ADR）',
  artifactsLabel: 'SHA-256 チェックサム',
  releases: [
    {
      version: '2.2.1',
      date: '2026-12-12',
      title: 'QR 接続・無限エラーの修正 — E2EE スイート交渉',
      status: 'リリース済み · インストーラー 8 種 · OTA バンドル 2.2.1 · 全ソース ZIP · SHA256SUMS.txt · versionCode 15 · 最小ネイティブ 2.2.1',
      summary:
        'v2.2.0 で QR 接続した Android アプリがつながらず、「エンドツーエンド暗号化のネゴシエーションに失敗しました」と「PC で外部リモート接続がオフです」が際限なく積み上がる不具合を修正しました。エンジンが自身の既定スイート（X25519）の名前だけで暗号化の意思を判断していたため、P-256 しか使えない Android を平文端末と誤認し、E2EE ソルトを渡したままアプリが始めたハンドシェイクを拒否していました。再接続ごとにバックオフを初期化し、同じトーストを無条件に出す構造が重なり、無限ループになっていました。',
      groups: [
        {
          title: '修正内容',
          items: [
            'hello の提案から対応スイート（X25519・P-256）を交渉し、E2EE ソルトは対応スイートを提示した端末にのみ渡します。`e2ee.ready` とリモート状態も実際に交渉したスイートを報告します。',
            'E2EE 拒否は再試行不可としてループを停止し、20 秒以上維持したセッションだけがバックオフを初期化します。同一トーストは 10 秒に一度、`remote.state` は値が変わったときだけ表示します。',
            '回帰テスト 4 件を追加（P-256 のみの端末が実 TLS でハンドシェイクを完了し暗号化 ping/pong まで通る、平文 LAN 端末はソルトなしで正常、未知スイートのみの提案は暗号化扱いにしない）。',
          ],
        },
      ],
    },
    {
      version: '2.2.0',
      date: '2026-12-02',
      title: '外部からのリモート操作 — P2P・アカウント不要トンネル・エンドツーエンド暗号化',
      status: '公開済み · インストーラー 8 種 · OTA バンドル 2.2.0 · 全ソース ZIP · SHA256SUMS.txt · versionCode 14 · 最小ネイティブ 2.2.0',
      summary:
        '自宅で起動したままの PC を外から操作できます。中央サーバーはありません — 開発者が運用する中継サーバーもログインサーバーもありません。P2P は公開 STUN と QR 招待で、トンネルはアカウント不要の Cloudflare Quick Tunnel で接続し、すべての命令は PC とデッキの間でエンドツーエンド暗号化されます（トンネル提供者も内容を見られません）。暗号は X25519（直接実装、P-256 代替スイート）→ HKDF-SHA256 → AES-256-GCM。ハンドシェイクはペアリング秘密で署名した双方向証明なので中間者・ダウングレードは入れず、両画面の 8 桁確認コードと 26 文字の鍵指紋で目視照合できます。Android は versionCode 14 / versionName 2.2.0、OTA バンドルは最小ネイティブ 2.2.0 です（トンネルと E2EE はネイティブにあるため、2.1.x のアプリは新しいインストーラーで一度入れ替える必要があります）。',
      groups: [
        {
          title: '新機能 — リモートアクセス',
          items: [
            '**リモートアクセスカード（Studio → 接続・端末）** — オン/オフ、トンネル状態・公開アドレス・QR、1 回限りで失効する P2P 招待 QR、NAT 判定（コーン型・対称型・ブロック）、セッションごとのリンクバッジ（LAN 直接 · P2P 暗号化 · トンネル暗号化）、E2EE 確認コード。',
            '**エンドツーエンド暗号化** — 方向別の鍵、4 バイト接頭辞 + 8 バイトカウンター nonce、128 フレームの再送ウィンドウ。再送・改変・ダウングレードを拒否し、確認コードが一致しない場合は接続を切ります。',
            '**トンネル** — `cloudflared` Quick Tunnel をエンジンが子プロセスとして管理します：バイナリ探索・起動・公開アドレスの解析・準備確認・30 秒監視・指数バックオフ再起動（最大 5 回）・終了時の後始末。ない場合は `missing` と正直に表示し、入手先を案内します。',
            '**P2P** — 公開 STUN で公開マッピングを取得して QR 招待を作り、デッキが UDP ホールパンチングした後、独自の信頼層（分割・順序番号・累積 ACK・再送、HMAC 認証制御パケット）の上に E2EE フレームを載せます。招待は 1 回限りで失効します。',
            '**リモート節約モード** — リモートセッションは自動でミニビュー 5fps・45%・640px に下がり、デッキには 🔒 リンクバッジと確認コードシートが表示されます。',
          ],
        },
        {
          title: '検証',
          items: [
            '全 .NET テスト **315/315** 通過（既存 276 + 新規 39）— E2EE 往復・再送ウィンドウ・改変拒否、トンネルの不透明性（アドレスや引数に秘密が漏れない）、P2P セッション交渉、LAN→P2P→トンネルの切替と節約モード。',
            'C#↔JS の E2EE 相互運用 18/18 — ブラウザのウェブデッキが C# と同じ鍵・nonce で暗号化・復号します。',
            'Studio の接続画面とウェブデッキを実 Chromium で描画し、24 画面・JS エラー 0 件を確認。i18n キー 61 個を 4 言語に追加しました。',
            'v2.1.1 のセキュリティ修正 5 件（パス脱出・`/api/studio` トークン+CSRF・profile.edit 注入・import 無害化・smarthome トークン）はそのまま維持され、回帰テストも含まれます。',
          ],
        },
        {
          title: '動作範囲（正直な区分）',
          items: [
            'Windows エンジン・Studio・Linux/macOS ホスト・Android アプリはこのリリースのコードでビルドされます。Android の P2P クライアントは今回含まれません — Android は **LAN 直接 + トンネル（E2EE）** でリモート操作し、P2P は PC（Windows）側で動作します。',
            'この開発環境では実際の Windows `cloudflared.exe`、実際の Android 端末、対称型 NAT の通過を試せませんでした。トンネルマネージャーは偽の子プロセスで、P2P はループバック + 15% 損失シミュレーションで検証しています。',
            'リモート経路の性能（RTT・フレームレート）は測定していません — 実際の回線での確認が必要です。',
            'Windows インストーラーと APK は署名がないため、SmartScreen の警告が出る場合があります。',
          ],
        },
      ],
    },
    {
      version: '2.1.1',
      date: '2026-11-30',
      title: 'セキュリティ修正 5 件 — Verba et Acta の報告',
      status: '公開済み · インストーラー 8 種 · OTA バンドル 2.1.1 · 全ソース ZIP · SHA256SUMS.txt · versionCode 13 · 最小ネイティブ 2.1.1',
      summary:
        '外部セキュリティ監査 Verba et Acta の非公開報告 5 件をすべて修正したパッチリリースです。新機能はなく、インストーラー 8 種と OTA バンドルは v2.1.0 と同じ機能にセキュリティ修正だけを加えたものです。① /deck·/studio 静的パスの認証なしの任意ファイル読み取り（ルート・UNC・エンコード・シンボリックリンク回避）② /api/studio の認証・CSRF 不在（クロスサイト送信や DNS リバインディングでホスト上のプログラム実行が可能）③ ペアリング済み端末の profile.edit によるプログラム実行の注入 ④ 取り込んだデッキ・バックアップ・プリセットの実行アクションと自動化が有効なまま入ってしまう問題 ⑤ smarthome.ha が保存済みの Home Assistant トークンをプロファイル指定の任意 URL へ送る問題です。プロトコル v1 はそのままで、既存のペアリング・デッキ・設定は移行なしで動作します。Android は versionCode 13 / versionName 2.1.1、OTA バンドルは最小ネイティブ 2.1.1 です。',
      groups: [
        {
          title: '修正した 5 件',
          items: [
            '**High · /deck・/studio の任意ファイル読み取り** — `PathGuard.ResolveUnderRoot` は相対パスのみを受け付け（ルート・ドライブ・UNC・`..`・残った `%` エンコードは拒否）、正規化したパスが配信フォルダ内にあることを要求し、構成要素ごとにシンボリックリンクを解決（`RealPath`）して外を指すなら 404 にします。404 はリクエストのパスを返しません。',
            '**High · /api/studio の認証（GHSA-fh2c-vcjp-wrmf）** — 起動ごとに新しく作る 32 バイトの Studio トークン（ディスクには書きません）を `/studio/` の応答の meta タグと `HttpOnly; SameSite=Strict` クッキーで渡し、すべてのリクエストがループバック接続・Host（この PC 名/ループバック/LAN IP + ポート）・トークン（定時間比較）・Origin/Referer の四条件をすべて満たす必要があります。JSON でない本文は 415 で拒否します。',
            '**High · ペアリング端末の profile.edit（GHSA-8275-4jj2-3g5q）** — PC がすでに承認した実行アクション（型 + 引数指紋）だけを残し、新しく増えたものや引数が変わった `script.run`・`app.launch`・`url.open`・`net.*`・`smarthome.ha` などは無効のまま `requiresReview` で保存します。端末が送ったルールも指紋が違えば無効になり、マクロに直接埋め込まれた実行ステップは削除され、タブレットには `review[]` の理由が表示されます。',
            '**High · 取り込んだデッキ・バックアップ・プリセット（GHSA-h4w9-3j3q-g597）** — `.traydeck`、デッキバックアップ、コミュニティプリセット、共有コード・マーケットの四経路がすべて同じ無害化処理を通り、実行アクションは無効 + `requiresReview`、自動化ルールは `enabled=false`·`needsReview=true` で入ります。Studio で人が確認するまで何も実行されません。',
            '**Moderate · smarthome.ha のトークン送信（GHSA-g4vg-5m3q-jh2x）** — 保存済みトークンは `ha.token` キーのときだけ読み、Studio で設定した `ha.url` と scheme・host・port・パス接頭辞が一致するときだけ要求し、実際の要求は常に設定したアドレスへ送ります。リダイレクトを追わないため、3xx が Authorization ヘッダーを他の場所に運ぶことはありません。',
          ],
        },
        {
          title: '検証とパッケージ',
          items: [
            'セキュリティ回帰テスト 16 件（`DeckV211SecurityTests`）— 12 通りのパス脱出形と実 HTTPS のシンボリックリンク脱出、トークン/Origin/Host/Referer/Content-Type の強制、プログラム注入編集と承認維持、`.traydeck`・バックアップ・プリセットの無害化、Home Assistant の悪意あるサーバー（リクエスト 0 バイト）と 302 不追跡。',
            '全 .NET テスト 276/276 通過（既存 260 + セキュリティ 16）、i18n 2,639 キー × 4 言語、ウェブバンドル `--check`（89 ファイル）、Studio トークンの実ブラウザ確認（トークンなし呼び出し 0 件、JS エラー 0）。',
            '**実機（Windows PC・タブレット）での検証はこの環境では行っていません。** Windows インストーラーはコード署名がないため SmartScreen の警告が出る場合があります。',
            'プロトコル v1 はそのままで、既存のペアリング・デッキ・設定は移行なしで動作します。',
          ],
        },
      ],
    },
    {
      version: '2.1.0',
      date: '2026-11-29',
      title: '声・動き・ファイル・配信 — そして自らビルドする PC',
      status: '公開済み · アセット 11 種（インストーラー 8 · OTA バンドル 2.1.0 · 全ソース ZIP · SHA256SUMS.txt）· versionCode 12 · 最小ネイティブ 2.1.0',
      summary:
        'v2.0.0 以来はじめてインストーラー 8 種（Setup 2・APK 4・Linux/macOS ホスト 2）も一緒に出たリリースです。音声コマンド、ジャイロエアマウスとレーザーポインター、リモートファイルエクスプローラーと PC ロック、デッキプリセットマーケット、スタンバイデスクダッシュボード、ゲームスキルのクールダウン、OBS コントロールセンター、1×1・2×1・1×2・2×2 のボタン結合エディター、充電・バッテリー自動トリガーの 9 機能を追加しました。さらに PC が自分のソースを取得してビルド・差し替え・再起動する SelfBuildUpdater、不足する .NET SDK・JDK 17・Android SDK の自動インストール、スマホのアプリ内 APK 更新、OTA ダウンロードのファイルロック修正が入っています。バンドルは tray-deck-web-bundle-2.1.0.zip（89 ファイル・878,343 バイト・最小ネイティブ 2.1.0）、Android は versionCode 12 / versionName 2.1.0 です。',
      groups: [
        {
          title: '新しい 9 画面',
          items: [
            '**音声コマンド** — プッシュトゥトーク・連続聞き取りで「録画開始」「ミュート」「次のスライド」と言うと、割り当てたボタンやマクロが実行されます。フレーズはプロファイルに保存され、マイクは端末内だけで使います。',
            '**ジャイロエアマウス・レーザー** — 端末を傾けて PC のポインターを動かし（感度・デッドゾーン・原点リセット）、発表用の赤いレーザー点を PC 画面の最前面に出します（クリック透過）。',
            '**リモートファイルエクスプローラー・PC ロック** — PC のホーム・ドキュメント・ダウンロード・ドライブをフォルダごとに閲覧し、PC で開くか端末へ保存（24MB のチャンク転送）、ワンタップでロック。`..` によるパス脱出は拒否します。',
            '**デッキプリセットマーケット** — ゲーム・配信・動画編集・コーディング・プレゼン・勉強・音楽・スマートホームの 8 種を検索・プレビューして、統合または上書きで適用。自分のデッキは `TRD1.` 共有コードや QR で書き出します。',
            '**スタンバイダッシュボード・クールダウン・OBS・結合エディター・充電トリガー** — フリップ/モダン時計とポモドーロ、スキルのクールダウンリング（終了 5 秒前に振動と音）、OBS 28+ WebSocket の配信・録画・シーン・ミュート、1×1・2×1・1×2・2×2 の結合とドラッグ配置、充電器・バッテリー・画面状態のルール。',
          ],
        },
        {
          title: '動作範囲（正直な区分）',
          items: [
            'PC と通信する 5 画面（音声実行・エアマウス/レーザー・ファイルエクスプローラー/PC ロック・プリセットの入出力・OBS）は v2.1 ネイティブの `live` ブリッジを使います。アプリやエンジンが v2.0.0 の場合、画面は開きますが「アプリ v2.1 以上が必要」と案内します。',
            '端末内で動く画面 — スタンバイ時計とポモドーロ、クールダウンのローカルタイマー、結合エディター、充電・バッテリーのルール、端末内の音声マッチング — は v2.0.0 のアプリでも今すぐ動作します。',
            '`build-web-bundle.py --check` が v2.1.0 のソースと一致（89 ファイル）し、`bundle.json` は version 2.1.0・minNativeVersion 2.1.0 です。GitHub のアセット digest はローカルの SHA-256 と一致し、公開 URL から再ダウンロードして `sha256sum` で再確認しました。',
            '**実機（Windows PC・タブレット）での検証はしていません** — 音声認識の品質、ジャイロの感度、レーザーオーバーレイ、OBS の実接続、ファイル保存は実機での確認が必要です。',
          ],
        },
      ],
      artifacts: [
        { name: 'tray-deck-web-bundle-2.1.0.zip', sha: '916498c4fe98c77000f6041d8aa1164f1ba785ccd4b4264f7f21579faab39d42' },
        { name: 'SHA256SUMS.txt', sha: 'fa2c0763897b3ee20e4b650f691f134d0ed5d7e6b545b1d6a695a8534793d788' },
      ],
    },
    {
      version: '2.0.0',
      date: '2026-11-29',
      title: 'PC を手の中へ — PC ライブ画面 9 種とペアリング前の OTA 確認',
      status: '公開済み · アセット 11 種（インストーラー 8・OTA バンドル 2.0.0・全ソース ZIP・SHA256SUMS.txt）· versionCode 11',
      summary:
        'PC で使う画面を大きく増やしたリリースです。前面アプリへの自動切り替え、クリップボードと画像の双方向、アプリ別のリアルタイム音量ミキサー、トラックパッドとワイヤレスキーボード、PC 画面のミニビュー、ワンタップおやすみ、Wake-on-LAN、ゲーミング計器、プラグイン SDK を追加し、ペアリング画面には PC なしでも画面更新を確認できる OTA カードを入れました。v1.7.0 のウェブバンドル 12 機能（Adaptive FX・自動プロファイル・タイピング記録マクロ・オーディオデック・リモートデック・PPT リモートなど）も同じ画面に含まれます。versionCode は 11、OTA バンドルは tray-deck-web-bundle-2.0.0.zip（82 ファイル・最小ネイティブ 2.0.0）です。',
      groups: [
        {
          title: '新しい画面（エンジンが PC 上で実行）',
          items: [
            '**前面アプリへの自動切り替え** — エンジンが 400ms ごとにアクティブウィンドウを読み `foreground.state` を送り、デックはキーワード規則に合うページへスライドします。固定（PIN）したページは変わりません。',
            '**クリップボードと画像の双方向** — テキスト 64KB・画像 4MB まで双方向に。受け取ったテキストは端末のクリップボードにも入ります。他のアプリがクリップボードを使用中なら最大 6 回再試行し、失敗理由を表示します。',
            '**アプリ別ミキサー · トラックパッドとキーボード · 画面ミニビュー** — Windows から読み直した実際の音量、1 本指の移動と 2 本指のスクロール・右クリック・ドラッグ、1〜15fps の画面プレビュー。ロック画面ではピクセルを送りません。',
            '**ワンタップおやすみ · Wake-on-LAN · ゲーミング計器 · プラグイン SDK** — ミュート・モニター電源オフ・ロック・終了予約を一度に、マジックパケットで PC を起動（起動確認は認証再接続のみ）、6 計器とフレームタイムグラフ、`plugins/<id>/plugin.json` 1 フォルダでボタン追加。',
          ],
        },
        {
          title: 'ペアリング前の OTA 確認',
          items: [
            'ペアリング画面にアプリ・画面のバージョン、確認ボタン、受け取れるバンドルのバージョンとサイズ、進行状況付きの「今すぐ適用」、ウェブサイトとリリースノートへのリンクを追加しました。PC がなくても最新画面を先に取得できます。',
            'バンドルは SHA-256 が一致したときだけ適用され、新しい画面が 3 秒以内に表示されない場合は以前の画面へ自動でロールバックします。`minNativeVersion 2.1.0` より古いアプリにはバンドルの代わりに新しいインストーラーを案内します。',
          ],
        },
        {
          title: 'ビルドと検証（正直な区分）',
          items: [
            'GitHub Actions `release-build` #18（実行 46208202270）がコミット `9e9b849` から Windows NSIS 2 種・Linux・macOS・Android APK 4 種・OTA バンドルをビルドし、i18n ゲート・C# テスト・ヘッドレス Chromium 24 画面・Android lint/テスト・バンドル `--check` がすべて通りました。',
            'ローカルでも Roslyn でコンパイルし **C# テスト 173 件すべて合格**、Playwright の v2.0.0 18+6 画面と v1.6.0 回帰 16 画面で JS エラー 0 を確認しました。',
            '**実機（Windows PC・タブレット）での試験はしていません** — クリップボード・キャプチャ・SendInput・Core Audio は実機での確認が必要です。APK はリリースキーの秘密値がないため **debug キーでテスト署名**され、Windows インストーラーは未署名のため SmartScreen の警告が出る場合があります。',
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
      title: '初回起動の言語選択を修正 · WebView の内部再読み込みを許可（パッチ）',
      status: '公開済み · アセット 11 種（インストーラー 8・OTA バンドル・全ソース ZIP・SHA256SUMS.txt）',
      summary:
        'v1.6.0 でタブレット・スマートフォン版を初めて起動し言語を選んだあと、画面が空のままになる不具合を直しました。選択を先に保存してその場でアプリ画面を開始し、Android の WebView は自身のオリジン（appassets.androidplatform.net）への移動・再読み込みだけを許可して外部 URL は引き続き遮断します。versionCode は 8、OTA バンドルは tray-deck-web-bundle-1.6.1.zip（最小ネイティブ 1.6.1）です。',
      groups: [
        {
          title: '修正内容',
          items: [
            '**初回起動の言語選択** — 言語を選ぶと `localStorage` とエンジン（`setPref`）に先に保存し、モーダルを閉じてその場でアプリを開始します（`bootAfterLanguage()`）。同じ言語を選び直しても、別の言語を選んでも WebView の再読み込みに依存しません。',
            '**Android WebView の内部移動** — `WebDeck.kt` の `shouldOverrideUrlLoading` が同じ ORIGIN（`https://appassets.androidplatform.net`）への移動・再読み込みだけを許可し、外部 URL はこれまで通り遮断します。言語切り替え後に画面が空だった原因です。',
            '**Android versionCode 8 · versionName 1.6.1** — v1.6.0（コード 7）の上にそのまま上書きインストールされます（パッケージ・署名は同一）。',
          ],
        },
        {
          title: 'ビルド・検証',
          items: [
            'すべてのバイナリをひとつのコミット（`1d1e017`）から GitHub Actions `release-build` #16 でまとめてビルドしました — Windows（NSIS 2 種）、Linux、macOS、Android（タブレット・スマートフォン × 韓国語・English）、OTA バンドル。',
            '同じ実行でゲート通過：4 言語カタログ（`i18n`）、C# ユニットテスト、ヘッドレス Chromium の UI 検証、Android lint・ユニットテスト、OTA バンドル `--check`。',
            'インストーラー 8 種・OTA バンドル・`SHA256SUMS.txt` は、ワークフローが生成したチェックサムと一致することをダウンロードして再確認しました。',
            'OTA バンドル `tray-deck-web-bundle-1.6.1.zip`（78 ファイル）は `minNativeVersion 1.6.1` です — v1.6.0 のネイティブにはバンドルを配信せず、インストーラーの入れ替えだけを案内します。',
            'APK はリリースキーストアのシークレットがないためデバッグキーでテスト署名されており、S23 Ultra・タブレットの実機インストール検証はまだ行っていません。',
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
        { name: 'tray-deck-web-bundle-1.6.1.zip', sha: '04b8957772a39697b52941a1b9ab67c45f9740edf310b4de7a7f51824e98e75a', note: 'OTA Web バンドル（78 ファイル）' },
        { name: 'TRAY_Control_Deck_Source_v1.6.1.zip', sha: 'f2d7b66686cd6d0e71ea88f4912dc0f2e5e5382c7c8320464eac703a3a2c1db9', note: '全オープンソースツリー（MIT）' },
        { name: 'SHA256SUMS.txt', sha: 'f8f27fa64e19ca586279db47a1a0eb77b6c17b353a118a455ea045ea1839e720' },
      ],
    },
    {
      version: '1.6.0',
      date: '2026-11-28',
      title: 'OTA Web バンドルのホットアップデート · 10 の新機能',
      status: '公開済み · アセット 11 種（インストーラー 8・OTA バンドル・全ソース ZIP・SHA256SUMS.txt）',
      summary:
        'アプリを再インストールせずに画面・テーマ・言語パック・プリセット・動作カタログを更新する OTA バンドルを追加し、端末ですぐ使える 10 の機能を載せました。Windows（NSIS 2 種）・Linux・macOS・Android（タブレット・スマートフォン × 韓国語・English）の 8 種のインストーラーと OTA バンドル、全ソース ZIP、チェックサムの計 11 種が GitHub Release v1.6.0 に公開されています。',
      groups: [
        {
          title: 'OTA フルソースのホットアップデート',
          items: [
            'APK・インストーラーはネイティブエンジン（ソケット・TLS、ハプティクス、生体認証/PIN、ファイル入出力、WebView コンテナ）だけを持ち、画面・テーマ・言語パック・プリセット・動作カタログはバンドル ZIP（`tray-deck-web-bundle-1.6.0.zip`、78 ファイル）で別に降ります。',
            'SHA-256 を検証 → `bundles/{version}/` に展開 → ポインターを原子的に差し替え → WebView を再読み込み。3 秒以内に新しい画面が正常を報告しなければ自動でロールバックし、`minNativeVersion` が高い場合はアプリの入れ替えだけを案内します（強制なし）。',
            '`GET /api/version` の `ota` ブロックが実際の `bundleUrl`・`size`・`sha256`・`status: available` を返します。',
          ],
        },
        {
          title: '端末ですぐ使える 10 の機能',
          items: [
            '**S23 Ultra 60fps 最適化** — 自動 / 最高画質 / 低負荷。低負荷は `backdrop-filter: blur()` とパーティクルだけを減らし、アニメーションは GPU 合成の経路に残します。',
            '**アプリ内でボタン・マクロを編集** — PC Studio なしでタイルの追加/移動/削除、ラベル・アイコン・強調色・動作の編集。保存は PC エンジンが検証してからリビジョンとしてコミットします。',
            '**サウンド連動テーマ & ボタンごとのカスタムハプティクス** — マイクのレベルとビートでテーマが反応し、ボタンごとに振動パターン（なし・軽く・短く・二回・強く・カチッ・完了・警告）と強さを指定できます。',
            '**デッキのバックアップ・復元** — `.json` または `.traydeck`（ZIP + チェックサム）で書き出し、ワンクリックで復元。チェックサムが違えば拒否します。',
            '**ジェスチャー・長押しのマルチアクション** — タップ・長押し・ダブルタップ・四方向スワイプにそれぞれ別の動作。',
            '**タッチスライダー・ダイヤル** — PC のマスター/アプリ別音量、明るさ、OBS フェーダーを慣性・スナップ・ティック付きで。',
            '**リアルタイム PC 計器タイル** — CPU・GPU・RAM・ネットワーク・FPS のミニグラフ。値のないセンサーは `0` ではなく `UNSUPPORTED`。',
            '**危険なボタンの生体認証/PIN ロック** — PIN は PBKDF2-SHA256 ハッシュでのみ保存、5 回失敗で 60 秒ロック、ロックされたタイルの実行にはエンジンが `confirmed=true` を要求します。',
            '**コミュニティデッキのプリセットストア** — `/api/presets` または内蔵カタログからゲーム・配信・コーディングのデッキをワンクリックで。取り込んだプリセットは PC が無害化します（`script.run` の除去、高リスク動作の確認強制、ID 再発行）。',
          ],
        },
        {
          title: 'ビルド・検証',
          items: [
            'すべてのバイナリはひとつのコミット（`7b7cdcd`）から GitHub Actions `release-build` #15 で一緒にビルドされました — Windows（NSIS 2 種）、Linux、macOS、Android（タブレット・スマートフォン × 韓国語・English）、OTA バンドル。',
            '同じ実行でゲートを通過：4 言語カタログ（i18n）、C# 単体テスト 150/150、ヘッドレス Chromium の UI 検証、Android lint・単体テスト、OTA バンドルの `--check`。',
            'インストーラー 8 種と OTA バンドルは、ワークフローが作った `SHA256SUMS.txt` とすべて一致することをダウンロード後に再検証しました。',
            'APK はリリースキーストアのシークレットがないためデバッグキーでテスト署名されており、S23 Ultra・タブレットの実機インストール検証はまだ行っていません。',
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
        { name: 'tray-deck-web-bundle-1.6.0.zip', sha: '81d897191df7096c2c2a22efccf33e7cfc7b058b32f1f428853c2d1bec753968' },
        { name: 'TRAY_Control_Deck_Source_v1.6.0.zip', sha: 'bcfa35e535248c7b6bd99667d3f5814d14493295f7227c6c3f973431aa06f5e9' },
        { name: 'SHA256SUMS.txt', sha: '1aab4efc50efe3a7b3d43698c14243754474ec5e997360079aea48c5db4fd5cf' },
      ],
    },
    {
      version: '1.5.0',
      date: '2026-11-28',
      title: 'アプリ内自動更新 · 4 言語 100% · OBS/Discord/メディア連携 · サウンド連動テーマ & ハプティクス',
      status: '公開済み · インストーラー 8 種 + SHA256SUMS.txt + 全ソース ZIP を公開',
      summary:
        'Studio とタブレット・スマートフォンのアプリが自分で新しい版を確認し、インストーラーと SHA-256 を案内します。残っていた韓国語の文言も 4 言語で仕上げました。OBS・Discord・Windows メディアの状態をリアルタイムのタイルにつなぎ、テーマが PC の音に反応し、タッチに手触りを加えます。Windows・タブレット・スマートフォン各 2 種と Linux・macOS ホストまで 8 種のインストーラーが GitHub Release v1.5.0 に公開され、iPhone/iPad は Web デッキ PWA で使います。',
      groups: [
        {
          title: 'アプリ内自動更新',
          items: [
            'Studio とタブレット・スマートフォンのアプリが `https://tray-control-deck.pages.dev/api/version` を照会して新しい版を確認し、バナー・モーダルで知らせます。',
            '韓国語の既定版・English 版・Windows・タブレット・スマートフォンを区別して適切なファイルと SHA-256 を案内し、ダウンロードしたファイルのハッシュを照合してからインストール案内を出します。',
            'オフラインや API が応答しないときは何も表示せず静かに進みます — 確認の失敗がアプリの動作を止めません。',
            'API はファイルがまだない場合 `status: pending` と答え、リリースページだけを知らせます。存在しないファイルの直リンクや推測ハッシュは作りません。',
          ],
        },
        {
          title: '多言語 100%（ko · en · ja · zh-CN）',
          items: [
            '`docs/KNOWN_LIMITATIONS.md` に残っていた韓国語の領域をすべて翻訳します：トレイメニュー・バルーン通知、プロフィール検証のエラー、天気の説明、テーマパックのエラー、センサー補助の案内、クラシック WPF の代替画面、Android 接続診断の文言。',
            '日本語では 接続中（接続中）と 接続済み（接続済み）を区別して表示します。',
            '新しい文言も `i18n/{ko,en,ja,zh-CN}.json` カタログに登録し、`scripts/i18n-build.py`・`i18n-check.py` の 6/6 検査を維持します。',
          ],
        },
        {
          title: 'OBS · Discord · メディアのリアルタイム連携',
          items: [
            'OBS WebSocket v5：現在のシーン、配信・録画の開始/停止、ソースのミュート状態を読み取ってタイルに表示し、操作します。',
            'Discord：ミュート・デフンの状態を読み取って表示し、タイルからすぐ切り替えます。',
            'Windows メディア（SMTC）：再生・一時停止と曲・アーティスト情報をタイルとマクロフローにつなぎます。',
            'Studio エディターとマクロフローから新しい状態・アクションをそのまま選べます。',
          ],
        },
        {
          title: 'サウンド連動テーマ & ハプティクス',
          items: [
            'Windows エンジンが WASAPI ループバックでオーディオのレベル・ピークを低遅延で読み、WebSocket で送ります（スロットリングとオフの切り替えを含む）。',
            '`themes/runtime/themefx.js` のグロー・パルスがビートと音量に反応し、テーマスタジオのプレビューで強さを調整します。',
            'Android はボタンのタップ・長押し・マクロ完了にハプティクス（`HapticFeedbackConstants`/`VibrationEffect`）を返し、設定で切れます。',
          ],
        },
        {
          title: 'ビルド・配布',
          items: [
            'GitHub Actions で Windows（.NET 10 + NSIS）・Android（JDK 17 + SDK 36）・Linux（x64）・macOS（arm64）のリリースをビルドし、**8 種のインストーラー** と `SHA256SUMS.txt` を作ります。',
            '署名キーのない CI ではテスト署名でビルドし、未署名・テスト署名の別を結果に明記します。',
            '8 種すべてが GitHub Release `v1.5.0` に公開され、`SHA256SUMS.txt` も 8 種基準で作り直しました。ダウンロードページと `/api/version` は同じ実際のサイズ・SHA-256 をそのまま示します。',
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
        { name: 'TRAY_Control_Deck_Source_v1.5.0.zip', sha: '77dc916aadeee6912353b152add60f3740eec8a9cca603b43575c3ad7381097c', note: 'オープンソース全ソース（MIT）' },
      ],
    },
    {
      version: '1.4.0',
      date: '2026-11-28',
      title: '4 言語（ko·en·ja·zh-CN）· 初回起動の言語選択',
      status: 'ソース完成 · インストーラー未配布',
      summary:
        'プログラム全体を韓国語・English・日本語・中文で使えるようにし、インストールと初回起動で言語を選べるようにしました。文言カタログ 1,395 キーを 4 言語に合わせ、描画検査まで終えましたが、この環境にビルドツールと署名キーがないためインストーラー 6 種は作れませんでした — v1.5.0 のリリースでまとめて配布します。',
      groups: [
        {
          title: '言語',
          items: [
            '対応言語 4 つ：韓国語（ko）· English（en）· 日本語（ja）· 中文（zh-CN）。言語ファイルは `i18n/{ko,en,ja,zh-CN}.json` です。',
            '言語の決定順：ユーザーが選んだ言語 → OS 言語（Windows UI 言語 / Android システムロケール）→ 英語。',
            'インストーラー（NSIS MUI）と初回起動画面で言語を選び、Studio 設定とタブレット・スマートフォン設定でいつでも変えられます。',
            '韓国語版と English 版は同じアプリです — パッケージ ID・署名キー・versionCode が同じため互いに上書き更新されます（既定言語だけが違います）。',
            '日付・時刻・数値の形式を言語に合わせ（`ko-KR` のハードコードを除去）、英語で長くなったラベルがはみ出さないようボタン・チップの幅を調整しました。',
          ],
        },
        {
          title: '検証したこと',
          items: [
            'カタログ 1,395 キー × 4 言語：キー・補間変数・複数形の一致、未翻訳 0 — `i18n-check.py` PASS。',
            'Studio HTML UI の 13 画面とタブレット・スマートフォンの 4 画面をヘッドレス Chromium で en/ja/zh-CN 描画：DOM のハングル 0 文字、JS エラー 0。スクリーンショットは `evidence/i18n-preview/`。',
            'ソースに画面用のハングルリテラル 0（UI/アプリ JS、C#・Kotlin・NSIS はコメントを除いて走査）。',
          ],
        },
        {
          title: '未完了 · 次の段階',
          items: [
            '`.NET SDK・JDK・Android SDK・makensis` のないコンテナのため、6 種の実ビルドと .NET/Android テストを実行できませんでした。',
            'クラシック WPF の代替画面とエンジンの一部の文言（トレイ・検証・天気・テーマパック・センサー補助）はこの版ではまだ韓国語です — v1.5.0 で仕上げます。',
          ],
        },
      ],
    },
    {
      version: '1.3.0',
      date: '2026-11-28',
      title: 'テーマスタジオ · ウィジェット 5 種 · 性能の安全装置',
      summary:
        'Studio に 36 種ギャラリーのテーマスタジオとマクロのビジュアルエディターを入れ、タブレット・スマートフォンにウィジェットタイル 5 種と 3D チルト・紙吹雪などのアニメーション、FPS による自動性能調整を加えました。',
      groups: [
        {
          title: 'Studio（PC）',
          items: [
            'テーマスタジオ：36 種ギャラリー（マウスを重ねると実際のアニメーション）、検索・タグフィルター、背景効果 24 種・パレット 8 色・オーバーレイ・背景画像/映像、色 11 個、タイル素材 9 種・形 5 種、フォント 6 種、タッチ効果 8 種・待機モーション 6 種・ページ遷移 8 種を編集します。',
            'ランダム生成、JSON の直接編集、複製、`.traytheme` の読み込み・書き出し、現在のページ・すべてのページ・常時表示への適用に対応し、プレビューはタブレットと同じエンジンです。',
            'エディターの道具：グラデーション・枠線・アイコンサイズ・ラベル位置・バッジ、有効状態のスタイル、複数タイルの一括編集、スタイルのコピー/貼り付け、編集履歴、スマートフォンプレビュー。',
            '新しいタイル（タイマー・メモ・天気・カレンダー・写真スライド）と設定 › 天気（Open-Meteo、有効にした場合のみ約 1 km に丸めた座標を送信）。',
          ],
        },
        {
          title: 'タブレット / スマートフォン',
          items: [
            'ウィジェットタイル 5 種（タイマー・メモ・天気・カレンダー・写真スライド）— PC の電源が切れていても動きます。',
            '極上のアニメーション：押した位置へ傾く 3D チルト、長押しのチャージリング、成功の紙吹雪/失敗のグリッチ、ページスプラッシュ、ジャイロ視差、常時表示のシネマティック遷移。',
            '性能の安全装置：実際の FPS・描画時間を測り、最高 → バランス → 省電力 → 静止画へ自動調整し、バッテリー 15% 以下・過熱時は省電力に制限します。設定 › グラフィック品質で現在の FPS を確認します。',
            'タブレット APK のファイル名が `TRAY_Control_Deck_Tablet.apk` に変わりました。パッケージ（`com.tray.controldeck`）はそのままなので既存のインストールに上書き更新されます。',
          ],
        },
        {
          title: 'マクロのビジュアルエディター',
          items: [
            '手順をノードでつなぐフローチャート。条件の真/偽の分岐を並べて示し、繰り返し・グループはコンテナで表します。',
            'ドラッグで順序と分岐位置を変え、ノード間の ＋ で好きな位置に追加します。複製・削除のショートカット、拡大・縮小、フィールドのクイック選択に対応します。',
            '実行中の手順がリアルタイムで光ります — エンジンが macro.state イベントに現在の手順 ID を添えて送ります。',
          ],
        },
        {
          title: '修正 · 配布',
          items: [
            'デバイス接続解除の理由が伝わらないことがあった問題を直しました（受信キャンセルトークンの分離、CPU 負荷状態のテスト 10 回連続通過）。',
            'Android アプリがスライドショーの写真・テーマ背景ファイルを「使っていないファイル」と見なして消すことがあった問題を直しました。',
            '公式の映像テーマパック 8 種（`.traytheme`、1920×1080 H.264 20 秒ループ、CC BY 4.0）は選択ダウンロード項目として別途提供予定で、このリリースには添付していません。',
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
      title: 'テーマエンジン v2 · オリジナルテーマ 36 種',
      summary:
        'スマートフォン専用 APK を追加し、オリジナルテーマ 36 種とアニメーションエンジン themefx、`.traytheme` テーマパックを導入しました。テーマ定義とランタイムは JSON・JS ファイルとして公開し、誰でも変更できます。',
      groups: [
        {
          title: 'アプリ',
          items: [
            'スマートフォン専用 APK `TRAY_Control_Deck_Phone.apk` を追加 — パッケージ `com.tray.controldeck.phone`、アプリ名「TRAY Deck Phone」なのでタブレットアプリとは別アプリとして一緒に入り、ペアリングも別です。',
            'スマートフォンアプリは縦固定で、タイルを 3 列（横向きなら 5 列）に並べ直し、ページは上下にスクロールします。',
            'タブレット APK（`TRAY_Control_Deck.apk`）はパッケージ `com.tray.controldeck` のままなので既存のインストールに上書き更新されます。',
          ],
        },
        {
          title: 'テーマ 36 種',
          items: [
            'すべてオリジナルデザインで、`themes/builtin/*.json` のファイル 1 つがテーマ 1 つです（例：NEON CITY、DIGITAL RAIN、NORTHERN AURORA、SAKURA、MOLTEN CORE、HOLOGRAM、GOLD LUXE、DRAGON FIRE）。',
            '新しい既定プロフィールのページテーマを MIDNIGHT GLASS / FUTURISTIC / NEON CITY / DIGITAL RAIN / GAMER PRO / STORM BREAKER に変えました。既存のプロフィールはそのままです。',
            '適用時に使用中の内蔵テーマの最新定義をリビジョンに一緒に保存し、古いタブレットでも新しいテーマを表示できます。',
          ],
        },
        {
          title: 'themefx エンジン',
          items: [
            '背景効果 24 種（表示中のページだけ実行、FPS・解像度の上限、低電力・過熱時の減速）、タッチ効果 8 種、タイル素材 9 種、形 5 種、待機モーション 6 種、オーバーレイ 6 種、ページ遷移 8 種。',
            'タイルの順次登場、背景のタッチ反応、常時表示にもテーマ効果を適用します。',
          ],
        },
        {
          title: 'テーマパック · 拡張',
          items: [
            '`.traytheme` は複数のテーマと画像・映像をまとめた ZIP です。読み込み・書き出しと、パス巡回・ハッシュ・サイズ・形式の検証に対応します（エンジン IPC `theme.importPack` / `theme.exportPack`）。',
            'JSON Schema と Theme Lab（ブラウザプレビュー）を提供し、未知のフィールドは保持、未知の効果名は警告のうえ既定値で表示します。',
          ],
        },
      ],
    },
    {
      version: '1.1.0',
      date: '2026-11-28',
      title: 'HTML UI 全面刷新',
      summary:
        'Android Player と Windows Studio の画面をローカルの HTML/CSS/JS で作り直しました。エンジンとプロトコルはそのまま（v1）で、今回の中心は画面と配布サイズです。',
      groups: [
        {
          title: 'Android アプリ',
          items: [
            'オーロラ背景、起動アニメーション、ガラスカード、リップル・押し込みのフィードバック、ページスワイプ（ラバーバンド・テーマ別遷移）、タイル登場アニメーション。',
            'センサーのカウントアップ・ゲージ・スパークライン、メディアのレコード回転・イコライザー、常時表示（焼き付き移動・夜間の明るさ）。',
            'ペアリング画面の再設計（QR スキャン / 手動接続 / 手順表示）、縦向きスマートフォンでのグリッド自動再配置。',
            'TLS ピン留め・ペアリング・Keystore・自動再接続・WOL は既存のネイティブコードを維持。WebView はネットワークアクセス不可（CSP + リクエスト横取り）。',
            'Media3・Coil・Material3 を削除 → APK 約 6.0 MB → 3.3 MB、versionCode 2。同じキーで上書き更新できます。',
          ],
        },
        {
          title: 'Windows',
          items: [
            'Studio を HTML（WebView2）で再設計：13 画面、ホームダッシュボード、実物タブレットフレームのエディター、QR カウントダウン、テーマプレビュー、モーダル・トースト。',
            'WebView2 ランタイムがなければクラシック WPF 画面で自動起動（`--classic` で強制可能）。',
            'インストーラーのアートワーク・ようこそ/完了ページを更新し、アンインストール時に Studio のキャッシュを整理。',
            'エンジン・プロトコルの変更なし（プロトコル v1 を維持、アプリ版のみ 1.1.0）。',
          ],
        },
        {
          title: '検証',
          items: [
            '.NET xUnit 57/57、Android JVM 10/10、lint エラー 0、Android↔.NET 相互運用 1/1（`INTEROP OK`）。',
            '2 つの HTML UI を Chromium でモックデータにより描画 — JS エラー 0。実際の WebView/WebView2 と実機の動作は未検証。',
            '実機試験は依然として行っていません。`evidence/TEST_REPORT.md` を参照。',
          ],
        },
        {
          title: 'ライセンス · 配布',
          items: [
            'ライセンスを MIT License に確定（Copyright (c) 2026 TRAY）。',
            'GitHub 公開リポジトリ `traydev0328/tray-control-deck` を基準に、文書・issue・セキュリティ報告の経路を整理。',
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
      title: '最初のリリース',
      summary: 'Windows Engine（トレイ）・Studio（WPF）・センサー補助、Android Player（Compose）、共通プロトコル v1、NSIS インストーラー。',
      groups: [
        {
          title: '構成',
          items: [
            'QR 1 回・手動ペアリング、TLS 証明書の固定、自動再接続（0.5→30 秒バックオフ）。',
            '6 つの既定ページ、52 種のアクション、マクロ・自動化、実測センサー、メディア、4 種のテーマ、常時表示、WOL、バックアップ。',
            '発見・修正した欠陥 8 件は `evidence/TEST_REPORT.md` に再現・原因・修正・再検証として記録。',
          ],
        },
      ],
    },
  ],
  adrs: [
    { id: 'ADR-001', text: 'エンジンのロジックを net10.0 Core に分離し、Windows 機能は IPlatform の背後に隔離 — Windows なしでも実際の TLS・DB・同期を E2E で試すため。' },
    { id: 'ADR-002', text: 'Inno Setup ではなく NSIS 3 — Linux で再現できるビルド。機能（コンポーネント・ファイアウォール・自動起動・アンインストール整理）は同等。' },
    { id: 'ADR-003', text: 'Android のマルチモジュールではなく単一モジュール + パッケージ境界（protocol/net/data/web）— ビルドの複雑さを減らす。' },
    { id: 'ADR-004', text: 'Room ではなく原子的なファイルキャッシュ — ハッシュ検証 → 一時ファイル → rename、以前の revision を保持。' },
    { id: 'ADR-005', text: 'ルール・マクロ・アラートをプロフィール revision に含める — 適用・ロールバック・書き出しの一貫性。' },
    { id: 'ADR-006', text: 'NAudio 2.2.1 に固定 — 新しい 3.x 系の API を確認できず、検証済みの版を使う。' },
    { id: 'ADR-007', text: 'Android ツールチェーンを固定：AGP 8.13.0、Kotlin 2.2.20、Compose BOM 2025.10、compile/target 36、minSdk 29。AGP 9 は保留。' },
    { id: 'ADR-008', text: 'ペアリングの 2 経路：QR（256-bit nonce）+ 手動（50-bit 短期コード + SPKI 指紋 26 文字）。IP だけで認証する経路はない。' },
    { id: 'ADR-009', text: '管理者センサーは別の読み取り専用プロセス（SensorHelper）— エンジン全体を管理者として動かさない。' },
    { id: 'ADR-010', text: 'Wi‑Fi Direct は非公開 — 実機での互換性を検証できない。' },
    { id: 'ADR-011', text: 'Microsoft.Data.Sqlite 10.0.15 に更新 — GHSA-2m69-gcr7-jv3q を解消。' },
    { id: 'ADR-012', text: 'ライセンスは MIT — 誰でも読み・変更し・再配布できるが保証はしない。サードパーティ表示は別途維持。' },
    { id: 'ADR-013', text: 'HTML UI（WebView/WebView2）を採用 — デザインの一貫性と反復速度。代償は WebView ランタイムへの依存、セキュリティ境界の増加、実機の性能・タッチ検証の必要性。' },
  ],
};
