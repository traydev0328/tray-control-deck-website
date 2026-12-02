import type { DocPage } from './types';
import { DOC_LINKS } from '../site';

/**
 * 文档页面（简体中文）。
 * 原文位于本体仓库的 docs/，这里放便于在网页上阅读的摘要、表格和链接。
 * 数值与验证状态必须与 evidence/TEST_REPORT.md · docs/KNOWN_LIMITATIONS.md 一致。
 */
export const zh: DocPage = {
  title: '文档',
  lead: '从安装、配对、编辑器、影像、架构、协议、安全模型到已知限制 —— 使用与验证产品所需的文档都集中在这里。',
  updated: '2026-12-02',
  sections: [
    {
      id: 'overview',
      title: '概览',
      summary: '它做什么，不做什么',
      blocks: [
        {
          k: 'p',
          text: 'TRAY Control Deck 让你在 Android 平板上像 Stream Deck 一样操作 Windows PC，并在同一画面查看 PC 的 CPU、GPU、内存和网络状态。**默认在同一局域网内直接连接，没有账号也没有中央服务器。** v2.2.0 的远程访问只在你在 Studio 中手动打开时运行，且同样不需要登录账号或运营服务器，通过 P2P 或免账号隧道连接。',
        },
        {
          k: 'table',
          head: ['组成', '文件', '作用'],
          rows: [
            ['Engine', '`TrayControlDeck.Engine.exe`', '常驻托盘。执行按钮、采集传感器、连接平板、SQLite 存储'],
            ['Studio', '`TrayControlDeck.Studio.exe`', '页面、按钮、传感器、宏、自动化与主题编辑（HTML UI / WebView2）'],
            ['Player', '`TRAY_Control_Deck_Tablet.apk`（韩语默认）· `…_Tablet_EN.apk`（English）', '平板操作面板、待机画面、视频播放（本地 HTML UI）'],
          ],
        },
        { k: 'h3', text: '设计原则' },
        {
          k: 'ul',
          items: [
            '平板只发送 PC 上注册的 **磁贴 ID 与手势**。不存在能执行 shell 字符串的局域网端点。',
            '断开期间按下的按钮不会被保存，重新连接后也 **不会自动执行。**',
            '引擎以普通用户权限（`asInvoker`）运行，不绕过 UAC、UIPI 或锁屏。',
            '不支持的传感器显示为 `null` + `UNSUPPORTED`，而不是 `0`。不伪造数值。',
            '不添加外部服务器、云服务或账号。数据只存在两台设备之中。',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '验证状态（2026-12-02）',
          text: '以 v2.2.0 为基准的自动测试：.NET **315/315**（Windows 11 与 Ubuntu 运行器均通过）、Android 单元测试·lint·4 种 APK 构建、i18n 门 6 项检查、网页包 89 个文件检查、Playwright UI 检查全部通过 —— CI Run #28 的 8 个作业（i18n·网页包·UI 检查·Windows·Linux·macOS·Android·发布）全部成功。但是 **尚未在 Windows PC 与平板真机上测试** —— 真机上的远程连接（NAT 穿透·隧道延迟）会随网络条件变化。v2.2.0 是远程连接版本，发布 8 种安装程序（Windows·平板·手机各 2 种 + Linux·macOS 主机）以及 OTA 包·完整源码 ZIP·SHA256SUMS.txt。详情请先阅读[已知限制](#limitations)。',
        },
        { k: 'h3', text: '文档地图' },
        {
          k: 'links',
          items: [
            { label: '韩语用户手册', href: DOC_LINKS.readmeKo, note: '完整安装与问题排查' },
            { label: 'English user manual', href: DOC_LINKS.readmeEn, note: 'full manual' },
            { label: '架构', href: DOC_LINKS.architecture, note: '模块与数据流' },
            { label: '协议 v1', href: DOC_LINKS.protocol, note: '消息与 HTTPS 路径' },
            { label: '威胁模型', href: DOC_LINKS.threatModel, note: '威胁 → 防御 → 测试' },
            { label: '已知限制', href: DOC_LINKS.limitations, note: '未验证与条件性' },
            { label: '测试报告', href: DOC_LINKS.testReport, note: 'T001–T095' },
          ],
        },
      ],
    },
    {
      id: 'remote',
      title: '远程访问（v2.2.0）',
      summary: 'LAN → P2P → 隧道，全部端到端加密',
      blocks: [
        {
          k: 'p',
          text: '默认连接仍在同一局域网。v2.2.0 只有在 **你在 Studio 里手动打开时** 才把 PC 对外开放。顺序为 LAN 直连 → P2P → 隧道，无论哪条路径，PC 与面板之间的命令都以 X25519 → HKDF-SHA256 → AES-256-GCM 加密，中继与隧道提供方都无法读取内容。',
        },
        {
          k: 'table',
          head: ['路径', '账号', '中央服务器', '内容暴露'],
          rows: [
            ['LAN 直连', '无', '无', '设备之间加密'],
            ['P2P（公共 STUN + QR 邀请）', '无', '无（STUN 仅用于确认公网地址）', 'E2EE'],
            ['隧道（Cloudflare Quick Tunnel）', '无', 'Cloudflare 隧道', 'E2EE —— 提供方也无法读取'],
          ],
          caption: '三条路径都不需要登录账号',
        },
        {
          k: 'ol',
          items: [
            '在 Studio → **连接·设备** 中打开远程访问。',
            '使用隧道时会显示状态、公开地址与 QR。若没有 `cloudflared`，状态显示 `missing` 并给出下载地址。',
            '在面板用 QR 打开地址，**只有两端 8 位确认码一致时** 才连接；不一致请立即断开。',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '未在真机验证（诚实边界）',
          text: '本次发布的远程路径用假的 `cloudflared` 子进程与回环 + 15% 丢包模拟验证。真实的 Windows `cloudflared.exe`、真实 Android 设备、对称型 NAT 穿透、远程 RTT 与帧率尚未确认。Android 通过 LAN 直连与隧道（E2EE）远程操控，P2P 在 PC（Windows）侧工作。',
        },
      ],
    },
    {
      id: 'quickstart',
      title: '安装与配对',
      summary: '同一路由器 · 安装 · 扫码一次',
      blocks: [
        {
          k: 'p',
          text: '起点是把 PC 与平板连接到 **同一台路由器**，并把 Windows 网络配置文件设为 **专用**。访客 Wi‑Fi、酒店 Wi‑Fi 常常阻止设备间通信（AP 隔离），因此无法连接。',
        },
        {
          k: 'table',
          head: ['对象', '要求'],
          rows: [
            ['PC', 'Windows 10 1903+ / Windows 11 x64（开发与构建目标：Windows 11）'],
            ['平板', 'Android 10（API 29）以上，建议横屏（例如 Galaxy Tab S6 Lite）'],
            ['网络', '同一路由器的 LAN/Wi‑Fi。私有地址。无需互联网'],
          ],
        },
        { k: 'h3', text: '1. 安装到 Windows' },
        {
          k: 'ol',
          items: [
            '运行 `TRAY_Control_Deck_Setup.exe`。',
            '若出现 SmartScreen，先比较发布方给出的 SHA-256 与文件哈希：`Get-FileHash .\\TRAY_Control_Deck_Setup.exe -Algorithm SHA256`。',
            '哈希一致后选择 **更多信息 → 仍要运行**。无需关闭杀毒软件。',
            '保留组件默认值（引擎 + Studio、允许防火墙、开机启动、PresentMon）。',
            '安装完成后 Studio 打开，托盘出现 TRAY 图标。',
          ],
        },
        { k: 'h3', text: '2. 安装到 Android' },
        {
          k: 'ol',
          items: [
            '把 `TRAY_Control_Deck_Tablet.apk` 传到平板。English 版为 `TRAY_Control_Deck_Tablet_EN.apk`，是同一个应用。',
            '在文件应用中打开 APK，仅对 **该文件应用** 允许“安装未知应用”。',
            '安装同一签名密钥的新版本会保留配对与数据。',
          ],
        },
        { k: 'h3', text: '3. 二维码配对（首次一次）' },
        {
          k: 'ol',
          items: [
            'Studio → **连接 · 设备** → **生成二维码**（120 秒，仅一次）。',
            '平板应用 → **扫描二维码** → 允许相机 → 对准 PC 屏幕上的二维码。',
            '在 PC 的“新平板请求连接”窗口确认设备并选择 **是（批准）**。',
            '平板获取操作面板并显示 MAIN 页面。此后打开应用会自动连接。',
          ],
        },
        { k: 'h3', text: '没有相机时 · 解除设备' },
        {
          k: 'ul',
          items: [
            '手动连接：把 Studio 二维码下方的 **PC 地址 / 端口 / 安全指纹（26 位）/ 一次性代码** 输入平板。',
            '仅凭 IP 地址不会通过认证，安全指纹不同会拒绝连接。',
            '解除设备：Studio → 连接 · 设备 → *解除连接（撤销认证）* 或托盘菜单。被解除的平板会立即断开，需要新的二维码。',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '连接不上时',
          text: '平板应用 → 设置 → **连接诊断** 会按 网络 → 同一局域网 → TCP 端口 → TLS 密钥 → 认证 的顺序指出卡在哪一步。请依次检查 PC 托盘图标、网络配置文件（专用）和路由器的 AP 隔离。“PC 安全密钥不同”的警告不要忽略，只有在重装或重置 PC 后才重新配对。',
        },
      ],
    },
    {
      id: 'languages',
      title: '语言与版本',
      summary: 'ko · en · ja · zh-CN · 首次启动选择',
      blocks: [
        {
          k: 'p',
          text: '从 v1.4.0 起，整个程序可用 **韩语、English、日本語、中文** 四种语言。v1.5.0 则把残留的韩语区域（托盘、验证、天气、主题包、传感器助手、经典界面、Android 诊断）一并完成。',
        },
        {
          k: 'table',
          head: ['项目', '内容'],
          rows: [
            ['支持语言', 'ko · en · ja · zh-CN（`i18n/{ko,en,ja,zh-CN}.json`，1,395 个键）'],
            ['语言决定顺序', '用户选择的语言 → 操作系统语言（Windows UI 语言 / Android 系统区域）→ 英语'],
            ['可选择的位置', 'NSIS 安装程序 · 首次启动画面 · Studio 设置 · 平板与手机设置'],
            ['版本', '韩语默认版与 English 版。使用相同的包 ID、签名密钥与 versionCode，因此 **可互相覆盖更新**（仅默认语言不同）'],
            ['安装文件', 'Setup.exe / Setup_EN.exe / Tablet.apk / Tablet_EN.apk / Phone.apk / Phone_EN.apk'],
            ['格式', '日期、时间、数字遵循所选语言格式（包含星期与月份名称）'],
          ],
        },
        {
          k: 'ul',
          items: [
            '切换语言后，界面文案、错误消息与通知立即跟随改变。需要重启的画面会给出提示。',
            '英语比韩语更长，因此单独确认了按钮、标签与磁贴文字宽度和换行。',
            '翻译检查：键、插值变量、复数一致性，未翻译 0，渲染时韩文字符 0 与 JS 错误 0（`evidence/i18n-preview/`）。',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'v1.4.0 没有发布安装文件',
          text: 'v1.4.0 的多语言工作已通过源码与渲染检查完成，但该环境没有构建工具与签名密钥，无法生成安装文件。v1.5.0 的发布一起构建并公开了 Windows、平板、手机各 2 种以及 Linux、macOS 主机共 **8 种**，目前可下载的发行版是 v1.5.0。',
        },
      ],
    },
    {
      id: 'update',
      title: '更新与扩展集成',
      summary: '应用内自动更新 · OBS · Discord · 媒体 · 声音主题',
      blocks: [
        { k: 'h3', text: '应用内自动更新（v1.5.0）' },
        {
          k: 'ol',
          items: [
            'Studio 与平板、手机应用会查询 `https://tray-control-deck.pages.dev/api/version`。',
            '把响应中的 `version`、`productVersion` 与当前版本比较，若有新版本则用横幅与弹窗提示。',
            '在 `targets` 中选择本平台与本版本对应的条目，取得 `downloadUrl`、`sha256`、`size`。若 `status` 为 `pending`，表示文件尚未存在，不推荐安装。',
            '下载完成后比对 SHA-256，一致才显示安装指引。离线或无响应时不显示任何内容。',
          ],
        },
        {
          k: 'code',
          title: 'GET /api/version（摘要）',
          text: '{\n  "ok": true, "schemaVersion": 4, "version": "1.6.1", "releaseStatus": "published",\n  "productVersion": { "version": "1.6.1", "status": "published" },\n  "targets": [\n    { "id": "windows", "edition": "ko", "status": "available",\n      "version": "1.6.1", "fileName": "TRAY_Control_Deck_Setup.exe",\n      "size": 66310419, "sha256": "9db13d15…", "downloadUrl": "https://github.com/…" }\n  ],\n  "latestStable": { "version": "1.6.1", "tag": "v1.6.1" },\n  "ota": { "bundleVersion": "1.6.1", "minNativeVersion": "1.6.1",\n           "bundleUrl": "https://github.com/…/tray-deck-web-bundle-1.6.1.zip",\n           "size": 651007, "sha256": "04b89577…", "status": "available",\n           "rollout": { "percent": 100, "channel": "stable", "state": "active" } },\n  "releases": [ { "version": "1.6.1", "installerCount": 8 },\n                { "version": "1.5.0", "installerCount": 8 },\n                { "version": "1.3.0", "installerCount": 3 } ]\n}',
        },
        { k: 'h3', text: 'OBS · Discord · Windows 媒体（v1.5.0）' },
        {
          k: 'ul',
          items: [
            'OBS WebSocket v5 — 从磁贴读取并控制当前场景、开始/停止直播与录制、静音来源。',
            'Discord — 静音与耳麦关闭状态及控制。',
            'Windows 媒体（SMTC）— 把播放、暂停与歌曲、艺人信息连接到磁贴与宏。',
            '这些状态与动作可以直接在 Studio 编辑器和宏流程中选择。',
          ],
        },
        { k: 'h3', text: '声音响应主题与触感（v1.5.0）' },
        {
          k: 'ul',
          items: [
            'Windows 引擎通过 WASAPI 回环读取音量电平与峰值，用 WebSocket 发送（可限流或关闭）。',
            '主题的辉光与脉冲响应节拍与音量，在主题工作室预览中调整强度。',
            'Android 在点击、长按、宏完成时给出触感反馈，可在设置中关闭。',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '状态标注',
          text: 'v1.5.0 的项目依据开发指令书写。构建与真机验证结果在发布时记录到 `evidence/TEST_REPORT.md`，未确认的行为不会写成已完成。',
        },
      ],
    },
    {
      id: 'ota',
      title: 'v1.6.1 OTA 全量源码更新（设计）',
      summary: '资源包 ZIP · SHA-256 · 原子目录切换 · 3 秒自动回滚',
      blocks: [
        {
          k: 'p',
          text: 'v1.6.1 把原生部分（APK、Setup）与 UI 源码分开。套接字、触感、指纹/PIN、文件读写、WebView 容器留在 APK 中，UI、主题、语言包、预设与动作目录以 `tray-deck-web-bundle-1.6.1.zip` 的形式下发。',
        },
        {
          k: 'ol',
          items: [
            '**版本检查** — 把 `GET /api/version` 的 `ota.bundleVersion`、`ota.minNativeVersion` 与当前原生版本比较。若更低，则引导更新安装文件而不是资源包。',
            '**用户批准** — 在更新说明弹窗中展示变化范围、大小与哈希，用户按下按钮后才下载。',
            '**SHA-256 校验** — 下载过程中计算哈希并与 `ota.sha256` 比较。不一致则删除 `.part` 文件且不应用。',
            '**原子目录切换** — 解压到暂存目录后，只把 `active-bundle.json` 指针改为新版本，并刷新 WebView。',
            '**3 秒自动回滚** — 新资源包在 3 秒内未能绘制首屏，则回到上一个资源包；没有则回到应用内置的默认资源包。',
          ],
        },
        {
          k: 'code',
          title: 'GET /api/version → ota（v1.6.1）',
          text: '"ota": {\n  "bundleVersion": "1.6.1",\n  "minNativeVersion": "1.6.1",\n  "fileName": "tray-deck-web-bundle-1.6.1.zip",\n  "bundleUrl": "https://github.com/traydev0328/tray-control-deck/releases/download/v1.6.1/tray-deck-web-bundle-1.6.1.zip",  // 实际打包 URL\n  "size": 651007,\n  "sha256": "04b895771df7096c2c2a22efccf33e7cfc7b058b32f1f428853c2d1bec753968",\n  "status": "available", // 缺失打包时为 pending_upload・missing_bundle\n  "rollout": { "percent": 100, "channel": "stable", "state": "active" },\n  "rollback": { "watchMs": 3000, "fallback": ["previous-bundle", "builtin"] },\n  "applies": ["ui", "themes", "i18n", "presets", "actions"]\n}',
        },
        {
          k: 'note',
          tone: 'ok',
          title: '已于 2026-11-28 随 v1.6.1 发布',
          text: '打包 `tray-deck-web-bundle-1.6.1.zip`（650,889 B，SHA-256 `04b89577…`）已在 GitHub Release v1.6.1 中发布，`/api/version` 的 `ota.status` 为 `available`、`rollout.state` 为 `active`；下载页面的版本归档中 v1.6.1 是最新稳定版。真机上的自动回滚尚未单独验证。',
        },
        {
          k: 'links',
          items: [
            { label: '在下载页面查看流程', href: '/downloads#ota', note: '5 步交互图' },
            { label: '社区预设 API', href: '/api/presets', note: '游戏 · OBS · 编程 · 效率' },
          ],
        },
      ],
    },
    {
      id: 'editor',
      title: '制作操作面板',
      summary: '页面 · 磁贴 · 传感器 · 应用',
      blocks: [
        {
          k: 'p',
          text: '在 Studio 的 **面板编辑** 中确定页面与网格（列/行），放置应用、传感器与媒体磁贴。编辑结果只有在 **应用（Apply）** 时才会以 revision 提交并发送到平板。',
        },
        {
          k: 'ol',
          items: [
            '用左侧 **+ 新增** 创建页面，在右侧属性中选择网格（例如 5×3）与主题。',
            '**按钮库** → *搜索应用* → 选择多个应用 → *用所选应用创建按钮*。自动放入空位并提取真实图标。',
            '在 **传感器** 画面选择传感器，点击 *创建传感器磁贴*（CPU 使用率、GPU 温度等）。',
            '拖动磁贴移动，用右下角黄色手柄调整大小。重叠时会以红/橙边框提示。',
            '点击顶部 **应用到平板**（Ctrl+S）。平板收到新 revision 后显示“平板已接收 rN ✓”。',
            '在平板上 **左右滑动** 翻页。按住按钮滑动不会执行。',
          ],
        },
        {
          k: 'ul',
          items: [
            '多选用于删除与复制，拖动移动一次只有一个磁贴。',
            '没有图像裁剪编辑器（填充/适应/图标），也不会自动生成视频缩略图（需手动指定封面）。',
            '竖屏时同一网格按竖屏显示，并不会编辑单独的竖屏布局。',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '预览与实际动作',
          text: '编辑画面的预览不会操作 PC。按钮是否连接到实际动作，请通过磁贴下行的动作类型或 **▶ 执行测试** 确认。',
        },
        { k: 'h3', text: '备份与迁移' },
        {
          k: 'ul',
          items: [
            '自动备份：有变更时每天一次，保留最近 7 天 + 4 周。在 Studio → 数据 · 备份中手动备份、校验与恢复。',
            '恢复前会自动备份当前状态，设备配对被保留。',
            '通过 `.traydeck` 导出/导入可迁移到另一台 PC。导入的脚本、电源动作、绝对路径与自动化规则需要 **审查后自行启用**。',
            '数据位置：`%LOCALAPPDATA%\\TRAY\\ControlDeck\\`（db、assets、logs、backups）。认证密钥由 DPAPI 保护。',
          ],
        },
      ],
    },
    {
      id: 'media',
      title: '影像 · 媒体 · 电源',
      summary: '离线视频 · PC 播放 · WOL',
      blocks: [
        { k: 'h3', text: '在平板上播放' },
        {
          k: 'p',
          text: 'Studio → 媒体 → *导入文件* → *平板视频磁贴* → 应用。视频经哈希校验后保存在平板，**离线也能播放**。从 v1.1 起视频由 Android System WebView 的 `<video>` 播放，支持的编解码器取决于 WebView 版本（建议 H.264/AAC MP4）。无法播放的格式会显示错误与替代画面。',
        },
        { k: 'h3', text: '在 PC 上播放' },
        {
          k: 'ul',
          items: [
            '媒体 → *PC 播放按钮* → 选择原始文件。',
            '全屏、播放速度与显示器指定需要在安装 VLC 后，在动作属性中选择“VLC”。',
            'YouTube/Spotify 磁贴会打开官方页面/应用。正在播放的媒体仅在支持 GSMTC（Windows 媒体控制）的应用中可从 MEDIA 页面控制。',
            '打开 URL 不算“开始播放”。也不会绕过登录或订阅限制。',
          ],
        },
        { k: 'h3', text: '条件功能' },
        {
          k: 'table',
          head: ['功能', '条件'],
          rows: [
            ['PC 媒体位置与速度', '仅支持 GSMTC 并公开该功能的应用'],
            ['PC 视频全屏与指定显示器', '安装 VLC 时'],
            ['平板同时解码视频', '同时 2 个。超出的磁贴显示静止画面。HEVC/AV1 依设备解码器可能不支持'],
            ['音乐可视化', '需在 Studio 中同意。DRM 保护的输出可能无法分析'],
          ],
        },
        { k: 'h3', text: '待机画面与开机（WOL）' },
        {
          k: 'ul',
          items: [
            '待机画面：时钟、传感器、音乐、照片、视频模式，切换时间与夜间亮度。',
            '平板设置 → *保持屏幕常亮：仅充电时* 为推荐。',
            'WOL：选择有线网卡 → 在 BIOS 打开网络唤醒并 **关闭 ErP** → 设备管理器中启用 *Wake on Magic Packet* → 建议关闭快速启动。',
            'POWER 页面的 *开启 PC* 在发送魔术包后最多等待 2 分钟的真实认证连接。连接成功显示“已确认在线”，否则显示“未确认”。',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '真机未验证',
          text: '视频播放、编解码器、GSMTC、DDC/CI、WOL 尚未在真机确认。自动测试在互操作中只验证了真实 MP4 资源的同步与哈希一致。',
        },
      ],
    },
    {
      id: 'themes',
      title: '制作主题',
      summary: '一个 JSON · `.traytheme` ZIP · 上传',
      blocks: [
        {
          k: 'p',
          text: '主题就是 **一个 JSON 文件**。在 Studio › 主题工作室中复制 36 个内置主题之一，修改颜色与效果并导出为 `.traytheme`，该文件就是发布物。不需要代码。',
        },
        { k: 'h3', text: '`.traytheme` 结构（ZIP）' },
        {
          k: 'code',
          title: 'my-theme.traytheme',
          text: 'pack.json          { "format": "traytheme", "formatVersion": 1, "name": "…", "author": "…", "license": "CC-BY-4.0" }\nthemes/<id>.json   主题定义 1~64 个（themeId = 文件名）\nassets/<sha256>.<png|jpg|webp|gif|svg|mp4|webm>   文件名 = 内容的 SHA-256\npreview.png, LICENSE.txt, README.md   （可选）',
        },
        {
          k: 'ul',
          items: [
            '`pack.json` 与 `themes/` 必须位于 ZIP 的 **最上层**。再套一层文件夹会导致导入失败。',
            '`assets/` 中的文件名必须是内容的 SHA-256，导入时会校验。',
            '若包含路径穿越（`../`）、符号链接或可执行文件，则不保存任何内容并拒绝导入。',
            '只修改一个主题时，直接上传一个 JSON 文件也可以。',
          ],
        },
        { k: 'h3', text: '主题 JSON 字段' },
        {
          k: 'table',
          head: ['字段', '值'],
          rows: [
            ['`themeId` · `name`', '必填。themeId 为字母数字与 `. _ -` 的 1~64 字符唯一值，name 为 1~60 字符'],
            ['`formatVersion`', '主题格式 2'],
            ['`author` · `description` · `tags[]`', '可选。描述 500 字符，标签 24 字符 × 20 个'],
            ['`tokens`', '颜色 11 个 + radius · spacing · shadow · glow · font · labelCase'],
            ['`motion`', 'pageTransition · press · idle · durationMs · pressScale · stagger'],
            ['`fx`', 'background（24 种）· intensity · speed · colors[] · overlay · interactive · assetHash'],
            ['`tile`', 'surface（9 种）· shape（5 种）· iconStyle · border · blur'],
          ],
        },
        {
          k: 'p',
          text: '未知字段不会被删除而是保留；引擎不认识的效果名会给出警告并按默认值显示。编辑器自动补全用的 JSON Schema 可从 `/theme-runtime/theme.schema.json` 下载。',
        },
        {
          k: 'links',
          items: [
            { label: '主题画廊 · 制作指南', href: '/themes#make', note: '4 步 · ZIP 结构 · 上传' },
            { label: 'JSON Schema', href: '/theme-runtime/theme.schema.json', note: '自动补全 · 校验' },
          ],
        },
      ],
    },
    {
      id: 'architecture',
      title: '架构',
      summary: 'Core · Windows · Android 的边界',
      blocks: [
        {
          k: 'code',
          title: '组成与连接',
          text: `Windows 登录会话（普通权限）                          Android 平板\n┌───────────────────────────────┐                     ┌──────────────────────────────┐\n│ TrayControlDeck.Studio        │  named pipe (SID)   │ TRAY_Control_Deck.apk        │\n│  WPF + WebView2 (HTML UI)     │◀───────────────────▶│  WebView (本地 HTML UI)       │\n└───────────────────────────────┘  JSON-lines IPC     │  DeckClient (Kotlin/OkHttp)  │\n┌───────────────────────────────┐                     │  Keystore · 原子缓存          │\n│ TrayControlDeck.Engine（托盘） │                     └──────────────┬───────────────┘\n│  Kestrel HTTPS/WSS :43728     │◀════ TLS 1.2/1.3、SPKI pin ════════┘\n│  SQLite · 资源 sha256 · 台账   │\n└──────────────┬────────────────┘\n               │ 仅用户 SID 的管道（只读）\n┌──────────────▼────────────────┐\n│ SensorHelper（管理员，可选）   │  LibreHardwareMonitor 快照\n└───────────────────────────────┘`,
        },
        {
          k: 'table',
          head: ['项目', 'TFM', '作用'],
          rows: [
            ['TrayDeck.Core', 'net10.0', '协议、模型、校验、SQLite、配对/认证/TLS、Kestrel、台账、动作/宏/规则/提醒、传感器中心、备份、mDNS、IPC'],
            ['TrayDeck.Platform.Windows', 'net10.0-windows10.0.19041', 'SendInput、Core Audio、WASAPI、GSMTC、DDC/CI 与 WMI、电源、Shell、应用目录、DPAPI、PDH/NVML/LHM/PresentMon'],
            ['TrayDeck.Engine', 'WinExe', '单实例、托盘、配对批准、Windows 专用 IPC'],
            ['TrayDeck.Studio', 'WPF + WebView2', '13 个画面、撤销/重做、自动保存、应用。没有 WebView2 时使用经典 WPF'],
            ['TrayDeck.SensorHelper', 'WinExe（管理员）', '只读传感器快照管道（不接收命令）'],
            ['TrayDeck.DevHost', 'net10.0', '仅用于测试的无界面主机。不发布'],
          ],
        },
        { k: 'h3', text: '数据流' },
        {
          k: 'ol',
          items: [
            'Studio 编辑 → `profile.saveDraft`（800 ms 去抖）→ `profile.apply` → 校验 → SQLite revision 提交 → manifest 广播。',
            '平板：比较 manifest → `GET /v1/profile/{id}/revision/{n}`（校验 SHA-256）→ 缺失资源 `GET /v1/assets/{sha}` → 检查剩余空间 → 原子切换 → `profile.ack`。',
            '点击 → `action.invoke{requestId, profileId, revision, tileId, gesture}` → 台账 UNIQUE(device, requestId) → `action.accepted` → 调用系统 → `action.result`。',
            '传感器：按 provider 周期采集 → ring buffer（15 分钟）+ 选择记录 → 仅向订阅中的平板发送 `telemetry.delta`。',
          ],
        },
        { k: 'h3', text: 'v1.1 HTML UI 边界' },
        {
          k: 'ul',
          items: [
            'Android：`MainActivity` 用一个 WebView 只加载 `https://appassets.androidplatform.net/ui/index.html`。网络由 CSP（`connect-src ‘none’`）与请求拦截阻断，TLS、配对与 Keystore 由原生层负责。',
            'Windows Studio：WebView2 加载 `https://studio.traydeck.local/`（安装目录 `ui/` 的虚拟主机）。页面通过 `postMessage` 请求宿主，宿主调用引擎 IPC。',
            '资源图片/视频只通过 `https://asset.traydeck.local/{sha256}`（64 位哈希校验、只读、支持 Range）提供。导航到其他地址、新窗口、下载与权限请求都会被阻断。',
          ],
        },
        {
          k: 'links',
          items: [{ label: '架构原文', href: DOC_LINKS.architecture, note: 'docs/architecture.md' }],
        },
      ],
    },
    {
      id: 'protocol',
      title: '协议 v1',
      summary: 'TLS · 信封 · 连接顺序 · 可靠性',
      blocks: [
        {
          k: 'p',
          text: '传输使用 **TLS 1.2/1.3**（自签名 ECDSA P-256，信任 = 二维码中的 `spkiSha256`），端口为 TCP **43728**。仅允许私有/链路本地/环回来源。控制消息为 WebSocket `/v1/ws` 的 UTF-8 JSON 信封，**上限 64 KiB**，嵌套深度 16，拒绝非有限数字，拒绝未知 `type`，每秒最多 60 条。',
        },
        {
          k: 'code',
          title: '信封',
          text: '{"protocolVersion":1,"type":"…","messageId":"uuid","sessionId":"…","seq":N,"sentAt":"ISO8601","body":{…}}',
        },
        { k: 'h3', text: '连接顺序' },
        {
          k: 'ol',
          items: [
            '`hello{protocolVersions:[1], deviceId}` → `hello.ok{protocolVersion, hostId, hostName}` + `auth.challenge`。没有共同版本则返回 `VERSION_MISMATCH` 并结束。',
            '`auth.proof{deviceId, deviceToken, challenge}` → `auth.ok{sessionId, httpToken(1h，仅内存), wol, heartbeatSec}`，或 `AUTH_REQUIRED`/`DEVICE_REVOKED` 后结束。',
            '服务器 → `profile.manifest`、`telemetry.catalog`、`app.state`、（`page.select` 恢复、`media.state`）。',
            'heartbeat：双向 5 秒 ping/pong（monotonic），连续 3 次缺失则结束。RTT 的 median/p95 为应用层数值。',
          ],
        },
        { k: 'h3', text: 'HTTPS 路径' },
        {
          k: 'table',
          head: ['路径', '认证', '说明'],
          rows: [
            ['GET /v1/capabilities', '无', '产品、hostId、版本'],
            ['POST /v1/pair/claim', '一次性 nonce 或短期代码', '`{pairingId, nonce|shortCode, deviceId, deviceName, model}` → `PENDING, claimId, claimSecret`'],
            ['POST /v1/pair/status', 'claimSecret', '`PENDING → APPROVED{deviceToken, wol} | DENIED`'],
            ['GET /v1/profile/manifest', 'Bearer httpToken', '当前 revision 与资源列表'],
            ['GET /v1/profile/{id}/revision/{n}', 'Bearer', '快照 JSON（`X-Snapshot-Sha256`）'],
            ['GET /v1/assets/{sha256}', 'Bearer', '仅当前配置文件引用的资源，支持 Range'],
            ['GET /v1/media/thumb/{sha256}', 'Bearer', '当前媒体专辑封面'],
          ],
        },
        { k: 'h3', text: '命令可靠性' },
        {
          k: 'ul',
          items: [
            '平板只发送 `tileId` + `gesture`。PC 查找并校验已保存的动作，revision 不一致返回 `REVISION_STALE`。',
            '台账 `(deviceId, requestId)` 为 UNIQUE。相同请求重发返回已有结果（`duplicate:true`），不同 payload 返回 `REQUEST_CONFLICT`。',
            '引擎重启时未完成的命令为 `UNKNOWN_OUTCOME`，**不会自动重跑。** 平板不会保存离线期间的命令。',
            '危险动作（`riskClass=high` 或 `confirm`）没有 `confirmed:true` 时返回 `CONFIRMATION_REQUIRED`。',
            '连续控制以每个磁贴的 `seq` 丢弃过时输入并合并最新值。摇杆/拖动有 1 秒 watchdog，连接结束时释放所有按键。',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: 'Schema 与 fixture',
          text: 'Schema 位于 `protocol/*.schema.json`，共用 fixture 位于 `protocol/fixtures/`。.NET 与 Kotlin 测试解析 **同一个 fixture**。v1 只允许新增可选字段，必需字段或语义变化需要提升 `protocolVersion`。',
        },
        {
          k: 'links',
          items: [
            { label: '协议原文', href: DOC_LINKS.protocol, note: 'docs/protocol.md' },
            { label: 'Schema 目录', href: `${DOC_LINKS.protocol.replace('/docs/protocol.md', '/protocol')}`, note: 'protocol/' },
          ],
        },
      ],
    },
    {
      id: 'security',
      title: '安全与威胁模型',
      summary: '假设同一局域网内存在攻击者',
      blocks: [
        {
          k: 'p',
          text: '前提是 **PC 与平板处于同一局域网，且该网络中可能存在不可信设备**。不向互联网开放任何端口，也不使用 UPnP。',
        },
        {
          k: 'table',
          head: ['威胁', '防御', '测试'],
          rows: [
            ['同一 Wi‑Fi 的未授权设备', 'TLS + SPKI 固定、设备令牌（服务器只保存 HMAC-SHA256 哈希）、一次性二维码 nonce', 'T004, T008'],
            ['伪造的 mDNS 服务器', '只是地址候选。pin 与 hostId 不一致时在 TLS 阶段拒绝', 'T009'],
            ['二维码重用与暴力尝试', '120 秒过期、原子性一次性消费、按 IP 每分钟 10 次 + 全局限制、必须 PC 批准、短期代码 50-bit', 'T006, T007'],
            ['重复与重放命令', 'requestId 台账 UNIQUE、revision 检查、危险操作禁止重跑、离线不缓存', 'T046, T047, T028'],
            ['执行任意命令', '没有 shell 端点、只接受已注册 tileId、结构化 argv 与 timeout、URL scheme 白名单', 'T092'],
            ['恶意配置文件', '拒绝 zip-slip、绝对路径、符号链接与压缩炸弹，校验和，导入的脚本/电源/规则默认禁用，拒绝 SVG 脚本', 'T081, T080'],
            ['过载与慢客户端', '64 KiB、每秒 60 条、4 个会话、队列上限（超出即断开）、头部 15 秒', 'T092'],
            ['凭据泄露', 'DPAPI、Android Keystore AES-GCM、日志脱敏、备份中移除哈希与 OBS 密码、httpToken 仅内存', 'T091, T079'],
            ['锁屏与权限提升', '引擎为 asInvoker、拒绝锁定/安全桌面输入、检测 UIPI、不绕过 UAC、传感器助手只读', 'T048, T082'],
            ['设备丢失', '在 PC 立即撤销：删除哈希 + 结束会话 + DEVICE_REVOKED', 'T010'],
          ],
        },
        { k: 'h3', text: '证书固定（pinning）' },
        {
          k: 'ul',
          items: [
            'PC 生成 ECDSA P-256 自签名证书，并用 DPAPI 保护私钥。',
            '二维码中包含 `spkiSha256 = base64(SHA-256(SubjectPublicKeyInfo))`。',
            '平板的 `PinnedTrustManager` 把该值与服务器证书比较，不一致则 **拒绝 TLS 握手**。',
            '重装或重置 PC 导致密钥改变时会显示“PC 安全密钥不同”。不要忽略警告，只有确认是自己的 PC 发生变化时才重新配对。',
          ],
        },
        {
          k: 'note',
          tone: 'warn',
          title: '剩余风险',
          text: '没有代码签名，因此可能出现 SmartScreen 警告。同一局域网内任何人都可以发送 WOL 魔术包（WOL 的特性）。不是双向 TLS，因此若服务器密钥泄露（此时 PC 已被控制），固定可能失效。安全问题请通过[非公开报告](https://github.com/traydev0328/tray-control-deck/security/advisories/new)告知，而不是公开 issue。',
        },
        {
          k: 'links',
          items: [
            { label: '威胁模型原文', href: DOC_LINKS.threatModel, note: 'docs/threat-model.md' },
            { label: '安全政策', href: DOC_LINKS.security, note: 'SECURITY.md' },
          ],
        },
      ],
    },
    {
      id: 'limitations',
      title: '已知限制',
      summary: '已实现 ≠ 已在真机验证',
      blocks: [
        {
          k: 'note',
          tone: 'warn',
          title: '验证环境的局限（最重要）',
          text: '本构建在 Linux 云容器中开发与构建。没有在真实的 Windows 11 PC、Galaxy Tab S6 Lite 或路由器环境中运行过。Android 模拟器因缺少 KVM 无法运行，Wine 在容器中异常退出。性能数据（RTT 20 ms、60 FPS、CPU 2%、RAM 250 MiB、24 小时）**没有测量过。** 环回 RTT ≈ 2.5 ms 不是局域网性能。',
        },
        {
          k: 'table',
          head: ['功能', '状态', '原因 / 替代'],
          rows: [
            ['CPU 封装温度、功耗电压、主板风扇', '条件', '需要管理员权限 + 传感器助手。LHM 0.9.5+ 的 CPU 传感器可能需要单独驱动（PawnIO），不会自动安装'],
            ['游戏 FPS/帧时间', '条件', 'PresentMon 的 ETW 访问可能需要管理员或 Performance Log Users。失败时显示“需要权限”'],
            ['NVIDIA GPU 详情（NVML）', '条件', '需要 NVIDIA 驱动。GeForce 上部分项目不支持，会逐项显示“不支持”'],
            ['外接显示器亮度', '条件', '支持 DDC/CI 的显示器。笔记本面板使用 WMI。关闭显示器仅支持全部显示器'],
            ['SMART/磁盘健康', '部分', '仅限 LHM 存储传感器提供的项目。USB 桥接后的 HDD 可能无法读取'],
            ['Wi‑Fi 信号强度', '未实现', '不在传感器目录中'],
            ['Wake-on-LAN', '条件', '取决于 BIOS、网卡、快速启动与 ErP 设置。Wi‑Fi WOL 与跨互联网 WOL 不在范围'],
            ['Wi‑Fi Direct', '不提供', '仅在真机兼容性得到证明后才公开。只支持同一局域网连接'],
            ['切换音频输出设备', '替代', '没有官方 API，因此打开 Windows 声音设置'],
            ['YouTube/Spotify', '限定范围', '打开官方网页/应用，仅在 GSMTC 支持时控制播放'],
            ['平板同时解码视频', '限制', '同时 2 个。HEVC/AV1 依设备解码器可能不支持'],
          ],
        },
        { k: 'h3', text: '设计上的替代（ADR）' },
        {
          k: 'ul',
          items: [
            'Room → 原子文件缓存：哈希校验 → 临时文件 → rename，保留上一个 revision。',
            'Android 多模块 → 单模块 + 包边界（protocol/net/data/web）。',
            'Inno Setup → NSIS 3：可在 Linux 上复现的构建。',
            '自动化规则与宏包含在配置文件 revision 中，使应用、回滚与导出保持一致。',
          ],
        },
        { k: 'h3', text: '关于 v1.1 HTML UI' },
        {
          k: 'ul',
          items: [
            '平板界面是 HTML（WebView）。视频磁贴与背景视频由 Android System WebView 的 `<video>` 播放，因此支持的编解码器取决于 WebView 版本（建议 H.264/AAC MP4）。',
            'Studio 是 HTML（WebView2）。Windows 11 与大多数 Windows 10 自带 WebView2 运行时，没有时会自动以经典 WPF 启动（可用 `--classic` 强制）。',
            '两个 HTML UI 的预览是在 Chromium 中用模拟数据渲染的。真实的 WebView/WebView2 与真实引擎数据需要真机确认。',
          ],
        },
        {
          k: 'links',
          items: [
            { label: '测试报告（T001–T095）', href: DOC_LINKS.testReport, note: 'evidence/TEST_REPORT.md' },
            { label: '已知限制原文', href: DOC_LINKS.limitations, note: 'docs/KNOWN_LIMITATIONS.md' },
          ],
        },
      ],
    },
    {
      id: 'build',
      title: '构建与贡献',
      summary: '工具 · 命令 · 流程',
      blocks: [
        {
          k: 'table',
          head: ['工具', '版本'],
          rows: [
            ['.NET SDK', '10.0.x（验证：10.0.404，运行时 10.0.15）'],
            ['JDK', '17 以上（验证：OpenJDK 21）'],
            ['Android SDK', 'platform 36、build-tools 36.0.0'],
            ['NSIS', '3（`makensis`）'],
          ],
        },
        {
          k: 'code',
          title: 'Linux/macOS — 实际发布构建',
          text: `scripts/build-all.sh\n# dotnet test(57) → win-x64 self-contained publish → NSIS\n# → Android test/lint/assembleRelease → Kotlin↔.NET 互操作\n# → dist/SHA256SUMS.txt`,
        },
        {
          k: 'code',
          title: 'Windows',
          text: `.\\scripts\\test-all.ps1\n.\\scripts\\build-windows.ps1 -Configuration Release -Runtime win-x64\n.\\scripts\\build-android.ps1\n.\\scripts\\package.ps1\n.\\scripts\\verify-release.ps1`,
        },
        {
          k: 'note',
          tone: 'warn',
          title: 'APK 签名密钥',
          text: '发布签名需要 `signing/keystore.properties` 与 `signing/tray-release.jks`，它们不在仓库中。丢失密钥后无法以同一应用更新。不要用新密钥覆盖已有的安装。',
        },
        { k: 'h3', text: '自动测试现状' },
        {
          k: 'table',
          head: ['类别', '结果', '证据'],
          rows: [
            ['.NET xUnit', '260 / 260', '`evidence/logs/dotnet-tests.txt`'],
            ['Android JVM', '10 / 10', '`evidence/logs/TEST-com.tray.controldeck.ProtocolTest.xml`'],
            ['Android lint(release)', '错误 0 / 警告 28', '`evidence/logs/android-lint-release.xml`'],
            ['互操作', '1 / 1（`INTEROP OK`）', '`evidence/logs/interop-android-vs-dotnet.txt`'],
            ['真机', '未进行', '`evidence/TEST_REPORT.md`'],
          ],
        },
        {
          k: 'links',
          items: [
            { label: '贡献指南', href: DOC_LINKS.contributing, note: 'CONTRIBUTING.md' },
            { label: '行为准则', href: DOC_LINKS.codeOfConduct, note: 'CODE_OF_CONDUCT.md' },
            { label: '安全政策', href: DOC_LINKS.security, note: 'SECURITY.md' },
            { label: '许可证（MIT）', href: `${DOC_LINKS.readmeKo.replace('/docs/README_KO.md', '/LICENSE')}`, note: 'LICENSE' },
          ],
        },
      ],
    },
  ],
};
