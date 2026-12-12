import type { ChangelogContent } from './changelog';

export const zh: ChangelogContent = {
  title: '更新日志',
  lead: '各版本的变更与设计决策（ADR）。未经测试的行为不会写成已完成。',
  releasesLabel: '版本发布',
  adrLabel: '设计决策记录（ADR）',
  artifactsLabel: 'SHA-256 校验和',
  releases: [
    {
      version: '2.2.1',
      date: '2026-12-12',
      title: 'QR 连接与无限错误修复 — E2EE 套件协商',
      status: '已发布 · 8 种安装程序 · OTA 包 2.2.1 · 完整源码 ZIP · SHA256SUMS.txt · versionCode 15 · 最低原生 2.2.1',
      summary:
        '修复 v2.2.0 中用 QR 配对的安卓应用无法连接、屏幕上「端到端加密协商失败」与「电脑上已关闭远程访问」无限堆积的缺陷。引擎只按自身默认套件（X25519）判断对方是否要加密，于是只能使用 P-256 的安卓被视为明文设备：电脑将会话标记为在线却仍下发 E2EE 盐，随后拒绝应用发起的握手（E2EE_FAILED）。每次断线都重置退避并无条件弹出相同提示，使问题变成死循环。',
      groups: [
        {
          title: '修复内容',
          items: [
            '从 hello 的提议中协商受支持的套件（X25519 或 P-256），E2EE 盐只发给真正提出该套件的设备；`e2ee.ready` 与远程状态也报告实际协商的套件。',
            'E2EE 拒绝按不可重试处理并停止循环，只有维持 20 秒以上的会话才重置退避；相同提示 10 秒内只出现一次，`remote.state` 仅在值变化时显示。',
            '新增 4 个回归测试（仅支持 P-256 的设备在真实 TLS 上完成握手并收发加密 ping/pong、明文局域网设备无盐正常、仅未知套件不被视为加密）。',
          ],
        },
      ],
    },
    {
      version: '2.2.0',
      date: '2026-12-02',
      title: '远程操控 — P2P、免账号隧道与端到端加密',
      status: '已发布 · 8 个安装程序 · OTA 包 2.2.0 · 完整源码 ZIP · SHA256SUMS.txt · versionCode 14 · 最低原生版本 2.2.0',
      summary:
        '在家开着机的 PC，从外面操控。没有中央服务器 —— 没有开发者运行的中继服务器，也没有登录服务器。P2P 用公共 STUN 与 QR 邀请，隧道用免账号的 Cloudflare Quick Tunnel，所有命令都在 PC 与面板之间端到端加密（隧道提供方也看不到内容）。加密为 X25519（直接实现，含 P-256 备用方案）→ HKDF-SHA256 → AES-256-GCM；握手是用配对密钥签名的双向证明，中间人与降级都无法插入，两个屏幕上的 8 位确认码与 26 字符密钥指纹可肉眼核对。Android 为 versionCode 14 / versionName 2.2.0，OTA 包最低原生版本 2.2.0 —— 隧道与 E2EE 在原生层，因此 2.1.x 应用需用新安装程序替换一次。',
      groups: [
        {
          title: '新功能 —— 远程访问',
          items: [
            '**远程访问卡片（Studio → 连接·设备）** —— 开关、隧道状态与公开地址·QR、一次性并会过期的 P2P 邀请 QR、NAT 判定（圆锥型·对称型·阻断）、每个会话的链路徽标（LAN 直连 · P2P 加密 · 隧道加密）以及 E2EE 确认码。',
            '**端到端加密** —— 每个方向一把密钥，4 字节前缀 + 8 字节计数器 nonce，128 帧重放窗口。重放、篡改与降级尝试一律拒绝，两端确认码不一致时断开连接。',
            '**隧道** —— 引擎以子进程方式管理 `cloudflared` Quick Tunnel：查找二进制、启动、解析公开地址、等待就绪、每 30 秒监控、指数退避重启（最多 5 次）、退出时清理。找不到时诚实地显示 `missing` 并给出下载地址。',
            '**P2P** —— 通过公共 STUN 获得公网映射并写入 QR 邀请；面板打 UDP 洞后，在自己的可信层（分片、序号、累积 ACK、重传、HMAC 认证控制包）之上承载 E2EE 帧。邀请一次有效并会过期。',
            '**远程节省模式** —— 远程会话自动把迷你画面降到 5fps·45%·640px，面板上显示 🔒 链路徽标与确认码面板。',
          ],
        },
        {
          title: '验证',
          items: [
            '完整 .NET 测试 **315/315** 通过（原有 276 + 新增 39）—— E2EE 往返、重放窗口、篡改拒绝、隧道不透明性（地址与参数中不泄露秘密）、P2P 会话协商、LAN→P2P→隧道切换与节省模式。',
            'C#↔JS 的 E2EE 互操作 18/18 —— 浏览器网页面板与 C# 引擎使用相同的密钥与 nonce。',
            'Studio 连接界面与网页面板在真实 Chromium 中渲染：24 个界面、JS 错误 0。新增 61 个 i18n 键，覆盖 4 种语言。',
            'v2.1.1 的五项安全修复（路径逃逸、`/api/studio` 令牌与 CSRF、profile.edit 注入、导入净化、smarthome 令牌）全部保留，并包含回归测试。',
          ],
        },
        {
          title: '范围（诚实区分）',
          items: [
            'Windows 引擎与 Studio、Linux/macOS 宿主、Android 应用均以本版本代码构建。Android 的 P2P 客户端不在本次发布中 —— Android 通过 **LAN 直连 + 隧道（E2EE）** 进行远程操控，P2P 在 PC（Windows）侧工作。',
            '本开发环境未能测试真实的 Windows `cloudflared.exe`、真实 Android 设备以及对称型 NAT 穿透。隧道管理器用假子进程验证，P2P 用回环 + 15% 丢包模拟验证。',
            '远程路径的性能（RTT、帧率）尚未测量，需要真实网络确认。',
            'Windows 安装程序与 APK 没有代码签名，可能出现 SmartScreen 警告。',
          ],
        },
      ],
    },
    {
      version: '2.1.1',
      date: '2026-11-30',
      title: '五项安全修复 —— Verba et Acta 报告',
      status: '已发布 · 8 个安装程序 · OTA 包 2.1.1 · 完整源码 ZIP · SHA256SUMS.txt · versionCode 13 · 最低原生版本 2.1.1',
      summary:
        '这是修复外部安全审计 Verba et Acta 五项非公开报告的补丁版本。没有新功能，8 个安装程序与 OTA 包只加入安全修复。① /deck·/studio 静态路径的未认证任意文件读取（根路径·UNC·编码·符号链接绕过）② /api/studio 缺少认证与 CSRF 防护（跨站请求或 DNS 重绑定可在主机上运行程序）③ 已配对设备的 profile.edit 可注入可执行程序 ④ 导入的面板·备份·预设保留开启状态的执行动作与自动化 ⑤ smarthome.ha 会把保存的 Home Assistant 令牌发送到配置指定的任意 URL。协议 v1 不变，现有配对、面板与设置无需迁移即可使用。Android 为 versionCode 13 / versionName 2.1.1，OTA 包最低原生版本 2.1.1。',
      groups: [
        {
          title: '修复的五项',
          items: [
            '**High · /deck 与 /studio 任意文件读取** —— `PathGuard.ResolveUnderRoot` 现在只接受相对路径（根路径、驱动器、UNC、`..` 及残留 `%` 编码一律拒绝），规范化后的路径必须位于服务目录内，并逐段解析符号链接（`RealPath`），指向外部的链接同样返回 404。404 不会回显请求路径。',
            '**High · /api/studio 认证（GHSA-fh2c-vcjp-wrmf）** —— 每次启动生成新的 32 字节 Studio 令牌（不写入磁盘），随 `/studio/` 响应的 meta 标签与 `HttpOnly; SameSite=Strict` Cookie 下发；每个请求必须同时通过回环对端、Host（本机名/回环/LAN IP + 端口）、令牌（定时间比较）以及 Origin/Referer 四项检查。非 JSON 正文返回 415。',
            '**High · 已配对设备的 profile.edit（GHSA-8275-4jj2-3g5q）** —— 只保留 PC 已批准的执行动作（类型 + 规范化参数指纹），新增或参数变更的 `script.run`·`app.launch`·`url.open`·`net.*`·`smarthome.ha` 等一律关闭并标记 `requiresReview`。设备发来的规则指纹不符则关闭，宏中内嵌的执行步骤被移除，平板会显示 `review[]` 原因。',
            '**High · 导入的面板、备份与预设（GHSA-h4w9-3j3q-g597）** —— `.traydeck`、面板备份、社区预设、共享码与市场四条路径统一经过净化：所有执行动作关闭并标记 `requiresReview`，自动化规则以 `enabled=false`·`needsReview=true` 导入。在 Studio 人工审核之前什么都不会运行。',
            '**Moderate · smarthome.ha 令牌（GHSA-g4vg-5m3q-jh2x）** —— 仅在键名为 `ha.token` 时读取保存的令牌，只有请求 URL 与 Studio 配置的 `ha.url` 在 scheme、host、port 与路径前缀上一致时才允许，实际请求始终发往配置的地址。不跟随重定向，3xx 无法把 Authorization 头带到别处。',
          ],
        },
        {
          title: '验证与打包',
          items: [
            '16 项安全回归测试（`DeckV211SecurityTests`）—— 12 种路径逃逸形态与真实 HTTPS 符号链接逃逸、令牌/Origin/Host/Referer/Content-Type 强制、程序注入编辑与已批准动作保留、`.traydeck`·备份·预设净化、Home Assistant 恶意服务器（请求 0 字节）与 302 不跟随。',
            '完整 .NET 测试 276/276 通过（原有 260 + 安全 16），i18n 2,639 键 × 4 种语言，网页包 `--check`（89 个文件），Studio 令牌实浏览器验证（无令牌调用 0 次，JS 错误 0）。',
            '**未在本环境进行真机（Windows PC、平板）验证。** Windows 安装程序没有代码签名，可能出现 SmartScreen 警告。',
            '协议 v1 不变，现有配对、面板与设置无需迁移即可使用。',
          ],
        },
      ],
    },
    {
      version: '2.1.0',
      date: '2026-11-29',
      title: '语音、动作、文件与直播 —— 以及会自行编译的 PC',
      status: '已发布 · 11 个资源（8 个安装程序 · OTA 包 2.1.0 · 完整源码 ZIP · SHA256SUMS.txt）· versionCode 12 · 最低原生版本 2.1.0',
      summary:
        '自 v2.0.0 以来首次同时发布 8 种安装程序（Setup 2 个、APK 4 个、Linux/macOS 主机 2 个）。新增九项功能：语音命令、陀螺仪空中鼠标与激光笔、远程文件浏览器与 PC 锁定、面板预设市场、待机桌面仪表盘、游戏技能冷却、OBS 控制中心、1×1·2×1·1×2·2×2 按钮合并编辑器、充电/电池自动触发。此外还有 PC 自行获取源码并编译、替换、重启的 SelfBuildUpdater，缺失的 .NET SDK、JDK 17、Android SDK 自动安装，手机应用内 APK 更新，以及 OTA 下载文件锁修复。包为 tray-deck-web-bundle-2.1.0.zip（89 个文件·878,343 字节·最低原生 2.1.0），Android 为 versionCode 12 / versionName 2.1.0。',
      groups: [
        {
          title: '九个新界面',
          items: [
            '**语音命令** —— 按住说话或连续聆听，说“开始录制”“静音”“下一张”即可运行绑定的按钮或宏。语句保存在配置中，麦克风只在设备内使用。',
            '**陀螺仪空中鼠标与激光** —— 倾斜手机移动 PC 指针（灵敏度、死区、原点重置），并在 PC 屏幕最上层显示可点击穿透的红色激光点。',
            '**远程文件浏览器与 PC 锁定** —— 按文件夹浏览 PC 的主目录、文档、下载与磁盘，在 PC 上打开或保存到手机（24MB 分块传输），一键锁定。拒绝 `..` 路径逃逸。',
            '**面板预设市场** —— 游戏、直播、视频剪辑、编程、演示、学习、音乐、智能家居 8 种预设，搜索预览后合并或覆盖应用；自己的面板可导出为 `TRD1.` 共享码或二维码。',
            '**待机仪表盘·冷却·OBS·合并编辑器·充电触发** —— 翻页/现代时钟与番茄钟、技能冷却环（结束前 5 秒振动与提示音）、OBS 28+ WebSocket 直播/录制/场景/静音、1×1·2×1·1×2·2×2 合并与拖拽布局、充电器/电池/屏幕状态规则。',
          ],
        },
        {
          title: '运行范围（如实区分）',
          items: [
            '与 PC 通信的五个界面（语音执行、空中鼠标/激光、文件浏览器/PC 锁定、预设导入导出、OBS）使用 v2.1 原生 `live` 桥。应用或引擎为 v2.0.0 时界面会打开并提示“需要应用 v2.1 以上”。',
            '在设备内运行的界面 —— 待机时钟与番茄钟、本地冷却计时、合并编辑器、充电/电池规则、设备内语音匹配 —— 在 v2.0.0 应用上现在即可使用。',
            '`build-web-bundle.py --check` 与 v2.1.0 源码一致（89 个文件），`bundle.json` 为 version 2.1.0、minNativeVersion 2.1.0。GitHub 资源 digest 与本地 SHA-256 相同，并从公开地址重新下载用 `sha256sum` 复核。',
            '**未在真机（Windows PC、平板）上验证** —— 语音识别质量、陀螺仪灵敏度、激光覆盖层、OBS 实际连接与文件保存仍需真机确认。',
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
      title: '把 PC 握在手中 —— 九项 PC 实时画面与配对前 OTA 检查',
      status: '已发布 · 11 种资源（8 个安装程序、OTA 包 2.0.0、完整源码 ZIP、SHA256SUMS.txt）· versionCode 11',
      summary:
        '这一版大幅扩充了在 PC 上使用面板的能力：自动切换到前台应用、剪贴板与图片双向传输、逐应用实时音量混音器、触控板与无线键盘、PC 画面小窗、一键晚安、Wake-on-LAN、游戏仪表盘以及插件 SDK；配对界面新增 OTA 卡片，即使没有 PC 也能先检查并取得最新的面板。v1.7.0 的 12 项网页包功能（Adaptive FX、自动配置、打字记录宏、音频面板、远程面板、PPT 遥控等）也包含在同一套画面中。versionCode 为 11，OTA 包为 tray-deck-web-bundle-2.0.0.zip（82 个文件、最低原生版本 2.0.0）。',
      groups: [
        {
          title: '新增画面（由 PC 上的引擎执行）',
          items: [
            '**前台应用自动切换** —— 引擎每 400ms 读取活动窗口并推送 `foreground.state`，面板按关键词规则滑到对应页面；固定（PIN）的页面不会切换。',
            '**剪贴板与图片双向** —— 文本最多 64KB、图片最多 4MB 双向传输，收到的文本也会进入设备剪贴板；若其他程序占用剪贴板，最多重试 6 次并显示失败原因。',
            '**逐应用混音器 · 触控板与键盘 · 画面小窗** —— 从 Windows 重新读取的真实音量、单指移动与双指滚动/右键/拖拽、1~15fps 画面预览；锁屏时不发送任何像素。',
            '**一键晚安 · Wake-on-LAN · 游戏仪表盘 · 插件 SDK** —— 一次完成静音、关闭显示器、锁定与定时关机；以魔术包唤醒（是否启动只以认证重连确认）；六个仪表与帧时间曲线；用 `plugins/<id>/plugin.json` 一个目录添加按钮。',
          ],
        },
        {
          title: '配对前的 OTA 检查',
          items: [
            '配对界面显示应用与画面版本、检查按钮、可获取包的版本与大小、带进度的立即应用，以及网站与发行说明链接 —— 全新安装在没有 PC 的情况下也能先取得最新画面。',
            '包只在 SHA-256 一致时才会应用，新画面若 3 秒内未显示则自动回滚到上一画面；低于 `minNativeVersion 2.1.0` 的应用会改为收到新安装程序提示。',
          ],
        },
        {
          title: '构建与验证（如实区分）',
          items: [
            'GitHub Actions `release-build` #18（运行 46208202270）从提交 `9e9b849` 一次性构建了 Windows NSIS 两种、Linux、macOS、四种 Android APK 与 OTA 包，i18n 关卡、C# 测试、无头 Chromium 24 个画面、Android lint/测试与包 `--check` 全部通过。',
            '本地也用 Roslyn 编译，**173 个 C# 测试全部通过**，Playwright 的 v2.0.0 18+6 个画面与 v1.6.0 回归 16 个画面均无 JS 错误。',
            '**未在真机（Windows PC、平板）上测试** —— 剪贴板、截屏、SendInput 与 Core Audio 仍需实机确认。APK 因未配置发布密钥而**使用 debug 密钥测试签名**，Windows 安装程序未签名，可能出现 SmartScreen 警告。',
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
      title: '修复首次启动语言选择 · 允许 WebView 内部刷新（补丁）',
      status: '已发布 · 11 项资产（8 个安装包・OTA 打包・完整源码 ZIP・SHA256SUMS.txt）',
      summary:
        '修复了 v1.6.0 中平板与手机应用首次启动选择语言后停留在空白画面的问题。现在先保存选择并在原处启动应用，Android WebView 只允许跳转或刷新自身来源（appassets.androidplatform.net），外部 URL 仍被拦截。versionCode 为 8，OTA 打包为 tray-deck-web-bundle-1.6.1.zip（最低原生 1.6.1）。',
      groups: [
        {
          title: '修复内容',
          items: [
            '**首次启动语言选择** — 选择语言时先写入 `localStorage` 与引擎（`setPref`），关闭弹窗后直接启动应用（`bootAfterLanguage()`）。无论重选同一语言还是选择其他语言，都不再依赖 WebView 重新加载。',
            '**Android WebView 内部跳转** — `WebDeck.kt` 的 `shouldOverrideUrlLoading` 只允许跳转或刷新同一 ORIGIN（`https://appassets.androidplatform.net`），外部 URL 依旧拦截。这正是切换语言后画面空白的原因。',
            '**Android versionCode 8 · versionName 1.6.1** — 可直接覆盖安装 v1.6.0（代码 7），包名与签名相同。',
          ],
        },
        {
          title: '构建与验证',
          items: [
            '所有二进制均来自同一个提交（`1d1e017`），由 GitHub Actions `release-build` #16 一起构建 — Windows（NSIS 两种）、Linux、macOS、Android（平板・手机 × 韩语・English）与 OTA 打包。',
            '同一次运行通过全部检查：四语言目录（`i18n`）、C# 单元测试、无头 Chromium 界面验证、Android lint・单元测试、OTA 打包 `--check`。',
            '8 个安装包、OTA 打包与 `SHA256SUMS.txt` 均已下载并与工作流生成的校验和逐一比对一致。',
            'OTA 打包 `tray-deck-web-bundle-1.6.1.zip`（78 个文件）的 `minNativeVersion` 为 1.6.1 — v1.6.0 原生不会收到该打包，只提示更换安装程序。',
            '由于没有发布密钥库机密，APK 使用调试密钥进行测试签名；S23 Ultra・平板真机安装验证尚未进行。',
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
        { name: 'tray-deck-web-bundle-1.6.1.zip', sha: '04b8957772a39697b52941a1b9ab67c45f9740edf310b4de7a7f51824e98e75a', note: 'OTA 打包（78 个文件）' },
        { name: 'TRAY_Control_Deck_Source_v1.6.1.zip', sha: 'f2d7b66686cd6d0e71ea88f4912dc0f2e5e5382c7c8320464eac703a3a2c1db9', note: '完整开源源码（MIT）' },
        { name: 'SHA256SUMS.txt', sha: 'f8f27fa64e19ca586279db47a1a0eb77b6c17b353a118a455ea045ea1839e720' },
      ],
    },
    {
      version: '1.6.0',
      date: '2026-11-28',
      title: 'OTA Web 打包热更新 · 十项新功能',
      status: '已发布 · 11 种资产（8 种安装程序、OTA 打包、完整源码 ZIP、SHA256SUMS.txt）',
      summary:
        '新增不经重新安装即可更新界面、主题、语言包、预设与动作目录的 OTA 打包，并在此基础上加入十项可直接在设备上使用的功能。Windows（NSIS 两种）・Linux・macOS・Android（平板・手机 × 韩语・English）8 种安装程序与 OTA 打包、完整源码 ZIP、校验和共 11 种已上传到 GitHub Release v1.6.0。',
      groups: [
        {
          title: 'OTA 全源码热更新',
          items: [
            'APK 与安装程序只承担原生引擎（套接字・TLS、触感、指纹/PIN、文件读写、WebView 容器），界面・主题・语言包・预设・动作目录以打包 ZIP（`tray-deck-web-bundle-1.6.0.zip`，78 个文件）单独下发。',
            '校验 SHA-256 → 解压到 `bundles/{version}/` → 原子替换指针 → 刷新 WebView。3 秒内新界面未正常报告则自动回滚；若 `minNativeVersion` 更高，只提示更换安装程序（不强制）。',
            '`GET /api/version` 的 `ota` 区块返回真实的 `bundleUrl`・`size`・`sha256` 与 `status: available`。',
          ],
        },
        {
          title: '直接在设备上使用的十项功能',
          items: [
            '**S23 Ultra 60fps 优化** — 自动 / 最高画质 / 低负载。低负载只削减 `backdrop-filter: blur()` 与粒子，动画仍走 GPU 合成路径。',
            '**在应用内编辑按钮与宏** — 无需 PC Studio 即可增加/移动/删除磁贴，编辑标签・图标・强调色・动作。保存前由 PC 引擎校验并以修订版本提交。',
            '**声音响应主题与逐按钮触感** — 麦克风电平与节拍驱动主题，每个按钮可指定振动模式（无・轻・短・两次・强・咔哒・完成・警告）与强度。',
            '**面板备份・还原** — 导出为 `.json` 或 `.traydeck`（ZIP + 校验和）并一键还原；校验和不符则拒绝。',
            '**手势・长按多动作** — 点击・长按・双击・四向滑动分别绑定不同动作。',
            '**触摸滑块・旋钮** — PC 主音量/应用音量、亮度、OBS 推子，带惯性・吸附・刻度。',
            '**实时 PC 仪表磁贴** — CPU・GPU・RAM・网络・FPS 迷你图；无读数的传感器显示 `UNSUPPORTED` 而非 `0`。',
            '**危险按钮的指纹/PIN 锁定** — PIN 仅以 PBKDF2-SHA256 哈希保存，连续 5 次失败锁定 60 秒，执行锁定磁贴时引擎要求 `confirmed=true`。',
            '**社区面板预设商店** — 从 `/api/presets` 或内置目录一键导入游戏・直播・编程面板；导入的预设由 PC 消毒（移除 `script.run`、强制确认高风险动作、重新分配 ID）。',
          ],
        },
        {
          title: '构建与验证',
          items: [
            '所有二进制均由同一个提交（`7b7cdcd`）通过 GitHub Actions `release-build` #15 一起构建 — Windows（NSIS 两种）、Linux、macOS、Android（平板・手机 × 韩语・English）与 OTA 打包。',
            '同一次运行通过关卡：四种语言目录（i18n）、C# 单元测试 150/150、无头 Chromium UI 验证、Android lint 与单元测试、OTA 打包 `--check`。',
            '8 种安装程序与 OTA 打包在下载后重新核对，与工作流生成的 `SHA256SUMS.txt` 全部一致。',
            '由于缺少发布密钥库密钥，APK 以调试密钥测试签名；S23 Ultra・平板的真机安装验证尚未进行。',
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
      title: '应用内自动更新 · 四种语言 100% · OBS/Discord/媒体集成 · 声音响应主题与触感',
      status: '已发布 · 8 种安装程序 + SHA256SUMS.txt + 全量源码 ZIP',
      summary:
        'Studio 与平板、手机应用会自行检查新版本，并提示安装程序与 SHA-256；残留的韩语文案也在四种语言中收尾。把 OBS、Discord、Windows 媒体的状态接到实时磁贴，主题随 PC 声音反应，触控更有手感。Windows、平板、手机各 2 种以及 Linux、macOS 主机共 8 种安装程序已发布到 GitHub Release v1.5.0，iPhone/iPad 使用网页面板 PWA。',
      groups: [
        {
          title: '应用内自动更新',
          items: [
            'Studio 与平板、手机应用查询 `https://tray-control-deck.pages.dev/api/version` 检查新版本，并以横幅、弹窗提示。',
            '区分韩语默认版、English 版、Windows、平板、手机，提示对应文件与 SHA-256，下载后比对哈希再显示安装指引。',
            '离线或 API 无响应时不显示任何内容，安静跳过 —— 检查失败不会妨碍应用运行。',
            '文件尚未存在时 API 返回 `status: pending`，只告知发布页面。不会为不存在的文件生成直链或推测哈希。',
          ],
        },
        {
          title: '多语言 100%（ko · en · ja · zh-CN）',
          items: [
            '翻译 `docs/KNOWN_LIMITATIONS.md` 中残留的所有韩语区域：托盘菜单与气泡通知、配置校验错误、天气说明、主题包错误、传感器助手提示、经典 WPF 备用界面、Android 连接诊断文案。',
            '日语中区分显示 接続中（连接中）与 接続済み（已连接）。',
            '新增文案同样登记到 `i18n/{ko,en,ja,zh-CN}.json` 目录，并保持 `scripts/i18n-build.py`、`i18n-check.py` 的 6/6 检查。',
          ],
        },
        {
          title: 'OBS · Discord · 媒体实时集成',
          items: [
            'OBS WebSocket v5：读取当前场景、开始/停止直播与录制、来源静音状态并显示在磁贴上，也可控制。',
            'Discord：读取并显示静音与耳麦关闭状态，可直接在磁贴切换。',
            'Windows 媒体（SMTC）：把播放、暂停与歌曲、艺人信息连接到磁贴与宏流程。',
            '可直接在 Studio 编辑器和宏流程中选择新的状态与动作。',
          ],
        },
        {
          title: '声音响应主题与触感',
          items: [
            'Windows 引擎通过 WASAPI 回环以低延迟读取音频电平与峰值，再用 WebSocket 发送（包含限流与关闭开关）。',
            '`themes/runtime/themefx.js` 的辉光与脉冲响应节拍与音量，可在主题工作室预览中调整强度。',
            'Android 在按钮点击、长按、宏完成时给出触感反馈（`HapticFeedbackConstants`/`VibrationEffect`），可在设置中关闭。',
          ],
        },
        {
          title: '构建与发布',
          items: [
            'GitHub Actions 构建 Windows（.NET 10 + NSIS）、Android（JDK 17 + SDK 36）、Linux（x64）、macOS（arm64）版本，生成 **8 种安装程序** 与 `SHA256SUMS.txt`。',
            '没有签名密钥的 CI 使用测试签名构建，并在结果中注明未签名或测试签名。',
            '8 种全部发布到 GitHub Release `v1.5.0`，`SHA256SUMS.txt` 也按 8 种重新生成。下载页面与 `/api/version` 显示相同的实际大小与 SHA-256。',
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
        { name: 'TRAY_Control_Deck_Source_v1.5.0.zip', sha: '77dc916aadeee6912353b152add60f3740eec8a9cca603b43575c3ad7381097c', note: '开源全量源码（MIT）' },
      ],
    },
    {
      version: '1.4.0',
      date: '2026-11-28',
      title: '四种语言（ko·en·ja·zh-CN）· 首次启动选择语言',
      status: '源码完成 · 安装程序未发布',
      summary:
        '让整个程序可用韩语、English、日本語、中文，并在安装与首次启动时选择语言。1,395 个文案键已对齐四种语言并完成渲染检查，但该环境没有构建工具与签名密钥，无法生成 6 种安装程序 —— 将在 v1.5.0 发布时一起提供。',
      groups: [
        {
          title: '语言',
          items: [
            '支持 4 种语言：韩语（ko）· English（en）· 日本語（ja）· 中文（zh-CN）。语言文件为 `i18n/{ko,en,ja,zh-CN}.json`。',
            '语言决定顺序：用户选择的语言 → 操作系统语言（Windows UI 语言 / Android 系统区域）→ 英语。',
            '在安装程序（NSIS MUI）与首次启动画面选择语言，并可随时在 Studio 设置与平板、手机设置中更改。',
            '韩语版与 English 版是同一个应用 —— 包 ID、签名密钥、versionCode 相同，可互相覆盖更新（仅默认语言不同）。',
            '日期、时间与数字格式随语言改变（移除 `ko-KR` 硬编码），并调整按钮与标签宽度，避免英语中变长的文字溢出。',
          ],
        },
        {
          title: '已验证',
          items: [
            '目录 1,395 键 × 4 种语言：键、插值变量、复数一致，未翻译 0 —— `i18n-check.py` PASS。',
            '用无界面 Chromium 以 en/ja/zh-CN 渲染 Studio HTML UI 的 13 个画面与平板、手机 4 个画面：DOM 中韩文字符 0、JS 错误 0。截图位于 `evidence/i18n-preview/`。',
            '源码中界面用韩文字面量 0（扫描 UI/应用 JS，C#、Kotlin、NSIS 排除注释）。',
          ],
        },
        {
          title: '未完成 · 下一步',
          items: [
            '容器中没有 `.NET SDK、JDK、Android SDK、makensis`，无法执行 6 种实际构建与 .NET/Android 测试。',
            '经典 WPF 备用界面与引擎的部分文案（托盘、验证、天气、主题包、传感器助手）在本版仍为韩语 —— v1.5.0 收尾。',
          ],
        },
      ],
    },
    {
      version: '1.3.0',
      date: '2026-11-28',
      title: '主题工作室 · 5 种小组件 · 性能安全机制',
      summary:
        '在 Studio 中加入 36 种画廊的主题工作室与宏可视化编辑器，并为平板、手机增加 5 种小组件磁贴、3D 倾斜与彩带等动画，以及基于 FPS 的自动性能调节。',
      groups: [
        {
          title: 'Studio（PC）',
          items: [
            '主题工作室：36 种画廊（鼠标悬停播放真实动画）、搜索与标签筛选、24 种背景特效、8 色调色板、覆盖层、背景图片/视频、11 个颜色、9 种磁贴材质与 5 种形状、6 种字体、8 种触摸特效、6 种待机动效、8 种页面切换。',
            '随机生成、直接编辑 JSON、复制、`.traytheme` 导入导出，以及应用到当前页、全部页与待机画面；预览使用与平板相同的引擎。',
            '编辑器工具：渐变、边框、图标尺寸、标签位置、徽标、激活状态样式、多磁贴批量编辑、样式复制/粘贴、编辑历史、手机预览。',
            '新磁贴（计时器、便签、天气、日历、照片幻灯片）与设置 › 天气（Open-Meteo，仅在开启时发送约 1 km 取整的坐标）。',
          ],
        },
        {
          title: '平板 / 手机应用',
          items: [
            '5 种小组件磁贴（计时器、便签、天气、日历、照片幻灯片）—— PC 关机也能使用。',
            '极致动画：随按下位置倾斜的 3D 效果、长按充能环、成功彩带与失败故障特效、页面飞溅、陀螺仪视差、待机画面电影感切换。',
            '性能安全机制：测量实际 FPS 与绘制时间，自动在最高 → 均衡 → 省电 → 静止画面之间调节，电量低于 15% 或过热时限制为省电。可在设置 › 图形质量查看当前 FPS。',
            '平板 APK 文件名改为 `TRAY_Control_Deck_Tablet.apk`。包名（`com.tray.controldeck`）不变，可覆盖更新已有安装。',
          ],
        },
        {
          title: '宏可视化编辑器',
          items: [
            '用节点串联步骤的流程图。条件的真/假分支并排显示，循环与分组以容器表示。',
            '拖动改变顺序与分支位置，用节点之间的 ＋ 在所需位置添加。支持复制、删除快捷键、放大缩小与字段快速选择。',
            '运行中的步骤实时发光 —— 引擎在 macro.state 事件中附带当前步骤 ID。',
          ],
        },
        {
          title: '修复与发布',
          items: [
            '修复设备解除连接的原因可能无法传达的问题（分离接收取消令牌，CPU 负载状态测试连续 10 次通过）。',
            '修复 Android 应用可能把幻灯片照片与主题背景文件当作“未使用文件”删除的问题。',
            '8 种官方视频主题包（`.traytheme`、1920×1080 H.264 20 秒循环、CC BY 4.0）将作为可选项另行提供，本版本未附带。',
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
      title: '主题引擎 v2 · 36 种原创主题',
      summary:
        '新增手机专用 APK，并引入 36 种原创主题、动画引擎 themefx 与 `.traytheme` 主题包。主题定义与运行时以 JSON、JS 文件公开，任何人都可以修改。',
      groups: [
        {
          title: '应用',
          items: [
            '新增手机专用 APK `TRAY_Control_Deck_Phone.apk` —— 包名 `com.tray.controldeck.phone`，应用名 “TRAY Deck Phone”，因此与平板应用作为不同应用同时安装，配对也各自进行。',
            '手机应用固定竖屏，磁贴重排为 3 列（横屏为 5 列），页面上下滚动。',
            '平板 APK（`TRAY_Control_Deck.apk`）包名仍为 `com.tray.controldeck`，可覆盖更新已有安装。',
          ],
        },
        {
          title: '36 种主题',
          items: [
            '全部为原创设计，`themes/builtin/*.json` 一个文件就是一个主题（例如 NEON CITY、DIGITAL RAIN、NORTHERN AURORA、SAKURA、MOLTEN CORE、HOLOGRAM、GOLD LUXE、DRAGON FIRE）。',
            '新默认配置的页面主题改为 MIDNIGHT GLASS / FUTURISTIC / NEON CITY / DIGITAL RAIN / GAMER PRO / STORM BREAKER。已有配置保持不变。',
            '应用时把所用内置主题的最新定义一并存入 revision，使旧版平板也能显示新主题。',
          ],
        },
        {
          title: 'themefx 引擎',
          items: [
            '24 种背景特效（仅运行可见页面，限制 FPS 与分辨率，低电量或过热时降速）、8 种触摸特效、9 种磁贴材质、5 种形状、6 种待机动效、6 种覆盖层、8 种页面切换。',
            '磁贴依次出现、背景响应触摸，待机画面也应用主题特效。',
          ],
        },
        {
          title: '主题包与扩展',
          items: [
            '`.traytheme` 是把多个主题与图片、视频打包的 ZIP。支持导入导出，以及路径穿越、哈希、大小与格式校验（引擎 IPC `theme.importPack` / `theme.exportPack`）。',
            '提供 JSON Schema 与 Theme Lab（浏览器预览）；未知字段保留，未知特效名给出警告后按默认值显示。',
          ],
        },
      ],
    },
    {
      version: '1.1.0',
      date: '2026-11-28',
      title: 'HTML UI 全面改版',
      summary:
        '用本地 HTML/CSS/JS 重做了 Android Player 与 Windows Studio 界面。引擎与协议不变（v1），本次重点是界面与分发体积。',
      groups: [
        {
          title: 'Android 应用',
          items: [
            '极光背景、启动动画、玻璃卡片、涟漪与按下反馈、页面滑动（橡皮筋与主题化切换）、磁贴入场动画。',
            '传感器计数、仪表与迷你曲线，媒体唱片旋转与均衡器，待机画面（防烧屏移动与夜间亮度）。',
            '重新设计配对画面（扫码 / 手动连接 / 步骤提示），竖屏手机自动重排网格。',
            '保留 TLS 固定、配对、Keystore、自动重连与 WOL 的原生代码。WebView 无法访问网络（CSP + 请求拦截）。',
            '移除 Media3、Coil、Material3 → APK 约 6.0 MB → 3.3 MB，versionCode 2。可用同一密钥覆盖更新。',
          ],
        },
        {
          title: 'Windows',
          items: [
            '用 HTML（WebView2）重新设计 Studio：13 个画面、主页仪表盘、实物平板框架编辑器、二维码倒计时、主题预览、弹窗与提示。',
            '没有 WebView2 运行时时自动以经典 WPF 界面启动（可用 `--classic` 强制）。',
            '更新安装程序插画与欢迎/完成页面，卸载时清理 Studio 缓存。',
            '引擎与协议无变化（保持协议 v1，仅应用版本号为 1.1.0）。',
          ],
        },
        {
          title: '验证',
          items: [
            '.NET xUnit 57/57、Android JVM 10/10、lint 错误 0、Android↔.NET 互操作 1/1（`INTEROP OK`）。',
            '两个 HTML UI 在 Chromium 中以模拟数据渲染 —— JS 错误 0。真实 WebView/WebView2 与真机行为未验证。',
            '仍未进行真机测试。参见 `evidence/TEST_REPORT.md`。',
          ],
        },
        {
          title: '许可证与发布',
          items: [
            '许可证确定为 MIT License（Copyright (c) 2026 TRAY）。',
            '以 GitHub 公开仓库 `traydev0328/tray-control-deck` 为准，整理文档、issue 与安全报告路径。',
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
      title: '首次发布',
      summary: 'Windows Engine（托盘）、Studio（WPF）、传感器助手，Android Player（Compose），通用协议 v1，NSIS 安装程序。',
      groups: [
        {
          title: '组成',
          items: [
            '扫码一次与手动配对、TLS 证书固定、自动重连（0.5→30 秒退避）。',
            '6 个默认页面、52 种动作、宏与自动化、实测传感器、媒体、4 种主题、待机画面、WOL、备份。',
            '发现并修复的 8 个缺陷以复现、原因、修复、再验证记录在 `evidence/TEST_REPORT.md`。',
          ],
        },
      ],
    },
  ],
  adrs: [
    { id: 'ADR-001', text: '把引擎逻辑拆分到 net10.0 Core，Windows 功能隔离在 IPlatform 之后 —— 以便在没有 Windows 的情况下也能端到端测试真实的 TLS、DB 与同步。' },
    { id: 'ADR-002', text: '使用 NSIS 3 而不是 Inno Setup —— 可在 Linux 上复现构建，功能（组件、防火墙、开机启动、卸载清理）相当。' },
    { id: 'ADR-003', text: 'Android 采用单模块 + 包边界（protocol/net/data/web）而不是多模块 —— 降低构建复杂度。' },
    { id: 'ADR-004', text: '使用原子文件缓存而不是 Room —— 哈希校验 → 临时文件 → rename，保留上一个 revision。' },
    { id: 'ADR-005', text: '把规则、宏与提醒包含在配置 revision 中 —— 应用、回滚与导出保持一致。' },
    { id: 'ADR-006', text: '锁定 NAudio 2.2.1 —— 无法确认最新 3.x 系列 API，使用已验证版本。' },
    { id: 'ADR-007', text: '固定 Android 工具链：AGP 8.13.0、Kotlin 2.2.20、Compose BOM 2025.10、compile/target 36、minSdk 29。AGP 9 暂缓。' },
    { id: 'ADR-008', text: '两条配对路径：二维码（256-bit nonce）与手动（50-bit 短期代码 + 26 字符 SPKI 指纹）。没有仅凭 IP 认证的路径。' },
    { id: 'ADR-009', text: '管理员传感器使用独立的只读进程（SensorHelper）—— 不把整个引擎以管理员身份运行。' },
    { id: 'ADR-010', text: '不公开 Wi‑Fi Direct —— 无法验证真机兼容性。' },
    { id: 'ADR-011', text: '升级到 Microsoft.Data.Sqlite 10.0.15 —— 解决 GHSA-2m69-gcr7-jv3q。' },
    { id: 'ADR-012', text: '许可证为 MIT —— 任何人都可以阅读、修改、再分发，但不提供担保。第三方声明单独维护。' },
    { id: 'ADR-013', text: '采用 HTML UI（WebView/WebView2）—— 设计一致性与迭代速度。代价是依赖 WebView 运行时、安全边界增加，以及需要验证真机性能与触控。' },
  ],
};
